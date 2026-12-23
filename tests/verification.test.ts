import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSamplePdf } from '../scripts/lib/samplePdf.ts';
import { createTestIdentity } from '../scripts/lib/testIdentity.ts';
import { toPassphrase, toPdfBytes } from '../src/shared.guards.ts';
import type { SigningCredentials } from '../src/shared.types.ts';
import { signPdf } from '../src/signing/signPdf.ts';
import { parseSigningTime } from '../src/verification/signingTime.ts';
import { verifyPdf } from '../src/verification/verifyPdf.ts';
import { inspectSignedPdf } from './helpers/signedPdfInspector.ts';

const passphrase = toPassphrase('unit-test-passphrase');

let credentials: SigningCredentials;
let signed: Buffer;

function tamperAt(pdf: Buffer, index: number): Buffer {
  const copy = Buffer.from(pdf);
  copy.writeUInt8(copy.readUInt8(index) ^ 0x01, index);
  return copy;
}

function opensslAccepts(pdf: Buffer): boolean {
  const { cms, signedBytes } = inspectSignedPdf(pdf);
  const directory = mkdtempSync(join(tmpdir(), 'verify-'));
  try {
    writeFileSync(join(directory, 'sig.der'), cms);
    writeFileSync(join(directory, 'data.bin'), signedBytes);
    writeFileSync(join(directory, 'cert.pem'), credentials.certPem);
    execFileSync(
      'openssl',
      [
        'cms',
        '-verify',
        '-cades',
        '-binary',
        '-purpose',
        'any',
        '-inform',
        'DER',
        '-in',
        'sig.der',
        '-content',
        'data.bin',
        '-CAfile',
        'cert.pem',
        '-out',
        'out.bin',
      ],
      { cwd: directory, stdio: 'pipe' },
    );
    return true;
  } catch {
    return false;
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

beforeAll(async () => {
  const identity = createTestIdentity({ passphrase });
  credentials = { keyPem: identity.keyPem, certPem: identity.certPem, passphrase };
  signed = await signPdf({ pdf: toPdfBytes(await createSamplePdf()), credentials });
});

describe('verifyPdf: untouched document', () => {
  it('passes every check', () => {
    const report = verifyPdf({ pdf: toPdfBytes(signed) });
    expect(report.valid).toBe(true);
    expect(report.checks).toEqual({
      algorithmsAccepted: true,
      byteRangeCoversDocument: true,
      messageDigestMatches: true,
      signatureIsValid: true,
      signingCertificateIsBound: true,
    });
  });

  it('describes the signer and flags the self-signed certificate', () => {
    const { certificate } = verifyPdf({ pdf: toPdfBytes(signed) });
    expect(certificate.subject).toMatch(/TEST Signer/);
    expect(certificate.selfSigned).toBe(true);
    expect(certificate.validTo.getTime()).toBeGreaterThan(certificate.validFrom.getTime());
  });
});

describe('verifyPdf: certificate serial number and claimed signing time', () => {
  it('gives the serial number as the decimal form of what openssl reads', () => {
    const output = execFileSync('openssl', ['x509', '-noout', '-serial'], {
      input: credentials.certPem,
    }).toString();
    const expected = BigInt(`0x${output.trim().replace('serial=', '')}`).toString();
    expect(verifyPdf({ pdf: toPdfBytes(signed) }).certificate.serialNumber).toBe(expected);
  });

  it('reads the time the signer wrote into the signature dictionary', async () => {
    const signingTime = new Date('2026-05-04T10:20:30Z');
    const pdf = await signPdf({
      pdf: toPdfBytes(await createSamplePdf()),
      credentials,
      signingTime,
    });
    const report = verifyPdf({ pdf: toPdfBytes(pdf) });
    expect(report.signature.claimedSigningTime).toEqual(signingTime);
  });

  it.each([
    ["/M (D:20261202230544+03'00')", '2026-12-02T20:05:44.000Z'],
    ["/M (D:20261202150544-05'00)", '2026-12-02T20:05:44.000Z'],
    ['/M(D:20261202200544Z)', '2026-12-02T20:05:44.000Z'],
  ])('understands %s', (entry, expected) => {
    expect(parseSigningTime(entry)?.toISOString()).toBe(expected);
  });

  it.each(['/Name (TEST)', '/M (D:20261202200544)', '/M (D:20261302200544Z)', '/M (yesterday)'])(
    'gives no time for %s',
    (entry) => {
      expect(parseSigningTime(entry)).toBeUndefined();
    },
  );
});

describe('verifyPdf: certificate validity period', () => {
  const day = 24 * 60 * 60 * 1000;
  const period = () => verifyPdf({ pdf: toPdfBytes(signed) }).certificate;

  it.each([
    ['not-yet-valid', () => new Date(period().validFrom.getTime() - day)],
    ['within', () => new Date(period().validFrom.getTime() + day)],
    ['expired', () => new Date(period().validTo.getTime() + day)],
  ])('reports %s without changing the verdict', (expected, now) => {
    const report = verifyPdf({ pdf: toPdfBytes(signed), now: now() });
    expect(report.certificate.validityWhenChecked).toBe(expected);
    expect(report.valid).toBe(true);
  });
});

describe('verifyPdf: tampering', () => {
  it('detects a changed document byte through the digest', () => {
    const tampered = tamperAt(signed, 7);
    const { valid, checks } = verifyPdf({ pdf: toPdfBytes(tampered) });
    expect(valid).toBe(false);
    expect(checks.messageDigestMatches).toBe(false);
    expect(checks.signatureIsValid).toBe(true);
  });

  it('detects data appended after the signed range', () => {
    const appended = Buffer.concat([signed, Buffer.from('\n%%EOF appended')]);
    const { valid, checks } = verifyPdf({ pdf: toPdfBytes(appended) });
    expect(valid).toBe(false);
    expect(checks.byteRangeCoversDocument).toBe(false);
  });

  it('detects a changed signature value', () => {
    const { byteRange, cms } = inspectSignedPdf(signed);
    const hexIndex = byteRange[1] + 1 + (cms.length - 10) * 2;
    const tampered = Buffer.from(signed);
    tampered.write(
      tampered.toString('latin1', hexIndex, hexIndex + 1) === '0' ? '1' : '0',
      hexIndex,
    );
    const { valid, checks } = verifyPdf({ pdf: toPdfBytes(tampered) });
    expect(valid).toBe(false);
    expect(checks.signatureIsValid).toBe(false);
    expect(checks.messageDigestMatches).toBe(true);
  });
});

describe('verifyPdf: unsupported input', () => {
  it('rejects a PDF without a signature', async () => {
    const unsigned = toPdfBytes(await createSamplePdf());
    expect(() => verifyPdf({ pdf: unsigned })).toThrow(/no signature/);
  });
});

describe('verifyPdf versus openssl', () => {
  it('agrees on the untouched document', () => {
    expect(opensslAccepts(signed)).toBe(true);
    expect(verifyPdf({ pdf: toPdfBytes(signed) }).valid).toBe(true);
  });

  it('agrees on a changed document byte', () => {
    const tampered = tamperAt(signed, 7);
    expect(opensslAccepts(tampered)).toBe(false);
    expect(verifyPdf({ pdf: toPdfBytes(tampered) }).valid).toBe(false);
  });
});

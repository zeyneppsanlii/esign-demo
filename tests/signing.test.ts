import { execFileSync } from 'node:child_process';
import { createHash, X509Certificate } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as asn1js from 'asn1js';
import { createSamplePdf } from '../scripts/lib/samplePdf.ts';
import { createTestIdentity } from '../scripts/lib/testIdentity.ts';
import { toPassphrase, toPdfBytes } from '../src/shared.guards.ts';
import {
  CONTENT_TYPE_ATTRIBUTE,
  MESSAGE_DIGEST_ATTRIBUTE,
  SIGNATURE_TIMESTAMP_ATTRIBUTE,
  SIGNING_CERTIFICATE_V2_ATTRIBUTE,
} from '../src/shared.oids.ts';
import type { PdfBytes, SignatureValue, SigningCredentials } from '../src/shared.types.ts';
import { signPdf } from '../src/signing/signPdf.ts';
import {
  findAttribute,
  inspectSignedPdf,
  octetStringBytes,
  signatureIsValid,
  valueDer,
} from './helpers/signedPdfInspector.ts';

const passphrase = toPassphrase('unit-test-passphrase');

function fakeToken(size: number): Buffer {
  const structure = new asn1js.Sequence({
    value: [new asn1js.OctetString({ valueHex: new Uint8Array(size) })],
  });
  return Buffer.from(structure.toBER());
}

let credentials: SigningCredentials;
let pdf: PdfBytes;
let signed: Buffer;

beforeAll(async () => {
  const identity = createTestIdentity({ passphrase });
  credentials = { keyPem: identity.keyPem, certPem: identity.certPem, passphrase };
  pdf = toPdfBytes(await createSamplePdf());
  signed = await signPdf({ pdf, credentials });
});

describe('signPdf: PDF structure', () => {
  it('uses the PAdES SubFilter', () => {
    expect(signed.toString('latin1')).toContain('/SubFilter /ETSI.CAdES.detached');
  });

  it('covers the whole file except the /Contents value', () => {
    const { byteRange, contents } = inspectSignedPdf(signed);
    const [start, length1, offset2, length2] = byteRange;
    expect(start).toBe(0);
    expect(contents.startsWith('<')).toBe(true);
    expect(contents.endsWith('>')).toBe(true);
    expect(offset2 - length1).toBe(contents.length);
    expect(offset2 + length2).toBe(signed.length);
  });

  it('reserves 32 KiB for the CMS so a timestamp fits', () => {
    expect(inspectSignedPdf(signed).contents.length).toBe(2 * 32768 + 2);
  });
});

describe('signPdf: CMS (PAdES-B-B)', () => {
  it('has exactly the baseline signed attributes and no signing-time', () => {
    const { signerInfo } = inspectSignedPdf(signed);
    const types = signerInfo.signedAttrs?.attributes.map((attribute) => attribute.type);
    expect(types?.sort()).toEqual(
      [CONTENT_TYPE_ATTRIBUTE, MESSAGE_DIGEST_ATTRIBUTE, SIGNING_CERTIFICATE_V2_ATTRIBUTE].sort(),
    );
  });

  it('stores the SHA-256 of the signed byte range as message-digest', () => {
    const { signerInfo, signedBytes } = inspectSignedPdf(signed);
    const attribute = findAttribute(signerInfo.signedAttrs?.attributes, MESSAGE_DIGEST_ATTRIBUTE);
    expect(octetStringBytes(attribute)).toEqual(createHash('sha256').update(signedBytes).digest());
  });

  it('is detached, embeds the certificate and has a valid signature', () => {
    const { signedData, signerInfo } = inspectSignedPdf(signed);
    expect(signedData.encapContentInfo.eContent).toBeUndefined();
    const embedded = signedData.certificates?.[0];
    if (!embedded) {
      throw new Error('The CMS has no certificate.');
    }
    expect(Buffer.from(embedded.toSchema().toBER())).toEqual(
      new X509Certificate(credentials.certPem).raw,
    );
    expect(signatureIsValid(signerInfo, credentials.certPem)).toBe(true);
  });

  it('is accepted by openssl as a CAdES signature (independent check)', () => {
    const { cms, signedBytes } = inspectSignedPdf(signed);
    const directory = mkdtempSync(join(tmpdir(), 'cms-'));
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
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe('signPdf: timestamp hook', () => {
  it('passes the signature value to the provider and adds the token unsigned', async () => {
    const token = fakeToken(8000);
    const received: SignatureValue[] = [];
    const result = await signPdf({
      pdf,
      credentials,
      timestamp: (signatureValue) => {
        received.push(signatureValue);
        return Promise.resolve(token);
      },
    });

    const { signerInfo } = inspectSignedPdf(result);
    expect(Buffer.from(received[0] ?? [])).toEqual(
      Buffer.from(signerInfo.signature.valueBlock.valueHexView),
    );
    const attribute = findAttribute(
      signerInfo.unsignedAttrs?.attributes,
      SIGNATURE_TIMESTAMP_ATTRIBUTE,
    );
    expect(valueDer(attribute)).toEqual(token);
    expect(signatureIsValid(signerInfo, credentials.certPem)).toBe(true);
  });

  it('fails loudly when the token does not fit the placeholder', async () => {
    const timestamp = () => Promise.resolve(fakeToken(40_000));
    await expect(signPdf({ pdf, credentials, timestamp })).rejects.toThrow(/exceeds placeholder/);
  });
});

describe('signPdf: rejected input', () => {
  it('rejects an already signed PDF instead of breaking its signature', async () => {
    await expect(signPdf({ pdf: toPdfBytes(signed), credentials })).rejects.toThrow(
      /already signed/,
    );
  });

  it('rejects a wrong passphrase without leaking it', async () => {
    const wrong = { ...credentials, passphrase: toPassphrase('wrong-secret-value') };
    const failure = signPdf({ pdf, credentials: wrong });
    await expect(failure).rejects.toThrow(/private key/);
    await expect(failure).rejects.not.toThrow(/wrong-secret-value/);
  });

  it('rejects a certificate that does not match the key', async () => {
    const other = createTestIdentity({ passphrase });
    await expect(
      signPdf({ pdf, credentials: { ...credentials, certPem: other.certPem } }),
    ).rejects.toThrow(/does not match/);
  });
});

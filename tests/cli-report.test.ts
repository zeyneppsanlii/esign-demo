import { formatSigned, formatVerification } from '../src/cli/report.ts';
import type { TimestampStatus, VerifyOutcome } from '../src/cli/cli.types.ts';

const passing = {
  algorithmsAccepted: true,
  byteRangeCoversDocument: true,
  messageDigestMatches: true,
  signatureIsValid: true,
  signingCertificateIsBound: true,
};

function outcome(overrides: Partial<VerifyOutcome> = {}, checks = passing): VerifyOutcome {
  const valid = Object.values(checks).every(Boolean);
  return {
    file: 'signed.pdf',
    ok: valid,
    timestamp: { kind: 'absent' },
    report: {
      valid,
      checks,
      certificate: {
        subject: 'CN=TEST Signer',
        issuer: 'CN=TEST Signer',
        selfSigned: true,
        serialNumber: '1234',
        validityWhenChecked: 'within',
        validFrom: new Date('2026-01-01T00:00:00Z'),
        validTo: new Date('2027-01-01T00:00:00Z'),
      },
      signature: { value: new Uint8Array(4) },
    },
    ...overrides,
  };
}

describe('formatVerification', () => {
  it('shows a valid signature with every check', () => {
    const text = formatVerification(outcome());
    expect(text).toContain('Signature:   VALID');
    expect(text).toMatch(/document unchanged\W+yes/);
    expect(text).toMatch(/signature is valid\W+yes/);
    expect(text).toMatch(/covers the whole file\W+yes/);
    expect(text).toContain('CN=TEST Signer');
    expect(text).toContain('self-signed');
    expect(text).toContain('Result:      OK');
  });

  it('names the check that failed', () => {
    const text = formatVerification(outcome({}, { ...passing, messageDigestMatches: false }));
    expect(text).toContain('Signature:   NOT VALID');
    expect(text).toMatch(/document unchanged\W+NO/);
    expect(text).toContain('Result:      FAILED');
  });

  it.each<[TimestampStatus, string]>([
    [{ kind: 'absent' }, 'Timestamp:   none'],
    [{ kind: 'unchecked' }, 'Timestamp:   present, not checked (add --tsa-ca)'],
    [
      {
        kind: 'valid',
        info: {
          genTime: new Date('2026-12-02T19:45:57Z'),
          tsa: 'CN=Test TSA',
          serialNumber: '1',
          policy: '1.2.3',
        },
      },
      'Timestamp:   VALID',
    ],
    [{ kind: 'invalid', failed: ['imprintMatches'] }, 'Timestamp:   NOT VALID (imprintMatches)'],
  ])('describes the timestamp state %#', (timestamp, expected) => {
    expect(formatVerification(outcome({ timestamp }))).toContain(expected);
  });

  it('prints the timestamp time and TSA for a valid timestamp', () => {
    const text = formatVerification(
      outcome({
        timestamp: {
          kind: 'valid',
          info: {
            genTime: new Date('2026-12-02T19:45:57Z'),
            tsa: 'CN=Test TSA',
            serialNumber: '1',
            policy: '1.2.3',
          },
        },
      }),
    );
    expect(text).toContain('2026-12-02T19:45:57.000Z');
    expect(text).toContain('CN=Test TSA');
  });
});

describe('formatSigned', () => {
  it('names the level and the output file', () => {
    expect(formatSigned({ output: 'out.pdf', level: 'PAdES-B-T' })).toBe(
      'Signed (PAdES-B-T): out.pdf',
    );
  });
});

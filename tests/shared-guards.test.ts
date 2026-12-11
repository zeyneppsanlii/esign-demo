import { MAX_PDF_BYTES, PDF_TOO_LARGE_MESSAGE } from '../src/shared.constants.ts';
import {
  toCertificatePem,
  toPassphrase,
  toPdfBytes,
  toPrivateKeyPem,
} from '../src/shared.guards.ts';

describe('toPassphrase', () => {
  it('rejects an empty passphrase', () => {
    expect(() => toPassphrase('')).toThrow(/must not be empty/);
  });

  it('accepts any non-empty passphrase', () => {
    expect(toPassphrase('x')).toBe('x');
  });
});

describe('PEM guards', () => {
  it('accepts PEM headers and rejects other text', () => {
    expect(toPrivateKeyPem('-----BEGIN ENCRYPTED PRIVATE KEY-----\nabc')).toContain('PRIVATE KEY');
    expect(toCertificatePem('-----BEGIN CERTIFICATE-----\nabc')).toContain('CERTIFICATE');
    expect(() => toPrivateKeyPem('hello')).toThrow(/private key/);
    expect(() => toCertificatePem('hello')).toThrow(/certificate/);
  });
});

describe('toPdfBytes', () => {
  it('accepts data that starts with the %PDF- header', () => {
    expect(toPdfBytes(Buffer.from('%PDF-1.7 rest')).length).toBe(13);
  });

  it('rejects data without the header, whatever the file name was', () => {
    expect(() => toPdfBytes(Buffer.from('not a pdf'))).toThrow(/not a PDF/);
  });

  it('rejects files over the size limit', () => {
    const huge = Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(MAX_PDF_BYTES)]);
    expect(() => toPdfBytes(huge)).toThrow(/too large/);
  });

  it('uses one size message, stating the limit in MiB', () => {
    const huge = Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(MAX_PDF_BYTES)]);
    expect(PDF_TOO_LARGE_MESSAGE).toBe('The PDF is too large (limit: 10 MiB).');
    expect(() => toPdfBytes(huge)).toThrow(PDF_TOO_LARGE_MESSAGE);
  });
});

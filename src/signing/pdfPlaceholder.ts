import { pdflibAddPlaceholder } from '@signpdf/placeholder-pdf-lib';
import { SUBFILTER_ETSI_CADES_DETACHED } from '@signpdf/utils';
import { PDFDocument } from 'pdf-lib';
import { HEX_CHARACTERS_PER_BYTE } from '../shared.constants.ts';
import {
  NO_CONTACT_INFO,
  NO_LOCATION,
  SIGNATURE_CAPACITY_BYTES,
  SIGNATURE_REASON,
  SIGNER_NAME,
} from './signing.constants.ts';
import type { PlaceholderCommand } from './signing.types.ts';

export async function addSignaturePlaceholder({
  pdf,
  signingTime,
}: PlaceholderCommand): Promise<Buffer> {
  const document = await PDFDocument.load(pdf);
  pdflibAddPlaceholder({
    pdfDoc: document,
    reason: SIGNATURE_REASON,
    name: SIGNER_NAME,
    contactInfo: NO_CONTACT_INFO,
    location: NO_LOCATION,
    signingTime,
    subFilter: SUBFILTER_ETSI_CADES_DETACHED,
    signatureLength: SIGNATURE_CAPACITY_BYTES * HEX_CHARACTERS_PER_BYTE,
  });
  return Buffer.from(await document.save({ useObjectStreams: false }));
}

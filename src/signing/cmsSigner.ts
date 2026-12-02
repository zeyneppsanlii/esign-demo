import { Signer } from '@signpdf/signpdf';
import { buildCmsSignature } from './cms.ts';
import type { CmsSignerSettings } from './signing.types.ts';

export class CmsSigner extends Signer {
  private readonly settings: CmsSignerSettings;

  constructor(settings: CmsSignerSettings) {
    super();
    this.settings = settings;
  }

  override sign(content: Buffer): Promise<Buffer> {
    return buildCmsSignature({ ...this.settings, content });
  }
}

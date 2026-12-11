import type { Request, Response } from 'express';
import { toPdfBytes } from '../shared.guards.ts';
import { verifyPdf } from '../verification/verifyPdf.ts';
import {
  ERROR_CODES,
  NOTICE,
  PDF_CONTENT_TYPE,
  STATUS,
  TIMESTAMP_PRESENCE,
} from './api.constants.ts';
import type { VerifyResponseBody } from './api.types.ts';
import { HttpError } from './httpError.ts';
import type { VerificationReport } from '../verification/verification.types.ts';

function toResponseBody(report: VerificationReport): VerifyResponseBody {
  const { certificate } = report;
  return {
    valid: report.valid,
    checks: report.checks,
    certificate: {
      subject: certificate.subject,
      issuer: certificate.issuer,
      selfSigned: certificate.selfSigned,
      validFrom: certificate.validFrom.toISOString(),
      validTo: certificate.validTo.toISOString(),
    },
    timestamp:
      report.signature.timestampToken === undefined
        ? TIMESTAMP_PRESENCE.none
        : TIMESTAMP_PRESENCE.presentNotChecked,
    notice: NOTICE,
  };
}

export function verifyHandler(request: Request, response: Response): void {
  if (request.is(PDF_CONTENT_TYPE) === false) {
    throw new HttpError({
      status: STATUS.unsupportedMediaType,
      code: ERROR_CODES.unsupportedMediaType,
      message: `Send the PDF with Content-Type: ${PDF_CONTENT_TYPE}.`,
    });
  }
  const body: unknown = request.body;
  if (!Buffer.isBuffer(body) || body.length === 0) {
    throw new HttpError({
      status: STATUS.badRequest,
      code: ERROR_CODES.invalidInput,
      message: `Send the PDF as the request body with Content-Type: ${PDF_CONTENT_TYPE}.`,
    });
  }
  response.json(toResponseBody(verifyPdf({ pdf: toPdfBytes(body) })));
}

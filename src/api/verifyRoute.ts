import type { Request, Response } from 'express';
import { verifyPdf } from '../verification/verifyPdf.ts';
import { readPdfBody } from './requestBody.ts';
import { toVerifyResponse } from './verifyResponse.ts';

export function verifyHandler(request: Request, response: Response): void {
  response.json(toVerifyResponse(verifyPdf({ pdf: readPdfBody(request) })));
}

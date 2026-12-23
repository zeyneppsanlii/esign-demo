import { API_VERSION, HTTP_ERRORS, NOTICE, PDF_CONTENT_TYPE } from './api.constants.ts';
import type { OpenApiDocument } from './api.types.ts';

const errorResponse = (description: string): object => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

export const openApiDocument: OpenApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'esign-demo API',
    version: API_VERSION,
    description: `Verifies PAdES signatures in PDF files. ${NOTICE} Do not upload real documents: this is a public demo, PDFs sent to /verify are processed in memory, queued uploads are deleted after the check. Timestamps are reported as present but not checked.`,
  },
  tags: [
    { name: 'verification', description: 'Check the signature of a PDF' },
    { name: 'operations', description: 'Service status' },
  ],
  paths: {
    '/health': {
      get: {
        summary: 'Service status',
        tags: ['operations'],
        responses: {
          '200': {
            description: 'The service is running',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { status: { type: 'string', example: 'ok' } },
                },
              },
            },
          },
        },
      },
    },
    '/verify': {
      post: {
        summary: 'Verify the signature of a PDF',
        description:
          'Send the PDF as the raw request body. A document that was changed after signing is not an error: it is answered with status 200 and valid set to false.',
        tags: ['verification'],
        requestBody: {
          required: true,
          content: {
            [PDF_CONTENT_TYPE]: { schema: { type: 'string', format: 'binary' } },
          },
        },
        responses: {
          '200': {
            description: 'The verification report',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/VerifyResponse' } },
            },
          },
          '400': errorResponse(
            `Empty body, not a PDF or no verifiable signature (code ${HTTP_ERRORS.invalidInput.code})`,
          ),
          '413': errorResponse('The PDF is larger than 10 MiB'),
          '415': errorResponse(`The Content-Type is not ${PDF_CONTENT_TYPE}`),
          '429': errorResponse('Too many requests; try again in a minute'),
        },
      },
    },
  },
  components: {
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: { code: { type: 'string' }, message: { type: 'string' } },
          },
        },
      },
      VerifyResponse: {
        type: 'object',
        properties: {
          valid: { type: 'boolean' },
          checks: {
            type: 'object',
            properties: {
              algorithmsAccepted: { type: 'boolean' },
              byteRangeCoversDocument: { type: 'boolean' },
              messageDigestMatches: { type: 'boolean' },
              signatureIsValid: { type: 'boolean' },
              signingCertificateIsBound: { type: 'boolean' },
            },
          },
          certificate: {
            type: 'object',
            properties: {
              subject: { type: 'string' },
              issuer: { type: 'string' },
              selfSigned: { type: 'boolean' },
              validFrom: { type: 'string', format: 'date-time' },
              validTo: { type: 'string', format: 'date-time' },
              serialNumber: { type: 'string', description: 'Decimal' },
              validityWhenChecked: {
                type: 'string',
                enum: ['within', 'expired', 'not-yet-valid'],
                description: 'Against the time of this check, not of signing; not part of valid',
              },
            },
          },
          claimedSigningTime: {
            type: 'string',
            format: 'date-time',
            nullable: true,
            description: 'Written by the signer into the PDF; not proven',
          },
          timestamp: { type: 'string', enum: ['none', 'present-not-checked'] },
          notice: { type: 'string' },
        },
      },
    },
  },
};

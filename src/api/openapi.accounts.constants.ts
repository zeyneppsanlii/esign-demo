import type { OpenApiDocument } from './api.types.ts';
import { PDF_CONTENT_TYPE } from './api.constants.ts';
import { openApiDocument } from './openapi.constants.ts';

const failure = (description: string): object => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
});

const credentialsBody: object = {
  required: true,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', format: 'password', minLength: 12, maxLength: 128 },
        },
      },
    },
  },
};

const bearer = [{ bearerAuth: [] }];

export const openApiDocumentWithAccounts: OpenApiDocument = {
  ...openApiDocument,
  tags: [
    ...openApiDocument.tags,
    { name: 'accounts', description: 'Register and sign in' },
    { name: 'records', description: 'Your own verification records' },
  ],
  paths: {
    ...openApiDocument.paths,
    '/auth/register': {
      post: {
        summary: 'Create a user',
        tags: ['accounts'],
        requestBody: credentialsBody,
        responses: {
          '201': { description: 'The user was created' },
          '400': failure('The e-mail or password is missing or not acceptable'),
          '409': failure('The e-mail is already registered'),
          '429': failure('Too many attempts; try again in a minute'),
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Get a short lived access token',
        tags: ['accounts'],
        requestBody: credentialsBody,
        responses: {
          '200': { description: 'A bearer token valid for 15 minutes' },
          '400': failure('The e-mail or password is missing or not acceptable'),
          '401': failure('Wrong e-mail or password'),
          '429': failure('Too many attempts; try again in a minute'),
        },
      },
    },
    '/verifications': {
      post: {
        summary: 'Upload a PDF to be verified in the background',
        tags: ['records'],
        security: bearer,
        parameters: [{ name: 'fileName', in: 'query', schema: { type: 'string', maxLength: 255 } }],
        requestBody: {
          required: true,
          content: { [PDF_CONTENT_TYPE]: { schema: { type: 'string', format: 'binary' } } },
        },
        responses: {
          '202': { description: 'Queued; read the result at the Location address' },
          '400': failure('Not a PDF, empty body or bad file name'),
          '401': failure('Missing, expired or invalid token'),
          '413': failure('The PDF is larger than 10 MiB'),
          '415': failure(`The Content-Type is not ${PDF_CONTENT_TYPE}`),
          '429': failure('Too many requests; try again in a minute'),
          '503': failure('The job could not be queued'),
        },
      },
      get: {
        summary: 'List your verification records',
        tags: ['records'],
        security: bearer,
        responses: {
          '200': { description: 'Your newest records' },
          '401': failure('Missing, expired or invalid token'),
          '429': failure('Too many requests; try again in a minute'),
        },
      },
    },
    '/verifications/{id}': {
      get: {
        summary: 'Read one of your verification records',
        tags: ['records'],
        security: bearer,
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } },
        ],
        responses: {
          '200': { description: 'The record with its report' },
          '400': failure('The id is not valid'),
          '401': failure('Missing, expired or invalid token'),
          '404': failure('You have no record with this id'),
          '429': failure('Too many requests; try again in a minute'),
        },
      },
    },
  },
  components: {
    ...openApiDocument.components,
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
  },
};

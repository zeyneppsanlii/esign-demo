import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import * as pkijs from 'pkijs';
import type { StartTsaServerCommand, TsaServer } from './tsaServer.types.ts';

const REPLY_TYPE = 'application/timestamp-reply';
const OVERSIZE_BYTES = 200_000;

async function readBody(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) {
    chunks.push(Buffer.from(chunk as Uint8Array));
  }
  return Buffer.concat(chunks);
}

function rejectionResponse(): Buffer {
  const response = new pkijs.TimeStampResp({
    status: new pkijs.PKIStatusInfo({ status: pkijs.PKIStatus.rejection }),
  });
  return Buffer.from(response.toSchema().toBER());
}

export async function startTsaServer({
  tsa,
  behavior = 'normal',
}: StartTsaServerCommand): Promise<TsaServer> {
  let count = 0;
  let firstReply: Buffer | undefined;

  const server = createServer((request, response) => {
    void readBody(request).then((body) => {
      count += 1;
      if (behavior === 'hang') {
        return;
      }
      if (behavior === 'serverError') {
        response.writeHead(500).end();
        return;
      }
      if (behavior === 'wrongContentType') {
        response.writeHead(200, { 'Content-Type': 'text/html' }).end(tsa.reply(body));
        return;
      }
      if (behavior === 'oversize') {
        response.writeHead(200, { 'Content-Type': REPLY_TYPE }).end(Buffer.alloc(OVERSIZE_BYTES));
        return;
      }
      const reply = behavior === 'rejection' ? rejectionResponse() : tsa.reply(body);
      firstReply ??= reply;
      response
        .writeHead(200, { 'Content-Type': REPLY_TYPE })
        .end(behavior === 'replay' ? firstReply : reply);
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;

  return {
    url: `http://127.0.0.1:${String(port)}/tsr`,
    requestCount: () => count,
    stop: () =>
      new Promise<void>((resolve) => {
        server.closeAllConnections();
        server.close(() => {
          resolve();
        });
      }),
  };
}

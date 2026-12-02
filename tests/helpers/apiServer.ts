import type { AddressInfo } from 'node:net';
import { createApp } from '../../src/api/app.ts';
import type { RunningApi, StartApiCommand } from './apiServer.types.ts';

export function startApi({ rateLimitMax }: StartApiCommand = {}): Promise<RunningApi> {
  const app = createApp(rateLimitMax === undefined ? {} : { rateLimitMax });
  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as AddressInfo;
      resolve({
        url: `http://127.0.0.1:${String(port)}`,
        stop: () =>
          new Promise<void>((done) => {
            server.closeAllConnections();
            server.close(() => {
              done();
            });
          }),
      });
    });
  });
}

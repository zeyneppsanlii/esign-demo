import {
  SHUTDOWN_GRACE_MS,
  SHUTDOWN_SIGNALS,
  HEADERS_TIMEOUT_MS,
  LISTEN_HOST,
  REQUEST_TIMEOUT_MS,
} from './api.constants.ts';
import { createApp } from './app.ts';
import { readConfig } from './config.ts';

const { port, trustProxyHops } = readConfig({ env: process.env });
const app = createApp(trustProxyHops === undefined ? {} : { trustProxyHops });

const server = app.listen(port, LISTEN_HOST, () => {
  console.log(`esign-demo API listening on port ${String(port)}. Docs: /docs`);
});
server.requestTimeout = REQUEST_TIMEOUT_MS;
server.headersTimeout = HEADERS_TIMEOUT_MS;

function shutdown(): void {
  server.close();
  setTimeout(() => {
    process.exit(1);
  }, SHUTDOWN_GRACE_MS).unref();
}

for (const signal of SHUTDOWN_SIGNALS) {
  process.on(signal, shutdown);
}

import {
  ACCOUNT_MODE,
  SHUTDOWN_GRACE_MS,
  SHUTDOWN_SIGNALS,
  HEADERS_TIMEOUT_MS,
  LISTEN_HOST,
  REQUEST_TIMEOUT_MS,
} from './api.constants.ts';
import { readAccountServices } from './accountServices.ts';
import { createApp } from './app.ts';
import { readConfig } from './config.ts';

const { port, trustProxyHops } = readConfig({ env: process.env });
const connected = readAccountServices({ env: process.env });
const app = createApp({
  ...(trustProxyHops !== undefined && { trustProxyHops }),
  ...(connected && { accounts: connected.accounts }),
});

const server = app.listen(port, LISTEN_HOST, () => {
  console.log(
    `esign-demo API listening on port ${String(port)}. Docs: /docs. Accounts: ${connected ? ACCOUNT_MODE.on : ACCOUNT_MODE.off}.`,
  );
});
server.requestTimeout = REQUEST_TIMEOUT_MS;
server.headersTimeout = HEADERS_TIMEOUT_MS;

function shutdown(): void {
  server.close(() => {
    void connected?.disconnect();
  });
  setTimeout(() => {
    process.exit(1);
  }, SHUTDOWN_GRACE_MS).unref();
}

for (const signal of SHUTDOWN_SIGNALS) {
  process.on(signal, shutdown);
}

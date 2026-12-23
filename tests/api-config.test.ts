import { readConfig } from '../src/api/config.ts';

describe('readConfig', () => {
  it('uses port 3000 and no proxy setting by default', () => {
    expect(readConfig({ env: {} })).toEqual({ port: 3000, host: '127.0.0.1' });
  });

  it('reads the port and the number of proxies in front of the service', () => {
    expect(readConfig({ env: { PORT: '8080', TRUST_PROXY_HOPS: '1' } })).toEqual({
      port: 8080,
      host: '127.0.0.1',
      trustProxyHops: 1,
    });
    expect(readConfig({ env: { TRUST_PROXY_HOPS: '0' } })).toEqual({
      port: 3000,
      host: '127.0.0.1',
      trustProxyHops: 0,
    });
  });

  it.each(['0.0.0.0', '::1'])('listens on %s when asked to', (host) => {
    expect(readConfig({ env: { HOST: host } }).host).toBe(host);
  });

  it.each(['', 'localhost', '300.0.0.1', 'example.com'])('rejects the host %j', (host) => {
    expect(() => readConfig({ env: { HOST: host } })).toThrow(/HOST must be/);
  });

  it.each(['abc', '0', '70000', '80.5', '-1', ''])('rejects the port %j', (port) => {
    expect(() => readConfig({ env: { PORT: port } })).toThrow(/PORT must be/);
  });

  it.each(['11', 'x', '-1'])('rejects %j proxies', (hops) => {
    expect(() => readConfig({ env: { TRUST_PROXY_HOPS: hops } })).toThrow(
      /TRUST_PROXY_HOPS must be/,
    );
  });
});

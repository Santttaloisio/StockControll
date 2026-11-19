import type { AddressInfo } from 'node:net';

process.env.NODE_ENV = 'production';
process.env.CORS_ORIGINS = 'https://stockcontroll.example.pages.dev';

const { app } = await import('../src/app.js');
const server = app.listen(0, '127.0.0.1');

try {
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const allowedOrigin = 'https://stockcontroll.example.pages.dev';
  const allowedPreflight = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'OPTIONS',
    headers: {
      origin: allowedOrigin,
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'authorization,content-type'
    }
  });

  if (
    allowedPreflight.status !== 204 ||
    allowedPreflight.headers.get('access-control-allow-origin') !== allowedOrigin
  ) {
    throw new Error('Configured frontend origin did not pass the CORS preflight.');
  }

  const rejectedPreflight = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'OPTIONS',
    headers: {
      origin: 'https://untrusted.example',
      'access-control-request-method': 'POST'
    }
  });

  if (rejectedPreflight.status !== 403) {
    throw new Error('Unconfigured frontend origin was not rejected.');
  }

  console.info('Configured frontend CORS origin and rejected-origin checks passed.');
} finally {
  if (server.listening) {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
}

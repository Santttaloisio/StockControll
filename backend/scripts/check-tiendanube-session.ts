import { randomBytes } from 'node:crypto';
import { SignJWT } from 'jose';
import { verifyTiendanubeSessionToken } from '../src/modules/auth/tiendanube-session.service.js';

const secret = randomBytes(32).toString('hex');
process.env.TIENDANUBE_CLIENT_SECRET = secret;
process.env.TIENDANUBE_CLIENT_ID = '12345';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const validToken = await new SignJWT({ user_id: '987654321' })
  .setProtectedHeader({ alg: 'HS256' })
  .setAudience('12345')
  .setIssuedAt()
  .setExpirationTime('5m')
  .sign(new TextEncoder().encode(secret));

assert(
  (await verifyTiendanubeSessionToken(validToken)) === '987654321',
  'A valid Tiendanube session token was not accepted.'
);

const wrongStoreToken = await new SignJWT({ user_id: 'not-a-store-id' })
  .setProtectedHeader({ alg: 'HS256' })
  .setIssuedAt()
  .setExpirationTime('5m')
  .sign(new TextEncoder().encode(secret));
assert(
  (await verifyTiendanubeSessionToken(wrongStoreToken)) === null,
  'A token with an invalid store ID was accepted.'
);

const wrongAudienceToken = await new SignJWT({ user_id: '987654321' })
  .setProtectedHeader({ alg: 'HS256' })
  .setAudience('another-app')
  .setIssuedAt()
  .setExpirationTime('5m')
  .sign(new TextEncoder().encode(secret));
assert(
  (await verifyTiendanubeSessionToken(wrongAudienceToken)) === null,
  'A token intended for another app was accepted.'
);

const expiredToken = await new SignJWT({ user_id: '987654321' })
  .setProtectedHeader({ alg: 'HS256' })
  .setIssuedAt()
  .setExpirationTime('0s')
  .sign(new TextEncoder().encode(secret));
assert(
  (await verifyTiendanubeSessionToken(expiredToken)) === null,
  'An expired Tiendanube session token was accepted.'
);

console.info('Tiendanube session token checks passed.');

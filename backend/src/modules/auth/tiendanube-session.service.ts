import { jwtVerify } from 'jose';
import { TiendanubeConnection } from '../../database/models/index.js';

const storeIdPattern = /^[0-9]+$/;

export async function verifyTiendanubeSessionToken(token: string): Promise<string | null> {
  const clientSecret = process.env.TIENDANUBE_CLIENT_SECRET?.trim();
  const clientId = process.env.TIENDANUBE_CLIENT_ID?.trim();
  if (!clientSecret || !clientId) {
    return null;
  }

  let payload;
  try {
    ({ payload } = await jwtVerify(token, new TextEncoder().encode(clientSecret), {
      algorithms: ['HS256']
    }));
  } catch {
    return null;
  }

  if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) {
    return null;
  }

  if (
    payload.aud !== undefined &&
    !(payload.aud === clientId || (Array.isArray(payload.aud) && payload.aud.includes(clientId)))
  ) {
    return null;
  }

  const externalStoreId = payload.store_id ?? payload.user_id;
  if (typeof externalStoreId !== 'string' && typeof externalStoreId !== 'number') {
    return null;
  }
  if (!storeIdPattern.test(String(externalStoreId))) {
    return null;
  }

  return String(externalStoreId);
}

export async function resolveTiendanubeSession(token: string): Promise<string | null> {
  const externalStoreId = await verifyTiendanubeSessionToken(token);
  if (!externalStoreId) return null;

  const connection = await TiendanubeConnection.findOne({
    where: { externalStoreId, isActive: true },
    attributes: ['storeId']
  });

  return connection?.storeId ?? null;
}

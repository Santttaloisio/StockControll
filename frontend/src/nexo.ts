import {
  ACTION_NAVIGATE_SYNC,
  connect,
  create,
  getSessionToken,
  getStoreInfo,
  iAmReady,
  syncPathname,
} from '@tiendanube/nexo'

const clientId = import.meta.env.VITE_TIENDANUBE_CLIENT_ID?.trim() ?? ''

export const isTiendanubeEmbedded = import.meta.env.PROD || Boolean(clientId)
export const nexoClient = clientId ? create({ clientId }) : null

let connectionPromise: Promise<void> | undefined
let readySent = false

export async function connectTiendanubeAdmin(): Promise<void> {
  if (!nexoClient) {
    throw new Error('Falta configurar VITE_TIENDANUBE_CLIENT_ID para abrir StockControll desde Tiendanube.')
  }

  if (!connectionPromise) {
    connectionPromise = connect(nexoClient).catch((error: unknown) => {
      connectionPromise = undefined
      throw error
    })
  }

  await connectionPromise
  if (!readySent) {
    readySent = true
    iAmReady(nexoClient)
  }
}

export function subscribeToTiendanubeNavigation(onNavigate: (pathname: string) => void): () => void {
  if (!nexoClient) return () => {}

  return nexoClient.suscribe(ACTION_NAVIGATE_SYNC, (payload: { pathname?: string }) => {
    if (typeof payload?.pathname === 'string') onNavigate(payload.pathname)
  })
}

export function syncTiendanubePathname(pathname: string): void {
  if (nexoClient) syncPathname(nexoClient, pathname)
}

export async function getTiendanubeSessionToken(): Promise<string> {
  if (!nexoClient) {
    throw new Error('No se pudo conectar con el administrador de Tiendanube.')
  }
  return getSessionToken(nexoClient)
}

export async function getTiendanubeStoreName(): Promise<string> {
  if (!nexoClient) {
    throw new Error('No se pudo conectar con el administrador de Tiendanube.')
  }
  const storeInfo = await getStoreInfo(nexoClient)
  return storeInfo.name
}

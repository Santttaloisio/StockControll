# Backend local

## Configuración inicial

Desde la raíz del proyecto:

1. Copiá `.env.example` a `.env`.
2. Elegí una contraseña local para `DB_PASSWORD`.
3. Generá una clave JWT con `node -p "require('node:crypto').randomBytes(32).toString('hex')"` y guardala en `AUTH_JWT_SECRET`. No la subas a Git ni la compartas.
4. Iniciá PostgreSQL y aplicá las migraciones:

   ```powershell
   docker compose up -d
   npm run db:migrate --prefix backend
   ```

5. Para crear la cuenta inicial, completá temporalmente `BOOTSTRAP_STORE_NAME`, `BOOTSTRAP_EMAIL` y `BOOTSTRAP_PASSWORD` en `.env`. Usá una contraseña de al menos 12 caracteres. Ejecutá:

   ```powershell
   npm run auth:bootstrap --prefix backend
   ```

   El comando solo crea el primer usuario y se niega a continuar si ya existe uno. Anotá el ID de la tienda interna que imprime; se usa para autorizar la integración. Después, borrá los tres valores `BOOTSTRAP_*` de `.env`.
6. Iniciá la API:

   ```powershell
   npm run dev --prefix backend
   ```

### Despliegue piloto en Koyeb + Neon

Configurá el backend en Koyeb con el directorio de trabajo `backend`, comando de build `npm run build` y comando de inicio `npm start`. Usá la URL PostgreSQL de Neon como `DATABASE_URL`; la aplicación valida TLS cuando se configura esta variable. No hace falta configurar las variables `DB_*`.

En Koyeb configurá estas variables desde el panel, nunca subas secretos al repositorio:

- `DATABASE_URL`: cadena de conexión PostgreSQL de Neon.
- `AUTH_JWT_SECRET`: clave aleatoria de producción, distinta de la local.
- `NODE_ENV`: `production`.
- `CORS_ORIGINS`: origen exacto del proyecto Cloudflare Pages, por ejemplo `https://mi-proyecto.pages.dev`, sin `/` al final.
- `TIENDANUBE_CLIENT_ID`, `TIENDANUBE_CLIENT_SECRET`, `TIENDANUBE_TOKEN_ENCRYPTION_KEY` y `TIENDANUBE_USER_AGENT`.
- `TIENDANUBE_REDIRECT_URI`: URL pública de Koyeb terminada en `/api/integrations/tiendanube/callback`.
- Koyeb proporciona `PORT`; en local, el servidor sigue usando `APP_PORT` (o 3000 si no está definido).

El CLI de Neon agrega a `.env` una conexión agrupada en `DATABASE_URL` y una directa en `DATABASE_URL_UNPOOLED`. La aplicación usa la agrupada; `npm run db:migrate --prefix backend` selecciona automáticamente la directa para aplicar el esquema. La instalación integrada crea automáticamente el registro de la tienda al completar OAuth; no ejecutes `auth:bootstrap` para producción.

**Limitación del piloto gratuito:** Koyeb Free puede escalar a cero tras una hora sin tráfico; un monitor externo consultando `/health` cada 50 minutos puede reducir las pausas, pero no garantiza disponibilidad ni entrega de webhooks. Neon Free también suspende el cómputo tras inactividad y tiene cuotas de uso. No se debe considerar esta configuración una garantía de operación continua.

Para desarrollo local, dejá `DATABASE_URL` vacío y usá las variables `DB_*` y Docker Compose como antes. El login propio y `auth:bootstrap` quedan disponibles para desarrollo local; la versión de producción usa el contexto autenticado de Tiendanube.

### Recuperar el acceso de la cuenta propietaria

Si olvidaste el email, ejecutá `npm run auth:reset-owner --prefix backend` para mostrar localmente los emails de las cuentas propietarias. Para cambiar la contraseña, cargá el email elegido y una contraseña nueva (mínimo 12 caracteres) en variables temporales de PowerShell y ejecutá el mismo comando. No vuelvas a usar `auth:bootstrap`: solo funciona cuando todavía no hay usuarios.

## Aplicación integrada de Tiendanube

StockControll se carga dentro del administrador de Tiendanube. Nexo obtiene un token de sesión firmado por Tiendanube para las solicitudes al backend; no se solicita un usuario ni contraseña propios en producción. La conexión OAuth de la instalación crea el registro interno de la tienda y guarda el token de API cifrado.

1. En el Portal de Partners, elegí el formato de aplicación integrada y configurá la URL del panel con la URL pública de Cloudflare Pages.
2. Configurá los permisos `read_products`, `write_products` y `read_orders`. Esta primera versión usa una ubicación única y no necesita permisos de ubicaciones.
3. Configurá la URL de retorno HTTPS de Koyeb terminada en `/api/integrations/tiendanube/callback`.
4. En Cloudflare Pages, definí `VITE_API_URL` con la URL de Koyeb y `VITE_TIENDANUBE_CLIENT_ID` con el ID público de la app. En Koyeb, definí las variables listadas arriba, incluida la misma app ID y el secreto privado.
5. Generá una clave de cifrado independiente y guardala en `TIENDANUBE_TOKEN_ENCRYPTION_KEY`:

   ```powershell
   node -p "require('node:crypto').randomBytes(32).toString('hex')"
   ```

6. Configurá `TIENDANUBE_USER_AGENT` con el nombre de la aplicación y un email de contacto o URL.
7. Instalá la app en una tienda de prueba. Tiendanube debe volver al callback de Koyeb con el código OAuth; el backend crea la tienda y confirma la instalación. Después abrí StockControll desde Aplicaciones en el admin y probá importar el catálogo.
8. La importación completa registra webhooks de pedidos para `order/created`, `order/updated`, `order/edited`, `order/paid`, `order/cancelled` y `order/voided`. Un pedido descuenta stock interno al crearse; si se cancela o anula, se revierte ese movimiento. Esta sincronización no escribe cambios de stock en Tiendanube.
9. Desde Estadísticas, sincronizá pedidos anteriores. La importación es paginada e idempotente y no altera el stock. Se admiten hasta 10.000 pedidos por sincronización.

Durante el desarrollo local, el login propio sigue disponible. Para probar Nexo se necesita una URL HTTPS pública y configurar temporalmente la app de prueba para apuntar a esa URL.

## Autenticación y rutas

- En producción, el frontend obtiene con Nexo un JWT de sesión firmado por Tiendanube y lo envía como `Authorization: Bearer <token>`. El backend verifica la firma con `TIENDANUBE_CLIENT_SECRET` y limita el acceso a la tienda instalada.
- El login `POST /api/auth/login` y `auth:bootstrap` están disponibles solo en desarrollo local. En producción, el cliente entra desde el administrador de Tiendanube y no necesita una cuenta ni contraseña StockControll.
- `GET /api/stores/:storeId/inventory/balances` requiere membresía en esa tienda. Acepta filtros opcionales `productVariantId` y `locationId`.
- `POST /api/stores/:storeId/inventory/movements` requiere rol `owner`, `admin` o `manager`. El rol `staff` puede consultar saldos, pero no modificar el inventario.
- `GET /api/stores/:storeId/inventory/settings` devuelve el umbral de stock bajo de la tienda. `PATCH` con `{"lowStockThreshold":0}` lo modifica y requiere rol `owner` o `admin`. El umbral inicial es 0; se consideran bajas las variantes con esa cantidad o menos.

El `storeId` se toma de la ruta y se verifica contra la tienda asociada a la sesión autenticada o contra las membresías del usuario local. No se acepta un `storeId` en el cuerpo del movimiento. El registro público y la gestión de usuarios se mantienen deshabilitados.

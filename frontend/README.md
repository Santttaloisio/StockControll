# StockControll frontend

The React/Vite dashboard is designed to run as an integrated app inside the Tiendanube admin. In production, Nexo provides the signed store session; the dashboard does not ask for a separate StockControll login. A local login remains available for development.

## Run locally

Start PostgreSQL and the backend from the repository root:

```powershell
docker compose up -d
npm run dev --prefix backend
```

In another terminal, start the frontend:

```powershell
npm run dev --prefix frontend
```

Open the local URL printed by Vite (usually `http://localhost:5173`). Vite proxies `/api` requests to the backend at `http://localhost:3000`.

## Publicar el piloto en Cloudflare Pages

Creá el proyecto Pages conectado al repositorio con:

- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Environment variable:** `VITE_API_URL`, con el origen público de la API Koyeb (por ejemplo, `https://mi-api.koyeb.app`, sin `/` final).
- **Environment variable:** `VITE_TIENDANUBE_CLIENT_ID`, with the public application ID from the Tiendanube Partners Portal.

En el Portal de Partners configurá la URL del panel con el sitio de Cloudflare Pages y el callback posterior a la instalación con `https://<api-koyeb>/api/integrations/tiendanube/callback`. `CORS_ORIGINS` en Koyeb debe contener el origen exacto de Pages, sin barra final. La API y Tiendanube requieren HTTPS. Conservá el proxy de Vite para desarrollo local; si `VITE_API_URL` está vacío, el navegador sigue usando `/api` a través del proxy.

El plan gratuito elegido es para un piloto: Koyeb puede dormir si no recibe tráfico y Neon suspende la base tras inactividad. Un monitor periódico a `/health` puede reducir el tiempo dormido, pero no garantiza que los webhooks siempre se procesen sin demora.

In production, every API request uses a short-lived Nexo session token verified by the backend and scoped to the installed Tiendanube store. The app creates that store's StockControll record during Tiendanube OAuth installation. Importing the catalog reads from Tiendanube and stores products, variants, and initial stock; it does not write stock changes back to Tiendanube. After the complete catalog import, the backend enables order webhooks: new orders update internal stock, cancellations reverse the movement, and payment status is recorded for later sales statistics.

The low-stock card starts with a threshold of zero, so it counts only variants with no available units. Store owners and admins can expand the card and save a different non-negative threshold; the setting is shared by store members.

The main navigation separates **Productos**, **Movimientos**, and **Estadísticas** into independent views; only the selected view is displayed. The product catalog shows the first Tiendanube product photo when available; re-import the catalog to refresh product photos. The **Estadísticas** view has three tabs: **Más vendidos** ranks products and shows sales by variant, **Estacionalidad** charts monthly sales for one selected product, and **Tendencias** compares product demand over two periods. Trends compare the last three complete months with the three before them. Only paid, non-cancelled orders count. Owners/admins can import historical orders from this section; that import does not alter inventory.

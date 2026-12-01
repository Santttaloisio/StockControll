import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ErrorBoundary } from '@tiendanube/nexo'
import { nexoClient } from './nexo'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {nexoClient ? <ErrorBoundary nexo={nexoClient}><App /></ErrorBoundary> : <App />}
  </StrictMode>,
)

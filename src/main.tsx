import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './css/index.css'
import App from './App.tsx'
import { DataProvider } from '@/context/data-context'
import { FavoritosProvider } from '@/context/favoritos-context'

registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    if (!registration) return
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        registration.update()
      }
    })
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DataProvider>
      <FavoritosProvider>
        <App />
      </FavoritosProvider>
    </DataProvider>
  </StrictMode>,
)
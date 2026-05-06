import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'

// Renderizado principal de la aplicación
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// --- REGISTRO DEL SERVICE WORKER (PWA) ---
// Este bloque permite que la app funcione offline y sea instalable
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('SW registrado con éxito: ', registration.scope);
      })
      .catch(error => {
        console.warn('Fallo al registrar el SW: ', error);
      });
  });
}
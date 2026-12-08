import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
// Service Worker para PWA (Instalação e Cache Offline)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => {
        console.log('[PWA] Service Worker registrado com sucesso em /sw.js:', reg.scope);
      })
      .catch((err) => {
        console.warn('[PWA] Info registro /sw.js:', err);
      });
  });
}

createRoot(document.getElementById('root')!).render(<App />);

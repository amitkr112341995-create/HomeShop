import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Ensure any previously installed dev service worker does not serve stale cached assets
if ('serviceWorker' in navigator && import.meta.env.DEV) {
  navigator.serviceWorker.getRegistrations().then((regs) => {
    for (const reg of regs) {
      reg.unregister().catch(() => {});
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);

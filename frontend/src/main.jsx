import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

(() => {
  let theme = 'dark';
  try {
    const stored = localStorage.getItem('ks_theme');
    if (stored === 'light' || stored === 'dark') theme = stored;
    else if (window.matchMedia?.('(prefers-color-scheme: light)').matches) theme = 'light';
  } catch {  }
  document.documentElement.dataset.theme = theme;
})();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);

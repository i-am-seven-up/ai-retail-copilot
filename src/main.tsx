import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import './design/fonts';
import './design/tokens.css';
import { router } from './app/router';
import { useDemo } from './store/useDemo';

(window as unknown as { __demo: typeof useDemo }).__demo = useDemo;

if (typeof document !== 'undefined' && !document.querySelector('link[rel~="icon"]')) {
  const iconLink = document.createElement('link');
  iconLink.rel = 'icon';
  iconLink.href = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>';
  document.head.appendChild(iconLink);
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>
  );
}

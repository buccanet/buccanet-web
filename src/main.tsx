import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/App';
import { wallet } from './features/try/api/wallet';
import { direction, locale } from './i18n/locale';
import './styles/app.css';

document.documentElement.lang = locale;
document.documentElement.dir = direction;

// From version 0.2.5, the TensorPass app for Android sends a visitor's first hand over to
// https://app.buccanet.com/#tensorpass-bind=<session>.<code>. The AI Connect client takes that code from the address
// when it is built, so the home page builds it before the router renders.
if (window.location.pathname === '/') {
  wallet();
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

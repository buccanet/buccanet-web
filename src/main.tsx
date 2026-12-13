import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app/App';
import { direction, locale } from './i18n/locale';
import './styles/app.css';

document.documentElement.lang = locale;
document.documentElement.dir = direction;

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

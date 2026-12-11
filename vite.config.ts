import path from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * The relay is proxied under /api so the page and the relay share one origin, as in production: the one on 8758 by
 * default, or the one `BUCCANET_RELAY` names, such as a test relay on another port.
 * Assets are never inlined as data URLs: the relay's Content-Security-Policy allows fonts from 'self' only.
 */
const relay = process.env.BUCCANET_RELAY ?? 'http://127.0.0.1:8758';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  build: { assetsInlineLimit: 0 },
  server: {
    host: '127.0.0.1',
    proxy: { '/api': relay },
  },
});

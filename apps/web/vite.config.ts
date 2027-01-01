import { readFileSync } from 'fs';
import path from 'path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// A verziószám egyetlen forrása a gyökér `package.json` (TICKET-44); a web `__APP_VERSION__`-ként kapja.
const { version: appVersion } = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../package.json'), 'utf8'),
) as { version: string };

// A `main` (főcím) és a `beta` ág Cloudflare buildje béta build (`shared/config/beta.ts`): valódi
// vendégek használják. Helyben `VITE_BETA=true`.
if (['main', 'beta'].includes(process.env.WORKERS_CI_BRANCH ?? '')) process.env.VITE_BETA = 'true';

// A `VITE_API_URL` nélküli Cloudflare build is a közös API-t hívja, ne a látogató saját gépét
// (`localhost`): a főcím emiatt nem töltött be adatot. A Cloudflare-ben megadott érték az erősebb.
if (process.env.WORKERS_CI_BRANCH && !process.env.VITE_API_URL) {
  process.env.VITE_API_URL = 'https://reform-studio-api.onrender.com/api';
}

export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@reform/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
    },
  },
  server: {
    port: 5173,
  },
});

import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';

// Dirección pública del sitio. Orden de prioridad:
//   1. variable SITE_URL (la pasa el workflow de GitHub Pages)
//   2. "url" en content/sitio.json (para Cloudflare u otro hosting con dominio propio)
//   3. localhost, para trabajar en la compu
// BASE_PATH solo hace falta si el sitio vive en una subcarpeta (GitHub Pages de proyecto).
const sitio = JSON.parse(readFileSync(new URL('./content/sitio.json', import.meta.url), 'utf8'));
const site = process.env.SITE_URL || sitio.url || 'http://localhost:4321';
const base = process.env.BASE_PATH || '/';

if (!process.env.SITE_URL && !sitio.url && (process.env.CI || process.env.WORKERS_CI)) {
  console.warn(
    '\n⚠  Falta la dirección del sitio: completá "url" en content/sitio.json.\n' +
      '   Hasta entonces los enlaces canónicos, el sitemap y el RSS apuntan a localhost.\n',
  );
}

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});

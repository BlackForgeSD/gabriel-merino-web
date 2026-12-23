import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  output: 'server',
  adapter: node({ mode: 'standalone', bodySizeLimit: 100_000_000 }),
  trailingSlash: 'ignore',
  devToolbar: { enabled: false },
});

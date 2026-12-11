import { recurso } from '../lib/contenido.js';

export function GET({ site }) {
  const txt = `User-agent: *
Allow: /
Disallow: ${recurso('admin/')}

Sitemap: ${new URL(recurso('sitemap.xml'), site).href}
`;
  return new Response(txt, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

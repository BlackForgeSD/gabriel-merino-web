import { archivoPublico } from '../server/publico.ts';
import { ruta } from '../lib/contenido.js';

const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function GET({ site }) {
  const { items } = await archivoPublico();
  site = process.env.SITE_URL || site;
  const abs = (p) => new URL(p, site).href;
  const fechaRss = (f) => {
    const [a, m = 1, d = 1] = String(f || '').split('-').map(Number);
    return a ? new Date(Date.UTC(a, m - 1, d, 12)).toUTCString() : '';
  };
  const cuerpo = items
    .slice(0, 60)
    .map(
      (it) => `    <item>
      <title>${esc(it.title)}</title>
      <link>${abs(ruta('es', `p/${it.id}`))}</link>
      <guid isPermaLink="true">${abs(ruta('es', `p/${it.id}`))}</guid>
      ${it.date ? `<pubDate>${fechaRss(it.date)}</pubDate>` : ''}
      <category>${esc(it.kind || it.type)}</category>
      <description>${esc([it.summary, it.source].filter(Boolean).join(' — '))}</description>
    </item>`,
    )
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Gabriel Merino</title>
    <link>${abs(ruta('es'))}</link>
    <description>Notas, textos académicos, libros, videos y radio de Gabriel Merino.</description>
    <language>es</language>
${cuerpo}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}

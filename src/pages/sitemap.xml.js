import { items, ruta, IDIOMAS, TIPOS, SECCIONES, temasConConteo } from '../lib/contenido.js';

export function GET({ site }) {
  const caminos = [
    '',
    'archivo',
    'sobre',
    ...TIPOS.map((tp) => SECCIONES[tp]),
    ...temasConConteo.map((x) => `tema/${x.tema}`),
    ...items.map((it) => `p/${it.id}`),
  ];
  const urls = IDIOMAS.flatMap((l) => caminos.map((c) => `  <url><loc>${new URL(ruta(l, c), site).href}</loc></url>`));
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}

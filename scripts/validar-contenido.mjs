// Revisa content/publicaciones.json antes de construir el sitio.
// Corta el build si hay un error que rompería páginas (ids repetidos, tipo inválido…).
import { readFileSync } from 'node:fs';
import { TIPOS, TEMAS } from '../src/lib/taxonomia.js';

const datos = JSON.parse(readFileSync(new URL('../content/publicaciones.json', import.meta.url), 'utf8'));
JSON.parse(readFileSync(new URL('../content/sitio.json', import.meta.url), 'utf8'));

const errores = [];
const avisos = [];
const vistos = new Set();

if (!Array.isArray(datos.items)) errores.push('publicaciones.json: falta la lista "items".');

for (const [i, it] of (datos.items || []).entries()) {
  const donde = `#${i} (${it.id || it.title || 'sin id'})`;
  if (!it.id || !/^[a-z0-9][a-z0-9-]*$/.test(it.id)) errores.push(`${donde}: id inválido.`);
  if (vistos.has(it.id)) errores.push(`${donde}: id repetido.`);
  vistos.add(it.id);
  if (!it.title || !String(it.title).trim()) errores.push(`${donde}: falta el título.`);
  if (!TIPOS.includes(it.type)) errores.push(`${donde}: tipo "${it.type}" inválido.`);
  if (it.date && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(it.date)) errores.push(`${donde}: fecha "${it.date}" inválida (AAAA, AAAA-MM o AAAA-MM-DD).`);
  if (it.url && !/^https?:\/\//.test(it.url)) errores.push(`${donde}: el enlace tiene que empezar con http(s)://.`);
  for (const tm of it.topics || []) if (!TEMAS.includes(tm)) avisos.push(`${donde}: tema desconocido "${tm}".`);
  if (!it.lang) avisos.push(`${donde}: sin idioma.`);
}

if (datos.destacada && !vistos.has(datos.destacada)) avisos.push(`La publicación destacada "${datos.destacada}" no existe; se usa la más reciente.`);

for (const a of avisos) console.warn('aviso:', a);
if (errores.length) {
  for (const e of errores) console.error('ERROR:', e);
  process.exit(1);
}
console.log(`Contenido OK: ${datos.items.length} publicaciones.`);

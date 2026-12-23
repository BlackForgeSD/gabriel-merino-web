// Trae los videos nuevos de los canales de YouTube de Gabriel y los suma a
// PostgreSQL. Lo corre Railway Cron una vez por día.
//
// Usa el feed público de cada canal (los últimos 15 videos), así que no hace
// falta ninguna clave. Si YouTube no responde, avisa y no toca nada.
//
//   node scripts/sync-youtube.mjs            trae y guarda
//   node scripts/sync-youtube.mjs --probar   muestra qué agregaría, sin guardar

import { fileURLToPath } from 'node:url';
import { temasDe } from './temas.mjs';

const entidades = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export const decodificar = (s) =>
  String(s || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, n) => entidades[n]);

export function limpiarTitulo(t) {
  return decodificar(t)
    .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}️‍]/gu, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s|·\-–—]+|[\s|·\-–—]+$/g, '')
    .trim();
}

export function slug(s, maximo = 64) {
  let base = String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (base.length > maximo) base = base.slice(0, maximo).replace(/-[^-]*$/, '');
  return base || 'video';
}

/** Lee el feed Atom de un canal y devuelve [{ id, titulo, fecha, descripcion }]. */
export function leerFeed(xml) {
  const entradas = [];
  for (const m of String(xml).matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1];
    const dato = (rx) => (e.match(rx) || [])[1] || '';
    const id = dato(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    if (!id) continue;
    entradas.push({
      id,
      titulo: limpiarTitulo(dato(/<title>([\s\S]*?)<\/title>/)),
      fecha: fechaArgentina(dato(/<published>([^<]+)<\/published>/)),
      descripcion: decodificar(dato(/<media:description>([\s\S]*?)<\/media:description>/)).replace(/\s+/g, ' ').trim(),
    });
  }
  return entradas;
}

/** Día de publicación en hora de Argentina (UTC−3): un video subido a las 22:30 no pasa al día siguiente. */
export function fechaArgentina(iso) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return String(iso || '').slice(0, 10);
  return new Date(t - 3 * 3600 * 1000).toISOString().slice(0, 10);
}

/** Suma a `datos` los videos que todavía no están. Devuelve los ítems agregados. */
export function integrar(datos, entradas, canal, { esShort = () => false, hoy = new Date().toISOString().slice(0, 10) } = {}) {
  // Los que ya están y los que se borraron desde el panel (youtubeOcultos) no se vuelven a traer.
  const conocidos = new Set([...datos.items.map((it) => it.youtubeId).filter(Boolean), ...(datos.youtubeOcultos || [])]);
  const ids = new Set(datos.items.map((it) => it.id));
  const nuevos = [];
  for (const e of entradas) {
    if (conocidos.has(e.id) || !e.titulo) continue;
    let id = slug(e.titulo);
    for (let n = 2, baseId = id; ids.has(id); n++) id = `${baseId}-${n}`;
    ids.add(id);
    conocidos.add(e.id);
    const corto = !!esShort(e.id);
    const item = {
      id,
      type: 'video',
      kind: corto ? 'Short' : 'Video',
      title: e.titulo,
      lang: 'es',
      date: e.fecha,
      source: canal.fuente,
      url: `https://www.youtube.com/watch?v=${e.id}`,
      youtubeId: e.id,
      ...(corto ? { short: true } : {}),
      channel: canal.canal,
      topics: temasDe(`${e.titulo} ${e.descripcion}`),
      status: 'publicado',
      added: hoy,
    };
    if (!item.topics.length) delete item.topics;
    nuevos.push(item);
  }
  datos.items.unshift(...nuevos.sort((a, b) => b.date.localeCompare(a.date)));
  return nuevos;
}

async function esShortEnYouTube(id) {
  // /shorts/ID responde 200 si es un short y redirige al reproductor común si no lo es.
  try {
    const r = await fetch(`https://www.youtube.com/shorts/${id}`, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(8000) });
    return r.status === 200;
  } catch {
    return false;
  }
}

async function principal({estadoPanel, modificar, insertar, entradas}) {
  const probar = process.argv.includes('--probar');
  const {pub:datos, sitio} = await estadoPanel();
  const lotes = [];
  let parcial = false;
  for (const canal of sitio.canalesYouTube || []) {
    let xml;
    try {
      const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${canal.id}`, {
        signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'gabriel-merino-web (sincronización diaria del sitio)' },
      });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      xml = await r.text();
    } catch (e) {
      parcial = true;
      console.warn(`aviso: no se pudo leer el canal ${canal.canal} (${e.message}). Se saltea.`);
      continue;
    }
    const entradas = leerFeed(xml);
    if (!entradas.length) {
      parcial = true;
      console.warn('Canal sin entradas válidas', canal.canal);
      continue;
    }
    const conocidos = new Set([...datos.items.map(it => it.youtubeId), ...datos.youtubeOcultos]);
    const cortos = new Set();
    for (const e of entradas) if (!conocidos.has(e.id) && await esShortEnYouTube(e.id)) cortos.add(e.id);
    lotes.push({entradas, canal, cortos});
  }

  // Releer dentro de la transacción para respetar los cambios hechos durante la descarga.
  if (lotes.length) await modificar(async (tx, cfg) => {
    const actuales = {items:await entradas(tx,false),youtubeOcultos:cfg.ocultos};
    const nuevos = lotes.flatMap(lote => integrar(actuales,lote.entradas,lote.canal,{
      esShort:id=>lote.cortos.has(id),
    }));
    console.log('Videos nuevos',nuevos.length);
    if (probar || !nuevos.length) return false;
    await insertar(tx,nuevos);
    return true;
  });
  if (parcial) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = await import('../src/server/db.ts');
  try { await principal(db); }
  finally { await db.pool.end(); }
}

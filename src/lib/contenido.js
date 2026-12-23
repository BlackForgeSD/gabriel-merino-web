import { IDIOMAS, IDIOMA_BASE, TEMAS, TIPOS, SECCIONES } from './taxonomia.js';

export { IDIOMAS, IDIOMA_BASE, TEMAS, TIPOS, SECCIONES };


const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** Clave para ordenar fechas con distinta precisión ("2024", "2024-05", "2024-05-17"). */
export const claveFecha = (f) => `${f || '0000'}-00-00`.slice(0, 10);

/** URL interna respetando el idioma y la carpeta base del sitio. */
export function ruta(lang, camino = '') {
  const pref = lang && lang !== IDIOMA_BASE ? `/${lang}` : '';
  const limpio = String(camino).replace(/^\/+|\/+$/g, '');
  return `${BASE}${pref}/${limpio ? `${limpio}/` : ''}`;
}

/** URL de un archivo estático (public/). */
export const recurso = (camino) => `${BASE}/${String(camino).replace(/^\/+/, '')}`;

/** Un archivo subido desde el panel puede ser ruta interna ("uploads/x.pdf") o URL completa. */
export const enlaceArchivo = (v) => (!v ? '' : /^https?:\/\//.test(v) ? v : recurso(v));

const MESES = {
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
  pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

/** "2026-11-17" → "17 nov 2026" · "2026-11" → "nov 2026" · "2026" → "2026", según el idioma. */
export function fecha(f, lang) {
  if (!f) return '';
  const [a, m, d] = f.split('-').map(Number);
  if (lang === 'zh') return `${a}年${m ? `${m}月` : ''}${d ? `${d}日` : ''}`;
  if (!m) return String(a);
  const mes = (MESES[lang] || MESES.es)[m - 1];
  if (lang === 'en') return d ? `${mes} ${d}, ${a}` : `${mes} ${a}`;
  return d ? `${d} ${mes} ${a}` : `${mes} ${a}`;
}

export const anio = (f) => (f || '').slice(0, 4);

export function duracion(seg) {
  if (!seg) return '';
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = String(seg % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/**
 * Cada campo se resuelve por separado. Si falta una traducción se utiliza el original.
 * Los resúmenes originales están siempre en español.
 */
export function localizado(it, lang) {
  const tr = (lang !== it.lang && it.i18n && it.i18n[lang]) || {};
  const trResumen = (lang !== 'es' && it.i18n && it.i18n[lang] && it.i18n[lang].summary) || '';
  const traducido = !!tr.title;
  return {
    title: tr.title || it.title,
    summary: trResumen || it.summary || '',
    bodyHtml: tr.bodyHtml || it.bodyHtml || '',
    idiomaCuerpo: tr.bodyHtml ? lang : it.lang,
    traducido,
    idiomaTexto: traducido ? lang : it.lang,
    idiomaResumen: trResumen ? lang : 'es',
  };
}

/** Compatibilidad con los cuerpos anteriores al editor enriquecido. */
export const parrafos = (texto) =>
  String(texto || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

export function crearArchivo(datos) {
  const publicadas = datos.items
    .filter((it) => it.status === 'publicado')
    .sort((a, b) => claveFecha(b.date).localeCompare(claveFecha(a.date)) || a.title.localeCompare(b.title, 'es'));

  const items = publicadas;
  const porId = new Map(publicadas.map((it) => [it.id, it]));

  /** Notas de terceros donde solo es una de las voces citadas: están en el archivo, pero no encabezan la portada. */
  const esPropia = (it) => it.kind !== 'Declaraciones';

  /** Publicación de portada: la elegida en el panel o, si no hay, la más reciente con fecha completa. */
  const destacada =
    porId.get(datos.destacada) ||
    publicadas.find((it) => (it.date || '').length === 10 && !it.short && esPropia(it)) ||
    publicadas[0];

  const deTipo = (tipo) => publicadas.filter((it) => it.type === tipo);
  const deTema = (tema) => publicadas.filter((it) => (it.topics || []).includes(tema));

  /** Temas ordenados por cantidad de publicaciones. */
  const temasConConteo = TEMAS.map((t) => ({ tema: t, n: deTema(t).length }))
    .filter((t) => t.n > 0)
    .sort((a, b) => b.n - a.n);

  /** Relacionadas: comparten temas; desempata la cercanía en el tiempo. */
  function relacionadas(it, cuantas = 3) {
    const temas = new Set(it.topics || []);
    const a0 = Number(anio(it.date)) || 0;
    return publicadas
      .filter((o) => o.id !== it.id && !o.short)
      .map((o) => {
        const comunes = (o.topics || []).filter((t) => temas.has(t)).length;
        const lejos = Math.abs((Number(anio(o.date)) || 0) - a0);
        return { o, puntaje: comunes * 10 - lejos + (o.type === it.type ? 1 : 0) };
      })
      .filter((x) => x.puntaje > 0)
      .sort((x, y) => y.puntaje - x.puntaje)
      .slice(0, cuantas)
      .map((x) => x.o);
  }

  return { items, porId, esPropia, destacada, deTipo, deTema, temasConConteo, relacionadas };
}

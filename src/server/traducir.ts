import { parseFragment, serializeOuter } from 'parse5';
import { z } from 'zod';
import { limpiarCuerpo } from './texto.ts';

const idiomas = z.enum(['pt', 'en', 'zh']);
type Idioma = z.infer<typeof idiomas>;
const limiteAzure = 50_000;
const codigos = { pt: 'pt', en: 'en', zh: 'zh-Hans' };
const destinos = z.array(idiomas).min(1).max(3).refine((v) => new Set(v).size === v.length);
const parte = (max: number) => z.strictObject({ texto: z.string().trim().min(1).max(max), destinos });
export const solicitud = z.strictObject({
  origen: z.literal('es'),
  title: parte(4096).optional(),
  summary: parte(12_000).optional(),
  bodyHtml: parte(100_000).optional(),
}).refine((v) => v.title || v.summary || v.bodyHtml);

type Solicitud = z.infer<typeof solicitud>;
type Campo = 'title' | 'summary' | 'bodyHtml';
type Traducciones = Partial<Record<Idioma, Partial<Record<Campo, string>>>>;
type Lote = { campo: Campo; texto: string; destinos: Idioma[] };

export class BloqueExtenso extends Error {}
export class SinCupo extends Error {}
export class MuchasSolicitudes extends Error {}

export function traductorActivo() {
  return process.env.AZURE_TRANSLATOR_TIER === 'F0' && !!process.env.AZURE_TRANSLATOR_KEY?.trim();
}

// Azure cuenta los 50.000 caracteres por petición sumando todos los idiomas.
// Cortar entre bloques conserva los enlaces, listas y citas completos.
function preparar(s: Solicitud) {
  const lotes: Lote[] = [];
  for (const campo of ['title', 'summary'] as const) {
    if (s[campo]) lotes.push({ campo, ...s[campo] });
  }
  if (!s.bodyHtml) return lotes;
  const { texto, destinos } = s.bodyHtml;
  const bloques = parseFragment(limpiarCuerpo(texto)).childNodes.map((n) => serializeOuter(n));
  if (!bloques.length) throw new Error('Texto vacío');
  const maxPorBloque = Math.floor(limiteAzure / destinos.length) - '<div></div>'.length;
  let contenido = '';
  function agregar() {
    const texto = '<div>' + contenido + '</div>';
    const n = Math.floor(limiteAzure / texto.length);
    if (!n) throw new BloqueExtenso();
    for (let i = 0; i < destinos.length; i += n) {
      lotes.push({ campo: 'bodyHtml', texto, destinos: destinos.slice(i, i + n) });
    }
    contenido = '';
  }
  for (const bloque of bloques) {
    if (contenido && contenido.length + bloque.length > maxPorBloque) agregar();
    contenido += bloque;
  }
  if (contenido) agregar();
  return lotes;
}

const respuesta = z.tuple([z.object({
  translations: z.array(z.object({ to: z.string(), text: z.string().trim().min(1) })),
})]);

async function consultarAzure(lote: Lote, signal: AbortSignal) {
  const url = new URL('https://api.cognitive.microsofttranslator.com/translate');
  url.searchParams.set('api-version', '3.0');
  url.searchParams.set('from', 'es');
  url.searchParams.set('textType', lote.campo === 'bodyHtml' ? 'html' : 'plain');
  for (const idioma of lote.destinos) url.searchParams.append('to', codigos[idioma]);
  const region = process.env.AZURE_TRANSLATOR_REGION?.trim();
  const res = await fetch(url, {
    method: 'POST',
    redirect: 'error',
    signal,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Ocp-Apim-Subscription-Key': process.env.AZURE_TRANSLATOR_KEY!.trim(),
      ...(region ? { 'Ocp-Apim-Subscription-Region': region } : {}),
    },
    body: JSON.stringify([{ Text: lote.texto }]),
  });
  if (res.status === 429) throw new MuchasSolicitudes();
  if (res.status === 403 && (await res.json()).error?.code === 403001) throw new SinCupo();
  if (!res.ok) throw new Error('Falló la traducción');
  const [fila] = respuesta.parse(await res.json());
  return fila.translations;
}

export async function traducir(s: Solicitud) {
  if (!traductorActivo()) throw new Error('Traducción desactivada');
  const resultado: Traducciones = {};
  const signal = AbortSignal.timeout(35_000);
  for (const lote of preparar(s)) {
    const traducciones = await consultarAzure(lote, signal);
    for (const idioma of lote.destinos) {
      const valor = traducciones.find((t) => t.to === codigos[idioma])?.text;
      if (!valor) throw new Error('Falta una traducción');
      const ficha = resultado[idioma] ??= {};
      if (lote.campo === 'bodyHtml') {
        const cuerpo = limpiarCuerpo(valor);
        if (!cuerpo) throw new Error('Traducción vacía');
        ficha.bodyHtml = (ficha.bodyHtml || '') + cuerpo;
      } else {
        ficha[lote.campo] = valor;
      }
    }
  }
  return resultado;
}

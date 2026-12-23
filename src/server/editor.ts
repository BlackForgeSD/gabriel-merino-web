import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { TIPOS, TEMAS } from '../lib/taxonomia.js';
import { limpiarCuerpo } from './texto.ts';
import { insertar, modificar } from './db.ts';

const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,159}$/);
const web = z.url({ protocol: /^https?$/ });
const foto = z.string().regex(/^media\/[a-f0-9-]{36}\.webp$/);
const texto = z.string().max(4096);
const cuerpo = z.string().max(300_000).transform(limpiarCuerpo);
const fecha = z
  .string()
  .regex(/^\d{4}(-\d{2}(-\d{2})?)?$/)
  .refine((s) => {
    const completa = (s + '-01-01').slice(0, 10);
    const d = new Date(completa);
    return !isNaN(d.valueOf()) && d.toISOString().startsWith(completa);
  });
export const ficha = z.strictObject({
  id,
  type: z.enum(TIPOS),
  title: texto.trim().min(1),
  lang: z.string().regex(/^[a-z]{2}$/),
  status: z.enum(['publicado', 'borrador']),
  date: fecha.optional(),
  added: fecha.optional(),
  kind: texto.optional(),
  source: texto.optional(),
  url: web.optional(),
  repo: web.optional(),
  doi: texto.optional(),
  authors: z.array(texto).optional(),
  summary: z.string().optional(),
  body: z.string().optional(), // texto plano de publicaciones anteriores
  bodyHtml: cuerpo.optional(),
  topics: z.array(z.enum(TEMAS)).optional(),
  i18n: z
    .partialRecord(
      z.enum(['es', 'pt', 'en', 'zh']),
      z.strictObject({
        title: texto.optional(),
        summary: z.string().optional(),
        bodyHtml: cuerpo.optional(),
      }),
    )
    .optional(),
  youtubeId: z
    .string()
    .regex(/^[\w-]{6,30}$/)
    .optional(),
  duration: z.number().optional(),
  short: z.boolean().optional(),
  channel: texto.optional(),
  image: foto.optional(),
  photos: z.array(foto).max(12).optional(),
  pdf: z.union([web, z.string().regex(/^media\/[a-f0-9-]{36}\.pdf$/)]).optional(),
  audio: z
    .string()
    .regex(/^media\/[a-f0-9-]{36}\.(mp3|m4a|ogg)$/)
    .optional(),
});
const perfil = z.strictObject({
  email: z.union([z.email(), z.literal('')]),
  foto: z.union([foto, z.literal('')]),
  redes: z.record(z.string(), z.union([web, z.literal('')])),
  bio: z.record(z.string(), z.array(z.string())),
  miniaturasYouTube: z.boolean(),
});
const cambio = z.discriminatedUnion('accion', [
  z.object({ accion: z.literal('sitio'), datos: perfil }),
  z.object({ accion: z.literal('portada'), id: z.union([id, z.literal('')]) }),
  z.object({ accion: z.literal('borrar'), id }),
  z.object({ accion: z.literal('guardar'), datos: ficha, nuevo: z.boolean() }),
]);
const comando = z.object({ revision: z.number().int(), cambio });

export class Conflicto extends Error {}
export async function guardar(entrada: unknown) {
  const { revision, cambio: c } = comando.parse(entrada);
  return modificar(async (tx, cfg) => {
    if (cfg.revision !== revision) throw new Conflicto();
    if (c.accion === 'sitio') {
      cfg.sitio = { ...cfg.sitio, ...c.datos };
    } else if (c.accion === 'portada') {
      if (
        c.id &&
        !(
          await tx.execute(sql`SELECT id FROM publicaciones WHERE id=${c.id}
        AND datos->>'status'='publicado'`)
        ).rowCount
      )
        throw new Conflicto();
      cfg.destacada = c.id;
    } else if (c.accion === 'borrar') {
      const [borrada] = (
        await tx.execute<{ video: string }>(sql`
        DELETE FROM publicaciones WHERE id=${c.id} RETURNING datos->>'youtubeId' AS video`)
      ).rows;
      if (!borrada) throw new Conflicto();
      if (borrada.video && !cfg.ocultos.includes(borrada.video)) cfg.ocultos.push(borrada.video);
      if (cfg.destacada === c.id) cfg.destacada = '';
    } else {
      if (c.nuevo) await insertar(tx, [c.datos]);
      else if (
        !(
          await tx.execute(sql`UPDATE publicaciones SET datos=${JSON.stringify(c.datos)}::jsonb
        WHERE id=${c.datos.id}`)
        ).rowCount
      )
        throw new Conflicto();
      if (c.datos.status === 'borrador' && cfg.destacada === c.datos.id) cfg.destacada = '';
    }
    return true;
  });
}

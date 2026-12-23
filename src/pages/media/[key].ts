import type { APIRoute } from 'astro';
import { archivoPublico } from '../../server/publico.ts';
import { descargar } from '../../server/archivos.ts';
import { esEditor } from '../../server/auth.ts';

export const GET: APIRoute = async ({ request, params }) => {
  const key = params.key || '';
  if (!/^[a-f0-9-]{36}\.(webp|pdf|mp3|m4a|ogg)$/.test(key)) return new Response(null, { status: 404 });
  const ruta = 'media/' + key;
  const { items, sitio } = await archivoPublico();
  const publicado =
    sitio.foto === ruta ||
    items.some((it: any) => [it.pdf, it.audio, it.image, ...(it.photos || [])].includes(ruta));
  if (!publicado && !(await esEditor(request))) return new Response(null, { status: 404 });
  return descargar(key, request);
};

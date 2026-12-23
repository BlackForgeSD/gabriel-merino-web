import type { APIRoute } from 'astro';
import { esEditor } from '../../server/auth.ts';
import { variable } from '../../server/db.ts';
import { subir } from '../../server/archivos.ts';

export const POST: APIRoute = async ({ request, url }) => {
  if (request.headers.get('origin') !== new URL(variable('SITE_URL')).origin)
    return new Response(null, { status: 403 });
  if (!(await esEditor(request))) return new Response(null, { status: 401 });
  return subir(request, url.searchParams.get('tipo') || '');
};

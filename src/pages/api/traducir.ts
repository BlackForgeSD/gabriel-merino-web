import type { APIRoute } from 'astro';
import { esEditor } from '../../server/auth.ts';
import { variable } from '../../server/db.ts';
import {
  BloqueExtenso, MuchasSolicitudes, SinCupo, solicitud, traducir, traductorActivo,
} from '../../server/traducir.ts';

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });

// El panel tiene un solo editor. Evitar solicitudes simultáneas en este proceso.
let ocupado = false;
export const POST: APIRoute = async ({ request }) => {
  if (request.headers.get('origin') !== new URL(variable('SITE_URL')).origin) return json({}, 403);
  if (!(await esEditor(request))) return json({}, 401);
  if (!traductorActivo()) return json({}, 503);
  const size = Number(request.headers.get('content-length'));
  if (!size || size > 500_000) return json({}, 413);
  const datos = solicitud.safeParse(await request.json().catch(() => null));
  if (!datos.success) return json({}, 400);
  if (ocupado) return json({}, 429);
  ocupado = true;
  try {
    return json(await traducir(datos.data));
  } catch (e) {
    if (e instanceof BloqueExtenso) return json({}, 413);
    if (e instanceof SinCupo) return json({ error: 'cupo' }, 429);
    if (e instanceof MuchasSolicitudes) return json({}, 429);
    // Nunca devolver ni registrar claves, borradores o mensajes del proveedor.
    return json({}, 502);
  } finally {
    ocupado = false;
  }
};

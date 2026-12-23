import type { APIRoute } from 'astro';
import { ZodError } from 'zod';
import { esEditor } from '../../server/auth.ts';
import { estadoPanel, variable } from '../../server/db.ts';
import { guardar, Conflicto } from '../../server/editor.ts';

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });

export const GET: APIRoute = async ({ request }) =>
  (await esEditor(request)) ? json(await estadoPanel()) : json({}, 401);

export const POST: APIRoute = async ({ request }) => {
  if (request.headers.get('origin') !== new URL(variable('SITE_URL')).origin) return json({}, 403);
  if (!(await esEditor(request))) return json({}, 401);
  const size = Number(request.headers.get('content-length'));
  if (!size || size > 2_000_000) return json({}, 413);
  try {
    return json({ revision: await guardar(await request.json()) });
  } catch (e) {
    if (e instanceof Conflicto) return json({}, 409);
    if (e instanceof SyntaxError || e instanceof ZodError) return json({}, 400);
    throw e;
  }
};

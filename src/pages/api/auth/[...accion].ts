import type { APIRoute } from 'astro';
import { acceso } from '../../../server/auth.ts';

const permitidas = new Set(['sign-in/email', 'sign-out', 'request-password-reset', 'reset-password']);
export const POST: APIRoute = async ({ request, url }) => {
  if (!permitidas.has(url.pathname.slice('/api/auth/'.length))) return new Response(null, { status: 404 });
  if (request.headers.get('origin') !== new URL(process.env.SITE_URL!).origin)
    return new Response(null, { status: 403 });
  return acceso().handler(request);
};

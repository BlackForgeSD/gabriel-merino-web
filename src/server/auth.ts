import { betterAuth } from 'better-auth';
import { pool, variable } from './db.ts';
import { enviarRecuperacion } from './resend.ts';

export function crearAuth(altaLocal = false) {
  const secret = variable('BETTER_AUTH_SECRET');
  if (secret.length < 32) throw new Error('BETTER_AUTH_SECRET debe tener al menos 32 caracteres');
  const baseURL = new URL(variable('SITE_URL')).origin;
  return betterAuth({
    baseURL,
    secret,
    database: pool,
    emailAndPassword: {
      enabled: true,
      disableSignUp: !altaLocal,
      minPasswordLength: 12,
      resetPasswordTokenExpiresIn: 3600,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, token }) {
        // En Node el envío puede seguir después de responder, sin revelar si el correo existe.
        void enviarRecuperacion(baseURL, user.email, token);
      },
    },
    rateLimit: { enabled: true, storage: 'database' },
  });
}

let auth: ReturnType<typeof crearAuth> | undefined;
export function acceso() {
  return (auth ??= crearAuth());
}

export async function esEditor(request: Request) {
  const session = await acceso().api.getSession({ headers: request.headers });
  return !!session && session.user.email.toLowerCase() === variable('ADMIN_EMAIL').trim().toLowerCase();
}

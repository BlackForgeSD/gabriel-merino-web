import { betterAuth } from 'better-auth';
import nodemailer from 'nodemailer';
import { pool, variable } from './db.ts';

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
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, token }) {
        const link = new URL('/admin/', baseURL);
        link.searchParams.set('token', token);
        await nodemailer.createTransport(variable('SMTP_URL')).sendMail({
          from: variable('MAIL_FROM'),
          to: user.email,
          subject: 'Recuperá el acceso al panel',
          text: 'Para elegir una contraseña nueva abrí este enlace en la próxima hora.\n' + link.href,
        });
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

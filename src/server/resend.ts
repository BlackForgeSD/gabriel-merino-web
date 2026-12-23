export async function enviarRecuperacion(baseURL: string, email: string, token: string) {
  const key = process.env.RESEND_API_KEY?.trim();
  const from = process.env.MAIL_FROM?.trim();
  if (!key || !from) {
    console.error('Falta configurar RESEND_API_KEY o MAIL_FROM para recuperar el acceso');
    return;
  }

  try {
    const link = new URL('/admin/', baseURL);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(link.hostname);
    if (link.protocol !== 'https:' && !(local && link.protocol === 'http:')) {
      console.error('Se requiere HTTPS en SITE_URL para enviar enlaces de recuperación');
      return;
    }
    link.searchParams.set('token', token);
    const respuesta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'User-Agent': 'gabriel-merino-web/1.0',
      },
      redirect: 'error',
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from,
        to: [email],
        subject: 'Recuperá el acceso al panel de Gabriel Merino',
        text: [
          'Abrí este enlace para elegir una contraseña nueva. Vence en una hora y se puede usar una sola vez.',
          link.href,
          'Si no pediste el cambio, podés ignorar este correo.',
        ].join('\n\n'),
      }),
    });
    const datos = respuesta.ok ? await respuesta.json() : null;
    if (typeof datos?.id !== 'string' || !datos.id.trim()) {
      console.error('Resend no confirmó el envío de recuperación. HTTP', respuesta.status);
    }
  } catch {
    // Los errores del proveedor pueden incluir el destinatario o el enlace de acceso.
    console.error('Falló la comunicación con Resend al enviar el correo de recuperación');
  }
}

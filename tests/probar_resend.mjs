import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { enviarRecuperacion } from '../src/server/resend.ts';

const origen = 'https://sitio.example';
const correo = 'editor@example.test';
const token = 'secreto+prueba/?&';

beforeEach((t) => {
  // Usar sólo valores ficticios, incluso si hay credenciales en el entorno de la terminal.
  process.env.RESEND_API_KEY = 'clave-ficticia';
  process.env.MAIL_FROM = 'panel@example.test';
  t.mock.method(globalThis, 'fetch', async () => Response.json({ id: 'envio-de-prueba' }));
  t.mock.method(console, 'error', () => {});
});

test('envía al editor un único enlace de recuperación por la API HTTPS de Resend', async () => {
  await enviarRecuperacion(origen, correo, token);
  assert.equal(fetch.mock.callCount(), 1);
  const [url, opciones] = fetch.mock.calls[0].arguments;
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(opciones.method, 'POST');
  assert.equal(opciones.headers.Authorization, 'Bearer clave-ficticia');
  assert.equal(opciones.headers['Content-Type'], 'application/json');
  assert.equal(opciones.redirect, 'error');
  assert.ok(opciones.signal instanceof AbortSignal);
  const mail = JSON.parse(opciones.body);
  assert.equal(mail.from, 'panel@example.test');
  assert.deepEqual(mail.to, [correo]);
  assert.match(mail.text, /una hora/);
  const enlaces = mail.text.match(/https?:\/\/\S+/g);
  assert.equal(enlaces.length, 1);
  const link = new URL(enlaces[0]);
  assert.equal(link.origin, origen);
  assert.equal(link.pathname, '/admin/');
  assert.deepEqual([...link.searchParams], [['token', token]]);
  assert.equal(console.error.mock.callCount(), 0);
});

test('omite el envío si faltan credenciales o el enlace público usa HTTP', async () => {
  await enviarRecuperacion('http://sitio.example', correo, token);
  delete process.env.MAIL_FROM;
  await enviarRecuperacion(origen, correo, token);
  process.env.MAIL_FROM = 'panel@example.test';
  delete process.env.RESEND_API_KEY;
  await enviarRecuperacion(origen, correo, token);
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(console.error.mock.callCount(), 3);
});

test('registra fallos sin revelar destinatario, clave ni enlace', async () => {
  const privado = [correo, token, process.env.RESEND_API_KEY];
  for (const responder of [
    async () => Response.json({ message: privado }, { status: 403 }),
    async () => Response.json({ id: '' }),
    async () => new Response('respuesta inválida'),
    async () => {
      throw new Error(privado.join(' '));
    },
  ]) {
    fetch.mock.mockImplementation(responder);
    await enviarRecuperacion(origen, correo, token);
  }
  assert.equal(console.error.mock.callCount(), 4);
  const registros = JSON.stringify(console.error.mock.calls.map((c) => c.arguments));
  assert.match(registros, /403/);
  for (const dato of privado) assert.ok(!registros.includes(dato));
});

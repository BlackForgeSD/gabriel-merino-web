import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { limpiarCuerpo } from '../src/server/texto.ts';
import {
  BloqueExtenso, MuchasSolicitudes, SinCupo, solicitud, traducir, traductorActivo,
} from '../src/server/traducir.ts';

const destinos = ['en', 'pt', 'zh'];
const soloTitulo = { origen: 'es', title: { texto: 'China y América Latina', destinos } };

beforeEach((t) => {
  process.env.AZURE_TRANSLATOR_KEY = 'ficticia';
  process.env.AZURE_TRANSLATOR_TIER = 'F0';
  delete process.env.AZURE_TRANSLATOR_REGION;
  t.mock.method(globalThis, 'fetch', async (url, opciones) => {
    const [{ Text }] = JSON.parse(opciones.body);
    const idiomas = url.searchParams.getAll('to');
    // Simular que el proveedor devuelve los idiomas en otro orden.
    return Response.json([{ translations: idiomas.reverse().map((to) => ({
      to, text: Text.replaceAll('China', 'China-' + to),
    })) }]);
  });
});

test('admite solo los elementos del editor y enlaces web absolutos', () => {
  const seguro = '<h2>Nota</h2><p><strong>A</strong><br /><em>B</em><u>C</u></p>' +
    '<blockquote><ol start="2"><li><p><a href="https://example.org/">Fuente</a></p></li></ol></blockquote>';
  assert.equal(limpiarCuerpo(seguro), seguro);
  const html = '<p onclick="alert(1)" style="display:none">A<script>1</script><img src=x onerror=x>' +
    '<a href="jav&#x61;script:alert(1)">B</a><a href="//evil.test">C</a><iframe>hola</iframe></p>';
  assert.equal(limpiarCuerpo(html), '<p>ABC</p>');
  assert.equal(limpiarCuerpo('&lt;script&gt;'), '&lt;script&gt;');
});

test('solo genera a pedido desde español, sin destinos repetidos ni archivos', () => {
  assert.ok(solicitud.safeParse(soloTitulo).success);
  for (const valor of [
    { origen: 'es' }, { ...soloTitulo, origen: 'en' }, { ...soloTitulo, url: 'https://example.org' },
    ...[[], ['es'], ['ru'], ['pt', 'pt']].map((destinos) => ({ origen: 'es', title: { texto: 'A', destinos } })),
    { origen: 'es', bodyHtml: { texto: 'x'.repeat(100001), destinos } },
  ]) assert.equal(solicitud.safeParse(valor).success, false);
});

test('no consulta al proveedor sin clave o si el operador no confirmó F0', async () => {
  for (const tier of ['', 'S1']) {
    process.env.AZURE_TRANSLATOR_TIER = tier;
    assert.equal(traductorActivo(), false);
    await assert.rejects(traducir(soloTitulo));
  }
  process.env.AZURE_TRANSLATOR_TIER = 'F0';
  delete process.env.AZURE_TRANSLATOR_KEY;
  await assert.rejects(traducir(soloTitulo));
  assert.equal(fetch.mock.callCount(), 0);
});

test('traduce solo campos e idiomas pedidos, preserva HTML y reconoce chino simplificado', async () => {
  process.env.AZURE_TRANSLATOR_REGION = 'brazilsouth';
  const v = await traducir(solicitud.parse({
    ...soloTitulo,
    summary: { texto: 'China', destinos: ['en'] },
    bodyHtml: { texto: '<p><strong>China</strong><script>secreto</script></p>', destinos },
  }));
  assert.equal(v.pt.title, 'China-pt y América Latina');
  assert.equal(v.en.summary, 'China-en');
  assert.equal(v.pt.summary, undefined);
  assert.equal(v.zh.bodyHtml, '<p><strong>China-zh-Hans</strong></p>');
  const [url, opciones] = fetch.mock.calls[2].arguments;
  assert.equal(url.origin, 'https://api.cognitive.microsofttranslator.com');
  assert.equal(url.searchParams.get('from'), 'es');
  assert.equal(url.searchParams.get('textType'), 'html');
  assert.deepEqual(url.searchParams.getAll('to'), ['en', 'pt', 'zh-Hans']);
  assert.equal(opciones.headers['Ocp-Apim-Subscription-Key'], 'ficticia');
  assert.equal(opciones.headers['Ocp-Apim-Subscription-Region'], 'brazilsouth');
  assert.ok(opciones.signal instanceof AbortSignal);
  assert.equal(opciones.redirect, 'error');
  assert.doesNotMatch(opciones.body, /secreto/);
});

test('divide por bloques sin perder formato ni superar el límite sumado de los idiomas', async () => {
  const texto = '<h2>Uno</h2><p>' + 'Ñ'.repeat(25000) + '</p><blockquote><p>' + '字'.repeat(15000) +
    '</p></blockquote><p>' + 'a'.repeat(15000) + '</p>';
  const v = await traducir({ origen: 'es', bodyHtml: { texto, destinos } });
  for (const lang of destinos) assert.equal(v[lang].bodyHtml, texto);
  for (const { arguments: [url, opts] } of fetch.mock.calls) {
    const [{ Text }] = JSON.parse(opts.body);
    assert.ok(Text.length * url.searchParams.getAll('to').length <= 50_000);
    assert.match(Text, /^<div>.*<\/div>$/);
  }
});

test('rechaza antes de consumir cupo un bloque indivisible de más de 50 mil caracteres', async () => {
  const texto = '<p>' + 'X'.repeat(50000) + '</p>';
  await assert.rejects(traducir({ ...soloTitulo, bodyHtml: { texto, destinos } }), BloqueExtenso);
  assert.equal(fetch.mock.callCount(), 0);
});

test('filtra también el HTML que vuelve de Azure', async () => {
  fetch.mock.mockImplementation(async () => Response.json([{ translations: [
    { to: 'en', text: '<div><p onmouseover=x>Hello<script>x</script></p></div>' },
  ] }]));
  const v = await traducir({ origen: 'es', bodyHtml: { texto: '<p>Hola</p>', destinos: ['en'] } });
  assert.equal(v.en.bodyHtml, '<p>Hello</p>');
});

test('informa cuota mensual, límite temporal y respuestas incompletas sin reintentar', async () => {
  for (const [status, respuesta, error] of [
    [403, { error: { code: 403001 } }, SinCupo], [429, {}, MuchasSolicitudes],
    [500, {}, Error], [200, [{ translations: [{ to: 'en', text: 'Only English' }] }], Error],
  ]) {
    fetch.mock.mockImplementation(async () => Response.json(respuesta, { status }));
    await assert.rejects(traducir(soloTitulo), error);
  }
  assert.equal(fetch.mock.callCount(), 4);
});

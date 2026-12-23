// Precarga de Node solo para probar el panel contra una base local descartable.
if (process.env.SITE_URL !== 'http://127.0.0.1:4321' ||
    new URL(process.env.DATABASE_URL).hostname !== '127.0.0.1' ||
    process.env.AZURE_TRANSLATOR_KEY !== 'simulada-local') {
  throw new Error('Se necesitan servicios locales y una clave simulada');
}

process.env.AZURE_TRANSLATOR_TIER = 'F0';
const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname === '127.0.0.1') return original(input, init);
  if (url.hostname !== 'api.cognitive.microsofttranslator.com' ||
      init.headers['Ocp-Apim-Subscription-Key'] !== 'simulada-local') {
    throw new Error('Petición externa inesperada');
  }
  const [{ Text }] = JSON.parse(init.body);
  if (Text === 'Sin cupo') return Response.json({ error: { code: 403001 } }, { status: 403 });
  const tr = { en: 'Market', pt: 'Mercado brasileiro', 'zh-Hans': '市场' };
  return Response.json([{
    translations: url.searchParams.getAll('to').map((to) => ({ to, text: Text.replaceAll('Mercado', tr[to]) })),
  }]);
};

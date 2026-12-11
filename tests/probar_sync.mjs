// Prueba del lector de feeds de YouTube sin salir a internet:  node tests/probar_sync.mjs
import assert from 'node:assert/strict';
import { leerFeed, integrar, limpiarTitulo, fechaArgentina } from '../scripts/sync-youtube.mjs';

const feed = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
 <title>Gabriel Merino</title>
 <entry>
  <id>yt:video:AAAAAAAAAAA</id><yt:videoId>AAAAAAAAAAA</yt:videoId><yt:channelId>UC37RaZvLefkNk7Y6oIOQuiw</yt:channelId>
  <title>🇨🇳 China &amp; los BRICS: ¿un nuevo orden? | Análisis</title>
  <published>2027-01-15T14:00:07+00:00</published>
  <media:group><media:title>x</media:title><media:description>La transición de poder mundial
y el rol de Rusia.</media:description></media:group>
 </entry>
 <entry>
  <id>yt:video:S06ishcWthk</id><yt:videoId>S06ishcWthk</yt:videoId>
  <title>Elecciones en España</title><published>2026-12-01T10:00:00+00:00</published>
 </entry>
 <entry>
  <id>yt:video:BBBBBBBBBBB</id><yt:videoId>BBBBBBBBBBB</yt:videoId>
  <title>China &amp; los BRICS: ¿un nuevo orden? | Análisis</title><published>2027-01-10T10:00:00+00:00</published>
 </entry>
</feed>`;

const entradas = leerFeed(feed);
assert.equal(entradas.length, 3);
assert.equal(entradas[0].titulo, 'China & los BRICS: ¿un nuevo orden? | Análisis');
assert.equal(entradas[0].fecha, '2027-01-15');
assert.equal(limpiarTitulo('⛽️📈 Suba de precios | '), 'Suba de precios');

const datos = { items: [{ id: 'elecciones', type: 'video', title: 'Elecciones en España', youtubeId: 'S06ishcWthk' }] };
const canal = { id: 'UC37RaZvLefkNk7Y6oIOQuiw', canal: '2050', fuente: 'YouTube · Gabriel Merino 2050' };
const nuevos = integrar(datos, entradas, canal, { esShort: (id) => id === 'BBBBBBBBBBB', hoy: '2027-01-16' });

assert.equal(nuevos.length, 2, 'agrega solo los que no estaban');
assert.equal(datos.items.length, 3);
assert.equal(datos.items[0].youtubeId, 'AAAAAAAAAAA', 'el más nuevo queda primero');
assert.equal(datos.items[0].id, 'china-los-brics-un-nuevo-orden-analisis');
assert.equal(datos.items[1].id, 'china-los-brics-un-nuevo-orden-analisis-2', 'ids sin repetir');
assert.deepEqual(datos.items[0].topics, ['china', 'brics', 'eurasia', 'transicion-hegemonica']);
assert.equal(datos.items[1].kind, 'Short');
assert.equal(datos.items[1].short, true);
assert.equal(integrar(datos, entradas, canal).length, 0, 'correrlo dos veces no duplica');

// Un video que se borró desde el panel no vuelve a entrar.
const conOculto = { items: [], youtubeOcultos: ['AAAAAAAAAAA'] };
const traidos = integrar(conOculto, entradas, canal);
assert.ok(traidos.every((it) => it.youtubeId !== 'AAAAAAAAAAA') && traidos.length === entradas.length - 1, 'respeta youtubeOcultos');

// La fecha es la de Argentina: 01:30 UTC del día 16 todavía es el 15 a la noche.
assert.equal(fechaArgentina('2027-01-16T01:30:00+00:00'), '2027-01-15');
assert.equal(fechaArgentina('2027-01-16T12:00:00+00:00'), '2027-01-16');
console.log('sync-youtube: 14 comprobaciones OK');

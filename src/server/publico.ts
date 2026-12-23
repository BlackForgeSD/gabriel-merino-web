import { sql } from 'drizzle-orm';
import { db, config, entradas } from './db.ts';
import { crearArchivo } from '../lib/contenido.js';

async function cargar() {
  return db.transaction(
    async (tx) => {
      const { revision, sitio, destacada } = await config(tx);
      const items = await entradas(tx, true);
      return { revision, sitio, ...crearArchivo({ items, destacada }) };
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  );
}

let ultimo: Awaited<ReturnType<typeof cargar>> | undefined;

export async function archivoPublico() {
  if (ultimo) {
    const { rows } = await db.execute<{ revision: number }>(
      sql`SELECT revision FROM configuracion WHERE id = 1`,
    );
    if (rows[0]?.revision === ultimo.revision) return ultimo;
  }
  const nuevo = await cargar();
  ultimo = nuevo;
  return nuevo;
}

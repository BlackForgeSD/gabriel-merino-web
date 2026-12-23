import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';

export function variable(name: string) {
  const value = process.env[name];
  if (!value) throw new Error('Falta configurar ' + name);
  return value;
}

export const pool = new pg.Pool({
  connectionString: variable('DATABASE_URL'),
  max: 6,
  connectionTimeoutMillis: 5000,
});
pool.on('error', (e) => console.error('Conexión inactiva a PostgreSQL interrumpida', e.message));
export const db = drizzle(pool);

export type Item = {
  id: string;
  title: string;
  type: string;
  status: string;
  youtubeId?: string;
  [key: string]: unknown;
};
type Config = {
  revision: number;
  sitio: Record<string, any>;
  destacada: string;
  ocultos: string[];
};
type Reader = Pick<typeof db, 'execute'>;

export async function config(client: Reader, lock = false) {
  const result = await client.execute<Config>(sql`
    SELECT * FROM configuracion WHERE id = 1 ${lock ? sql`FOR UPDATE` : sql``}`);
  if (!result.rows[0]) throw new Error('Ejecutá npm run db:migrate');
  return result.rows[0];
}

export async function entradaEditor(id: string) {
  const { rows } = await db.execute<{ datos: Item }>(sql`SELECT datos FROM publicaciones WHERE id = ${id}`);
  return rows[0]?.datos;
}

export async function entradas(client: Reader, soloPublicadas: boolean, soloLista = false) {
  // No enviar los textos completos en cuatro idiomas al abrir el panel.
  const campos = soloLista ? sql`datos - ARRAY['body', 'bodyHtml', 'summary', 'i18n']` : sql`datos`;
  const result = await client.execute<{ datos: Item }>(sql`
    SELECT ${campos} AS datos FROM publicaciones
    ${soloPublicadas ? sql`WHERE datos->>'status' = 'publicado'` : sql``}
    ORDER BY orden DESC`);
  return result.rows.map((row) => row.datos);
}

export async function insertar(client: Reader, items: Item[]) {
  if (!items.length) return;
  await client.execute(sql`
    INSERT INTO publicaciones (id, datos)
    SELECT elem->>'id', elem
    FROM jsonb_array_elements(${JSON.stringify([...items].reverse())}::jsonb) AS elem`);
}

// Un bloqueo corto serializa las escrituras del panel y la tarea de YouTube.
// Las lecturas públicas sólo necesitan comprobar la revisión para reutilizar el archivo.
export async function modificar(fn: (tx: Reader, cfg: Config) => Promise<boolean>) {
  return db.transaction(async (tx) => {
    const cfg = await config(tx, true);
    if (await fn(tx, cfg)) {
      await tx.execute(sql`UPDATE configuracion SET revision = revision + 1,
        sitio = ${JSON.stringify(cfg.sitio)}::jsonb, destacada = ${cfg.destacada},
        ocultos = ${JSON.stringify(cfg.ocultos)}::jsonb WHERE id = 1`);
      cfg.revision++;
    }
    return cfg.revision;
  });
}

export async function estadoPanel(soloLista = false) {
  return db.transaction(
    async (tx) => {
      const { revision, sitio, destacada, ocultos } = await config(tx);
      return {
        revision,
        sitio,
        pub: { destacada, youtubeOcultos: ocultos, items: await entradas(tx, false, soloLista) },
      };
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  );
}

import { readFileSync } from 'node:fs';
import { sql } from 'drizzle-orm';
import { getMigrations } from 'better-auth/db/migration';
import { db, pool, insertar, variable } from '../src/server/db.ts';
import { ficha } from '../src/server/editor.ts';
import { crearAuth } from '../src/server/auth.ts';

try {
  if (process.argv.includes('--crear-editor')) {
    // Sólo se habilita el alta en este proceso sin servidor HTTP.
    const password = readFileSync(0, 'utf8').trimEnd();
    if (password.length < 12) throw new Error('Se necesitan al menos 12 caracteres');
    await crearAuth(true).api.signUpEmail({
      body: { email: variable('ADMIN_EMAIL'), password, name: 'Gabriel Merino' },
    });
    console.log('Cuenta creada.');
  } else {
    const auth = crearAuth();
    const { runMigrations } = await getMigrations(auth.options);
    await runMigrations();
    await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(827142)`);
      await tx.execute(sql`CREATE TABLE IF NOT EXISTS configuracion (
        id smallint PRIMARY KEY CHECK (id = 1), revision integer NOT NULL DEFAULT 1,
        sitio jsonb NOT NULL, destacada text NOT NULL, ocultos jsonb NOT NULL)`);
      await tx.execute(sql`CREATE TABLE IF NOT EXISTS publicaciones (
        id text PRIMARY KEY, orden bigserial UNIQUE, datos jsonb NOT NULL,
        CHECK (datos ? 'id' AND datos->>'id' = id),
        CHECK (datos ? 'status' AND datos->>'status' IN ('publicado','borrador')))`);
      if ((await tx.execute(sql`SELECT 1 FROM configuracion`)).rowCount) {
        console.log('Archivo ya importado. Se conserva la edición actual.');
        return;
      }
      const sitio = readFileSync('content/sitio.json', 'utf8');
      const archivo = JSON.parse(readFileSync('content/publicaciones.json', 'utf8'));
      await tx.execute(sql`INSERT INTO configuracion(id,sitio,destacada,ocultos)
        VALUES (1,${sitio}::jsonb,${archivo.destacada},${JSON.stringify(archivo.youtubeOcultos || [])}::jsonb)`);
      for (const item of archivo.items) ficha.parse(item);
      await insertar(tx, archivo.items);
      console.log('Publicaciones importadas', archivo.items.length);
    });
  }
} finally {
  await pool.end();
}

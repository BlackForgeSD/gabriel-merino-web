# Gabriel Merino — sitio web y panel

Archivo multilingüe de notas, textos académicos, libros, videos y radio. Se conservan los enlaces del sitio, el diseño en Astro y el selector de español, portugués, inglés y chino.

- **Aplicación**. Astro SSR con el adaptador de Node, TypeScript en el servidor y JavaScript en los formularios. Un solo proceso atiende el sitio y el panel.
- **Persistencia**. PostgreSQL con Drizzle. Cada publicación ocupa una fila con su identificador estable y los metadatos en JSONB, incluidas las traducciones y fechas parciales. Los JSON de `content/` se usan sólo para la importación inicial.
- **Edición**. Tiptap en el panel, con HTML filtrado al guardar y al mostrar el cuerpo. El texto histórico sigue siendo legible. Las traducciones se guardan en la misma fila JSONB, sin cambios de esquema. [Azure Translator](docs/PUESTA-EN-MARCHA.md#traducción-opcional) es opcional y viene desactivado.
- **Acceso**. Better Auth con correo y contraseña, registro público cerrado y un editor autorizado. Los borradores quedan fuera de las vistas públicas, el RSS y el sitemap.
- **Archivos**. Bucket privado R2 compatible con S3. El servidor comprueba el tipo, optimiza las fotos y verifica el estado editorial antes de entregar un archivo.
- **Operación**. Railway para la web, PostgreSQL y la tarea diaria de YouTube. Cloudflare para DNS, proxy y R2. GitHub guarda el código.

## Desarrollo con Node 24 y PostgreSQL

Copiar `.env.example` a `.env` y completar los valores para desarrollo. En Bash se puede usar un archivo local de confianza con valores entre comillas y exportarlos en la terminal.

```bash
npm ci
set -a
source .env
set +a
npm run db:migrate
read -rs -p 'Contraseña de prueba: ' clave
printf '%s' "$clave" | npm run editor
unset clave
npm run dev
```

El origen de `SITE_URL` tiene que coincidir con el que se abre en el navegador. Se necesita un bucket para probar adjuntos. La recuperación de contraseña usa la API HTTPS de Resend con `RESEND_API_KEY` y `MAIL_FROM`. Las pruebas automatizadas simulan el envío y funcionan sin credenciales de correo.

## Verificación

```bash
npm run typecheck
node tests/probar_sync.mjs
node --test tests/probar_resend.mjs tests/probar_traduccion.mjs
npm run build
npm start
```

La prueba `python3 tests/probar_panel.py` escribe datos reales de prueba. Ejecutarla sólo contra una instalación descartable en 127.0.0.1, puerto 4321, con la importación recién hecha, un bucket S3 local privado, Python con Playwright y Chromium. Exportar las variables de la aplicación y `TEST_PASSWORD` en esa terminal. El test modifica portada, perfil y publicaciones. Desechar la base y el bucket de prueba al terminar.

Para probar el editor y la traducción sin una cuenta de Azure, usar una base descartable con editor, Playwright y Chromium como en la prueba del panel. Usar `SITE_URL=http://127.0.0.1:4321` y las mismas variables de prueba en ambas terminales. Iniciar el servidor compilado con la simulación en lugar de `npm start`.

```bash
# Terminal 1
AZURE_TRANSLATOR_KEY=simulada-local node --import ./tests/azure_simulado.mjs dist/server/entry.mjs
# Terminal 2
AZURE_TRANSLATOR_KEY=simulada-local python3 tests/probar_editor.py
```

## Documentación

- [Puesta en marcha y recuperación](docs/PUESTA-EN-MARCHA.md)
- [Manual para Gabriel](docs/PANEL.md)
- [Archivo inicial y revisión editorial](docs/CONTENIDO.md)

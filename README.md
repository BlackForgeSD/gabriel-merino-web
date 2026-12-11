# Gabriel Merino — sitio web

Archivo de notas, textos académicos, libros, videos y radio de Gabriel Merino, con un panel para que él mismo cargue y edite el contenido. Hecho por [BlackForge](https://blackforge.com.ar).

- **Sitio estático** generado con [Astro](https://astro.build): rápido, barato de alojar y sin servidor que mantener.
- **Cuatro idiomas** (español, portugués, inglés y chino simplificado), con los títulos y resúmenes de todo el archivo traducidos. La portada abre en el idioma del navegador, las demás páginas ofrecen la versión en ese idioma y el selector queda siempre a la vista.
- **Panel propio** en `/admin/`: guarda el contenido en este mismo repositorio y cada guardado vuelve a publicar el sitio.
- **Videos de YouTube al día**: una tarea diaria suma los videos nuevos de sus dos canales.
- **Pensado para China**: tipografías alojadas en el propio sitio, sin analítica ni servicios de Google al cargar la página; YouTube solo se pide cuando alguien toca «Reproducir».

## Cómo está organizado

```
content/
  publicaciones.json   todas las publicaciones (lo que edita el panel)
  sitio.json           bio, redes, contacto, canales de YouTube, temas de portada
public/
  uploads/             archivos subidos desde el panel (PDF, tapas, audio, foto)
src/
  pages/               rutas del sitio ([...lang] = español sin prefijo, /pt, /en, /zh)
  pages/admin/         página del panel
  admin/               lógica del panel (panel.js) y cliente de la API de GitHub (github.js)
  components/          Fila, Tarjeta, Video, Libro, Listado (archivo con filtros)
  layouts/Base.astro   cabecera, pie, metadatos, detección de idioma
  i18n/ui.js           textos de la interfaz en los cuatro idiomas
  lib/                 taxonomía (tipos y temas) y utilidades de contenido
  styles/              global.css (sistema visual) y admin.css
scripts/
  validar-contenido.mjs   corta el build si el contenido tiene errores
  sync-youtube.mjs        trae los videos nuevos de los canales
tests/
  probar_panel.py      prueba de punta a punta del panel (API de GitHub simulada)
  probar_sync.mjs      prueba del lector de feeds de YouTube
docs/
  PANEL.md             manual de uso para Gabriel
  PUESTA-EN-MARCHA.md  hosting, dominio y clave de acceso al panel
  CONTENIDO.md         formato de los datos y estado del relevamiento
  relevamiento/        fuentes del relevamiento inicial (solo referencia)
.github/workflows/
  publicar.yml         revisa, construye y (opcional) publica en GitHub Pages
  videos.yml           tarea diaria de YouTube
```

## Trabajar en local

Hace falta Node 22.12 o superior.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # valida el contenido y genera dist/
npm run preview    # sirve dist/
```

Pruebas:

```bash
node tests/probar_sync.mjs
# con `npm run preview` corriendo en otra terminal:
pip install playwright && playwright install chromium
python3 tests/probar_panel.py
```

## Publicación

El sitio es una carpeta de archivos (`dist/`), así que se puede alojar en cualquier lado. Están preparadas dos opciones; el detalle está en [docs/PUESTA-EN-MARCHA.md](docs/PUESTA-EN-MARCHA.md):

- **Cloudflare Workers** (recomendada): `wrangler.jsonc` ya está listo. Funciona con el repo privado y es la opción más confiable para lectores en China.
- **GitHub Pages**: se activa con la variable `PUBLICAR_EN_GITHUB_PAGES = si`.

## Diseño

Paleta definida por Gabriel: Azul Noche `#0C1F33`, Azul Patrio `#1B6CA8`, Dorado Sol `#D49A2A`, Azul Acero `#4A6B82` y Blanco Hueso `#F4F2EC`. Titulares en Archivo condensada, textos en Inter. Todo el sistema visual está en `src/styles/global.css`.

El dorado se usa solo sobre fondo oscuro: sobre Blanco Hueso no alcanza el contraste mínimo para texto.

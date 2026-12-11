# Revisión independiente — sitio Gabriel Merino

Fecha: 2026-12-11. Revisor independiente; no se modificó ningún archivo del proyecto (solo este informe).

**Estado revisado.** Durante la revisión otro proceso cambió `content/publicaciones.json` (335 → 361 ítems, con traducciones `i18n`), `src/lib/contenido.js`, `Fila.astro`, `Tarjeta.astro`, `index.astro`, `p/[id]/index.astro` y `global.css`. Todo lo que figura acá fue vuelto a comprobar contra el estado de las 17:48. `src/admin/*`, `Base.astro`, `Listado.astro`, `Libro.astro`, `ui.js` y `sitio.json` no cambiaron.

**Cómo se probó.**
- Panel: Chromium (Playwright) contra una API de GitHub simulada, igual que `tests/probar_panel.py` (que pasa: 26 comprobaciones OK). Los casos de abajo marcados «comprobado» se reprodujeron así.
- Sitio: build del estado actual en `/tmp/dist-now`, build con `BASE_PATH=/gabriel-merino-web` en `/tmp/dist-base` (no se tocó `./dist`), navegación real con distintos idiomas de navegador, `html-validate` sobre las páginas generadas, parseo XML de `rss.xml` y `sitemap.xml`.
- Build con contenido alterado en una copia en `/tmp/copia` para probar roturas.
- Sync de YouTube: `tests/probar_sync.mjs` (11 OK), `--probar` contra los feeds reales y pruebas directas de `integrar()`.
- **No se pudo verificar en línea** la terminología china (se agotó el cupo de búsquedas web de la sesión) ni consultar la API de GitHub; las versiones de las actions se comprobaron con `git ls-remote`.

Cantidad de hallazgos: **4 altos, 11 medios, 15 bajos**, más la revisión de traducciones (sección D).

---

## Gravedad alta

### A1. Editar un libro convierte su PDF en «imagen de tapa» y borra el PDF (comprobado)
- **Dónde:** `src/admin/panel.js` L531 (`archivoActual: base.pdf || base.image || base.audio`), L781-782, L805 (borra `pdf`, `image`, `audio`), L817 (`[cfg.archivo]: archivo`); cambio de tipo en L559-565.
- **Qué pasa:** el formulario maneja un solo «archivo» por ítem y lo guarda bajo la clave del tipo actual (`libro` → `image`). 6 de los 8 libros tienen `pdf` (enlace externo). Con solo abrir uno y tocar «Publicar» sin cambiar nada:
  - antes: `pdf: https://biblioteca-repositorio.clacso.edu.ar/.../China-nuevo-mapa.pdf`, sin `image`
  - después: sin `pdf`, `image: https://.../China-nuevo-mapa.pdf`
  El sitio pierde el botón «Descargar PDF» y `Libro.astro` L15 pone el PDF como `<img>` (tapa rota). El formulario incluso lo muestra como «Archivo cargado: China-nuevo-mapa.pdf» debajo del rótulo «Imagen de tapa».
- **Mismo defecto al cambiar de tipo:** académico con PDF → «Libro» guarda el PDF como `image`; → «Nota» borra el `pdf` sin avisar (comprobado). `doi`, `repo`, `duration`, `channel` y `added` sí se conservan.
- **Arreglo:** tratar cada archivo por separado.
  - En `abrirFormulario`: `archivos: { pdf: base?.pdf || '', image: base?.image || '', audio: base?.audio || '' }` y mostrar en el bloque solo `b.archivos[cfg.archivo]`.
  - En `guardarFormulario`: sacar `'pdf', 'image', 'audio'` de la lista de `delete` (L805) y escribir solo la clave del tipo actual: `...(cfg.archivo ? { [cfg.archivo]: archivoNuevoSubido || b.archivos[cfg.archivo] } : {})`. «Quitar el archivo cargado» vacía solo `b.archivos[cfg.archivo]`.
  - Agregar a `tests/probar_panel.py`: editar un libro con `pdf` sin tocar nada y comprobar que el ítem queda idéntico.

### A2. Un libro cargado sin «Editorial» rompe el build y el sitio deja de publicarse (comprobado)
- **Dónde:** `src/components/Libro.astro` L25 (`it.source.split('(')`); el panel no exige el campo (`validar`, `panel.js` L765-778) y `scripts/validar-contenido.mjs` tampoco lo revisa.
- **Qué pasa:** «Nueva publicación → Libro → título y año → Publicar» guarda un ítem sin `source`. El build siguiente termina con `TypeError: Cannot read properties of undefined (reading 'split')` en `/libros/` (exit 1). Desde ahí no se publica ningún cambio más. Con Cloudflare el panel igual dice «El sitio se actualiza solo en uno o dos minutos», así que Gabriel no se entera.
- **Arreglo:** `Libro.astro` L25 → `{(it.source || '').split('(')[0].trim()}`. Como red de seguridad, que el build de CI corra con un ítem mínimo por tipo (solo `id`, `type`, `title`, `lang`, `status`) para detectar cualquier otro campo opcional que se asuma presente.

### A3. Hacer clic en una fila del archivo cambia el idioma guardado del visitante (comprobado)
- **Dónde:** `src/components/Fila.astro` L21 (`data-idioma={it.lang}` en cada `<li>`), `src/layouts/Base.astro` L173-179 (el script engancha **todo** `[data-idioma]`), `src/components/Listado.astro` L147.
- **Qué pasa:** el atributo que usa el selector de idioma es el mismo que usan las filas para el filtro. En `/archivo/` hay 365 elementos `[data-idioma]`, no 4. Un lector en español que toca una publicación cuyo original está en inglés queda con `localStorage['gm-idioma'] = 'en'` y es redirigido a `/en/p/…`; después, `/` lo lleva a `/en/`. Queda en inglés hasta que toque «ES». Pasa con las 34 publicaciones en `en`, `pt` y `zh`, en archivo, secciones, temas y portada.
- **Arreglo (cualquiera de los dos):**
  - `Base.astro` L173: `document.querySelectorAll('.idiomas a[data-idioma]')`.
  - o renombrar en `Fila.astro` a `data-original={it.lang}` y en `Listado.astro` L147 a `f.getAttribute('data-original')`.

### A4. La redirección por idioma se aplica a todas las URL en español, también para buscadores (comprobado el comportamiento; el efecto en Google es un riesgo, no se midió)
- **Dónde:** `src/layouts/Base.astro` L67-86.
- **Qué pasa:** cualquier URL sin prefijo (`/sobre/`, `/p/…`, `/archivo/?q=…`) hace `location.replace` a `/en/…`, `/pt/…` o `/zh/…` si el navegador está en ese idioma. No hay bucles, respeta la carpeta base y no afecta `/admin/` (comprobado también con `/gabriel-merino-web`). Pero:
  - Googlebot ejecuta JavaScript con `navigator.language = en-US` y trata un `location.replace` como redirección. Las páginas en español, que son las canónicas y el `x-default`, se le presentan como redirecciones a `/en/`. Riesgo concreto: que el español quede mal indexado o salga la versión inglesa en búsquedas en español.
  - Un enlace en español compartido a alguien con el navegador en portugués o inglés nunca abre en español.
  - Abrir «ES» en pestaña nueva con el botón del medio no dispara `click`, así que vuelve a redirigir.
- **Arreglo:** redirigir solo la portada y nunca a robots. Después de calcular `resto`:
  ```js
  if (resto !== '/' && resto !== '') return;
  if (/bot|crawl|spider|slurp|bingpreview|headless/i.test(navigator.userAgent)) return;
  ```
  Para el resto de las páginas alcanza con el selector de idioma (o un aviso «Disponible en English →» sin redirección).

---

## Gravedad media

### M1. Editar un Short traído de YouTube le quita la marca `short` (comprobado)
- **Dónde:** `src/admin/panel.js` L819 (`short: /\/shorts\//.test(url)`); `scripts/sync-youtube.mjs` L81 guarda siempre `watch?v=`.
- **Qué pasa:** los 4 shorts tienen `short: true` con URL `watch?v=…`. Al editarlos, `short` da `false` y `limpiar` lo elimina. El short pasa a la grilla de videos de portada y pierde el reproductor vertical.
- **Arreglo:** `short: /\/shorts\//.test(url) || !!(previo && previo.short && previo.youtubeId === idYouTube(url))`.

### M2. Editar una publicación cuyo original no es español borra su resumen en ese idioma (comprobado)
- **Dónde:** `src/admin/panel.js` L789 (`c !== b.lang`) y L643; `src/lib/contenido.js` (`localizado` ahora usa `i18n[lang].summary` aunque `lang === it.lang`).
- **Qué pasa:** 34 ítems (en, pt, zh; eran 28 a las 17:48) tienen `i18n[<su idioma>].summary`. Ejemplo: `brics-and-the-new-geopolitical-scenario` pasa de `i18n: {pt, en, zh}` a `{pt, zh}` con solo abrir y guardar. Además el formulario reconstruye cada idioma solo con `title` y `summary`, así que cualquier otra clave dentro de `i18n` se perdería.
- **Relacionado:** `TRADUCIBLES` (L35) no incluye `es`, así que a una publicación en inglés, portugués o chino no se le puede cargar el título en español desde el panel, aunque `localizado()` lo soporta.
- **Arreglo:** partir de lo que ya había y pisar solo lo que el formulario muestra:
  ```js
  const i18n = JSON.parse(JSON.stringify((previo && previo.i18n) || {}));
  for (const [c, v] of Object.entries(b.i18n)) {
    const limpio = limpiar({ ...(i18n[c] || {}), title: c === b.lang ? '' : (v.title || '').trim(), summary: (v.summary || '').trim() });
    if (Object.keys(limpio).length) i18n[c] = limpio; else delete i18n[c];
  }
  ```
  (hay que moverlo dentro del callback de `mutar`, donde existe `previo`). Mostrar el campo «resumen» también para el idioma original cuando no es español y sumar `['es', 'Español']` a `TRADUCIBLES`.

### M3. Un video borrado en el panel vuelve a aparecer al día siguiente (comprobado)
- **Dónde:** `scripts/sync-youtube.mjs` L63-67 (solo conoce los `youtubeId` presentes); `src/admin/panel.js` L483-493.
- **Qué pasa:** si Gabriel borra un video traído automáticamente, la corrida diaria lo vuelve a sumar mientras siga entre los últimos 15 del canal.
- **Arreglo:** al borrar un ítem con `youtubeId`, agregarlo a una lista `youtubeOcultos` en `publicaciones.json` (dentro del mismo `mutar`); en `integrar()`, `const conocidos = new Set([...ids de items, ...(datos.youtubeOcultos || [])])`.

### M4. Apretar Enter en cualquier campo publica la entrada (comprobado)
- **Dónde:** `src/admin/panel.js` L672-674.
- **Qué pasa:** Enter en «Título» (o fecha, medio, link) envía el formulario con el primer botón, «Publicar». Se comprobó: escribir un título y Enter crea el commit `Panel: publicar «…»` con `status: publicado`. Además, si el navegador no informa `ev.submitter`, «Guardar borrador» también publica (`|| 'publicado'`).
- **Arreglo:** en el `<form>`: `onkeydown: (ev) => { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.preventDefault(); }`. Y sacar el valor por defecto: guardar el estado en una variable en el `onclick` de cada botón, y no enviar si no se sabe cuál fue.

### M5. Moverse por el panel mientras guarda duplica la publicación y borra lo que se está escribiendo (comprobado)
- **Dónde:** `src/admin/panel.js` L797 y L830 (leen `estado.editando` cuando corre el callback, no al empezar), L335-341 (las pestañas siguen activas con `estado.ocupado`), L685-689.
- **Qué pasa:** con una subida lenta (un PDF de varios MB), si durante el «Guardando…» se toca «Publicaciones» y después la pestaña del formulario, `estado.editando` pasa a `null`. El guardado en curso crea un ítem nuevo `…-2` en vez de editar el original, con mensaje «publicar». Al terminar, lleva a la lista y descarta el formulario nuevo, sin aviso.
- **Arreglo:** `const editando = estado.editando;` al inicio de `guardarFormulario` y usar esa constante en L797 y L830. En `pintar()`, deshabilitar pestañas, «+ Nueva publicación», «Editar» y «Salir» mientras `estado.ocupado`.

### M6. Cambiar de pestaña descarta el formulario sin avisar (comprobado)
- **Dónde:** `src/admin/panel.js` L335-341, L760, L836-847.
- **Qué pasa:**
  - Nueva publicación a medio escribir → «Publicaciones» → pestaña «Nueva publicación»: el formulario vuelve vacío, porque L336 llama a `abrirFormulario(null)`.
  - Editando un ítem → «Datos del sitio» → pestaña «Editar»: abre un formulario en blanco de publicación nueva; los cambios se pierden.
  - «Datos del sitio» pierde lo no guardado al cambiar de pestaña (la copia `s` es local a `vistaSitio`).
  - Cerrar o recargar la pestaña tampoco avisa.
- **Arreglo:** L336 → `if (clave === 'form' && !estado.borrador) abrirFormulario(null); else { estado.vista = clave; pintar(); }`. Guardar el borrador de «Datos del sitio» en `estado`. Marcar `estado.sucio = true` en los `oninput` y registrar un `beforeunload` que avise cuando esté en `true`.

### M7. La validación del día acepta «5.» y «+5» y guarda una fecha que corta el build (comprobado)
- **Dónde:** `src/admin/panel.js` L771-774 (`Number(b.dia)`) y L784.
- **Qué pasa:** `Number('5.')` y `Number('+5')` son enteros válidos, así que se guarda `date: "2024-05-5."` o `"2024-05-+5"`. `validar-contenido.mjs` L22 lo rechaza y el build falla, con el mismo efecto que A2.
- **Arreglo:** L771 → `if (b.dia.trim() && !/^\d{1,2}$/.test(b.dia.trim())) return 'El día tiene que ser un número.';` antes del cálculo.

### M8. La clave queda en `localStorage` por defecto y en GitHub Pages de proyecto comparte origen con otros sitios
- **Dónde:** `src/admin/panel.js` L191-207 y L238 («Recordarme» viene marcado).
- **Qué pasa:** el token (escritura sobre el repo) queda en `localStorage['gm-panel-clave']`. Si el sitio se publica en `blackforgesd.github.io/gabriel-merino-web/`, el origen es `blackforgesd.github.io`, compartido por todos los Pages de proyecto de la organización: cualquier script de cualquiera de esos sitios puede leer la clave. Con dominio propio (Cloudflare) el riesgo se reduce a un XSS del propio sitio (ver M9).
- **Arreglo:** no usar Pages de proyecto sin dominio propio para el panel (anotarlo en `docs/PUESTA-EN-MARCHA.md`), dejar «Recordarme» desmarcado por defecto y emitir el token con vencimiento corto. Opcional: `<meta http-equiv="Content-Security-Policy">` en `admin/index.astro` con `connect-src https://api.github.com` y `script-src 'self'`.

### M9. Un título con `</script>` inyecta HTML en todas las páginas de esa publicación (comprobado)
- **Dónde:** `src/layouts/Base.astro` L66 (`set:html={JSON.stringify(jsonld)}`).
- **Qué pasa:** `JSON.stringify` no escapa `<`. Con un título `…</script><script>window.XSS=1</script>` el HTML generado cierra el bloque JSON-LD y ejecuta el script. Los títulos vienen del panel y, sin revisión humana, de los feeds de YouTube (`decodificar` convierte `&lt;` en `<`). Como el sitio y el panel comparten origen, un script inyectado puede leer la clave guardada.
- **Arreglo:** `set:html={JSON.stringify(jsonld).replace(/</g, '\\u003c')}`.
- Es el único punto de inyección encontrado: el panel no usa `innerHTML` (todo pasa por `createTextNode`/`setAttribute`), los `href` del panel se arman con la base del sitio y el validador exige `http(s)://` en `url`.

### M10. Si se escribe un solo nombre en «Coautores», se descarta sin avisar (comprobado)
- **Dónde:** `src/admin/panel.js` L815 (`autores.length > 1 ? autores : []`), rótulo en L738-740.
- **Qué pasa:** el campo se llama «Coautores»; lo natural es escribir solo «Leandro Morgenfeld». Eso guarda el ítem sin `authors`.
- **Arreglo:** si hay un solo nombre y no es «Gabriel Merino», anteponerlo: `const lista = autores.length === 1 && autores[0] !== 'Gabriel Merino' ? ['Gabriel Merino', ...autores] : autores;` y guardar `lista.length > 1 ? lista : []`.

### M11. Editar una publicación que otro borró mientras tanto la vuelve a crear, incompleta y sin aviso (comprobado)
- **Dónde:** `src/admin/panel.js` L797-804.
- **Qué pasa:** tras el 409 se relee el archivo; `previo` ya no existe y el código sigue por la rama «nueva». Reaparece con `added` de hoy y sin los campos que el formulario no conoce (en la prueba perdió `repo`, y el `pdf` pasó a `image`). El aviso dice «Guardado.» y el commit «editar».
- **Arreglo:** dentro del callback: `if (editando && !previo) throw new Error('Esta publicación fue borrada desde otro lugar mientras la editabas. Copiá el texto que necesites y cargala de nuevo.');`

---

## Gravedad baja

- **B1. JSON mal formado en el repo: mensaje crudo en la pantalla de ingreso (comprobado).** `panel.js` L108-118 y L942. Se ve «Expected double-quoted property name in JSON at position 24…» o «Cannot read properties of null (reading 'items')», como si fallara la clave. Arreglo: `try/catch` alrededor de `JSON.parse` en `cargarPublicaciones`/`cargarSitio` y lanzar `new Error('El archivo de contenido del sitio está dañado. Avisale a BlackForge.')`; validar que `datos` sea un objeto.
- **B2. Archivo de 0 bytes: se sube y se enlaza (comprobado).** `panel.js` L140-148. Arreglo: `if (!archivo.size) throw new Error('Ese archivo está vacío.');`.
- **B3. `idYouTube` reconoce enlaces que no son de YouTube (comprobado).** `panel.js` L79-82 y L818. `https://www.ejemplo.com/nota?v=20261211` guarda `youtubeId: "20261211"` y la página muestra un reproductor roto (`p/[id]/index.astro` L25). Arreglo: devolver `''` si el host no es `youtube.com`, `youtu.be` o `youtube-nocookie.com` (`new URL(url).hostname`).
- **B4. Validación de links.** `panel.js` L775: el rótulo dice «Link o DOI» (L29) pero un DOI pelado (`10.1590/…`) se rechaza con «tiene que empezar con https://»; y `https://a.b c d` se acepta porque la expresión no está anclada al final (ambos comprobados). Arreglo: `/^https?:\/\/\S+\.\S+$/` y, para académicos, convertir `^10\.\d{4,}/\S+$` en `https://doi.org/…`.
- **B5. La lista del panel corta en 400 sin avisar.** `panel.js` L373 (`visibles.slice(0, 400)`). Hoy hay 361 ítems y entran videos todos los días; al pasar 400 los más viejos solo aparecen buscando. Arreglo: agregar al final `Mostrando 400 de N: usá el buscador`, o paginar.
- **B6. El seguimiento de la publicación mira la última corrida de cualquier workflow.** `github.js` L113 y `panel.js` L164-175. Puede decir «Ya está en el sitio» por una corrida de «Videos nuevos de YouTube», o «falló» por otra. Arreglo: pedir `/actions/workflows/publicar.yml/runs?branch=…&event=push&per_page=5` y elegir la corrida cuyo `head_sha` sea el del commit que devuelve el `PUT` (`r.commit.sha`).
- **B7. `content="undefined"` en la descripción.** `p/[id]/index.astro` L48: `` descripcion={L.summary || `${it.source}`} `` da el texto «undefined» cuando no hay resumen ni fuente (comprobado). Arreglo: `L.summary || it.source || ''`. En `index.astro` L35 queda un separador «•» suelto si la destacada no tiene `source`.
- **B8. `?tipo=` no se valida en el filtro (comprobado).** `Listado.astro` L177. `/archivo/?tipo=inexistente` muestra 0 resultados y ninguna pastilla activa. `tema` e `idioma` sí se validan. Arreglo: aceptar el valor solo si existe `button[data-tipo="…"]`. El resto del estado inicial funciona bien (`tipo`, `tema`, `idioma`, `q`, `replaceState`, «Limpiar»).
- **B9. Accesibilidad.** `Base.astro` L94 y L134: los dos `<nav>` tienen el mismo nombre («Archivo») y el principal no es el archivo; usar «Principal» y «Pie» (traducidos). `panel.js` L332-334: `role="tab"` con `aria-pressed`, que no corresponde a ese rol; dejar solo `aria-selected`.
- **B10. La página 404 sale siempre en español.** `404.astro` L5-8 usa `t('es')` aunque `ui.js` tiene `noEncontrada` en los cuatro idiomas. Además lleva `canonical` y `hreflang` apuntando a la portada (`Base.astro` L53-55). Arreglo: elegir el texto por prefijo de la URL con un script corto, y no emitir canonical ni hreflang cuando `noindex` es verdadero.
- **B11. `videos.yml`: el push no reintenta.** L118. Si Gabriel guarda en el panel entre el checkout y el push, falla por no ser fast-forward y recién reintenta al día siguiente. Arreglo: bucle de 3 intentos con `git fetch origin main && git reset --hard origin/main && node scripts/sync-youtube.mjs` antes de commitear. Además, GitHub desactiva los workflows programados tras 60 días sin actividad en el repo: anotarlo en `docs/PUESTA-EN-MARCHA.md`.
- **B12. Fecha de los videos en UTC.** `sync-youtube.mjs` L54 (`published.slice(0, 10)`). Un video subido a las 22:30 de Argentina queda con la fecha del día siguiente. Arreglo: restar 3 horas antes de cortar. Los estrenos programados entran con fecha futura.
- **B13. Versiones de actions.** `publicar.yml` mezcla `checkout@v4`, `setup-node@v4`, `upload-pages-artifact@v3` con `configure-pages@v5` y `deploy-pages@v5`. Todas las etiquetas existen (comprobado con `git ls-remote`; hoy hay `upload-pages-artifact@v5` y `configure-pages@v6`). No pude confirmar el estado de la baja de Node 20 en los runners: conviene subir a las versiones mayores vigentes. `cancel-in-progress: true` (L25) cancela un despliegue de Pages a mitad de camino en cada guardado con archivo (dos commits seguidos); la plantilla oficial de Pages usa `false`.
- **B14. Borradores y archivos visibles en el repo.** Con GitHub Pages en plan gratuito el repo es público: los «borradores (no se ve en el sitio)» y todo `public/uploads/` se pueden leer en GitHub. Aclararlo en `docs/PANEL.md` o usar repo privado (Cloudflare).
- **B15. `SITE_URL` cae a `localhost` en silencio.** `astro.config.mjs` L11. Está documentado («No lanzar sin completarlo»), pero un build de producción sin `url` genera canonical, `og:url`, sitemap y RSS apuntando a `http://localhost:4321`. Arreglo: `if (process.env.CI && !process.env.SITE_URL && !sitio.url) throw new Error('Falta "url" en content/sitio.json');` (Cloudflare Workers Builds define `CI`).

---

## C. Workflows y sync: lo que está bien

No encontré errores de sintaxis ni de lógica que impidan correr:
- `publicar.yml`: `inputs.ref || github.sha` funciona en `push`, `workflow_dispatch` y `workflow_call`. Con la variable sin definir, `steps.pages.outputs.*` quedan vacíos y `astro.config.mjs` cae bien a `sitio.url` y `/`. La condición `vars.PUBLICAR_EN_GITHUB_PAGES == 'si'` está bien puesta en pasos y en el job. `PANEL_PUBLICACION` se calcula bien.
- `videos.yml`: el output `cambios` está bien declarado; el workflow reutilizable se llama con `ref: main`, necesario porque `github.sha` es anterior al commit del bot; los permisos del llamador (`contents: write`, `pages: write`, `id-token: write`) cubren los que pide el llamado. El cron `23 9 * * *` es 06:23 de Argentina.
- `sync-youtube.mjs`: no duplica por `youtubeId`, genera ids únicos, no escribe si no hay novedades, y serializa igual que el panel (`JSON.stringify(…, null, 1)`), así que no produce diffs de formato. La detección de shorts por `HEAD /shorts/ID` respondió 200 para un short y 303 para un video normal desde este entorno.

Los problemas reales de esta parte son M3, B6, B11, B12 y B13.

## B. Sitio: lo que está bien

- **Carpeta base:** en el build con `/gabriel-merino-web` no queda ningún `href`, `src`, `url()` ni ruta en JS sin el prefijo (1.529 páginas, CSS, fuentes, panel, `robots.txt`, RSS y sitemap). Navegado con navegador en en-US, es-AR, pt-BR, zh-CN y de-DE: sin 4xx y sin bucles.
- **RSS y sitemap:** XML bien formado; 60 ítems con `pubDate`; sitemap sin duplicados.
- **hreflang/canonical:** correctos en portada, secciones, temas y publicaciones (`es`, `pt-BR`, `en`, `zh-Hans`, `x-default` → español).
- **HTML:** `html-validate` (reglas estándar) no marca errores en las páginas generadas; lo único fue el nombre repetido de los `<nav>` (B9).
- **Filtro del archivo:** las filas ocultas tienen su regla `[hidden]` en CSS, el conteo usa `aria-live` y los controles tienen rótulo.

---

## D. Traducciones

Revisé `src/i18n/ui.js` (pt, en, zh) y los textos pt/en/zh de `content/sitio.json`. En general están bien; no hay errores de sentido graves. La terminología de `ui.js` es consistente con las traducciones cargadas en `publicaciones.json` (混合世界大战, （无）序, «hybrid world war», «sistema mundial»).

### Errores de gramática o de sentido

| Dónde | Texto actual | Problema | Propuesta |
|---|---|---|---|
| `ui.js` pt `temaDesc` | `Todas as publicações sobre {tema}.` → «sobre China», «sobre Estados Unidos» | En portugués los países llevan artículo («sobre a China», «sobre os Estados Unidos», «sobre o Oriente Médio»). Así suena a español. | `Todas as publicações do tema «{tema}».` |
| `ui.js` en `temaDesc` | `Everything on {tema}.` → «Everything on United States.», «…on Middle East.» | Falta «the». | `Everything tagged “{tema}”.` |
| `sitio.json` pt, bio 1 | `licenciado em Sociologia` | En Brasil «licenciado» es quien tiene una licenciatura docente. La licenciatura argentina equivale al bacharelado. | `graduado em Sociologia` (o `bacharel em Sociologia`) |
| `sitio.json` pt, bio 2 | `com sede no Instituto de Investigações…` | «Com sede» se dice de instituciones, no de personas. «Investigações» en Brasil remite a investigación policial; research es «pesquisa». | `com atuação no Instituto de Pesquisas em Humanidades e Ciências Sociais (IdIHCS, UNLP-CONICET)`. Mismo cambio en estancias: `Centro de Pesquisas de Política Internacional, CIPI (Cuba)`. |
| `ui.js` zh `sobreBajada`, `sobreCorto`, `pieRol`; `sitio.json` zh bio 2 | `拉普拉塔国立大学教授` | En chino 教授 es el rango de profesor titular, y más abajo `docencia` dice 副教授 (profesor adjunto). Sobredimensiona el cargo y se contradice. | `任教于拉普拉塔国立大学`, o `拉普拉塔国立大学副教授` en todos lados. Confirmar con Gabriel. |
| `ui.js` en `clases.Columna` | `Op-ed` | La misma clase se usa para columnas de radio y video (hay un `video/Columna`), donde «Op-ed» es incorrecto. | `Column` |
| `ui.js` pt `clases.Crónica` | `Crônica` | Falso amigo: en Brasil «crônica» es un género literario. El ítem es la cobertura de un evento. | `Reportagem` |

### Términos poco naturales

| Dónde | Actual | Propuesta |
|---|---|---|
| pt `clases.Ponencia` y `seccionDesc.academico` | `Comunicação` / `comunicações` | `Trabalho em congresso` / `trabalhos em congressos` |
| pt `seccionDesc.libro` | `Livros próprios e organizados.` | `Livros de autoria própria e obras organizadas.` |
| pt `estancias` | `Estadias no exterior` | `Períodos de pesquisa no exterior` |
| pt `cta.video`, `cta.youtube` | `Ver o vídeo`, `Ver no YouTube` | `Assistir ao vídeo`, `Assistir no YouTube` |
| pt `contactoDesc` | `…conferências…` | `…palestras…` |
| pt `sitio.json` | comillas `«…»` | en pt-BR se usan `“…”` |
| en `sitio.json` bio 2 | `an independent researcher at CONICET` | En inglés «independent researcher» se lee como investigador sin afiliación. `holds the rank of Independent Researcher at CONICET, Argentina's national research council` |
| en `sitio.json` docencia 1 | `associate professor` (por «profesor adjunto») | Dudoso: en la escala argentina (titular / asociado / adjunto) «asociado» es otro cargo, superior. Confirmar cuál usa Gabriel en su CV en inglés. |
| en `sitio.json` docencia 2 | `PhD in Social Sciences, MA in…` | Bajo «Teaching» parece una lista de títulos propios. `Graduate programs: PhD in Social Sciences, MA in Social Sciences and MA in Development Policy (UNLP)` |
| en `sitio.json` estancias 2017 | `Postdoctoral stay.` | `Postdoctoral fellowship.` |
| en `verCanal`, `cta.repo`, `verTodo` | `See the channel`, `See in the repository`, `See all` | `Visit the channel`, `View in the repository`, `View all` |
| zh `clases.Panel` | `研讨` | `圆桌讨论` |
| zh `temas.eurasia` | `欧亚` | `欧亚大陆` (como en la bio) |
| zh `temasTitulo`, `filtrarTema`, `f.temas` | `专题` (igual que `clases.Dossier`) | `主题` para temas; dejar `专题` para Dossier |
| zh `con` | `与` → se lee «与 Leandro Morgenfeld» | `合作者：` |
| zh `nav.archivo`, `archivoTitulo`, `verArchivo` | `档案`, `查看全部档案` | `档案` remite a expedientes; `文库` y `查看全部内容` |
| zh `contacto`, `ficha` | `联系`, `信息` | `联系方式`, `基本信息` |
| zh `sitio.json` estancias 2017 | `博士后访问。` | `博士后研究。` |

En pt e inglés, la sección «Notas» se llama `Artigos` / `Articles` y la clase académica «Artículo» se llama `Artigo` / `Article`: se confunden. Si molesta, `Imprensa` / `Press` para la sección.

### Términos chinos dudosos (no los pude verificar en línea)

- **`独立研究员`** (investigador independiente del CONICET): es la traducción literal de la categoría y un lector chino puede leerlo como «investigador sin afiliación». Alternativas: `研究员` a secas en textos cortos, o `独立研究员（CONICET 科研人员职级）` en la bio.
- **`阿根廷国家科学技术研究理事会`** (CONICET): circulan variantes (`国家科学与技术研究理事会`, `…研究委员会`). Está usado igual en `ui.js` y `sitio.json`, que es lo importante. Pedirle a Gabriel la forma que usaron sus anfitriones en Fudan.
- **`阿瑞吉全球研究中心`** (Arrighi Center): el apellido Arrighi suele transcribirse `阿里吉` (también `阿瑞基`). Propuesta: `阿里吉全球研究中心（Arrighi Center for Global Studies）`.
- **`世界（无）序中的中国`**: el juego de «(des)orden» se entiende; no conozco un título oficial en chino. Alternativa: `世界（失）序中的中国`. Conviene dejar el original entre paréntesis.
- **`混合世界大战`**: aceptable y consistente con el contenido; el término corriente para «guerra híbrida» es `混合战争`.
- Sin objeciones: `拉普拉塔国立大学`, `拉丁美洲社会科学理事会（CLACSO）`, `三大洲社会研究所`, `复旦大学`, `里约热内卢联邦大学`, `米纳斯吉拉斯天主教大学`, `人文与教育科学学院`, `加布里埃尔·梅里诺`.

---

## Resumen

| Gravedad | Cantidad |
|---|---|
| Alta | 4 |
| Media | 11 |
| Baja | 15 |
| Traducciones | 7 errores de gramática o sentido, 19 términos poco naturales, 5 términos chinos dudosos |

Los tres más importantes:
1. **A1** — editar cualquiera de los 6 libros con PDF desde el panel le borra el PDF y lo pone como imagen de tapa.
2. **A2** (y M7) — el panel puede guardar contenido que rompe el build (libro sin editorial, día «5.»): el sitio deja de publicarse sin que Gabriel se entere.
3. **A3** — tocar en el archivo una publicación en otro idioma le cambia el idioma del sitio al visitante; junto con **A4**, que además expone las páginas en español a quedar mal indexadas.

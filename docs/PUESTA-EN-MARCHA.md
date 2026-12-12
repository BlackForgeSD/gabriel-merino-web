# Puesta en marcha

Tres cosas para dejar el sitio en producción: elegir el hosting, definir la dirección y darle a Gabriel su clave del panel.

## 1. Hosting

### Opción A — Cloudflare Workers (recomendada)

Es lo que BlackForge ya usa. Funciona con el repositorio privado, el dominio se maneja en el mismo lugar y es la opción más confiable para lectores en China continental (`github.io` suele estar bloqueado o lento allá).

1. En Cloudflare: **Workers & Pages → Create → Import a repository** y elegir este repo.
2. Comando de build: `npm run build`. Comando de deploy: `npx wrangler deploy`.
3. `wrangler.jsonc` ya está en la raíz (sitio estático, con página 404 propia). Si el Worker se va a llamar distinto, cambiar `name`.
4. Asignar el dominio en **Settings → Domains & Routes**.

Cada cambio en `main`, incluidos los que hace el panel, vuelve a publicar el sitio.

### Opción B — GitHub Pages

Requiere que el repo sea público o que la organización tenga un plan pago.

1. **Settings → Pages → Source: GitHub Actions**.
2. Que exista el archivo `.github/publicar-en-pages` (ya está en el repo; también sirve la variable `PUBLICAR_EN_GITHUB_PAGES` = `si`).
3. Correr el workflow **Publicar sitio** a mano la primera vez (pestaña Actions).

Hoy el repo está así, como **vista previa** en `https://blackforgesd.github.io/gabriel-merino-web/`. Mientras `url` esté vacío en `content/sitio.json`, todas las páginas llevan `noindex` para que los buscadores no la indexen. Al pasar a Cloudflare, borrar `.github/publicar-en-pages`.

Con esta opción el panel muestra «Ya está en el sitio» cuando la publicación termina.

Dos cosas a tener en cuenta con GitHub Pages:

- **Usarlo con dominio propio.** En una dirección del tipo `blackforgesd.github.io/gabriel-merino-web/` el navegador trata como un mismo sitio a todos los Pages de la organización, y la clave del panel que Gabriel deja guardada en su dispositivo quedaría al alcance de cualquier script de esos otros sitios.
- **El repo queda público**, y con él los borradores («no se ve en el sitio» vale para el sitio, no para GitHub) y todo lo subido a `public/uploads/`.

## 2. Dirección del sitio

Cuando esté definido el dominio, escribirlo en `content/sitio.json`:

```json
"url": "https://www.ejemplo.com"
```

Se usa para los enlaces canónicos, el mapa del sitio, el RSS y las tarjetas al compartir. Con GitHub Pages no hace falta: el workflow lo calcula solo.

Mientras ese campo esté vacío en un hosting que no sea GitHub Pages, esos enlaces salen apuntando a `localhost` (el build lo avisa con una advertencia). **No lanzar sin completarlo.**

## 3. Clave de acceso al panel

El panel guarda los cambios directamente en este repositorio, así que la «clave» de Gabriel es un token de GitHub con permiso solo sobre este repo.

1. En GitHub, con una cuenta que tenga acceso de escritura al repo: **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. **Resource owner**: `BlackForgeSD`. **Repository access**: *Only select repositories* → este repo.
3. **Repository permissions**:
   - **Contents**: Read and write (obligatorio).
   - **Actions**: Read-only (solo con GitHub Pages, para que el panel pueda avisar cuando terminó de publicar).
4. Vencimiento: el más largo que permita la organización. Anotar la fecha para renovarla antes.
5. Pasarle el token a Gabriel por un canal seguro. Lo pega una sola vez por dispositivo.

Notas:

- Los cambios del panel quedan en el historial de git a nombre de la cuenta que creó el token. Si se quiere que figuren a nombre de Gabriel, crearle una cuenta de GitHub, sumarla al repo y generar el token desde ahí.
- Si la organización exige aprobar los tokens *fine-grained*, un owner tiene que aprobarlo en **Organization settings → Personal access tokens**.
- Para cortar el acceso, revocar el token. Todo lo que hizo el panel se puede revertir desde git.
- El panel apunta a `BlackForgeSD/gabriel-merino-web`, rama `main`. Si el repo se llama distinto, definir `PANEL_REPO=dueño/repo` como variable del build (en GitHub Actions lo toma solo).

## 4. Videos de YouTube

El workflow **Videos nuevos de YouTube** corre todos los días a las 06:23 de Argentina y también se puede lanzar a mano. Lee los canales listados en `content/sitio.json` (`canalesYouTube`) y agrega los videos que falten, con fecha, enlace y temas sugeridos por el título.

GitHub pausa las tareas programadas de un repo si pasan 60 días sin actividad; con el uso normal del panel eso no ocurre.

Si Gabriel borra desde el panel un video que entró solo, queda anotado en `youtubeOcultos` (dentro de `content/publicaciones.json`) y la tarea no lo vuelve a traer.

## 5. Idioma de quien visita

La portada sin idioma en la dirección (`/`) se abre en el idioma del navegador, o en el último que la persona eligió. Las demás páginas no redirigen: un enlace compartido abre lo que se compartió, y si el navegador está en portugués, inglés o chino aparece arriba un aviso con el enlace a esa versión. Los buscadores ven cada página en su idioma, con sus `hreflang`.

## Antes de lanzar

- [ ] Dominio definido y `url` completada en `content/sitio.json`.
- [ ] Email de contacto y foto cargados desde el panel (**Datos del sitio**).
- [ ] Gabriel revisó la bio en los cuatro idiomas (las traducciones al portugués, inglés y chino necesitan una lectura nativa, sobre todo el chino).
- [ ] Alguien que lea portugués y chino revisó una muestra de los títulos y resúmenes traducidos (ver «Traducciones» en `docs/CONTENIDO.md`).
- [ ] Gabriel revisó la lista de `docs/CONTENIDO.md` («Para confirmar con Gabriel»).
- [ ] Token creado y probado: entrar al panel, guardar un borrador y borrarlo.
- [ ] Workflow de videos corrido una vez a mano para confirmar que lee los canales.

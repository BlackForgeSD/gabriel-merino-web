# Contenido

## Qué hay cargado

**361 publicaciones**, de 2003 a 2026.

| Sección | Cantidad |
| --- | --- |
| Notas (columnas, entrevistas y declaraciones en prensa) | 83 |
| Académico (artículos, capítulos, ponencias, tesis, boletines) | 132 |
| Libros | 8 |
| Videos | 77 |
| Radio y podcasts | 61 |

Por idioma original: español 326, inglés 17, portugués 13, chino 4, francés 1.

De los videos, 44 son de sus dos canales de YouTube (los 11 del canal 2050 y los 33 del canal histórico), con fecha y duración tomadas de cada video. El resto son entrevistas, conferencias y paneles en canales de terceros.

## De dónde salió

| Fuente | Qué aportó |
| --- | --- |
| Perfil de Memoria Académica (FaHCE-UNLP), actualizado por él en marzo de 2026 | La lista canónica de libros, capítulos, artículos, ponencias y tesis (97 registros), y los datos de la bio. |
| Canales de YouTube `@gabrielmerino2050` y `@GabrielMerino1` | Los 44 videos propios. |
| Página de autor en Tektónikos | Sus 15 columnas, con fecha exacta. |
| ORCID, ficha de CONICET, CONICET Digital, Crossref, OpenAlex, LA Referencia, SEDICI y los sitios de unas veinte revistas | 27 trabajos que no estaban en su perfil (sobre todo ponencias y artículos del Anuario del IRI), y el DOI, el enlace a la revista y la fecha exacta de los que ya estaban. |
| Relevamiento en la web (prensa, radios, repositorios, CLACSO, Tricontinental, medios de Brasil y China) | Notas, entrevistas, radio, videos de terceros, enlaces a PDF y los resúmenes. |

Los archivos del relevamiento quedaron en `docs/relevamiento/`, junto con el script que los unió (`merge.py`), las correcciones hechas a mano (`correcciones.json`, `titulos.json`) y las traducciones (`traducciones.json`, `aplicar_i18n.py`). Son solo referencia: **no volver a correr el script**, porque regenera `publicaciones.json` desde cero y pisaría lo que se cargó después desde el panel (tiene una traba para evitarlo).

Los resúmenes se escribieron a partir de cada fuente, con palabras propias. 21 publicaciones no tienen resumen (capítulos de libros de cátedra y algunos videos de su canal): se muestran sin él y se puede agregar desde el panel.

## Traducciones

Todos los títulos y resúmenes están traducidos al portugués, al inglés y al chino. En esos idiomas el sitio muestra la traducción, marca el idioma original de cada publicación y, en la página de cada una, deja el título original debajo. Los textos completos no se traducen: el botón lleva siempre a la publicación original.

Las traducciones las hizo Claude, sin revisión de un hablante nativo. Conviene que alguien que lea portugués y chino las mire antes de difundir el sitio en Brasil y en China, sobre todo:

- **Chino**: los nombres de investigadores chinos quedaron en alfabeto latino (Jiang Tianjiao, Tang Yingxia, Wang Cuiwen, Wenmo Jin) porque las fuentes no traen los caracteres. Para las notas sobre Taiwán se usó la forma habitual en China continental (中国大陆与台湾, 台海). Dos titulares de entrevistas en medios argentinos son sensibles para un lector de China continental («La purga de disidentes…» y «El Partido Comunista chino convierte a Xi Jinping…»): están traducidos tal cual; si Gabriel prefiere no mostrarlos en chino, se borra esa traducción desde el panel y queda el título en español.
- **Títulos ambiguos**: «El pulso global se reconfigura…» se leyó como pulseada; «¿Cuál mundo es el que parece estar en eclosión?» quedó como *hatching* / 破壳而出.
- **Libros**: el título se tradujo cuando la publicación es el libro mismo; cuando el libro aparece citado en otro título o en un resumen, queda en español.

Una traducción se corrige desde el panel: **Editar** → **Traducciones del título y el resumen**. Las publicaciones nuevas no se traducen solas: si no se cargan esas casillas, en los otros idiomas se ve el título original.

## Para confirmar con Gabriel

Cosas que entraron con evidencia indirecta o que conviene que él mire:

- **Dos libros que no figuran en su perfil de Memoria Académica**: *Crisis del orden mundial y encrucijada nacional-latinoamericana* (2014) y *Crisis financiera global. La lucha por la reconfiguración del orden mundial* (2011, con Walter Formento).
- **«Qasem Soleimani estaba negociando con Irak y Arabia Saudita…»** (video de su canal histórico, enero de 2020): la descripción nombra a Kamel Gómez El Cheij como entrevistado; no queda claro el papel de Gabriel.
- **CNN Radio, 15/10/2024**, «La tensión militar entre China y Taiwán»: se cargó por título y dirección, sin poder abrir la página.
- **«La muerte política»** (ponencia de 2003, la más antigua del archivo, cuatro años anterior a la siguiente): figura en su perfil institucional y en SEDICI.
- **Capítulo en *¿Hacia la Tercera Guerra Mundial?*** (El Viejo Topo, 2024): el enlace es a un PDF alojado en un sitio de la UNAM, no a la editorial.
- **Coautorías que la ficha editorial no muestra**: Walter Formento en *Crisis financiera global* (2011) y Carlos Rang en *¿Nueva guerra fría o guerra mundial fragmentada?* (2016).
- **Tres publicaciones con el mismo título**, «Coronavirus: golpe económico y pujas geopolíticas» (marzo–septiembre de 2020): la entrevista en AM 1440, la columna del Instituto Tricontinental y el artículo del Anuario del IRI. Lo mismo con «Eurasia y la (re)emergencia de China y Rusia» (boletín de CLACSO y Anuario del IRI).
- **Fechas estimadas**: «Notables», con Jorge Gestoso, en teleSUR (abril de 2022); «El (des)orden multipolar I» en CONAB (marzo de 2026); la crónica del IADE sobre su exposición (2016); «Guerra comercial…» en Página/12 (27/4/2025).
- **Títulos reescritos**: unas treinta entrevistas tenían títulos genéricos («Gabriel Merino en Asuntos Públicos», «DLRM - Gabriel Merino») y se retitularon según el tema. La lista completa está en `docs/relevamiento/titulos.json`.
- **«Declaraciones»**: ocho notas de medios chinos y de habla inglesa (Xinhua, Global Times, China Daily, 参考消息, 澎湃) donde es una de las voces citadas, no el autor. Están marcadas con esa clase; si prefiere no mostrarlas, se borran desde el panel.

## Lo que quedó afuera

Aparecieron en el relevamiento pero no se pudo confirmar que fueran suyos, así que no se cargaron:

- «El patio trasero», *Caras y Caretas*, 4/3/2022 (firmada «Gabriel Merino», sin bio).
- Tres artículos en ALAI: «Capital financiero global, crisis, acumulación y trabajo», «¿Hacia una Nueva Civilización Multipolar?» y «Ganó la profundización de la crisis global».
- En Avión Negro: «¿Moneda Común del Sur o Dolarización?» y «La Política Exterior fuera del debate». En El País Digital: «Bolsonaro al borde del impeachment».
- «Gabriel Merino - El Gran Israel», canal Humo y Espejos (2017), y una entrada de Radio Universidad de 2014 que lo presenta solo como «referente de Canopla».
- El capítulo en inglés de *The Veins of the South Are Still Open* (LeftWord, 2020); sí está la edición en español.
- «New World Geopolitical Moment and the Challenges of International Cooperation» (2020): solo aparece en ResearchGate, sin evento identificado.
- Seis columnas de opinión del IRI-UNLP de las que se conoce título y fecha pero no se llegó a abrir la página: «Qué y quiénes ganaron en Brasil» (2018), «Bolsonaro en Argentina ¿de la muerte del MERCOSUR a la resurrección?» (2019), «“Histórica”, “estratégica” y “amistosa” visita de Xi Jinping a Rusia» (27/3/2023), «Una nueva cumbre “histórica” entre Xi Jinping y Putin» (21/5/2024), «Turquía, Arabia Saudita y Pakistán: la alianza que expresa una nueva realidad…» (13/8/2026) y «OCS y BRICS+: dos cumbres que muestran la creciente centralidad de Eurasia…» (17/9/2026).
- La entrevista de 0223 Radio del 21/4/2020 estaba dos veces (como nota con audio y como video): quedó solo el video.
- «#TengoReunión» (canal En Agenda, 2024) y el podcast Esquina América: puede ser un homónimo.

Si alguno es suyo, se carga en dos minutos desde el panel.

## Lo que falta relevar

El relevamiento se cortó antes de terminar por el límite de búsquedas de la sesión. Quedó sin barrer:

- **Televisión**: C5N, IP Noticias, Canal Abierto, CN23, RT, HispanTV, Canal E, Crónica (más allá de lo que él mismo subió a su canal).
- **Radio**: AM 750, Radio 10, La Patriada, Caput, Cooperativa, Del Plata, Radio Nacional; y podcasts en Spotify, Apple, iVoox y SoundCloud.
- **Prensa**: La Nación, Clarín, Ámbito, Le Monde Diplomatique, Anfibia, Crisis, Letra P, Télam, CELAG, y las búsquedas año por año entre 2014 y 2019, que es donde el archivo está más flaco.
- **Brasil y China**: Brasil de Fato, Opera Mundi, Brasil 247, TV GGN, Guancha, 人民网, 环球时报 en chino.
- **Académico**: se cruzó con ORCID (0000-0002-7802-4307), CONICET, Crossref y OpenAlex. No respondieron el repositorio de CLACSO, Redalyc, las revistas del CIPI de Cuba ni *Austral* (UFRGS), así que puede faltar algún artículo publicado solo ahí. Catorce ponencias constan únicamente en su ficha de CONICET, sin texto en línea.

## Formato de los datos

`content/publicaciones.json`:

```jsonc
{
  "version": 1,
  "destacada": "",              // id de la publicación de portada ("" = la más reciente)
  "items": [
    {
      "id": "el-des-orden-multipolar",   // se genera del título; no cambia al editar
      "type": "academico",               // nota | academico | libro | video | radio
      "kind": "Artículo",                // clase visible: Columna, Entrevista, Capítulo de libro…
      "title": "El (des)orden multipolar",
      "lang": "es",                      // idioma original
      "date": "2025",                    // AAAA, AAAA-MM o AAAA-MM-DD
      "source": "Lua Nova, n.º 126",
      "authors": [],                     // solo si hay coautores (todos, en orden)
      "url": "https://…",                // enlace principal
      "pdf": "uploads/archivo.pdf",      // opcional: ruta subida desde el panel o URL
      "doi": "10.…",                     // opcional
      "repo": "https://…",               // opcional: registro en el repositorio institucional
      "youtubeId": "…", "duration": 507, // videos de YouTube
      "summary": "…",
      "body": "…",                       // opcional: texto completo, párrafos separados por línea en blanco
      "topics": ["transicion-hegemonica"],
      "i18n": { "en": { "title": "…", "summary": "…" } },   // traducciones (pt, en, zh)
      "status": "publicado"              // o "borrador"
    }
  ]
}
```

Tipos y temas válidos: `src/lib/taxonomia.js`. Sus nombres en cada idioma: `src/i18n/ui.js`.

`content/sitio.json` tiene la dirección del sitio, el email, la foto, las redes, los canales de YouTube que se sincronizan, los temas de la barra de portada, la bio en cuatro idiomas, y las listas de «Coordina y dirige», «Docencia» y «Estancias en el exterior». Desde el panel se editan email, foto, redes, bio y miniaturas; el resto se cambia en el archivo.

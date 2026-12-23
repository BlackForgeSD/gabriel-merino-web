# Contenido

## Importación inicial

**597 publicaciones**, de 2003 a 2026.

| Sección | Cantidad |
| --- | --- |
| Notas (columnas, entrevistas y declaraciones en prensa) | 144 |
| Académico (artículos, capítulos, ponencias, tesis, boletines) | 132 |
| Libros | 8 |
| Videos | 165 |
| Radio y podcasts | 148 |

Por idioma original: español 556, portugués 18, inglés 17, chino 5, francés 1.

De los videos, 44 son de sus dos canales de YouTube (los 11 del canal 2050 y los 33 del canal histórico), con fecha y duración tomadas de cada video. El resto son entrevistas, conferencias y paneles en canales de terceros.

De las notas, 47 son «Declaraciones»: artículos de otros (Página/12, El Destape, Sputnik, Xinhua, Global Times…) donde Gabriel es una de las voces citadas. Están en el archivo y en la sección Notas, pero no aparecen en la portada.

## De dónde salió

| Fuente | Qué aportó |
| --- | --- |
| Perfil de Memoria Académica (FaHCE-UNLP), actualizado por él en marzo de 2026 | La lista canónica de libros, capítulos, artículos, ponencias y tesis (97 registros), y los datos de la bio. |
| Canales de YouTube `@gabrielmerino2050` y `@GabrielMerino1` | Los 44 videos propios. |
| Página de autor en Tektónikos | Sus 15 columnas, con fecha exacta. |
| ORCID, ficha de CONICET, CONICET Digital, Crossref, OpenAlex, LA Referencia, SEDICI y los sitios de unas veinte revistas | 27 trabajos que no estaban en su perfil (sobre todo ponencias y artículos del Anuario del IRI), y el DOI, el enlace a la revista y la fecha exacta de los que ya estaban. |
| Relevamiento en la web (prensa, radios, repositorios, CLACSO, Tricontinental, medios de Brasil y China) | Notas, entrevistas, radio, videos de terceros, enlaces a PDF y los resúmenes. |
| Segunda ronda (TV, streaming, radios, podcasts, prensa 2014–2026, Xinhua, universidades de Brasil y México) | 236 publicaciones más: 87 de radio y podcasts, 88 videos y 61 notas. Cada video de YouTube se abrió para confirmar título, canal, fecha y que lo nombran a él. |

Los archivos del relevamiento quedaron en `docs/relevamiento/`, junto con el script que los unió (`merge.py`), las correcciones hechas a mano (`correcciones.json`, `titulos.json`) y las traducciones (`traducciones.json`, `aplicar_i18n.py`). Son solo referencia: **no volver a correr el script**, porque regenera `publicaciones.json` desde cero y pisaría lo que se cargó después desde el panel (tiene una traba para evitarlo).

Los resúmenes se escribieron a partir de cada fuente, con palabras propias. 18 publicaciones no tienen resumen (capítulos de libros de cátedra y algunos videos de su canal): se muestran sin él y se puede agregar desde el panel.

## Traducciones

Los títulos y resúmenes del archivo inicial están traducidos al portugués, al inglés y al chino. En esos idiomas el sitio muestra la traducción, marca el idioma original de cada publicación y, en la página de cada una, deja el título original debajo. Los enlaces externos conservan su destino. El panel permite crear versiones del texto completo de las notas alojadas aquí.

Las traducciones del archivo inicial las hizo Claude, sin revisión de un hablante nativo. Conviene que alguien que lea portugués y chino las mire antes de difundir el sitio en Brasil y en China, sobre todo:

- **Chino**: los nombres de investigadores chinos quedaron en alfabeto latino (Jiang Tianjiao, Tang Yingxia, Wang Cuiwen, Wenmo Jin) porque las fuentes no traen los caracteres. Para las notas sobre Taiwán se usó la forma habitual en China continental (中国大陆与台湾, 台海). Dos titulares de entrevistas en medios argentinos son sensibles para un lector de China continental («La purga de disidentes…» y «El Partido Comunista chino convierte a Xi Jinping…»): están traducidos tal cual; si Gabriel prefiere no mostrarlos en chino, se borra esa traducción desde el panel y queda el título en español.
- **Títulos ambiguos**: «El pulso global se reconfigura…» se leyó como pulseada; «¿Cuál mundo es el que parece estar en eclosión?» quedó como *hatching* / 破壳而出.
- **Libros**: el título se tradujo cuando la publicación es el libro mismo; cuando el libro aparece citado en otro título o en un resumen, queda en español.

Para revisar una traducción, abrir **Editar → Traducciones**. La generación es opcional y solo se ejecuta a pedido. Cada campo sin traducir conserva el original. Ver [manual del panel](PANEL.md#idiomas).

## Para confirmar con Gabriel

Cosas que entraron con evidencia indirecta o que conviene que él mire:

- **Dos libros que no figuran en su perfil de Memoria Académica**: *Crisis del orden mundial y encrucijada nacional-latinoamericana* (2014) y *Crisis financiera global. La lucha por la reconfiguración del orden mundial* (2011, con Walter Formento).
- **«Qasem Soleimani estaba negociando con Irak y Arabia Saudita…»** (video de su canal histórico, enero de 2020): la descripción nombra a Kamel Gómez El Cheij como entrevistado; no queda claro el papel de Gabriel.
- **CNN Radio, 15/10/2024**, «La tensión militar entre China y Taiwán»: se cargó por título y dirección, sin poder abrir la página.
- **«La muerte política»** (ponencia de 2003, la más antigua del archivo, cuatro años anterior a la siguiente): figura en su perfil institucional y en SEDICI.
- **Capítulo en *¿Hacia la Tercera Guerra Mundial?*** (El Viejo Topo, 2024): el enlace es a un PDF alojado en un sitio de la UNAM, no a la editorial.
- **Coautorías que la ficha editorial no muestra**: Walter Formento en *Crisis financiera global* (2011) y Carlos Rang en *¿Nueva guerra fría o guerra mundial fragmentada?* (2016).
- **Tres publicaciones con el mismo título**, «Coronavirus: golpe económico y pujas geopolíticas» (marzo–septiembre de 2020): la entrevista en AM 1440, la columna del Instituto Tricontinental y el artículo del Anuario del IRI. Lo mismo con «Eurasia y la (re)emergencia de China y Rusia» (boletín de CLACSO y Anuario del IRI).
- **Charlas organizadas por CoNaPLa** (2014, 2015 y 2020): se cargaron las que son análisis internacional o de coyuntura (foro «Pensar Nuestra América», presentación del libro de 2014, «Argentina post balotaje», análisis de coyuntura de 2020). Si prefiere no mostrarlas, se borran desde el panel.
- **Títulos reescritos en la segunda ronda**: unas 55 entrevistas tenían por título su nombre, el del programa o la fecha («NTC - Entrevistas: Gabriel Merino», «Entre Líneas 27/10/26…») y se retitularon por tema. Están en `docs/relevamiento/titulos.json`.
- **Fechas estimadas**: «Notables», con Jorge Gestoso, en teleSUR (abril de 2022); «El (des)orden multipolar I» en CONAB (marzo de 2026); la crónica del IADE sobre su exposición (2016); «Guerra comercial…» en Página/12 (27/4/2025).
- **Títulos reescritos**: unas treinta entrevistas tenían títulos genéricos («Gabriel Merino en Asuntos Públicos», «DLRM - Gabriel Merino») y se retitularon según el tema. La lista completa está en `docs/relevamiento/titulos.json`.
- **«Declaraciones»**: ocho notas de medios chinos y de habla inglesa (Xinhua, Global Times, China Daily, 参考消息, 澎湃) donde es una de las voces citadas, no el autor. Están marcadas con esa clase; si prefiere no mostrarlas, se borran desde el panel.

## Lo que quedó afuera

Aparecieron en el relevamiento y no se cargaron. La lista de la segunda ronda, con el motivo de cada una, está en `docs/relevamiento/ronda2_retenidos.json`. Cualquiera se carga en dos minutos desde el panel.

**Para que decida Gabriel (material de su etapa de militancia, 2011–2016):**

- Cuatro textos de Agencia Paco Urondo de 2012 sobre política universitaria y sindical (tres entrevistas y una columna firmada con Facundo Moyano).
- Cinco videos: una entrevista de Agencia Paco Urondo (2011), dos charlas de CoNaPLa (2013), «Abya Yala - CONAPLA» (2015) y una intervención en un encuentro de la Corriente Sindicalismo SXXI (2016).
- Una entrevista de 2014 en Radio Universidad de La Plata como referente de CoNaPLa.

**No se pudo confirmar que sean suyos:**

- Dos apariciones en «Demasiado Humo» (Infocielo, 2016 y 2017): lo presentan como «politólogo» y no hay descripción.
- «Gabriel Merino - El Gran Israel», canal Humo y Espejos (2017). Los otros siete programas de Humo y Espejos sí están: la descripción lo presenta como sociólogo e investigador del CONICET.
- Tres artículos en ALAI («Capital financiero global, crisis, acumulación y trabajo», «¿Hacia una Nueva Civilización Multipolar?», «Ganó la profundización de la crisis global»): el sitio no se deja leer y la evidencia indirecta apunta a otros autores de su grupo (Dierckxsens, Formento).
- «Bolsonaro al borde del impeachment» (El País Digital): el sitio ya no existe y no hay copia.
- El capítulo en inglés de *The Veins of the South Are Still Open* (LeftWord, 2020); sí está la edición en español.
- «New World Geopolitical Moment and the Challenges of International Cooperation» (2020): solo aparece en ResearchGate, sin evento identificado.
- «#TengoReunión» (canal En Agenda, 2024), un entrevistado de NTN24 (2025) y «Gabriel Merino en Intratables sobre Venezuela»: puede ser un homónimo.
- Varios paneles de CLACSO TV y del IRI-UNLP que YouTube devuelve por su nombre pero cuya descripción no lo menciona.

**Repetidos o versiones de algo ya cargado:**

- Tres entrevistas de radio que parecen ser otra subida de una ya cargada (AM 530 de noviembre de 2025, Radio Rebelde de julio de 2020, AM 1440 de 2019).
- Las versiones en francés e inglés de tres piezas de Xinhua que están en español, y las republicaciones en otros países de notas ya cargadas (Caras y Caretas Uruguay, Misión Verdad, Viomundo, El Viejo Topo).
- La entrevista de 0223 Radio del 21/4/2020 y dos de Conclusión y Sputnik que estaban como nota y como audio o video: quedó una sola.
- Recortes de menos de tres minutos de entrevistas que ya están completas.

**Otros:**

- Dos reseñas de terceros sobre *Nuestra América, Estados Unidos y China* (Reoriente-UFRJ y Latinoamérica-UNAM, 2026): no son textos suyos; podrían enlazarse desde la página del libro.
- El prólogo al libro *La democracia en China* (comps. Paule Decrop y Mariano Ciafardini, 2024): lo menciona Xinhua, pero no se encontró la ficha del libro.
- Cursos y foros donde figura como coordinador o docente sin una intervención publicada (curso virtual de CLACSO «China en las transformaciones globales», Foro Mundial de la CASS de 2026).

## Lo que falta relevar

Se hicieron dos rondas de búsqueda. Lo que sigue sin cubrir:

- **Medios que no dejan buscar adentro**: Página/12, El Destape, La Nación, Clarín, Télam, CELAG, Radiocut, Spotify, iVoox, Brasil de Fato, Opera Mundi, teleSUR y Cubadebate. Lo que hay de esos medios salió del buscador general, así que puede faltar algo.
- **Canales de YouTube de medios grandes** (IP Noticias, TV Pública, Radio Nacional, AM 750, El Destape, teleSUR, RT): no se pudo recorrer cada canal; entraron solo las apariciones que el buscador de YouTube devuelve por su nombre.
- **2015 y 2016 en prensa escrita**: no apareció nada.
- **Prensa de Brasil, Francia, Italia y España**: las búsquedas no devolvieron notas propias.
- **Académico**: se cruzó con ORCID (0000-0002-7802-4307), CONICET, Crossref y OpenAlex. No respondieron el repositorio de CLACSO, Redalyc, las revistas del CIPI de Cuba ni *Austral* (UFRGS), así que puede faltar algún artículo publicado solo ahí. Catorce ponencias constan únicamente en su ficha de CONICET, sin texto en línea.

## Formato de los datos

Estos JSON son la fuente de la primera importación. Las ediciones posteriores viven en PostgreSQL. El panel guarda referencias a objetos privados en R2 con rutas del tipo `media/<uuid>.webp`.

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
      "pdf": "media/<uuid>.pdf",      // opcional: ruta subida desde el panel o URL
      "doi": "10.…",                     // opcional
      "repo": "https://…",               // opcional: registro en el repositorio institucional
      "youtubeId": "…", "duration": 507, // videos de YouTube
      "summary": "…",
      "bodyHtml": "<p>…</p>",            // opcional, HTML filtrado en el servidor
      "topics": ["transicion-hegemonica"],
      "i18n": { "en": { "title": "…", "summary": "…", "bodyHtml": "<p>…</p>" } },
      "status": "publicado"              // o "borrador"
    }
  ]
}
```

Las publicaciones históricas con `body` se leen como texto plano. El panel las convierte en párrafos al guardar. Las versiones de `i18n` admiten campos independientes por idioma del sitio. Para originales en otros idiomas también se puede agregar el título y el cuerpo en español. El resumen base sigue en español.

Tipos y temas válidos: `src/lib/taxonomia.js`. Sus nombres en cada idioma: `src/i18n/ui.js`.

`content/sitio.json` tiene la dirección del sitio, el email, la foto, las redes, los canales de YouTube que se sincronizan, los temas de la barra de portada, la bio en cuatro idiomas, y las listas de «Coordina y dirige», «Docencia» y «Estancias en el exterior». Desde el panel se editan email, foto, redes, bio y miniaturas; el resto se administra en la configuración del servidor y la base de datos.

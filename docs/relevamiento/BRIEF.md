# Relevamiento de contenido — Gabriel Merino

## Quién es (para no confundirlo con homónimos)
Gabriel Esteban Merino, sociólogo argentino (La Plata). Doctor en Ciencias Sociales (UNLP).
Investigador del CONICET (IdIHCS, UNLP-CONICET; CISH / CIG), profesor de la UNLP.
Coordinador del Departamento de Eurasia del IRI-UNLP; co-coordinador del GT CLACSO
"China y el mapa del poder mundial"; Instituto Tricontinental. Temas: transición de poder
mundial / transición histórico-espacial, crisis de hegemonía de EE.UU., ascenso de China,
BRICS, Eurasia, "guerra mundial híbrida", multipolaridad, América Latina.
X/Twitter: @gabrielmerino1. YouTube: @gabrielmerino2050 y @GabrielMerino1.
NO es: futbolistas, músicos ni otros "Gabriel Merino" (hay varios). Ante la duda, descartar.

## Reglas
- Usá WebSearch y WebFetch. Si un sitio rechaza la lectura, NO lo rodees (ni caché ni espejos): buscá otra fuente.
- No inventes nada. Cada ítem tiene que salir de una página que abriste o de un resultado de búsqueda que lo muestra con claridad.
- `verified: true` solo si abriste la página y confirmaste título y autoría/participación de Merino.
- Los resúmenes van en español, con tus palabras, 1 o 2 oraciones. Nada de copiar párrafos.
- Títulos exactos, en el idioma original, sin emojis ni mayúsculas sostenidas (pasalas a mayúscula inicial).
- Fechas lo más precisas posible: "YYYY-MM-DD", si no "YYYY-MM", si no "YYYY".
- Sin duplicados dentro de tu archivo. Si una misma obra está en varias URLs, quedate con la más estable (DOI, repositorio institucional, sitio del medio).
- Sé exhaustivo: seguí buscando hasta que las búsquedas nuevas dejen de traer cosas nuevas.

## Formato de salida
Un archivo JSON (UTF-8) con un array de objetos:
{
  "title": "título exacto",
  "type": "academico" | "libro" | "nota" | "radio" | "video",
  "kind": "Artículo" | "Capítulo de libro" | "Libro" | "Tesis" | "Ponencia" | "Documento de trabajo" | "Reseña" | "Columna" | "Entrevista" | "Conferencia" | "Panel" | ...,
  "date": "YYYY-MM-DD" | "YYYY-MM" | "YYYY",
  "source": "revista y número / editorial / medio / programa y radio / canal",
  "authors": ["Gabriel Merino", "..."],          // solo si hay coautores o coordinadores
  "url": "https://...",
  "pdf": "https://...pdf",                        // opcional, solo si es de acceso abierto
  "doi": "10.xxxx/...",                           // opcional
  "lang": "es" | "pt" | "en" | "zh" | "fr" | "it" | "ru" | ...,
  "summary": "1-2 oraciones en español, con tus palabras",
  "topics": ["china", "estados-unidos", "brics", "eurasia", "america-latina", "argentina", "brasil", "europa", "medio-oriente", "guerra-mundial-hibrida", "transicion-hegemonica", "economia-tecnologia", "teoria"],  // solo los que correspondan, de esta lista
  "verified": true | false,
  "note": "aclaración opcional (dudas, versión, etc.)"
}
type: "academico" = artículos, capítulos, ponencias, tesis, documentos de trabajo; "libro" = libros propios o coordinados;
"nota" = columnas escritas por él y entrevistas publicadas como texto; "radio" = audio/podcast/radio; "video" = video en canales de terceros.
Al terminar, validá que el archivo sea JSON válido (python3 -c "import json;json.load(open(RUTA))") y devolvé un informe corto:
cuántos ítems, de qué fuentes, qué no pudiste abrir y qué quedó dudoso.

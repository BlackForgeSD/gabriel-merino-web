# Relevamiento

Material de trabajo con el que se armó la carga inicial del sitio (diciembre de 2026). Es solo referencia: el sitio no lo usa.

- `memoria.json`, `youtube.json`, `tektonikos.json`, `papers.json`, `books.json`, `intl.json`, `media*.json`, `extra_videos.json`, `press.json`: lo que se encontró en cada fuente en la primera ronda.
- `ronda2_media.json`, `ronda2_press.json`, `ronda2_intl.json`: la segunda ronda (TV, radio, podcasts, prensa y medios de afuera). `ronda2_retenidos.json`: lo que apareció en esa ronda y no se cargó, con el motivo.
- `yt_meta.txt`: fecha, duración y canal de cada video de YouTube de terceros, leídos de la página del video.
- `titulos.json`, `excluir.json`, `aprobar.json`, `correcciones.json`: decisiones tomadas a mano (títulos reescritos, lo que se dejó afuera, correcciones de la verificación).
- `revisar.json`: lo que no se cargó por falta de confirmación.
- `verificacion.md`: informe de la verificación de una muestra de 70 publicaciones contra sus páginas.
- `revision_codigo.md`: revisión independiente del código, el panel y las traducciones de la interfaz. Los hallazgos altos y medios quedaron corregidos (salvo lo anotado en `docs/PUESTA-EN-MARCHA.md`); sirve como lista de casos a tener presentes.
- `traducciones.json`: título y resumen de cada publicación en portugués, inglés y chino, con el texto original como clave.
- `merge.py`: une las fuentes y escribe `content/publicaciones.json`. `aplicar_i18n.py`: le agrega las traducciones.

**No correr `merge.py` sobre el sitio en producción**: regenera el archivo desde cero y pisaría lo cargado desde el panel (tiene una traba para evitarlo). Si alguna vez hiciera falta rehacer la carga inicial, el orden es `merge.py`, después `aplicar_i18n.py`.

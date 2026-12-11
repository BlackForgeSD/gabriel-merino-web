# Verificación independiente de `content/publicaciones.json`

Fecha: 11 de diciembre de 2026. Base revisada: 335 ítems (105 academico, 83 nota, 77 video, 62 radio, 8 libro).
No se modificó ningún archivo salvo este informe.

## (i) Resultado de la muestra

Muestra con `random.seed(7)`, excluyendo youtube.com, youtu.be y memoria.fahce.unlp.edu.ar:
25 nota + 15 radio + 15 academico + 5 libro = 60, más las 10 notas en `zh`/`en` que no habían salido sorteadas (la undécima ya estaba adentro). **Total: 70 ítems.**

| | Cantidad |
|---|---|
| Abiertos con WebFetch | 65 |
| OK (existe, es el Merino correcto, título/fecha/medio coinciden, resumen fiel) | 61 |
| Con algún problema real (tabla de abajo) | 4 |
| No se pudieron abrir | 5 |

**No se pudieron abrir** (error del sitio, `client_error`; no es un error del dato, no se rodeó):

- `nuevo-momento-geopolitico-el-des-orden-multipolar` (tektonikos.website)
- `la-guerra-de-ee-uu-e-israel-contra-iran-china-rusia-y-la` (tektonikos.website)
- `deepseek-y-el-momento-ford-de-la-economia-mundial` (tektonikos.website)
- `china-vuelve-a-golpear-en-la-ia-kimi-k3-y-el-nuevo-mapa-del` (tektonikos.website)
- `brics-and-the-global-power-transition` (link.springer.com)

Tektónikos responde de forma intermitente: otras tres notas del mismo sitio sí abrieron y están bien.

**Identidad (homónimos):** en ninguna de las 65 páginas apareció otro Gabriel Merino. En 59 lo presentan de forma explícita (CONICET, UNLP, sociólogo, doctor en Ciencias Sociales, analista internacional, coordinador del GT de CLACSO o profesor de La Plata). En 6 no hay bio, pero el tema es inequívoco: las tres de Tektónikos que abrieron (dos con firma sola y una, desde copia guardada, sin firma visible), Agencia Paco Urondo y la nota de Política y Medios en PIA (firma sola) y el anuncio de Fudan (que da el nombre completo, «Gabriel Esteban Merino»).

**Límite del método:** WebFetch devuelve una lectura de la página, no el HTML crudo. La comparación de copia textual del `summary` es por eso aproximada; no encontré ninguna copia larga. Lo más cercano es `falsedades-del-desarrollo-por-invitacion`, cuyo resumen parafrasea de cerca la bajada de la nota (una oración).

## (ii) Problemas reales de la muestra

| id | Qué está mal | Qué dice la página | Corrección propuesta |
|---|---|---|---|
| `neoliberalismo-capitalismo-financiero-y-mundo-unipolar-auge` | Título sin los artículos y editorial mal escrita («Papel Cocido»). | SEDICI y el encabezado del PDF: «El neoliberalismo, el capitalismo financiero y el mundo unipolar: auge, crisis y transición histórica». Editorial: Papel Cosido. Páginas 112-129. | `title`: «El neoliberalismo, el capitalismo financiero y el mundo unipolar: auge, crisis y transición histórica». `source`: «En: Historia social contemporánea. Una invitación a pensar desde el Sur (Papel Cosido, UNLP), pp. 112-129». Si el `id` sale del título, cambia. |
| `trump-la-fractura-en-estados-unidos-y-sus-implicancias-en-la` | `source` dice «(CLACSO / Siglo XXI)». | La página legal del PDF nombra solo a CLACSO (Buenos Aires, julio de 2018). Siglo XXI figura únicamente en la introducción, como coeditor de volúmenes anteriores. Capítulo en p. 21; el siguiente empieza en p. 43. | `source`: «En: Estados Unidos contra el mundo. Trump y la nueva geopolítica (CLACSO), pp. 21-41». |
| `argentina-atraviesa-un-alineamiento-de-tipo-para-colonial` | El resumen dice que propone equilibrar «la relación con Estados Unidos y China». | La nota no habla de equilibrio entre ambos: plantea una política exterior autónoma, ampliar vínculos comerciales, tecnológicos y diplomáticos, y no subordinarse a una sola potencia. China aparece solo como parte del contexto de la disputa. | Cambiar el cierre por: «…y plantea recuperar una política exterior autónoma, sin subordinarse a una sola potencia». |
| `el-des-orden-multipolar-i` | El resumen habla de «sexta fase». | El texto dice «sexto momento» de la transición. | Reemplazar «sexta fase» por «sexto momento». |

Datos del ítem que la página de `url` no muestra (no los cuento como error; conviene saberlo):

- `publicacion-2` (Fudan): la página es el anuncio de la conferencia (publicado el 11/5/2024, acto del 29/5/2024, los dos oradores). No dice que Merino fuera investigador visitante, como afirma el resumen.
- `crisis-financiera-global-la-lucha-por-la-reconfiguracion-del`: la `url` es la pestaña «Books» del perfil de Academia.edu. Confirma título, editorial y año, pero no nombra a Walter Formento como coautor. Es un enlace genérico, poco estable.
- `nueva-guerra-fria-o-guerra-mundial-fragmentada-el-resurgir-de` y `el-mundo-despues-de-ucrania-nueva-fase-de-la-crisis-global`: la ficha de libros.unlp.edu.ar da como único autor a Gabriel Esteban Merino y no lista capítulos. No pude confirmar ahí la coordinación con Carlos Rang, los «cuatro trabajos» ni el capítulo (el visor de PDF no se dejó leer).
- `geopolitica-y-economia-mundial-el-ascenso-de-china-la-era-trump` y `hacia-una-geografia-economica-y-politica-de-la-complejidad`: la ficha confirma título, autores, EDULP y 2020, pero no los «doce capítulos», la primera edición de 2019 ni el capítulo.
- `crise-de-hegemonia-e-a-ascensao-da-china-seis-tendencias-para`: la página no dice «caderno 1» ni nombra la serie.
- `la-ilusion-del-inminente-colapso-de-china`: abrió desde una copia guardada sin fecha ni firma; título y contenido coinciden.
- `china-y-el-nuevo-mapa-del-poder-mundial-una-perspectiva-desde`: la página de CLACSO dice agosto de 2022; el colofón del PDF, julio de 2022 (que es lo cargado). La `url` es del tipo `?p=87709`; sería mejor el enlace permanente.
- `publicacion-3`: la fecha cargada (19/10/2023) es la del despacho original; la página de 光明网 está fechada el 20/10/2023. En cambio `experts-say-u-s-military-hegemony-wrecks-peace-violates-human` usa la fecha de la reproducción. Criterios distintos para el mismo caso.
- `la-reorganizacion-de-las-fuerzas-productivas-globales` y `la-escalada-del-conflicto-en-medio-oriente`: el título original es solo el nombre y el cargo de Merino, así que el título cargado es descriptivo, armado a partir de la descripción de la página.

## (iii) Ítems sospechosos por sí solos (los 335, sin abrir páginas)

No hay ids repetidos, fechas futuras o imposibles, `source` vacío ni títulos exactamente repetidos dentro de un mismo `type`.

### Sin `summary` (31)

- video (9): `elecciones-en-espana-triunfo-del-pp-avance-de-vox-y-mayor`, `europa-ola-de-protestas-y-crisis-estructural-del-proyecto`, `arde-europa-una-crisis-organica-del-modelo-europeo`, `la-batalla-electoral-en-brasil-analisis-de-la-primera-vuelta-y`, `la-batalla-electoral-en-brasil`, `se-reactiva-la-guerra-de-estados-unidos-e-israel-contra-iran-la`, `el-reequilibrio-de-poder-en-medio-oriente-y-la-guerra-mundial`, `la-guerra-contra-iran-puede-ser-el-principio-del-fin-del`, `dimension-geopolitica-y-geoestrategica-de-la-transicion-des`
- radio (2): `israel-e-iran-por-que-netanyahu-se-aferra-a-la-guerra`, `las-contradicciones-de-milei-ante-la-onu`
- academico (20): `entrevista-a-atilio-boron`, `transiciones-del-siglo-xxi-y-china-china-y-perspectivas-post` (y sus variantes `-2`, `-3`, `-4`, `-5`), `transiciones-del-siglo-xxi-y-china-covid-19-el-nuevo-mapa-del`, `la-industria-en-la-argentina-neoliberal-de-la-alianza-cambiemos`, `los-jugadores-y-los-conflictos`, `los-gobiernos-nacional-populares-de-la-region-en-el-siglo-xxi`, `la-estrategia-del-tlcan-y-la-relacion-de-ee-uu-y-mexico`, `la-alianza-del-pacifico-ap-y-el-acuerdo-transpacifico-tpp-entre`, `globalistas-vs-americanistas`, `el-escenario-de-la-campana-electoral-del-2015-y-trump-en-accion`, `proyectos-en-pugna-en-la-configuracion-de-la-economia-argentina`, `los-mercados-financieros-y-movilidad-de-capitales`, `el-grupo-productivo-y-las-condiciones-economicas-del-pasaje-a`, `de-los-hechos-de-diciembre-de-2001-a-la-masacre-del-puente`, `la-masacre-de-kosteki-y-santillan-acerca-del-mecanismo-de-golpe`, `la-muerte-politica`

### Resúmenes que hablan de la búsqueda o de la ficha, no del contenido

- `entrevista-sobre-el-des-orden-multipolar`: «el Departamento de Eurasia del IRI la reseña como…». El título también es genérico.
- `la-guerra-comercial-entre-estados-unidos-y-china`: «el IRI-UNLP la consigna como…».
- `cafe-virtual-con-atilio-boron`: «que el IRI-UNLP reseña como…».
- `china-crea-un-nuevo-multilateralismo`: «el IdIHCS la difundió con el título…».
- `o-mundo-euroasiatico-desde-moscou`: «otros dos participantes nombrados en el título».
- `conferencia-no-prolam-usp`: solo dice quién la publicó y cuánto dura.
- `el-nuevo-momento-en-el-mapa-del-poder-mundial-el-ascenso-de`: el resumen entero es «Exposición del 13 de noviembre de 2020».
- `entramos-en-una-etapa-de-caos-sistemico-y-crisis-de-hegemonia`: solo entrevistador y fecha.
- `la-relacion-comercial-entre-argentina-y-china`: solo entrevistador y radio.

Resúmenes que no agregan nada al título (repiten título y medio): `china-y-la-transicion-del-poder-mundial`, `la-tension-militar-entre-china-y-taiwan`, `el-globalismo-en-europa`, `la-guerra-de-ucrania-en-una-nueva-fase`, `la-otan-global-respuesta-de-occidente-a-la-crisis-de-hegemonia`, `el-desarrollo-tecnologico-chino-desde-adentro`, `quieren-dolarizacion-porque-quieren-todo`, `geopolitica-y-regionalismo`, `competencia-entre-grandes-potencias-y-guerra-mundial-hibrida`, `la-guerra-de-desgaste-perjudica-a-ucrania-y-la-otan-dialogo`, `guerra-en-ucrania-el-analisis-geopolitico-del-conflicto-belico`.

### Fechas

- `el-nuevo-momento-en-el-mapa-del-poder-mundial-el-ascenso-de`: `date` 2021-04-28, pero el propio resumen dice que la exposición fue el 13/11/2020.
- `guerra-y-multipolaridad-sobre-la-dimension-geopolitica-de-la`: `date` 2024 y `source` «El Viejo Topo», pero la `url` es un PDF subido a un sitio de la UNAM en 2026/02. No cierra entre sí.
- `as-grandes-potencias-e-os-conflitos-armados-contemporaneos`: `date` 2026-10-08, la `url` es una entrada del 17/9/2026 (probablemente el anuncio del minicurso; verificar la fecha de la clase).
- `la-muerte-politica`: 2003, el ítem más antiguo por cuatro años y sin resumen. Confirmar que la ponencia es de él.
- Fecha incompleta en ítems de prensa: `hay-una-lucha-y-una-polarizacion-interna-de-los-capitales-en` (2016), `rusia-y-ucrania-no-avanzan-en-un-alto-al-fuego` (2022-03), `notables-con-jorge-gestoso-ucrania-como-conflicto-mundial` (2022-04), `el-des-orden-multipolar-i` (2026-03; la página solo dice «Marzo 2026»).

### Idioma

- `as-grandes-potencias-e-os-conflitos-armados-contemporaneos`: `lang` «es» con título en portugués.

### Títulos

- `publicacion-4`: el título termina en «访阿根廷国立拉普拉塔大学教授梅里诺» («entrevista al profesor Merino…»), el equivalente chino del «Entrevista a Gabriel Merino» que se quitó en los demás. Ningún otro título contiene «Merino».
- `la-guerra-de-desgaste-perjudica-a-ucrania-y-la-otan-dialogo`: el título arrastra el sufijo «- Diálogo Internacional - AM530», que ya está en `source`.
- `bennet-es-un-hombre-tradicional-de-la-derecha-israeli`: comillas desparejas (abre con « y cierra con ”).
- Sin el punto final de la sigla: `trump-y-el-declive-agresivo-de-los-ee-uu`, `nuestra-america-tablero-de-la-disputa-entre-china-y-ee-uu`, `kimi-k3-la-avanzada-inteligencia-artificial-china-que-desafia-a` (terminan en «EE.UU»).
- Títulos genéricos, que parecen puestos al cargar: `conferencia-no-prolam-usp`, `exposicao-no-prolam-usp-8-de-novembro-de-2024`, `conversacoes-do-ippri`, `conversacion-con-martin-garcia-en-la-juan-domingo`, `cafe-virtual-con-atilio-boron`, `entrevista-sobre-el-des-orden-multipolar`, `entrevista-a-atilio-boron`, `nuevo-momento-geopolitico-mundial-marzo-de-2025`.
- Estilo de comillas mezclado en toda la base: unos 61 títulos con “ ” y 11 con « ».

### Posibles duplicados y títulos casi iguales

- `america-latina-quedara-muy-castigada-por-el-coronavirus` (radio) y `recesion-global-el-coronavirus-es-un-catalizador-de-tendencias` (video): misma fecha (21/4/2020) y mismo medio (0223 Radio). Parece la misma entrevista en dos formatos.
- `la-batalla-electoral-en-brasil` (Short) y `la-batalla-electoral-en-brasil-analisis-de-la-primera-vuelta-y`: mismo día, mismo canal, ambos sin resumen. Igual con `arde-europa-una-crisis-organica-del-modelo-europeo` y `europa-ola-de-protestas-y-crisis-estructural-del-proyecto`.
- Boletines CLACSO n.º 2 a 6: cinco títulos casi idénticos, «Transiciones del siglo XXI y China: China y perspectivas post pandemia» con sufijos II a V, todos sin resumen. Parece el título del repositorio y no el tema de cada número; verificar. Además `eurasia-y-la-re-emergencia-de-china-y-rusia` apunta al PDF del boletín n.º 2, lo que sugiere que ese número tiene otro tema.
- Mismo título en dos `type` (obras distintas, pero se van a ver repetidas en el sitio): «El ascenso de China desde una mirada histórica», «La guerra en Ucrania: un conflicto mundial», «China y el nuevo momento geopolítico mundial» (nota y academico); «Coronavirus: golpe económico y pujas geopolíticas» (nota y video).
- Misma `url` en dos ítems (libro y su capítulo): libros.unlp.edu.ar `book/1492` y `book/1408`.

### Otros

- ids genéricos por título en chino: `publicacion`, `publicacion-2`, `publicacion-3`, `publicacion-4`.
- La serie de PIA Global tiene los sufijos de id al revés: el id sin sufijo es la parte 4 y `-4` es la parte 1.
- `kind` distinto para la misma serie de Tricontinental: los seis cuadernos en español son «Artículo» y sus traducciones al portugués, «Documento de trabajo».
- `publicacion-4`: única `url` con `http://`.
- El campo `destacada` del archivo está vacío.

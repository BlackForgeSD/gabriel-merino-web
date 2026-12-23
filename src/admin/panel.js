import { TIPOS, TEMAS } from '../lib/taxonomia.js';
import { ui } from '../i18n/ui.js';
const raiz = document.getElementById('panel');
const CFG = { sitio: raiz.dataset.sitio };

const TIPO = { nota: 'Nota', academico: 'Texto académico', libro: 'Libro', video: 'Video', radio: 'Radio' };
const CLASES = {
  nota: ['Columna', 'Entrevista'],
  academico: ['Artículo', 'Capítulo de libro', 'Ponencia', 'Documento de trabajo', 'Reseña', 'Tesis'],
  libro: ['Libro'],
  video: ['Análisis', 'Entrevista', 'Conferencia', 'Panel', 'Clase', 'Short'],
  radio: ['Entrevista', 'Columna', 'Podcast'],
};
const CAMPOS = {
  nota: { fuente: 'Medio', fuentePh: 'Tektónikos, Página/12, Perfil…', link: 'Link a la nota', ayuda: 'Pegá la dirección de la nota tal como aparece en el navegador.' },
  academico: { fuente: 'Revista, libro o evento', fuentePh: 'Lua Nova, n.º 126', link: 'Link o DOI', ayuda: 'Si está en acceso abierto, con el link alcanza. También podés subir el PDF.', archivo: 'pdf', archivoRotulo: 'PDF del texto (opcional)', acepta: '.pdf' },
  libro: { fuente: 'Editorial', fuentePh: 'CLACSO / Batalla de Ideas', link: 'Link para leer o comprar', ayuda: 'Puede ser la biblioteca de CLACSO, la editorial o una librería.', archivo: 'image', archivoRotulo: 'Imagen de tapa (opcional)', acepta: '.jpg,.jpeg,.png,.webp' },
  video: { fuente: 'Canal o programa', fuentePh: 'YouTube · Gabriel Merino 2050', link: 'Link de YouTube', ayuda: 'Pegá el link del video y se va a poder ver dentro del sitio. Los videos de tus dos canales entran solos una vez por día.' },
  radio: { fuente: 'Programa y radio', fuentePh: 'Modo Fontevecchia · Radio Perfil', link: 'Link a la entrevista', ayuda: 'Si no hay link, subí el audio.', archivo: 'audio', archivoRotulo: 'Archivo de audio (opcional)', acepta: '.mp3,.m4a,.ogg' },
};
const IDIOMAS = [['es', 'Español'], ['pt', 'Português'], ['en', 'English'], ['zh', '中文'], ['fr', 'Français'], ['it', 'Italiano'], ['ru', 'Русский']];
const TRADUCIBLES = [['pt', 'Portugués'], ['en', 'Inglés'], ['zh', 'Chino']];
const MAX_LISTA = 300;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const TEMA = ui.es.temas;

const estado = {
  revision: 0,
  pub: null,
  sitio: null,
  vista: 'lista',
  editando: null,
  borrador: null,
  borradorSitio: null,
  sucio: false, // hay cambios escritos sin guardar
  filtro: { q: '', tipo: '', estado: '' },
  ocupado: false,
  aviso: null, // { clase: 'ok' | 'error' | 'espera', texto, enlace }
};

/* ------------------------------------------------------------------ utilidades */

function h(etiqueta, props, ...hijos) {
  const el = document.createElement(etiqueta);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'hidden' || k === 'selected') el[k] = v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo == null || hijo === false) continue;
    el.append(hijo.nodeType ? hijo : document.createTextNode(String(hijo)));
  }
  return el;
}

const sinAcentos = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');

function slug(s, maximo = 64) {
  let base = sinAcentos(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (base.length > maximo) base = base.slice(0, maximo).replace(/-[^-]*$/, '');
  return base || 'publicacion';
}

function idYouTube(url) {
  const texto = String(url || '').trim();
  let host = '';
  try {
    host = new URL(texto).hostname.replace(/^(www|m|music)\./, '');
  } catch (e) {
    return '';
  }
  if (!['youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(host)) return '';
  const m = texto.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/live\/|\/embed\/)([\w-]{6,})/);
  return m ? m[1] : '';
}

const esDoi = (texto) => /^10\.\d{4,}\/\S+$/.test(String(texto || '').trim());

const claveFecha = (f) => `${f || '0000'}-00-00`.slice(0, 10);

function fechaLegible(f) {
  if (!f) return 'Sin fecha';
  const [a, m, d] = f.split('-').map(Number);
  if (!m) return String(a);
  return d ? `${d} de ${MESES[m - 1]} de ${a}` : `${MESES[m - 1]} de ${a}`;
}

function limpiar(obj) {
  const salida = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v == null || v === '' || v === false) continue;
    if (Array.isArray(v) && v.length === 0) continue;
    if (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0) continue;
    salida[k] = v;
  }
  return salida;
}

/* ------------------------------------------------------------------ datos */

async function pedir(url, datos) {
  const opciones = datos instanceof File ? {method:'POST',body:datos}
    : datos ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)} : {};
  const resp = await fetch(url, opciones);
  if (!resp.ok) {
    const mensajes = {
      400: 'Revisá los datos ingresados.',
      401: 'La sesión venció. Copiá los cambios y volvé a entrar.',
      409: 'El archivo cambió mientras editabas. Copiá los cambios y recargá la página.',
      413: 'El archivo o texto supera el tamaño permitido.',
      415: 'No se reconoce el formato del archivo.',
      429: 'Esperá unos minutos antes de volver a intentar.',
    };
    throw Object.assign(new Error(mensajes[resp.status] || 'No se pudo completar la operación. Probá de nuevo.'), {estado:resp.status});
  }
  return resp.json();
}

async function cargar() {
  const {revision, pub, sitio} = await pedir('/api/panel');
  estado.revision = revision;
  estado.pub = {datos:pub};
  estado.sitio = {datos:sitio};
  estado.vista = 'lista';
  pintar();
}

async function enviar(cambio) {
  try {
    const {revision} = await pedir('/api/panel', {revision:estado.revision,cambio});
    estado.revision = revision;
  } catch (e) {
    if (e.estado !== 409 || cambio.accion !== 'guardar') throw e;
    // Si el cron sumó un video, podemos guardar sin pisar el trabajo de otro editor.
    const nuevo = await pedir('/api/panel');
    const anterior = estado.pub.datos.items.find(it => it.id === cambio.datos.id);
    const vigente = nuevo.pub.items.find(it => it.id === cambio.datos.id);
    if (JSON.stringify(anterior) !== JSON.stringify(vigente) || estado.borradorSitio) throw e;
    const result = await pedir('/api/panel', {revision:nuevo.revision,cambio});
    estado.revision = result.revision;
    estado.sitio.datos = nuevo.sitio;
    estado.pub.datos.items = nuevo.pub.items;
    estado.pub.datos.destacada = nuevo.pub.destacada;
  }
}

async function subirArchivo(archivo, acepta) {
  const tipo = acepta === '.pdf' ? 'pdf' : acepta.includes('.mp3') ? 'audio' : 'foto';
  const mb = {foto:10,pdf:30,audio:100}[tipo];
  if (!archivo.size || archivo.size > mb * 1_000_000) throw new Error('Elegí un archivo de hasta ' + mb + ' MB.');
  return (await pedir('/api/archivos?tipo=' + tipo, archivo)).ruta;
}

function avisar(clase, texto, conEnlace) {
  estado.aviso = texto ? { clase, texto, enlace: !!conEnlace } : null;
  pintarAviso();
}

function mensajeError(e) {
  return (e && e.message) || 'Algo salió mal. Probá de nuevo.';
}

/* ------------------------------------------------------------------ sesión */

async function salir() {
  if (estado.ocupado) return;
  try {
    await pedir('/api/auth/sign-out', {});
    estado.sucio = false;
    location.replace(CFG.sitio + 'admin/');
  } catch (e) {
    avisar('error',mensajeError(e));
  }
}

function pintarIngreso(mensaje = '', modo = 'entrar', token = '') {
  const recuperar = modo === 'recuperar';
  const nueva = modo === 'nueva';
  const email = h('input', { class:'p-campo', id:'email', type:'email', autocomplete:'username', required:true });
  const clave = h('input', { class:'p-campo', id:'clave', type:'password', minlength:12,
    autocomplete:nueva ? 'new-password' : 'current-password', required:true });
  const recordar = h('input', { type:'checkbox', id:'recordar' });
  const boton = h('button', { class:'boton', type:'submit' }, recuperar ? 'Enviar enlace' : nueva ? 'Guardar contraseña' : 'Entrar');
  const aviso = h('p', {class:'p-ayuda', role:'status'}, mensaje);
  async function submit(ev) {
    ev.preventDefault();
    boton.disabled = true;
    try {
      if (recuperar) {
        await pedir('/api/auth/request-password-reset',{email:email.value});
        pintarIngreso('Si el correo está registrado, te va a llegar un enlace para recuperar la contraseña.');
      } else if (nueva) {
        await pedir('/api/auth/reset-password',{token,newPassword:clave.value});
        pintarIngreso('Ya podés entrar con tu nueva contraseña.');
      } else {
        await pedir('/api/auth/sign-in/email',{email:email.value,password:clave.value,rememberMe:recordar.checked});
        await cargar();
      }
    } catch (e) {
      aviso.className = 'p-error';
      aviso.textContent = nueva ? 'No se pudo cambiar la contraseña. Pedí otro enlace.'
        : e.estado === 401 ? 'Revisá tu correo y contraseña.' : mensajeError(e);
    } finally { boton.disabled = false; }
  }
  const form = h('form',{class:'p-ingreso',onsubmit:submit},
    h('h1',{class:'titular titular--l'}, recuperar ? 'Recuperar acceso' : nueva ? 'Nueva contraseña' : 'Panel'),
    !nueva && [h('label',{class:'p-rotulo',for:'email'},'Correo electrónico'),email],
    !recuperar && [h('label',{class:'p-rotulo',for:'clave'},nueva ? 'Contraseña nueva (mínimo 12 caracteres)' : 'Contraseña'),clave],
    modo === 'entrar' && h('label',{class:'p-check'},recordar,' Recordarme en este dispositivo'),
    aviso,boton,
    h('button',{class:'p-enlace',type:'button',onclick:()=>pintarIngreso('',modo === 'entrar'?'recuperar':'entrar')},
      modo === 'entrar' ? 'Olvidé mi contraseña' : 'Volver al ingreso'));
  raiz.replaceChildren(cabecera(false),h('main',{class:'contenedor p-main'},form));
  (nueva ? clave : email).focus();
}

function cabecera(conSesion) {
  return h(
    'header',
    { class: 'cab' },
    h(
      'div',
      { class: 'contenedor' },
      h(
        'div',
        { class: 'cab__fila' },
        h('a', { class: 'marca', href: CFG.sitio }, 'Gabriel Merino'),
        h('span', { class: 'etiqueta etiqueta--sol', style: 'margin-right:auto' }, 'Panel'),
        h(
          'nav',
          { class: 'nav', 'aria-label': 'Panel' },
          h('a', { href: CFG.sitio, target: '_blank', rel: 'noopener' }, 'Ver el sitio ↗'),
          conSesion && h('a', { href: '#', onclick: (ev) => { ev.preventDefault(); salir(); } }, 'Salir'),
        ),
      ),
    ),
  );
}

let cajaAviso = null;

function pintarAviso() {
  if (!cajaAviso) return;
  const a = estado.aviso;
  cajaAviso.hidden = !a;
  if (!a) return;
  cajaAviso.className = `p-aviso p-aviso--${a.clase}`;
  cajaAviso.replaceChildren(
    h('span', null, a.texto),
    a.enlace && h('a', { class: 'enlace', href: CFG.sitio, target: '_blank', rel: 'noopener' }, 'Ver el sitio ↗'),
  );
}

function pintar() {
  const pestanas = [
    ['lista', 'Publicaciones'],
    ['form', estado.editando ? 'Editar' : 'Nueva publicación'],
    ['sitio', 'Datos del sitio'],
  ];
  cajaAviso = h('div', { class: 'p-aviso', role: 'status', hidden: true });
  const cuerpo = estado.vista === 'lista' ? vistaLista() : estado.vista === 'form' ? vistaFormulario() : vistaSitio();
  raiz.replaceChildren(
    cabecera(true),
    h(
      'main',
      { class: 'contenedor p-main' },
      h(
        'div',
        { class: 'p-pestanas', role: 'tablist' },
        pestanas.map(([clave, rotulo]) =>
          h(
            'button',
            {
              type: 'button',
              class: 'pastilla',
              role: 'tab',
              'aria-selected': String(estado.vista === clave),
              'aria-pressed': String(estado.vista === clave),
              onclick: () => {
                if (estado.ocupado) return;
                if (clave === 'form' && !estado.borrador) abrirFormulario(null);
                else {
                  estado.vista = clave;
                  pintar();
                }
              },
            },
            rotulo,
          ),
        ),
      ),
      cajaAviso,
      cuerpo,
    ),
  );
  pintarAviso();
}

/* ------------------------------------------------------------------ lista */

function vistaLista() {
  const datos = estado.pub.datos;
  const items = [...datos.items].sort((a, b) => claveFecha(b.date).localeCompare(claveFecha(a.date)));
  const publicadas = items.filter((it) => it.status !== 'borrador').length;
  const lista = h('ul', { class: 'p-lista' });
  const conteo = h('p', { class: 'p-conteo' });

  function filtrar() {
    const q = sinAcentos(estado.filtro.q).toLowerCase().trim();
    const visibles = items.filter(
      (it) =>
        (!estado.filtro.tipo || it.type === estado.filtro.tipo) &&
        (!estado.filtro.estado || (estado.filtro.estado === 'borrador') === (it.status === 'borrador')) &&
        (!q || sinAcentos(`${it.title} ${it.source || ''}`).toLowerCase().includes(q)),
    );
    conteo.textContent = `${visibles.length} de ${items.length} · ${publicadas} publicadas · ${items.length - publicadas} borradores`;
    lista.replaceChildren(
      ...visibles.slice(0, MAX_LISTA).map((it) => filaLista(it, datos.destacada === it.id)),
      visibles.length === 0 && h('li', { class: 'p-vacio' }, 'No hay publicaciones con ese filtro.'),
      visibles.length > MAX_LISTA && h('li', { class: 'p-vacio' }, `Se muestran las ${MAX_LISTA} más recientes de ${visibles.length}. Para llegar a las demás, usá el buscador o los filtros.`),
    );
  }

  const buscar = h('input', {
    class: 'p-campo',
    type: 'search',
    id: 'p-buscar',
    placeholder: 'Buscar por título o medio',
    value: estado.filtro.q,
    oninput: (ev) => {
      estado.filtro.q = ev.target.value;
      filtrar();
    },
  });
  const selTipo = h(
    'select',
    { class: 'p-campo', id: 'p-tipo', onchange: (ev) => { estado.filtro.tipo = ev.target.value; filtrar(); } },
    h('option', { value: '' }, 'Todos los tipos'),
    TIPOS.map((tp) => h('option', { value: tp, selected: estado.filtro.tipo === tp }, TIPO[tp])),
  );
  const selEstado = h(
    'select',
    { class: 'p-campo', id: 'p-estado', onchange: (ev) => { estado.filtro.estado = ev.target.value; filtrar(); } },
    h('option', { value: '' }, 'Publicadas y borradores'),
    h('option', { value: 'publicado', selected: estado.filtro.estado === 'publicado' }, 'Solo publicadas'),
    h('option', { value: 'borrador', selected: estado.filtro.estado === 'borrador' }, 'Solo borradores'),
  );

  filtrar();
  return h(
    'section',
    { class: 'p-seccion' },
    h(
      'div',
      { class: 'p-titulo-fila' },
      h('h1', { class: 'titular titular--m' }, 'Tus publicaciones'),
      h('button', { type: 'button', class: 'boton', onclick: () => abrirFormulario(null) }, '+ Nueva publicación'),
    ),
    h(
      'div',
      { class: 'p-filtros' },
      h('label', { class: 'p-grupo p-grupo--crece' }, h('span', { class: 'p-rotulo' }, 'Buscar'), buscar),
      h('label', { class: 'p-grupo' }, h('span', { class: 'p-rotulo' }, 'Tipo'), selTipo),
      h('label', { class: 'p-grupo' }, h('span', { class: 'p-rotulo' }, 'Estado'), selEstado),
    ),
    conteo,
    lista,
  );
}

function filaLista(it, enPortada) {
  const acciones = h('div', { class: 'p-acciones' });
  const pintarAcciones = (confirmando) => {
    acciones.replaceChildren(
      ...(confirmando
        ? [
            h('span', { class: 'p-confirma' }, '¿Borrar para siempre?'),
            h('button', { type: 'button', class: 'p-boton p-boton--peligro', onclick: () => borrar(it) }, 'Sí, borrar'),
            h('button', { type: 'button', class: 'p-boton', onclick: () => pintarAcciones(false) }, 'Cancelar'),
          ]
        : [
            h('button', { type: 'button', class: 'p-boton', onclick: () => abrirFormulario(it.id) }, 'Editar'),
            it.status !== 'borrador' &&
              h(
                'button',
                { type: 'button', class: `p-boton${enPortada ? ' p-boton--activo' : ''}`, 'aria-pressed': String(enPortada), onclick: () => destacar(it, !enPortada) },
                enPortada ? 'En portada' : 'Poner en portada',
              ),
            it.status !== 'borrador' && h('a', { class: 'p-boton', href: `${CFG.sitio}p/${it.id}/`, target: '_blank', rel: 'noopener' }, 'Ver ↗'),
            h('button', { type: 'button', class: 'p-boton', onclick: () => pintarAcciones(true) }, 'Borrar'),
          ]),
    );
  };
  pintarAcciones(false);
  return h(
    'li',
    { class: 'p-item' },
    h(
      'div',
      { class: 'p-item__meta' },
      h('span', { class: `p-estado${it.status === 'borrador' ? ' p-estado--borrador' : ''}` }, it.status === 'borrador' ? 'Borrador' : 'Publicado'),
      h('span', { class: 'p-item__tipo' }, it.kind || TIPO[it.type] || it.type),
      h('span', null, fechaLegible(it.date)),
      it.lang && it.lang !== 'es' && h('span', { class: 'chip' }, it.lang),
    ),
    h('p', { class: 'p-item__titulo' }, it.title),
    it.source && h('p', { class: 'p-item__fuente' }, it.source),
    acciones,
  );
}

async function conGuardado(tarea, textoOk) {
  if (estado.ocupado) return;
  estado.ocupado = true;
  avisar('espera', 'Guardando…');
  try {
    await tarea();
    estado.ocupado = false;
    return true;
  } catch (e) {
    estado.ocupado = false;
    avisar('error', mensajeError(e));
    return false;
  } finally {
    if (!estado.ocupado && textoOk && estado.aviso && estado.aviso.clase === 'espera') avisar('ok', textoOk, true);
  }
}

async function borrar(it) {
  const ok = await conGuardado(async () => {
    await enviar({accion:'borrar', id:it.id});
    const d = estado.pub.datos;
    d.items = d.items.filter(x => x.id !== it.id);
    if (d.destacada === it.id) d.destacada = '';
  }, 'Borrado.');
  if (ok) pintarConAviso();
}

async function destacar(it, poner) {
  const ok = await conGuardado(async () => {
    const id = poner ? it.id : '';
    await enviar({accion:'portada', id});
    estado.pub.datos.destacada = id;
  }, poner ? 'Puesta en portada.' : 'Sacada de portada.');
  if (ok) pintarConAviso();
}

function pintarConAviso() {
  const aviso = estado.aviso;
  pintar();
  estado.aviso = aviso;
  pintarAviso();
}

/* ------------------------------------------------------------------ formulario */

function abrirFormulario(id) {
  if (estado.ocupado) return;
  const base = id ? estado.pub.datos.items.find((it) => it.id === id) : null;
  estado.editando = base ? base.id : null;
  const [a, m, d] = base && base.date ? base.date.split('-') : ['', '', ''];
  estado.borrador = {
    type: base ? base.type : 'nota',
    kind: base ? base.kind || '' : CLASES.nota[0],
    lang: base ? base.lang || 'es' : 'es',
    title: base ? base.title : '',
    anio: a || '',
    mes: m || '',
    dia: d || '',
    source: base ? base.source || '' : '',
    url: base ? base.url || '' : '',
    authors: base ? (base.authors || []).join(', ') : '',
    topics: base ? [...(base.topics || [])] : [],
    summary: base ? base.summary || '' : '',
    body: base ? base.body || '' : '',
    i18n: base && base.i18n ? JSON.parse(JSON.stringify(base.i18n)) : {},
    archivos: { pdf: (base && base.pdf) || '', image: (base && base.image) || '', audio: (base && base.audio) || '' },
    fotos: [...(base?.photos || [])],
    archivoNuevo: null,
  };
  estado.sucio = false;
  estado.vista = 'form';
  estado.aviso = null;
  pintar();
}

function vistaFormulario() {
  const b = estado.borrador;
  if (!b) {
    abrirFormulario(null);
    return h('div');
  }
  const cfg = CAMPOS[b.type];
  const error = h('p', { class: 'p-error', role: 'alert', hidden: true });
  const campo = (clave, extra) => h('input', { class: 'p-campo', value: b[clave], oninput: (ev) => { b[clave] = ev.target.value; }, ...extra });

  const pastillasTipo = h(
    'div',
    { class: 'pastillas', role: 'group', 'aria-label': 'Tipo de publicación' },
    TIPOS.map((tp) =>
      h(
        'button',
        {
          type: 'button',
          class: 'pastilla',
          'aria-pressed': String(b.type === tp),
          onclick: () => {
            if (b.type === tp) return;
            b.type = tp;
            b.kind = CLASES[tp][0];
            b.archivoNuevo = null;
            pintar();
          },
        },
        TIPO[tp],
      ),
    ),
  );

  const selClase = h(
    'select',
    { class: 'p-campo', id: 'f-clase', onchange: (ev) => { b.kind = ev.target.value; } },
    [...new Set([...CLASES[b.type], b.kind].filter(Boolean))].map((c) => h('option', { value: c, selected: b.kind === c }, c)),
  );
  const selIdioma = h(
    'select',
    { class: 'p-campo', id: 'f-idioma', onchange: (ev) => { b.lang = ev.target.value; } },
    IDIOMAS.map(([c, n]) => h('option', { value: c, selected: b.lang === c }, n)),
  );
  const selMes = h(
    'select',
    { class: 'p-campo', id: 'f-mes', onchange: (ev) => { b.mes = ev.target.value; } },
    h('option', { value: '' }, '—'),
    MESES.map((n, i) => {
      const v = String(i + 1).padStart(2, '0');
      return h('option', { value: v, selected: b.mes === v }, n);
    }),
  );

  const archivoActual = cfg.archivo ? b.archivos[cfg.archivo] : '';
  const nombreArchivo = h('span', { class: 'p-archivo__nombre' }, b.archivoNuevo ? `Listo para subir: ${b.archivoNuevo.name}` : archivoActual ? `Archivo cargado: ${archivoActual.split('/').pop()}` : 'Tocá para elegir un archivo de tu compu o celular');
  const bloqueArchivo =
    cfg.archivo &&
    h(
      'div',
      { class: 'p-grupo' },
      h('label', { class: 'p-rotulo', for: 'f-archivo' }, cfg.archivoRotulo),
      h(
        'label',
        { class: 'p-archivo', for: 'f-archivo' },
        h('span', { class: 'p-archivo__icono', 'aria-hidden': 'true' }, '↑'),
        nombreArchivo,
        h('input', {
          id: 'f-archivo',
          class: 'oculto-visual',
          type: 'file',
          accept: cfg.acepta,
          onchange: (ev) => {
            b.archivoNuevo = ev.target.files[0] || null;
            nombreArchivo.textContent = b.archivoNuevo ? `Listo para subir: ${b.archivoNuevo.name}` : 'Tocá para elegir un archivo de tu compu o celular';
          },
        }),
      ),
      archivoActual &&
        h('button', { type: 'button', class: 'p-enlace', onclick: () => { b.archivos[cfg.archivo] = ''; b.archivoNuevo = null; estado.sucio = true; pintar(); } }, 'Quitar el archivo cargado'),
    );

  const temas = h(
    'div',
    { class: 'p-temas', role: 'group', 'aria-label': 'Temas' },
    TEMAS.map((tm) =>
      h(
        'label',
        { class: 'p-check' },
        h('input', {
          type: 'checkbox',
          checked: b.topics.includes(tm),
          onchange: (ev) => {
            b.topics = ev.target.checked ? [...b.topics, tm] : b.topics.filter((x) => x !== tm);
          },
        }),
        ` ${TEMA[tm]}`,
      ),
    ),
  );

  const traducciones = h(
    'details',
    { class: 'p-plegable' },
    h('summary', null, 'Traducciones del título y el resumen (opcional)'),
    h('p', { class: 'p-ayuda' }, 'El resumen de arriba es el que se ve en español. Si dejás vacías estas casillas, en los otros idiomas se muestra el título original con el aviso «Original en español».'),
    [['es', 'Español'], ...TRADUCIBLES].map(([c, n]) => {
      const conTitulo = c !== b.lang; // el título original ya está arriba
      const conResumen = c !== 'es'; // el resumen en español ya está arriba
      if (!conTitulo && !conResumen) return null;
      b.i18n[c] = b.i18n[c] || {};
      return h(
        'div',
        { class: 'p-grupo' },
        conTitulo && h('label', { class: 'p-rotulo', for: `f-tr-t-${c}` }, `${n}: título`),
        conTitulo && h('input', { class: 'p-campo', id: `f-tr-t-${c}`, value: b.i18n[c].title || '', oninput: (ev) => { b.i18n[c].title = ev.target.value; } }),
        conResumen && h('label', { class: 'p-rotulo', for: `f-tr-r-${c}` }, `${n}: resumen`),
        conResumen && h('textarea', { class: 'p-campo', id: `f-tr-r-${c}`, rows: 3, oninput: (ev) => { b.i18n[c].summary = ev.target.value; } }, b.i18n[c].summary || ''),
      );
    }),
  );

  const textoCompleto = h(
    'details',
    { class: 'p-plegable', open: !!b.body },
    h('summary', null, 'Texto completo o transcripción (opcional)'),
    h('textarea', { class: 'p-campo', id: 'f-cuerpo', rows: 12, 'aria-label': 'Texto completo', oninput: (ev) => { b.body = ev.target.value; } }, b.body),
    h('p', { class: 'p-ayuda' }, 'Dejá una línea en blanco entre párrafos.'),
  );

  let pedido = '';
  const botonPublicar = h('button', { type: 'submit', class: 'boton', dataset: { estado: 'publicado' }, onclick: () => { pedido = 'publicado'; } }, 'Publicar');
  const botonBorrador = h('button', { type: 'submit', class: 'boton boton--linea', dataset: { estado: 'borrador' }, onclick: () => { pedido = 'borrador'; } }, 'Guardar borrador');

  return h(
    'form',
    {
      class: 'p-seccion p-form',
      novalidate: true,
      oninput: () => { estado.sucio = true; },
      onchange: () => { estado.sucio = true; },
      // Enter en una casilla no publica: hay que tocar uno de los dos botones.
      onkeydown: (ev) => { if (ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.preventDefault(); },
      onsubmit: async (ev) => {
        ev.preventDefault();
        const como = (ev.submitter && ev.submitter.dataset.estado) || pedido;
        pedido = '';
        if (como !== 'publicado' && como !== 'borrador') return;
        const problema = validar(b);
        if (problema) {
          error.textContent = problema;
          error.hidden = false;
          error.scrollIntoView({ block: 'center', behavior: 'smooth' });
          return;
        }
        error.hidden = true;
        botonPublicar.disabled = botonBorrador.disabled = true;
        const ok = await conGuardado(() => guardarFormulario(b, como, cfg), como === 'borrador' ? 'Guardado como borrador (no se ve en el sitio).' : 'Guardado.');
        if (ok) {
          estado.vista = 'lista';
          estado.editando = null;
          estado.borrador = null;
          estado.sucio = false;
          pintarConAviso();
        } else {
          botonPublicar.disabled = botonBorrador.disabled = false;
        }
      },
    },
    h('h1', { class: 'titular titular--m' }, estado.editando ? 'Editar publicación' : 'Nueva publicación'),

    h('div', { class: 'p-grupo' }, h('span', { class: 'p-rotulo' }, '1 · ¿Qué vas a subir?'), pastillasTipo),

    h(
      'div',
      { class: 'p-grupo' },
      h('label', { class: 'p-rotulo', for: 'f-titulo' }, '2 · Título'),
      campo('title', { id: 'f-titulo', class: 'p-campo p-campo--grande', placeholder: 'Como querés que aparezca en el sitio', required: true }),
    ),

    h(
      'div',
      { class: 'p-linea' },
      h('div', { class: 'p-grupo' }, h('label', { class: 'p-rotulo', for: 'f-clase' }, 'Clase'), selClase),
      h('div', { class: 'p-grupo' }, h('label', { class: 'p-rotulo', for: 'f-idioma' }, 'Idioma original'), selIdioma),
    ),

    h(
      'fieldset',
      { class: 'p-linea p-fecha' },
      h('legend', { class: 'p-rotulo' }, 'Fecha (el año alcanza)'),
      h('div', { class: 'p-grupo' }, h('label', { class: 'p-subrotulo', for: 'f-dia' }, 'Día'), campo('dia', { id: 'f-dia', inputmode: 'numeric', maxlength: 2, placeholder: '—' })),
      h('div', { class: 'p-grupo' }, h('label', { class: 'p-subrotulo', for: 'f-mes' }, 'Mes'), selMes),
      h('div', { class: 'p-grupo' }, h('label', { class: 'p-subrotulo', for: 'f-anio' }, 'Año'), campo('anio', { id: 'f-anio', inputmode: 'numeric', maxlength: 4, placeholder: String(new Date().getFullYear()) })),
    ),

    h('div', { class: 'p-grupo' }, h('label', { class: 'p-rotulo', for: 'f-fuente' }, cfg.fuente), campo('source', { id: 'f-fuente', placeholder: cfg.fuentePh })),

    h(
      'div',
      { class: 'p-grupo' },
      h('label', { class: 'p-rotulo', for: 'f-link' }, `3 · ${cfg.link}`),
      campo('url', { id: 'f-link', type: 'url', inputmode: 'url', placeholder: 'https://' }),
      h('p', { class: 'p-ayuda' }, cfg.ayuda),
    ),

    bloqueArchivo,
    b.type === 'nota' && h('div',{class:'p-grupo'},
      h('label',{class:'p-rotulo',for:'f-fotos'},'Fotos de la nota'),
      h('p',{class:'p-ayuda'},'Hasta 12 fotos de 10 MB cada una. JPG, PNG o WebP.'),
      h('input',{id:'f-fotos',class:'p-campo',type:'file',accept:'.jpg,.jpeg,.png,.webp',multiple:true,
        onchange:ev=>{
          const nuevas = [...ev.target.files];
          ev.target.value = '';
          if (b.fotos.length + nuevas.length > 12 || nuevas.some(f=>f.size>10_000_000)) {
            error.textContent = 'Revisá la cantidad y el tamaño de las fotos.';
            error.hidden = false;
            return;
          }
          b.fotos.push(...nuevas);
          estado.sucio = true;
          pintar();
        }}),
      b.fotos.map((foto,i)=>h('div',{},
        typeof foto === 'string' ? h('img',{src:'/'+foto,alt:'Foto '+(i+1),width:100}) : foto.name,
        h('button',{class:'p-enlace',type:'button',onclick:()=>{b.fotos.splice(i,1);estado.sucio=true;pintar();}},'Quitar foto')))),


    (b.type === 'academico' || b.type === 'libro') &&
      h(
        'div',
        { class: 'p-grupo' },
        h('label', { class: 'p-rotulo', for: 'f-autores' }, 'Coautores (opcional)'),
        campo('authors', { id: 'f-autores', placeholder: 'Gabriel Merino, Leandro Morgenfeld' }),
        h('p', { class: 'p-ayuda' }, 'Solo si no sos el único autor. Poné todos los nombres en orden, separados por comas (si ponés uno solo, se entiende que es tu coautor).'),
      ),

    h('div', { class: 'p-grupo' }, h('span', { class: 'p-rotulo' }, 'Temas'), temas),

    h(
      'div',
      { class: 'p-grupo' },
      h('label', { class: 'p-rotulo', for: 'f-resumen' }, 'Resumen (opcional)'),
      h('textarea', { class: 'p-campo', id: 'f-resumen', rows: 4, placeholder: 'Dos o tres líneas alcanzan.', oninput: (ev) => { b.summary = ev.target.value; } }, b.summary),
    ),

    textoCompleto,
    traducciones,
    error,
    h(
      'div',
      { class: 'p-botones' },
      botonPublicar,
      botonBorrador,
      h('button', { type: 'button', class: 'p-enlace', onclick: () => { if (estado.ocupado) return; estado.vista = 'lista'; estado.editando = null; estado.borrador = null; estado.sucio = false; pintar(); } }, 'Cancelar'),
    ),
  );
}

function validar(b) {
  if (!b.title.trim()) return 'Falta el título.';
  const a = b.anio.trim();
  if (a && !/^(19|20)\d{2}$/.test(a)) return 'El año tiene que tener cuatro cifras (por ejemplo, 2026).';
  if (b.dia.trim() && !b.mes) return 'Si ponés el día, elegí también el mes.';
  if (b.mes && !a) return 'Si ponés el mes, falta el año.';
  if (b.dia.trim()) {
    if (!/^\d{1,2}$/.test(b.dia.trim())) return 'El día tiene que ser un número (por ejemplo, 9).';
    const d = Number(b.dia.trim());
    if (!Number.isInteger(d) || d < 1 || d > new Date(Number(a), Number(b.mes), 0).getDate()) return 'Ese día no existe en ese mes.';
  }
  const esDoiPelado = b.type === 'academico' && esDoi(b.url);
  if (b.url.trim() && !esDoiPelado && !/^https?:\/\/\S+\.\S+$/.test(b.url.trim())) return 'El link tiene que empezar con https:// (copialo entero desde el navegador).';
  if (b.type === 'video' && b.url.trim() && /youtu/.test(b.url) && !idYouTube(b.url)) return 'No reconozco ese link de YouTube. Copialo desde el botón Compartir del video.';
  return '';
}

async function guardarFormulario(b, como, cfg) {
  const editando = estado.editando; // fijo desde acá: la pantalla puede cambiar mientras se sube un archivo
  const archivos = { ...b.archivos };
  if (b.archivoNuevo && cfg.archivo) archivos[cfg.archivo] = await subirArchivo(b.archivoNuevo, cfg.acepta);

  const fecha = [b.anio.trim(), b.mes, b.dia.trim() ? b.dia.trim().padStart(2, '0') : ''].filter(Boolean).join('-');
  let autores = b.authors.split(/[,;]/).map((s) => s.trim()).filter(Boolean);
  if (autores.length === 1 && sinAcentos(autores[0]).toLowerCase() !== 'gabriel merino') autores = ['Gabriel Merino', ...autores];
  const doiPelado = b.type === 'academico' && esDoi(b.url);
  const url = doiPelado ? `https://doi.org/${b.url.trim()}` : b.url.trim();
  const titulo = b.title.trim().replace(/\s+/g, ' ');

  const d = estado.pub.datos;
  if (b.type === 'nota') {
    for (const [i,foto] of b.fotos.entries()) {
      if (foto instanceof File) b.fotos[i] = await subirArchivo(foto,'.jpg,.jpeg,.png,.webp');
    }
  }
  const previo = editando ? d.items.find((it) => it.id === editando) : null;
  if (editando && !previo) throw new Error('Esta publicación fue borrada desde otro lugar mientras la editabas. Copiá el texto que necesites y cargala de nuevo.');
  // Traducciones: se parte de lo que había y se pisa solo lo que el formulario muestra.
  const i18n = JSON.parse(JSON.stringify((previo && previo.i18n) || {}));
  for (const [c, v] of Object.entries(b.i18n || {})) {
    const limpio = limpiar({ ...(i18n[c] || {}), title: c === b.lang ? '' : (v.title || '').trim(), summary: c === 'es' ? '' : (v.summary || '').trim() });
    if (Object.keys(limpio).length) i18n[c] = limpio;
    else delete i18n[c];
  }
  let id = previo ? previo.id : slug(titulo);
  if (!previo) {
    const usados = new Set(d.items.map((it) => it.id));
    const baseId = id;
    for (let n = 2; usados.has(id); n++) id = `${baseId}-${n}`;
  }
  const resto = previo ? { ...previo } : { added: new Date().toISOString().slice(0, 10) };
  for (const k of ['youtubeId', 'short', 'authors', 'i18n', 'summary', 'body', 'url', 'date', 'source', 'topics', 'kind']) delete resto[k];
  const item = limpiar({
    ...resto,
    id,
    type: b.type,
    kind: b.kind,
    title: titulo,
    lang: b.lang,
    date: fecha,
    source: b.source.trim(),
    authors: autores.length > 1 ? autores : [],
    url,
    photos: b.type === 'nota' ? b.fotos : undefined,
    pdf: archivos.pdf,
    image: archivos.image,
    audio: archivos.audio,
    ...(doiPelado ? { doi: b.url.trim() } : {}),
    youtubeId: idYouTube(url),
    short: /\/shorts\//.test(url) || !!(previo && previo.short && previo.youtubeId === idYouTube(url)),
    summary: b.summary.trim(),
    body: b.body.trim(),
    topics: TEMAS.filter((tm) => b.topics.includes(tm)),
    i18n,
    status: como,
  });
  await enviar({accion:'guardar',datos:item,nuevo:!previo});
  if (previo) d.items[d.items.findIndex(it => it.id === id)] = item;
  else d.items.unshift(item);
  if (como === 'borrador' && d.destacada === id) d.destacada = '';

}

/* ------------------------------------------------------------------ datos del sitio */

function vistaSitio() {
  const s = estado.borradorSitio || (estado.borradorSitio = JSON.parse(JSON.stringify(estado.sitio.datos)));
  s.redes = s.redes || {};
  s.bio = s.bio || {};
  let fotoNueva = null;
  const error = h('p', { class: 'p-error', role: 'alert', hidden: true });
  const texto = (obj, clave, extra) => h('input', { class: 'p-campo', value: obj[clave] || '', oninput: (ev) => { obj[clave] = ev.target.value.trim(); }, ...extra });
  const bioDe = (c) => (s.bio[c] || []).join('\n\n');
  const areaBio = (c, filas) =>
    h('textarea', { class: 'p-campo', id: `s-bio-${c}`, rows: filas, oninput: (ev) => { s.bio[c] = ev.target.value.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean); } }, bioDe(c));
  const nombreFoto = h('span', { class: 'p-archivo__nombre' }, s.foto ? `Foto cargada: ${s.foto.split('/').pop()}` : 'Tocá para elegir una foto (JPG, PNG o WebP)');
  const guardar = h('button', { type: 'submit', class: 'boton' }, 'Guardar cambios');

  return h(
    'form',
    {
      class: 'p-seccion p-form',
      novalidate: true,
      onsubmit: async (ev) => {
        ev.preventDefault();
        if (s.email && !/^\S+@\S+\.\S+$/.test(s.email)) {
          error.textContent = 'Ese email no parece válido.';
          error.hidden = false;
          return;
        }
        const malas = Object.entries(s.redes).filter(([, u]) => u && !/^https?:\/\//.test(u));
        if (malas.length) {
          error.textContent = 'Los links de redes tienen que empezar con https://';
          error.hidden = false;
          return;
        }
        error.hidden = true;
        guardar.disabled = true;
        const ok = await conGuardado(async () => {
          if (fotoNueva) s.foto = await subirArchivo(fotoNueva, '.jpg,.jpeg,.png,.webp');
          const {email,foto,redes,bio,miniaturasYouTube} = s;
          await enviar({accion:'sitio',datos:{email,foto,redes,bio,miniaturasYouTube}});
          estado.sitio.datos = s;
        }, 'Guardado.');
        guardar.disabled = false;
        if (ok) {
          estado.borradorSitio = null;
          estado.sucio = false;
          pintarConAviso();
        }
      },
      oninput: () => { estado.sucio = true; },
      onchange: () => { estado.sucio = true; },
    },
    h('h1', { class: 'titular titular--m' }, 'Datos del sitio'),

    h('div', { class: 'p-grupo' }, h('label', { class: 'p-rotulo', for: 's-email' }, 'Email de contacto'), texto(s, 'email', { id: 's-email', type: 'email', placeholder: 'nombre@ejemplo.com' }), h('p', { class: 'p-ayuda' }, 'Aparece en el pie y en la página Sobre. Si lo dejás vacío, no se muestra.')),

    h(
      'div',
      { class: 'p-grupo' },
      h('span', { class: 'p-rotulo' }, 'Foto'),
      h(
        'label',
        { class: 'p-archivo', for: 's-foto' },
        h('span', { class: 'p-archivo__icono', 'aria-hidden': 'true' }, '↑'),
        nombreFoto,
        h('input', { id: 's-foto', class: 'oculto-visual', type: 'file', accept: '.jpg,.jpeg,.png,.webp', onchange: (ev) => { fotoNueva = ev.target.files[0] || null; if (fotoNueva) nombreFoto.textContent = `Lista para subir: ${fotoNueva.name}`; } }),
      ),
      s.foto && h('button', { type: 'button', class: 'p-enlace', onclick: () => { s.foto = ''; fotoNueva = null; nombreFoto.textContent = 'Se va a quitar la foto al guardar'; } }, 'Quitar la foto'),
    ),

    h(
      'fieldset',
      { class: 'p-grupo' },
      h('legend', { class: 'p-rotulo' }, 'Redes y perfiles'),
      [['x', 'X (Twitter)'], ['youtube', 'YouTube'], ['instagram', 'Instagram'], ['linkedin', 'LinkedIn'], ['academia', 'Academia.edu']].map(([c, n]) =>
        h('div', { class: 'p-grupo' }, h('label', { class: 'p-subrotulo', for: `s-red-${c}` }, n), texto(s.redes, c, { id: `s-red-${c}`, type: 'url', placeholder: 'https://' })),
      ),
    ),

    h('div', { class: 'p-grupo' }, h('label', { class: 'p-rotulo', for: 's-bio-es' }, 'Bio (español)'), areaBio('es', 10), h('p', { class: 'p-ayuda' }, 'Dejá una línea en blanco entre párrafos.')),

    h(
      'details',
      { class: 'p-plegable' },
      h('summary', null, 'Bio en portugués, inglés y chino'),
      h('p', { class: 'p-ayuda' }, 'Si cambiás la bio en español, acordate de actualizar estas.'),
      [['pt', 'Portugués'], ['en', 'Inglés'], ['zh', 'Chino']].map(([c, n]) => h('div', { class: 'p-grupo' }, h('label', { class: 'p-rotulo', for: `s-bio-${c}` }, n), areaBio(c, 8))),
    ),

    h(
      'label',
      { class: 'p-check' },
      h('input', { type: 'checkbox', checked: !!s.miniaturasYouTube, onchange: (ev) => { s.miniaturasYouTube = ev.target.checked; } }),
      ' Mostrar las miniaturas de YouTube en los videos',
    ),
    h('p', { class: 'p-ayuda' }, 'Con las miniaturas el sitio se ve más ilustrado, pero en China continental no cargan (YouTube está bloqueado). Sin miniaturas se ve igual en todos lados.'),

    error,
    h('div', { class: 'p-botones' }, guardar),
  );
}

/* ------------------------------------------------------------------ arranque */

// Aviso del navegador si se cierra o recarga la pestaña con cambios sin guardar.
window.addEventListener('beforeunload', (ev) => {
  if (!estado.sucio) return;
  ev.preventDefault();
  ev.returnValue = '';
});

(async function iniciar() {
  const token = new URL(location.href).searchParams.get('token');
  if (token) {
    history.replaceState(null,'',location.pathname);
    return pintarIngreso('','nueva',token);
  }
  try { await cargar(); }
  catch (e) { pintarIngreso(e.estado === 401 ? '' : mensajeError(e)); }
})();

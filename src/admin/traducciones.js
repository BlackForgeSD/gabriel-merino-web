import { h } from './dom.js';
import { editorTexto } from './editor.js';

const idiomas = [['pt', 'Portugués de Brasil'], ['en', 'Inglés'], ['zh', 'Chino simplificado']];

export function traducciones(b, estado) {
  const controles = {};
  const aviso = h('p', { role: 'status', class: 'p-ayuda' });
  const opciones = idiomas.map(([codigo, nombre]) =>
    h('label', { class: 'p-check' }, h('input', { type: 'checkbox', value: codigo, checked: true }), nombre));
  const reemplazar = h('input', { type: 'checkbox' });
  const boton = h('button', { class: 'p-boton p-boton--activo', type: 'button', onclick: generar }, 'Generar traducciones');

  function campos([codigo, nombre]) {
    const titulo = codigo !== b.lang;
    const resumen = codigo !== 'es';
    if (!titulo && !resumen) return null;
    const datos = b.i18n[codigo] ??= {};
    const title = h('input', { class: 'p-campo', id: 'f-tr-t-' + codigo, value: datos.title || '',
      oninput: (e) => { datos.title = e.target.value; } });
    const summary = h('textarea', { class: 'p-campo', id: 'f-tr-r-' + codigo, rows: 3,
      oninput: (e) => { datos.summary = e.target.value; } }, datos.summary || '');
    const cuerpo = titulo && editorTexto('f-tr-c-' + codigo, 'Texto completo en ' + nombre, codigo,
      datos.bodyHtml, (html) => { datos.bodyHtml = html; estado.sucio = true; });
    const detalle = titulo && h('details', { class: 'p-plegable', open: !!datos.bodyHtml },
      h('summary', {}, 'Texto completo en ' + nombre), cuerpo.elemento);
    controles[codigo] = { title, summary, cuerpo, detalle };
    return h('div', { class: 'p-grupo p-idioma' },
      h('h3', {}, nombre),
      titulo && h('label', { class: 'p-rotulo', for: title.id }, 'Título'), titulo && title,
      resumen && h('label', { class: 'p-rotulo', for: summary.id }, 'Resumen'), resumen && summary,
      detalle);
  }

  async function generar() {
    if (estado.ocupado) return;
    aviso.className = 'p-ayuda';
    const elegidos = opciones.map((o) => o.querySelector('input')).filter((i) => i.checked).map((i) => i.value);
    if (!elegidos.length) { aviso.textContent = 'Elegí al menos un idioma.'; return; }
    const pedido = { origen: b.lang };
    for (const campo of ['title', 'summary', 'bodyHtml']) {
      const texto = b[campo].trim();
      const destinos = elegidos.filter((c) => reemplazar.checked || !b.i18n[c][campo]?.trim());
      if (texto && destinos.length) pedido[campo] = { texto, destinos };
    }
    if (!pedido.title && !pedido.summary && !pedido.bodyHtml) {
      aviso.textContent = 'No hay campos pendientes. Revisá el original y los idiomas elegidos.';
      return;
    }
    if (reemplazar.checked && !confirm('¿Reemplazar las traducciones de los idiomas elegidos? Se perderán las correcciones de esos campos.')) return;

    const form = boton.form;
    estado.ocupado = true;
    form.inert = true;
    aviso.textContent = 'Traduciendo…';
    try {
      const resp = await fetch('/api/traducir', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pedido),
        signal: AbortSignal.timeout(45_000),
      });
      const resultado = await resp.json();
      if (!resp.ok) {
        const mensajes = {
          400: 'Revisá el largo del texto. El traductor admite hasta 100.000 caracteres con formato y 12.000 de resumen.',
          401: 'La sesión venció. Copiá tus cambios antes de volver a entrar.',
          413: 'Hay un bloque demasiado largo. Dividilo en párrafos más cortos.',
          429: resultado.error === 'cupo' ? 'Se agotó el cupo gratuito de este mes.' : 'Esperá unos minutos para volver a traducir.',
          503: 'La traducción automática está desactivada.',
        };
        aviso.className = 'p-error';
        aviso.textContent = (mensajes[resp.status] || 'No se pudo traducir.') + ' Tus textos siguen en el formulario.';
        return;
      }
      for (const [codigo, valores] of Object.entries(resultado)) {
        const campos = controles[codigo];
        for (const campo of ['title', 'summary']) {
          if (valores[campo]) b.i18n[codigo][campo] = campos[campo].value = valores[campo];
        }
        if (valores.bodyHtml) {
          campos.cuerpo.reemplazar(valores.bodyHtml);
          campos.detalle.open = true;
        }
      }
      estado.sucio = true;
      reemplazar.checked = false;
      aviso.textContent = 'Traducciones listas. Revisalas antes de guardar o publicar.';
    } catch {
      aviso.className = 'p-error';
      aviso.textContent = 'No se pudo completar la traducción. Podés seguir editando y guardar el borrador.';
    } finally {
      form.inert = false;
      estado.ocupado = false;
      boton.focus({ preventScroll: true });
    }
  }

  return h('details', { class: 'p-plegable' },
    h('summary', {}, 'Traducciones (opcional)'),
    h('p', { class: 'p-ayuda' }, 'Podés editar cada versión. Si dejás un campo vacío, se muestra el original.'),
    estado.traductor && b.lang === 'es'
      ? h('div', { class: 'p-generador' },
        h('p', { class: 'p-ayuda' }, 'Microsoft Translator recibe los textos que elijas traducir. Por defecto, se completan solo los campos vacíos. Los archivos quedan en el sitio.'),
        h('div', { class: 'p-opciones' }, opciones),
        h('label', { class: 'p-check' }, reemplazar, 'Reemplazar también las traducciones existentes'),
        boton, aviso)
      : h('p', { class: 'p-ayuda' }, b.lang === 'es'
        ? 'La traducción automática está desactivada. Podés cargar tus versiones a mano.'
        : 'La generación automática está disponible para originales en español.'),
    [['es', 'Español'], ...idiomas].map(campos));
}

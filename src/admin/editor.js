import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { h } from './dom.js';

const editores = new Set();
export function cerrarEditores() {
  for (const editor of editores) editor.destroy();
  editores.clear();
}

// Los textos guardados antes del editor son literales, incluso si contienen etiquetas.
export function desdeTextoPlano(texto = '') {
  return texto.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => h('p', {}, p).outerHTML).join('');
}

const enlaceValido = (url) => /^https?:\/\//i.test(url) && URL.canParse(url);

export function editorTexto(id, nombre, lang, contenido, cambiar) {
  const zona = h('div');
  const editor = new Editor({
    element: zona,
    extensions: [StarterKit.configure({
      code: false, codeBlock: false, horizontalRule: false, trailingNode: false,
      heading: { levels: [2, 3] },
      link: {
        openOnClick: false, defaultProtocol: 'https', isAllowedUri: enlaceValido,
        HTMLAttributes: { target: null, rel: null },
      },
    })],
    editorProps: { attributes: {
      id, lang, role: 'textbox', 'aria-multiline': 'true', 'aria-label': nombre, class: 'texto-nota',
    } },
    content: contenido || '',
    onUpdate: ({ editor }) => cambiar(editor.getText().trim() ? editor.getHTML() : ''),
  });
  editores.add(editor);
  const estados = [];
  function boton(nombre, texto, ejecutar, activo) {
    const b = h('button', {
      type: 'button', 'aria-label': nombre, title: nombre,
      onmousedown: (e) => e.preventDefault(),
      onclick: ejecutar,
    }, texto);
    if (activo) estados.push(() => b.setAttribute('aria-pressed', String(activo())));
    return b;
  }
  const formato = h('select', {
    'aria-label': 'Estilo de párrafo',
    onchange: () => {
      const cadena = editor.chain().focus();
      if (formato.value) cadena.setHeading({ level: Number(formato.value) }).run();
      else cadena.setParagraph().run();
    },
  }, h('option', { value: '' }, 'Párrafo'), h('option', { value: '2' }, 'Subtítulo'), h('option', { value: '3' }, 'Apartado'));

  const url = h('input', {
    type: 'url', class: 'p-campo', placeholder: 'https://', 'aria-label': 'Dirección del enlace',
    onkeydown: (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); aplicar(); }
      if (ev.key === 'Escape') cerrar();
    },
  });
  const error = h('span', { role: 'alert' });
  const quitar = boton('Quitar enlace', 'Quitar', () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    cerrar();
  });
  const barraEnlace = h('div', { class: 'p-url', hidden: true }, url,
    boton('Aplicar enlace', 'Aplicar', aplicar), quitar, boton('Cancelar enlace', 'Cancelar', cerrar), error);
  function cerrar() {
    barraEnlace.hidden = true;
    error.textContent = '';
    editor.commands.focus();
  }
  function aplicar() {
    const href = url.value.trim();
    if (!enlaceValido(href)) {
      error.textContent = 'Ingresá la dirección completa con https:// o http://';
      url.focus();
      return;
    }
    const cadena = editor.chain().focus();
    if (editor.state.selection.empty && !editor.isActive('link')) {
      cadena.insertContent({ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }).run();
    } else {
      cadena.extendMarkRange('link').setLink({ href }).run();
    }
    cerrar();
  }
  function abrirEnlace() {
    url.value = editor.getAttributes('link').href || '';
    quitar.hidden = !url.value;
    barraEnlace.hidden = false;
    url.focus();
    url.select();
  }
  const barra = h('div', { class: 'p-formato', role: 'group', 'aria-label': 'Formato de ' + nombre },
    formato,
    boton('Negrita', h('strong', {}, 'N'), () => editor.chain().focus().toggleBold().run(), () => editor.isActive('bold')),
    boton('Cursiva', h('em', {}, 'C'), () => editor.chain().focus().toggleItalic().run(), () => editor.isActive('italic')),
    boton('Subrayado', h('u', {}, 'S'), () => editor.chain().focus().toggleUnderline().run(), () => editor.isActive('underline')),
    boton('Lista con viñetas', '• Lista', () => editor.chain().focus().toggleBulletList().run(), () => editor.isActive('bulletList')),
    boton('Lista numerada', '1. Lista', () => editor.chain().focus().toggleOrderedList().run(), () => editor.isActive('orderedList')),
    boton('Cita', '« Cita »', () => editor.chain().focus().toggleBlockquote().run(), () => editor.isActive('blockquote')),
    boton('Enlace', '↗ Enlace', abrirEnlace, () => editor.isActive('link')),
    boton('Deshacer', '↶', () => editor.commands.undo()),
    boton('Rehacer', '↷', () => editor.commands.redo()),
  );
  function actualizar() {
    formato.value = editor.getAttributes('heading').level || '';
    for (const revisar of estados) revisar();
  }
  actualizar();
  editor.on('transaction', actualizar);
  return {
    elemento: h('div', { class: 'p-editor' }, barra, barraEnlace, zona),
    reemplazar: (html) => editor.commands.setContent(html),
  };
}

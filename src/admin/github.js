// Cliente mínimo de la API de GitHub para el panel.
// El panel no tiene servidor propio: lee y guarda el contenido del sitio
// directamente en el repositorio, con la clave de acceso de Gabriel.

const API = 'https://api.github.com';

export class ErrorApi extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

function aBase64(bytes) {
  let bin = '';
  const paso = 0x8000;
  for (let i = 0; i < bytes.length; i += paso) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + paso));
  return btoa(bin);
}

function deBase64(b64) {
  const bin = atob(String(b64).replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export const textoABase64 = (texto) => aBase64(new TextEncoder().encode(texto));
export const base64ATexto = (b64) => new TextDecoder().decode(deBase64(b64));

export function archivoABase64(archivo) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result).split(',')[1] || '');
    lector.onerror = () => rechazar(new Error('No se pudo leer el archivo.'));
    lector.readAsDataURL(archivo);
  });
}

export function crearCliente({ repo, rama, clave }) {
  async function pedir(camino, opciones = {}) {
    let resp;
    try {
      resp = await fetch(`${API}/repos/${repo}${camino}`, {
        ...opciones,
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${clave}`,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
          ...(opciones.headers || {}),
        },
      });
    } catch (e) {
      throw new ErrorApi(0, 'No hay conexión. Revisá internet y probá de nuevo.');
    }
    if (resp.status === 204) return null;
    let datos = null;
    try {
      datos = await resp.json();
    } catch (e) {
      /* respuesta sin cuerpo */
    }
    if (!resp.ok) {
      const detalle = (datos && datos.message) || '';
      const mensajes = {
        401: 'La clave no es válida o venció. Pedile una nueva a BlackForge.',
        403: /rate limit/i.test(detalle)
          ? 'Demasiados pedidos seguidos. Esperá unos minutos y probá de nuevo.'
          : 'La clave no tiene permiso para esto. Avisale a BlackForge.',
        404: 'No se encontró el sitio con esta clave. Avisale a BlackForge.',
        409: 'El contenido cambió mientras editabas.',
        422: 'GitHub rechazó el cambio.',
      };
      throw new ErrorApi(resp.status, mensajes[resp.status] || `Error ${resp.status}. ${detalle}`);
    }
    return datos;
  }

  return {
    /** Comprueba que la clave sirve y puede escribir. */
    async verificar() {
      const r = await pedir('');
      if (r && r.permissions && r.permissions.push === false) {
        throw new ErrorApi(403, 'La clave puede leer pero no guardar. Avisale a BlackForge.');
      }
      return r;
    },

    /** Lee un archivo de texto. Devuelve { texto, sha }. */
    async leer(camino) {
      const meta = await pedir(`/contents/${camino}?ref=${encodeURIComponent(rama)}&t=${Date.now()}`);
      let b64 = meta.content;
      if (!b64) {
        // Archivos de más de 1 MB llegan sin contenido: se piden como blob.
        const blob = await pedir(`/git/blobs/${meta.sha}`);
        b64 = blob.content;
      }
      return { texto: base64ATexto(b64), sha: meta.sha };
    },

    /** Crea o reemplaza un archivo. `sha` es obligatorio si el archivo ya existe. */
    async guardar(camino, base64, mensaje, sha) {
      const r = await pedir(`/contents/${camino}`, {
        method: 'PUT',
        body: JSON.stringify({ message: mensaje, content: base64, branch: rama, ...(sha ? { sha } : {}) }),
      });
      return r.content.sha;
    },

    /** Estado de la última publicación automática del sitio (GitHub Actions). */
    async ultimaPublicacion() {
      // Solo las corridas de «Publicar sitio» (no la tarea diaria de YouTube ni otros workflows).
      const r = await pedir(`/actions/workflows/publicar.yml/runs?branch=${encodeURIComponent(rama)}&per_page=1&t=${Date.now()}`);
      const corrida = r && r.workflow_runs && r.workflow_runs[0];
      // Sin corridas: el sitio se publica por otra vía (p. ej. Cloudflare), no hay nada que seguir.
      if (!corrida) throw new ErrorApi(404, 'Sin publicaciones automáticas en GitHub.');
      return { id: corrida.id, estado: corrida.status, resultado: corrida.conclusion, creada: corrida.created_at, sha: corrida.head_sha };
    },
  };
}

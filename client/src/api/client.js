import { leer } from '../lib/sesion.js';

const BASE = '/api';

function getToken() {
  return leer('piar_token');
}

async function request(path, { method = 'GET', body, blob = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (blob) {
    if (!res.ok) throw new Error('No se pudo generar el documento.');
    return res.blob();
  }

  const data = res.status === 204 ? null : await res.json();
  if (!res.ok) {
    throw new Error((data && data.error) || 'Error en la solicitud.');
  }
  return data;
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  del: (p) => request(p, { method: 'DELETE' }),
  // Abre un PDF del backend en una pestaña nueva (para imprimir)
  async abrirPdf(path) {
    const b = await request(path, { blob: true });
    const url = URL.createObjectURL(b);
    window.open(url, '_blank');
  },
  // Descarga un PDF del backend (botón de flecha hacia abajo)
  async descargarPdf(path, filename) {
    const sep = path.includes('?') ? '&' : '?';
    const b = await request(`${path}${sep}descargar=1`, { blob: true });
    const url = URL.createObjectURL(b);
    const a = document.createElement('a');
    a.href = url; a.download = filename || 'reporte.pdf';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  },
  // Descarga cualquier archivo del backend (JSON de respaldo, etc.)
  async descargarArchivo(path, filename) {
    const b = await request(path, { blob: true });
    const url = URL.createObjectURL(b);
    const a = document.createElement('a');
    a.href = url; a.download = filename || 'archivo';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  },
};

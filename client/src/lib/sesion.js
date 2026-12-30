// Sesión guardada en el navegador. Con «Recordarme» queda en el equipo; sin marcarlo,
// se borra al cerrar la pestaña (importante en computadores compartidos del colegio).
const CLAVES = ['piar_token', 'piar_usuario'];

export const leer = (clave) => sessionStorage.getItem(clave) || localStorage.getItem(clave);

export function borrarSesion() {
  for (const c of CLAVES) { sessionStorage.removeItem(c); localStorage.removeItem(c); }
}

export function guardarSesion(token, usuario, recordar) {
  borrarSesion();
  const donde = recordar ? localStorage : sessionStorage;
  donde.setItem('piar_token', token);
  donde.setItem('piar_usuario', JSON.stringify(usuario));
}

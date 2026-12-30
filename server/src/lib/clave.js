// Política de contraseñas: mínimo 8 caracteres, con letras y números.
export function claveDebil(clave) {
  if (typeof clave !== 'string' || clave.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
  if (!/[a-zA-Z]/.test(clave) || !/[0-9]/.test(clave)) return 'La contraseña debe incluir letras y números.';
  return null;
}

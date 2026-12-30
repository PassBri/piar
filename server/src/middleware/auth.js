import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db.js';

/**
 * Verifica el token JWT y adjunta el usuario a la petición. El rol, el colegio y si está
 * activo se leen de la base: apagar una cuenta la saca de inmediato, no cuando venza el token.
 */
export async function autenticar(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: 'Falta el token de autenticación.' });
  }
  let datos;
  try {
    datos = jwt.verify(token, config.jwtSecret);
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado.' });
  }
  try {
    const { rows } = await query('SELECT id, nombres, rol, institucion_id, activo FROM usuario WHERE id=$1', [datos.id]);
    if (!rows[0]?.activo) return res.status(401).json({ error: 'Esta cuenta ya no está activa.' });
    const { activo, ...usuario } = rows[0];
    req.usuario = usuario;
  } catch (err) { return next(err); }
  next();
}

/** Restringe el acceso a los roles indicados. */
export function autorizar(...roles) {
  return (req, res, next) => {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      return res.status(403).json({ error: 'No tienes permiso para esta acción.' });
    }
    next();
  };
}

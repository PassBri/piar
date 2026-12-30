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
    const { rows } = await query(
      `SELECT u.id, u.nombres, u.rol, u.institucion_id, u.activo, (i.licencia_hasta < CURRENT_DATE) AS vencida
         FROM usuario u LEFT JOIN institucion i ON i.id = u.institucion_id WHERE u.id=$1`, [datos.id]);
    if (!rows[0]?.activo) return res.status(401).json({ error: 'Esta cuenta ya no está activa.' });
    const { activo, vencida, ...usuario } = rows[0];
    req.usuario = usuario;
    // Suscripción vencida: el colegio conserva y consulta su información, pero no la cambia hasta renovar.
    if (vencida && usuario.rol !== 'superadmin' && !['GET', 'HEAD'].includes(req.method) && !/^\/api\/(auth|compras)(\/|$)/.test(req.originalUrl)) {
      return res.status(402).json({ error: 'La suscripción de tu colegio venció. Puedes consultar e imprimir todo; para hacer cambios, el rector debe renovarla en «Mi colegio».' });
    }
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

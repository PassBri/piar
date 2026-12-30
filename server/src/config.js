import dotenv from 'dotenv';
dotenv.config();

const produccion = process.env.NODE_ENV === 'production';

/** Datos de la base de Hostinger, o null si la base es PostgreSQL. */
function datosMariadb(e) {
  // Hostinger escribe «localhost», pero Node lo resuelve a ::1 y la base lo rechaza.
  const equipo = (h) => (!h || h === 'localhost' ? '127.0.0.1' : h);
  if (e.DB_NAME) {
    return { host: equipo(e.DB_HOST), port: Number(e.DB_PORT) || 3306, database: e.DB_NAME, user: e.DB_USER || '', password: e.DB_PASSWORD || '' };
  }
  if (!/^(mysql|mariadb):/.test(e.DATABASE_URL || '')) return null;
  const u = new URL(e.DATABASE_URL);
  return { host: equipo(u.hostname), port: Number(u.port) || 3306, database: decodeURIComponent(u.pathname.slice(1)), user: decodeURIComponent(u.username), password: decodeURIComponent(u.password) };
}

export const config = {
  produccion,
  // Cuenta del administrador general: se crea al arrancar si no existe.
  adminCorreo: (process.env.ADMIN_CORREO || '').toLowerCase().trim(),
  adminClave: process.env.ADMIN_CLAVE || '',
  // Colegio y estudiantes ficticios. Siempre en desarrollo; en producción, solo con PIAR_EJEMPLOS=si.
  ejemplos: !produccion || process.env.PIAR_EJEMPLOS === 'si',
  // Contraseña de las cuentas de ejemplo en producción. Sin ella quedan apagadas.
  claveEjemplos: process.env.CLAVE_EJEMPLOS || '',
  port: process.env.PORT || 4000,
  // Hostinger: base MariaDB (DB_NAME… o DATABASE_URL=mysql://…).
  mariadb: datosMariadb(process.env),
  // Si no, PostgreSQL (desarrollo, Render…).
  databaseUrl: process.env.DATABASE_URL || 'postgresql://piar:piar@localhost:5432/piar',
  jwtSecret: process.env.JWT_SECRET || 'clave-desarrollo-no-usar-en-produccion',
  jwtExpires: process.env.JWT_EXPIRES || '8h',
  // Laureado cobra con su cuenta de Wompi y PIAR le pregunta si el pago quedó aprobado.
  laureado: process.env.LAUREADO_URL || 'https://laureado.co',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};

/** En producción no se arranca con una clave de sesiones corta o de muestra. Si falta, la crea asegurar(). */
export function revisarConfig() {
  if (config.produccion && !process.env.JWT_SECRET) return;
  const c = config.jwtSecret;
  if (config.produccion && (c.length < 32 || c.startsWith('clave-desarrollo') || c.startsWith('cambia-esta'))) {
    throw new Error('JWT_SECRET debe ser una clave propia de 32 caracteres o más, o quitarse para que PIAR cree la suya.');
  }
}

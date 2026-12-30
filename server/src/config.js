import dotenv from 'dotenv';
dotenv.config();

const produccion = process.env.NODE_ENV === 'production';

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
  databaseUrl: process.env.DATABASE_URL || 'postgresql://piar:piar@localhost:5432/piar',
  jwtSecret: process.env.JWT_SECRET || 'clave-desarrollo-no-usar-en-produccion',
  jwtExpires: process.env.JWT_EXPIRES || '8h',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
};

/** En producción no se arranca con una clave de sesiones ausente, corta o de muestra. */
export function revisarConfig() {
  const c = config.jwtSecret;
  if (config.produccion && (c.length < 32 || c.startsWith('clave-desarrollo') || c.startsWith('cambia-esta'))) {
    throw new Error('Falta JWT_SECRET: una clave propia de 32 caracteres o más.');
  }
}

import pg from 'pg';
import { config } from './config.js';
import { crearPoolMariadb } from './db/mariadb.js';

function crearPoolPostgres() {
  // En producción con base remota (Render, Neon, Supabase…) la conexión va por SSL.
  const enProduccion = process.env.NODE_ENV === 'production';
  const esLocal = /localhost|127\.0\.0\.1/.test(config.databaseUrl);
  return new pg.Pool({
    connectionString: config.databaseUrl,
    ssl: enProduccion && !esLocal ? { rejectUnauthorized: false } : false,
  });
}

export const pool = config.mariadb ? crearPoolMariadb(config.mariadb) : crearPoolPostgres();

pool.on('error', (err) => {
  console.error('Error inesperado en el pool de la base de datos:', err.message);
});

/** Ejecuta una consulta parametrizada y devuelve las filas. */
export async function query(text, params) {
  const res = await pool.query(text, params);
  return res;
}

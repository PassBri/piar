// Inicialización automática de la base de datos.
// En el primer arranque (base vacía) crea el esquema y carga los datos base.
// Si la base ya tiene tablas, no hace nada (no borra información existente).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { config } from '../config.js';
import { prepararMariadb, seccionesMariadb } from './initMariadb.js';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const DIR_SQL = path.resolve(aqui, '../../db'); // server/db

function leerSql(nombre) {
  return fs.readFileSync(path.join(DIR_SQL, nombre), 'utf8');
}

/** Crea el esquema y los datos base solo si la base está vacía. */
export async function ensureSchema() {
  if (pool.mariadb) return prepararMariadb(pool, leerSql, config.ejemplos);
  const r = await pool.query("SELECT to_regclass('public.usuario') AS t");
  if (r.rows[0].t) {
    console.log('Base de datos ya inicializada.');
    return false;
  }
  console.log('Inicializando la base de datos por primera vez…');
  // Todo o nada: si algo falla a mitad de camino, la base queda vacía y se puede reintentar.
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    for (const archivo of ['schema.sql', 'seed.sql', ...(config.ejemplos ? ['simulacion.sql'] : [])]) {
      await c.query(leerSql(archivo));
      console.log(`  aplicado: ${archivo}`);
    }
    // Sin ejemplos quedan solo departamentos, municipios y el catálogo de ajustes.
    if (!config.ejemplos) await c.query('TRUNCATE institucion, usuario RESTART IDENTITY CASCADE');
    await c.query('COMMIT');
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { c.release(); }
  console.log('Base de datos lista.');
  return true;
}

/** Aplica migraciones idempotentes en cada arranque (no borra datos). */
export async function migrar() {
  try {
    if (pool.mariadb) return await seccionesMariadb(pool);
    await pool.query(leerSql('migrations.sql'));
    console.log('Migraciones aplicadas.');
  } catch (e) {
    console.error('No se pudieron aplicar las migraciones:', e.message);
  }
}

// Contraseña «piar123» de seed.sql. Está publicada en el repositorio: en producción no abre ninguna cuenta.
const HASH_PUBLICO = '$2b$10$Dq4nCd90yN.vA2pUWEExt.RqvzXiW9zut1gXcZxpgKFHuW4AoWkB2';

/** Sin JWT_SECRET, PIAR crea una clave de sesiones al azar y la conserva en su propia base. */
async function claveDeSesiones() {
  if (process.env.JWT_SECRET) return;
  await pool.query('CREATE TABLE IF NOT EXISTS _clave_interna (nombre VARCHAR(40) PRIMARY KEY, valor VARCHAR(200) NOT NULL)');
  await pool.query("INSERT INTO _clave_interna (nombre, valor) VALUES ('sesiones', $1) ON CONFLICT DO NOTHING", [crypto.randomBytes(48).toString('hex')]);
  config.jwtSecret = (await pool.query("SELECT valor FROM _clave_interna WHERE nombre='sesiones'")).rows[0].valor;
}

/** Cierra las cuentas de clave pública, crea el administrador y cierra el acceso directo a las tablas. */
export async function asegurar() {
  if (!config.produccion) return;
  await claveDeSesiones();
  if (config.claveEjemplos.length >= 8 && config.ejemplos) {
    // Vuelve a encenderlas: un arranque anterior, sin esta contraseña, las apagó.
    await pool.query("UPDATE usuario SET clave_hash=$1, activo=TRUE WHERE clave_hash=$2 AND rol <> 'superadmin'",
      [await bcrypt.hash(config.claveEjemplos, 10), HASH_PUBLICO]);
  }
  const { rowCount } = await pool.query('UPDATE usuario SET activo=FALSE WHERE clave_hash=$1 AND activo', [HASH_PUBLICO]);
  if (rowCount) console.log(`Cuentas con la contraseña pública apagadas: ${rowCount}.`);
  if (config.adminCorreo && config.adminClave) {
    if (config.adminClave.length < 12) throw new Error('ADMIN_CLAVE debe tener 12 caracteres o más.');
    const r = await pool.query(
      `INSERT INTO usuario (institucion_id, nombres, correo, clave_hash, rol)
       VALUES (NULL,'Administrador General',$1,$2,'superadmin') ON CONFLICT (correo) DO NOTHING`,
      [config.adminCorreo, await bcrypt.hash(config.adminClave, 10)]);
    if (r.rowCount) console.log('Administrador general creado.');
  }
  if (pool.mariadb) return;
  // Supabase publica las tablas por su propia API. Con RLS y sin políticas, solo entra este servidor.
  await pool.query(`DO $$ DECLARE t RECORD; BEGIN
    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tableowner=current_user AND NOT rowsecurity LOOP
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
    END LOOP; END $$`);
}

// Permite ejecutarlo a mano con: npm run db:init
if (import.meta.url === `file://${process.argv[1]}`) {
  ensureSchema()
    .then(() => pool.end())
    .catch((e) => { console.error('Error al inicializar la base:', e.message); process.exit(1); });
}

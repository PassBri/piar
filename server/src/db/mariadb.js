// PIAR sobre MariaDB (Hostinger). Las consultas de la aplicación están escritas para
// PostgreSQL; aquí se traducen las pocas formas que MariaDB escribe distinto, de modo
// que el resto del código es el mismo con cualquiera de las dos bases.
import mysql from 'mysql2/promise';

// Columnas JSON: MariaDB las guarda como texto y hay que abrirlas al leer.
const COLUMNAS_JSON = new Set(['identificacion', 'entorno_personal', 'entorno_salud', 'entorno_hogar', 'entorno_educativo',
  'recomendaciones_pmi', 'caracteristicas', 'familia', 'actividades', 'respuestas', 'dominios_alerta', 'apoyos', 'secciones']);

/** Posición del paréntesis que cierra el abierto en `i`, saltando los textos entre comillas. */
function cierre(sql, i) {
  let nivel = 0;
  for (let j = i; j < sql.length; j++) {
    if (sql[j] === "'") { j = sql.indexOf("'", j + 1); if (j < 0) break; }
    else if (sql[j] === '(') nivel++;
    else if (sql[j] === ')' && --nivel === 0) return j;
  }
  throw new Error('Paréntesis sin cerrar en la consulta.');
}

// COUNT(x) FILTER (WHERE cond)  ->  COUNT(CASE WHEN cond THEN x END)
function sinFilter(sql) {
  for (;;) {
    const m = /\)\s*FILTER\s*\(\s*WHERE\s/i.exec(sql);
    if (!m) return sql;
    let ini = -1;
    for (const c of sql.slice(0, m.index).matchAll(/COUNT\s*\(/gi)) {
      const abre = c.index + c[0].length - 1;
      if (cierre(sql, abre) === m.index) ini = abre;
    }
    if (ini < 0) throw new Error('FILTER solo se admite con COUNT.');
    const abreF = sql.indexOf('(', m.index + 1);
    const finF = cierre(sql, abreF);
    const cond = sql.slice(m.index + m[0].length, finF);
    let dentro = sql.slice(ini + 1, m.index).trim();
    const distinto = /^DISTINCT\s/i.test(dentro) ? 'DISTINCT ' : '';
    dentro = dentro.replace(/^DISTINCT\s+/i, '');
    sql = `${sql.slice(0, ini + 1)}${distinto}CASE WHEN ${cond} THEN ${dentro === '*' ? 1 : dentro} END)${sql.slice(finF + 1)}`;
  }
}

function sinConflict(sql) {
  const m = /\sON CONFLICT\s*(\([^)]*\))?\s*DO\s+(NOTHING|UPDATE\s+SET)/i.exec(sql);
  if (!m) return sql;
  if (/NOTHING/i.test(m[2])) return sql.replace(m[0], ' ').replace(/INSERT\s+INTO/i, 'INSERT IGNORE INTO');
  const resto = sql.slice(m.index + m[0].length).replace(/EXCLUDED\.(\w+)/gi, 'VALUES($1)');
  return `${sql.slice(0, m.index)} ON DUPLICATE KEY UPDATE${resto}`;
}

const cache = new Map();
/** Traduce una consulta de PostgreSQL. Devuelve { sql, orden }: `orden` es el parámetro que va en cada «?». */
export function traducir(texto) {
  let r = cache.get(texto);
  if (r) return r;
  let sql = texto
    .replace(/::(int|text|boolean|jsonb|tipo_ajuste)\b/g, '')
    .replace(/((?:\w+\.)?\w+)\s*->>\s*'(\w+)'/g, "JSON_VALUE($1, '$.$2')")
    .replace(/\bILIKE\b/gi, 'LIKE')
    .replace(/\bbtrim\(/gi, 'TRIM(')
    .replace(/date_part\('year',\s*age\(([\w.]+)\)\)/gi, 'TIMESTAMPDIFF(YEAR, $1, CURRENT_DATE)')
    .replace(/\sNULLS FIRST\b/gi, '');
  sql = sinConflict(sinFilter(sql));
  const orden = [];
  sql = sql.replace(/'[^']*'|\$(\d+)\b/g, (t, n) => { if (!n) return t; orden.push(Number(n) - 1); return '?'; });
  r = { sql, orden };
  if (cache.size < 1000) cache.set(texto, r); // los filtros arman textos distintos
  return r;
}

const FECHA_ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?Z$/;
function valor(v) {
  if (v === undefined || v === null) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v;
  if (v instanceof Date) return v.toISOString().slice(0, 23).replace('T', ' ');
  if (typeof v === 'object') return JSON.stringify(v);
  if (typeof v === 'string' && FECHA_ISO.test(v)) return v.slice(0, -1).replace('T', ' ');
  return v;
}

function leerCampo(campo, siguiente) {
  // COALESCE(usa_promocion, …) llega como número, no como TINYINT(1).
  if ((campo.type === 'TINY' && campo.length === 1) || campo.name === 'usa_promocion') {
    const v = siguiente();
    return v === null ? null : Number(v) === 1;
  }
  if (campo.type === 'BLOB' && COLUMNAS_JSON.has(campo.name)) {
    const v = campo.string('utf8');
    if (v === null) return null;
    try { return JSON.parse(v); } catch { return v; }
  }
  return siguiente();
}

// Mismos códigos que ya revisan las rutas.
const CODIGOS = { ER_DUP_ENTRY: '23505', ER_NO_REFERENCED_ROW_2: '23503', ER_ROW_IS_REFERENCED_2: '23503' };

async function ejecutar(con, texto, params = []) {
  const correr = async (t) => {
    const { sql, orden } = traducir(t);
    const [r] = await con.execute({ sql, values: orden.map((i) => valor(params[i])), typeCast: leerCampo });
    return Array.isArray(r) ? { rows: r, rowCount: r.length } : { rows: [], rowCount: r.affectedRows };
  };
  try {
    // MariaDB no tiene UPDATE … RETURNING: se actualiza y se lee la misma
    // fila. El WHERE no puede usar una columna que la consulta esté cambiando.
    const m = /^\s*UPDATE\s+(\w+)\s[\s\S]*?\sWHERE\s+([\s\S]+?)\s+RETURNING\s+([\s\S]+)$/i.exec(texto);
    if (m) {
      await correr(texto.replace(/\sRETURNING\s[\s\S]+$/i, ''));
      return await correr(`SELECT ${m[3]} FROM ${m[1]} WHERE ${m[2]}`);
    }
    return await correr(texto);
  } catch (e) {
    e.code = CODIGOS[e.code] || e.code;
    throw e;
  }
}

/** Pool con la misma forma que usa el resto de la aplicación (query, connect, end). */
export function crearPoolMariadb(datos) {
  // Fechas y horas en UTC de punta a punta, como en el servidor.
  process.env.TZ = 'UTC';
  const pool = mysql.createPool({
    ...datos, charset: 'utf8mb4_unicode_ci', timezone: 'Z', connectionLimit: 8, maxPreparedStatements: 300,
    waitForConnections: true, enableKeepAlive: true, multipleStatements: false,
  });
  // mysql2 encola esto antes de la primera consulta de cada conexión.
  pool.pool.on('connection', (c) => {
    c.query("SET time_zone='+00:00', sql_mode='STRICT_TRANS_TABLES,NO_ENGINE_SUBSTITUTION,PIPES_AS_CONCAT', collation_connection='utf8mb4_unicode_ci'");
  });
  return {
    mariadb: true,
    query: (texto, params) => ejecutar(pool, texto, params),
    async connect() {
      const c = await pool.getConnection();
      return { query: (t, p) => ejecutar(c, t, p), directo: (t) => c.query(t), release: () => c.release() };
    },
    on() {},
    end: () => pool.end(),
  };
}

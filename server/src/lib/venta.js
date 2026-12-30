// Suscripción anual de los colegios: planes, precios, activación y vigencia.
import { query, pool } from '../db.js';

export const MESES = 12;
// Precios aprobados por Brian (2026-12-29). El administrador general puede cambiarlos y abre la venta en Administración.
export const PLANES = [
  { id: 'inicial', nombre: 'Inicial', estudiantes: 30, precio: 590000 },
  { id: 'intermedio', nombre: 'Intermedio', estudiantes: 80, precio: 890000 },
  { id: 'completo', nombre: 'Completo', estudiantes: 200, precio: 1290000 },
];

/** { abierta, planes } con los precios vigentes. */
export async function venta() {
  const { rows } = await query('SELECT clave, valor FROM ajuste_venta');
  const v = Object.fromEntries(rows.map((r) => [r.clave, r.valor]));
  return { abierta: v.abierta === 'si', planes: PLANES.map((p) => ({ ...p, precio: Number(v[`precio_${p.id}`]) || p.precio })) };
}

export async function guardarVenta({ abierta, precios }) {
  const pares = [['abierta', abierta ? 'si' : 'no'], ...PLANES.map((p) => [`precio_${p.id}`, String(precios[p.id])])];
  for (const [clave, valor] of pares) {
    await query('INSERT INTO ajuste_venta (clave, valor) VALUES ($1,$2) ON CONFLICT (clave) DO UPDATE SET valor=EXCLUDED.valor', [clave, valor]);
  }
}

/** Una columna DATE como «2027-12-30», con cualquiera de las dos bases. */
export function dia(v) {
  if (!v) return null;
  if (!(v instanceof Date)) return String(v).slice(0, 10);
  return [v.getFullYear(), v.getMonth() + 1, v.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

/** Suma meses a un día. El 31 de un mes que no lo tiene pasa al último día. */
export function sumarMeses(desde, meses) {
  const [a, m, d] = desde.split('-').map(Number);
  const ultimo = new Date(Date.UTC(a, m - 1 + meses + 1, 0));
  ultimo.setUTCDate(Math.min(d, ultimo.getUTCDate()));
  return ultimo.toISOString().slice(0, 10);
}
export const hoy = () => new Date().toISOString().slice(0, 10);

async function transaccion(tarea) {
  const c = await pool.connect();
  const orden = (s) => (c.directo ? c.directo(s) : c.query(s));
  try {
    await orden('START TRANSACTION');
    try { const r = await tarea(c); await orden('COMMIT'); return r; } catch (e) { await orden('ROLLBACK').catch(() => {}); throw e; }
  } finally { c.release(); }
}

const plano = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');

/** El municipio del colegio en las tablas de PIAR; si falta, lo agrega. */
async function municipioDe(c, lugar) {
  if (!lugar) return null;
  const dep = (await c.query('SELECT id, nombre FROM departamento')).rows.find((d) => plano(d.nombre).startsWith(plano(lugar.departamento).slice(0, 8)));
  if (!dep) return null;
  const ya = (await c.query('SELECT id, nombre FROM municipio WHERE departamento_id=$1', [dep.id])).rows.find((m) => plano(m.nombre) === plano(lugar.municipio));
  if (ya) return ya.id;
  return (await c.query('INSERT INTO municipio (departamento_id, nombre, codigo_dane) VALUES ($1,$2,$3) RETURNING id', [dep.id, lugar.municipio, lugar.codigo])).rows[0].id;
}

const TODAS = ['primaria', 'secundaria', 'media'];
const AREAS = [['Ciencias Naturales y Educación Ambiental', TODAS], ['Ciencias Sociales, Historia, Geografía y Democracia', TODAS],
  ['Educación Artística y Cultural', TODAS], ['Educación Ética y en Valores Humanos', TODAS], ['Educación Física, Recreación y Deportes', TODAS],
  ['Educación Religiosa', TODAS], ['Humanidades, Lengua Castellana e Idiomas Extranjeros', TODAS], ['Matemáticas', TODAS], ['Tecnología e Informática', TODAS],
  ['Ciencias Económicas y Políticas', ['media']], ['Filosofía', ['media']]];

/**
 * Marca pagada una compra y activa el colegio: crea su espacio, sus áreas y la cuenta de quien compró,
 * o le suma un año si ya existía. Repetirla no hace nada. Devuelve true si la activó esta vez.
 */
export function activar(ref, medio, transaccionId, lugares) {
  return transaccion(async (c) => {
    const tomada = await c.query("UPDATE compra_colegio SET estado='pagada', medio=$2, transaccion=$3, pagado_en=CURRENT_TIMESTAMP WHERE ref=$1 AND estado='por_pagar'", [ref, medio, transaccionId || null]);
    if (!tomada.rowCount) return false;
    const o = (await c.query('SELECT * FROM compra_colegio WHERE ref=$1', [ref])).rows[0];
    let id = o.institucion_id;
    let hasta = sumarMeses(hoy(), MESES);
    let cupo = o.estudiantes;
    if (id) {
      const i = (await c.query('SELECT licencia_hasta, licencia_estudiantes FROM institucion WHERE id=$1 FOR UPDATE', [id])).rows[0];
      const antes = dia(i?.licencia_hasta);
      if (antes && antes > hoy()) { hasta = sumarMeses(antes, MESES); cupo = Math.max(cupo, i.licencia_estudiantes || 0); }
    } else {
      const municipio = await municipioDe(c, lugares.get(o.municipio_dane));
      id = (await c.query('INSERT INTO institucion (municipio_id, nombre, nit, codigo_dane) VALUES ($1,$2,$3,$4) RETURNING id', [municipio, o.colegio, o.nit, o.codigo_dane])).rows[0].id;
      for (const [nombre, secciones] of AREAS) await c.query('INSERT INTO area (institucion_id, nombre, secciones) VALUES ($1,$2,$3)', [id, nombre, secciones]);
      await c.query('INSERT INTO usuario (institucion_id, nombres, correo, clave_hash, rol) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (correo) DO NOTHING',
        [id, o.nombres, o.correo, o.clave_hash, o.cargo === 'rector' ? 'rector' : 'administrador']);
    }
    await c.query('UPDATE institucion SET licencia_hasta=$1, licencia_plan=$2, licencia_estudiantes=$3 WHERE id=$4', [hasta, o.plan, cupo, id]);
    await c.query('UPDATE compra_colegio SET institucion_id=$1, hasta=$2, clave_hash=NULL WHERE ref=$3', [id, hasta, ref]);
    return true;
  });
}

/** El banco devolvió el dinero: se descuenta el año que esa compra había dado. */
export function anular(ref) {
  return transaccion(async (c) => {
    const r = await c.query("UPDATE compra_colegio SET estado='anulada' WHERE ref=$1 AND estado='pagada'", [ref]);
    if (!r.rowCount) return false;
    const { institucion_id: id } = (await c.query('SELECT institucion_id FROM compra_colegio WHERE ref=$1', [ref])).rows[0];
    const i = id && (await c.query('SELECT licencia_hasta FROM institucion WHERE id=$1 FOR UPDATE', [id])).rows[0];
    if (i?.licencia_hasta) {
      const ayer = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const queda = sumarMeses(dia(i.licencia_hasta), -MESES);
      await c.query('UPDATE institucion SET licencia_hasta=$1 WHERE id=$2', [queda > hoy() ? queda : ayer, id]);
    }
    return true;
  });
}

/** Mensaje si el colegio no puede registrar `nuevos` estudiantes más con su plan, o null. */
export async function sinCupo(institucion, nuevos = 1) {
  if (!institucion) return null;
  const { rows } = await query('SELECT licencia_estudiantes AS cupo, (SELECT COUNT(*) FROM estudiante e WHERE e.institucion_id = i.id) AS van FROM institucion i WHERE i.id=$1', [institucion]);
  const { cupo, van } = rows[0] || {};
  if (!cupo || Number(van) + nuevos <= cupo) return null;
  return `El plan de tu colegio admite ${cupo} estudiantes y ya hay ${van}. El rector puede pasar a un plan más grande en «Mi colegio».`;
}

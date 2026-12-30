// Compra de PIAR por los colegios. El pago se hace en Laureado, con su cuenta de Wompi;
// PIAR no guarda llaves de pago: le pregunta a Laureado si la compra quedó aprobada.
import { Router } from 'express';
import fs from 'fs';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { query } from '../db.js';
import { config } from '../config.js';
import { autenticar, autorizar } from '../middleware/auth.js';
import { claveDebil } from '../lib/clave.js';
import { venta, guardarVenta, activar, anular, dia, PLANES, MESES } from '../lib/venta.js';

const router = Router();
const DEPARTAMENTOS = JSON.parse(fs.readFileSync(new URL('../assets/municipios.json', import.meta.url), 'utf8'));
const lugares = new Map(DEPARTAMENTOS.flatMap((d) => d.municipios.map(([codigo, municipio]) => [codigo, { codigo, municipio, departamento: d.nombre }])));

const texto = (v, max) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const nuevaRef = () => `PIAR${Array.from(crypto.randomBytes(16), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('')}`;
const REF = /^PIAR[A-Z2-9]{16}$/;
router.param('ref', (req, res, next, ref) => (REF.test(ref) ? next() : res.status(404).json({ error: 'No encontramos esa compra.' })));

// Freno a formularios automáticos: cada registro calcula una contraseña cifrada.
let recientes = [];
function demasiados() {
  const hora = Date.now() - 3600000;
  recientes = recientes.filter((t) => t > hora);
  return recientes.length >= 60 || !recientes.push(Date.now());
}

// ---------- Público
router.get('/planes', async (req, res, next) => {
  try {
    const { abierta, planes } = await venta();
    res.json({ abierta, meses: MESES, planes: planes.map((p) => (abierta ? p : { ...p, precio: null })) });
  } catch (err) { next(err); }
});

router.get('/municipios', (req, res) => { res.set('Cache-Control', 'public, max-age=86400'); res.json(DEPARTAMENTOS); });

router.post('/', async (req, res, next) => {
  try {
    const { abierta, planes } = await venta();
    if (!abierta) return res.status(403).json({ error: 'Todavía no recibimos compras.' });
    const b = req.body || {};
    const plan = planes.find((p) => p.id === b.plan);
    const colegio = texto(b.colegio, 200); const nombres = texto(b.nombres, 160);
    const correo = texto(b.correo, 160).toLowerCase(); const celular = texto(b.celular, 20).replace(/\D/g, '');
    let error = null;
    if (!plan) error = 'Elige un plan.';
    else if (colegio.length < 4) error = 'Escribe el nombre del colegio.';
    else if (!lugares.has(b.municipio)) error = 'Elige el municipio del colegio.';
    else if (nombres.length < 5) error = 'Escribe tu nombre completo.';
    else if (!['rector', 'administrador'].includes(b.cargo)) error = 'Elige tu cargo en el colegio.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) error = 'Escribe un correo válido.';
    else if (celular.length < 10 || celular.length > 13) error = 'Escribe un celular de 10 dígitos.';
    else error = claveDebil(b.clave);
    if (!error && b.acepto !== true) error = 'Para continuar debes aceptar las condiciones y el tratamiento de datos.';
    if (error) return res.status(400).json({ error });
    if ((await query('SELECT 1 FROM usuario WHERE correo=$1', [correo])).rowCount) {
      return res.status(409).json({ error: 'Ese correo ya tiene cuenta en PIAR. Entra y renueva desde «Mi colegio», o usa otro correo.' });
    }
    if (demasiados()) return res.status(429).json({ error: 'Hay muchas solicitudes en este momento. Intenta de nuevo en una hora.' });
    const ref = nuevaRef();
    await query(
      `INSERT INTO compra_colegio (ref, plan, estudiantes, valor, colegio, nit, codigo_dane, municipio_dane, nombres, cargo, correo, celular, clave_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [ref, plan.id, plan.estudiantes, plan.precio, colegio, texto(b.nit, 30) || null, texto(b.codigo_dane, 20) || null, b.municipio, nombres, b.cargo, correo, celular, await bcrypt.hash(b.clave, 10)]
    );
    res.status(201).json({ ref });
  } catch (err) { next(err); }
});

// ---------- Administrador general
const soloSuper = [autenticar, autorizar('superadmin')];

router.get('/', ...soloSuper, async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT c.ref, c.plan, c.valor, c.colegio, c.nit, c.nombres, c.correo, c.celular, c.estado, c.medio, c.transaccion, c.creado_en, c.pagado_en, c.institucion_id,
              i.licencia_hasta, (SELECT COUNT(*) FROM usuario u WHERE u.institucion_id = c.institucion_id) AS usuarios
         FROM compra_colegio c LEFT JOIN institucion i ON i.id = c.institucion_id ORDER BY c.id DESC LIMIT 300`);
    res.json({ ...(await venta()), compras: rows.map((r) => ({ ...r, usuarios: Number(r.usuarios), licencia_hasta: dia(r.licencia_hasta) })) });
  } catch (err) { next(err); }
});

router.put('/venta', ...soloSuper, async (req, res, next) => {
  try {
    const precios = {};
    for (const p of PLANES) {
      precios[p.id] = Number(req.body.precios?.[p.id]);
      if (!Number.isInteger(precios[p.id]) || precios[p.id] < 10000 || precios[p.id] > 50000000) return res.status(400).json({ error: `Revisa el precio del plan ${p.nombre}: debe ser un número en pesos, sin puntos.` });
    }
    await guardarVenta({ abierta: req.body.abierta === true, precios });
    res.json(await venta());
  } catch (err) { next(err); }
});

// Pago por transferencia: el dinero ya se vio en la cuenta.
router.post('/:ref/aprobar', ...soloSuper, async (req, res, next) => {
  try {
    if (!(await activar(req.params.ref, 'Transferencia', texto(req.body?.numero, 80), lugares))) return res.status(409).json({ error: 'Esa compra ya no está por pagar.' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// ---------- Renovar: rector o administrador del colegio
router.post('/renovar', autenticar, autorizar('rector', 'administrador'), async (req, res, next) => {
  try {
    const { abierta, planes } = await venta();
    if (!abierta) return res.status(403).json({ error: 'Todavía no recibimos compras.' });
    const plan = planes.find((p) => p.id === req.body?.plan);
    if (!plan) return res.status(400).json({ error: 'Elige un plan.' });
    const { rows } = await query('SELECT i.nombre, i.nit, i.licencia_hasta, u.correo, u.nombres FROM usuario u JOIN institucion i ON i.id = u.institucion_id WHERE u.id=$1', [req.usuario.id]);
    if (!rows[0]?.licencia_hasta) return res.status(400).json({ error: 'Este colegio no necesita suscripción.' });
    const ref = nuevaRef();
    await query(
      `INSERT INTO compra_colegio (ref, institucion_id, plan, estudiantes, valor, colegio, nit, nombres, cargo, correo) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [ref, req.usuario.institucion_id, plan.id, plan.estudiantes, plan.precio, rows[0].nombre, rows[0].nit, rows[0].nombres, req.usuario.rol, rows[0].correo]);
    res.status(201).json({ ref });
  } catch (err) { next(err); }
});

// ---------- Una compra. La referencia es larga y al azar: solo la conoce quien compra.
async function ver(ref) {
  const o = (await query('SELECT ref, plan, estudiantes, valor, colegio, nit, estado, medio, hasta, creado_en, pagado_en FROM compra_colegio WHERE ref=$1', [ref])).rows[0];
  return o ? { ...o, hasta: dia(o.hasta), plan: PLANES.find((p) => p.id === o.plan)?.nombre || o.plan, meses: MESES, pagar: `${config.laureado}/piar/pagar/${ref}` } : null;
}

router.get('/:ref', async (req, res, next) => {
  try {
    const o = await ver(req.params.ref);
    return o ? res.json(o) : res.status(404).json({ error: 'No encontramos esa compra.' });
  } catch (err) { next(err); }
});

// La llama la página al volver de pagar, y Laureado cuando Wompi le avisa. No se le cree a
// quien llama: el resultado se le pide siempre a Laureado.
router.post('/:ref/comprobar', async (req, res, next) => {
  try {
    const { ref } = req.params;
    const o = await ver(ref);
    if (!o) return res.status(404).json({ error: 'No encontramos esa compra.' });
    const id = /^[\w-]{5,80}$/.test(req.body?.id || '') ? `?id=${req.body.id}` : '';
    let p = {};
    try {
      const r = await fetch(`${config.laureado}/piar/pago/${ref}${id}`, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`Laureado respondió ${r.status}`);
      p = await r.json();
    } catch (e) {
      console.error('No se pudo comprobar el pago:', e.message);
      return res.status(502).json({ error: 'No pudimos comprobar el pago ahora. Intenta en un momento.' });
    }
    if (p.estado === 'APPROVED' && Number(p.valor) === o.valor) await activar(ref, p.medio || 'Wompi', p.id, lugares);
    else if (p.estado === 'VOIDED') await anular(ref);
    res.json({ ...(await ver(ref)), pago: p.estado || '' });
  } catch (err) { next(err); }
});

export default router;

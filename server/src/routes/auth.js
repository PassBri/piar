import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db.js';
import { config } from '../config.js';
import { autenticar } from '../middleware/auth.js';
import { claveDebil } from '../lib/clave.js';

const router = Router();

// Límite de intentos de ingreso (protección contra fuerza bruta)
const intentos = new Map(); // correo -> { n, hasta }
const MAX_INTENTOS = 5;
const BLOQUEO_MS = 15 * 60 * 1000; // 15 minutos

function fallar(correo) {
  const r = intentos.get(correo) || { n: 0, hasta: 0 };
  r.n += 1;
  if (r.n >= MAX_INTENTOS) { r.hasta = Date.now() + BLOQUEO_MS; r.n = 0; }
  intentos.set(correo, r);
}

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { correo, clave } = req.body;
    if (!correo || !clave) {
      return res.status(400).json({ error: 'Correo y clave son obligatorios.' });
    }
    const clave_correo = correo.toLowerCase().trim();
    const reg = intentos.get(clave_correo);
    if (reg && reg.hasta > Date.now()) {
      const min = Math.ceil((reg.hasta - Date.now()) / 60000);
      return res.status(429).json({ error: `Demasiados intentos. Intenta de nuevo en ${min} minuto(s).` });
    }
    const { rows } = await query(
      'SELECT id, nombres, correo, clave_hash, rol, institucion_id, activo FROM usuario WHERE correo = $1',
      [clave_correo]
    );
    const usuario = rows[0];
    if (!usuario || !usuario.activo) {
      fallar(clave_correo);
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }
    const ok = await bcrypt.compare(clave, usuario.clave_hash);
    if (!ok) {
      fallar(clave_correo);
      return res.status(401).json({ error: 'Credenciales inválidas.' });
    }
    intentos.delete(clave_correo); // ingreso correcto: limpia el contador
    const payload = {
      id: usuario.id,
      nombres: usuario.nombres,
      rol: usuario.rol,
      institucion_id: usuario.institucion_id,
    };
    const token = jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpires });
    res.json({ token, usuario: payload });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', autenticar, (req, res) => {
  res.json({ usuario: req.usuario });
});

// PUT /api/auth/clave  (cada persona cambia su propia contraseña)
router.put('/clave', autenticar, async (req, res, next) => {
  try {
    const { actual, nueva } = req.body;
    const debil = claveDebil(nueva);
    if (debil) return res.status(400).json({ error: debil });
    const { rows } = await query('SELECT correo, clave_hash FROM usuario WHERE id=$1', [req.usuario.id]);
    const reg = intentos.get(rows[0].correo);
    if (reg && reg.hasta > Date.now()) return res.status(429).json({ error: 'Demasiados intentos. Espera 15 minutos.' });
    if (!(await bcrypt.compare(String(actual || ''), rows[0].clave_hash))) {
      fallar(rows[0].correo);
      return res.status(400).json({ error: 'La contraseña actual no coincide.' });
    }
    await query('UPDATE usuario SET clave_hash=$1 WHERE id=$2', [await bcrypt.hash(nueva, 10), req.usuario.id]);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;

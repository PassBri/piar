// Compra de un colegio, de la página de planes a la cuenta activa, con Laureado simulado.
import { test, before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';

const URL_PRUEBAS = process.env.DATABASE_URL_PRUEBAS || process.env.DB_NAME_PRUEBAS;
const opciones = { skip: URL_PRUEBAS ? false : 'sin base de pruebas' };
const marca = Date.now().toString(36);
let servidor, laureado, base, pool, V;
let respuesta = { estado: '' };
let caido = false;

async function pedir(token, metodo, ruta, body) {
  const r = await fetch(`${base}${ruta}`, { method: metodo, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { estado: r.status, json: await r.json() };
}
const entrar = async (correo, clave) => (await pedir(null, 'POST', '/auth/login', { correo, clave })).json.token;
const datos = (n) => ({ plan: 'inicial', colegio: `Colegio ${n} ${marca}`, municipio: '68001', nombres: 'Rectora de Prueba', cargo: 'rector', correo: `${n}.${marca}@ejemplo.co`, celular: '3001234567', clave: 'Prueba2026', acepto: true });
const sql = async (t, p) => (await pool.query(t, p)).rows;

before(async () => {
  if (!URL_PRUEBAS) return;
  if (process.env.DB_NAME_PRUEBAS) process.env.DB_NAME = URL_PRUEBAS;
  else { process.env.DATABASE_URL = URL_PRUEBAS; delete process.env.DB_NAME; }
  laureado = http.createServer((q, r) => { r.statusCode = caido ? 500 : 200; r.end(JSON.stringify(respuesta)); }).listen(0);
  process.env.LAUREADO_URL = `http://127.0.0.1:${laureado.address().port}`;
  const { createApp } = await import('../src/app.js');
  ({ pool } = await import('../src/db.js'));
  V = await import('../src/lib/venta.js');
  const { ensureSchema, migrar } = await import('../src/db/init.js');
  await ensureSchema(); await migrar();
  servidor = createApp().listen(0);
  base = `http://127.0.0.1:${servidor.address().port}/api`;
});
after(async () => { servidor?.close(); laureado?.close(); await pool?.end(); });

test('sumar meses respeta el fin de mes', opciones, () => {
  assert.equal(V.sumarMeses('2026-12-30', 12), '2027-12-30');
  assert.equal(V.sumarMeses('2028-02-29', 12), '2029-02-28');
  assert.equal(V.sumarMeses('2027-12-30', -12), '2026-12-30');
});

test('compra, activación, límite, vencimiento y renovación', opciones, async () => {
  const admin = await entrar('admin@piar.co', 'piar123');
  const precios = { inicial: 590000, intermedio: 890000, completo: 1290000 };
  // Cerrada: sin precios ni compras. Solo la abre el administrador general.
  assert.equal((await pedir(admin, 'PUT', '/compras/venta', { abierta: false, precios })).estado, 200);
  const cerrada = (await pedir(null, 'GET', '/compras/planes')).json;
  assert.ok(!cerrada.abierta && cerrada.planes.every((p) => p.precio === null));
  assert.equal((await pedir(null, 'POST', '/compras', datos('a'))).estado, 403);
  const demo = await entrar('rector@piar.co', 'piar123');
  assert.equal((await pedir(demo, 'PUT', '/compras/venta', { abierta: true, precios })).estado, 403);
  assert.equal((await pedir(demo, 'GET', '/compras')).estado, 403);
  assert.equal((await pedir(admin, 'PUT', '/compras/venta', { abierta: true, precios: { ...precios, inicial: 5 } })).estado, 400);
  assert.equal((await pedir(admin, 'PUT', '/compras/venta', { abierta: true, precios })).estado, 200);
  assert.equal((await pedir(demo, 'POST', '/compras/renovar', { plan: 'inicial' })).estado, 400, 'el colegio de muestra no se renueva');

  for (const mal of [{ plan: 'x' }, { colegio: '' }, { municipio: '99' }, { cargo: 'superadmin' }, { correo: 'no' }, { clave: 'corta1' }, { acepto: false }]) {
    assert.equal((await pedir(null, 'POST', '/compras', { ...datos('a'), ...mal })).estado, 400, JSON.stringify(mal));
  }
  assert.equal((await pedir(null, 'POST', '/compras', { ...datos('a'), correo: 'RECTOR@piar.co' })).estado, 409);
  const { ref } = (await pedir(null, 'POST', '/compras', { ...datos('a'), valor: 1 })).json;
  assert.equal(await entrar(datos('a').correo, 'Prueba2026'), undefined, 'sin pagar no hay cuenta');

  // Lo que diga quien llama no vale: solo lo que responde Laureado, y por el valor exacto.
  const comprobar = () => pedir(null, 'POST', `/compras/${ref}/comprobar`, { id: 'tx-123456', estado: 'APPROVED' });
  assert.equal((await comprobar()).json.estado, 'por_pagar');
  respuesta = { estado: 'APPROVED', valor: 1000, id: 'tx-1', medio: 'Wompi, PSE' };
  assert.equal((await comprobar()).json.estado, 'por_pagar', 'valor distinto');
  caido = true; assert.equal((await comprobar()).estado, 502); caido = false;
  respuesta.valor = 590000;
  const varias = await Promise.all([comprobar(), comprobar(), comprobar()]);
  assert.ok(varias.some((r) => r.json.estado === 'pagada'));
  assert.equal((await sql('SELECT id FROM institucion WHERE nombre=$1', [datos('a').colegio])).length, 1, 'un aviso repetido no crea dos colegios');
  const publica = (await pedir(null, 'GET', `/compras/${ref}`)).json;
  assert.ok(!('correo' in publica) && !('clave_hash' in publica));
  assert.equal(publica.hasta, V.sumarMeses(V.hoy(), 12));

  // La rectora entra, ve solo su colegio y crea su equipo.
  const rectora = await entrar(datos('a').correo, 'Prueba2026');
  const mia = (await pedir(rectora, 'GET', '/geografia/mi-institucion')).json;
  assert.equal(mia.municipio_nombre, 'Bucaramanga');
  assert.deepEqual((await pedir(rectora, 'GET', '/geografia/instituciones')).json.map((i) => i.id), [mia.id]);
  assert.equal((await pedir(rectora, 'GET', '/areas')).json.length, 11);
  assert.equal((await pedir(rectora, 'GET', '/estudiantes')).json.length, 0, 'no ve estudiantes de otros colegios');
  const doc = await pedir(rectora, 'POST', '/usuarios', { nombres: 'Docente', correo: `d.${marca}@ejemplo.co`, clave: 'Docente2026', rol: 'docente' });
  assert.equal(doc.estado, 201);
  const docente = await entrar(`d.${marca}@ejemplo.co`, 'Docente2026');
  assert.equal((await pedir(docente, 'PUT', '/auth/clave', { actual: 'mala', nueva: 'Otra2026x' })).estado, 400);
  assert.equal((await pedir(docente, 'PUT', '/auth/clave', { actual: 'Docente2026', nueva: 'Otra2026x' })).estado, 200);
  assert.ok(await entrar(`d.${marca}@ejemplo.co`, 'Otra2026x'));
  assert.equal((await pedir(rectora, 'PUT', `/usuarios/${doc.json.id}/activo`, { activo: false })).estado, 200);
  assert.equal((await pedir(docente, 'GET', '/areas')).estado, 401, 'cuenta apagada');
  const [ajeno] = await sql("SELECT id FROM usuario WHERE correo='docente@piar.co'");
  assert.equal((await pedir(rectora, 'PUT', `/usuarios/${ajeno.id}/activo`, { activo: false })).estado, 403);

  // Límite del plan
  await pool.query('UPDATE institucion SET licencia_estudiantes=2 WHERE id=$1', [mia.id]);
  assert.equal((await pedir(rectora, 'POST', '/estudiantes/importar', { estudiantes: [{ nombres: 'A' }, { nombres: 'B' }, { nombres: 'C' }] })).estado, 402);
  assert.equal((await pedir(rectora, 'POST', '/estudiantes/importar', { estudiantes: [{ nombres: 'A' }, { nombres: 'B' }] })).estado, 200);
  assert.equal((await pedir(rectora, 'POST', '/estudiantes', { nombres: 'C' })).estado, 402);

  // Vencida: consulta sí, cambios no; renovar sí.
  await pool.query("UPDATE institucion SET licencia_hasta='2020-01-01' WHERE id=$1", [mia.id]);
  assert.equal((await pedir(rectora, 'GET', '/estudiantes')).json.length, 2);
  assert.equal((await pedir(rectora, 'POST', '/cursos', { grado: '1°' })).estado, 402);
  const otra = await pedir(rectora, 'POST', '/compras/renovar', { plan: 'intermedio' });
  assert.equal(otra.estado, 201);
  assert.equal((await pedir(rectora, 'POST', `/compras/${otra.json.ref}/aprobar`, {})).estado, 403);
  assert.equal((await pedir(admin, 'POST', `/compras/${otra.json.ref}/aprobar`, { numero: '77' })).estado, 200);
  assert.equal((await pedir(admin, 'POST', `/compras/${otra.json.ref}/aprobar`, { numero: '77' })).estado, 409);
  const renovada = (await pedir(rectora, 'GET', '/geografia/mi-institucion')).json;
  assert.equal(renovada.licencia_estudiantes, 80);
  assert.equal((await pedir(rectora, 'POST', '/cursos', { grado: '1°' })).estado, 201);

  // Dos años seguidos y luego la anulación de uno
  const tercera = (await pedir(rectora, 'POST', '/compras/renovar', { plan: 'inicial' })).json.ref;
  respuesta = { estado: 'APPROVED', valor: 590000, id: 'tx-3', medio: 'Wompi' };
  assert.equal((await pedir(null, 'POST', `/compras/${tercera}/comprobar`, {})).json.hasta, V.sumarMeses(V.hoy(), 24));
  respuesta.estado = 'VOIDED';
  assert.equal((await pedir(null, 'POST', `/compras/${tercera}/comprobar`, {})).json.estado, 'anulada');
  const [i] = await sql('SELECT licencia_hasta, licencia_estudiantes FROM institucion WHERE id=$1', [mia.id]);
  assert.equal(V.dia(i.licencia_hasta), V.sumarMeses(V.hoy(), 12));
  const lista = (await pedir(admin, 'GET', '/compras')).json.compras;
  assert.equal(lista.find((c) => c.ref === ref).medio, 'Wompi, PSE');
  await pedir(admin, 'PUT', '/compras/venta', { abierta: false, precios });
});

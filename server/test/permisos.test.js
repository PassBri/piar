// Quién puede ver y cambiar qué, contra una base real y vacía:
//   DATABASE_URL_PRUEBAS=postgresql://piar:piar@localhost:5432/piar_pruebas npm test
//   o DB_NAME_PRUEBAS=piar_pruebas DB_HOST=… DB_USER=… DB_PASSWORD=… npm test   (MariaDB)
import { test, before, after } from 'node:test';
import assert from 'node:assert';

const URL_PRUEBAS = process.env.DATABASE_URL_PRUEBAS || process.env.DB_NAME_PRUEBAS;
const opciones = { skip: URL_PRUEBAS ? false : 'sin base de pruebas' };
let servidor, base, pool, ajeno, propio, reservado;
const token = {};

async function pedir(quien, metodo, ruta, body) {
  const r = await fetch(`${base}${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(quien ? { Authorization: `Bearer ${token[quien]}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const texto = await r.text();
  let json = null;
  try { json = JSON.parse(texto); } catch { /* PDF o CSV */ }
  return { estado: r.status, json, texto };
}

before(async () => {
  if (!URL_PRUEBAS) return;
  if (process.env.DB_NAME_PRUEBAS) process.env.DB_NAME = URL_PRUEBAS;
  else { process.env.DATABASE_URL = URL_PRUEBAS; delete process.env.DB_NAME; }
  const { createApp } = await import('../src/app.js');
  ({ pool } = await import('../src/db.js'));
  const { ensureSchema, migrar } = await import('../src/db/init.js');
  const { seedEjemplos } = await import('../src/db/seedEjemplos.js');
  await ensureSchema(); await migrar(); await seedEjemplos();
  servidor = createApp().listen(0);
  base = `http://127.0.0.1:${servidor.address().port}/api`;
  for (const [n, correo] of Object.entries({ docente: 'docente@piar.co', familia: 'familia@piar.co', rector: 'rector@piar.co', psico: 'orientador@piar.co', admin: 'admin.sb@piar.co', super: 'admin@piar.co' })) {
    token[n] = (await pedir(null, 'POST', '/auth/login', { correo, clave: 'piar123' })).json.token;
    assert.ok(token[n], n);
  }
  const uno = async (sql, p) => (await pool.query(sql, p)).rows[0];
  const caso = async (est) => {
    const piar = (await uno("INSERT INTO piar (estudiante_id, periodo, estado) VALUES ($1,'2031','vigente') ON CONFLICT DO NOTHING RETURNING id", [est]))
      || (await uno("SELECT id FROM piar WHERE estudiante_id=$1 AND periodo='2031'", [est]));
    const aj = await uno("INSERT INTO ajuste_razonable (piar_id, barrera, tipo, descripcion, intensidad) VALUES ($1,'b','materiales','SECRETO','extenso') RETURNING id", [piar.id]);
    const ev = await uno("INSERT INTO documento_evidencia (estudiante_id, nombre, datos) VALUES ($1,'historia.pdf','x') RETURNING id", [est]);
    return { est, piar: piar.id, aj: aj.id, ev: ev.id };
  };
  ajeno = await caso((await uno('SELECT id FROM estudiante WHERE institucion_id=2 LIMIT 1')).id);
  ajeno.curso = (await uno("INSERT INTO curso (institucion_id, sede, jornada, grado, grupo) VALUES (2,'X','X','1','A') ON CONFLICT (institucion_id, sede, jornada, grado, grupo) DO UPDATE SET grupo='A' RETURNING id")).id;
  ajeno.area = (await uno("INSERT INTO area (institucion_id, nombre) VALUES (2, 'Área ajena ' || now()) RETURNING id")).id;
  propio = await caso((await uno("SELECT id FROM estudiante WHERE documento_numero='1098765002'")).id);
  reservado = await caso((await uno("UPDATE estudiante SET reservado=TRUE WHERE documento_numero='1098765003' RETURNING id")).id);
  propio.hijo = (await uno("SELECT id FROM estudiante WHERE documento_numero='1098765001'")).id;
  propio.piarHijo = (await uno('SELECT id FROM piar WHERE estudiante_id=$1 ORDER BY id LIMIT 1', [propio.hijo])).id;
});
after(async () => { servidor?.close(); await pool?.end(); });

const lecturas = (c) => [
  `/estudiantes/${c.est}`, `/piar/${c.piar}`, `/actas/${c.piar}`, `/anexo4/${c.piar}`, `/valoraciones?piar_id=${c.piar}`,
  `/ajustes/${c.aj}/seguimientos`, `/evidencias/${c.est}`, `/evidencias/archivo/${c.ev}`, `/autorizacion/${c.est}`,
  `/tamizaje?estudiante_id=${c.est}`, `/responsables?estudiante_id=${c.est}`, `/apoyos/remisiones?estudiante_id=${c.est}`,
  `/apoyos/pruebas-estado?estudiante_id=${c.est}`, `/apoyos/promocion/${c.piar}`,
  `/informes/estudiante/${c.est}/pdf`, `/informes/piar/${c.piar}/pdf`, `/informes/acta/${c.piar}/pdf`, `/informes/anexo4/${c.piar}/pdf`,
  `/informes/seguimiento/${c.piar}/pdf`, `/informes/competencias/${c.piar}/pdf`, `/informes/promocion/${c.piar}/pdf`, `/informes/autorizacion/${c.est}/pdf`,
];
const escrituras = (c) => [
  ['PUT', `/estudiantes/${c.est}`, { nombres: 'Z' }], ['POST', '/piar', { estudiante_id: c.est, periodo: '2031' }], ['PUT', `/piar/${c.piar}`, { periodo: '2031' }],
  ['POST', '/ajustes', { piar_id: c.piar }], ['PUT', `/ajustes/${c.aj}`, { barrera: 'z', tipo: 'materiales', descripcion: 'z' }], ['DELETE', `/ajustes/${c.aj}`],
  ['POST', '/seguimientos', { ajuste_id: c.aj, periodo: '1' }], ['PUT', `/actas/${c.piar}`, { compromisos_familia: 'z' }],
  ['PUT', '/valoraciones', { piar_id: c.piar, area_id: 1, periodo: 1 }], ['PUT', `/autorizacion/${c.est}`, { autoriza: true }],
  ['POST', `/evidencias/${c.est}`, { nombre: 'z', datos: 'z' }], ['DELETE', `/evidencias/archivo/${c.ev}`],
];

async function todoNegado(quien, c) {
  const pasaron = [];
  for (const r of lecturas(c)) if (![403, 404].includes((await pedir(quien, 'GET', r)).estado)) pasaron.push(`GET ${r}`);
  for (const [m, r, b] of escrituras(c)) if ((await pedir(quien, m, r, b)).estado !== 403) pasaron.push(`${m} ${r}`);
  assert.deepEqual(pasaron, []);
}

test('solo orientación y directivos enlazan una familia, y solo de su colegio', opciones, async () => {
  const uno = async (sql, p) => (await pool.query(sql, p)).rows[0];
  const hash = 'x';
  const crear = async (correo, inst, activo) => (await uno(
    `INSERT INTO usuario (nombres, correo, clave_hash, rol, institucion_id, activo) VALUES ('Familia', $1, $2, 'padre', $3, $4)
     ON CONFLICT (correo) DO UPDATE SET activo=EXCLUDED.activo RETURNING id`, [correo, hash, inst, activo])).id;
  const inst = (await uno('SELECT institucion_id FROM estudiante WHERE id=$1', [propio.est])).institucion_id;
  const buena = await crear('fam-buena@prueba.co', inst, true);
  const otra = await crear('fam-otra@prueba.co', 2, true);
  const apagada = await crear('fam-apagada@prueba.co', inst, false);
  const docente = (await uno("SELECT id FROM usuario WHERE correo='docente@piar.co'")).id;
  const est = (await pedir('psico', 'GET', `/estudiantes/${propio.est}`)).json;
  const enlazar = (quien, id) => pedir(quien, 'PUT', `/estudiantes/${propio.est}`, { ...est, acudiente_id: id });
  for (const mala of [otra, apagada, docente, 'abc']) assert.equal((await enlazar('psico', mala)).estado, 400, String(mala));
  assert.equal((await enlazar('docente', buena)).json.acudiente_id, null);
  assert.equal((await enlazar('psico', buena)).json.acudiente_id, buena);
  assert.equal((await enlazar('docente', null)).json.acudiente_id, buena);
  const { acudiente_id, ...sin } = est;
  assert.equal((await pedir('psico', 'PUT', `/estudiantes/${propio.est}`, sin)).json.acudiente_id, buena);
  const lista = (await pedir('psico', 'GET', '/usuarios/familias')).json.map((f) => f.id);
  assert.ok(lista.includes(buena) && !lista.includes(otra) && !lista.includes(apagada));
  for (const q of ['docente', 'familia']) assert.equal((await pedir(q, 'GET', '/usuarios/familias')).estado, 403);
  assert.equal((await enlazar('psico', null)).json.acudiente_id, null);
});

test('sin sesión no se ve nada', opciones, async () => {
  for (const r of lecturas(propio)) assert.equal((await pedir(null, 'GET', r)).estado, 401, r);
});
for (const quien of ['docente', 'rector', 'psico', 'admin']) {
  test(`${quien}: nada de un estudiante de otro colegio`, opciones, () => todoNegado(quien, ajeno));
}
test('docente: nada de un caso reservado', opciones, () => todoNegado('docente', reservado));
test('familia: nada de otro estudiante del mismo colegio', opciones, () => todoNegado('familia', propio));
test('familia: sin listados del colegio', opciones, async () => {
  for (const r of ['/estudiantes/exportar/csv', '/seguimientos/pendientes', '/estudiantes/mosaico/datos', '/apoyos/remisiones-institucion',
    '/informes/estadisticas', '/informes/alertas', '/informes/indicadores', '/informes/institucional/pdf', '/estadisticas/mapa', '/piar/avance/listado', '/usuarios', '/auditoria', '/respaldo']) {
    assert.equal((await pedir('familia', 'GET', r)).estado, 403, r);
  }
  const piars = (await pedir('familia', 'GET', '/piar')).json;
  assert.ok(piars.length && piars.every((p) => p.estudiante_id === propio.hijo));
});
test('familia: sí ve y firma lo de su hijo', opciones, async () => {
  assert.deepEqual((await pedir('familia', 'GET', '/estudiantes')).json.map((e) => e.id), [propio.hijo]);
  for (const r of [`/estudiantes/${propio.hijo}`, `/piar/${propio.piarHijo}`, `/actas/${propio.piarHijo}`, `/informes/piar/${propio.piarHijo}/pdf`]) {
    assert.equal((await pedir('familia', 'GET', r)).estado, 200, r);
  }
  assert.equal((await pedir('familia', 'PUT', `/actas/${propio.piarHijo}`, {})).estado, 200);
});
test('docente y rector: siguen trabajando con los de su colegio', opciones, async () => {
  for (const q of ['docente', 'rector']) for (const r of lecturas(propio)) assert.equal((await pedir(q, 'GET', r)).estado, 200, `${q} ${r}`);
  assert.equal((await pedir('docente', 'POST', '/seguimientos', { ajuste_id: propio.aj, periodo: '1' })).estado, 201);
  assert.equal((await pedir('docente', 'PUT', `/actas/${propio.piar}`, { compromisos_familia: 'a' })).estado, 200);
  assert.equal((await pedir('rector', 'PUT', `/ajustes/${propio.aj}`, { barrera: 'a', tipo: 'materiales', descripcion: 'a', intensidad: 'extenso' })).estado, 200);
});
test('psicoorientador: sí ve un caso reservado de su colegio', opciones, async () => {
  assert.equal((await pedir('psico', 'GET', `/piar/${reservado.piar}`)).estado, 200);
});
test('docente: los listados no traen casos reservados ni de otro colegio', opciones, async () => {
  const ids = (await pedir('docente', 'GET', '/piar')).json.map((p) => p.estudiante_id);
  assert.ok(ids.includes(propio.est) && !ids.includes(reservado.est) && !ids.includes(ajeno.est));
  assert.ok(!(await pedir('docente', 'GET', '/seguimientos/pendientes')).json.some((s) => s.piar_id === reservado.piar));
});
test('cursos, áreas y configuración de otro colegio: cerrados', opciones, async () => {
  const yo = (await pedir('rector', 'GET', '/auth/me')).json.usuario.id;
  for (const [q, m, r, b] of [
    ['admin', 'GET', `/cursos/${ajeno.curso}/areas`], ['admin', 'PUT', `/cursos/${ajeno.curso}/areas`, { area_ids: [] }],
    ['admin', 'PUT', '/geografia/instituciones/2/periodos', { num_periodos: 1 }],
    ['rector', 'PUT', `/usuarios/${yo}/cursos`, { cursos: [ajeno.curso] }], ['rector', 'PUT', `/usuarios/${yo}/carga`, { items: [{ curso_id: ajeno.curso, area_id: ajeno.area }] }],
    ['rector', 'PUT', '/responsables', { estudiante_id: propio.est, area_id: ajeno.area, docente_id: yo }],
  ]) assert.equal((await pedir(q, m, r, b)).estado, 403, `${m} ${r}`);
  assert.equal((await pedir('admin', 'GET', '/geografia/mi-institucion?id=2')).json.id, 1);
});
test('una cuenta apagada pierde el acceso de inmediato', opciones, async () => {
  await pool.query("UPDATE usuario SET activo=FALSE WHERE correo='docente@piar.co'");
  assert.equal((await pedir('docente', 'GET', '/estudiantes')).estado, 401);
  await pool.query("UPDATE usuario SET activo=TRUE WHERE correo='docente@piar.co'");
});

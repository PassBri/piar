// Creación de las tablas y los datos base en MariaDB (Hostinger).
// Equivale a schema.sql, migrations.sql y seed.sql, que usa PostgreSQL.

/** Sentencias de un archivo .sql, sin comentarios. */
export const sentencias = (sql) => sql.replace(/--[^\n]*/g, '').split(/;[ \t]*(?:\n|$)/).map((s) => s.trim()).filter(Boolean);

// Lo que necesita cualquier instalación. El resto de seed.sql son colegios y estudiantes ficticios.
const DATOS_BASE = /^INSERT INTO (departamento|municipio|catalogo_ajuste)\s/;

/** Hostinger puede arrancar dos procesos a la vez: el segundo espera a que el primero prepare la base. */
export async function enTurno(pool, tarea) {
  if (!pool.mariadb) return tarea();
  const c = await pool.connect();
  try {
    const [[{ ok }]] = await c.directo("SELECT GET_LOCK('piar_inicio', 60) AS ok");
    if (Number(ok) !== 1) throw new Error('Otro proceso está preparando la base.');
    return await tarea();
  } finally {
    await c.directo("SELECT RELEASE_LOCK('piar_inicio')").catch(() => {});
    c.release();
  }
}

export async function prepararMariadb(pool, leerSql, conEjemplos) {
  const c = await pool.connect();
  try {
    // En MariaDB crear tablas no se puede deshacer; por eso el esquema es repetible y los datos llevan marca.
    for (const s of sentencias(leerSql('mariadb/esquema.sql'))) await c.directo(s);
    const ya = await c.query("SELECT 1 FROM _seed_marca WHERE clave='datos_base'");
    if (ya.rowCount) { console.log('Base de datos ya inicializada.'); return false; }
    const datos = sentencias(leerSql('seed.sql')).filter((s) => (conEjemplos ? s.startsWith('INSERT') : DATOS_BASE.test(s)));
    await c.directo('START TRANSACTION');
    try {
      for (const s of datos) await c.query(s);
      if (conEjemplos) for (const s of sentencias(leerSql('mariadb/simulacion.sql'))) await c.directo(s);
      await c.query("INSERT INTO _seed_marca (clave) VALUES ('datos_base')");
      await c.directo('COMMIT');
    } catch (e) {
      await c.directo('ROLLBACK').catch(() => {});
      throw e;
    }
    console.log('Base de datos lista.');
    return true;
  } finally { c.release(); }
}

/** Clasifica las áreas estándar que aún no tienen sección. */
export async function seccionesMariadb(pool) {
  const grupos = [
    [['preescolar'], ['Dimensi%n%', 'autonomía', 'convivencia', 'participación', 'socialización', 'autocontrol']],
    [['primaria', 'secundaria', 'media'], ['Matem%tica%', 'Human%Lengua%', 'Lengua castellana', 'Ciencias Naturales%', 'Ciencias Sociales%',
      'Educaci%n Art%stica%', 'Educaci%n F%sica%', 'Educaci%n Religiosa%', 'Educaci%n %tica%', 'Tecnolog%a e Inform%', 'Idioma extranjero%', 'Inglés']],
    [['media'], ['Filosof%a', 'Ciencias Econ%micas y Pol%ticas']],
  ];
  for (const [secciones, nombres] of grupos) {
    const cond = nombres.map((_, i) => `nombre LIKE $${i + 2}`).join(' OR ');
    await pool.query(`UPDATE area SET secciones=$1 WHERE secciones='[]' AND (${cond})`, [secciones, ...nombres]);
  }
}

/** Deja en el registro qué base se abrió: sirve para confirmar que una copia restaurada quedó puesta. */
export async function resumenMariadb(pool) {
  if (!pool.mariadb) return;
  try {
    const { rows } = await pool.query(`SELECT (SELECT COUNT(*) FROM usuario) AS cuentas, (SELECT COUNT(*) FROM estudiante) AS estudiantes,
      (SELECT COUNT(*) FROM compra_colegio) AS compras,
      (SELECT DATE_FORMAT(create_time, '%Y-%m-%d %H:%i') FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='usuario') AS tablas`);
    const r = rows[0];
    console.log(`En la base: ${r.cuentas} cuentas, ${r.estudiantes} estudiantes, ${r.compras} compras. Tablas puestas el ${r.tablas} UTC.`);
  } catch (e) { console.error('Sin resumen de la base:', e.message); }
}

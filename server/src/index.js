import { createApp } from './app.js';
import { config, revisarConfig } from './config.js';
import { pool } from './db.js';
import { ensureSchema, migrar, asegurar } from './db/init.js';
import { enTurno, resumenMariadb } from './db/initMariadb.js';
import { seedEjemplos } from './db/seedEjemplos.js';

// Sin «await» fuera de una función: Hostinger abre este archivo con require(), que no lo admite.
async function arrancar() {
  const app = createApp();

  // Inicializa la base en el primer arranque (no borra datos si ya existe).
  try {
    revisarConfig();
    await enTurno(pool, async () => {
      await ensureSchema();
      await migrar();
      if (config.ejemplos) await seedEjemplos();
      await asegurar();
      await resumenMariadb(pool);
    });
  } catch (e) {
    console.error('No se pudo inicializar la base de datos:', e.message);
    // En producción no se abre una PIAR a medio asegurar.
    if (config.produccion) process.exit(1);
  }

  app.listen(config.port, () => {
    console.log(`PIAR API escuchando en el puerto ${config.port}`);
  });
}

arrancar();

// Cierre ordenado
process.on('SIGINT', async () => {
  await pool.end();
  process.exit(0);
});

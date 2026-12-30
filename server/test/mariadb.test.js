import { test } from 'node:test';
import assert from 'node:assert';
import { traducir } from '../src/db/mariadb.js';

const igual = (pg, maria, orden = []) => {
  const r = traducir(pg);
  assert.equal(r.sql.replace(/\s+/g, ' ').trim(), maria);
  assert.deepEqual(r.orden, orden);
};

test('parámetros: se repiten y se reordenan, y los textos no se tocan', () => {
  igual("SELECT '$1' WHERE ($2::int IS NULL OR a=$2) AND b=$1", "SELECT '$1' WHERE (? IS NULL OR a=?) AND b=?", [1, 1, 0]);
});
test('JSON y mayúsculas', () => {
  igual("SELECT e.salud->>'tipo' FROM e WHERE e.n ILIKE $1", "SELECT JSON_VALUE(e.salud, '$.tipo') FROM e WHERE e.n LIKE ?", [0]);
});
test('FILTER', () => {
  igual('SELECT COUNT(*) FILTER (WHERE a)::int, COUNT(DISTINCT p.id) FILTER (WHERE f(b) = 1) AS x',
    'SELECT COUNT(CASE WHEN a THEN 1 END), COUNT(DISTINCT CASE WHEN f(b) = 1 THEN p.id END) AS x');
});
test('ON CONFLICT', () => {
  igual('INSERT INTO t (a) VALUES ($1) ON CONFLICT DO NOTHING', 'INSERT IGNORE INTO t (a) VALUES (?)', [0]);
  igual('INSERT INTO t (a,b) VALUES ($1,$2) ON CONFLICT (a) DO UPDATE SET b=COALESCE(EXCLUDED.b, t.b) RETURNING *',
    'INSERT INTO t (a,b) VALUES (?,?) ON DUPLICATE KEY UPDATE b=COALESCE(VALUES(b), t.b) RETURNING *', [0, 1]);
});

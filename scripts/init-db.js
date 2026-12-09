import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db.js';

const dir = path.dirname(fileURLToPath(import.meta.url));
const sql = fs.readFileSync(path.join(dir, '../db/schema.sql'), 'utf8');

try {
  await pool.query(sql);
  console.log('Tablas creadas / verificadas correctamente.');
} catch (err) {
  console.error('No se pudo crear el esquema:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}

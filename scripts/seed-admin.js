// Guarda (o actualiza) el HASH de la contraseña del administrador en la tabla admin_auth.
// La contraseña se lee de ADMIN_INITIAL_PASSWORD (archivo .env o variable de entorno),
// nunca está escrita en el código ni en el repositorio.
import bcrypt from 'bcryptjs';
import { pool } from '../src/db.js';

const password = process.env.ADMIN_INITIAL_PASSWORD;

try {
  if (!password || password.length < 8) {
    throw new Error('Define ADMIN_INITIAL_PASSWORD (mínimo 8 caracteres) en tu .env');
  }
  const hash = await bcrypt.hash(password, 12);
  await pool.query(
    `INSERT INTO admin_auth (username, password_hash) VALUES ('admin', $1)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = now()`,
    [hash],
  );
  console.log('Administrador guardado en la base de datos (solo el hash).');
  console.log('Ahora puedes borrar ADMIN_INITIAL_PASSWORD del .env.');
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}

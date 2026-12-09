import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { query } from '../db.js';
import { signAdminToken, requireAdmin } from '../middleware/auth.js';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos.' },
});

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const { password } = req.body || {};
    if (typeof password !== 'string' || !password) {
      return res.status(400).json({ error: 'Escribe la contraseña' });
    }
    const { rows } = await query(`SELECT password_hash FROM admin_auth WHERE username = 'admin'`);
    const ok = rows[0] && (await bcrypt.compare(password, rows[0].password_hash));
    if (!ok) return res.status(401).json({ error: 'Contraseña incorrecta' });
    res.json({ token: signAdminToken() });
  } catch (err) {
    next(err);
  }
});

router.post('/change-password', requireAdmin, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres' });
    }
    const { rows } = await query(`SELECT password_hash FROM admin_auth WHERE username = 'admin'`);
    if (!rows[0] || !(await bcrypt.compare(String(currentPassword || ''), rows[0].password_hash))) {
      return res.status(403).json({ error: 'La contraseña actual no es correcta' });
    }
    const hash = await bcrypt.hash(newPassword, 12);
    await query(`UPDATE admin_auth SET password_hash = $1, updated_at = now() WHERE username = 'admin'`, [hash]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;

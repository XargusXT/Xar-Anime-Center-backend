import { Router } from 'express';
import { query } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

const ALLOWED_KEYS = [
  'business_name', 'slogan', 'owner_name', 'about', 'address', 'address_details',
  'maps_url', 'schedule', 'owner_whatsapp', 'instagram', 'facebook', 'telegram',
  'youtube', 'email',
];

router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await query(`SELECT key, value FROM site_settings`);
    res.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
  } catch (err) {
    next(err);
  }
});

router.put('/', requireAdmin, async (req, res, next) => {
  try {
    const body = req.body || {};
    for (const key of ALLOWED_KEYS) {
      if (typeof body[key] !== 'string') continue;
      let value = body[key].trim().slice(0, 500);
      if (key === 'owner_whatsapp') value = value.replace(/\D/g, ''); // solo dígitos
      await query(
        `INSERT INTO site_settings (key, value) VALUES ($1, $2)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [key, value],
      );
    }
    const { rows } = await query(`SELECT key, value FROM site_settings`);
    res.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
  } catch (err) {
    next(err);
  }
});

export default router;

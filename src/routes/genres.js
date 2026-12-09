import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT DISTINCT initcap(g) AS name FROM animes, unnest(genres) AS g ORDER BY name`,
    );
    res.json(rows.map((r) => r.name));
  } catch (err) {
    next(err);
  }
});

export default router;

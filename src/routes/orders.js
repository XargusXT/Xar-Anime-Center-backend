import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { pool, query } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { calcPrice } from '../pricing.js';

const router = Router();

const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados pedidos seguidos. Intenta de nuevo en unos minutos.' },
});

// Crea el pedido, calcula el total en el servidor y suma "pedidos" a cada anime
router.post('/', orderLimiter, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const name = String(req.body?.customerName || '').trim().slice(0, 100);
    const phone = String(req.body?.customerPhone || '').trim().slice(0, 30);
    const notes = String(req.body?.notes || '').trim().slice(0, 500);
    const ids = Array.isArray(req.body?.itemIds)
      ? [...new Set(req.body.itemIds.map((n) => Number.parseInt(n, 10)).filter(Number.isInteger))]
      : [];

    if (!name) return res.status(400).json({ error: 'Escribe tu nombre' });
    if (!/^[+\d][\d\s()-]{5,28}$/.test(phone)) {
      return res.status(400).json({ error: 'Escribe un número de teléfono válido' });
    }
    if (ids.length === 0 || ids.length > 100) {
      return res.status(400).json({ error: 'El carrito está vacío' });
    }

    await client.query('BEGIN');
    const { rows } = await client.query(
      `SELECT id, name, episodes FROM animes WHERE id = ANY($1::int[]) ORDER BY lower(name)`,
      [ids],
    );
    if (rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Los animes del carrito ya no están disponibles' });
    }

    const items = rows.map((r) => ({
      id: r.id,
      name: r.name,
      episodes: r.episodes,
      price: calcPrice(r.episodes).total,
    }));
    const total = items.reduce((sum, i) => sum + i.price, 0);

    const inserted = await client.query(
      `INSERT INTO orders (customer_name, customer_phone, notes, items, total_cup)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [name, phone, notes, JSON.stringify(items), total],
    );
    await client.query(
      `UPDATE animes SET request_count = request_count + 1 WHERE id = ANY($1::int[])`,
      [rows.map((r) => r.id)],
    );
    await client.query('COMMIT');

    res.status(201).json({ orderId: inserted.rows[0].id, items, total });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

router.get('/', requireAdmin, async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT id, customer_name, customer_phone, notes, items, total_cup, created_at
       FROM orders ORDER BY created_at DESC LIMIT 200`,
    );
    res.json(
      rows.map((r) => ({
        id: r.id,
        customerName: r.customer_name,
        customerPhone: r.customer_phone,
        notes: r.notes,
        items: r.items,
        total: r.total_cup,
        createdAt: r.created_at,
      })),
    );
  } catch (err) {
    next(err);
  }
});

export default router;

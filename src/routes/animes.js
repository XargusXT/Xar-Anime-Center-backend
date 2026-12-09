import { Router } from 'express';
import multer from 'multer';
import { query } from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { calcPrice } from '../pricing.js';

const router = Router();

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME.includes(file.mimetype)) cb(null, true);
    else cb(new Error('La imagen debe ser JPG, PNG o WEBP'));
  },
});

const LIST_COLUMNS = `id, name, episodes, genres, request_count,
  (image IS NOT NULL) AS has_image,
  extract(epoch FROM updated_at)::bigint AS version`;

function serialize(row) {
  const price = calcPrice(row.episodes);
  return {
    id: row.id,
    name: row.name,
    episodes: row.episodes,
    genres: row.genres,
    requestCount: row.request_count,
    hasImage: row.has_image,
    version: Number(row.version),
    basePrice: price.base,
    discount: price.discount,
    price: price.total,
  };
}

function parseGenres(raw) {
  let list = [];
  if (Array.isArray(raw)) list = raw;
  else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed) ? parsed : [String(parsed)];
    } catch {
      list = raw.split(',');
    }
  }
  const clean = list.map((g) => String(g).trim()).filter(Boolean);
  // Sin duplicados (ignorando mayúsculas)
  const seen = new Set();
  return clean.filter((g) => {
    const k = g.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function validateBody(body) {
  const name = String(body.name || '').trim();
  const episodes = Number.parseInt(body.episodes, 10);
  if (!name) return { error: 'El nombre es obligatorio' };
  if (name.length > 150) return { error: 'El nombre es demasiado largo' };
  if (!Number.isInteger(episodes) || episodes < 1 || episodes > 100000) {
    return { error: 'La cantidad de capítulos debe ser un número mayor que 0' };
  }
  const genres = parseGenres(body.genres);
  if (genres.length === 0) return { error: 'Agrega al menos un género' };
  return { name, episodes, genres };
}

const escapeLike = (s) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

// Lista alfabética con búsqueda y filtro por género
router.get('/', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const genre = String(req.query.genre || '').trim();
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 24, 1), 1000);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

    const where = [];
    const params = [];
    if (search) {
      params.push(`%${escapeLike(search)}%`);
      where.push(`name ILIKE $${params.length}`);
    }
    if (genre) {
      params.push(genre);
      where.push(`EXISTS (SELECT 1 FROM unnest(genres) g WHERE lower(g) = lower($${params.length}))`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const count = await query(`SELECT count(*)::int AS total FROM animes ${whereSql}`, params);
    const { rows } = await query(
      `SELECT ${LIST_COLUMNS} FROM animes ${whereSql}
       ORDER BY lower(name) ASC, id ASC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );
    res.json({ items: rows.map(serialize), total: count.rows[0].total });
  } catch (err) {
    next(err);
  }
});

// Series más pedidas (según pedidos recibidos). Sin pedidos aún: las más recientes.
router.get('/popular', async (_req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT ${LIST_COLUMNS} FROM animes
       ORDER BY request_count DESC, created_at DESC
       LIMIT 8`,
    );
    res.json(rows.map(serialize));
  } catch (err) {
    next(err);
  }
});

router.get('/:id/image', async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.sendStatus(404);
    const { rows } = await query(`SELECT image, image_mime FROM animes WHERE id = $1`, [id]);
    if (!rows[0] || !rows[0].image) return res.sendStatus(404);
    res.set('Content-Type', rows[0].image_mime || 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=604800, immutable'); // la URL cambia con ?v=
    res.send(rows[0].image);
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAdmin, upload.single('image'), async (req, res, next) => {
  try {
    const data = validateBody(req.body);
    if (data.error) return res.status(400).json({ error: data.error });
    const { rows } = await query(
      `INSERT INTO animes (name, episodes, genres, image, image_mime)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING ${LIST_COLUMNS}`,
      [data.name, data.episodes, data.genres, req.file?.buffer ?? null, req.file?.mimetype ?? null],
    );
    res.status(201).json(serialize(rows[0]));
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un anime con ese nombre' });
    next(err);
  }
});

router.put('/:id', requireAdmin, upload.single('image'), async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const data = validateBody(req.body);
    if (data.error) return res.status(400).json({ error: data.error });

    const params = [data.name, data.episodes, data.genres, id];
    let imageSql = '';
    if (req.file) {
      params.push(req.file.buffer, req.file.mimetype);
      imageSql = `, image = $5, image_mime = $6`;
    }
    const { rows } = await query(
      `UPDATE animes SET name = $1, episodes = $2, genres = $3, updated_at = now() ${imageSql}
       WHERE id = $4
       RETURNING ${LIST_COLUMNS}`,
      params,
    );
    if (!rows[0]) return res.status(404).json({ error: 'Anime no encontrado' });
    res.json(serialize(rows[0]));
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Ya existe un anime con ese nombre' });
    next(err);
  }
});

router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const { rowCount } = await query(`DELETE FROM animes WHERE id = $1`, [id]);
    if (!rowCount) return res.status(404).json({ error: 'Anime no encontrado' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;

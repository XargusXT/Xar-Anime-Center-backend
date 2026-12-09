import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import multer from 'multer';
import { config } from './config.js';
import { query } from './db.js';
import authRoutes from './routes/auth.js';
import animeRoutes from './routes/animes.js';
import genreRoutes from './routes/genres.js';
import settingsRoutes from './routes/settings.js';
import orderRoutes from './routes/orders.js';

const app = express();

app.set('trust proxy', 1); // Render/Railway/Fly ponen un proxy delante
// Las imágenes se piden desde otro dominio (el frontend), por eso "cross-origin"
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
      cb(new Error('Origen no permitido por CORS'));
    },
  }),
);
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await query('SELECT 1');
    res.json({ ok: true });
  } catch {
    res.status(500).json({ ok: false });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/animes', animeRoutes);
app.use('/api/genres', genreRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/orders', orderRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'La imagen no puede pesar más de 3 MB' : err.message;
    return res.status(400).json({ error: msg });
  }
  if (err.message === 'La imagen debe ser JPG, PNG o WEBP' || err.message === 'Origen no permitido por CORS') {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(config.port, () => console.log(`API lista en el puerto ${config.port}`));

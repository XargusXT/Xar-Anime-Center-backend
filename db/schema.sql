-- Esquema de Xar Anime Center (PostgreSQL / Neon)

-- Tabla de autenticación del administrador (solo guarda el HASH, nunca la clave)
CREATE TABLE IF NOT EXISTS admin_auth (
  id            SERIAL PRIMARY KEY,
  username      TEXT UNIQUE NOT NULL DEFAULT 'admin',
  password_hash TEXT NOT NULL,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Catálogo de animes. La imagen se guarda en la propia BD (BYTEA) para no
-- depender de un disco local, que en hostings gratuitos se borra al reiniciar.
CREATE TABLE IF NOT EXISTS animes (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  episodes      INTEGER NOT NULL CHECK (episodes > 0),
  genres        TEXT[] NOT NULL DEFAULT '{}',
  image         BYTEA,
  image_mime    TEXT,
  request_count INTEGER NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS animes_name_unique ON animes (lower(name));
CREATE INDEX IF NOT EXISTS animes_genres_gin ON animes USING GIN (genres);
CREATE INDEX IF NOT EXISTS animes_requests_idx ON animes (request_count DESC);

-- Datos editables del negocio (nombre, eslogan, dirección, redes...)
CREATE TABLE IF NOT EXISTS site_settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

INSERT INTO site_settings (key, value) VALUES
  ('business_name',   'Xar Anime Center'),
  ('slogan',          'Tus animes favoritos, completos y listos para ver.'),
  ('owner_name',      ''),
  ('about',           ''),
  ('address',         ''),
  ('address_details', ''),
  ('maps_url',        ''),
  ('schedule',        ''),
  ('owner_whatsapp',  ''),
  ('instagram',       ''),
  ('facebook',        ''),
  ('telegram',        ''),
  ('youtube',         ''),
  ('email',           '')
ON CONFLICT (key) DO NOTHING;

-- Pedidos recibidos desde el carrito
CREATE TABLE IF NOT EXISTS orders (
  id             SERIAL PRIMARY KEY,
  customer_name  TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  notes          TEXT NOT NULL DEFAULT '',
  items          JSONB NOT NULL,
  total_cup      INTEGER NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

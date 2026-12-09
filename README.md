# Xar Anime Center · Backend

API en **Express (JavaScript)** + **PostgreSQL** (pensada para **Neon**).

## Inicio rápido (local)

```bash
npm install
cp .env.example .env        # y completa DATABASE_URL, JWT_SECRET y ADMIN_INITIAL_PASSWORD
npm run db:init             # crea las tablas
npm run db:seed-admin       # guarda el HASH de la contraseña de admin en la tabla admin_auth
npm run dev                 # http://localhost:4000
```

Después de ejecutar `db:seed-admin` puedes borrar `ADMIN_INITIAL_PASSWORD` del `.env`.
La contraseña **no está escrita en el código**: solo existe su hash (bcrypt) en la base de datos.

## Endpoints

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/api/animes?search=&genre=&limit=&offset=` | público (orden alfabético) |
| GET | `/api/animes/popular` | público (más pedidas) |
| GET | `/api/animes/:id/image` | público |
| GET | `/api/genres` | público |
| GET | `/api/settings` | público |
| POST | `/api/orders` | público (registra el pedido y suma "pedidos" a cada anime) |
| POST | `/api/auth/login` | público (limitado a 10 intentos / 15 min) |
| POST / PUT / DELETE | `/api/animes` , `/api/animes/:id` | admin |
| PUT | `/api/settings` | admin |
| GET | `/api/orders` | admin |
| POST | `/api/auth/change-password` | admin |

## Precios (en `src/pricing.js`)
5 CUP por capítulo · más de 200 capítulos: −25 % · más de 1000 capítulos: −45 %.
El total se redondea al CUP entero más cercano. El servidor recalcula siempre el total del pedido.

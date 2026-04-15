# Cuentas por Cobrar (Next.js + Prisma)

Aplicación web con datos en **PostgreSQL** (p. ej. [Neon](https://neon.tech)) y API Routes para clientes, documentos, transacciones, asientos locales y configuración de integración contable.

## Requisitos

- Node.js 20+
- Proyecto en Neon (u otro Postgres) y `DATABASE_URL` en `.env` (copie desde `.env.example`).

Variables típicas:

- `DATABASE_URL` — connection string Postgres (`sslmode=require`).
- `CONTABILIDAD_API_URL` — URL base del API contable.
- `CONTABILIDAD_API_TOKEN` — opcional, si el API exige Bearer.

Si `prisma migrate dev` falla usando el host **pooler**, en el panel de Neon copie también la URL **directa** (sin `-pooler`), añada `DIRECT_URL` en `.env` y en `schema.prisma` la propiedad `directUrl = env("DIRECT_URL")` junto a `url` (ver [Prisma + Neon](https://www.prisma.io/docs/guides/database/neon)).

## Comandos

```bash
cd web
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
```

La app queda en [http://localhost:3001](http://localhost:3001).

## Producción

Use `npm run build` y `npm start`. Configure `DATABASE_URL` (y variables contables) en el entorno del hosting.

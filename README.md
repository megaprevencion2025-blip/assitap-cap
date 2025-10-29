# App Asistencia + Centralizado (Vercel Postgres)

Ahora la app puede trabajar en dos modos:
- **Local (default):** guarda en el navegador (localStorage).
- **Centralizado:** activa el switch en la barra superior y usará **Vercel Postgres** con API serverless.

## Pasos para activar almacenamiento centralizado en Vercel
1) Sube este repo a GitHub y **conéctalo en Vercel**.
2) En Vercel, agrega la integración **Vercel Postgres** al proyecto → esto crea la base y llena `POSTGRES_URL` en los **Environment Variables**.
3) Despliega. La app llamará a `/api/setup.cjs` automáticamente la primera vez (crea tablas).
4) En la UI, activa el **switch** “Centralizado (Vercel Postgres)”.

## Tablas
- `sessions (id uuid, titulo, fecha timestamptz, lugar, facilitador, notas, created_at)`
- `attendees (id uuid, session_id uuid FK, nombre, documento, email, firma base64, created_at)`

## Endpoints (serverless)
- `GET/POST /api/sessions/index.cjs`
- `GET/PUT/DELETE /api/sessions/:id.cjs`
- `POST /api/sessions/:id/attendees.cjs`
- `PUT/DELETE /api/attendees/:id.cjs`
- `GET /api/setup.cjs` (idempotente)

> Nota: Las firmas se guardan como **base64** en la columna `firma`.
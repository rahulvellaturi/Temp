# Architecture
`frontend/` (npm workspace) and `backend/` (Maven project).

## Backend (Java 21 + Spring Boot + PostgreSQL, :5000)
Under `backend/src/main/java/com/assureme/`:
- `web/` REST controllers mounted at `/api/<name>`, `Views` (JSON shapes), error handling
- `security/` JWT sign-in, roles, CORS, rate limit, one-time codes
- `model/` JPA entities, `repository/` Spring Data interfaces
- `config/` settings and the dev-profile demo data

Schema changes go in `backend/src/main/resources/db/migration/` (Flyway). Settings are in
`application.yml`; `application-dev.yml` holds local defaults.

## Frontend (React + TS + Redux + Tailwind, CRACO, :3000)
- `src/App.tsx` routes; `src/pages/{auth,client,admin}`
- `src/components/{common,layout,ui}`; `src/store/slices`
- `src/lib/api.ts` HTTP client; `src/services/portalService.ts` data calls
- `@/` = `src/`

## Run
`npm install`, then `npm run dev` (see README.md). Backend tests: `npm run test:backend`.

## Not connected to outside services
- Uploads go to `uploads/` (set `app.upload-dir`) unless Cloudinary keys are set.
- No payment gateway: payments are recorded, never charged.
- No e-mail provider: reset links are logged when `app.log-reset-links` is true (dev only).

# Architecture
npm workspaces: `frontend/`, `backend/`.

## Backend (Express + Prisma + PostgreSQL, :5000)
- `src/server.ts` entry; `src/routes/*` mounted at `/api/<name>`
- `src/config/` database, passport; `src/middleware/` auth, errors, logging
- `prisma/schema.prisma`, `seed.ts`, `demoUsers.ts`

## Frontend (React + TS + Redux + Tailwind, CRACO, :3000)
- `src/App.tsx` routes; `src/pages/{auth,client,admin}`
- `src/components/{common,layout,ui}`; `src/store/slices`
- `src/lib/api.ts` HTTP client; `src/services/*Mock*` sample data
- `@/` = `src/`

## Run
`npm install` → PostgreSQL per `backend/.env` → in `backend`: `npx prisma db push`, `npx ts-node prisma/seed.ts` → `npm run dev`

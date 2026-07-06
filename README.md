# NoteFlow

NoteFlow is a full-stack, responsive notes workspace inspired by modern productivity
applications. It combines a React interface and rich-text editor with a secure Express API and
PostgreSQL persistence.

## Features

- Account registration, login, logout, protected routes, and HTTP-only database sessions
- Rich-text notes with headings, lists, code blocks, links, categories, and tags
- Pinning, full-text search, recent notes, autosave, and responsive layouts
- Soft-delete trash with restore, permanent deletion, and empty-trash actions
- User-specific dark/light theme, accent color, and deletion preferences
- Strict ownership checks: every API query is scoped to the signed-in user

## Tech stack

- React 19, TypeScript, Vite, React Router, Tiptap
- Express 5, Zod, bcrypt
- PostgreSQL, Prisma ORM
- Vitest, Testing Library, Supertest, Playwright
- ESLint and Prettier

## Requirements

- Node.js 22 or newer
- npm 10 or newer
- PostgreSQL 15 or newer running locally

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` and update the PostgreSQL credentials:

   ```env
   DATABASE_URL="jdbc:postgresql://localhost:5432/noteflow"
   DATABASE_USERNAME="postgres"
   DATABASE_PASSWORD="your_password"

   TEST_DATABASE_URL="jdbc:postgresql://localhost:5432/noteflow_test"
   TEST_DATABASE_USERNAME="postgres"
   TEST_DATABASE_PASSWORD="your_password"
   PORT=3001
   CLIENT_ORIGIN="http://localhost:5173"
   ```

3. Create the databases in PostgreSQL:

   ```sql
   CREATE DATABASE noteflow;
   CREATE DATABASE noteflow_test;
   ```

4. Generate the Prisma client and apply migrations:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

5. Optionally seed a demo account:

   ```bash
   npm run db:seed
   ```

   Demo credentials: `demo@noteflow.app` / `Demo1234!`

6. Start the API and web application:

   ```bash
   npm run dev
   ```

   Open [http://localhost:5173](http://localhost:5173). The API listens on
   `http://localhost:3001` and is proxied by Vite during development.

## Commands

| Command                | Purpose                                             |
| ---------------------- | --------------------------------------------------- |
| `npm run dev`          | Start the frontend and API in watch mode            |
| `npm run build`        | Type-check and create the production frontend build |
| `npm run lint`         | Run ESLint                                          |
| `npm run format`       | Format the repository with Prettier                 |
| `npm run format:check` | Verify formatting without changing files            |
| `npm test`             | Run unit tests and API integration tests            |
| `npm run test:e2e`     | Run browser end-to-end tests                        |
| `npm run db:migrate`   | Create/apply a development migration                |
| `npm run db:seed`      | Create the demo account and sample note             |
| `npm run db:studio`    | Inspect PostgreSQL data with Prisma Studio          |

API integration tests are automatically skipped unless `TEST_DATABASE_URL` is present. They
never use `DATABASE_URL` and clean up the test user after completion. For E2E tests, apply the
schema to the configured development database and install Chromium once with
`npx playwright install chromium`.

## Architecture

- `src/` contains the React application, feature pages, shared UI, contexts, hooks, and API client.
- `api/` contains the Express application, authentication middleware, validation, and REST API.
- `database/` contains the PostgreSQL schema, migration, and repeatable seed.
- `tests/e2e/` contains browser-level acceptance tests.

The server stores only SHA-256 hashes of random session tokens; the original token is held in an
HTTP-only, same-site cookie. Passwords are hashed with bcrypt. Notes store Tiptap documents in
PostgreSQL `JSONB` plus a plain-text projection used for search and card previews.

## Production notes

Build the frontend with `npm run build`, serve `dist/` from your web host, run the API using
`tsx api/index.ts` or compile it with your deployment tool, and set `NODE_ENV=production`.
Use HTTPS so secure session cookies can be enabled. Run `prisma migrate deploy` during deployment.

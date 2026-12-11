# ProjectFlow — Project Management App

A full-stack project management application inspired by Trello and Linear. ProjectFlow helps people organize projects, collaborate with teammates, and track tasks through a simple workflow.

> **Release status:** Version 1.0 is in pre-deployment hardening. Configure production environment variables, apply the security checklist, and run the release checks before making the application publicly available.

## Features

- User registration and login with server-side sessions.
- Project creation, listing, details, editing, and deletion.
- Project membership and role-based permissions (`OWNER`, `ADMIN`, `MEMBER`).
- Task creation, editing, deletion, assignment, priorities, and deadlines.
- Task workflow: `TODO`, `IN_PROGRESS`, and `DONE`.
- Task search, filtering, sorting, and pagination.
- Dashboard with project and task summaries, upcoming work, and recent projects.

## Technology stack

| Area             | Technology                                        |
| ---------------- | ------------------------------------------------- |
| Frontend         | React, Vite, React Router                         |
| Backend          | Node.js, Express                                  |
| Database         | PostgreSQL                                        |
| ORM              | Prisma                                            |
| Validation       | Zod                                               |
| Password hashing | Argon2id (`argon2`)                               |
| Authentication   | `express-session` with a PostgreSQL session store |
| Language         | JavaScript (ES modules)                           |

## Repository structure

```text
project-management-app/
├── client/                 # React + Vite frontend
│   └── src/
│       ├── api/            # Centralized API requests
│       ├── components/     # Shared layout and route components
│       ├── context/        # Authentication context
│       └── pages/          # Dashboard, projects, tasks, team
├── server/                 # Express API
│   ├── prisma/             # Prisma schema and migrations
│   └── src/
│       ├── controllers/
│       ├── lib/            # Prisma and session setup
│       ├── middleware/
│       ├── routes/
│       └── validators/
├── .gitignore
└── README.md
```

## Requirements

- Node.js 24 LTS or a newer supported LTS release.
- npm.
- PostgreSQL.

Use the same Node.js major version locally, in CI, and in production where possible. Keep `package-lock.json` committed and use `npm ci` for repeatable installs.

## Local development setup

### 1. Clone the repository

```bash
git clone https://github.com/ArshiaDeldar/project-management-app.git
cd project-management-app
```

### 2. Configure the backend

```bash
cd server
npm ci
```

Copy `server/.env.example` to `server/.env` and set the values for your local PostgreSQL database:

```env
PORT=3000
CLIENT_URL=http://localhost:5173
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/project_management_app?schema=public"
SESSION_SECRET="replace-with-a-long-random-secret"
```

Generate a local session secret with Node.js:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Create an empty PostgreSQL database named `project_management_app`, then generate the Prisma Client and apply the existing development migrations:

```bash
npx prisma generate
npx prisma migrate dev
```

Start the backend:

```bash
npm run dev
```

The API runs at `http://localhost:3000` by default.

### 3. Configure the frontend

Open a second terminal:

```bash
cd client
npm ci
```

Copy `client/.env.example` to `client/.env` and configure the API base URL:

```env
VITE_API_URL=http://localhost:3000/api
```

Start Vite:

```bash
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

## Useful commands

### Frontend (`client/`)

```bash
npm run dev       # Start Vite development server
npm run lint      # Run ESLint
npm run build     # Create the production frontend build
npm run preview   # Preview the production build locally
```

### Backend (`server/`)

```bash
npm run dev                  # Start Express with nodemon
npm start                    # Start Express
npx prisma generate          # Generate Prisma Client
npx prisma validate          # Validate the Prisma schema
npx prisma migrate dev       # Apply development migrations
npx prisma migrate deploy    # Apply pending production migrations
npx prisma studio            # Open Prisma Studio
```

## Authentication and permissions

Passwords are stored as Argon2id hashes, not plaintext. The browser receives a session cookie while session data is stored server-side in PostgreSQL. Protected API routes identify the user from the session, and project/task controllers enforce membership and role checks on the server.

Project roles:

- **OWNER:** Full project control, including project deletion and role management.
- **ADMIN:** Can manage project information and team membership, subject to the owner-only restrictions.
- **MEMBER:** Can collaborate on project tasks but cannot administer project membership or delete the project.

Frontend visibility rules are for user experience only. The Express API is the authority for authentication and authorization.

## Production deployment notes

Do not deploy using development settings. Before release:

1. Use HTTPS for both the frontend and API.
2. Set `NODE_ENV=production` and configure `PORT`, `DATABASE_URL`, `SESSION_SECRET`, and the exact frontend origin in `CLIENT_URL`.
3. Use a strong, unique session secret stored in the hosting provider's secret manager. Never commit `.env` files or secrets.
4. Configure Express `trust proxy` to match the actual number and behavior of trusted reverse proxies when TLS is terminated upstream. Do not blindly trust every forwarded header.
5. Generate Prisma Client during the backend build and run `npx prisma migrate deploy` as a release/pre-deploy step. Do not run `migrate dev` against production.
6. Keep the frontend and API on the same site (for example, `app.example.com` and `api.example.com`) where practical, and configure CORS and cookie settings for the actual deployment domains.
7. Add rate limiting to registration and login, CSRF protection for cookie-authenticated state-changing requests, Helmet/security headers, and a production readiness check.
8. Run dependency audits, frontend lint/build, schema validation, and automated backend tests before each release.
9. Configure database backups and verify that a restore is possible.

The production security and deployment steps above must be completed and verified for the chosen hosting platform before treating this application as production-ready.

## API overview

The API is mounted under `/api`.

| Area            | Typical routes                                              |
| --------------- | ----------------------------------------------------------- |
| Authentication  | `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/me` |
| Projects        | `/projects`, `/projects/:projectId`                         |
| Project members | `/projects/:projectId/members`                              |
| Project tasks   | `/projects/:projectId/tasks`                                |
| Dashboard       | `/dashboard`                                                |
| Health          | `/health`                                                   |

All project and task operations require an authenticated session and are scoped to project membership.

## License

No license has been specified yet. Add a license file if you intend to grant others permission to use, modify, and redistribute this project.

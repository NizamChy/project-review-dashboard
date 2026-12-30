# Project Review

[![CI](https://github.com/NizamChy/project-review-dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/NizamChy/project-review-dashboard/actions/workflows/ci.yml)

Students hand in a project. A mentor reviews it and leaves a note.

**[Live site](https://project-review-dashboard-eosin.vercel.app)** (the server sleeps when nobody uses it, so the first login can take a minute)

To see the mentor's side, choose "Open the mentor's desk" on the login page.

## Features

**Students**

- Create an account and hand in a repository from GitHub, GitLab or Bitbucket.
- See the status and the mentor's note for each project.
- Hand in a rejected project again after changing it.

**Mentors**

- A queue of waiting projects, longest waiting first. The next one opens after each review.
- Approve, or reject with a note.
- Lists of approved and rejected projects, with counts.

**Safety**

- A repository can be handed in once, however its link is written. The database enforces it.
- Two mentors cannot both decide on the same project.
- Mentors see a student's name but not their email.
- Logins and submissions are limited per visitor.

## Tech stack

| Part     | Made with                                     | Hosted on |
| -------- | --------------------------------------------- | --------- |
| Website  | Next.js, React, TypeScript, Tailwind CSS      | Vercel    |
| API      | Express, TypeScript, Prisma, Zod, JWT, bcrypt | Render    |
| Database | PostgreSQL                                    | Neon      |

Tested with Vitest and Supertest.

## Getting started

You need Node.js 22 and Docker (or your own PostgreSQL).

```bash
git clone https://github.com/NizamChy/project-review-dashboard.git
cd project-review-dashboard
npm install
docker compose up -d postgres
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Set your own `JWT_SECRET` in `apps/api/.env`, then create the tables and the mentor account:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

The website opens at `http://localhost:3000` and the API at `http://localhost:4000/api/health`.

Keep `DATABASE_URL` in `apps/api/.env` pointed at a database on your own computer. The migrate and seed commands change whatever it points to.

## Settings

| File                  | Name                                          | What it is                                                  |
| --------------------- | --------------------------------------------- | ----------------------------------------------------------- |
| `apps/api/.env`       | `DATABASE_URL`                                | Address of the PostgreSQL database                          |
|                       | `JWT_SECRET`                                  | Signs the logins, at least 32 characters                    |
|                       | `JWT_EXPIRES_IN`                              | How long a login lasts, such as `1d`                        |
|                       | `PORT`                                        | Port of the API, 4000 if left out                           |
|                       | `WEB_ORIGIN`                                  | Address of the website that may use the API                 |
|                       | `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | The mentor account that `db:seed` creates                   |
| `apps/web/.env.local` | `NEXT_PUBLIC_API_URL`                         | Address of the API, `http://localhost:4000/api` if left out |

## API

Every address starts with `/api`. All but the first three need the header `Authorization: Bearer <token>`.

| Request                      | Who      | What it does                                                   |
| ---------------------------- | -------- | -------------------------------------------------------------- |
| `GET /health`                | Everyone | Tells whether the API is running                               |
| `POST /auth/signup`          | Everyone | Creates a student account                                      |
| `POST /auth/login`           | Everyone | Logs in                                                        |
| `GET /auth/me`               | Users    | Tells who is logged in                                         |
| `POST /projects`             | Students | Hands in a project, or a rejected one again                    |
| `GET /projects/mine`         | Students | Lists their own projects                                       |
| `GET /projects`              | Mentors  | Lists projects, with `status`, `page` and `limit`              |
| `GET /projects/stats`        | Mentors  | Counts projects by status                                      |
| `PATCH /projects/:id/review` | Mentors  | Sets `status` to `APPROVED` or `REJECTED`, with a `reviewNote` |

## Checks

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```

The API tests need PostgreSQL running. They use their own database, `project_review_test`, and empty it. Set `TEST_DATABASE_URL` to use another one; it has to be on your computer and its name has to end in `_test`.

GitHub Actions runs the same checks on every pull request.

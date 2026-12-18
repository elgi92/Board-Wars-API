# BOARD WARS API

Backend API for **Board Wars**, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

- Developer: Luigi Miguel T. Gaspi (elgi92), BSCS [3-2]
- Group and game concept: [Group 11 - Board Wars]

Live API: https://board-wars-api.onrender.com/api/v1

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer | Tool |
|---|---|
| Runtime | Node.js 22 LTS or newer |
| Web framework | Express 5 |
| Database | PostgreSQL 16 or newer |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone [repository-url]
cd [folder-name]
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key | Example | Purpose |
|---|---|---|
| NODE_ENV | development | Which config block to use |
| PORT | 3001 | Port the API listens on (the library assigns the final port at deployment) |
| DB_HOST | 127.0.0.1 | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | your_game_slug | Database name: your game slug, with underscores |
| DB_USER | postgres | Database user |
| DB_PASSWORD | (your own) | Database password. Never commit this. |
| HUB_API_KEY | dev-hub-key | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET | (64 hex chars) | Secret used to sign and verify login JWTs. |
| JWT_EXPIRES_IN | 1h | Lifetime of issued login JWTs. |
| CORS_ORIGINS | http://localhost:5173 | Comma-separated allowed browser origins for CORS. |

## Endpoints (Hub Contract v1.3)

Base URL: `http://localhost:3001/api/v1`

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | /health | Is the API up and can it reach the database? | 200 (503 when the database is down) |
| GET | /game-info | Slug, name, group, developer, description, player limits, version | 200 |
| GET | /openapi.json | Machine-readable OpenAPI 3 specification | 200 |
| GET | /docs/ | Interactive Swagger UI documentation | 200 |
| GET | /results | Finished games, every player, and the top 3. Needs the `X-Hub-Key` header. Optional `?since=` | 200 (401 without the key) |
| POST | /auth/register | Create a PLAYER account with a school ID, name, email and password | 201 |
| POST | /auth/login | Exchange a school ID and password for a JWT | 200 (401 for invalid credentials) |
| GET | /auth/me | Read the currently authenticated account | 200 (401 without a valid JWT) |
| GET | /users | List user accounts with optional `?school_id=` and `?role=` filters | 200 (ADMIN) |
| PATCH | /users/{id}/role | Promote or update a user account role (`PLAYER`, `HOST`, `ADMIN`) | 200 (ADMIN) |
| GET | /question-sets | List the signed-in host's question sets (paginated, filterable, sortable) | 200 (HOST or ADMIN) |
| GET | /question-sets/{id} | Read one question set owned by the host | 200 (HOST or ADMIN) |
| POST | /question-sets | Create a question set for the signed-in host | 201 (HOST or ADMIN) |
| PATCH | /question-sets/{id} | Update an owned question set | 200 (HOST or ADMIN) |
| POST | /question-sets/{id}/cover | Upload a PNG or JPEG cover image (max 1 MB) | 200 (HOST or ADMIN) |
| DELETE | /question-sets/{id} | Delete an owned question set | 204 (HOST or ADMIN) |
| GET | /question-sets/{id}/questions | List questions and choices in an owned set (paginated) | 200 (HOST or ADMIN) |
| GET | /question-sets/{id}/questions/{questionId} | Read one question in an owned set | 200 (HOST or ADMIN) |
| POST | /question-sets/{id}/questions | Add a question and choices to an owned set | 201 (HOST or ADMIN) |
| PATCH | /question-sets/{id}/questions/{questionId} | Update a question and its choices | 200 (HOST or ADMIN) |
| DELETE | /question-sets/{id}/questions/{questionId} | Delete a question | 204 (HOST or ADMIN) |
| POST | /sessions | Start a waiting game for a question set | 201 (HOST or ADMIN) |
| GET | /sessions/{code} | Read a game by its six-digit code | 200 (anyone) |
| PATCH | /sessions/{code} | Change a game from waiting to active or finished | 200 (the game host or ADMIN) |
| POST | /sessions/{code}/next-round | Advance an active game to the next round and question | 200 (the game host or ADMIN) |
| GET | /sessions/{code}/current-question | Read the active round question without the answer key | 200 (any account) |
| POST | /sessions/{code}/answers | Submit an answer choice for the active round | 201 (seated player) |
| POST | /sessions/{code}/moves | Move pawn one tile (`up`, `down`, `left`, `right`) after a correct answer | 200 (seated player) |
| POST | /sessions/{code}/players | Join or rejoin a game | 201 / 200 (any account) |
| GET | /sessions/{code}/players | List player nicknames, board coordinates, and scores (paginated) | 200 (anyone) |

## What "completed" means in my game

A player is considered to have completed Board Wars when their pawn
reaches the opposing edge of the 15 × 15 board. This is recorded in
the database by setting `finished` to `TRUE` and saving `finished_at`.
Players who do not reach the opposing edge before the game ends are
included in the results with `completed` set to `false`.

## Tables

1. `users` — Stores user accounts, school IDs, names, emails, and roles.
2. `question_sets` — Stores question-set information and the host who created it.
3. `questions` — Stores questions, question types, correct answer indexes, and time limits.
4. `choices` — Stores the answer choices for each question.
5. `game_sessions` — Stores game sessions, join codes, status, current round, and winning team.
6. `seat` — Links a user account to a game session and prevents duplicate seats.
7. `session_players` — Stores player nicknames, Red or Blue team assignment, pawn positions, answer counts, and finish status.
8. `answers` — Stores submitted answers, selected choices, correctness, and submission timestamps.

## Database scripts

| Command | What it does |
|---|---|
| npm run db:migrate | Runs migrations that have not run yet |
| npm run db:migrate:status | Lists every migration as up or down |
| npm run db:seed | Loads the seed data |
| npm run db:check | Counts the rows in every table |
| npm run db:reset | Empties the database, rebuilds every table and reloads the seed data |
| npm test | Runs Jest unit and Supertest API tests against `<DB_NAME>_test` |
| npm run test:coverage | Runs Jest tests and prints the coverage summary |
| npm run check | Runs the same automatic check that GitHub runs after every push |

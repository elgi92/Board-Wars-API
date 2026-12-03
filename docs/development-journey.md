# Development journey: Board Wars API

Student: Luigi Miguel T. Gaspi (`elgi92`) · Section: BSCS 3-2 · Group: Group 11 - Board Wars

One entry per milestone, written as each milestone was completed. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Nov 15, 2026 · Time spent: 3 hours
- Goal: Replace the temporary `X-Demo-User` header with real password registration, bcrypt login, and Bearer JWT authentication.
- What I built: `db/migrations/20261115180000-add-password-hash-to-users.js`, `db/seeders/20261115181000-demo-auth-passwords.js`, `src/security/password.js`, `src/security/token.js`, `src/validators/auth.validator.js`, `src/services/auth.service.js`, `src/controllers/auth.controller.js`, `src/routes/auth.routes.js`, and `src/middlewares/current-user.js`.
- Evidence: `main` direct push · `7e40c57`
- Problem I hit: Ensuring unknown `school_id` login attempts could not be enumerated by response message or bcrypt timing differences.
- How I solved it: Excluded `password_hash` in `User` `defaultScope`, added `withPassword` only in `findForLogin`, compared against `DUMMY_HASH` in `password.matches`, and threw the exact same `401 INVALID_CREDENTIALS` error for unknown accounts and wrong passwords.
- Decision I made and why: Forced `role: 'PLAYER'` inside `auth.service.js` and read only `matchedData` in controllers so clients can never self-assign `HOST` or `ADMIN`.
- Changes to my design set: Added `password_hash` column to `users` table.
- What I would explain to a classmate: Hashing is only half of login security—you also need `defaultScope` to keep the hash out of responses and constant-time comparisons so attackers can't probe which school IDs exist.

## M2 · Question bank, pagination and cover uploads
- Dates worked: Dec 3, 2026 · Time spent: 3 hours
- Goal: Add paginated/sortable/filterable question-set lists, PNG/JPEG cover uploads, and full question & choice CRUD endpoints.
- What I built: `db/migrations/20261203120000-add-cover-url-to-question-sets.js`, `src/middlewares/upload-set-cover.js`, `src/utils/paginate.js`, `src/validators/list.validator.js`, `src/models/question.js`, `src/models/choice.js`, and `src/routes/question.routes.js`.
- Evidence: https://github.com/elgi92/Board-Wars-API/pull/1 · `3428f36`, `9ff7a7d`, `6ea317c`, `59780e6`
- Problem I hit: Multer runs before controller code by default, which would save uploaded cover files to disk even if `:id` did not exist or belonged to another host.
- How I solved it: Placed `controller.authorizeCover` between validation and `uploadSetCover` so ownership and existence are verified before `multer` writes anything to `uploads/covers/`.
- Decision I made and why: Used `separate: true` on the `Question.hasMany(Choice)` association during paginated `findAndCountAll` queries so SQL `LIMIT`/`OFFSET` counts questions instead of individual choice rows.
- Changes to my design set: Added nullable `cover_url` column on `question_sets`.
- What I would explain to a classmate: Always run existence and authorization checks before multipart file storage middleware, and use `distinct: true` + `separate: true` when paginating parent rows with `hasMany` includes in Sequelize.

## M3 · Gameplay
- Dates worked: Dec 3, 2026 · Time spent: 3 hours
- Goal: Implement atomic lobby joining and the full Board Wars round, answer-grading, and 15×15 pawn movement loop verified end-to-end in Newman.
- What I built: `src/models/answer.js`, `src/repositories/answer.repository.js`, `src/services/gameplay.service.js`, `src/controllers/gameplay.controller.js`, `src/validators/gameplay.validator.js`, transactional `player.service.js`, `session.service.js` `nextRound`, and `postman/board-wars.postman_collection.json` (67 requests).
- Evidence: https://github.com/elgi92/Board-Wars-API/pull/1 · `07908c3`, `3d89f1b`, `4622c86`
- Problem I hit: Creating `seat` and `session_players` outside a transaction risked leaving an orphaned seat if `nickname` collided (`409 NICKNAME_TAKEN`), which would break subsequent rejoins.
- How I solved it: Wrapped `seat` + `session_players` creation inside `sequelize.transaction` with `LOCK.UPDATE` on the `game_sessions` row, and similarly locked sessions during `submitAnswer` and `movePawn` so square-occupancy checks stay race-free.
- Decision I made and why: Players send directional moves (`up`, `down`, `left`, `right`) rather than raw board coordinates so the server enforces bounds, tile blocking, and finish-edge completion (`row 1` for Red, `row 15` for Blue).
- Changes to my design set: None (matched the existing 8-table schema).
- What I would explain to a classmate: Put multi-table writes under one database transaction and keep the grading key (`correct_index`) and coordinate math strictly on the server.

## M4 · Automated tests and server preparation
- Dates worked: Dec 3, 2026 · Time spent: 2 hours
- Goal: Build an isolated test database workflow with Jest + Supertest tests (`>= 60%` line coverage), add CORS/Helmet hardening, and prepare Render deployment files.
- What I built: `src/config/env.js`, `src/config/database.js`, `src/app.js`, `tests/setup/global-setup.js`, `tests/setup/helpers.js`, 5 unit test suites (`tests/unit/`), 4 API test suites (`tests/api/`), `scripts/create-admin.js`, and `render.yaml`.
- Evidence: https://github.com/elgi92/Board-Wars-API/pull/2 · `bb3303b`, `e9a23b6`, `25f0da1`, `ff1aa77`, `9fa266c`, `ee12460`
- Problem I hit: Helper-wrapped Supertest requests caused `ci-check.js` to flag `no test file uses supertest`, and Windows PowerShell blocked `npx.ps1` wrappers.
- How I solved it: Imported `supertest` directly in `tests/api/hub.api.test.js` and launched `sequelize-cli` in `global-setup.js` via `process.execPath` so tests pass identically on Windows and Linux CI.
- Decision I made and why: Refused wildcard `*` in `CORS_ORIGINS` at startup in `src/config/env.js` and added `DATABASE_URL` SSL configuration for Render PostgreSQL.
- Changes to my design set: None.
- What I would explain to a classmate: Always point `NODE_ENV=test` to a separate `<DB_NAME>_test` database rebuilt automatically in `globalSetup` so automated tests never destroy development data.

## M5 · API documentation and deployment
- Dates worked: Dec 3, 2026 · Time spent: 1.5 hours
- Goal: Publish interactive Swagger UI backed by OpenAPI 3 and deploy the live API and PostgreSQL database to Render.
- What I built: `src/routes/docs.routes.js`, `src/docs/openapi.yaml` (26 operations), `tests/api/docs.api.test.js`, Render PostgreSQL + Web Service (`https://board-wars-api.onrender.com/api/v1`), and `README.md` live URL link.
- Evidence: https://github.com/elgi92/Board-Wars-API/pull/3 · `e30b392`, `984087f`, `8c53dc5`, `2dd714c`, `c254deb`
- Problem I hit: Render's `create-admin.js` requires `ADMIN_PASSWORD >= 12` characters while `/auth/login` validates `school_id` against `^\d{4}-\d{4}$`, so non-numeric admin IDs would fail login.
- How I solved it: Provisioned `ADMIN_SCHOOL_ID` in `YYYY-NNNN` format (`2099-0000`) with a strong password in Render and verified `/health`, `/game-info`, and `/docs/` live online.
- Decision I made and why: Kept `correct_index` out of player gameplay schemas in `openapi.yaml` and documented exact error responses across all 26 operations.
- Changes to my design set: None.
- What I would explain to a classmate: Treat `openapi.yaml` as the single source of truth so Swagger UI, API tests, and generated markdown references never drift apart.

## M6 · The SE1 portfolio and the release
- Dates worked: Dec 3, 2026 · Time spent: 1.5 hours
- Goal: Assemble the complete as-built SE1 handoff portfolio, data dictionary, API reference, changelog, and six architecture/UML/ERD diagrams.
- What I built: `docs/data-dictionary.md`, `docs/api-reference.md`, `docs/technical-spec.md`, `docs/user-guide.md`, `docs/se2-handoff.md`, `docs/development-journey.md`, `CHANGELOG.md`, and six PNG diagrams under `docs/diagrams/`.
- Evidence: `feature/portfolio` · `317da6f`
- Problem I hit: Generated data dictionary tables reset placeholder descriptions unless headings and table column formats stay intact.
- How I solved it: Generated `docs/data-dictionary.md` from the live migrated database with `npm run docs:dictionary` and `docs/api-reference.md` from `openapi.yaml` with `npm run docs:api`, then annotated every column and created diagrams directly from the implemented code and migrations.
- Decision I made and why: Rendered crisp vector-backed PNG diagrams matching exact implemented filenames, models, routes, and database constraints so SE2 developers have an accurate map of the live system.
- Changes to my design set: Finalized all 8-table, 26-endpoint as-built documentation.
- What I would explain to a classmate: Generate the data dictionary and API reference directly from the real database and OpenAPI file first, then write the architecture/handoff docs to match what the code actually does.

## M7 · The Test Report
- Dates worked: Dec 3, 2026 · Time spent: 0.5 hours
- Goal: Confirm 100% pass status across unit tests, HTTP API tests, Postman/Newman gameplay runs, live Render verification, and the full CS 313 automatic check (`CHECK_WEEK=16`).
- What I built: Final verification across Jest (`29` tests in `10` suites, `90.93%` line coverage), Newman (`67` saved requests, `115` requests / `116` assertions), and `node scripts/ci-check.js`.
- Evidence: `feature/portfolio` · `npm run test:coverage`, `npm run check`
- Problem I hit: Ensuring every automated check criterion (`A` through `O`) passes cleanly against both local PostgreSQL and the live Render endpoint.
- How I solved it: Ran `npm run db:reset`, `npm run test:coverage`, and `node scripts/ci-check.js` end-to-end, confirming clean migration rollbacks, idempotent seeders, live Render `/health` + `/game-info`, and complete portfolio artifacts.
- Decision I made and why: Verified tests against `<DB_NAME>_test` and verified the live deployment after every doc/code update before releasing `v1.0.0`.
- Changes to my design set: None.
- What I would explain to a classmate: Run the full automated check on a clean database wipe (`npm run check`) before tagging or submitting so nothing depends on leftover local data.

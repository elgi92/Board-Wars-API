# Technical specification: Board Wars API

Version 1.0.0, SE1 final build. Developer: Luigi Miguel T. Gaspi (`elgi92`), BSCS 3-2. Group: Group 11 - Board Wars.

## 1. Purpose and scope

**Board Wars** is a multiplayer quiz-strategy tournament API built for the SorSU Bulan Campus library. Up to 30 players join a 6-digit game session as `RED` (starting on row 15) or `BLUE` (starting on row 1), answer quiz questions to earn one-tile orthogonal movements across a 15×15 grid, strategically block opposing pawns from occupying shared squares, and race to reach the opposing edge (`row 1` for Red, `row 15` for Blue). Hosts manage question sets, questions, cover images, and match rounds; the Library Game Hub reads completed game results through the shared Hub Contract v1.3.

**SE1 covers** the PostgreSQL schema, seed data, REST API (`28` documented endpoints), JWT authentication, admin role management (`GET /users`, `PATCH /users/{id}/role`), image uploads, gameplay trust boundary, OpenAPI 3 specification, automated unit/HTTP test suite, and live Render deployment (`https://board-wars-api.onrender.com/api/v1`). **SE2 will add** the browser client UI (host dashboard, player board view, real-time/polling round sync, and admin management screens).

## 2. Architecture

![Architecture](diagrams/architecture.png)

Every HTTP request enters `src/app.js` through `helmet()` security headers, strict `cors()` origin checking, `morgan` logging (outside tests), `express.json()`, and static `/uploads` serving before reaching `/api/v1` (`src/routes/index.js`). Open endpoints (`/health`, `/game-info`, `/openapi.json`, `/docs`) run first; `currentUser` then parses any Bearer JWT and loads the live user record from PostgreSQL; route guards (`requireUser(...)` or `hubKey`) authorize the caller, `express-validator` + `validate` reject malformed input with `400`, controllers extract `matchedData` and invoke services, services enforce business rules and transactions, repositories execute Sequelize/SQL calls, and `notFound` / `errorHandler` serialize every failure into `{ "error": { "code", "message" } }`.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | Map URL paths and attach auth, upload, and validation middleware | Query the database or hold business rules |
| Validators | `src/validators` | Whitelist and sanitize request params, query parameters, and JSON bodies | Perform DB lookups or return HTTP responses directly |
| Controllers | `src/controllers` | Read `matchedData(req)`, invoke one service method, and send status/JSON | Trust raw `req.body` or call Sequelize models directly |
| Services | `src/services` | Enforce ownership, game state transitions, transactions, and trust boundaries | Reference `req`/`res` or write raw SQL |
| Repositories | `src/repositories` | Encapsulate Sequelize models and raw Hub SQL queries | Throw HTTP status codes or make authorization decisions |
| Models | `src/models` | Define Sequelize table mappings, associations, and `defaultScope` projections | Bypass migrations or hold request logic |

## 3. Data

Board Wars uses **8 PostgreSQL tables** managed by 10 Sequelize migrations. Full column types, nullability, defaults, and descriptions are maintained in [data-dictionary.md](data-dictionary.md).

![ERD](diagrams/erd.png)

Database constraints enforce data integrity independently of application code, and `src/errors/constraint-map.js` translates constraint violations into deterministic `409` JSON error codes:

| Database constraint | Rule enforced | Mapped error code |
|---|---|---|
| `uq_users_school_id` | Unique `users.school_id` | `409 SCHOOL_ID_TAKEN` |
| `uq_users_email` | Unique `users.email` | `409 EMAIL_TAKEN` |
| `uq_seat_game_user` | One seat per account per session (`seat(game, user_id)`) | Handled idempotently as rejoin |
| `uq_session_players_nickname` | Unique nickname per session | `409 NICKNAME_TAKEN` |
| `uq_session_players_position` | One pawn per `(session_id, row_position, column_position)` | `409 SQUARE_OCCUPIED` |
| `uq_questions_set_order` | Unique `order_index` within each question set | `409 QUESTION_ORDER_TAKEN` |
| `uq_choices_question_index` | Unique `choice_index` per question | `409 CHOICE_INDEX_TAKEN` |
| `uq_answers_player_round` | One submitted answer per player per round | `409 ALREADY_ANSWERED` |
| `game_sessions_question_set_id_fkey` | Prevent deleting a question set referenced by a session | `409 QUESTION_SET_IN_USE` |
| `fk_answers_choice_question` | Composite FK verifying `(choice_id, question_id)` match `choices` | `409 QUESTION_IN_USE` |
| `ck_session_players_finish_state` | `finished = TRUE` requires non-null `finished_at` (and vice versa) | Enforced by SQL `CHECK` |

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | Hashed with `bcryptjs` (`10` salt rounds) in `src/security/password.js`; `User` `defaultScope` excludes `password_hash` everywhere except `findForLogin`. Unknown `school_id` logins compare against a dummy hash so timing reveals nothing, and wrong password / unknown ID return identical `401 INVALID_CREDENTIALS`. |
| Login and tokens | Signed HS256 JWTs (`JWT_SECRET`, `JWT_EXPIRES_IN=1h`) storing only `sub` (`user_id`) and `role`. `currentUser` re-reads the user from PostgreSQL on each request so changed roles or removed accounts apply immediately. |
| Roles | Public registration (`POST /auth/register`) hardcodes `role: 'PLAYER'` and ignores client-supplied `role` via `matchedData`. Host routes require `requireUser('HOST', 'ADMIN')` plus ownership checks; the first `ADMIN` is provisioned via `scripts/create-admin.js` using Render env vars, and `ADMIN`s promote accounts via `GET /users` and `PATCH /users/{id}/role`. |
| Input | Every endpoint validates params, queries, and bodies with `express-validator`, uses explicit allowlists for `?sort` (`list.validator.js`), and filters multipart uploads via `multer` (`image/png` or `image/jpeg`, `<= 1 MB`, server UUID filenames in `uploads/covers/`). |
| Game trust boundary | The server never sends `correct_index` in `GET /sessions/:code/current-question`, computes `is_correct` and `movement_available` inside locked DB transactions (`POST /answers`), computes orthogonal coordinates and checks square occupancy (`POST /moves`), and determines `finished`/`winner_team`. |
| Browsers (CORS) | `helmet()` sets security headers (`crossOriginResourcePolicy: 'cross-origin'` for `/uploads`), and `cors()` only echoes origins explicitly listed in `CORS_ORIGINS` (startup throws if `*` is used or `CORS_ORIGINS` is empty). |
| The Hub | `GET /api/v1/results` is guarded by `src/middlewares/hub-key.js`, comparing `X-Hub-Key` against `HUB_API_KEY` using `crypto.timingSafeEqual`. |

## 5. Quality

- **Automated Jest + Supertest suite (`npm test`)**: **38 tests across 14 test files** (8 repository-mocked unit suites using `jest.mock` and 6 Supertest HTTP suites running against `<DB_NAME>_test`), achieving **96.04% line coverage** (`849/884` lines, `95.05%` statements).
- **Postman / Newman end-to-end collection**: `postman/board-wars.postman_collection.json` holds **81 saved requests** executing **121 HTTP requests and 122 assertions (0 failed)** on a freshly reset database, including a complete 14-round playthrough verified in `GET /api/v1/results`.
- **Automatic check (`npm run check`)**: Verifies repository hygiene, migrations up/undo/up, idempotent seeding, Hub Contract endpoints, auth/JWT security, Postman playthrough, Jest coverage, CORS, OpenAPI/Swagger UI, live Render deployment, and the Week 16 portfolio.

## 6. Deployment

- **Platform**: Render free-tier Web Service (`board-wars-api`) paired with Render managed PostgreSQL (`board-wars-db`) defined in `render.yaml`.
- **Start command**: `npm run start:render` (`npx sequelize-cli db:migrate && node scripts/create-admin.js && node src/server.js`), connecting via `DATABASE_URL` with TLS (`ssl: { require: true, rejectUnauthorized: false }` in production).
- **Live base URL**: `https://board-wars-api.onrender.com/api/v1` (Swagger UI at `/api/v1/docs/`).
- **Free-plan limits**: Render spins down idle free web services after ~15 minutes of inactivity (causing up to ~50s cold-start delay on the first request), and free instances use ephemeral local storage (files in `uploads/covers/` do not persist across redeploys or restarts).

## 7. Decisions and their reasons

| Decision | Reason | Alternative not taken |
|---|---|---|
| Row-level `SELECT ... FOR UPDATE` transactions on `seat` + `session_players` joining and pawn movement | Prevents orphaned `seat` rows when a nickname collides (`409 NICKNAME_TAKEN`) and prevents two pawns racing onto the same tile or seat number | Non-transactional sequential inserts or optimistic retries without row locks |
| Server-side direction commands (`up`, `down`, `left`, `right`) on `POST /sessions/:code/moves` | Keeps the 15×15 coordinate rules, bounds checks, and blocking enforcement inside the backend trust boundary | Letting clients send raw `row_position` and `column_position` coordinates |
| Dedicated `seat` table with `UNIQUE (game, user_id)` and composite FK from `session_players` | Enforces idempotent rejoining and referential seat integrity directly in PostgreSQL without application race conditions | Storing `user_id` directly on `session_players` without a separate seat constraint table |
| Separate `questions` and `choices` tables with composite FK `(choice_id, question_id)` from `answers` | Guarantees a player can only submit a `choice_id` belonging to the exact active `question_id` even at the SQL layer | Storing choices as a JSON array inside `questions` |

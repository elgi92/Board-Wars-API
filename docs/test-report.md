# CS 313 Software Engineering 1 · Weeks 12 to 18 · Individual
## Test Report: Proving My API Works

---

## 1 · Build information

| Field | Value | Field | Value |
|---|---|---|---|
| **Student** | Luigi Miguel T. Gaspi | **Section** | BSCS 3-2 |
| **Group and game** | Group 11 (3-2) — Board Wars | **GitHub username** | `elgi92` |
| **Repository** | https://github.com/elgi92/Board-Wars-API | | |
| **Release tested** | `v1.0.0` (per `package.json`) | **Commit tested** | `3ef535a` |
| **Live API** | https://board-wars-api.onrender.com/api/v1 | | |
| **Dates tested** | 2026-12-03 to 2026-12-18 | **Node / PostgreSQL** | `v24.22.0` / `psql (PostgreSQL) 18.6` |

---

## 2 · Test plan

### 2.1 Scope

This test effort verified every backend module in the Board Wars API: accounts, JWT authentication, and admin role management (`/auth/register`, `/auth/login`, `/auth/me`, `/users`, `/users/{id}/role`), host question-bank CRUD with pagination/sorting/filtering and PNG/JPEG cover image uploads (`/question-sets`, `/question-sets/{id}/questions`), lobby session management with transactional balanced Red vs Blue seeding (`/sessions`, `/sessions/{code}/players`), server-authoritative 15×15 board gameplay (`/current-question`, `/answers`, `/moves`, `/next-round`), and Hub Contract v1.3 endpoints (`/health`, `/game-info`, `/results`, `/openapi.json`, `/docs/`), along with CORS, Helmet, input validation, PostgreSQL constraint mapping, and the full live Render smoke test. Not tested: load or concurrency stress testing under 30 simultaneous players and the SE2 browser frontend (not built in SE1).

### 2.2 Tools and environments

| # | Tool | Version | Environment | Used for |
|---|---|---|---|---|
| 1 | Postman (manual) | Desktop (`postman.exe`) | `localhost`, own database (`board_wars`) | Each endpoint and rule by hand |
| 2 | Postman Runner and newman | Newman `6.2.3` (Runner: Postman Desktop) | `localhost` after `npm run db:reset` | The whole collection in one run |
| 3 | Jest (unit, `jest.mock`) | `30.5.2` | no database (`NODE_ENV=test`) | Rules in services |
| 4 | supertest (HTTP) | `7.3.2` | test database `board_wars_test` | Each module end to end |
| 5 | Jest coverage | `30.5.2` (Istanbul HTML & text-summary) | test database `board_wars_test` | What the tests ran |
| 6 | Swagger UI | `swagger-ui-express` `5.0.1` (OpenAPI `3.0.3`) | `localhost` and live | Documentation matches the API |
| 7 | Browser and curl | Chrome `159.0.8154.107` / `curl 8.23.0` | `localhost` and live | CORS, Hub key, error safety |
| 8 | GitHub Actions; Render | `ubuntu-latest` (Node 22, Postgres 16); Render free plan | GitHub's machine; Render free plan | Clean-machine check (`ci-check.js`); live smoke test |

### 2.3 Test accounts

*(School ID and role only; passwords are never recorded in this report.)*

| School ID | Role | Source / Environment | Purpose in testing |
|---|---|---|---|
| `2099-0001` | `HOST` | Local seeded (`demo-users` + `demo-auth-passwords`) | Primary demo host owning Question Set `1`, sessions, and Swagger UI testing |
| `2099-0033` | `HOST` | Local seeded (`demo-second-host`, no password) | Second host account used for ownership isolation checks |
| `2099-0002` | `PLAYER` | Local seeded (`demo-users` + `demo-auth-passwords`) | Player 1 for Postman/Newman, Supertest, and role-guard (`403`) checks |
| `2099-0003` | `PLAYER` | Local seeded (`demo-users` + `demo-auth-passwords`) | Player 2 for multiplayer join, duplicate nickname (`409`), and blocking tests |
| `2099-0004`–`2099-0031` | `PLAYER` | Local seeded (`demo-users`, no passwords) | 28 seeded players populating finished demo game `418263` in `/results` |
| `2099-0032` | `PLAYER` | Local seeded (`demo-users`, no password) | Seeded player account that never joined any game |
| `2099-9000` | `ADMIN` | Created in `board_wars_test` during `users.api.test.js` | Automated Supertest admin role-listing and host-promotion tests |
| `2099-9001` | `PLAYER` → `HOST` | Registered + promoted in `board_wars_test` | Verifies `PATCH /users/{id}/role` grants `HOST` privileges |
| `2099-9901`–`2099-9903` | `PLAYER` | Created during Newman / `ci-check.js` runs | Registered with `"role": "ADMIN"` to verify forced `PLAYER` role & multiplayer flow |
| `2099-7101`, `2099-8101`–`8103` | `PLAYER` | Created in `board_wars_test` during Jest API tests | Automated Supertest auth and 14-round gameplay integration tests |
| `2099-0000` | `ADMIN` | Live Render (`scripts/create-admin.js` via Render env vars) | Live API smoke test login & host promotion on Render |
| `2099-5390`, `2099-5391` | `PLAYER` | Live Render (`POST /auth/register`) | Live smoke test players (`LiveWinner` & `LiveRunner`) in Section 10.2 |
| `2099-5737` | `PLAYER` → `HOST` | Live Render (`POST /auth/register` + `PATCH /users/{id}/role`) | Promoted to `HOST` by Render `ADMIN` during live smoke testing |

---

## 3 · Manual tests with Postman (tool 1)

*(Rows `TC-01` through `TC-05` keep the template IDs referenced in Section 9. `Actual` values were verified across Postman Desktop (`S3.1`–`S3.3`), Newman, and Supertest runs against `localhost`.)*

| ID | Request (verb and URL) | As whom | Input or condition | Expected | Actual | Pass? |
|---|---|---|---|---|---|---|
| **TC-01** | `POST /auth/register` | no token | new school ID, body asks for `"role": "ADMIN"` | `201`, role `PLAYER`, no password in body | `201`, `user.role = "PLAYER"`, no `password` or `password_hash` | Pass |
| **TC-02** | `POST /auth/login` | no token | wrong password | `401 INVALID_CREDENTIALS` | `401`, `error.code = "INVALID_CREDENTIALS"` | Pass |
| **TC-03** | `POST /auth/login` | no token | school ID with no account | `401`, same body as TC-02 | `401`, identical `{ "error": { "code": "INVALID_CREDENTIALS", "message": "School ID or password is incorrect." } }` | Pass |
| **TC-04** | `POST /sessions/{code}/players` | player | same account joins twice | `201`, then `200` with the same seat | `201` on first join, then `200` with `rejoined: true` and same `player_id` | Pass |
| **TC-05** | `POST /sessions/{code}/answers` | player | answers the same question twice | `409 ALREADY_ANSWERED` | `409`, `error.code = "ALREADY_ANSWERED"` | Pass |
| **TC-06** | `POST /auth/register` | no token | duplicate `school_id` (`2099-9901`) | `409 SCHOOL_ID_TAKEN` | `409`, `error.code = "SCHOOL_ID_TAKEN"` | Pass |
| **TC-07** | `POST /auth/register` | no token | weak password (`"abc"`, `< 8` chars) | `400 VALIDATION_FAILED` | `400`, `error.code = "VALIDATION_FAILED"` with field details | Pass |
| **TC-08** | `POST /auth/login` | no token | valid seeded host (`2099-0001`) | `200`, JWT `token` + `user` without hash | `200`, 3-part HS256 JWT + `role: "HOST"` | Pass |
| **TC-09** | `GET /auth/me` | host | valid Bearer JWT | `200`, authenticated user profile | `200`, returns `user` matching `2099-0001` | Pass |
| **TC-10** | `GET /auth/me` | no token / legacy header | missing header or `X-Demo-User: 2099-0001` | `401 AUTH_REQUIRED` | `401`, `error.code = "AUTH_REQUIRED"` | Pass |
| **TC-11** | `GET /users` & `PATCH /users/{id}/role` | player / host / admin | non-admin vs `ADMIN` promoting `PLAYER` → `HOST` (or self-demote) | `403` non-admin; `200` role `HOST`; `409 CANNOT_DEMOTE_SELF` | `403 FORBIDDEN` for non-admins; `200` `role: "HOST"` for `ADMIN`; `409` on self-demotion | Pass |
| **TC-12** | `GET /question-sets` | player | `PLAYER` requests host question sets | `403 FORBIDDEN` | `403`, `error.code = "FORBIDDEN"` | Pass |
| **TC-13** | `POST /question-sets` | host | valid `title`, `description`, `subject`, `grade_level` | `201`, created set with `host_id` | `201`, returns new `question_set_id` | Pass |
| **TC-14** | `GET /question-sets` | host | `?page=1&limit=5&sort=title&order=asc&subject=Computer Science` | `200`, `{ data, meta }` paginated envelope | `200`, filtered `data` array and `meta: { page: 1, limit: 5, ... }` | Pass |
| **TC-15** | `GET /question-sets` | host | invalid sort column `?sort=password_hash` | `400 VALIDATION_FAILED` | `400`, rejected by `list.validator.js` allowlist | Pass |
| **TC-16** | `GET /question-sets/{id}` | host | owned `question_set_id` (and `99999`) | `200`, question set object (`404` missing) | `200` on owned set; `404 QUESTION_SET_NOT_FOUND` for `99999` | Pass |
| **TC-17** | `PATCH /question-sets/{id}` | host | update `description` on owned set | `200`, updated question set | `200`, updated `description` returned | Pass |
| **TC-18** | `POST /question-sets/{id}/cover` | host | multipart PNG file (`sample-cover.png`) | `200`, `cover_url` under `/uploads/covers/` | `200`, `cover_url` saved; `GET /uploads/covers/...` returns `200` | Pass |
| **TC-19** | `POST /question-sets/{id}/cover` | host | non-image `.txt` file (`not-an-image.txt`) | `400 INVALID_FILE_TYPE` | `400`, `error.code = "INVALID_FILE_TYPE"` | Pass |
| **TC-20** | `POST /question-sets/{id}/cover` | host | missing `cover` file field | `400 COVER_REQUIRED` | `400`, `error.code = "COVER_REQUIRED"` | Pass |
| **TC-21** | `POST /question-sets/{id}/questions` | host | nested create: MC question + 4 `choices` + `correct_index: 0` | `201`, question with nested `choices` | `201`, persisted question and 4 ordered choices | Pass |
| **TC-22** | `POST /question-sets/{id}/questions` | host | `correct_index: 5` on 2-choice `true_false` question | `400 INVALID_CORRECT_INDEX` | `400`, `error.code = "INVALID_CORRECT_INDEX"` | Pass |
| **TC-23** | `POST /question-sets/{id}/questions` | host | duplicate `order_index: 1` in same set | `409 QUESTION_ORDER_TAKEN` | `409`, `error.code = "QUESTION_ORDER_TAKEN"` | Pass |
| **TC-24** | `GET /question-sets/{id}/questions` | host | `?page=1&limit=10&sort=order_index&order=asc` (includes choices) | `200`, `{ data, meta }` with nested `choices` | `200`, paginated questions with `choices` included (`separate: true`) | Pass |
| **TC-25** | `GET` one / `PATCH` / `DELETE` question | host | read one, update `time_limit_sec: 45` & `choices`, then delete | `200`, `200` (`45`), `204` | `GET` → `200`, `PATCH` → `200` (`45` + replaced choices), `DELETE` → `204` | Pass |
| **TC-26** | `DELETE /question-sets/{id}` | host | delete set `1` still referenced by a `game_sessions` row | `409 QUESTION_SET_IN_USE` (unreferenced → `204`) | `409`, `error.code = "QUESTION_SET_IN_USE"` (`204` when unused) | Pass |
| **TC-27** | `POST /sessions` | host | `{ "question_set_id": 1 }` | `201`, 6-digit `join_code`, `status: "waiting"` | `201`, returns `join_code` and `status: "waiting"` | Pass |
| **TC-28** | `POST /sessions/{code}/players` | player 2 | duplicate nickname already taken in lobby | `409 NICKNAME_TAKEN` (and `seat` rolled back) | `409`, `error.code = "NICKNAME_TAKEN"` | Pass |
| **TC-29** | `PATCH /sessions/{code}` & late join | host → player 2 | host sets `status: "active"`, then late player joins | `200` active; late join `409 SESSION_NOT_JOINABLE` | `200` with `current_question_id`; late join `409 SESSION_NOT_JOINABLE` | Pass |
| **TC-30** | `GET /sessions/{code}/players` | anyone | `?page=1&limit=10&sort=nickname&order=asc` (leaderboard/board) | `200`, paginated players with coords & scores | `200`, returns `data` (`team_color`, `row_position`, `column_position`, `correct_answers`) & `meta` | Pass |
| **TC-31** | `GET /sessions/{code}/current-question` | player | active round | `200`, question & choices without `correct_index` | `200`, `question.correct_index === undefined` | Pass |
| **TC-32** | `POST /sessions/{code}/moves` | player | move before answering; out of bounds; occupied square; reach opposing edge | `409 NO_MOVEMENT_AVAILABLE`; `400 OUT_OF_BOUNDS`; `409 SQUARE_OCCUPIED`; `200` (`finished: true`) | All 4 behaviors verified (`409`, `400`, `409`, `200` w/ `finished: true`) | Pass |
| **TC-33** | `POST /sessions/{code}/next-round` & `GET /results` | host → Hub | advance round (`200`), close game (`200`), `GET /results` w/ `X-Hub-Key` | `200` next round; `200` finished; `200` Hub contract w/ podium | `200` on all; finished game listed with `completed: true` & `podium` | Pass |

**Evidence (Screenshots S3.1 to S3.3):**

![Screenshot S3.1 — POST /auth/register returning 201 with role PLAYER](test-report-screenshots/S3.1-register-201.png)

![Screenshot S3.2 — POST /auth/login returning 401 INVALID_CREDENTIALS](test-report-screenshots/S3.2-login-401.png)

![Screenshot S3.3 (1/2) — First join POST /sessions/{code}/players returning 201 Created](test-report-screenshots/S3.3-join-201.png)

![Screenshot S3.3 (2/2) — Rejoin POST /sessions/{code}/players returning 200 OK](test-report-screenshots/S3.3-rejoin-200.png)

---

## 4 · The whole collection: Runner and newman (tool 2)

Commands run after resetting the local database (`npm run db:reset`):
- Postman Desktop: **Run collection** on `postman/board-wars.postman_collection.json`
- Terminal: `npx newman run postman/board-wars.postman_collection.json` *(Newman `6.2.3`, run against clean seeded `board_wars` on `http://localhost:3001/api/v1`)*

| Folder | Requests | Tests (assertions) | Failed |
|---|---|---|---|
| Week 12 - Authentication | 16 *(16 saved)* | 16 | 0 |
| Module 1 - Question sets, pagination and uploads | 20 *(20 saved)* | 20 | 0 |
| Module 2 - Sessions and players | 12 *(12 saved)* | 12 | 0 |
| Module 3 - Gameplay and completion | 73 *(33 saved; loops rounds 4–14)* | 74 | 0 |
| **Total** | **121** *(81 saved)* | **122** | **0** |

![Screenshot S4.1 — Postman Collection Runner summary (122 tests, 0 failed)](test-report-screenshots/S4.1-postman-runner.png)

![Screenshot S4.2 — Newman summary table in the terminal (121 requests, 122 assertions, 0 failed)](test-report-screenshots/S4.2-newman-summary.png)

**One test script you wrote** (from `Module 3 - Gameplay and completion` → `Player 1 moves toward opposite edge` in [`postman/board-wars.postman_collection.json`](postman/board-wars.postman_collection.json)):

```javascript
pm.test('pawn advanced', () => pm.response.to.have.status(200));
const body = pm.response.json();
const count = Number(pm.collectionVariables.get('playLoopCount') || 0) + 1;
pm.collectionVariables.set('playLoopCount', String(count));
if (!body.finished && count < 14) {
  postman.setNextRequest('Host advances to next round');
} else {
  pm.test('player reached opposite edge', () => {
    pm.expect(body.finished).to.eql(true);
    pm.expect(body.row_position).to.eql(Number(pm.collectionVariables.get('playGoalRow')));
  });
}
```

This script proves that advancing one orthogonal step per correct answer across 14 rounds loops cleanly through the backend gameplay cycle and marks `finished: true` when the player's pawn reaches the opposing edge (`row 1` for `RED` or `row 15` for `BLUE`).

---

## 5 · Unit tests with Jest (tool 3)

All **20 unit tests** across **8 files** in `tests/unit/` pass (`NODE_ENV=test`, repositories and transactions mocked with `jest.mock`):

| File | Test name | Function | Mocked | Input → expected |
|---|---|---|---|---|
| `tests/unit/auth.service.test.js` | `register hashes password, forces PLAYER role, and omits password_hash` | `authService.register` | `userRepository`, `password`, `token` | `{ school_id: '2099-1001', ..., role: 'ADMIN' }` → `role: 'PLAYER'`, `password_hash: undefined` |
| `tests/unit/auth.service.test.js` | `login returns identical 401 INVALID_CREDENTIALS for missing user and bad password` | `authService.login` | `userRepository`, `password` | `('2099-9999', 'wrong')` & `('2099-0001', 'wrong')` → both reject `401 INVALID_CREDENTIALS` |
| `tests/unit/auth.service.test.js` | `login issues token and public user when credentials match` | `authService.login` | `userRepository`, `password`, `token` | `('2099-0001', 'Postman-Pass-2026')` → `{ token: 'signed.jwt.token', user }` without hash |
| `tests/unit/user.service.test.js` | `list returns public users and supports school_id and role filters` | `userService.list` | `userRepository` | `{}`, `{ schoolId: '2099-0002' }`, mismatched `{ schoolId, role: 'HOST' }` → public users or `[]` |
| `tests/unit/user.service.test.js` | `updateRole promotes target user and prevents missing user or self-demotion` | `userService.updateRole` | `userRepository` | missing `999` → `404 USER_NOT_FOUND`; self-demote → `409 CANNOT_DEMOTE_SELF`; `(5, 'HOST')` → `role: 'HOST'` |
| `tests/unit/gameplay.service.test.js` | `getCurrentQuestion omits correct_index from payload` | `gameplayService.getCurrentQuestion` | `sessionService`, `questionRepository` | code `'123456'`, question w/ `correct_index: 0` → `question.correct_index === undefined`, 2 choices |
| `tests/unit/gameplay.service.test.js` | `submitAnswer unlocks movement on right choice and rejects duplicate answers` | `gameplayService.submitAnswer` | `sequelize.transaction`, `sessionRepository`, `playerRepository`, `answerRepository`, `questionRepository` | `('123456', 101, { user_id: 2 })` first → `{ is_correct: true, movement_available: true }`; second → `409 ALREADY_ANSWERED` |
| `tests/unit/gameplay.service.test.js` | `movePawn blocks occupied squares, checks bounds, and marks completion at opposite edge` | `gameplayService.movePawn` | `sequelize.transaction`, `sessionRepository`, `playerRepository` | `RED` `(15,1)` `'down'` → `400 OUT_OF_BOUNDS`; `(2,1)` `'up'` occupied → `409 SQUARE_OCCUPIED`; `(2,1)` `'up'` vacant → `finished: true, row_position: 1, winner_team: 'RED'` |
| `tests/unit/player.service.test.js` | `chooseBalancedTeam balances RED and BLUE and randomizes ties` | `playerService.chooseBalancedTeam` | `Math.random` spy | `(0,0)`@0.2 → `'RED'`; `(2,2)`@0.8 → `'BLUE'`; `(1,0)` → `'BLUE'`; `(0,1)` → `'RED'`; `(15,14)` → `'BLUE'`; `(14,15)` → `'RED'` |
| `tests/unit/player.service.test.js` | `join assigns balanced opposite teams and starting rows on consecutive joins` | `playerService.join` | `sequelize.transaction`, `sessionRepository`, `seatRepository`, `playerRepository`, `Math.random` | Consecutive joins `'First'` (`user_id: 1`) & `'Second'` (`user_id: 2`) → `RED` `(15,1)` then `BLUE` `(1,1)` |
| `tests/unit/session.service.test.js` | `create enforces question set existence/ownership and retries join code conflicts` | `sessionService.create` | `sequelize.transaction`, `questionSetRepository`, `questionRepository`, `sessionRepository` | missing set `999` → `404`; other host → `403`; 5 `uq_game_sessions_join_code` collisions → throws after 5 tries |
| `tests/unit/session.service.test.js` | `changeStatus validates ownership and allowed status transitions` | `sessionService.changeStatus` | `sessionRepository` | other host → `403 FORBIDDEN`; `finished` → `active` → `409 INVALID_STATUS_CHANGE` |
| `tests/unit/session.service.test.js` | `nextRound enforces active session, non-empty set, and end-of-questions boundary` | `sessionService.nextRound` | `sequelize.transaction`, `sessionRepository`, `questionRepository` | non-owner → `403`; `waiting` → `409 SESSION_NOT_ACTIVE`; `[]` questions → `409 NO_QUESTIONS`; last question → `409 NO_MORE_QUESTIONS` |
| `tests/unit/question-set.service.test.js` | `list returns paginated envelope scoped to host unless ADMIN` | `questionSetService.list` | `questionSetRepository` | `({ page: 1, limit: 10 }, HOST)` → `hostId: 1, meta: { page: 1, limit: 10, total: 1, pages: 1 }`; `({}, ADMIN)` → `hostId: undefined` |
| `tests/unit/question-set.service.test.js` | `findOwnedOrFail enforces ownership and throws 404 or 403` | `questionSetService.findOwnedOrFail` | `questionSetRepository` | id `999` → `404 QUESTION_SET_NOT_FOUND`; id `1` other `HOST` → `403 FORBIDDEN`; id `1` `ADMIN` → returns set |
| `tests/unit/question.service.test.js` | `create rejects true_false question with more than 2 choices` | `questionService.create` | `questionRepository`, `questionSetService` | `type: 'true_false'`, 3 choices → `400 INVALID_CHOICES` |
| `tests/unit/question.service.test.js` | `create rejects out-of-range correct_index` | `questionService.create` | `questionRepository`, `questionSetService` | 2 choices, `correct_index: 2` → `400 INVALID_CORRECT_INDEX` |
| `tests/unit/question.service.test.js` | `create assigns next order_index automatically when omitted` | `questionService.create` | `questionRepository`, `questionSetService` | 4 choices, omitted `order_index` → `order_index: 4, time_limit_sec: 30` |
| `tests/unit/results.service.test.js` | `rankPlayers handles ties and leaves incomplete players unranked` | `resultsService.rankPlayers` | `resultsRepository` | Scores `14, 14, 12` (completed) & `10` (incomplete) → ranks `1, 1, 3, null` |
| `tests/unit/results.service.test.js` | `listFinishedGames groups sessions oldest first with top-3 podium` | `resultsService.listFinishedGames` | `resultsRepository` | Sessions `654321` & `123456` → ordered oldest first (`123456`, `654321`), top-3 podium only |

**Scoring, ranking, and board boundary edge values tested:** Board Wars scores players by `correct_answers` and determines completion by reaching the opposing edge (`row 1` for `RED`, `row 15` for `BLUE`; `time_limit_sec` is a client timer hint, not a millisecond scoring multiplier). Unit tests exercise boundary values across those rules: board row boundaries `row 15` moving `down` (`400 OUT_OF_BOUNDS`), `row 2` moving `up` onto occupied `row 1` (`409 SQUARE_OCCUPIED`), and `row 2` moving `up` onto empty `row 1` (`finished: true`); team-cap boundary counts `(15, 14)` and `(14, 15)`; join-code retry limit (`5` collisions); choice index upper-bound `correct_index = 2` on 2 choices; and tied score ranking (`14, 14, 12` → ranks `1, 1, 3`; `completed: false` → `null`).

**Explain one mock:**

From [`tests/unit/gameplay.service.test.js`](tests/unit/gameplay.service.test.js#L10-L85):

```javascript
jest.mock('../../src/repositories/answer.repository');
```

```javascript
answerRepository.findByPlayerAndRound.mockResolvedValueOnce({ answer_id: 55 });
await expect(gameplayService.submitAnswer('123456', 101, { user_id: 2 })).rejects.toMatchObject({
  status: 409,
  code: 'ALREADY_ANSWERED',
});
```

This test needs no PostgreSQL database because `jest.mock(...)` replaces `sequelize.transaction` and every repository module with in-memory Jest stubs returning controlled test objects (`{ answer_id: 55 }`). It catches any regression in `gameplay.service.js` where a duplicate submission check is bypassed, ordered after `answerRepository.create`, or fails to throw `409 ALREADY_ANSWERED` (which would otherwise let a player earn multiple moves in one round).

---

## 6 · HTTP tests with supertest (tool 4)

All **18 HTTP integration tests** across **6 files** in `tests/api/` run against the dedicated `board_wars_test` database rebuilt by `tests/setup/global-setup.js`:

| File | Module | Success cases | Failure cases (status and code) |
|---|---|---|---|
| `tests/api/auth.api.test.js` | Accounts / Auth | `POST /auth/register` (`201`, forced `PLAYER`, no hash), `POST /auth/login` (`200`, JWT), `GET /auth/me` (`200`) | Duplicate `school_id` (`409 SCHOOL_ID_TAKEN`), weak password (`400 VALIDATION_FAILED`), bad password & unknown ID (`401 INVALID_CREDENTIALS`), missing/bad JWT & `X-Demo-User` (`401 AUTH_REQUIRED` / `INVALID_TOKEN`) |
| `tests/api/users.api.test.js` | Admin Users & Roles | `GET /users` (`200` w/ `?school_id=` & `?role=` filters, no hash), `PATCH /users/:id/role` (`200` promotes `PLAYER` → `HOST` & unlocks host access) | Unauthenticated (`401 AUTH_REQUIRED`), `PLAYER`/`HOST` access (`403 FORBIDDEN`), bad query/role (`400 VALIDATION_FAILED`), missing user (`404 USER_NOT_FOUND`), self-demote (`409 CANNOT_DEMOTE_SELF`) |
| `tests/api/docs.api.test.js` | OpenAPI & Swagger UI | `GET /openapi.json` (`200`, OpenAPI 3, 28 operations w/ summary & responses), `GET /docs/` (`200`, Swagger UI HTML) | Asserts no `CHANGE_ME` / `AklatArena` placeholders exist in spec |
| `tests/api/gameplay.api.test.js` | Sessions & Gameplay | `POST /sessions` (`201`), balanced Red/Blue join (`201`), rejoin (`200`, `rejoined: true`), 14-round full play (`200`/`201`), `GET /sessions/:code` (`200`), `GET /sessions/:code/players` (`200` paginated), finish (`200`), `GET /results` (`200`, `completed: true`) | Duplicate nickname (`409 NICKNAME_TAKEN`), moving onto occupied square (`409 SQUARE_OCCUPIED`), missing session (`404 SESSION_NOT_FOUND`), invalid player `?sort=` (`400 VALIDATION_FAILED`) |
| `tests/api/hub.api.test.js` | Hub Contract & CORS | `GET /health` (`200`, `database: "up"`), `GET /game-info` (`200`), `GET /results` w/ `X-Hub-Key` & `?since=2999...` (`200`), CORS allowed origin | Unknown route (`404 NOT_FOUND`), `GET /results` without key (`401 HUB_KEY_REQUIRED`), bad `?since=` (`400 INVALID_SINCE`), CORS unlisted origin (no `Access-Control-Allow-Origin`) |
| `tests/api/question-sets.api.test.js` | Question Sets, Uploads & Questions | `POST`/`GET`/`PATCH`/`DELETE /question-sets` (`201`, `200`, `200`, `204`), `POST /cover` PNG (`200`) + `/uploads/covers/...` (`200`), question CRUD + choice replacement (`201`, `200`, `200`, `204`) | Unsafe `?sort=password_hash` & empty `PATCH` (`400 VALIDATION_FAILED`), player access (`403 FORBIDDEN`), `.txt` upload (`400 INVALID_FILE_TYPE`), missing file (`400 COVER_REQUIRED`), delete set in use (`409 QUESTION_SET_IN_USE`) |

![Screenshot S6.1 — Full output of npm test (14 suites, 38 tests passed)](test-report-screenshots/S6.1-npm-test.png)

**Why a separate test database?**

Using a separate `<DB_NAME>_test` database (`board_wars_test`) when `NODE_ENV=test` prevents `tests/setup/global-setup.js` from dropping and wiping the developer's local `board_wars` database before every test run. It also ensures automated Jest suites start from a deterministic, freshly migrated and seeded state so manual Postman rows or leftover sessions can never corrupt assertions or unique constraints.

---

## 7 · Coverage (tool 5)

Measured via `npm run test:coverage` (`38 passed` across `14` suites):

| Statements | Branches | Functions | Lines |
|---|---|---|---|
| **95.05%** (`885/931`) | **73.15%** (`267/365`) | **98.85%** (`172/174`) | **96.04%** (`849/884`) |

![Screenshot S7.1 — coverage/index.html summary](test-report-screenshots/S7.1-coverage-html.png)

*(Note: `coverage/index.html` was captured by serving the generated `coverage/` directory at `http://localhost:4173/index.html`; you may also replace it with a direct terminal screenshot of `npm run test:coverage` if preferred.)*

**What is not covered, and does it matter?**

1. **`src/config/env.js` — 72.72% lines** (uncovered lines: `13`, `25`, `30–33`):
   - **Lines 13 and 25** are boot-time `throw` statements when required `.env` keys are missing or `CORS_ORIGINS` includes `*`; **lines 30–33** parse `DATABASE_URL` when `DATABASE_URL` is set instead of discrete `DB_*` variables. Because `env.js` evaluates once on import with valid test `.env` settings, these startup-failure and `DATABASE_URL` branches do not execute in `board_wars_test`. Lines `30–33` (`parseDatabaseConfig`) **do** deserve a small isolated unit test using `jest.resetModules()` (while live Render deployment already exercises `DATABASE_URL`).
2. **`src/middlewares/error-handler.js` — 82.35% lines** (uncovered lines: `22`, `36–37`):
   - **Line 22** handles malformed JSON bodies (`err.type === 'entity.parse.failed'` → `400 INVALID_JSON`), and **lines 36–37** log unexpected errors and return `500 INTERNAL_ERROR`. Line 22 is verified externally by `SEC-05` (`curl`), and **does** deserve a Supertest test in `tests/api/hub.api.test.js` so automated `npm test` checks it too; lines `36–37` are defensive catch-all error logging that can be covered with a mocked failing repository unit/integration test if desired.

---

## 8 · Documentation against reality: Swagger UI (tool 6)

Tested interactively in Swagger UI at `http://localhost:3001/api/v1/docs/` after logging in with `POST /auth/login` (`2099-0001`) and clicking **Authorize** with the returned Bearer JWT:

| Operation | Documented responses | Actual response | Matches? | Fix made (if any) |
|---|---|---|---|---|
| `GET /game-info` *(public)* | `200` Game card metadata (`slug`, `name`, `team`, `developer`, `description`, `min_players`, `max_players`, `version`) | `200` JSON returning `slug: "board-wars"`, `name: "Board Wars"`, `team: "Group 11(3-2)"`, `developer: "elgi92"`, `min_players: 1`, `max_players: 30`, `version: "1.0.0"` | Yes | Updated `openapi.yaml` example `description` to match `src/config/game-info.js` verbatim |
| `POST /auth/login` *(obtain token)* | `200` `{ token, user }`, `400`, `401` | `200` `{ token, user }` with `user_id: 1`, `school_id: "2099-0001"`, `role: "HOST"` (no password hash) | Yes | None |
| `GET /auth/me` *(protected, succeeds)* | `200` `{ user: { user_id, school_id, full_name, email, role, created_at } }`, `401 Unauthorized` | `200` `{ "user": { "user_id": 1, "school_id": "2099-0001", "full_name": "Board Wars Demo Host", "email": "host.2099-0001@boardwars.test", "role": "HOST", "created_at": "2026-10-15T00:00:00.000Z" } }` | Yes | None |
| `GET /question-sets/{id}` with `id=99999` *(must fail)* | `200`, `400`, `401`, `403`, `404 NotFound` (`{ error: { code, message } }`) | `404` `{ "error": { "code": "QUESTION_SET_NOT_FOUND", "message": "No question set has the id 99999." } }` | Yes | None |

![Screenshot S8.1 — Swagger UI with Authorize](test-report-screenshots/S8.1-swagger-authorize.png)

![Screenshot S8.2 — Swagger UI "Try it out" response for GET /auth/me](test-report-screenshots/S8.2-swagger-try-it-out.png)

---

## 9 · Security from outside: browser and curl (tool 7)

| ID | Check | Command or action | Expected | Actual |
|---|---|---|---|---|
| **SEC-01** | `/results` without the key | open `http://localhost:3001/api/v1/results` (and live) in browser | `401 HUB_KEY_REQUIRED` | Local & Live: `401`, `{"error":{"code":"HUB_KEY_REQUIRED","message":"Send the library key in the X-Hub-Key header."}}` |
| **SEC-02** | `/results` with the key | `curl -H "X-Hub-Key: ..." http://localhost:3001/api/v1/results` | `200`, contract format | Local: `200`, `game: "board-wars"`, `results` list w/ ranked players & podium *(verify live w/ Render key in S10.2)* |
| **SEC-03** | CORS, allowed origin | `curl -i -H "Origin: http://localhost:5173" .../health` | `access-control-allow-origin` present | Local & Live: `200`, `access-control-allow-origin: http://localhost:5173` |
| **SEC-04** | CORS, unlisted origin | `curl -i -H "Origin: http://evil.test" .../health` | no `access-control-allow-origin` | Local & Live: `200`, no `access-control-allow-origin` header returned |
| **SEC-05** | Broken JSON body | `curl -X POST -H "Content-Type: application/json" -d '{"school_id":"2099-0001"' .../auth/login` | `400` as JSON, no stack trace | Local & Live: `400`, `{"error":{"code":"INVALID_JSON","message":"The request body is not valid JSON."}}` (no stack trace) |
| **SEC-06** | Changed token | edit one character of a valid Bearer JWT on `GET .../auth/me` | `401 INVALID_TOKEN` | Local & Live: `401`, `{"error":{"code":"INVALID_TOKEN","message":"This token is not valid. Log in again."}}` |

Browser evidence for `SEC-01`:

![SEC-01 Browser /results without X-Hub-Key](test-report-screenshots/SEC-01-results-no-key.png)

![Screenshot S9.1 — Terminal output for SEC-03 (CORS allowed origin http://localhost:5173)](test-report-screenshots/S9.1-cors-allowed.png)

![Screenshot S9.2 — Terminal output for SEC-04 (CORS unlisted origin http://evil.test)](test-report-screenshots/S9.2-cors-blocked.png)

---

## 10 · Clean machine and live API: GitHub Actions and Render (tool 8)

### 10.1 GitHub Actions

- **Latest run on `main` (`3ef535a`)**: Workflow **CS 313 check**, Run **#18** (`https://github.com/elgi92/Board-Wars-API/actions/runs/50212251793`), triggered on `2026-12-18 02:48:24 UTC` (`10:48:24` UTC+8) — **Success** in `36s` (`Hub Contract and set-up check` job in `29s`).
- **GitHub Actions scorecard vs. local Week 16 scorecard**:
  - On GitHub Actions, `.github/workflows/check.yml` fetches `scripts/ci-check.js` from the class template repository, which ran **27 checks (`A` to `G`: Everything passed)** (`43` commits checked, `39 of 43` typed).
  - Running the Week 16 `node scripts/ci-check.js` locally verified the complete **`A` to `O`** scorecard (**55 passed, 0 failed**):
  - **A (Set-up)**: `package.json` and `README.md` describe `Board-Wars-API` by Luigi Miguel T. Gaspi (`2/2` pass).
  - **B (Secrets)**: `.env` and `node_modules` excluded from Git; `.env.example` and `.github/workflows/check.yml` verified (`4/4` pass).
  - **C (Migrations)**: Up → undo all → up again on clean DB; all 8 tables exist; `users` columns + `uq_seat_game_user` verified (`6/6` pass).
  - **D (Seed data)**: All 8 tables populated (`33` users, `150` answers, etc.); second seed run is idempotent (`3/3` pass).
  - **E (Hub endpoints)**: API starts; `GET /health` (`200`, `"up"`), `GET /game-info` (`board-wars` by `elgi92`), unknown route `404` (`4/4` pass).
  - **F (Results)**: `GET /results` `401` without key, `200` contract shape, seeded game `418263` w/ 3 completed podium players, `?since=` filtering & `400` (`5/5` pass).
  - **G (Git history)**: `43` commits made locally with Git (`39` of `43` start with a conventional commit prefix) (`3/3` pass).
  - **H (Accounts)**: Register `201` (forced `PLAYER`, no hash), `409` duplicate, `400` weak password, bcrypt hash in DB, identical `401` login failures, `200` JWT + `/auth/me`, `401` bad/missing/`X-Demo-User` (`9/9` pass).
  - **I (Postman)**: `81` saved requests in `postman/board-wars.postman_collection.json`; `121` requests, `122` tests, `0` failed (`2/2` pass).
  - **J (Gameplay)**: Full game played to completion and listed in `/results` (`1` completed, podium `1. WinnerPawn`) (`1/1` pass).
  - **K (Tests)**: `38` Jest/Supertest tests in `14` files pass, both `jest.mock` and `supertest` present, `96.04%` line coverage (`4/4` pass).
  - **L (CORS)**: Listed origin (`http://localhost:5173`) allowed; unlisted origin refused (`2/2` pass).
  - **M (API docs)**: `/openapi.json` valid OpenAPI 3 (`28` operations w/ summaries & responses); `/docs/` serves Swagger UI (`3/3` pass).
  - **N (Live API)**: `README.md` names `https://board-wars-api.onrender.com/api/v1`; live `/health` `"up"`; live `/game-info` developer `elgi92` (`3/3` pass).
  - **O (Portfolio)**: All 5 portfolio docs present with no placeholders; data dictionary covers 8 tables; 6 diagrams in `docs/diagrams/` (`4/4` pass).

![Screenshot S10.1 — GitHub Actions Summary with CS 313 automatic check scorecard](test-report-screenshots/S10.1-github-actions.png)

### 10.2 Live smoke test

On the live API (`https://board-wars-api.onrender.com/api/v1`) with the Postman `"Render"` environment:

| # | Step on the live API | Expected | Actual |
|---|---|---|---|
| 1 | `GET /health` *(note how long the first request took after sleeping)* | `200`, database up | `200`, `{"status":"ok","service":"Board-Wars-API","version":"1.0.0","database":"up","uptime_seconds":9}` — cold start took **`12.65 s`** (also observed `52.65 s` cold wake-up on live `/results`) |
| 2 | `GET /game-info` | my game, my username, my version | `200`, `slug: "board-wars"`, `name: "Board Wars"`, `developer: "elgi92"`, `version: "1.0.0"` |
| 3 | Admin logs in; promotes a host | `200`; `200` | `200` (`POST /auth/login` as Render `ADMIN`); `200` (`PATCH /users/{id}/role` `"role": "HOST"`) |
| 4 | Host creates a set and a game; two players join | `201`s | `201`s — promoted `HOST` created a 15-question set & session; `LiveWinner` (`2099-5390`) & `LiveRunner` (`2099-5391`) joined |
| 5 | Play to the end; close the game | points awarded; `200` | `LiveWinner` scored `14` (`completed: true`), `LiveRunner` scored `1`; closed (`200`) at `2026-12-18T05:39:28.475Z` |
| 6 | `GET /results` with the live Hub key | the game, with ranks | `200` — `LiveWinner` (`score: 14`, `completed: true`, `rank: 1`), `LiveRunner` (`score: 1`, `rank: null`), `podium: [{ rank: 1, school_id: "2099-5390", nickname: "LiveWinner", score: 14 }]` |

![Screenshot S10.2 — Live Render GET /results showing completed player and podium](test-report-screenshots/S10.2-live-results.png)

---

## 11 · Defects found, and the conclusion

### 11.1 Defect log

| # | Found by (tool, test ID) | What went wrong | Cause | Fix | Commit |
|---|---|---|---|---|---|
| **D-01** | Jest Supertest (`tests/api/question-sets.api.test.js`, `TC-26`) | Deleting an in-use question set (`DELETE /api/v1/question-sets/1`) returned `500 INTERNAL_ERROR` instead of `409 QUESTION_SET_IN_USE` | PostgreSQL throws SQLSTATE `23001` (`restrict_violation`) on `ON DELETE RESTRICT`, which Sequelize wraps in `DatabaseError` rather than `ForeignKeyConstraintError` | Updated `src/errors/db-errors.js` to check `DatabaseError` SQLSTATEs (`23001`, `23503`, `23505`) and added a `409` test in `tests/api/question-sets.api.test.js` | `3ddf398` |
| **D-02** | `npm run check` (`ci-check.js` Criterion K) | Automatic check failed Criterion K (`no test file uses supertest`) even though API tests passed | API test suites imported a shared `request` wrapper from `tests/setup/helpers.js` without referencing `supertest` directly in `tests/api/*.test.js` | Imported `supertest` directly in `tests/api/hub.api.test.js` (`const supertest = require('supertest')`) | `ee12460` |
| **D-03** | Postman / manual code review (`TC-28`) | Joining with a duplicate nickname could insert a `seat` row even when `session_players` insert failed (`409 NICKNAME_TAKEN`), leaving an orphaned seat that broke rejoin | `seat.create` and `session_players.create` were not executed inside one locked database transaction | Wrapped `seat` + `session_players` creation inside `sequelize.transaction` with `LOCK.UPDATE` on `game_sessions` in `src/services/player.service.js` | `07908c3` |
| **D-04** | Render deployment smoke check (`scripts/create-admin.js`) | An admin created with a non-numeric `ADMIN_SCHOOL_ID` failed `POST /auth/login` with `400 VALIDATION_FAILED` | `auth.validator.js` enforces `^\d{4}-\d{4}$` on `school_id`, whereas `create-admin.js` did not validate that pattern | Configured Render `ADMIN_SCHOOL_ID` in `YYYY-NNNN` format (`2099-0000`) with a ≥12-character `ADMIN_PASSWORD` | Render config (`docs/development-journey.md` M5) |
| **D-05** | `npm test` on Windows (`tests/setup/global-setup.js`) | Jest `globalSetup` failed on Windows when spawning `npx sequelize-cli` due to PowerShell blocking `npx.ps1` | Windows PowerShell `ExecutionPolicy` blocks `.ps1` npm/npx wrapper scripts | Invoked `require.resolve('sequelize-cli/lib/sequelize')` directly via `process.execPath` (`execFileSync`) in `tests/setup/global-setup.js` | `25f0da1` |
| **D-06** | Test Report analysis (Section 10.2 Step 3 & coverage `user.repository.js` / `player.controller.js`) | No `GET /users` or `PATCH /users/{id}/role` endpoint existed for admins to promote a `HOST`, and `GET /sessions/{code}/players` had no Supertest HTTP test | `user.repository.js` `findAll` and `update` were never wired to routes/controllers, and `gameplay.api.test.js` omitted `GET /sessions/:code/players` | Implemented `user.routes.js`, `user.controller.js`, `user.service.js`, `user.validator.js`, OpenAPI docs (`28` ops), and added `users.api.test.js`, `user.service.test.js`, `session.service.test.js`, and `GET /sessions/:code/players` tests | `3ef535a` |

### 11.2 Results summary

| Tool | Cases | Passed | Failed | Known issue |
|---|---|---|---|---|
| Postman manual | 33 (`TC-01`–`TC-33`) | 33 | 0 | Verified across Postman (`S3.1`–`S3.3`), Newman, and Supertest |
| Collection / newman | 121 executed requests (`81` saved), `122` tests | 122 | 0 | Requires `npm run db:reset` before running (`S4.1`, `S4.2`) |
| Jest unit + supertest | 38 (`20` unit + `18` HTTP across `14` suites) | 38 | 0 | `96.04%` line coverage (`env.js` `72.72%`, `error-handler.js` `82.35%`) |
| Swagger, browser/curl, live | 4 Swagger ops + 6 security (`SEC-01`–`06`) + `ci-check.js` (55) + live smoke (Steps 1–6) | All checks passed | 0 | GitHub Actions template checks `A`–`G` (`27/27`); full `A`–`O` (`55/55`) verified locally |

### 11.3 Conclusion

The Board Wars API is ready for SE2 frontend integration across authentication, admin host promotion (`GET /users`, `PATCH /users/{id}/role`), question-bank management, 15×15 board gameplay, and Hub Contract v1.3 reporting, backed by 38 passing Jest/Supertest tests (`96.04%` line coverage), 122 passing Postman/Newman assertions, 55/55 local `ci-check.js` checks, and a full completed live Render smoke match (`LiveWinner`, score `14`, rank `1`). What remains untested is load and concurrency stress testing under 30 simultaneous players and the SE2 frontend itself (not built in SE1). On the Render free plan, the biggest operational risks are ~12–53 second cold starts after 15 minutes of inactivity and ephemeral local disk wiping uploaded files in `uploads/covers/` across restarts or redeploys. The first test to add next is a Supertest test in `tests/api/hub.api.test.js` covering malformed JSON (`400 INVALID_JSON` in `error-handler.js` line 22) along with a `tests/unit/env.test.js` check for `DATABASE_URL` parsing.

I confirm that every result and screenshot in this report comes from my own build and my own screen. Name and date: Luigi Miguel T. Gaspi · December 18, 2026

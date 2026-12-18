# User guide: Board Wars API

How each kind of user works with the API. Base URL: `https://board-wars-api.onrender.com/api/v1` (local: `http://localhost:3001/api/v1`). Every endpoint can be tried interactively in Swagger UI at `/api/v1/docs/`.

## Players

1. **Create an account**: Send `POST /auth/register` with `school_id` (`YYYY-NNNN`), `full_name`, `email`, and `password` (`8–72` characters). Any `role` in the body is ignored; new accounts are always created as `PLAYER`.
2. **Log in and keep the token**: Send `POST /auth/login` with `school_id` and `password`. Store the returned JWT `token` and send `Authorization: Bearer <token>` on authenticated requests (`GET /auth/me` returns your current profile).
3. **Join or rejoin a game**: Send `POST /sessions/{code}/players` with `{ "nickname": "..." }` (`2–20` characters) while the session is `waiting`. Players are assigned randomly while keeping `RED` (starting row `15`) and `BLUE` (starting row `1`) balanced up to 15 per team. Calling the same endpoint again with the same account returns `200` with `rejoined: true` and your existing seat.
4. **Play rounds**:
   - Once the host sets the session to `active`, call `GET /sessions/{code}/current-question` to read the active prompt and choices (`correct_index` is hidden).
   - Submit one choice per round with `POST /sessions/{code}/answers` (`{ "choice_id": ... }`). A correct answer increments `correct_answers` and unlocks `movement_available: true`.
   - Spend your earned move with `POST /sessions/{code}/moves` (`{ "direction": "up" | "down" | "left" | "right" }`). You cannot move into an occupied square (`409 SQUARE_OCCUPIED`) or outside `1–15` (`400 OUT_OF_BOUNDS`).
5. **Track progress**: Anyone can call `GET /sessions/{code}` for the session status/round or `GET /sessions/{code}/players` (supports `?page`, `?limit`, `?sort`, `?order`) to view all pawn coordinates, scores, and finish states.

A player counts as having **completed** Board Wars once their pawn reaches the opposing edge of the 15×15 board (`row_position = 1` for `RED`, `row_position = 15` for `BLUE`), which sets `finished = true` and records `finished_at`.

## Hosts

1. **Prepare content**: Using a `HOST` (or `ADMIN`) account, create a set with `POST /question-sets`, optionally upload a PNG/JPEG cover image (max 1 MB) via `POST /question-sets/{id}/cover`, and add `multiple_choice` or `true_false` questions via `POST /question-sets/{id}/questions`. Manage existing sets/questions via `GET`, `PATCH`, and `DELETE` endpoints (list endpoints support `?page`, `?limit`, `?sort`, `?order`, and filters).
2. **Start a lobby**: Call `POST /sessions` with `{ "question_set_id": ... }` to create a `waiting` session and display the 6-digit `join_code` for players.
3. **Run the game to the end**:
   - Call `PATCH /sessions/{code}` with `{ "status": "active" }` to start the game and load the first question.
   - Advance through remaining questions using `POST /sessions/{code}/next-round`.
   - Call `PATCH /sessions/{code}` with `{ "status": "finished" }` to close the game and record `ended_at` for Hub results.

## Admins

An `ADMIN` account can list, view, update, and delete any host's question sets and questions, upload covers, run or close any game session, and manage user roles. On a fresh deployment with no seed data, the first `ADMIN` is provisioned automatically at startup by `scripts/create-admin.js` using `ADMIN_SCHOOL_ID` (in `YYYY-NNNN` format) and `ADMIN_PASSWORD` (12–72 characters) configured in the Render dashboard environment variables. From there, an `ADMIN` can list accounts via `GET /users` (optionally filtered with `?school_id=` or `?role=`) and promote or change roles via `PATCH /users/{id}/role` (`{ "role": "HOST" }`).

## The Library Game Hub

The Hub calls `GET /api/v1/results` with the header `X-Hub-Key: <HUB_API_KEY>` (and optional `?since=<ISO-8601 timestamp>`). Every finished game (`status = 'finished'` and `ended_at IS NOT NULL`) is returned oldest first with `session_code`, `started_at`, `ended_at`, ranked `players` (`school_id`, `nickname`, `score` = `correct_answers`, `completed`, `rank`), and the top-3 `podium` of completed players.

## When something goes wrong

Every error response uses one consistent JSON envelope:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable explanation."
  }
}
```

Common codes clients handle include `VALIDATION_FAILED` (`400`, with field `details`), `AUTH_REQUIRED` / `INVALID_TOKEN` / `INVALID_CREDENTIALS` / `HUB_KEY_REQUIRED` (`401`), `FORBIDDEN` (`403`), `QUESTION_SET_NOT_FOUND` / `QUESTION_NOT_FOUND` / `SESSION_NOT_FOUND` (`404`), `SCHOOL_ID_TAKEN` / `EMAIL_TAKEN` / `NICKNAME_TAKEN` / `ALREADY_ANSWERED` / `SQUARE_OCCUPIED` / `NO_MOVEMENT_AVAILABLE` / `PLAYER_ALREADY_FINISHED` (`409`), and `FILE_TOO_LARGE` (`413`).

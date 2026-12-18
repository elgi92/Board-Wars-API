# API reference: Board Wars API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Check API uptime and database connectivity | nothing | 200, 503 |
| GET | `/game-info` | Return metadata shown by the Library Game Hub | nothing | 200 |
| GET | `/results` | List finished games, player outcomes, and top-3 podiums | X-Hub-Key | 200, 400, 401 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Register a new PLAYER account | nothing | 201, 400, 409 |
| POST | `/auth/login` | Exchange school ID and password for a Bearer JWT | nothing | 200, 400, 401 |
| GET | `/auth/me` | Get the currently authenticated user profile | login | 200, 401 |
| GET | `/users` | List user accounts for role management (ADMIN only) | login | 200, 400, 401, 403 |
| PATCH | `/users/{id}/role` | Promote or update a user account role (ADMIN only) | login | 200, 400, 401, 403, 404, 409 |

## Question Sets

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List host-owned question sets with pagination, filtering, and sorting | login | 200, 400, 401, 403 |
| POST | `/question-sets` | Create a new question set for the signed-in host | login | 201, 400, 401, 403 |
| GET | `/question-sets/{id}` | Read a single owned question set by ID | login | 200, 400, 401, 403, 404 |
| PATCH | `/question-sets/{id}` | Update an owned question set | login | 200, 400, 401, 403, 404 |
| DELETE | `/question-sets/{id}` | Delete an owned question set | login | 204, 400, 401, 403, 404, 409 |
| POST | `/question-sets/{id}/cover` | Upload a PNG or JPEG cover image for an owned question set | login | 200, 400, 401, 403, 404, 413 |

## Questions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets/{id}/questions` | List paginated questions and choices in an owned set | login | 200, 400, 401, 403, 404 |
| POST | `/question-sets/{id}/questions` | Create a question with choices inside an owned set | login | 201, 400, 401, 403, 404, 409 |
| GET | `/question-sets/{id}/questions/{questionId}` | Read one question and its choices from an owned set | login | 200, 400, 401, 403, 404 |
| PATCH | `/question-sets/{id}/questions/{questionId}` | Update a question or replace its choices | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}/questions/{questionId}` | Delete a question from an owned set | login | 204, 400, 401, 403, 404, 409 |

## Sessions and Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Create a waiting game session for a question set | login | 201, 400, 401, 403, 404 |
| GET | `/sessions/{code}` | Read a game session by its six-digit join code | nothing | 200, 400, 404 |
| PATCH | `/sessions/{code}` | Change session status between waiting, active, and finished | login | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/next-round` | Advance an active session to the next round and question | login | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/players` | List paginated players, board coordinates, and scores in a session | nothing | 200, 400, 404 |
| POST | `/sessions/{code}/players` | Join a waiting session or rejoin with an existing seat | login | 200, 201, 400, 401, 404, 409 |
| GET | `/sessions/{code}/current-question` | Read the active round question without exposing the answer key | login | 200, 400, 401, 404, 409 |
| POST | `/sessions/{code}/answers` | Submit a choice for the active round question | login | 201, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/moves` | Move the player's pawn one tile on the 15x15 board after a correct answer | login | 200, 400, 401, 403, 404, 409 |


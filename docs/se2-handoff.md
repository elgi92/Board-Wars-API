# SE2 handoff: building the Board Wars frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | https://board-wars-api.onrender.com/api/v1 |
| Base URL (local) | http://localhost:3001/api/v1 |
| Contract | Hub Contract v1.3; Swagger UI at `/api/v1/docs/`, `src/docs/openapi.yaml` |
| CORS | Add the SE2 frontend origin (for example `http://localhost:5173` in local dev and the deployed frontend origin in Render) to `CORS_ORIGINS` (comma-separated, never `*`). |
| Login | Send `Authorization: Bearer <token>` on protected requests (`JWT_EXPIRES_IN` defaults to `1h`). On `401` (`AUTH_REQUIRED` or `INVALID_TOKEN`), clear stored auth state and redirect to the login screen. |
| First request | Render's free tier spins down after ~15 minutes of inactivity. Expect up to ~50 seconds on the first `/health` or login call while the service wakes up; show a loading/waking indicator rather than failing immediately. |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Health / Wake-up banner | `GET /health`, `GET /game-info` |
| Login & Registration | `POST /auth/login`, `POST /auth/register`, `GET /auth/me` |
| Admin User Management | `GET /users`, `PATCH /users/{id}/role` |
| Host Question Bank & Editor | `GET /question-sets`, `POST /question-sets`, `GET /question-sets/{id}`, `PATCH /question-sets/{id}`, `DELETE /question-sets/{id}`, `POST /question-sets/{id}/cover`, `GET/POST/PATCH/DELETE /question-sets/{id}/questions` |
| Host Lobby & Match Control | `POST /sessions`, `GET /sessions/{code}`, `GET /sessions/{code}/players`, `PATCH /sessions/{code}`, `POST /sessions/{code}/next-round` |
| Player Join & 15×15 Board | `POST /sessions/{code}/players`, `GET /sessions/{code}`, `GET /sessions/{code}/players`, `GET /sessions/{code}/current-question`, `POST /sessions/{code}/answers`, `POST /sessions/{code}/moves` |

## Known limits and the SE2 backlog

1. **Real-time updates**: SE1 provides REST endpoints only; SE2 must either poll `GET /sessions/{code}`, `GET /sessions/{code}/players`, and `GET /sessions/{code}/current-question` every 1–2 seconds or add WebSocket/SSE events on top of these services.
2. **Admin role promotion UI**: `POST /auth/register` always creates `PLAYER` accounts and the initial `ADMIN` is created via `scripts/create-admin.js`; SE2 only needs to build the frontend Admin UI screen calling `GET /users` and `PATCH /users/{id}/role` (already available in the API).
3. **Ephemeral cover image storage on Render**: Uploaded covers saved to `uploads/covers/` are lost when Render free-tier containers restart or redeploy; move uploads to object storage (such as S3/Cloudinary/R2) before heavy production host usage.
4. **Secret team visibility**: `player.service.js` assigns players randomly while balancing `RED` and `BLUE` up to 15 per team, and `GET /sessions/{code}/players` currently returns all positions and `team_color` values; SE2 should mask opponent `team_color` (and coordinates if required) in public board views when secret teams are active.

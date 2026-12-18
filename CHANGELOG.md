# Changelog

All notable changes to the **Board Wars API** project are documented here, newest first.

## [1.0.0] - 2026-12-03

### Added
- **Admin Role Management & Expanded Test Coverage**: Added `ADMIN`-only `GET /users` and `PATCH /users/{id}/role` endpoints (`user.routes.js`, `user.controller.js`, `user.service.js`, `user.validator.js`), OpenAPI docs (`28` operations), and expanded Jest/Supertest coverage (`38` tests across `14` suites, `96.04%` line coverage).
- **SE1 Portfolio & Documentation (Week 16)**: Generated database data dictionary and API reference, completed technical specification, user guide, SE2 handoff, development journey, and six as-built diagrams.
- **OpenAPI 3 & Live Deployment (Week 15)**: Added `src/docs/openapi.yaml` (26 operations), `/api/v1/openapi.json`, Swagger UI at `/api/v1/docs/`, OpenAPI verification tests, and Render live deployment at `https://board-wars-api.onrender.com/api/v1`.
- **Automated Tests & Security Hardening (Week 14)**: Configured `cors`, `helmet`, `<DB_NAME>_test` isolation, `DATABASE_URL` support, Render blueprint (`render.yaml`), `scripts/create-admin.js`, and 29 Jest/Supertest tests with 90.93% line coverage.
- **Question Bank, Uploads & Gameplay (Week 13)**: Added pagination/sorting/filtering, question-set cover image upload (`multer` + `/uploads`), questions/choices CRUD, transactional player seating, and Board Wars round progression, answer grading, and 15×15 pawn movement endpoints.
- **Authentication & Accounts (Week 12)**: Added `password_hash`, `bcryptjs` hashing with dummy timing protection, HS256 JWT tokens, `POST /auth/register`, `POST /auth/login`, and `GET /auth/me`.
- **Core API & Question Sets/Sessions (Week 11)**: Added `POST/GET/PATCH/DELETE /question-sets`, `POST/GET/PATCH /sessions`, `POST/GET /sessions/:code/players`, and database constraint error mapping.
- **Database Schema, Seeders & Hub Contract (Week 10)**: Added 8 PostgreSQL migrations (`users`, `question_sets`, `questions`, `choices`, `game_sessions`, `seat`, `session_players`, `answers`), demo seeders, `/health`, `/game-info`, and `/results`.

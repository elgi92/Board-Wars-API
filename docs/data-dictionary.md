# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-03, then described by hand.

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | ; PK | Auto-incrementing identifier for each submitted answer. |
| `session_player_id` | integer | no |  | ; FK REFERENCES session_players(session_player_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_answers_player_round) | Seated player who submitted the answer. |
| `question_id` | integer | no |  | ; FK FOREIGN KEY (choice_id, question_id) REFERENCES choices(choice_id, question_id) ON UPDATE CASCADE ON DELETE RESTRICT | Question answered during that round. |
| `choice_id` | integer | no |  | ; FK FOREIGN KEY (choice_id, question_id) REFERENCES choices(choice_id, question_id) ON UPDATE CASCADE ON DELETE RESTRICT | Choice selected by the player; verified against the question via composite FK. |
| `round_number` | integer | no |  | ; UNIQUE (uq_answers_player_round); CHECK (ck_answers_round_number) | Game round number (`>= 1`); unique per player to allow one answer per round. |
| `is_correct` | boolean | no |  |  | Server-computed correctness (`true` when selected choice index matches `correct_index`). |
| `answered_at` | timestamp with time zone | no | `now()` |  | UTC timestamp recording when the answer was submitted. |

### `choices`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `choice_id` | integer | no | auto number | ; PK; UNIQUE (uq_choices_choice_question) | Auto-incrementing identifier for an answer option. |
| `question_id` | integer | no |  | ; FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_choices_question_index); UNIQUE (uq_choices_choice_question) | Parent question owning this choice. |
| `choice_index` | integer | no |  | ; UNIQUE (uq_choices_question_index); CHECK (ck_choices_index) | Zero-based option position (`>= 0`) compared against `questions.correct_index`. |
| `choice_text` | text | no |  |  | Display text for this answer option. |

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | ; PK | Auto-incrementing identifier for a hosted match session. |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT | User account (`HOST` or `ADMIN`) managing this session. |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(question_set_id) ON UPDATE CASCADE ON DELETE RESTRICT | Question set played in this session. |
| `join_code` | character varying(6) | no |  | ; UNIQUE (uq_game_sessions_join_code); CHECK (ck_game_sessions_join_code) | Unique six-digit numeric code (`100000`–`999999`) used by players to join. |
| `status` | character varying(20) | no | `'waiting'` | ; CHECK (ck_game_sessions_status) | Session lifecycle state (`waiting`, `active`, or `finished`). |
| `current_round` | integer | no | `1` | ; CHECK (ck_game_sessions_current_round) | Current active round counter (`>= 1`). |
| `current_question_id` | integer | yes |  | FK REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE SET NULL | Question currently active for the round, or `null` before activation. |
| `winner_team` | character varying(4) | yes |  | CHECK (ck_game_sessions_winner_team) | First team (`RED` or `BLUE`) whose players all reach the opposing edge, or `null`. |
| `created_at` | timestamp with time zone | no | `now()` |  | UTC timestamp when the session lobby was created. |
| `started_at` | timestamp with time zone | yes |  |  | UTC timestamp when the host transitioned the session to `active`. |
| `ended_at` | timestamp with time zone | yes |  |  | UTC timestamp when the host closed the session as `finished`. |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_set_id` | integer | no | auto number | ; PK | Auto-incrementing identifier for a question bank set. |
| `host_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT | Host account that created and owns this question set. |
| `title` | character varying(80) | no |  | ; CHECK (ck_question_sets_title_length) | Short title of the question set (3 to 80 characters). |
| `description` | text | no |  |  | Summary describing the topic and scope of the question set. |
| `subject` | character varying(80) | no |  |  | Academic subject area (for example `Computer Science`). |
| `grade_level` | character varying(40) | no |  |  | Target grade or college level. |
| `created_at` | timestamp with time zone | no | `now()` |  | UTC timestamp when the question set was created. |
| `cover_url` | character varying(255) | yes |  |  | Relative `/uploads/covers/...` path of the uploaded PNG or JPEG cover image, if any. |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | ; PK | Auto-incrementing identifier for a quiz question. |
| `question_set_id` | integer | no |  | ; FK REFERENCES question_sets(question_set_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_questions_set_order) | Parent question set containing this question. |
| `text` | text | no |  |  | Question prompt displayed to players during a round. |
| `type` | character varying(20) | no |  | ; CHECK (ck_questions_type) | Question format (`multiple_choice` or `true_false`). |
| `correct_index` | integer | no |  | ; CHECK (ck_questions_correct_index) | Zero-based index of the correct choice (`>= 0`); hidden from players during gameplay. |
| `time_limit_sec` | integer | no | `30` | ; CHECK (ck_questions_time_limit) | Round answer timer hint in seconds (`> 0`). |
| `order_index` | integer | no |  | ; UNIQUE (uq_questions_set_order); CHECK (ck_questions_order_index) | Sequence order (`>= 0`) within the question set; unique per set. |
| `created_at` | timestamp with time zone | no | `now()` |  | UTC timestamp when the question was created. |

### `seat`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `seat_id` | integer | no | auto number | ; PK; UNIQUE (uq_seat_seat_id_game) | Auto-incrementing seat registration record. |
| `game` | integer | no |  | ; FK REFERENCES game_sessions(session_id) ON UPDATE CASCADE ON DELETE CASCADE; UNIQUE (uq_seat_game_user); UNIQUE (uq_seat_seat_id_game) | Game session ID; paired with `user_id` to enforce one seat per account per game. |
| `user_id` | integer | no |  | ; FK REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT; UNIQUE (uq_seat_game_user) | Authenticated user account occupying this seat. |
| `seat_number` | integer | yes |  | CHECK (ck_seat_number) | Join sequence number (`1` to `30`) used to assign initial team and column. |
| `joined_at` | timestamp with time zone | no | `now()` |  | UTC timestamp when the player first joined the session. |

### `session_players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_player_id` | integer | no | auto number | ; PK | Auto-incrementing identifier for a player's in-game pawn state. |
| `seat_id` | integer | no |  | ; UNIQUE (uq_session_players_seat); FK FOREIGN KEY (seat_id, session_id) REFERENCES seat(seat_id, game) ON UPDATE CASCADE ON DELETE CASCADE | Unique seat link ensuring one pawn state per seat. |
| `session_id` | integer | no |  | ; UNIQUE (uq_session_players_position); UNIQUE (uq_session_players_nickname); FK FOREIGN KEY (seat_id, session_id) REFERENCES seat(seat_id, game) ON UPDATE CASCADE ON DELETE CASCADE | Game session ID validated against `seat.game` via composite foreign key. |
| `nickname` | character varying(20) | no |  | ; UNIQUE (uq_session_players_nickname); CHECK (ck_session_players_nickname_length) | Display name (2 to 20 characters); unique within a session. |
| `team_color` | character varying(4) | no |  | ; CHECK (ck_session_players_team_color) | Team assignment (`RED` starting at row 15 toward row 1, or `BLUE` at row 1 toward row 15). |
| `row_position` | integer | no |  | ; UNIQUE (uq_session_players_position); CHECK (ck_session_players_row) | Current board row (`1` to `15`); combined with column to block duplicate occupancy. |
| `column_position` | integer | no |  | ; UNIQUE (uq_session_players_position); CHECK (ck_session_players_column) | Current board column (`1` to `15`); combined with row to prevent two pawns on one tile. |
| `correct_answers` | integer | no | `0` | ; CHECK (ck_session_players_correct_answers) | Total correct answers recorded for this player (used as the Hub score). |
| `wrong_answers` | integer | no | `0` | CHECK (ck_session_players_wrong_answers);  | Total incorrect answers recorded for this player. |
| `movement_available` | boolean | no | `false` |  | True after a correct answer until the player spends the move on the board. |
| `finished` | boolean | no | `false` | CHECK (ck_session_players_finish_state);  | True once the pawn reaches the opposing edge (`row 1` for RED, `row 15` for BLUE). |
| `finished_at` | timestamp with time zone | yes |  | CHECK (ck_session_players_finish_state) | UTC completion timestamp; strictly `null` when `finished = false` and non-null when `true`. |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | ; PK | Auto-incrementing internal account identifier. |
| `school_id` | character varying(20) | no |  | ; UNIQUE (uq_users_school_id) | Unique campus school ID (`YYYY-NNNN`) used for login and Hub reporting. |
| `full_name` | character varying(100) | no |  |  | User's full display name (2 to 100 characters). |
| `email` | character varying(254) | no |  | ; UNIQUE (uq_users_email) | Unique user email address. |
| `role` | character varying(10) | no | `'PLAYER'` | ; CHECK (ck_users_role) | Authorization role (`PLAYER`, `HOST`, or `ADMIN`). |
| `created_at` | timestamp with time zone | no | `now()` |  | UTC timestamp when the account was registered. |
| `password_hash` | character varying(60) | yes |  |  | Bcrypt password hash excluded from Sequelize queries by `defaultScope`. |

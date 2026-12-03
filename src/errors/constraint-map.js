// A database rule was broken -> what the client should hear.
// The key is the constraint name from YOUR migration. PostgreSQL names a
// foreign key "<table>_<column>_fkey" when the migration does not name it.
// Write one entry for each constraint a client can hit. Example:
//
//   uq_player_nickname: {
//     status: 409,
//     code: 'NICKNAME_TAKEN',
//     message: 'That nickname is already used in this game.',
//   },
//
// A constraint that is not listed here still answers 409, with the code CONFLICT.
module.exports = {
  uq_users_school_id: {
    status: 409,
    code: 'SCHOOL_ID_TAKEN',
    message: 'That school ID is already registered.',
  },
  uq_users_email: {
    status: 409,
    code: 'EMAIL_TAKEN',
    message: 'That email address is already registered.',
  },
  uq_session_players_nickname: {
    status: 409,
    code: 'NICKNAME_TAKEN',
    message: 'That nickname is already used in this game.',
  },
  game_sessions_question_set_id_fkey: {
    status: 409,
    code: 'QUESTION_SET_IN_USE',
    message: 'This question set is already used by a game.',
  },
  uq_game_sessions_join_code: {
    status: 409,
    code: 'JOIN_CODE_TAKEN',
    message: 'That join code is already in use.',
  },
  uq_questions_set_order: {
    status: 409,
    code: 'QUESTION_ORDER_TAKEN',
    message: 'A question with that order index already exists in this question set.',
  },
  uq_choices_question_index: {
    status: 409,
    code: 'CHOICE_INDEX_TAKEN',
    message: 'A choice with that index already exists on this question.',
  },
  uq_session_players_position: {
    status: 409,
    code: 'SQUARE_OCCUPIED',
    message: 'That square is already occupied by another pawn.',
  },
  uq_answers_player_round: {
    status: 409,
    code: 'ALREADY_ANSWERED',
    message: 'You have already answered this round.',
  },
  fk_answers_choice_question: {
    status: 409,
    code: 'QUESTION_IN_USE',
    message: 'This question or choice already has recorded answers.',
  },
};

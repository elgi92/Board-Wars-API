// Reads the name of the database constraint that an insert, update or delete broke.
// Returns null when the error is not a constraint violation.
const { UniqueConstraintError, ForeignKeyConstraintError, DatabaseError } = require('sequelize');

const CONSTRAINT_SQLSTATES = new Set(['23001', '23503', '23505']);

function constraintOf(error) {
  const sqlState = error && error.parent && error.parent.code;
  if (
    error instanceof UniqueConstraintError ||
    error instanceof ForeignKeyConstraintError ||
    (error instanceof DatabaseError && CONSTRAINT_SQLSTATES.has(sqlState))
  ) {
    return (error.parent && error.parent.constraint) || error.index || 'unknown';
  }
  return null;
}

module.exports = { constraintOf };

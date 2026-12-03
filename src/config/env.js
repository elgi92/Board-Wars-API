// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

const nodeEnv = process.env.NODE_ENV || 'development';
const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
const required = ['HUB_API_KEY', 'JWT_SECRET', 'CORS_ORIGINS'];
if (!hasDatabaseUrl) {
  required.push('DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD');
}

const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

const corsOrigins = process.env.CORS_ORIGINS
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (corsOrigins.length === 0 || corsOrigins.includes('*')) {
  throw new Error('CORS_ORIGINS must list one or more explicit origins (never "*").');
}

function parseDatabaseConfig() {
  if (hasDatabaseUrl) {
    const parsed = new URL(process.env.DATABASE_URL);
    const baseName = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
    const name = nodeEnv === 'test' && !baseName.endsWith('_test') ? `${baseName}_test` : baseName;
    return {
      host: parsed.hostname,
      port: Number(parsed.port) || 5432,
      name,
      user: decodeURIComponent(parsed.username),
      password: decodeURIComponent(parsed.password),
      ssl: nodeEnv === 'production' || parsed.searchParams.get('sslmode') === 'require',
    };
  }

  const baseName = process.env.DB_NAME;
  const name = nodeEnv === 'test' && !baseName.endsWith('_test') ? `${baseName}_test` : baseName;
  return {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    name,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: nodeEnv === 'production',
  };
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 3001,
  hubApiKey: process.env.HUB_API_KEY,
  corsOrigins,
  bcryptRounds: 10,
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  db: parseDatabaseConfig(),
};

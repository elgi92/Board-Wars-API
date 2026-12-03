const { execFileSync } = require('child_process');
const path = require('path');
const { Client } = require('pg');

const ROOT = path.resolve(__dirname, '..', '..');

module.exports = async function globalSetup() {
  process.env.NODE_ENV = 'test';
  const env = require('../../src/config/env');

  if (!/^[a-zA-Z0-9_]+$/.test(env.db.name)) {
    throw new Error(`Unsafe test database name: ${env.db.name}`);
  }

  const baseConnection = {
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    ...(env.db.ssl ? { ssl: { require: true, rejectUnauthorized: false } } : {}),
  };

  const admin = new Client({ ...baseConnection, database: 'postgres' });
  await admin.connect();
  const found = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [env.db.name]);
  if (found.rowCount === 0) {
    await admin.query(`CREATE DATABASE "${env.db.name}"`);
  }
  await admin.end();

  const testClient = new Client({ ...baseConnection, database: env.db.name });
  await testClient.connect();
  await testClient.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await testClient.end();

  const sequelizeCli = require.resolve('sequelize-cli/lib/sequelize');
  const runCli = (args) => execFileSync(process.execPath, [sequelizeCli, ...args], {
    cwd: ROOT,
    env: { ...process.env, NODE_ENV: 'test' },
    stdio: 'pipe',
  });

  runCli(['db:migrate']);
  runCli(['db:seed:all']);
};

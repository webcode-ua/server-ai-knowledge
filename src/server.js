const { app } = require('./app');
const { env } = require('./core/config/env');
const { pool } = require('./core/db/pool');
const { runMigrations } = require('./core/db/migrations');

let server;

const start = async () => {
  await runMigrations();

  server = app.listen(env.port, () => {
    console.log(`[${env.serviceName}] listening on port ${env.port}`);
  });
};

const shutdown = async (signal) => {
  console.log(`Received ${signal}. Shutting down...`);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  await pool.end();
  process.exit(0);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start().catch(async (error) => {
  console.error('Failed to start server', error);
  await pool.end();
  process.exit(1);
});

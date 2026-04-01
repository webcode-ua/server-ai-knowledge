const { app } = require('../src/app');
const { runMigrations } = require('../src/core/db/migrations');

let initPromise;

const init = async () => {
  if (!initPromise) {
    initPromise = runMigrations();
  }
  await initPromise;
};

module.exports = async (req, res) => {
  await init();
  return app(req, res);
};

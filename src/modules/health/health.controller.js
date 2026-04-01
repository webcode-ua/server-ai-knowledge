const healthService = require('./health.service');

const getHealth = (_req, res) => {
  res.status(200).json(healthService.getHealth());
};

module.exports = { getHealth };

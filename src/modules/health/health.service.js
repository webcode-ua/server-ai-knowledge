const { env } = require('../../core/config/env');

const getHealth = () => {
  return {
    ok: true,
    service: env.serviceName
  };
};

module.exports = { getHealth };

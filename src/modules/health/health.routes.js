const { Router } = require('express');
const healthController = require('./health.controller');

const healthRouter = Router();

healthRouter.get('/health', healthController.getHealth);

module.exports = { healthRouter };

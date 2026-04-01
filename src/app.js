const express = require('express');
const { registerModuleRoutes } = require('./modules');
const { notFoundHandler } = require('./core/middleware/not-found');
const { errorHandler } = require('./core/middleware/error-handler');

const app = express();

app.use(express.json({ limit: '1mb' }));
registerModuleRoutes(app);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
module.exports.app = app;

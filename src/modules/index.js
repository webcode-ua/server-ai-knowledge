const { healthRouter } = require('./health/health.routes');
const { chatRouter } = require('./chat/chat.routes');
const { draftsRouter } = require('./drafts/drafts.routes');
const { writeJobsRouter } = require('./write-jobs/write-jobs.routes');
const { knowledgeRouter } = require('./knowledge/knowledge.routes');

const registerModuleRoutes = (app) => {
  app.use(healthRouter);
  app.use(chatRouter);
  app.use(draftsRouter);
  app.use(writeJobsRouter);
  app.use(knowledgeRouter);
};

module.exports = { registerModuleRoutes };

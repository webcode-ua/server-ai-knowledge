const { Router } = require('express');
const writeJobsController = require('./write-jobs.controller');

const writeJobsRouter = Router();

writeJobsRouter.post('/v1/write-jobs/process', writeJobsController.processWriteJobs);
writeJobsRouter.get('/v1/write-jobs/:id', writeJobsController.getWriteJobById);

module.exports = { writeJobsRouter };

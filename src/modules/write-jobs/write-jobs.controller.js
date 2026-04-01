const { asyncHandler } = require('../../core/utils/async-handler');
const { validate } = require('../../core/utils/validation');
const writeJobsService = require('./write-jobs.service');
const { processWriteJobsRequestSchema, writeJobIdParamsSchema } = require('./write-jobs.schema');

const processWriteJobs = asyncHandler(async (req, res) => {
  const payload = validate(
    processWriteJobsRequestSchema,
    req.body || {},
    'Invalid process write jobs payload'
  );
  const result = await writeJobsService.processWriteJobs(payload);
  res.status(200).json(result);
});

const getWriteJobById = asyncHandler(async (req, res) => {
  const params = validate(writeJobIdParamsSchema, req.params, 'Invalid write job id');
  const result = await writeJobsService.getWriteJobById(params.id);
  res.status(200).json(result);
});

module.exports = {
  processWriteJobs,
  getWriteJobById
};

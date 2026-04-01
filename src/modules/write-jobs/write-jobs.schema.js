const { z } = require('zod');

const processWriteJobsRequestSchema = z
  .object({
    maxJobs: z.number().int().min(1).max(20).optional()
  })
  .strict();

const writeJobIdParamsSchema = z.object({
  id: z.string().uuid()
});

module.exports = {
  processWriteJobsRequestSchema,
  writeJobIdParamsSchema
};

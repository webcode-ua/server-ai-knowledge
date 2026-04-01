const { z } = require('zod');

const createKnowledgeRequestSchema = z
  .object({
    title: z.string().min(1).max(300),
    content: z.string().min(1),
    tags: z.array(z.string().min(1).max(80)).default([]),
    source: z.string().min(1).max(120).default('admin'),
    createdBy: z.string().min(1).max(120).default('admin-ui')
  })
  .strict();

const knowledgeIdParamsSchema = z.object({
  id: z.string().uuid()
});

module.exports = {
  createKnowledgeRequestSchema,
  knowledgeIdParamsSchema
};

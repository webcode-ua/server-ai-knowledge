const { z } = require('zod');

const chatRequestSchema = z
  .object({
    question: z.string().min(1).max(4000),
    sessionId: z.string().uuid().nullable().optional(),
    userId: z.string().min(1).max(120)
  })
  .strict();

module.exports = { chatRequestSchema };

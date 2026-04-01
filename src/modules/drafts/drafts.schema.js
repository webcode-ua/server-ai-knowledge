const { z } = require('zod');

const draftIdParamsSchema = z.object({
  id: z.string().uuid()
});

const listDraftsQuerySchema = z.object({
  sessionId: z.string().uuid().optional()
});

const reviewDraftRequestSchema = z
  .object({
    editorId: z.string().min(1).max(120),
    editedAnswer: z.string().min(1),
    reason: z.string().max(500).optional()
  })
  .strict();

const approveDraftRequestSchema = z
  .object({
    approverId: z.string().min(1).max(120),
    reason: z.string().max(500).optional()
  })
  .strict();

const rejectDraftRequestSchema = z
  .object({
    reviewerId: z.string().min(1).max(120),
    reason: z.string().min(1).max(500)
  })
  .strict();

module.exports = {
  draftIdParamsSchema,
  listDraftsQuerySchema,
  reviewDraftRequestSchema,
  approveDraftRequestSchema,
  rejectDraftRequestSchema
};

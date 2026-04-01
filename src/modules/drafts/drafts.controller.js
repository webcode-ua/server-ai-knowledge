const { AppError } = require('../../core/errors/app-error');
const { asyncHandler } = require('../../core/utils/async-handler');
const { validate } = require('../../core/utils/validation');
const draftsService = require('./drafts.service');
const {
  draftIdParamsSchema,
  listDraftsQuerySchema,
  reviewDraftRequestSchema,
  approveDraftRequestSchema,
  rejectDraftRequestSchema
} = require('./drafts.schema');

const listDrafts = asyncHandler(async (req, res) => {
  const query = validate(listDraftsQuerySchema, req.query, 'Invalid draft list query');
  const result = await draftsService.listDrafts(query);
  res.status(200).json(result);
});

const getDraftById = asyncHandler(async (req, res) => {
  const params = validate(draftIdParamsSchema, req.params, 'Invalid draft id');
  const result = await draftsService.getDraftById(params.id);
  res.status(200).json(result);
});

const reviewDraft = asyncHandler(async (req, res) => {
  const params = validate(draftIdParamsSchema, req.params, 'Invalid draft id');
  const body = validate(reviewDraftRequestSchema, req.body, 'Invalid review payload');
  const result = await draftsService.reviewDraft(params.id, body);
  res.status(200).json(result);
});

const approveDraft = asyncHandler(async (req, res) => {
  const params = validate(draftIdParamsSchema, req.params, 'Invalid draft id');
  const body = validate(approveDraftRequestSchema, req.body, 'Invalid approve payload');
  const idempotencyKey = req.get('Idempotency-Key');

  if (!idempotencyKey || !idempotencyKey.trim()) {
    throw new AppError(400, 'bad_request', 'Missing required header: Idempotency-Key');
  }

  const result = await draftsService.approveDraft(params.id, body, idempotencyKey.trim());
  res.status(200).json(result);
});

const rejectDraft = asyncHandler(async (req, res) => {
  const params = validate(draftIdParamsSchema, req.params, 'Invalid draft id');
  const body = validate(rejectDraftRequestSchema, req.body, 'Invalid reject payload');
  const result = await draftsService.rejectDraft(params.id, body);
  res.status(200).json(result);
});

module.exports = {
  listDrafts,
  getDraftById,
  reviewDraft,
  approveDraft,
  rejectDraft
};

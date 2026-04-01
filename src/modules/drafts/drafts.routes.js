const { Router } = require('express');
const draftsController = require('./drafts.controller');

const draftsRouter = Router();

draftsRouter.get('/v1/drafts', draftsController.listDrafts);
draftsRouter.get('/v1/drafts/:id', draftsController.getDraftById);
draftsRouter.patch('/v1/drafts/:id/review', draftsController.reviewDraft);
draftsRouter.post('/v1/drafts/:id/approve', draftsController.approveDraft);
draftsRouter.post('/v1/drafts/:id/reject', draftsController.rejectDraft);

module.exports = { draftsRouter };

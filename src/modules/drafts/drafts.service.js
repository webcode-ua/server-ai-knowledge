const draftsRepository = require('./drafts.repository');
const { AppError } = require('../../core/errors/app-error');
const { sha256 } = require('../../core/utils/hash');

const APPROVE_OPERATION = 'approve_draft';

const ensureExists = (draft, draftId) => {
  if (!draft) {
    throw new AppError(404, 'not_found', `Draft ${draftId} was not found`);
  }
};

const assertStateNotIn = (status, disallowedStatuses, message) => {
  if (disallowedStatuses.includes(status)) {
    throw new AppError(409, 'conflict', message);
  }
};

const listDrafts = async ({ sessionId }) => {
  const drafts = await draftsRepository.listDrafts({ sessionId });
  return { drafts };
};

const getDraftById = async (draftId) => {
  const draft = await draftsRepository.getDraftDetailById(draftId);
  ensureExists(draft, draftId);

  const events = await draftsRepository.getDraftEventsByDraftId(draftId);
  return { draft, events };
};

const reviewDraft = async (draftId, payload) => {
  return draftsRepository.withTransaction(async (client) => {
    const current = await draftsRepository.getDraftForUpdate(client, draftId);
    ensureExists(current, draftId);
    assertStateNotIn(
      current.status,
      ['approved', 'rejected', 'published'],
      'Draft cannot be reviewed from the current status'
    );

    await draftsRepository.updateDraftForReview(client, draftId, payload);
    await draftsRepository.insertStateEvent(client, {
      draftId,
      fromStatus: current.status,
      toStatus: 'in_review',
      actor: payload.editorId,
      reason: payload.reason || null
    });

    return {
      ok: true,
      draftId,
      status: 'in_review'
    };
  });
};

const parseIdempotencyReplay = (existingRecord, draftId, requestHash) => {
  if (existingRecord.resource_id !== draftId || existingRecord.request_hash !== requestHash) {
    throw new AppError(
      409,
      'conflict',
      'Idempotency-Key was already used with a different request payload'
    );
  }

  return existingRecord.response_body;
};

const buildApproveResponse = ({ draftId, writeJob, note }) => ({
  ok: true,
  draftId,
  status: 'approved',
  writeJob,
  note
});

const approveDraft = async (draftId, payload, idempotencyKey) => {
  const requestHash = sha256(JSON.stringify({ draftId, payload }));
  const existing = await draftsRepository.getIdempotencyRecord({
    key: idempotencyKey,
    operation: APPROVE_OPERATION
  });

  if (existing) {
    return parseIdempotencyReplay(existing, draftId, requestHash);
  }

  try {
    return await draftsRepository.withTransaction(async (client) => {
      const current = await draftsRepository.getDraftForUpdate(client, draftId);
      ensureExists(current, draftId);
      assertStateNotIn(
        current.status,
        ['rejected', 'published'],
        'Draft cannot be approved from the current status'
      );

      if (current.status !== 'approved') {
        await draftsRepository.updateDraftForApprove(client, draftId, payload);
        await draftsRepository.insertStateEvent(client, {
          draftId,
          fromStatus: current.status,
          toStatus: 'approved',
          actor: payload.approverId,
          reason: payload.reason || null
        });
      }

      const writeJobResult = await draftsRepository.getOrCreateWriteJob(client, draftId);
      const responseBody = buildApproveResponse({
        draftId,
        writeJob: writeJobResult.job,
        note: writeJobResult.created ? 'Write job created.' : 'Existing write job reused.'
      });

      await draftsRepository.insertIdempotencyRecord(client, {
        key: idempotencyKey,
        operation: APPROVE_OPERATION,
        resourceId: draftId,
        requestHash,
        responseStatus: 200,
        responseBody
      });

      return responseBody;
    });
  } catch (error) {
    if (error.code === '23505') {
      const replay = await draftsRepository.getIdempotencyRecord({
        key: idempotencyKey,
        operation: APPROVE_OPERATION
      });
      if (replay) {
        return parseIdempotencyReplay(replay, draftId, requestHash);
      }
    }

    throw error;
  }
};

const rejectDraft = async (draftId, payload) => {
  return draftsRepository.withTransaction(async (client) => {
    const current = await draftsRepository.getDraftForUpdate(client, draftId);
    ensureExists(current, draftId);
    assertStateNotIn(
      current.status,
      ['approved', 'rejected', 'published'],
      'Draft cannot be rejected from the current status'
    );

    await draftsRepository.updateDraftForReject(client, draftId, payload);
    await draftsRepository.insertStateEvent(client, {
      draftId,
      fromStatus: current.status,
      toStatus: 'rejected',
      actor: payload.reviewerId,
      reason: payload.reason
    });

    return {
      ok: true,
      draftId,
      status: 'rejected'
    };
  });
};

module.exports = {
  listDrafts,
  getDraftById,
  reviewDraft,
  approveDraft,
  rejectDraft
};

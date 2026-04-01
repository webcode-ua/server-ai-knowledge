const { randomUUID } = require('crypto');
const { query, withTransaction } = require('../../core/db/pool');

const normalizeTimestamp = (value) => (value ? new Date(value).toISOString() : null);

const mapDraftListItem = (row) => ({
  id: row.id,
  session_id: row.session_id,
  user_message: row.user_message,
  answer: row.answer,
  status: row.status,
  created_by: row.created_by,
  created_at: normalizeTimestamp(row.created_at),
  approved_by: row.approved_by,
  approved_at: normalizeTimestamp(row.approved_at),
  published_at: normalizeTimestamp(row.published_at)
});

const mapDraftDetail = (row) => ({
  id: row.id,
  session_id: row.session_id,
  user_message: row.user_message,
  answer: row.answer,
  context_snapshot: row.context_snapshot || {},
  source_references: Array.isArray(row.source_references) ? row.source_references : [],
  status: row.status,
  created_by: row.created_by,
  created_at: normalizeTimestamp(row.created_at),
  reviewed_by: row.reviewed_by,
  reviewed_at: normalizeTimestamp(row.reviewed_at),
  approved_by: row.approved_by,
  approved_at: normalizeTimestamp(row.approved_at),
  published_at: normalizeTimestamp(row.published_at),
  model_name: row.model_name,
  prompt_version: row.prompt_version,
  metadata: row.metadata || {}
});

const mapDraftStateEvent = (row) => ({
  id: Number(row.id),
  from_status: row.from_status,
  to_status: row.to_status,
  actor: row.actor,
  reason: row.reason,
  created_at: normalizeTimestamp(row.created_at)
});

const mapWriteJob = (row) => ({
  id: row.id,
  status: row.status,
  created_at: normalizeTimestamp(row.created_at)
});

const listDrafts = async ({ sessionId }) => {
  const params = [];
  let whereClause = '';

  if (sessionId) {
    params.push(sessionId);
    whereClause = `WHERE session_id = $${params.length}`;
  }

  const { rows } = await query(
    `
    SELECT
      id,
      session_id,
      user_message,
      answer,
      status,
      created_by,
      created_at,
      approved_by,
      approved_at,
      published_at
    FROM draft_artifacts
    ${whereClause}
    ORDER BY created_at DESC
    `,
    params
  );

  return rows.map(mapDraftListItem);
};

const getDraftDetailById = async (id) => {
  const { rows } = await query(
    `
    SELECT
      id,
      session_id,
      user_message,
      answer,
      context_snapshot,
      source_references,
      status,
      created_by,
      created_at,
      reviewed_by,
      reviewed_at,
      approved_by,
      approved_at,
      published_at,
      model_name,
      prompt_version,
      metadata
    FROM draft_artifacts
    WHERE id = $1
    LIMIT 1
    `,
    [id]
  );

  if (!rows.length) {
    return null;
  }

  return mapDraftDetail(rows[0]);
};

const getDraftEventsByDraftId = async (draftId) => {
  const { rows } = await query(
    `
    SELECT id, from_status, to_status, actor, reason, created_at
    FROM draft_state_events
    WHERE draft_id = $1
    ORDER BY id ASC
    `,
    [draftId]
  );

  return rows.map(mapDraftStateEvent);
};

const getDraftForUpdate = async (client, draftId) => {
  const { rows } = await client.query(
    `
    SELECT *
    FROM draft_artifacts
    WHERE id = $1
    FOR UPDATE
    `,
    [draftId]
  );

  return rows[0] || null;
};

const updateDraftForReview = async (client, draftId, { editorId, editedAnswer }) => {
  await client.query(
    `
    UPDATE draft_artifacts
    SET
      answer = $2,
      status = 'in_review',
      reviewed_by = $3,
      reviewed_at = NOW()
    WHERE id = $1
    `,
    [draftId, editedAnswer, editorId]
  );
};

const updateDraftForApprove = async (client, draftId, { approverId }) => {
  await client.query(
    `
    UPDATE draft_artifacts
    SET
      status = 'approved',
      approved_by = $2,
      approved_at = NOW()
    WHERE id = $1
    `,
    [draftId, approverId]
  );
};

const updateDraftForReject = async (client, draftId, { reviewerId }) => {
  await client.query(
    `
    UPDATE draft_artifacts
    SET
      status = 'rejected',
      reviewed_by = $2,
      reviewed_at = NOW()
    WHERE id = $1
    `,
    [draftId, reviewerId]
  );
};

const insertStateEvent = async (client, { draftId, fromStatus, toStatus, actor, reason }) => {
  await client.query(
    `
    INSERT INTO draft_state_events (draft_id, from_status, to_status, actor, reason)
    VALUES ($1, $2, $3, $4, $5)
    `,
    [draftId, fromStatus, toStatus, actor, reason || null]
  );
};

const getOrCreateWriteJob = async (client, draftId) => {
  const existing = await client.query(
    `
    SELECT id, status, created_at
    FROM draft_write_jobs
    WHERE draft_id = $1
    LIMIT 1
    `,
    [draftId]
  );

  if (existing.rows.length) {
    return {
      created: false,
      job: mapWriteJob(existing.rows[0])
    };
  }

  const jobId = randomUUID();
  const inserted = await client.query(
    `
    INSERT INTO draft_write_jobs (id, draft_id, status)
    VALUES ($1, $2, 'pending')
    RETURNING id, status, created_at
    `,
    [jobId, draftId]
  );

  return {
    created: true,
    job: mapWriteJob(inserted.rows[0])
  };
};

const getIdempotencyRecord = async ({ key, operation }) => {
  const { rows } = await query(
    `
    SELECT key, operation, resource_id, request_hash, response_status, response_body
    FROM idempotency_records
    WHERE key = $1 AND operation = $2
    LIMIT 1
    `,
    [key, operation]
  );

  return rows[0] || null;
};

const insertIdempotencyRecord = async (
  client,
  { key, operation, resourceId, requestHash, responseStatus, responseBody }
) => {
  await client.query(
    `
    INSERT INTO idempotency_records (
      key,
      operation,
      resource_id,
      request_hash,
      response_status,
      response_body
    )
    VALUES ($1, $2, $3, $4, $5, $6::jsonb)
    `,
    [key, operation, resourceId, requestHash, responseStatus, JSON.stringify(responseBody)]
  );
};

module.exports = {
  withTransaction,
  listDrafts,
  getDraftDetailById,
  getDraftEventsByDraftId,
  getDraftForUpdate,
  updateDraftForReview,
  updateDraftForApprove,
  updateDraftForReject,
  insertStateEvent,
  getOrCreateWriteJob,
  getIdempotencyRecord,
  insertIdempotencyRecord
};

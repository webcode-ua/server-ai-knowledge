const { query, withTransaction } = require('../../core/db/pool');

const normalizeTimestamp = (value) => (value ? new Date(value).toISOString() : null);

const mapReservedJob = (row) => ({
  id: row.id,
  draft_id: row.draft_id
});

const mapWriteJobDetail = (row) => ({
  id: row.id,
  draft_id: row.draft_id,
  status: row.status,
  retry_count: row.retry_count,
  error_message: row.error_message,
  created_at: normalizeTimestamp(row.created_at),
  updated_at: normalizeTimestamp(row.updated_at),
  processed_at: normalizeTimestamp(row.processed_at)
});

const reservePendingJobs = async (client, maxJobs) => {
  const { rows } = await client.query(
    `
    WITH picked AS (
      SELECT id
      FROM draft_write_jobs
      WHERE status = 'pending'
      ORDER BY created_at ASC
      LIMIT $1
      FOR UPDATE SKIP LOCKED
    )
    UPDATE draft_write_jobs AS jobs
    SET
      status = 'processing',
      updated_at = NOW()
    FROM picked
    WHERE jobs.id = picked.id
    RETURNING jobs.id, jobs.draft_id
    `,
    [maxJobs]
  );

  return rows.map(mapReservedJob);
};

const getDraftForUpdate = async (client, draftId) => {
  const { rows } = await client.query(
    `
    SELECT id, status, published_at
    FROM draft_artifacts
    WHERE id = $1
    FOR UPDATE
    `,
    [draftId]
  );

  return rows[0] || null;
};

const markDraftPublished = async (client, draftId) => {
  await client.query(
    `
    UPDATE draft_artifacts
    SET
      status = 'published',
      published_at = COALESCE(published_at, NOW())
    WHERE id = $1
    `,
    [draftId]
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

const markJobSucceeded = async (client, jobId) => {
  await client.query(
    `
    UPDATE draft_write_jobs
    SET
      status = 'succeeded',
      error_message = NULL,
      processed_at = NOW(),
      updated_at = NOW()
    WHERE id = $1
    `,
    [jobId]
  );
};

const markJobFailed = async (client, jobId, errorMessage) => {
  await client.query(
    `
    UPDATE draft_write_jobs
    SET
      status = 'failed',
      retry_count = retry_count + 1,
      error_message = $2,
      processed_at = NOW(),
      updated_at = NOW()
    WHERE id = $1
    `,
    [jobId, errorMessage]
  );
};

const getWriteJobById = async (id) => {
  const { rows } = await query(
    `
    SELECT
      id,
      draft_id,
      status,
      retry_count,
      error_message,
      created_at,
      updated_at,
      processed_at
    FROM draft_write_jobs
    WHERE id = $1
    LIMIT 1
    `,
    [id]
  );

  if (!rows.length) {
    return null;
  }

  return mapWriteJobDetail(rows[0]);
};

module.exports = {
  withTransaction,
  reservePendingJobs,
  getDraftForUpdate,
  markDraftPublished,
  insertStateEvent,
  markJobSucceeded,
  markJobFailed,
  getWriteJobById
};

const { query } = require('./pool');

const migrationStatements = [
  `
  CREATE TABLE IF NOT EXISTS knowledge_entries (
    id UUID PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    tags TEXT[] NOT NULL DEFAULT '{}',
    source VARCHAR(120) NOT NULL,
    created_by VARCHAR(120) NOT NULL DEFAULT 'admin-ui',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  `,
  `
  CREATE TABLE IF NOT EXISTS draft_artifacts (
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL,
    user_message TEXT NOT NULL,
    answer TEXT NOT NULL,
    context_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    source_references JSONB NOT NULL DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'draft'
      CHECK (status IN ('draft', 'in_review', 'approved', 'rejected', 'published')),
    created_by VARCHAR(120) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_by VARCHAR(120),
    reviewed_at TIMESTAMPTZ,
    approved_by VARCHAR(120),
    approved_at TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    model_name TEXT NOT NULL,
    prompt_version TEXT NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb
  );
  `,
  `
  CREATE TABLE IF NOT EXISTS draft_state_events (
    id BIGSERIAL PRIMARY KEY,
    draft_id UUID NOT NULL REFERENCES draft_artifacts(id) ON DELETE CASCADE,
    from_status TEXT
      CHECK (from_status IS NULL OR from_status IN ('draft', 'in_review', 'approved', 'rejected', 'published')),
    to_status TEXT NOT NULL
      CHECK (to_status IN ('draft', 'in_review', 'approved', 'rejected', 'published')),
    actor VARCHAR(120) NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  `,
  `
  CREATE TABLE IF NOT EXISTS draft_write_jobs (
    id UUID PRIMARY KEY,
    draft_id UUID NOT NULL UNIQUE REFERENCES draft_artifacts(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending'
      CHECK (status IN ('pending', 'processing', 'succeeded', 'failed')),
    retry_count INTEGER NOT NULL DEFAULT 0,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ
  );
  `,
  `
  CREATE TABLE IF NOT EXISTS idempotency_records (
    key TEXT NOT NULL,
    operation TEXT NOT NULL,
    resource_id UUID NOT NULL,
    request_hash TEXT NOT NULL,
    response_status INTEGER NOT NULL,
    response_body JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (key, operation)
  );
  `,
  `
  CREATE INDEX IF NOT EXISTS idx_drafts_session_created_at
    ON draft_artifacts (session_id, created_at DESC);
  `,
  `
  CREATE INDEX IF NOT EXISTS idx_draft_events_draft_id
    ON draft_state_events (draft_id, id);
  `,
  `
  CREATE INDEX IF NOT EXISTS idx_draft_write_jobs_status_created_at
    ON draft_write_jobs (status, created_at);
  `
];

const runMigrations = async () => {
  for (const statement of migrationStatements) {
    await query(statement);
  }
};

module.exports = { runMigrations };

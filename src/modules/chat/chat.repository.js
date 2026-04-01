const { query, withTransaction } = require('../../core/db/pool');

const normalizeTimestamp = (value) => (value ? new Date(value).toISOString() : null);

const toDraftArtifact = (row) => ({
  id: row.id,
  status: row.status,
  createdAt: normalizeTimestamp(row.created_at),
  userMessage: row.user_message,
  answer: row.answer,
  references: Array.isArray(row.source_references)
    ? row.source_references.map((ref) => ({
        id: ref.id,
        title: ref.title,
        source: ref.source
      }))
    : []
});

const tokenize = (value) => {
  return value
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length > 1);
};

const findRelevantKnowledge = async (question, limit = 3) => {
  const { rows } = await query(
    `
    SELECT id, title, content, source, updated_at
    FROM knowledge_entries
    ORDER BY updated_at DESC
    LIMIT 50
    `
  );

  if (!rows.length) {
    return [];
  }

  const questionTokens = tokenize(question);

  const scored = rows.map((row) => {
    const text = `${row.title} ${row.content}`.toLowerCase();
    const score = questionTokens.reduce((acc, token) => {
      return text.includes(token) ? acc + 1 : acc;
    }, 0);

    return {
      ...row,
      score
    };
  });

  const hasMatches = scored.some((item) => item.score > 0);

  const selected = scored
    .sort((a, b) => {
      if (hasMatches && b.score !== a.score) {
        return b.score - a.score;
      }
      return new Date(b.updated_at) - new Date(a.updated_at);
    })
    .slice(0, limit);

  return selected.map((item) => ({
    id: item.id,
    title: item.title,
    source: item.source,
    content: item.content
  }));
};

const createDraftArtifact = async ({
  id,
  sessionId,
  userMessage,
  answer,
  references,
  createdBy,
  modelName,
  promptVersion,
  metadata,
  contextSnapshot
}) => {
  return withTransaction(async (client) => {
    const insertDraftResult = await client.query(
      `
      INSERT INTO draft_artifacts (
        id,
        session_id,
        user_message,
        answer,
        context_snapshot,
        source_references,
        status,
        created_by,
        model_name,
        prompt_version,
        metadata
      )
      VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, 'draft', $7, $8, $9, $10::jsonb)
      RETURNING id, status, created_at, user_message, answer, source_references
      `,
      [
        id,
        sessionId,
        userMessage,
        answer,
        JSON.stringify(contextSnapshot),
        JSON.stringify(references),
        createdBy,
        modelName,
        promptVersion,
        JSON.stringify(metadata)
      ]
    );

    await client.query(
      `
      INSERT INTO draft_state_events (draft_id, from_status, to_status, actor, reason)
      VALUES ($1, NULL, 'draft', $2, NULL)
      `,
      [id, createdBy]
    );

    return toDraftArtifact(insertDraftResult.rows[0]);
  });
};

module.exports = {
  findRelevantKnowledge,
  createDraftArtifact
};

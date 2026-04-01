const { randomUUID } = require('crypto');
const { query } = require('../../core/db/pool');

const normalizeTimestamp = (value) => (value ? new Date(value).toISOString() : null);

const mapKnowledgeItem = (row) => ({
  id: row.id,
  title: row.title,
  content: row.content,
  tags: Array.isArray(row.tags) ? row.tags : [],
  source: row.source,
  updatedAt: normalizeTimestamp(row.updated_at)
});

const listKnowledge = async () => {
  const { rows } = await query(
    `
    SELECT id, title, content, tags, source, updated_at
    FROM knowledge_entries
    ORDER BY updated_at DESC
    `
  );

  return rows.map(mapKnowledgeItem);
};

const createKnowledge = async ({ title, content, tags, source, createdBy }) => {
  const id = randomUUID();

  await query(
    `
    INSERT INTO knowledge_entries (id, title, content, tags, source, created_by, updated_at)
    VALUES ($1, $2, $3, $4::text[], $5, $6, NOW())
    `,
    [id, title, content, tags, source, createdBy]
  );

  return { id };
};

const deleteKnowledge = async (id) => {
  const result = await query(
    `
    DELETE FROM knowledge_entries
    WHERE id = $1
    `,
    [id]
  );

  return result.rowCount > 0;
};

module.exports = {
  listKnowledge,
  createKnowledge,
  deleteKnowledge
};

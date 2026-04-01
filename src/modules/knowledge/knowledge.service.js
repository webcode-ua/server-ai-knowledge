const { AppError } = require('../../core/errors/app-error');
const knowledgeRepository = require('./knowledge.repository');

const listKnowledge = async () => {
  const items = await knowledgeRepository.listKnowledge();
  return { items };
};

const createKnowledge = async (payload) => {
  return knowledgeRepository.createKnowledge(payload);
};

const deleteKnowledge = async (id) => {
  const deleted = await knowledgeRepository.deleteKnowledge(id);

  if (!deleted) {
    throw new AppError(404, 'not_found', `Knowledge entry ${id} was not found`);
  }

  return { ok: true };
};

module.exports = {
  listKnowledge,
  createKnowledge,
  deleteKnowledge
};

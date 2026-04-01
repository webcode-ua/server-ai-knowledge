const { asyncHandler } = require('../../core/utils/async-handler');
const { validate } = require('../../core/utils/validation');
const knowledgeService = require('./knowledge.service');
const { createKnowledgeRequestSchema, knowledgeIdParamsSchema } = require('./knowledge.schema');

const listKnowledge = asyncHandler(async (_req, res) => {
  const result = await knowledgeService.listKnowledge();
  res.status(200).json(result);
});

const createKnowledge = asyncHandler(async (req, res) => {
  const payload = validate(
    createKnowledgeRequestSchema,
    req.body,
    'Invalid create knowledge payload'
  );
  const result = await knowledgeService.createKnowledge(payload);
  res.status(201).json(result);
});

const deleteKnowledge = asyncHandler(async (req, res) => {
  const params = validate(knowledgeIdParamsSchema, req.params, 'Invalid knowledge id');
  const result = await knowledgeService.deleteKnowledge(params.id);
  res.status(200).json(result);
});

module.exports = {
  listKnowledge,
  createKnowledge,
  deleteKnowledge
};

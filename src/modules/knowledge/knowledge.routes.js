const { Router } = require('express');
const knowledgeController = require('./knowledge.controller');

const knowledgeRouter = Router();

knowledgeRouter.get('/v1/knowledge', knowledgeController.listKnowledge);
knowledgeRouter.post('/v1/knowledge', knowledgeController.createKnowledge);
knowledgeRouter.delete('/v1/knowledge/:id', knowledgeController.deleteKnowledge);

module.exports = { knowledgeRouter };

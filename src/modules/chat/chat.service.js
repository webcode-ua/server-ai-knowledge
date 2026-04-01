const { randomUUID } = require('crypto');
const chatRepository = require('./chat.repository');
const cerebrasClient = require('./cerebras.client');

const createChatDraft = async ({ question, sessionId, userId }) => {
  const normalizedSessionId = sessionId || randomUUID();
  const knowledgeRefs = await chatRepository.findRelevantKnowledge(question, 3);
  const generation = await cerebrasClient.generateAnswer({
    question,
    contextRefs: knowledgeRefs
  });

  const draft = await chatRepository.createDraftArtifact({
    id: randomUUID(),
    sessionId: normalizedSessionId,
    userMessage: question,
    answer: generation.text,
    references: knowledgeRefs.map((item) => ({
      id: item.id,
      title: item.title,
      source: item.source
    })),
    createdBy: userId,
    modelName: generation.modelName,
    promptVersion: generation.promptVersion,
    metadata: {
      fallbackUsed: generation.fallbackUsed,
      generator: 'cerebras'
    },
    contextSnapshot: {
      matchedKnowledgeIds: knowledgeRefs.map((item) => item.id),
      generatedAt: new Date().toISOString()
    }
  });

  return {
    sessionId: normalizedSessionId,
    draft
  };
};

module.exports = { createChatDraft };

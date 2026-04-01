const { validate } = require('../../core/utils/validation');
const { asyncHandler } = require('../../core/utils/async-handler');
const { chatRequestSchema } = require('./chat.schema');
const chatService = require('./chat.service');

const createChatDraft = asyncHandler(async (req, res) => {
  const payload = validate(chatRequestSchema, req.body, 'Invalid chat request payload');
  const result = await chatService.createChatDraft(payload);
  res.status(200).json(result);
});

module.exports = { createChatDraft };

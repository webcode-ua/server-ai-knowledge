const { Router } = require('express');
const chatController = require('./chat.controller');

const chatRouter = Router();

chatRouter.post('/v1/chat', chatController.createChatDraft);

module.exports = { chatRouter };

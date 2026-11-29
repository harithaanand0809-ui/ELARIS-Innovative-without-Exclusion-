const express = require('express');
const router = express.Router();
const teacherAiController = require('../controllers/teacherAiController');

// GET /api/teacher/ai/history
router.get('/history', teacherAiController.getChatHistory);

// POST /api/teacher/ai/chat
router.post('/chat', teacherAiController.sendMessage);

// POST /api/teacher/ai/new
router.post('/new', teacherAiController.newChat);

// POST /api/teacher/ai/clear
router.post('/clear', teacherAiController.clearChat);

// GET /api/teacher/ai/:conversationId
router.get('/:conversationId', teacherAiController.getConversationById);

// DELETE /api/teacher/ai/:conversationId
router.delete('/:conversationId', teacherAiController.deleteConversation);

module.exports = router;

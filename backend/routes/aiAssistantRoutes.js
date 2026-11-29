const express = require('express');
const router = express.Router();
const multer = require('multer');
const aiAssistantController = require('../controllers/aiAssistantController');

// Memory storage for fast Gemini multimodal processing
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('audio/')) {
      cb(null, true);
    } else {
      cb(new Error('Only images (JPG, PNG, WEBP) and audio recordings are accepted.'));
    }
  },
});

router.get('/history', aiAssistantController.getChatHistory);
router.get('/:conversationId', aiAssistantController.getConversationById);
router.delete('/:conversationId', aiAssistantController.deleteConversation);
router.post('/chat', upload.single('image'), aiAssistantController.sendMessage);
router.post('/chat/stream', upload.single('image'), aiAssistantController.streamMessage);
router.post('/regenerate', aiAssistantController.regenerateMessage);
router.post('/voice', upload.single('audio'), aiAssistantController.voiceChat);
router.post('/new', aiAssistantController.newChat);
router.post('/clear', aiAssistantController.clearChat);

module.exports = router;

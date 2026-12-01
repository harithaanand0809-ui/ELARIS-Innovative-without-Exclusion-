const StudentAiChat = require('../models/StudentAiChat');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const {
  askAcademicAssistant,
  streamAcademicAssistant,
  generateSmartTitle,
} = require('../utils/geminiAi');
const { verifyAccessToken } = require('../utils/auth');

const GENERIC_TITLES = [
  'new study topic',
  'new discussion',
  'academic study session',
  'academic q&a',
  'new chat',
  'new topic',
  'discussion',
  'study session',
  'untitled chat',
  'academic discussion',
  'academic q & a',
];

// Helper to resolve current authenticated student
const resolveStudent = async (req) => {
  if (req.user && req.user.userId) {
    const u = await User.findOne({ userId: req.user.userId }).lean();
    if (u) return u;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const decoded = verifyAccessToken(authHeader.split(' ')[1]);
      if (decoded && decoded.userId) {
        const u = await User.findOne({ userId: decoded.userId }).lean();
        if (u) return u;
      }
    } catch (e) {
      // ignore
    }
  }
  const fallbackId = req.headers['x-student-id'] || req.headers['x-user-id'];
  if (fallbackId) {
    const u = await User.findOne({ userId: fallbackId }).lean();
    if (u) return u;
  }
  // Default to primary demo student if testing
  return await User.findOne({ userId: 'usr-student-001' }).lean();
};

/**
 * GET /api/ai/chat/history or /api/student/ai-assistant/history
 * Returns all conversations list for the student, and the active session messages
 */
exports.getChatHistory = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    if (!student) {
      return res.status(401).json({ error: 'Student authentication required.' });
    }

    // Find all conversations for this student
    const allChats = await StudentAiChat.find({
      studentId: student.userId,
    })
      .sort({ updatedAt: -1 })
      .lean();

    // Find the currently active chat or most recently updated
    let activeChat = allChats.find((c) => c.active) || allChats[0];

    // If no chat exists at all, create an initial one
    if (!activeChat) {
      const welcomeText = 'Hey! 👋 What would you like to learn today?';

      const newDoc = await StudentAiChat.create({
        chatId: `chat-${student.userId}-${Date.now()}`,
        studentId: student.userId,
        studentName: student.name,
        department: student.department || 'General Studies',
        academicYear: student.yearOfStudy || student.academicYear || '1st Year',
        semester: 1,
        title: 'New Study Topic',
        messages: [
          {
            messageId: `msg-ai-${Date.now()}`,
            sender: 'ai',
            text: welcomeText,
            timestamp: new Date(),
          },
        ],
        active: true,
      });

      activeChat = newDoc.toObject();
      allChats.unshift(activeChat);
    }

    // Map conversation summaries
    const conversations = allChats.map((c) => ({
      chatId: c.chatId,
      title: c.title || 'Academic Q&A',
      active: c.chatId === (activeChat ? activeChat.chatId : ''),
      updatedAt: c.updatedAt,
      messageCount: c.messages ? c.messages.length : 0,
      lastMessage: c.messages && c.messages.length > 0 ? c.messages[c.messages.length - 1].text.slice(0, 60) : '',
    }));

    res.json({
      success: true,
      chatId: activeChat.chatId,
      title: activeChat.title,
      messages: activeChat.messages,
      conversations,
      studentContext: {
        name: student.name,
        department: activeChat.department || student.department || 'Engineering',
        academicYear: activeChat.academicYear || student.yearOfStudy || '1st Year',
      },
    });
  } catch (err) {
    console.error('Error fetching chat history:', err);
    res.status(500).json({ error: 'Failed to load chat history: ' + err.message });
  }
};

/**
 * GET /api/ai/chat/:conversationId
 * Loads specific conversation by chatId
 */
exports.getConversationById = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { conversationId } = req.params;

    const chat = await StudentAiChat.findOne({
      chatId: conversationId,
      studentId: student.userId,
    });

    if (!chat) {
      return res.status(404).json({ error: 'Conversation not found or access denied.' });
    }

    // Set this conversation active and others inactive
    await StudentAiChat.updateMany(
      { studentId: student.userId },
      { $set: { active: false } }
    );
    chat.active = true;
    await chat.save();

    res.json({
      success: true,
      chatId: chat.chatId,
      title: chat.title,
      messages: chat.messages,
      studentContext: {
        name: student.name,
        department: chat.department,
        academicYear: chat.academicYear,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load conversation: ' + err.message });
  }
};

/**
 * DELETE /api/ai/chat/:conversationId
 * Deletes conversation owned by student
 */
exports.deleteConversation = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { conversationId } = req.params;

    const result = await StudentAiChat.deleteOne({
      chatId: conversationId,
      studentId: student.userId,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Conversation not found or access denied.' });
    }

    res.json({
      success: true,
      message: 'Conversation deleted successfully.',
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete conversation: ' + err.message });
  }
};

/**
 * POST /api/ai/chat or /api/student/ai-assistant/chat
 * Accepts text questions, images (file upload or base64), and audio speech input
 */
exports.sendMessage = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    if (!student) {
      return res.status(401).json({ error: 'Student authentication required.' });
    }

    const { text, chatId, imageBase64, imageMimeType, audioText } = req.body;
    const userPrompt = (text || audioText || '').trim();

    // Check if an image or audio was uploaded
    let processedImage = null;
    let storedImageUrl = '';

    if (req.file) {
      if (req.file.mimetype.startsWith('image/')) {
        processedImage = {
          mimeType: req.file.mimetype,
          base64: req.file.buffer.toString('base64'),
        };
        storedImageUrl = `data:${req.file.mimetype};base64,${processedImage.base64}`;
      }
    } else if (imageBase64) {
      processedImage = {
        mimeType: imageMimeType || 'image/jpeg',
        base64: imageBase64.replace(/^data:image\/[a-z]+;base64,/, ''),
      };
      storedImageUrl = imageBase64;
    }

    if (!userPrompt && !processedImage) {
      return res.status(400).json({ error: 'Please provide an academic question or upload an image.' });
    }

    // Find or create chat session
    let chat;
    if (chatId) {
      chat = await StudentAiChat.findOne({ chatId, studentId: student.userId });
    }
    if (!chat) {
      chat = await StudentAiChat.findOne({ studentId: student.userId, active: true }).sort({ updatedAt: -1 });
    }
    if (!chat) {
      chat = await StudentAiChat.create({
        chatId: `chat-${student.userId}-${Date.now()}`,
        studentId: student.userId,
        studentName: student.name,
        department: student.department || 'General Studies',
        academicYear: student.yearOfStudy || student.academicYear || '1st Year',
        messages: [],
        active: true,
      });
    }

    // Ensure this chat is active and others are inactive
    await StudentAiChat.updateMany(
      { studentId: student.userId, chatId: { $ne: chat.chatId } },
      { $set: { active: false } }
    );
    chat.active = true;

    // Snapshot prior history before appending current message
    const priorHistory = [...chat.messages];
    const priorStudentMsgs = priorHistory.filter((m) => m.sender === 'student');
    const isGenericTitle =
      !chat.title ||
      GENERIC_TITLES.includes(chat.title.trim().toLowerCase()) ||
      chat.title.startsWith('chat-') ||
      chat.title.length <= 3;

    // Record student message
    const studentMsg = {
      messageId: `msg-usr-${Date.now()}`,
      sender: 'student',
      text: userPrompt || 'Please explain this attached diagram / question step-by-step.',
      imageUrl: storedImageUrl,
      timestamp: new Date(),
    };
    chat.messages.push(studentMsg);

    // Determine portal persona (Returning Learner vs Student)
    let portalType = 'student';
    if (
      student.role === 'returning_learner' ||
      (student.email && student.email.includes('return')) ||
      (req.headers['x-portal-type'] && req.headers['x-portal-type'].includes('return')) ||
      (req.baseUrl && req.baseUrl.includes('returning-learner')) ||
      (req.originalUrl && req.originalUrl.includes('returning-learner')) ||
      (req.body && req.body.portalType === 'returning_learner')
    ) {
      portalType = 'returning_learner';
    }

    // Call Gemini with subject-aware academic engine & generate dynamic title in parallel
    const [smartTitle, aiResponseText] = await Promise.all([
      (priorStudentMsgs.length === 0 || isGenericTitle) && userPrompt
        ? generateSmartTitle(userPrompt).catch((err) => {
            console.warn('Smart title generation error:', err.message);
            return null;
          })
        : Promise.resolve(null),
      askAcademicAssistant({
        portalType,
        studentName: student.name,
        department: chat.department || student.department || (portalType === 'returning_learner' ? 'Continuing Education & Bridge Studies' : 'General Studies'),
        academicYear: chat.academicYear || student.yearOfStudy || 'Current Academic Year',
        semester: 1,
        userMessage: userPrompt || 'Explain the attached problem or diagram step-by-step.',
        conversationHistory: priorHistory,
        image: processedImage,
      }),
    ]);

    if (smartTitle) {
      chat.title = smartTitle;
    }

    // Record AI response
    const aiMsg = {
      messageId: `msg-ai-${Date.now()}`,
      sender: 'ai',
      text: aiResponseText,
      timestamp: new Date(),
    };
    chat.messages.push(aiMsg);
    chat.updatedAt = new Date();
    await chat.save();

    res.json({
      success: true,
      chatId: chat.chatId,
      title: chat.title,
      studentMessage: studentMsg,
      responseMessage: aiMsg,
      messages: chat.messages,
    });
  } catch (err) {
    console.error('Error generating AI study assistant reply:', err);
    res.status(500).json({ error: 'Gemini AI Error: ' + err.message });
  }
};

/**
 * POST /api/ai/chat/stream or /api/student/ai-assistant/chat/stream
 * Server-Sent Events (SSE) streaming endpoint
 */
exports.streamMessage = async (req, res) => {
  let isClosed = false;
  let accumulatedText = '';
  let aiMsgId = `msg-ai-${Date.now()}`;
  let currentChat = null;

  try {
    const student = await resolveStudent(req);
    if (!student) {
      return res.status(401).json({ error: 'Student authentication required.' });
    }

    const { text, chatId, imageBase64, imageMimeType, audioText } = req.body;
    const userPrompt = (text || audioText || '').trim();

    // Multimodal image processing
    let processedImage = null;
    let storedImageUrl = '';

    if (req.file) {
      if (req.file.mimetype.startsWith('image/')) {
        processedImage = {
          mimeType: req.file.mimetype,
          base64: req.file.buffer.toString('base64'),
        };
        storedImageUrl = `data:${req.file.mimetype};base64,${processedImage.base64}`;
      }
    } else if (imageBase64) {
      processedImage = {
        mimeType: imageMimeType || 'image/jpeg',
        base64: imageBase64.replace(/^data:image\/[a-z]+;base64,/, ''),
      };
      storedImageUrl = imageBase64;
    }

    if (!userPrompt && !processedImage) {
      return res.status(400).json({ error: 'Please provide a question or upload an image.' });
    }

    // Resolve or create chat
    let chat;
    if (chatId) {
      chat = await StudentAiChat.findOne({ chatId, studentId: student.userId });
    }
    if (!chat) {
      chat = await StudentAiChat.findOne({ studentId: student.userId, active: true }).sort({ updatedAt: -1 });
    }
    if (!chat) {
      chat = await StudentAiChat.create({
        chatId: `chat-${student.userId}-${Date.now()}`,
        studentId: student.userId,
        studentName: student.name,
        department: student.department || 'General Studies',
        academicYear: student.yearOfStudy || student.academicYear || '1st Year',
        messages: [],
        active: true,
      });
    }

    currentChat = chat;

    // Ensure active status
    await StudentAiChat.updateMany(
      { studentId: student.userId, chatId: { $ne: chat.chatId } },
      { $set: { active: false } }
    );
    chat.active = true;

    // Snapshot prior history
    const priorHistory = [...chat.messages];
    const priorStudentMsgs = priorHistory.filter((m) => m.sender === 'student');
    const isGenericTitle =
      !chat.title ||
      GENERIC_TITLES.includes(chat.title.trim().toLowerCase()) ||
      chat.title.startsWith('chat-') ||
      chat.title.length <= 3;

    // Record student message
    const studentMsg = {
      messageId: `msg-usr-${Date.now()}`,
      sender: 'student',
      text: userPrompt || 'Please explain this attached diagram / question step-by-step.',
      imageUrl: storedImageUrl,
      timestamp: new Date(),
    };
    chat.messages.push(studentMsg);
    await chat.save();

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    // Listen for client abort / disconnect
    req.on('close', async () => {
      isClosed = true;
      if (accumulatedText && currentChat) {
        try {
          // Persist the partial message generated so far
          const partialMsg = {
            messageId: aiMsgId,
            sender: 'ai',
            text: accumulatedText,
            timestamp: new Date(),
          };
          currentChat.messages.push(partialMsg);
          currentChat.updatedAt = new Date();
          await currentChat.save();
        } catch (saveErr) {
          console.error('Error saving partial message on abort:', saveErr);
        }
      }
    });

    // Send initial start event
    res.write(
      `data: ${JSON.stringify({
        type: 'start',
        chatId: chat.chatId,
        title: chat.title,
        studentMessage: studentMsg,
        aiMessageId: aiMsgId,
      })}\n\n`
    );

    // Dynamic title generator in parallel
    const titlePromise =
      (priorStudentMsgs.length === 0 || isGenericTitle) && userPrompt
        ? generateSmartTitle(userPrompt).catch(() => null)
        : Promise.resolve(null);

    // Determine portal persona (Returning Learner vs Student)
    let portalType = 'student';
    if (
      student.role === 'returning_learner' ||
      (student.email && student.email.includes('return')) ||
      (req.headers['x-portal-type'] && req.headers['x-portal-type'].includes('return')) ||
      (req.baseUrl && req.baseUrl.includes('returning-learner')) ||
      (req.originalUrl && req.originalUrl.includes('returning-learner')) ||
      (req.body && req.body.portalType === 'returning_learner')
    ) {
      portalType = 'returning_learner';
    }

    // Stream generation from Gemini
    accumulatedText = await streamAcademicAssistant({
      portalType,
      studentName: student.name,
      department: chat.department || student.department || (portalType === 'returning_learner' ? 'Continuing Education & Bridge Studies' : 'General Studies'),
      academicYear: chat.academicYear || student.yearOfStudy || 'Current Academic Year',
      semester: 1,
      userMessage: userPrompt || 'Explain the attached problem or diagram step-by-step.',
      conversationHistory: priorHistory,
      image: processedImage,
      onChunk: (chunkText) => {
        if (!isClosed) {
          res.write(
            `data: ${JSON.stringify({
              type: 'chunk',
              text: chunkText,
            })}\n\n`
          );
        }
      },
    });

    if (isClosed) return;

    // Apply smart title if generated
    const smartTitle = await titlePromise;
    if (smartTitle) {
      chat.title = smartTitle;
    }

    // Save completed AI message to MongoDB
    const aiMsg = {
      messageId: aiMsgId,
      sender: 'ai',
      text: accumulatedText,
      timestamp: new Date(),
    };
    chat.messages.push(aiMsg);
    chat.updatedAt = new Date();
    await chat.save();

    // Send completion event
    res.write(
      `data: ${JSON.stringify({
        type: 'done',
        chatId: chat.chatId,
        title: chat.title,
        messageId: aiMsgId,
        fullText: accumulatedText,
        messages: chat.messages,
      })}\n\n`
    );
    res.end();
  } catch (err) {
    console.error('SSE Streaming error:', err);
    if (!res.headersSent) {
      return res.status(500).json({ error: 'AI Streaming Error: ' + err.message });
    }
    if (!isClosed) {
      res.write(
        `data: ${JSON.stringify({
          type: 'error',
          error: err.message || 'Streaming interrupted.',
        })}\n\n`
      );
      res.end();
    }
  }
};

/**
 * POST /api/ai/chat/regenerate
 * Drops the last AI response and regenerates an updated response for the preceding student message
 */
exports.regenerateMessage = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { chatId } = req.body;

    const chat = await StudentAiChat.findOne({ chatId, studentId: student.userId });
    if (!chat || chat.messages.length === 0) {
      return res.status(404).json({ error: 'Conversation not found or has no messages.' });
    }

    // Remove the last AI message if present
    if (chat.messages[chat.messages.length - 1].sender === 'ai') {
      chat.messages.pop();
    }

    // Find the preceding student message
    const lastStudentMsg = chat.messages[chat.messages.length - 1];
    if (!lastStudentMsg || lastStudentMsg.sender !== 'student') {
      return res.status(400).json({ error: 'No student question found to regenerate.' });
    }

    const priorHistory = chat.messages.slice(0, -1);

    const aiResponseText = await askAcademicAssistant({
      studentName: student.name,
      department: chat.department || student.department || 'General Studies',
      academicYear: chat.academicYear || student.yearOfStudy || '1st Year',
      semester: 1,
      userMessage: lastStudentMsg.text,
      conversationHistory: priorHistory,
    });

    const aiMsg = {
      messageId: `msg-ai-${Date.now()}`,
      sender: 'ai',
      text: aiResponseText,
      timestamp: new Date(),
    };
    chat.messages.push(aiMsg);
    chat.updatedAt = new Date();
    await chat.save();

    res.json({
      success: true,
      chatId: chat.chatId,
      title: chat.title,
      messages: chat.messages,
      responseMessage: aiMsg,
    });
  } catch (err) {
    res.status(500).json({ error: 'Regeneration failed: ' + err.message });
  }
};

/**
 * POST /api/ai/chat/voice
 * Handles voice recording questions
 */
exports.voiceChat = async (req, res) => {
  return exports.sendMessage(req, res);
};

/**
 * POST /api/ai/chat/new or /api/student/ai-assistant/new
 * Starts a new fresh conversation
 */
exports.newChat = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    // Deactivate previous chats
    await StudentAiChat.updateMany(
      { studentId: student.userId },
      { $set: { active: false } }
    );

    const welcomeText = 'Hey! 👋 What would you like to learn today?';
    const newChat = await StudentAiChat.create({
      chatId: `chat-${student.userId}-${Date.now()}`,
      studentId: student.userId,
      studentName: student.name,
      department: student.department || 'Engineering',
      academicYear: student.yearOfStudy || student.academicYear || '1st Year',
      title: 'New Study Topic',
      messages: [
        {
          messageId: `msg-ai-${Date.now()}`,
          sender: 'ai',
          text: welcomeText,
          timestamp: new Date(),
        },
      ],
      active: true,
    });

    res.json({
      success: true,
      chatId: newChat.chatId,
      title: newChat.title,
      messages: newChat.messages,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to start new chat: ' + err.message });
  }
};

/**
 * POST /api/ai/chat/clear or /api/student/ai-assistant/clear
 * Clears current conversation messages
 */
exports.clearChat = async (req, res) => {
  try {
    const student = await resolveStudent(req);
    const { chatId } = req.body;
    const query = chatId
      ? { chatId, studentId: student.userId }
      : { studentId: student.userId, active: true };

    const chat = await StudentAiChat.findOne(query).sort({ updatedAt: -1 });
    if (chat) {
      chat.messages = [
        {
          messageId: `msg-ai-${Date.now()}`,
          sender: 'ai',
          text: 'Hey! 👋 What would you like to learn today?',
          timestamp: new Date(),
        },
      ];
      chat.updatedAt = new Date();
      await chat.save();
      return res.json({ success: true, messages: chat.messages });
    }
    res.json({ success: true, messages: [] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to clear chat: ' + err.message });
  }
};

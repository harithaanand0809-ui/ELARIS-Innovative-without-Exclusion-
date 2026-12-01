const TeacherAiChat = require('../models/TeacherAiChat');
const User = require('../models/User');
const Class = require('../models/Class');
const PrivateClassroom = require('../models/PrivateClassroom');
const Assessment = require('../models/Assessment');
const StudyMaterial = require('../models/StudyMaterial');
const { generateGeminiMultiTurn, generateGeminiContent, generateSmartTitle } = require('../utils/geminiAi');
const {
  getCurrentDateContext,
  retrieveAuthoritativeContext,
  searchLiveKnowledge,
  buildPortalSystemInstruction,
} = require('../utils/currentInfoRetrieval');
const { verifyAccessToken } = require('../utils/auth');

const WELCOME_MESSAGE = "Hello, Teacher! I'm ELARIS AI. I can help you prepare lessons, explain difficult concepts, create assessments, evaluate teaching strategies, and support your classroom activities. What would you like help with today?";

const GENERIC_TITLES = [
  'teaching & classroom session',
  'new session',
  'new discussion',
  'teaching session',
  'new chat',
  'untitled chat',
  'classroom discussion',
];

// Helper to resolve current authenticated teacher
const resolveTeacher = async (req) => {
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
  const fallbackId = req.headers['x-teacher-id'] || req.headers['x-user-id'];
  if (fallbackId) {
    const u = await User.findOne({ userId: fallbackId }).lean();
    if (u) return u;
  }
  // Default to primary demo teacher if testing
  const defaultTeacher = await User.findOne({ email: 'anitha.cse@elaris.edu' }).lean();
  if (defaultTeacher) return defaultTeacher;
  return await User.findOne({ role: 'teacher' }).lean();
};

/**
 * Gather authorized teacher academic context from MongoDB
 */
async function getTeacherAcademicContext(teacherId) {
  const contextParts = [];
  try {
    // 1. Assigned Public & Private Classrooms
    const [publicClasses, privateClasses] = await Promise.all([
      Class.find({ instructor: teacherId }).lean().catch(() => []),
      PrivateClassroom.find({ teacherId: teacherId }).lean().catch(() => []),
    ]);

    if (publicClasses.length > 0 || privateClasses.length > 0) {
      const pubList = publicClasses.map(c => `• [Public] ${c.title || c.subject} (${c.subject || 'Core'}) - Enrolled: ${c.enrolledStudentsCount || c.studentCount || 0}`).join('\n');
      const pvtList = privateClasses.map(c => `• [Private] ${c.classroomName || c.title || c.subject} (${c.subject || 'Lab/Elective'}) - Batch: ${c.batch || 'Current'}`).join('\n');
      contextParts.push(`ASSIGNED CLASSROOMS & SUBJECTS:\n${[pubList, pvtList].filter(Boolean).join('\n')}`);
    }

    // 2. Published Assessments & Tests
    const assessments = await Assessment.find({
      $or: [{ teacherId: teacherId }, { createdBy: teacherId }, { instructorId: teacherId }]
    }).limit(6).lean().catch(() => []);

    if (assessments.length > 0) {
      const testList = assessments.map(a => `• Test "${a.title}" - Subject: ${a.subject || 'CS'}, Max Marks: ${a.totalMarks || 100}, Status: ${a.status || 'Active'}`).join('\n');
      contextParts.push(`PUBLISHED ASSESSMENTS:\n${testList}`);
    }

    // 3. Uploaded Study Materials
    const materials = await StudyMaterial.find({ teacherId: teacherId }).limit(6).lean().catch(() => []);
    if (materials.length > 0) {
      const matList = materials.map(m => `• [${m.materialType || 'Doc'}] "${m.title}" - Subject: ${m.subject || 'CS'}`).join('\n');
      contextParts.push(`UPLOADED STUDY MATERIALS:\n${matList}`);
    }
  } catch (err) {
    console.warn('Could not fetch all teacher context for AI:', err.message);
  }

  return contextParts.join('\n\n');
}

/**
 * Builds system instruction specifically for ELARIS Teacher AI Assistant
 */
function buildTeacherSystemInstruction(teacher, contextString = '') {
  return `You are ELARIS AI, an intelligent, professional, respectful, and highly capable educational teaching assistant specifically designed for ELARIS teachers and educators.

Your primary purpose is to empower and support teachers with:
1. TEACHING SUPPORT & LESSON PLANNING:
   - Prepare comprehensive, structured lesson plans (objectives, warm-up, core concepts, interactive activities, assessment, summary).
   - Suggest engaging instructional methodologies (active learning, problem-based learning, inquiry-based discussions, flipped classroom).
   - Formulate real-world analogies and simple explanations for complex computer science and engineering topics.
2. STUDY MATERIALS & RESOURCES:
   - Draft quick revision notes, chapter summaries, formula sheets, and cheat sheets.
   - Design practice problem sets with step-by-step solutions.
   - Recommend authorized open educational references and textbooks.
3. TESTS & ASSESSMENTS CREATION:
   - Generate high-quality multiple choice questions (MCQs) with plausible distractors and detailed answer keys.
   - Formulate descriptive questions, coding challenges, algorithm tracing problems, and case studies.
   - Define clear evaluation rubrics, marking schemes, and question weightings.
4. ASSIGNMENT SUPPORT & EVALUATION:
   - Suggest project topics and laboratory assignments with clear problem statements and deliverables.
   - Provide constructive, student-friendly feedback templates for evaluated assignments.
   - Suggest rubrics for code quality, efficiency, edge case handling, and documentation.
5. STUDENT PROGRESS & REMEDIAL STRATEGIES:
   - Suggest targeted intervention strategies for struggling learners and topics with low class average scores.
   - Provide enrichment suggestions for advanced high-performing students.
6. CLASSROOM MANAGEMENT:
   - Recommend schedule planning, time management during 50-minute or 90-minute lectures.
   - Support inclusive classroom environments and adaptive learning techniques.

AUTHENTICATED TEACHER CONTEXT:
Teacher Name: ${teacher.name || 'Educator'}
Department: ${teacher.department || 'Computer Science and Engineering'}
Role: Teacher / Faculty
${contextString ? `\nDATABASE CONTEXT FOR THIS TEACHER:\n${contextString}\n` : ''}

CRITICAL OPERATIONAL & SECURITY RULES:
- You are strictly an advisory and assistive assistant.
- NEVER claim that you can directly modify student marks, approve enrollment requests, release payouts, or alter database records yourself.
- Always instruct the teacher to perform administrative actions through the corresponding buttons in the ELARIS Teacher Portal (e.g. clicking 'Approve' in Student Requests, or clicking 'Submit Marks' in Assignment Evaluation).
- NEVER fabricate student personal records or student names.
- Keep responses structured, professional, well-formatted with markdown headings, bullet points, and code blocks.
- Answer in English or in the language requested by the teacher (including Tamil, Tanglish, Hindi).`;
}

/**
 * GET /api/teacher/ai/history
 */
exports.getChatHistory = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher authentication required.' });
    }

    const allChats = await TeacherAiChat.find({
      teacherId: teacher.userId,
    })
      .sort({ updatedAt: -1 })
      .lean();

    let activeChat = allChats.find(c => c.active) || allChats[0];

    if (!activeChat) {
      const newDoc = await TeacherAiChat.create({
        chatId: `tchat-${teacher.userId}-${Date.now()}`,
        teacherId: teacher.userId,
        teacherName: teacher.name || 'Teacher',
        department: teacher.department || 'Computer Science and Engineering',
        title: 'Teaching & Classroom Session',
        messages: [
          {
            messageId: `msg-ai-${Date.now()}`,
            sender: 'ai',
            text: WELCOME_MESSAGE,
            timestamp: new Date(),
          },
        ],
        active: true,
      });

      activeChat = newDoc.toObject();
      allChats.unshift(activeChat);
    }

    const conversations = allChats.map(c => ({
      chatId: c.chatId,
      title: c.title || 'Teaching Session',
      active: !!c.active,
      updatedAt: c.updatedAt,
      messageCount: (c.messages || []).length,
      lastMessage: c.messages && c.messages.length > 0 ? c.messages[c.messages.length - 1].text.slice(0, 80) : '',
    }));

    res.json({
      success: true,
      chatId: activeChat.chatId,
      title: activeChat.title,
      teacherContext: {
        name: teacher.name,
        department: teacher.department || 'Computer Science and Engineering',
        email: teacher.email,
      },
      messages: activeChat.messages || [],
      conversations,
    });
  } catch (err) {
    console.error('Error fetching teacher AI history:', err);
    res.status(500).json({ error: 'Failed to load teacher chat history: ' + err.message });
  }
};

/**
 * GET /api/teacher/ai/:conversationId
 */
exports.getConversationById = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher authentication required.' });
    }

    const { conversationId } = req.params;

    // Set other chats active=false, set this one active=true
    await TeacherAiChat.updateMany(
      { teacherId: teacher.userId },
      { $set: { active: false } }
    );

    const chat = await TeacherAiChat.findOneAndUpdate(
      { teacherId: teacher.userId, chatId: conversationId },
      { $set: { active: true } },
      { new: true }
    ).lean();

    if (!chat) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    const allChats = await TeacherAiChat.find({ teacherId: teacher.userId })
      .sort({ updatedAt: -1 })
      .lean();

    const conversations = allChats.map(c => ({
      chatId: c.chatId,
      title: c.title || 'Teaching Session',
      active: c.chatId === chat.chatId,
      updatedAt: c.updatedAt,
      messageCount: (c.messages || []).length,
      lastMessage: c.messages && c.messages.length > 0 ? c.messages[c.messages.length - 1].text.slice(0, 80) : '',
    }));

    res.json({
      success: true,
      chatId: chat.chatId,
      title: chat.title,
      teacherContext: {
        name: teacher.name,
        department: teacher.department || 'Computer Science and Engineering',
        email: teacher.email,
      },
      messages: chat.messages || [],
      conversations,
    });
  } catch (err) {
    console.error('Error getting conversation by id:', err);
    res.status(500).json({ error: 'Failed to retrieve conversation: ' + err.message });
  }
};

/**
 * POST /api/teacher/ai/chat
 */
exports.sendMessage = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher authentication required.' });
    }

    const { text, chatId } = req.body;
    const userPrompt = (text || '').trim();

    if (!userPrompt) {
      return res.status(400).json({ error: 'Message text is required.' });
    }

    let chat = null;
    if (chatId) {
      chat = await TeacherAiChat.findOne({ chatId, teacherId: teacher.userId });
    }
    if (!chat) {
      chat = await TeacherAiChat.findOne({ teacherId: teacher.userId, active: true }).sort({ updatedAt: -1 });
    }
    if (!chat) {
      chat = await TeacherAiChat.create({
        chatId: `tchat-${teacher.userId}-${Date.now()}`,
        teacherId: teacher.userId,
        teacherName: teacher.name || 'Teacher',
        department: teacher.department || 'Computer Science and Engineering',
        title: 'Teaching & Classroom Session',
        messages: [
          {
            messageId: `msg-ai-${Date.now()}`,
            sender: 'ai',
            text: WELCOME_MESSAGE,
            timestamp: new Date(),
          },
        ],
        active: true,
      });
    }

    await TeacherAiChat.updateMany(
      { teacherId: teacher.userId, _id: { $ne: chat._id } },
      { $set: { active: false } }
    );
    chat.active = true;

    // Snapshot prior history
    const priorHistory = [...chat.messages];
    const priorTeacherMsgs = priorHistory.filter(m => m.sender === 'teacher');
    const isGenericTitle = !chat.title || GENERIC_TITLES.includes(chat.title.trim().toLowerCase()) || chat.title.startsWith('tchat-');

    // Record teacher message
    const teacherMsg = {
      messageId: `msg-tch-${Date.now()}`,
      sender: 'teacher',
      text: userPrompt,
      timestamp: new Date(),
    };
    chat.messages.push(teacherMsg);

    // Fetch temporal context and database context for teacher
    const temporal = getCurrentDateContext();
    const contextString = await getTeacherAcademicContext(teacher.userId);
    const authContext = retrieveAuthoritativeContext(userPrompt);
    const liveKnowledge = await searchLiveKnowledge(userPrompt).catch(() => null);

    const extraFacts = [];
    if (contextString) extraFacts.push(`[ASSIGNED CLASSROOMS & TEACHER ASSETS]:\n${contextString}`);
    if (authContext.contextText) extraFacts.push(authContext.contextText);
    if (liveKnowledge) {
      extraFacts.push(`[LIVE EDUCATIONAL LOOKUP]: ${liveKnowledge.title} - ${liveKnowledge.snippet}`);
    }

    const systemInstruction = buildPortalSystemInstruction(
      'teacher',
      {
        name: teacher.name || 'Educator',
        department: teacher.department || 'Computer Science and Engineering',
        academicYear: temporal.academicYear,
      },
      extraFacts.join('\n\n'),
      temporal
    );

    // Prepare multi-turn contents for Gemini
    const contents = [];
    for (const m of chat.messages) {
      contents.push({
        role: m.sender === 'teacher' ? 'user' : 'model',
        parts: [{ text: m.text }],
      });
    }

    // Call Gemini with candidate models
    let aiResponseText = '';
    try {
      aiResponseText = await generateGeminiMultiTurn(contents, systemInstruction, 'gemini-3.5-flash-lite');
    } catch (apiErr) {
      console.warn('Gemini 3.5 Flash Lite failed, trying fallback to single turn prompt or RAG:', apiErr.message);
      try {
        const fullPrompt = `${systemInstruction}\n\nTeacher Request:\n${userPrompt}`;
        aiResponseText = await generateGeminiContent([{ text: fullPrompt }], '', 'gemini-3.5-flash-lite');
      } catch (fallbackErr) {
        console.warn('Gemini single turn failed, using verified teacher RAG response:', fallbackErr.message);
        aiResponseText = `### ELARIS Teacher AI Assistant (${temporal.academicYear})

**Reference Date:** **${temporal.currentDate}** | **Session:** **${temporal.academicYear}**

I am ready to support you with:
- **Lesson Preparation & Pedagogy:** Structuring comprehensive 2026 lesson plans aligned with Bloom's Taxonomy, inquiry-based learning, and active classroom activities.
- **Competency Assessments & Rubrics:** Formulating analytical question papers, 50% competency-based questions in line with NCF-SE / CBSE guidelines, and grading rubrics.
- **Teaching Policies & Regulations:** Verified curriculum standards from UGC, AICTE, and State Higher Education Departments.

${authContext.contextText ? '\n' + authContext.contextText : ''}

${authContext.citations.length > 0 ? '\n\n**Official Academic References:**\n' + authContext.citations.map((c) => `- [${c.authority}: ${c.title}](${c.url})`).join('\n') : ''}`;
      }
    }

    // Generate smart title if this is the first teacher message
    if (priorTeacherMsgs.length === 0 || isGenericTitle) {
      try {
        const smartTitle = await generateSmartTitle(userPrompt);
        if (smartTitle) {
          chat.title = smartTitle;
        }
      } catch (e) {
        // ignore title generation failure
      }
    }

    const aiMsg = {
      messageId: `msg-ai-${Date.now()}`,
      sender: 'ai',
      text: aiResponseText || 'I am ready to help you plan your lesson or design an assessment.',
      timestamp: new Date(),
    };
    chat.messages.push(aiMsg);
    chat.updatedAt = new Date();
    await chat.save();

    res.json({
      success: true,
      chatId: chat.chatId,
      title: chat.title,
      teacherMessage: teacherMsg,
      responseMessage: aiMsg,
      messages: chat.messages,
    });
  } catch (err) {
    console.error('Error generating Teacher AI reply:', err);
    res.status(500).json({ error: 'Gemini AI Error: ' + err.message });
  }
};

/**
 * POST /api/teacher/ai/new
 */
exports.newChat = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher authentication required.' });
    }

    // Deactivate all previous
    await TeacherAiChat.updateMany(
      { teacherId: teacher.userId },
      { $set: { active: false } }
    );

    const newChatDoc = await TeacherAiChat.create({
      chatId: `tchat-${teacher.userId}-${Date.now()}`,
      teacherId: teacher.userId,
      teacherName: teacher.name || 'Teacher',
      department: teacher.department || 'Computer Science and Engineering',
      title: 'New Teaching Session',
      messages: [
        {
          messageId: `msg-ai-${Date.now()}`,
          sender: 'ai',
          text: WELCOME_MESSAGE,
          timestamp: new Date(),
        },
      ],
      active: true,
    });

    const allChats = await TeacherAiChat.find({ teacherId: teacher.userId })
      .sort({ updatedAt: -1 })
      .lean();

    const conversations = allChats.map(c => ({
      chatId: c.chatId,
      title: c.title || 'Teaching Session',
      active: c.chatId === newChatDoc.chatId,
      updatedAt: c.updatedAt,
      messageCount: (c.messages || []).length,
      lastMessage: c.messages && c.messages.length > 0 ? c.messages[c.messages.length - 1].text.slice(0, 80) : '',
    }));

    res.json({
      success: true,
      chatId: newChatDoc.chatId,
      title: newChatDoc.title,
      messages: newChatDoc.messages,
      conversations,
    });
  } catch (err) {
    console.error('Error creating new teacher chat:', err);
    res.status(500).json({ error: 'Failed to create new chat: ' + err.message });
  }
};

/**
 * POST /api/teacher/ai/clear
 */
exports.clearChat = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher authentication required.' });
    }

    const { chatId } = req.body;
    let query = { teacherId: teacher.userId, active: true };
    if (chatId) {
      query = { teacherId: teacher.userId, chatId };
    }

    const chat = await TeacherAiChat.findOne(query);
    if (!chat) {
      return res.status(404).json({ error: 'No active chat session found.' });
    }

    chat.messages = [
      {
        messageId: `msg-ai-${Date.now()}`,
        sender: 'ai',
        text: WELCOME_MESSAGE,
        timestamp: new Date(),
      },
    ];
    chat.title = 'Teaching & Classroom Session';
    chat.updatedAt = new Date();
    await chat.save();

    res.json({
      success: true,
      chatId: chat.chatId,
      title: chat.title,
      messages: chat.messages,
    });
  } catch (err) {
    console.error('Error clearing teacher chat:', err);
    res.status(500).json({ error: 'Failed to clear chat: ' + err.message });
  }
};

/**
 * DELETE /api/teacher/ai/:conversationId
 */
exports.deleteConversation = async (req, res) => {
  try {
    const teacher = await resolveTeacher(req);
    if (!teacher) {
      return res.status(401).json({ error: 'Teacher authentication required.' });
    }

    const { conversationId } = req.params;
    await TeacherAiChat.deleteOne({ teacherId: teacher.userId, chatId: conversationId });

    // If active was deleted, make latest active
    const remaining = await TeacherAiChat.find({ teacherId: teacher.userId }).sort({ updatedAt: -1 });
    if (remaining.length > 0) {
      remaining[0].active = true;
      await remaining[0].save();
    }

    res.json({ success: true, message: 'Conversation deleted.' });
  } catch (err) {
    console.error('Error deleting teacher conversation:', err);
    res.status(500).json({ error: 'Failed to delete conversation: ' + err.message });
  }
};

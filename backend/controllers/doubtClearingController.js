const DoubtConversation = require('../models/DoubtConversation');
const User = require('../models/User');
const Notification = require('../models/Notification');
const crypto = require('crypto');

// 1. Get Available Teachers for Doubt Clearing
exports.getTeachers = async (req, res) => {
  try {
    let teachers = await User.find({
      role: { $in: ['teacher', 'tutor', 'mentor'] },
      status: 'active'
    }).select('userId name email department designation role qualifications');

    if (!teachers || teachers.length === 0) {
      teachers = [
        {
          userId: 'usr-teacher-001',
          name: 'Ms. Anitha R',
          email: 'anitha.cse@elaris.edu',
          department: 'Computer Science & Engineering',
          designation: 'Assistant Professor',
          role: 'teacher'
        },
        {
          userId: 'usr-tutor-001',
          name: 'Priya Sundaram',
          email: 'priya.tutor@elaris.edu',
          department: 'Mathematics & Computing',
          designation: 'Senior Academic Tutor',
          role: 'tutor'
        },
        {
          userId: 'usr-mentor-001',
          name: 'Dr. A. Ramanathan',
          email: 'ramanathan.mentor@elaris.edu',
          department: 'Higher Education Guidance',
          designation: 'Academic Mentor',
          role: 'mentor'
        }
      ];
    }

    res.json({ success: true, teachers });
  } catch (error) {
    console.error('Error fetching teachers for doubts:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch teachers' });
  }
};

// 2. Create a new Doubt Conversation
exports.createDoubt = async (req, res) => {
  try {
    const studentUser = req.user;
    const { teacherId, subject, title, message } = req.body;

    if (!title || !title.trim() || !message || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Title and question message are required' });
    }

    // Lookup teacher
    let targetTeacher = null;
    if (teacherId) {
      targetTeacher = await User.findOne({ userId: teacherId });
    }
    if (!targetTeacher) {
      targetTeacher = await User.findOne({ role: 'teacher', status: 'active' });
    }

    const tId = targetTeacher ? targetTeacher.userId : (teacherId || 'usr-teacher-001');
    const tName = targetTeacher ? targetTeacher.name : 'Ms. Anitha R';
    const tEmail = targetTeacher ? targetTeacher.email : 'anitha.cse@elaris.edu';

    const convId = `DBC-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const messageId = `MSG-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const studentId = studentUser ? (studentUser.userId || studentUser.studentId || 'ret-learner') : 'ret-learner';
    const studentName = studentUser ? (studentUser.name || 'Returning Learner') : 'Returning Learner';
    const studentEmail = studentUser ? (studentUser.email || '') : '';
    const senderId = studentId;
    const senderName = studentName;

    const newConversation = new DoubtConversation({
      id: convId,
      studentId,
      studentName,
      studentEmail,
      studentPortal: 'returning_learner',
      teacherId: tId,
      teacherName: tName,
      teacherEmail: tEmail,
      subject: (subject && subject.trim()) || 'General Academics',
      title: title.trim(),
      status: 'Sent',
      messages: [
        {
          messageId,
          senderRole: 'student',
          senderId,
          senderName,
          text: message.trim(),
          createdAt: new Date()
        }
      ],
      unreadByTeacher: true,
      unreadByStudent: false,
      lastMessage: message.trim(),
      lastSenderRole: 'student',
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await newConversation.save();

    // Create Notification for Teacher
    try {
      const notifId = `NTF-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      await Notification.create({
        id: notifId,
        studentId: tId, // Target recipient userId
        title: `New Academic Doubt: ${title.trim().slice(0, 40)}`,
        message: `${studentName} asked: "${message.trim().slice(0, 80)}..."`,
        type: 'doubt',
        read: false,
        link: '/teacher/student-requests?tab=doubts'
      });
    } catch (notifErr) {
      console.warn('Could not create notification for teacher:', notifErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Doubt sent to teacher successfully',
      conversation: newConversation
    });
  } catch (error) {
    console.error('Error creating doubt:', error);
    res.status(500).json({ success: false, error: 'Failed to submit doubt' });
  }
};

// 3. Get Student's Doubt Conversations
exports.getStudentDoubts = async (req, res) => {
  try {
    const studentUser = req.user;
    const studentId = studentUser.userId || studentUser.studentId;
    const studentEmail = studentUser.email;

    const conversations = await DoubtConversation.find({
      $or: [
        { studentId },
        { studentEmail: studentEmail ? studentEmail.toLowerCase() : '' }
      ]
    }).sort({ updatedAt: -1 });

    res.json({ success: true, conversations });
  } catch (error) {
    console.error('Error fetching student doubts:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch doubts' });
  }
};

// 4. Get Teacher's Received Doubts
exports.getTeacherDoubts = async (req, res) => {
  try {
    const teacherUser = req.user;
    const teacherId = teacherUser.userId;
    const teacherEmail = teacherUser.email;

    // Retrieve doubts assigned to this teacher or where role is admin/teacher
    let query = {
      $or: [
        { teacherId },
        { teacherEmail: teacherEmail ? teacherEmail.toLowerCase() : '' }
      ]
    };

    // If teacher is viewing, and also wants to see all unassigned or fallback doubts
    if (teacherUser.role === 'teacher' || teacherUser.role === 'admin' || teacherUser.role === 'primary_admin') {
      // In case doubt was assigned to usr-teacher-001 or this teacher
      query = {
        $or: [
          { teacherId },
          { teacherEmail: teacherEmail ? teacherEmail.toLowerCase() : '' },
          { teacherId: 'usr-teacher-001' }
        ]
      };
    }

    const conversations = await DoubtConversation.find(query).sort({ updatedAt: -1 });
    const unreadCount = conversations.filter(c => c.unreadByTeacher).length;

    res.json({ success: true, conversations, unreadCount });
  } catch (error) {
    console.error('Error fetching teacher doubts:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch doubts' });
  }
};

// 5. Get Single Doubt Conversation by ID & Mark Read
exports.getDoubtById = async (req, res) => {
  try {
    const { id } = req.params;
    const currentUser = req.user;

    const conversation = await DoubtConversation.findOne({ id });
    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Doubt conversation not found' });
    }

    const isTeacher = ['teacher', 'tutor', 'mentor', 'admin'].includes(currentUser.role);
    if (isTeacher) {
      if (conversation.unreadByTeacher) {
        conversation.unreadByTeacher = false;
        await conversation.save();
      }
    } else {
      if (conversation.unreadByStudent) {
        conversation.unreadByStudent = false;
        await conversation.save();
      }
    }

    res.json({ success: true, conversation });
  } catch (error) {
    console.error('Error fetching doubt conversation:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch conversation' });
  }
};

// 6. Send Reply in Conversation (two-way)
exports.sendReply = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    const currentUser = req.user;

    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, error: 'Reply text cannot be empty' });
    }

    const conversation = await DoubtConversation.findOne({ id });
    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Doubt conversation not found' });
    }

    const isTeacher = ['teacher', 'tutor', 'mentor', 'admin', 'primary_admin'].includes(currentUser.role);
    const senderRole = isTeacher ? 'teacher' : 'student';
    const senderId = currentUser.userId || currentUser.studentId || 'user-unknown';
    const senderName = currentUser.name || (isTeacher ? 'Teacher' : 'Learner');

    const messageId = `MSG-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const newMsg = {
      messageId,
      senderRole,
      senderId,
      senderName,
      text: text.trim(),
      createdAt: new Date()
    };

    conversation.messages.push(newMsg);
    conversation.lastMessage = text.trim();
    conversation.lastSenderRole = senderRole;
    conversation.updatedAt = new Date();

    if (isTeacher) {
      // Teacher replied
      conversation.status = 'Replied';
      conversation.unreadByStudent = true;
      conversation.unreadByTeacher = false;

      // Notify Student
      try {
        const notifId = `NTF-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        await Notification.create({
          id: notifId,
          studentId: conversation.studentId,
          title: `Teacher Replied to: ${conversation.title.slice(0, 30)}`,
          message: `${senderName} replied: "${text.trim().slice(0, 80)}..."`,
          type: 'doubt',
          read: false,
          link: '/returning-learner/doubts'
        });
      } catch (e) {
        console.warn('Student notif error:', e.message);
      }
    } else {
      // Student replied (follow-up)
      conversation.status = 'Awaiting Teacher Reply';
      conversation.unreadByTeacher = true;
      conversation.unreadByStudent = false;

      // Notify Teacher
      try {
        const notifId = `NTF-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        await Notification.create({
          id: notifId,
          studentId: conversation.teacherId,
          title: `Follow-up Doubt: ${conversation.title.slice(0, 30)}`,
          message: `${senderName} replied: "${text.trim().slice(0, 80)}..."`,
          type: 'doubt',
          read: false,
          link: '/teacher/student-requests?tab=doubts'
        });
      } catch (e) {
        console.warn('Teacher notif error:', e.message);
      }
    }

    await conversation.save();

    res.json({
      success: true,
      message: 'Reply sent successfully',
      conversation
    });
  } catch (error) {
    console.error('Error sending reply:', error);
    res.status(500).json({ success: false, error: 'Failed to send reply' });
  }
};

// 7. Resolve Doubt
exports.resolveDoubt = async (req, res) => {
  try {
    const { id } = req.params;
    const conversation = await DoubtConversation.findOne({ id });

    if (!conversation) {
      return res.status(404).json({ success: false, error: 'Doubt conversation not found' });
    }

    conversation.status = 'Resolved';
    conversation.updatedAt = new Date();
    await conversation.save();

    res.json({
      success: true,
      message: 'Doubt conversation marked as Resolved',
      conversation
    });
  } catch (error) {
    console.error('Error resolving doubt:', error);
    res.status(500).json({ success: false, error: 'Failed to resolve doubt' });
  }
};

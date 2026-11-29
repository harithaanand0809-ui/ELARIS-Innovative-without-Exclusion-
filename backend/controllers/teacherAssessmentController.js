const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const Class = require('../models/Class');
const Enrollment = require('../models/Enrollment');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Helper to get active teacher info
const getTeacherInfo = async (req) => {
  let teacherId = req.headers['x-teacher-id'];
  let teacherName = req.headers['x-teacher-name'];
  
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) {
        teacherId = decoded.userId;
        teacherName = decoded.name || teacherName;
      }
    } catch (e) {}
  }
  
  if (!teacherId) {
    teacherId = 'usr-teacher-001';
  }
  
  if (!teacherName) {
    const user = await User.findOne({ userId: teacherId });
    teacherName = user ? user.name : 'Ms. Anitha R';
  }
  
  return { teacherId, teacherName };
};

// Helper to parse date + time string into a valid Date object
const parseScheduleDateTime = (dateStr, timeStr) => {
  if (!dateStr) return null;
  try {
    // If timeStr is e.g. "10:00 AM", convert to 24hr
    let hours = 9;
    let minutes = 0;
    if (timeStr) {
      const timeMatch = timeStr.match(/(\d+):(\d+)\s*(AM|PM)?/i);
      if (timeMatch) {
        hours = parseInt(timeMatch[1], 10);
        minutes = parseInt(timeMatch[2], 10);
        const ampm = timeMatch[3] ? timeMatch[3].toUpperCase() : null;
        if (ampm === 'PM' && hours < 12) hours += 12;
        if (ampm === 'AM' && hours === 12) hours = 0;
      }
    }
    
    const [year, month, day] = dateStr.split('-').map(Number);
    const d = new Date(year, month - 1, day, hours, minutes, 0);
    return isNaN(d.getTime()) ? null : d;
  } catch (err) {
    return null;
  }
};

// 1. Create and Publish Test
exports.createAssessment = async (req, res) => {
  try {
    const { teacherId, teacherName } = await getTeacherInfo(req);
    const {
      title,
      subject,
      department = 'B.E. Computer Science and Engineering',
      academicYear = '1st Year',
      semester = 1,
      classroomId,
      classroomName,
      assignedStudentIds = [],
      assignmentType = 'CLASSROOM',
      description = '',
      instructions = 'Read each question carefully. Select the best answer.',
      totalMarks = 20,
      durationMinutes = 30,
      startDate,
      startTime = '10:00 AM',
      endDate,
      endTime = '05:00 PM',
      deadline,
      allowRetake = false,
      questions = [],
    } = req.body;

    if (!title || !subject) {
      return res.status(400).json({ error: 'Test title and subject are required.' });
    }

    const testId = `test-${Date.now()}`;
    const startDateTime = parseScheduleDateTime(startDate, startTime) || new Date();
    const endDateTime = parseScheduleDateTime(endDate || startDate, endTime) || new Date(startDateTime.getTime() + durationMinutes * 60000 * 4);
    const deadlineDateTime = parseScheduleDateTime(deadline || endDate || startDate, endTime) || endDateTime;

    const now = new Date();
    let computedStatus = 'ACTIVE';
    if (now < startDateTime) {
      computedStatus = 'UPCOMING';
    } else if (now > endDateTime) {
      computedStatus = 'CLOSED';
    }

    // Resolve classroom name if missing
    let resolvedClassroomName = classroomName || '';
    if (classroomId && !resolvedClassroomName) {
      const cls = await Class.findOne({ id: classroomId });
      if (cls) resolvedClassroomName = cls.className;
    }

    // Calculate marks total from questions if questions provided
    let calculatedMarks = 0;
    const formattedQuestions = questions.map((q, idx) => {
      const qMarks = Number(q.marks) || 4;
      calculatedMarks += qMarks;
      return {
        id: q.id || `q-${idx + 1}-${Date.now()}`,
        question: q.question,
        type: q.type || 'MCQ',
        options: q.options || [],
        correctOptionIndex: Number(q.correctOptionIndex) || 0,
        correctOptionIndices: Array.isArray(q.correctOptionIndices) ? q.correctOptionIndices : [],
        correctAnswerText: q.correctAnswerText || '',
        rubric: q.rubric || '',
        marks: qMarks,
        topic: q.topic || 'General',
        explanation: q.explanation || '',
      };
    });

    const finalTotalMarks = calculatedMarks > 0 ? calculatedMarks : (Number(totalMarks) || 20);

    const newAssessment = await Assessment.create({
      id: testId,
      title: title.trim(),
      subject: subject.trim(),
      department,
      academicYear,
      semester: Number(semester) || 1,
      teacherId,
      teacherName,
      classroomId: classroomId || '',
      classroomName: resolvedClassroomName,
      assignedStudentIds: Array.isArray(assignedStudentIds) ? assignedStudentIds : [],
      assignmentType: assignmentType || (classroomId ? 'CLASSROOM' : 'ALL'),
      description: description.trim(),
      instructions: instructions.trim(),
      totalQuestions: formattedQuestions.length,
      totalMarks: finalTotalMarks,
      maxMarks: finalTotalMarks,
      durationMinutes: Number(durationMinutes) || 30,
      startDate: startDate || new Date().toISOString().split('T')[0],
      startTime: startTime || '10:00 AM',
      startDateTime,
      endDate: endDate || startDate || new Date().toISOString().split('T')[0],
      endTime: endTime || '05:00 PM',
      endDateTime,
      deadline: deadline || endDate || startDate,
      deadlineDateTime,
      status: computedStatus,
      isPublished: true,
      allowRetake: !!allowRetake,
      questions: formattedQuestions,
    });

    // Notify enrolled students
    try {
      let targetStudentIds = [];
      if (assignmentType === 'INDIVIDUAL' && assignedStudentIds.length > 0) {
        targetStudentIds = assignedStudentIds;
      } else if (classroomId) {
        const enrollments = await Enrollment.find({ classId: classroomId });
        targetStudentIds = enrollments.map((e) => e.studentId);
      }
      
      for (const sId of targetStudentIds) {
        await Notification.create({
          id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          studentId: sId,
          title: `New Test Assigned: ${title}`,
          message: `Your instructor ${teacherName} scheduled a test in ${subject} on ${startDate} at ${startTime}.`,
          type: 'assignment',
        });
      }
    } catch (notifErr) {
      console.warn('Failed to send test assignment notification:', notifErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Test created and schedule synchronized successfully!',
      assessment: newAssessment,
    });
  } catch (err) {
    console.error('Error creating assessment:', err);
    res.status(500).json({ error: 'Failed to create assessment: ' + err.message });
  }
};

// 2. Get All Teacher Assessments
exports.getTeacherAssessments = async (req, res) => {
  try {
    const { teacherId } = await getTeacherInfo(req);
    const { classroomId } = req.query;

    const query = { teacherId };
    if (classroomId) query.classroomId = classroomId;

    const tests = await Assessment.find(query).sort({ createdAt: -1 });

    // Populate submission counts
    const testIds = tests.map((t) => t.id);
    const submissions = await AssessmentSubmission.find({ assessmentId: { $in: testIds } });

    const testsWithStats = tests.map((t) => {
      const testSubs = submissions.filter((s) => s.assessmentId === t.id && s.status !== 'IN_PROGRESS');
      const gradedSubs = testSubs.filter((s) => s.status === 'GRADED');
      const pendingSubs = testSubs.filter((s) => s.status === 'PENDING_EVALUATION');
      const avgScore = gradedSubs.length > 0 
        ? Math.round(gradedSubs.reduce((acc, s) => acc + s.score, 0) / gradedSubs.length)
        : 0;

      return {
        ...t.toObject(),
        totalSubmissions: testSubs.length,
        gradedSubmissions: gradedSubs.length,
        pendingSubmissions: pendingSubs.length,
        averageScore: avgScore,
      };
    });

    res.json({ success: true, assessments: testsWithStats });
  } catch (err) {
    console.error('Error fetching teacher assessments:', err);
    res.status(500).json({ error: 'Failed to fetch assessments: ' + err.message });
  }
};

// 3. Get Single Test
exports.getAssessmentById = async (req, res) => {
  try {
    const { testId } = req.params;
    const test = await Assessment.findOne({ id: testId });
    if (!test) {
      return res.status(404).json({ error: 'Assessment not found.' });
    }
    res.json({ success: true, assessment: test });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch assessment.' });
  }
};

// 4. Update Test & Schedule (Modifies original test record - Single Source of Truth)
exports.updateAssessment = async (req, res) => {
  try {
    const { teacherId } = await getTeacherInfo(req);
    const { testId } = req.params;
    const updates = req.body;

    const existingTest = await Assessment.findOne({ id: testId });
    if (!existingTest) {
      return res.status(404).json({ error: 'Assessment not found.' });
    }

    if (existingTest.teacherId && existingTest.teacherId !== teacherId) {
      return res.status(403).json({ error: 'Unauthorized to modify this test.' });
    }

    // Recompute schedule datetimes if date/time changed
    if (updates.startDate || updates.startTime) {
      const sDate = updates.startDate || existingTest.startDate;
      const sTime = updates.startTime || existingTest.startTime;
      updates.startDateTime = parseScheduleDateTime(sDate, sTime);
    }
    if (updates.endDate || updates.endTime) {
      const eDate = updates.endDate || existingTest.endDate;
      const eTime = updates.endTime || existingTest.endTime;
      updates.endDateTime = parseScheduleDateTime(eDate, eTime);
    }
    if (updates.deadline) {
      updates.deadlineDateTime = parseScheduleDateTime(updates.deadline, updates.endTime || existingTest.endTime);
    }

    // Recalculate status based on current time if not cancelled
    if (updates.status !== 'CANCELLED') {
      const now = new Date();
      const sDate = updates.startDateTime || existingTest.startDateTime;
      const eDate = updates.endDateTime || existingTest.endDateTime;
      if (sDate && now < sDate) {
        updates.status = 'UPCOMING';
      } else if (eDate && now > eDate) {
        updates.status = 'CLOSED';
      } else if (sDate && eDate && now >= sDate && now <= eDate) {
        updates.status = 'ACTIVE';
      }
    }

    updates.updatedAt = new Date();

    const updated = await Assessment.findOneAndUpdate(
      { id: testId },
      { $set: updates },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Test and schedule updated successfully!',
      assessment: updated,
    });
  } catch (err) {
    console.error('Error updating assessment:', err);
    res.status(500).json({ error: 'Failed to update assessment: ' + err.message });
  }
};

// 5. Toggle Status (e.g. Cancel / Unpublish)
exports.toggleStatus = async (req, res) => {
  try {
    const { testId } = req.params;
    const { status } = req.body;

    if (!['DRAFT', 'UPCOMING', 'ACTIVE', 'CLOSED', 'CANCELLED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }

    const test = await Assessment.findOneAndUpdate(
      { id: testId },
      { $set: { status, updatedAt: new Date() } },
      { new: true }
    );

    if (!test) return res.status(404).json({ error: 'Assessment not found.' });

    res.json({ success: true, message: `Test status updated to ${status}.`, assessment: test });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update test status.' });
  }
};

// 6. Get Submissions for a Test
exports.getAssessmentSubmissions = async (req, res) => {
  try {
    const { testId } = req.params;
    const submissions = await AssessmentSubmission.find({ assessmentId: testId })
      .sort({ submittedAt: -1 });

    res.json({ success: true, submissions });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch test submissions.' });
  }
};

// 7. Evaluate Descriptive Answers & Assign Grades
exports.evaluateSubmission = async (req, res) => {
  try {
    const { teacherId, teacherName } = await getTeacherInfo(req);
    const { testId } = req.params;
    const { submissionId, evaluations = {}, teacherFeedback = '' } = req.body;

    const submission = await AssessmentSubmission.findOne({ id: submissionId, assessmentId: testId });
    if (!submission) {
      return res.status(404).json({ error: 'Submission not found.' });
    }

    const test = await Assessment.findOne({ id: testId });
    if (!test) return res.status(404).json({ error: 'Assessment not found.' });

    // Update question breakdown with manual evaluations
    let totalAwarded = 0;
    const updatedBreakdown = (submission.questionBreakdown || []).map((qb) => {
      if (evaluations[qb.questionId]) {
        const evalItem = evaluations[qb.questionId];
        const marksAwarded = Math.min(Number(evalItem.marks) || 0, qb.maxMarks);
        totalAwarded += marksAwarded;
        return {
          ...qb.toObject(),
          marksAwarded,
          teacherComment: evalItem.comment || '',
          needsManualEvaluation: false,
          isCorrect: marksAwarded === qb.maxMarks,
        };
      } else {
        totalAwarded += qb.marksAwarded || 0;
        return qb;
      }
    });

    const newScore = totalAwarded;
    const newPercentage = Math.round((newScore / test.totalMarks) * 100);

    submission.questionBreakdown = updatedBreakdown;
    submission.score = newScore;
    submission.percentage = newPercentage;
    submission.status = 'GRADED';
    submission.teacherFeedback = teacherFeedback || submission.teacherFeedback || 'Well done!';
    submission.evaluatedBy = teacherId;
    submission.evaluatedAt = new Date();
    await submission.save();

    // Send notification to student
    try {
      await Notification.create({
        id: `notif-${Date.now()}`,
        studentId: submission.studentId,
        title: `Test Evaluated: ${test.title}`,
        message: `Your instructor ${teacherName} evaluated your submission. Score: ${newScore}/${test.totalMarks} (${newPercentage}%).`,
        type: 'assignment',
      });
    } catch (notifErr) {}

    // Trigger auto-certificate eligibility evaluation
    try {
      const { evaluateAssessmentSubmission } = require('../services/certificateEligibilityEngine');
      await evaluateAssessmentSubmission(submission.studentId, submission, test);
    } catch (certErr) {
      console.warn('Certificate evaluation failed:', certErr.message);
    }

    res.json({
      success: true,
      message: 'Assessment evaluated and graded successfully!',
      submission,
    });
  } catch (err) {
    console.error('Error evaluating submission:', err);
    res.status(500).json({ error: 'Failed to evaluate submission: ' + err.message });
  }
};

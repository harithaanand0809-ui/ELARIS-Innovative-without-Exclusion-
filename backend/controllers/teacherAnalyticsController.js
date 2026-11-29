const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const Class = require('../models/Class');
const PrivateClassroom = require('../models/PrivateClassroom');
const Enrollment = require('../models/Enrollment');
const Attendance = require('../models/Attendance');
const User = require('../models/User');

// Helper to get authenticated teacher info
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

// Helper to get all classrooms assigned to this teacher
const getTeacherClassrooms = async (teacherId) => {
  // Public classrooms
  const publicClasses = await Class.find({
    $or: [{ teacherId }, { teacherId: '' }, { teacherId: { $exists: false } }],
  });

  // Private classrooms
  const privateClasses = await PrivateClassroom.find({ teacherId });

  const classroomMap = new Map();
  publicClasses.forEach((c) => {
    classroomMap.set(c.id, {
      id: c.id,
      name: c.className,
      subject: c.subject,
      type: 'PUBLIC',
      enrolled: c.enrolled || 0,
      capacity: c.capacity || 120,
    });
  });

  privateClasses.forEach((p) => {
    const cid = p.classId || p.classroomId || p.id;
    if (cid) {
      classroomMap.set(cid, {
        id: cid,
        name: p.className || p.classroomName || 'Private Classroom',
        subject: p.subject,
        type: 'PRIVATE',
        enrolled: (p.members || []).length || (p.enrollments || []).length,
        capacity: p.capacity || 40,
      });
    }
  });

  return Array.from(classroomMap.values());
};

/**
 * Core computation helper to recalculate analytics from authoritative MongoDB collections
 */
const computeAnalyticsData = async (teacherId, filters = {}) => {
  const { classroomId, subject, testId, period, search, status } = filters;

  const teacherClassrooms = await getTeacherClassrooms(teacherId);
  const teacherClassroomIds = teacherClassrooms.map((c) => c.id);

  // Build assessment query
  const assessmentQuery = {
    $or: [
      { teacherId },
      { classroomId: { $in: teacherClassroomIds } },
      { teacherId: '' },
    ],
    isPublished: true,
    status: { $ne: 'CANCELLED' },
  };

  if (classroomId && classroomId !== 'ALL') {
    assessmentQuery.classroomId = classroomId;
  }
  if (subject && subject !== 'ALL') {
    assessmentQuery.subject = subject;
  }
  if (testId && testId !== 'ALL') {
    assessmentQuery.id = testId;
  }

  // Filter by academic period / date range if specified
  if (period && period !== 'ALL') {
    const now = new Date();
    let pastDate = new Date();
    if (period === '30D') pastDate.setDate(now.getDate() - 30);
    else if (period === '90D') pastDate.setDate(now.getDate() - 90);
    else if (period === 'AY') pastDate.setFullYear(now.getFullYear() - 1);

    assessmentQuery.createdAt = { $gte: pastDate };
  }

  const assessments = await Assessment.find(assessmentQuery).sort({ startDate: 1, createdAt: 1 });
  const targetTestIds = assessments.map((a) => a.id);

  // Fetch all active enrollments for teacher classrooms
  const allRawEnrollments = await Enrollment.find({});
  const teacherEnrollments = allRawEnrollments.filter(
    (e) => teacherClassroomIds.includes(e.classId) && (!e.status || e.status === 'ACTIVE' || e.status === 'active')
  );

  // Fetch user details for students
  const allStudentIds = Array.from(new Set(teacherEnrollments.map((e) => e.studentId)));
  const users = await User.find({ userId: { $in: allStudentIds } });
  const userMap = new Map();
  users.forEach((u) => userMap.set(u.userId, u));

  // Fetch submissions for these tests
  const rawSubmissions = await AssessmentSubmission.find({
    assessmentId: { $in: targetTestIds },
  }).sort({ submittedAt: 1, createdAt: 1 });

  // Deduplicate submissions per (studentId, assessmentId): pick highest or latest
  const subKeyMap = new Map();
  for (const sub of rawSubmissions) {
    const key = `${sub.studentId}___${sub.assessmentId}`;
    const percentage = sub.percentage ?? (sub.totalMarks > 0 ? Math.round((sub.score / sub.totalMarks) * 100) : 0);
    const existing = subKeyMap.get(key);
    if (!existing || (sub.status === 'GRADED' && existing.status !== 'GRADED') || percentage > existing.percentage) {
      subKeyMap.set(key, { ...sub.toObject(), percentage });
    }
  }

  // Fetch attendance records for teacher's classrooms
  const attendanceRecords = await Attendance.find({
    classroomId: { $in: teacherClassroomIds },
  });

  // Compute Single Stacked Bar Graph & Student Marks Table
  const stackedBarGraph = [];
  const studentMarksTable = [];

  let totalEvaluatedCount = 0;
  let totalAbsentCount = 0;
  let totalPendingCount = 0;
  const allAssignedUniqueStudentIds = new Set();
  let completedTestsCount = 0;

  for (const test of assessments) {
    const testClass = teacherClassrooms.find((c) => c.id === test.classroomId);
    const classroomName = testClass ? testClass.name : (test.classroomName || 'ELARIS Classroom');
    const testDateStr = test.startDate ? new Date(test.startDate).toISOString().split('T')[0] : (test.createdAt ? new Date(test.createdAt).toISOString().split('T')[0] : 'Recent');

    // Determine assigned students for this test
    let assignedForTest = [];
    if (test.assignedStudentIds && test.assignedStudentIds.length > 0) {
      assignedForTest = test.assignedStudentIds;
    } else {
      assignedForTest = teacherEnrollments
        .filter((e) => e.classId === test.classroomId)
        .map((e) => e.studentId);
    }
    // If none assigned explicitly or by enrollment, check submissions
    if (assignedForTest.length === 0) {
      assignedForTest = rawSubmissions
        .filter((s) => s.assessmentId === test.id)
        .map((s) => s.studentId);
    }
    assignedForTest = Array.from(new Set(assignedForTest));
    assignedForTest.forEach((sid) => allAssignedUniqueStudentIds.add(sid));

    const totalAssigned = assignedForTest.length;
    let passed = 0;
    let needsImprovement = 0;
    let absent = 0;
    let notSubmitted = 0;
    let hasGradedSub = false;

    const passingPct = test.passingPercentage || 40;
    const maxMarks = test.totalMarks || test.maxMarks || 20;

    for (const studentId of assignedForTest) {
      const key = `${studentId}___${test.id}`;
      const sub = subKeyMap.get(key);
      const user = userMap.get(studentId);
      const studentName = user?.name || (teacherEnrollments.find((e) => e.studentId === studentId)?.studentName) || studentId;

      // Check attendance record for student on this date/classroom
      const studentAbsence = attendanceRecords.find(
        (a) => a.studentId === studentId && (a.classroomId === test.classroomId || !a.classroomId) && a.status === 'ABSENT'
      );

      let rowMarks = '—';
      let rowPct = '—';
      let rowNumericPct = null;
      let attendanceStatus = 'Not Submitted';
      let progressStatus = 'Not Submitted';

      if (sub) {
        if (sub.status === 'GRADED') {
          hasGradedSub = true;
          totalEvaluatedCount++;
          rowMarks = `${sub.score}`;
          rowPct = `${sub.percentage}%`;
          rowNumericPct = sub.percentage;
          attendanceStatus = 'Present (Submitted)';

          if (sub.percentage >= passingPct) {
            passed++;
          } else {
            needsImprovement++;
          }

          if (sub.percentage >= 85) progressStatus = 'Excellent';
          else if (sub.percentage >= 70) progressStatus = 'Good';
          else if (sub.percentage >= passingPct) progressStatus = 'Satisfactory';
          else progressStatus = 'Needs Improvement';
        } else {
          notSubmitted++;
          totalPendingCount++;
          attendanceStatus = 'Present (Submitted)';
          progressStatus = 'Pending Evaluation';
          rowMarks = 'Pending';
          rowPct = 'Pending';
        }
      } else if (studentAbsence) {
        absent++;
        totalAbsentCount++;
        attendanceStatus = 'Absent';
        progressStatus = 'Absent';
        rowMarks = 'Absent';
        rowPct = 'N/A';
      } else {
        notSubmitted++;
        totalPendingCount++;
        attendanceStatus = 'Not Submitted';
        progressStatus = 'Not Submitted';
        rowMarks = '—';
        rowPct = '—';
      }

      studentMarksTable.push({
        rowId: `${studentId}_${test.id}`,
        studentName,
        studentId,
        classroomName,
        classroomId: test.classroomId,
        testName: test.title,
        testId: test.id,
        subject: test.subject,
        maxMarks,
        marksObtained: rowMarks,
        percentage: rowPct,
        numericPercentage: rowNumericPct,
        attendanceStatus,
        progressStatus,
        assessmentDate: testDateStr,
      });
    }

    if (hasGradedSub) {
      completedTestsCount++;
    }

    // Calculations for percentages in the stacked bar (sum to 100% when totalAssigned > 0)
    const passedPct = totalAssigned > 0 ? Math.round((passed / totalAssigned) * 100) : 0;
    const needsImprovementPct = totalAssigned > 0 ? Math.round((needsImprovement / totalAssigned) * 100) : 0;
    const absentPct = totalAssigned > 0 ? Math.round((absent / totalAssigned) * 100) : 0;
    const notSubmittedPct = totalAssigned > 0 ? Math.max(0, 100 - (passedPct + needsImprovementPct + absentPct)) : 0;

    stackedBarGraph.push({
      testId: test.id,
      testTitle: test.title,
      shortTitle: test.title.length > 22 ? test.title.substring(0, 20) + '...' : test.title,
      subject: test.subject,
      classroomName,
      date: testDateStr,
      totalAssigned,
      passed,
      needsImprovement,
      absent,
      notSubmitted,
      passedPercentage: passedPct,
      needsImprovementPercentage: needsImprovementPct,
      absentPercentage: absentPct,
      notSubmittedPercentage: notSubmittedPct,
    });
  }

  // Apply table filters: search and status
  let filteredStudentRows = studentMarksTable;

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    filteredStudentRows = filteredStudentRows.filter(
      (r) =>
        r.studentName.toLowerCase().includes(q) ||
        r.studentId.toLowerCase().includes(q)
    );
  }

  if (status && status !== 'ALL') {
    filteredStudentRows = filteredStudentRows.filter(
      (r) => r.progressStatus.toLowerCase() === status.toLowerCase() || r.attendanceStatus.toLowerCase() === status.toLowerCase()
    );
  }

  // Collect available subjects and tests for filters
  const availableSubjects = Array.from(new Set(assessments.map((a) => a.subject).filter(Boolean)));
  const availableTests = assessments.map((a) => ({ id: a.id, title: a.title, subject: a.subject }));

  return {
    summary: {
      totalAssignedStudents: allAssignedUniqueStudentIds.size,
      testsCompleted: completedTestsCount,
      studentsEvaluated: totalEvaluatedCount,
      totalAbsentees: totalAbsentCount,
      pendingSubmissions: totalPendingCount,
    },
    stackedBarGraph,
    studentMarksTable: filteredStudentRows,
    filters: {
      classrooms: teacherClassrooms,
      subjects: availableSubjects,
      tests: availableTests,
    },
  };
};

/**
 * 1. GET /api/teacher/analytics/overview
 * Returns overall test analytics, summary tiles, and single stacked bar graph
 * Supports query filters: classroomId, subject, testId, period, search, status
 */
exports.getAnalyticsOverview = async (req, res) => {
  try {
    const { teacherId } = await getTeacherInfo(req);
    const data = await computeAnalyticsData(teacherId, req.query);
    res.json({
      success: true,
      ...data,
    });
  } catch (err) {
    console.error('Error fetching teacher analytics overview:', err);
    res.status(500).json({ success: false, error: 'Failed to compute analytics overview: ' + err.message });
  }
};

/**
 * 2. POST /api/teacher/analytics/refresh & GET /api/teacher/analytics/refresh
 * Explicit refresh trigger: recalculates live metrics from authoritative MongoDB records
 */
exports.refreshAnalytics = async (req, res) => {
  try {
    const { teacherId } = await getTeacherInfo(req);
    const filters = { ...req.query, ...req.body };
    const data = await computeAnalyticsData(teacherId, filters);
    res.json({
      success: true,
      message: 'Analytics updated successfully.',
      refreshedAt: new Date().toISOString(),
      ...data,
    });
  } catch (err) {
    console.error('Error refreshing teacher analytics:', err);
    res.status(500).json({
      success: false,
      error: 'Unable to refresh analytics. Please try again.',
      details: err.message,
    });
  }
};

/**
 * 2. GET /api/teacher/analytics/students-progress
 * Returns progress summary table for all students enrolled in teacher's classrooms
 * Supports search (name/ID) and filters (classroom, subject, status)
 */
exports.getStudentsProgress = async (req, res) => {
  try {
    const { teacherId } = await getTeacherInfo(req);
    const { classroomId, subject, status, search } = req.query;

    const teacherClassrooms = await getTeacherClassrooms(teacherId);
    let targetClassroomIds = teacherClassrooms.map((c) => c.id);

    if (classroomId && classroomId !== 'ALL') {
      targetClassroomIds = targetClassroomIds.filter((id) => id === classroomId);
    }

    // 1. Fetch active enrollments in teacher classrooms
    const allRawEnrollments = await Enrollment.find({});
    const enrollments = allRawEnrollments.filter(
      (e) => targetClassroomIds.includes(e.classId) && (!e.status || e.status === 'ACTIVE' || e.status === 'active')
    );

    const studentIds = Array.from(new Set(enrollments.map((e) => e.studentId)));

    // 2. Fetch User profiles for student details
    const users = await User.find({ userId: { $in: studentIds } });
    const userMap = new Map();
    users.forEach((u) => userMap.set(u.userId, u));

    // 3. Fetch all completed/graded submissions for these students in teacher's classrooms
    const submissions = await AssessmentSubmission.find({
      studentId: { $in: studentIds },
      status: { $in: ['GRADED', 'SUBMITTED', 'PENDING_EVALUATION'] },
    }).sort({ submittedAt: 1 });

    // Group submissions by studentId
    const studentSubmissionsMap = new Map();
    for (const sub of submissions) {
      if (!studentSubmissionsMap.has(sub.studentId)) {
        studentSubmissionsMap.set(sub.studentId, []);
      }
      studentSubmissionsMap.get(sub.studentId).push(sub);
    }

    // 4. Compute student progress summary records
    const studentRecords = [];
    const seenStudentIds = new Set();

    for (const enrollment of enrollments) {
      if (seenStudentIds.has(enrollment.studentId)) continue;
      seenStudentIds.add(enrollment.studentId);

      const user = userMap.get(enrollment.studentId);
      const studentName = user ? user.name : (enrollment.studentName || 'Student');
      const studentEmail = user ? user.email : '';
      const cls = teacherClassrooms.find((c) => c.id === enrollment.classId);
      const classroomName = cls ? cls.name : 'ELARIS Classroom';
      const studentSubject = cls ? cls.subject : 'Computer Science';

      const studentSubs = studentSubmissionsMap.get(enrollment.studentId) || [];
      const gradedSubs = studentSubs.filter((s) => s.status === 'GRADED');

      let completedAssessmentsCount = gradedSubs.length;
      let averageMarks = 0;
      let averagePercentage = 0;
      let latestScore = null;
      let latestPercentage = null;
      let previousScore = null;
      let previousPercentage = null;
      let progressTrend = 'INSUFFICIENT'; // 'IMPROVING' | 'DECLINING' | 'STABLE' | 'INSUFFICIENT'
      let trendDelta = null;
      let performanceStatus = 'Insufficient Data';

      if (gradedSubs.length > 0) {
        const sumMarks = gradedSubs.reduce((acc, s) => acc + (s.score || 0), 0);
        const sumTotalMarks = gradedSubs.reduce((acc, s) => acc + (s.totalMarks || 20), 0);
        const sumPercentage = gradedSubs.reduce((acc, s) => {
          const p = s.percentage ?? (s.totalMarks > 0 ? Math.round((s.score / s.totalMarks) * 100) : 0);
          return acc + p;
        }, 0);

        averageMarks = Number((sumMarks / gradedSubs.length).toFixed(1));
        averagePercentage = Number((sumPercentage / gradedSubs.length).toFixed(1));

        // Latest submission
        const latestSub = gradedSubs[gradedSubs.length - 1];
        latestScore = `${latestSub.score} / ${latestSub.totalMarks}`;
        latestPercentage = latestSub.percentage ?? Math.round((latestSub.score / latestSub.totalMarks) * 100);

        // Previous submission if available
        if (gradedSubs.length >= 2) {
          const prevSub = gradedSubs[gradedSubs.length - 2];
          previousScore = `${prevSub.score} / ${prevSub.totalMarks}`;
          previousPercentage = prevSub.percentage ?? Math.round((prevSub.score / prevSub.totalMarks) * 100);

          const delta = latestPercentage - previousPercentage;
          trendDelta = delta;
          if (delta > 0) progressTrend = 'IMPROVING';
          else if (delta < 0) progressTrend = 'DECLINING';
          else progressTrend = 'STABLE';
        }

        // Institutional Performance Status tiers
        if (averagePercentage >= 85) performanceStatus = 'Excellent';
        else if (averagePercentage >= 70) performanceStatus = 'Good';
        else if (averagePercentage >= 50) performanceStatus = 'Satisfactory';
        else performanceStatus = 'Needs Improvement';
      }

      studentRecords.push({
        studentId: enrollment.studentId,
        studentName,
        studentEmail,
        classroomId: enrollment.classId,
        classroomName,
        subject: studentSubject,
        completedAssessmentsCount,
        averageMarks,
        averagePercentage,
        latestScore,
        latestPercentage,
        previousScore,
        previousPercentage,
        progressTrend,
        trendDelta,
        performanceStatus,
      });
    }

    // 5. Apply Search & Status Filters
    let filtered = studentRecords;

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filtered = filtered.filter(
        (s) =>
          s.studentName.toLowerCase().includes(q) ||
          s.studentId.toLowerCase().includes(q) ||
          s.studentEmail.toLowerCase().includes(q)
      );
    }

    if (subject && subject !== 'ALL') {
      filtered = filtered.filter((s) => s.subject === subject);
    }

    if (status && status !== 'ALL') {
      filtered = filtered.filter((s) => s.performanceStatus === status);
    }

    res.json({
      success: true,
      totalStudents: studentRecords.length,
      filteredCount: filtered.length,
      students: filtered,
    });
  } catch (err) {
    console.error('Error fetching students progress:', err);
    res.status(500).json({ error: 'Failed to fetch student progress records: ' + err.message });
  }
};

/**
 * 3. GET /api/teacher/analytics/student/:studentId/progress
 * Returns comprehensive academic progress and assessment history for an individual student
 */
exports.getIndividualStudentProgress = async (req, res) => {
  try {
    const { teacherId } = await getTeacherInfo(req);
    const { studentId } = req.params;

    const teacherClassrooms = await getTeacherClassrooms(teacherId);
    const targetClassroomIds = teacherClassrooms.map((c) => c.id);

    // Verify student is enrolled in at least one of this teacher's classrooms
    const enrollment = await Enrollment.findOne({
      studentId,
      classId: { $in: targetClassroomIds },
      status: 'ACTIVE',
    });

    const user = await User.findOne({ userId: studentId });
    if (!enrollment && !user) {
      return res.status(404).json({ error: 'Student not found in your assigned classrooms.' });
    }

    const studentName = user ? user.name : (enrollment?.studentName || 'Student');
    const studentEmail = user ? user.email : '';
    const cls = teacherClassrooms.find((c) => c.id === enrollment?.classId);
    const classroomName = cls ? cls.name : 'ELARIS Classroom';

    // Fetch all submissions by this student
    const submissions = await AssessmentSubmission.find({
      studentId,
      status: { $in: ['GRADED', 'SUBMITTED', 'PENDING_EVALUATION'] },
    }).sort({ submittedAt: 1, createdAt: 1 });

    const gradedSubs = submissions.filter((s) => s.status === 'GRADED');

    let initialScore = null;
    let latestScore = null;
    let averageScore = 0;
    let highestScore = 0;
    let lowestScore = 0;
    let changeDelta = null;
    let performanceStatus = 'Insufficient Data';

    if (gradedSubs.length > 0) {
      const sumPercentage = gradedSubs.reduce((acc, s) => acc + (s.percentage || 0), 0);
      averageScore = Number((sumPercentage / gradedSubs.length).toFixed(1));
      highestScore = Math.max(...gradedSubs.map((s) => s.percentage || 0));
      lowestScore = Math.min(...gradedSubs.map((s) => s.percentage || 0));

      const firstSub = gradedSubs[0];
      const lastSub = gradedSubs[gradedSubs.length - 1];

      initialScore = {
        score: firstSub.score,
        totalMarks: firstSub.totalMarks,
        percentage: firstSub.percentage,
        date: firstSub.submittedAt ? new Date(firstSub.submittedAt).toISOString().split('T')[0] : '',
        testTitle: firstSub.assessmentTitle,
      };

      latestScore = {
        score: lastSub.score,
        totalMarks: lastSub.totalMarks,
        percentage: lastSub.percentage,
        date: lastSub.submittedAt ? new Date(lastSub.submittedAt).toISOString().split('T')[0] : '',
        testTitle: lastSub.assessmentTitle,
      };

      if (gradedSubs.length >= 2) {
        changeDelta = Number((lastSub.percentage - firstSub.percentage).toFixed(1));
      }

      if (averageScore >= 85) performanceStatus = 'Excellent';
      else if (averageScore >= 70) performanceStatus = 'Good';
      else if (averageScore >= 50) performanceStatus = 'Satisfactory';
      else performanceStatus = 'Needs Improvement';
    }

    // Format assessment history table
    const history = submissions.map((s) => ({
      submissionId: s.id,
      testId: s.assessmentId,
      testTitle: s.assessmentTitle,
      subject: s.subject,
      testDate: s.submittedAt ? new Date(s.submittedAt).toISOString().split('T')[0] : 'Recent',
      maxMarks: s.totalMarks,
      marksObtained: s.score,
      percentage: s.percentage,
      status: s.status,
      feedback: s.teacherFeedback || '',
    }));

    // Format progress chart points
    const progressPoints = gradedSubs.map((s) => ({
      date: s.submittedAt ? new Date(s.submittedAt).toISOString().split('T')[0] : 'Recent',
      formattedDate: s.submittedAt ? new Date(s.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Recent',
      percentage: s.percentage,
      score: s.score,
      maxMarks: s.totalMarks,
      testTitle: s.assessmentTitle,
    }));

    res.json({
      success: true,
      studentInfo: {
        studentId,
        studentName,
        studentEmail,
        classroomName,
        classroomId: enrollment?.classId || '',
        enrolledSubjects: cls?.subject ? [cls.subject] : ['Computer Science'],
      },
      summary: {
        completedCount: gradedSubs.length,
        initialScore,
        latestScore,
        averageScore,
        highestScore,
        lowestScore,
        changeDelta,
        performanceStatus,
      },
      history,
      progressPoints,
    });
  } catch (err) {
    console.error('Error fetching individual student progress:', err);
    res.status(500).json({ error: 'Failed to fetch individual student progress: ' + err.message });
  }
};

/**
 * 4. GET /api/teacher/analytics/classroom/:classroomId
 * Returns classroom-specific performance breakdown and student comparison
 */
exports.getClassroomAnalytics = async (req, res) => {
  try {
    const { teacherId } = await getTeacherInfo(req);
    const { classroomId } = req.params;

    const teacherClassrooms = await getTeacherClassrooms(teacherId);
    const cls = teacherClassrooms.find((c) => c.id === classroomId);

    if (!cls) {
      return res.status(404).json({ error: 'Classroom not found or unauthorized.' });
    }

    // Fetch enrolled students
    const allRaw = await Enrollment.find({});
    const enrollments = allRaw.filter(
      (e) => e.classId === classroomId && (!e.status || e.status === 'ACTIVE' || e.status === 'active')
    );
    const studentIds = enrollments.map((e) => e.studentId);
    const users = await User.find({ userId: { $in: studentIds } });
    const userMap = new Map();
    users.forEach((u) => userMap.set(u.userId, u));

    // Fetch submissions for this classroom or its tests
    const tests = await Assessment.find({
      $or: [{ classroomId }, { teacherId }],
      isPublished: true,
      status: { $ne: 'CANCELLED' },
    });
    const testIds = tests.map((t) => t.id);

    const submissions = await AssessmentSubmission.find({
      studentId: { $in: studentIds },
      assessmentId: { $in: testIds },
      status: 'GRADED',
    });

    const studentScoreMap = new Map();
    submissions.forEach((s) => {
      if (!studentScoreMap.has(s.studentId)) {
        studentScoreMap.set(s.studentId, []);
      }
      studentScoreMap.get(s.studentId).push(s.percentage);
    });

    let withCompletedCount = 0;
    let withoutCompletedCount = 0;
    const studentComparison = [];

    enrollments.forEach((e) => {
      const u = userMap.get(e.studentId);
      const sScores = studentScoreMap.get(e.studentId) || [];
      if (sScores.length > 0) {
        withCompletedCount++;
        const avg = Math.round(sScores.reduce((a, b) => a + b, 0) / sScores.length);
        studentComparison.push({
          studentId: e.studentId,
          studentName: u ? u.name : e.studentName,
          averageScore: avg,
          completedCount: sScores.length,
          highestScore: Math.max(...sScores),
          lowestScore: Math.min(...sScores),
        });
      } else {
        withoutCompletedCount++;
        studentComparison.push({
          studentId: e.studentId,
          studentName: u ? u.name : e.studentName,
          averageScore: 0,
          completedCount: 0,
          highestScore: 0,
          lowestScore: 0,
        });
      }
    });

    // Sort students by averageScore descending
    studentComparison.sort((a, b) => b.averageScore - a.averageScore);

    const completedScores = submissions.map((s) => s.percentage);
    const classAvg = completedScores.length > 0
      ? Number((completedScores.reduce((a, b) => a + b, 0) / completedScores.length).toFixed(1))
      : 0;
    const highest = completedScores.length > 0 ? Math.max(...completedScores) : 0;
    const lowest = completedScores.length > 0 ? Math.min(...completedScores) : 0;

    res.json({
      success: true,
      classroom: {
        id: cls.id,
        name: cls.name,
        subject: cls.subject,
        type: cls.type,
        totalEnrolled: enrollments.length,
        withCompleted: withCompletedCount,
        withoutCompleted: withoutCompletedCount,
        averageScore: classAvg,
        highestScore: highest,
        lowestScore: lowest,
      },
      students: studentComparison,
    });
  } catch (err) {
    console.error('Error fetching classroom analytics:', err);
    res.status(500).json({ error: 'Failed to fetch classroom analytics: ' + err.message });
  }
};

/**
 * 5. POST /api/teacher/analytics/seed-demo-submission
 * Helper for live verification: creates a valid student submission for tests
 */
exports.seedDemoSubmission = async (req, res) => {
  try {
    const { assessmentId, studentId, studentName, score, totalMarks = 20 } = req.body;
    if (!assessmentId || !studentId) {
      return res.status(400).json({ error: 'assessmentId and studentId are required.' });
    }

    const test = await Assessment.findOne({ id: assessmentId });
    if (!test) return res.status(404).json({ error: 'Assessment not found.' });

    const marks = Number(score) || 16;
    const max = Number(totalMarks) || test.totalMarks || 20;
    const percentage = Math.round((marks / max) * 100);

    const submissionId = `sub-${Date.now()}`;
    const sub = await AssessmentSubmission.create({
      id: submissionId,
      assessmentId,
      assessmentTitle: test.title,
      subject: test.subject,
      studentId,
      studentName: studentName || 'Verified Scholar',
      classroomId: test.classroomId || '',
      teacherId: test.teacherId || '',
      score: marks,
      totalMarks: max,
      percentage,
      status: 'GRADED',
      attemptNumber: 1,
      submittedAt: new Date(),
      teacherFeedback: 'Strong performance on key algorithmic principles.',
    });

    res.status(201).json({
      success: true,
      message: 'Demo submission recorded successfully.',
      submission: sub,
    });
  } catch (err) {
    console.error('Error creating demo submission:', err);
    res.status(500).json({ error: 'Failed to record demo submission: ' + err.message });
  }
};

/**
 * 6. DELETE /api/teacher/analytics/submission/:submissionId
 * Helper to cleanup demo submissions
 */
exports.deleteDemoSubmission = async (req, res) => {
  try {
    const { submissionId } = req.params;
    await AssessmentSubmission.deleteOne({ id: submissionId });
    res.json({ success: true, message: 'Submission deleted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const StudentAcademicJourney = require('../models/StudentAcademicJourney');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const Notification = require('../models/Notification');
const Assignment = require('../models/Assignment');

// Helper to extract student ID
const getStudentId = (req) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    try {
      const { verifyAccessToken } = require('../utils/auth');
      const decoded = verifyAccessToken(req.headers.authorization.split(' ')[1]);
      if (decoded && decoded.userId) return decoded.userId;
    } catch (e) {}
  }
  return req.headers['x-student-id'] || 'usr-student-001';
};

// Helper: Get or initialize Student Academic Journey
const getOrCreateJourney = async (studentId) => {
  let journey = await StudentAcademicJourney.findOne({ studentId });
  if (!journey) {
    const user = await User.findOne({ userId: studentId });
    const joiningDate = user && user.registeredAt ? user.registeredAt : new Date();

    journey = await StudentAcademicJourney.create({
      studentId,
      joiningDate,
      baselineScore: null,
      completedLessons: [],
      milestones: [
        {
          id: `ms-join-${Date.now()}`,
          title: 'Account Activated & Journey Begun',
          description: 'Official enrollment on ELARIS Platform. Academic tracker initialized.',
          category: 'ONBOARDING',
          badge: '🚀',
          achievedAt: joiningDate,
        },
      ],
      timelineEvents: [
        {
          id: `evt-join-${Date.now()}`,
          type: 'ACCOUNT_ACTIVATED',
          title: 'ELARIS Account Activated',
          description: 'Officially commenced learning journey and academic performance record.',
          subject: 'General',
          dayNumber: 1,
          date: joiningDate,
        },
      ],
    });
  }
  return journey;
};

// ─────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────
// 1. GET COMPLETE LEARNING JOURNEY & PERFORMANCE METRICS
// ─────────────────────────────────────────────────────────────
exports.getLearningJourney = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const [journey, user, profile, rawSubmissions] = await Promise.all([
      getOrCreateJourney(studentId),
      User.findOne({ userId: studentId }),
      StudentProfile.findOne({ studentId }),
      AssessmentSubmission.find({ studentId }).sort({ submittedAt: 1, createdAt: 1 }),
    ]);

    const joiningDate = journey.joiningDate || (user && user.registeredAt) || new Date();
    const now = new Date();
    const daysSinceJoining = Math.max(1, Math.floor((now - new Date(joiningDate)) / (1000 * 60 * 60 * 24)) + 1);

    // ── 1. DEDUPLICATE & FILTER VALID TEST ATTEMPTS ──
    // Rule: One genuine test attempt must appear only once.
    // Differentiate different genuine attempts (e.g. Attempt 1 vs Attempt 2 of same test).
    // Exclude incomplete in-progress drafts from completed metrics and progression graph.
    const attemptMap = new Map();
    for (const sub of rawSubmissions) {
      // Must have submission date or completed status to count as completed test
      const isCompleted = ['GRADED', 'SUBMITTED', 'PENDING_EVALUATION'].includes(sub.status) && sub.submittedAt;
      if (!isCompleted) continue;

      // Primary identifier: combination of assessmentId and attemptNumber
      const attemptKey = `${sub.assessmentId}___att_${sub.attemptNumber || 1}`;
      if (!attemptMap.has(attemptKey)) {
        attemptMap.set(attemptKey, sub);
      } else {
        // If a duplicate entry exists for the same attempt, pick the graded one with earliest submittedAt
        const existing = attemptMap.get(attemptKey);
        if (sub.status === 'GRADED' && existing.status !== 'GRADED') {
          attemptMap.set(attemptKey, sub);
        } else if (sub.score > existing.score) {
          attemptMap.set(attemptKey, sub);
        }
      }
    }

    // Chronologically sorted unique valid submissions
    const submissions = Array.from(attemptMap.values()).sort(
      (a, b) => new Date(a.submittedAt || a.createdAt).getTime() - new Date(b.submittedAt || b.createdAt).getTime()
    );

    // ── 2. ESTABLISH & PRESERVE FIXED BASELINE ──
    // Baseline is established using the student's first verified assessment.
    // Example: If first verified assessment score is 100%, Baseline Score is 100%.
    // Keep this baseline fixed. Never replace the baseline with the latest test score!
    let baselineScore = journey.baselineScore;
    let baselineAssessmentTitle = journey.baselineAssessmentTitle;
    let baselineEstablishedDate = journey.baselineEstablishedDate;

    const verifiedSubmissions = submissions.filter((s) => s.status === 'GRADED');

    if (baselineScore === null && verifiedSubmissions.length > 0) {
      const firstVerified = verifiedSubmissions[0];
      baselineScore = firstVerified.percentage;
      baselineAssessmentTitle = firstVerified.assessmentTitle;
      baselineEstablishedDate = firstVerified.submittedAt;

      journey.baselineScore = baselineScore;
      journey.baselineAssessmentId = firstVerified.assessmentId;
      journey.baselineAssessmentTitle = baselineAssessmentTitle;
      journey.baselineEstablishedDate = baselineEstablishedDate;
      await journey.save();
    }

    // ── 3. DYNAMIC OVERVIEW METRICS ──
    const totalTestsCompleted = verifiedSubmissions.length;
    const totalLessonsCompleted = journey.completedLessons ? journey.completedLessons.length : 0;

    let overallAcademicPerformance = null;
    let averageTestScore = null;
    let performanceImprovement = null; // Change Since Baseline (percentage points)

    if (totalTestsCompleted > 0) {
      const sumScores = verifiedSubmissions.reduce((acc, s) => acc + (s.percentage || 0), 0);
      averageTestScore = Math.round(sumScores / totalTestsCompleted);

      // Latest verified test score
      const latestVerified = verifiedSubmissions[verifiedSubmissions.length - 1];
      overallAcademicPerformance = latestVerified.percentage;

      // Growth formula: Latest Verified Score (%) - Baseline Score (%)
      if (baselineScore !== null) {
        if (totalTestsCompleted === 1) {
          performanceImprovement = 0; // Baseline established; 0 point change from baseline
        } else {
          performanceImprovement = latestVerified.percentage - baselineScore;
        }
      }
    }

    // ── 4. SUBJECT-WISE PERFORMANCE ──
    // Calculate each subject separately. Do not combine different subjects.
    // Do not create duplicate subject entries.
    const subjectMap = {};
    verifiedSubmissions.forEach((sub) => {
      const subj = sub.subject || 'General Studies';
      if (!subjectMap[subj]) {
        subjectMap[subj] = {
          subject: subj,
          tests: [],
          scores: [],
          incorrectTopics: [],
          latestDate: sub.submittedAt,
        };
      }
      subjectMap[subj].tests.push(sub);
      subjectMap[subj].scores.push(sub.percentage);
      if (new Date(sub.submittedAt).getTime() >= new Date(subjectMap[subj].latestDate).getTime()) {
        subjectMap[subj].latestDate = sub.submittedAt;
      }

      // Collect incorrect question topics for improvement recommendations
      if (sub.questionBreakdown && Array.isArray(sub.questionBreakdown)) {
        sub.questionBreakdown.forEach((q) => {
          if (!q.isCorrect && q.explanation) {
            subjectMap[subj].incorrectTopics.push(q.explanation.substring(0, 50) + '...');
          }
        });
      }
    });

    // Also include subjects from completed lessons if any
    if (journey.completedLessons && Array.isArray(journey.completedLessons)) {
      journey.completedLessons.forEach((l) => {
        if (!subjectMap[l.subject]) {
          subjectMap[l.subject] = {
            subject: l.subject,
            tests: [],
            scores: [],
            incorrectTopics: [],
            latestDate: l.completedAt,
          };
        }
      });
    }

    const subjectPerformance = Object.keys(subjectMap).map((subjKey) => {
      const item = subjectMap[subjKey];
      const count = item.scores.length;
      const avg = count > 0 ? Math.round(item.scores.reduce((a, b) => a + b, 0) / count) : 0;
      const latestTest = count > 0 ? item.tests[count - 1] : null;
      const firstTest = count > 0 ? item.tests[0] : null;

      const subjectLessons = (journey.completedLessons || []).filter((l) => l.subject === subjKey).length;
      const changeSinceBaseline = (latestTest && baselineScore !== null) ? (latestTest.percentage - baselineScore) : 0;
      const subjectImprovement = (latestTest && firstTest && count > 1) ? (latestTest.percentage - firstTest.percentage) : 0;

      // Performance trend
      let trend = 'Baseline Established';
      if (count > 1) {
        if (latestTest.percentage > firstTest.percentage) trend = 'Upward ↗';
        else if (latestTest.percentage < firstTest.percentage) trend = 'Downward ↘';
        else trend = 'Consistent =';
      }

      // Unique topics needing improvement
      const uniqueAreas = Array.from(new Set(item.incorrectTopics)).slice(0, 3);

      return {
        subject: subjKey,
        averageScore: avg,
        testsCompleted: count,
        lessonsCompleted: subjectLessons,
        latestTestResult: latestTest ? latestTest.percentage : null,
        latestTestDate: latestTest ? latestTest.submittedAt : null,
        firstTestResult: firstTest ? firstTest.percentage : null,
        improvement: subjectImprovement,
        changeSinceBaseline,
        performanceTrend: trend,
        areasRequiringImprovement: uniqueAreas.length > 0 ? uniqueAreas : ['Core competencies verified on track'],
        status: avg >= 80 ? 'Mastered' : avg >= 60 ? 'Consistent' : count > 0 ? 'Needs Practice' : 'Not Assessed Yet',
      };
    });

    // ── 5. PERFORMANCE PROGRESSION GRAPH DATA ──
    // Display each genuine assessment attempt only once. Sort chronologically.
    // Support multiple genuine tests on the same date without merging or colliding.
    const progressionData = verifiedSubmissions.map((sub, index) => {
      const subDate = new Date(sub.submittedAt);
      const dayNum = Math.max(1, Math.floor((subDate.getTime() - new Date(joiningDate).getTime()) / (1000 * 60 * 60 * 24)) + 1);
      const timeFormatted = subDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      const dateFormatted = subDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

      return {
        id: sub.id,
        assessmentId: sub.assessmentId,
        date: subDate,
        dateFormatted,
        timeFormatted,
        displayLabel: `${sub.assessmentTitle}${sub.attemptNumber && sub.attemptNumber > 1 ? ` (Attempt #${sub.attemptNumber})` : ''}`,
        score: sub.percentage,
        marksObtained: sub.score,
        totalMarks: sub.totalMarks,
        testName: sub.assessmentTitle,
        subject: sub.subject,
        attemptNumber: sub.attemptNumber || 1,
        isBaseline: index === 0,
        dayNumber: dayNum,
      };
    });

    // ── 6. ALL TEST RESULTS LIST ──
    // Every test has unique attempt ID, test name, subject, actual score, max marks,
    // percentage, submission timestamp, attempt number, and verification status.
    // Graded tests show actual percentages; in-progress/uncalculated tests show Pending.
    const testResultsList = submissions.map((s) => ({
      id: s.id,
      assessmentId: s.assessmentId,
      testName: s.assessmentTitle,
      subject: s.subject,
      submittedAt: s.submittedAt,
      dateFormatted: s.submittedAt
        ? new Date(s.submittedAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'In Progress',
      totalQuestions: s.totalQuestions || 5,
      correctAnswers: s.correctAnswers || 0,
      incorrectAnswers: s.incorrectAnswers || 0,
      marksObtained: s.score,
      maximumMarks: s.totalMarks,
      percentage: s.status === 'GRADED' ? s.percentage : null,
      timeTakenMinutes: s.timeTakenMinutes || 15,
      attemptNumber: s.attemptNumber || 1,
      isDiagnostic: s.isDiagnostic || false,
      isBaseline: s.isBaseline || false,
      teacherFeedback: s.teacherFeedback,
      testStatus: s.status === 'GRADED' ? 'Graded ✓' : s.status === 'PENDING_EVALUATION' ? 'Pending Evaluation' : 'In Progress',
      isVerified: s.status === 'GRADED',
      questionBreakdown: s.questionBreakdown || [],
    })).reverse(); // Latest first

    // ── 7. CHRONOLOGICAL TIMELINE EVENTS ──
    // One event per unique activity. Refreshing never duplicates timeline events.
    const rawTimeline = [];

    // Day 1: Account Activation
    rawTimeline.push({
      id: `evt-join-${studentId}`,
      type: 'ACCOUNT_ACTIVATED',
      title: 'ELARIS Account Activated',
      description: 'Officially activated ELARIS student account and initiated Day-One academic tracking.',
      subject: 'Platform Onboarding',
      dayNumber: 1,
      date: new Date(joiningDate),
      meta: { studentName: user ? user.name : 'Student' },
    });

    // Test Submissions Timeline Events
    verifiedSubmissions.forEach((sub, idx) => {
      const subDate = new Date(sub.submittedAt);
      const dayNum = Math.max(1, Math.floor((subDate.getTime() - new Date(joiningDate).getTime()) / (1000 * 60 * 60 * 24)) + 1);
      const isDiag = idx === 0 || sub.isDiagnostic || sub.isBaseline;

      rawTimeline.push({
        id: `evt-sub-${sub.id}`,
        type: isDiag ? 'DIAGNOSTIC_COMPLETED' : 'TEST_COMPLETED',
        title: isDiag
          ? `Baseline Assessment Completed: ${sub.assessmentTitle}`
          : `Test Completed: ${sub.assessmentTitle}`,
        description: isDiag
          ? `Established Day 1 academic baseline score of ${sub.percentage}% (${sub.score}/${sub.totalMarks} marks) in ${sub.subject}.`
          : `Achieved ${sub.percentage}% (${sub.score}/${sub.totalMarks} marks) on Attempt #${sub.attemptNumber || 1} in ${sub.subject}.`,
        subject: sub.subject,
        score: sub.score,
        totalMarks: sub.totalMarks,
        percentage: sub.percentage,
        dayNumber: dayNum,
        date: subDate,
        meta: { attemptNumber: sub.attemptNumber || 1, isBaseline: isDiag },
      });
    });

    // Completed Lessons Timeline Events
    if (journey.completedLessons && Array.isArray(journey.completedLessons)) {
      journey.completedLessons.forEach((les) => {
        const lesDate = new Date(les.completedAt);
        const dayNum = Math.max(1, Math.floor((lesDate.getTime() - new Date(joiningDate).getTime()) / (1000 * 60 * 60 * 24)) + 1);
        rawTimeline.push({
          id: `evt-les-${les.lessonId}`,
          type: 'LESSON_COMPLETED',
          title: `Lesson Completed: ${les.lessonTitle}`,
          description: `Finished curriculum module in ${les.subject}. Source: ${les.source || 'Curriculum Lesson'}.`,
          subject: les.subject,
          dayNumber: dayNum,
          date: lesDate,
          meta: { lessonId: les.lessonId },
        });
      });
    }

    // Milestones Timeline Events
    if (journey.milestones && Array.isArray(journey.milestones)) {
      journey.milestones.forEach((m) => {
        const mDate = new Date(m.achievedAt);
        const dayNum = Math.max(1, Math.floor((mDate.getTime() - new Date(joiningDate).getTime()) / (1000 * 60 * 60 * 24)) + 1);
        rawTimeline.push({
          id: `evt-ms-${m.id}`,
          type: 'MILESTONE_ACHIEVED',
          title: `Milestone Achieved: ${m.title}`,
          description: m.description,
          subject: 'Academic Milestone',
          dayNumber: dayNum,
          date: mDate,
          meta: { badge: m.badge },
        });
      });
    }

    // Sort timeline ascending by date
    rawTimeline.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // ── 8. ACADEMIC INSIGHTS ──
    const insights = [];
    if (totalTestsCompleted === 0) {
      insights.push({
        type: 'NEUTRAL',
        icon: '🎯',
        title: 'Academic Baseline Pending',
        message: 'You have not completed a verified assessment yet. Take your first assessment to establish your baseline score.',
        action: 'TAKE_DIAGNOSTIC',
      });
    } else {
      if (baselineScore !== null) {
        if (performanceImprovement !== null) {
          if (performanceImprovement > 0) {
            insights.push({
              type: 'POSITIVE',
              icon: '📈',
              title: 'Measurable Academic Growth',
              message: `You have improved +${performanceImprovement} percentage points since your baseline assessment (${baselineScore}% → ${overallAcademicPerformance}%).`,
            });
          } else if (performanceImprovement < 0) {
            insights.push({
              type: 'WARNING',
              icon: '📉',
              title: 'Performance Fluctuation Noticed',
              message: `Your latest score (${overallAcademicPerformance}%) is ${Math.abs(performanceImprovement)} percentage points lower than your baseline (${baselineScore}%). Schedule a revision session.`,
            });
          } else {
            insights.push({
              type: 'NEUTRAL',
              icon: '⚖️',
              title: 'Baseline Maintained',
              message: `Your score consistently aligns with your baseline benchmark of ${baselineScore}%.`,
            });
          }
        }
      }

      // Subject strengths and focus areas
      const subjectsWithScores = subjectPerformance.filter((s) => s.testsCompleted > 0);
      if (subjectsWithScores.length > 0) {
        subjectsWithScores.sort((a, b) => b.averageScore - a.averageScore);
        const best = subjectsWithScores[0];
        const weakest = subjectsWithScores[subjectsWithScores.length - 1];

        if (best.averageScore >= 75) {
          insights.push({
            type: 'POSITIVE',
            icon: '🌟',
            title: `Consistent Strength in ${best.subject}`,
            message: `You are performing strongly in ${best.subject} with an average score of ${best.averageScore}%. Keep up the momentum!`,
          });
        }

        if (weakest.averageScore < 65 && weakest.subject !== best.subject) {
          insights.push({
            type: 'ATTENTION',
            icon: '🔍',
            title: `${weakest.subject} Requires Focused Practice`,
            message: `Your current average in ${weakest.subject} is ${weakest.averageScore}%. Focus on key concepts: ${weakest.areasRequiringImprovement.join(', ')}.`,
          });
        }
      }
    }

    res.json({
      success: true,
      student: {
        name: user ? user.name : 'Student',
        studentId,
        department: (profile && profile.department) || (user && user.department) || 'Computer Science',
        institution: (profile && profile.institution) || (user && user.institution) || 'ELARIS Technical Campus',
        joiningDate,
        daysSinceJoining,
      },
      overview: {
        overallAcademicPerformance,
        totalTestsCompleted,
        totalLessonsCompleted,
        averageTestScore,
        baselineScore,
        baselineAssessmentTitle,
        baselineEstablishedDate,
        performanceImprovement,
        milestonesAchieved: journey.milestones ? journey.milestones.length : 0,
        hasBaseline: baselineScore !== null,
      },
      subjectPerformance,
      testResults: testResultsList,
      progressionData,
      timeline: rawTimeline,
      milestones: journey.milestones || [],
      insights,
    });
  } catch (err) {
    console.error('getLearningJourney error:', err);
    res.status(500).json({ error: 'Failed to retrieve learning journey: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 2. SUBMIT TEST & RECORD CHRONOLOGICAL ACADEMIC PROGRESS
// ─────────────────────────────────────────────────────────────
exports.submitTest = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { assessmentId, answers, timeTakenMinutes } = req.body;

    if (!assessmentId) {
      return res.status(400).json({ error: 'Assessment ID is required.' });
    }

    const assessment = await Assessment.findOne({ id: assessmentId });
    if (!assessment) {
      return res.status(404).json({ error: 'Assessment not found.' });
    }

    const journey = await getOrCreateJourney(studentId);
    const joiningDate = journey.joiningDate || new Date();
    const now = new Date();
    const dayNumber = Math.max(1, Math.floor((now - new Date(joiningDate)) / (1000 * 60 * 60 * 24)) + 1);

    // Calculate score and build detailed breakdown
    let score = 0;
    let correctAnswers = 0;
    let incorrectAnswers = 0;
    const questionBreakdown = [];

    const totalQuestions = assessment.questions.length;
    assessment.questions.forEach((q) => {
      const selectedIdx = answers ? answers[q.id] : undefined;
      const isCorrect = selectedIdx !== undefined && selectedIdx === q.correctOptionIndex;
      const marksAwarded = isCorrect ? q.marks : 0;

      if (isCorrect) {
        score += q.marks;
        correctAnswers++;
      } else {
        incorrectAnswers++;
      }

      questionBreakdown.push({
        questionId: q.id,
        questionText: q.question,
        selectedOption: selectedIdx !== undefined && q.options ? q.options[selectedIdx] : 'Unanswered',
        selectedOptionIndex: selectedIdx !== undefined ? selectedIdx : -1,
        correctOption: q.options ? q.options[q.correctOptionIndex] : '',
        correctOptionIndex: q.correctOptionIndex,
        isCorrect,
        marksAwarded,
        explanation: q.explanation || `Correct answer is: ${q.options ? q.options[q.correctOptionIndex] : ''}`,
      });
    });

    const percentage = assessment.totalMarks > 0 ? Math.round((score / assessment.totalMarks) * 100) : 0;

    // Idempotency check: prevent duplicate submissions caused by network retries or rapid double-clicks
    const recentSubmission = await AssessmentSubmission.findOne({
      studentId,
      assessmentId: assessment.id,
      submittedAt: { $gte: new Date(now.getTime() - 15000) },
    });

    if (recentSubmission) {
      return res.json({
        success: true,
        message: 'Assessment attempt already recorded.',
        submission: recentSubmission,
        overallAcademicPerformance: recentSubmission.percentage,
        baselineScore: journey.baselineScore,
      });
    }

    // Determine next attempt number for this assessment
    const previousAttempts = await AssessmentSubmission.find({ studentId, assessmentId: assessment.id }).sort({ attemptNumber: 1 });
    const attemptNumber = previousAttempts.length > 0 ? (previousAttempts[previousAttempts.length - 1].attemptNumber + 1) : 1;

    // Check if this test is or establishes baseline (first verified test only!)
    const isFirstEverSubmission = (await AssessmentSubmission.countDocuments({ studentId })) === 0;
    const isDiagnostic = assessment.isDiagnostic || false;
    const establishesBaseline = journey.baselineScore === null || isFirstEverSubmission || isDiagnostic;

    if (establishesBaseline && journey.baselineScore === null) {
      journey.baselineScore = percentage;
      journey.baselineAssessmentId = assessment.id;
      journey.baselineAssessmentTitle = assessment.title;
      journey.baselineEstablishedDate = now;

      // Add baseline milestone
      journey.milestones.push({
        id: `ms-baseline-${Date.now()}`,
        title: 'Academic Baseline Established',
        description: `Completed ${assessment.title} on Day ${dayNumber} establishing initial benchmark of ${percentage}%.`,
        category: 'BASELINE',
        badge: '🎯',
        achievedAt: now,
      });

      // Add baseline event
      journey.timelineEvents.push({
        id: `evt-base-${Date.now()}`,
        type: 'DIAGNOSTIC_COMPLETED',
        title: 'Initial Assessment Completed – Baseline Established',
        description: `Established academic baseline score of ${percentage}% in ${assessment.title}. Subsequent tests will compare against this standard.`,
        subject: assessment.subject,
        score,
        totalMarks: assessment.totalMarks,
        percentage,
        dayNumber,
        date: now,
      });
    }

    // Save test submission (Preserves every attempt!)
    const submissionId = `sub-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    let submission;
    try {
      submission = await AssessmentSubmission.create({
        id: submissionId,
        assessmentId: assessment.id,
        assessmentTitle: assessment.title,
        subject: assessment.subject || 'General Studies',
        studentId,
        answers,
        score,
        totalMarks: assessment.totalMarks,
        percentage,
        totalQuestions,
        correctAnswers,
        incorrectAnswers,
        timeTakenMinutes: Number(timeTakenMinutes) || assessment.durationMinutes || 15,
        attemptNumber,
        isDiagnostic,
        isBaseline: establishesBaseline,
        teacherFeedback: percentage >= 80
          ? 'Outstanding performance! Demonstrates strong concept retention and mastery.'
          : percentage >= 60
          ? 'Solid foundational understanding. Review marked questions for maximum score.'
          : 'Comprehensive review recommended. Re-read module notes and attempt again.',
        status: 'GRADED',
        questionBreakdown,
        submittedAt: now,
      });
    } catch (createErr) {
      if (createErr.code === 11000) {
        submission = await AssessmentSubmission.findOne({ studentId, assessmentId: assessment.id, attemptNumber });
      } else {
        throw createErr;
      }
    }

    // Add timeline event for this test attempt
    journey.timelineEvents.push({
      id: `evt-test-${submissionId}`,
      type: 'TEST_COMPLETED',
      title: `Test Completed: ${assessment.title} (Attempt #${attemptNumber})`,
      description: `Scored ${score}/${assessment.totalMarks} (${percentage}%) in ${assessment.subject}. Correct: ${correctAnswers}/${totalQuestions}.`,
      subject: assessment.subject,
      score,
      totalMarks: assessment.totalMarks,
      percentage,
      dayNumber,
      date: now,
      meta: { attemptNumber, submissionId },
    });

    // Check & award dynamic milestones
    const existingMilestoneIds = new Set(journey.milestones.map((m) => m.category + (m.metaKey || '')));

    // Milestone: High score
    if (percentage >= 85 && !journey.milestones.some((m) => m.title === 'High Distinction (85%+)')) {
      journey.milestones.push({
        id: `ms-high-${Date.now()}`,
        title: 'High Distinction (85%+)',
        description: `Achieved ${percentage}% in ${assessment.title}.`,
        category: 'ACHIEVEMENT',
        badge: '🏆',
        achievedAt: now,
      });
    }

    // Milestone: Perfect score
    if (percentage === 100 && !journey.milestones.some((m) => m.title === 'Perfect Score (100%)')) {
      journey.milestones.push({
        id: `ms-perf-${Date.now()}`,
        title: 'Perfect Score (100%)',
        description: `Flawless execution with zero incorrect answers in ${assessment.title}.`,
        category: 'MASTERY',
        badge: '⭐',
        achievedAt: now,
      });
    }

    // Milestone: Multi-attempt improvement
    if (previousAttempts.length > 0) {
      const firstScore = previousAttempts[0].percentage;
      if (percentage > firstScore) {
        const improvementAmount = percentage - firstScore;
        if (!journey.milestones.some((m) => m.title.startsWith('Score Growth in ' + assessment.subject))) {
          journey.milestones.push({
            id: `ms-growth-${Date.now()}`,
            title: `Score Growth in ${assessment.subject}`,
            description: `Boosted score by +${improvementAmount}% between Attempt #1 (${firstScore}%) and Attempt #${attemptNumber} (${percentage}%).`,
            category: 'GROWTH',
            badge: '📈',
            achievedAt: now,
          });
        }
      }
    }

    await journey.save();

    // Create Notification
    await Notification.create({
      id: `notif-${Date.now()}`,
      studentId,
      title: 'Assessment Graded & Added to Journey',
      message: `Your score for ${assessment.title} (Attempt #${attemptNumber}) has been recorded: ${score}/${assessment.totalMarks} (${percentage}%).`,
      type: 'assignment',
      link: '/student/dashboard',
    });

    // Automatic Certificate Eligibility Evaluation
    try {
      const { evaluateAssessmentSubmission } = require('../services/certificateEligibilityEngine');
      await evaluateAssessmentSubmission(studentId, submission, assessment);
    } catch (certEvalErr) {
      console.warn('[Auto-Certificate Error in Learning Journey]:', certEvalErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Assessment submitted successfully and recorded in your Learning Journey.',
      submission,
      establishesBaseline,
      attemptNumber,
    });
  } catch (err) {
    console.error('submitTest error:', err);
    res.status(500).json({ error: 'Failed to record test submission: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 3. COMPLETE LESSON & TRACK IN JOURNEY
// ─────────────────────────────────────────────────────────────
exports.completeLesson = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const { lessonId, lessonTitle, subject, source } = req.body;

    if (!lessonId || !lessonTitle || !subject) {
      return res.status(400).json({ error: 'lessonId, lessonTitle, and subject are required.' });
    }

    const journey = await getOrCreateJourney(studentId);
    const joiningDate = journey.joiningDate || new Date();
    const now = new Date();
    const dayNumber = Math.max(1, Math.floor((now - new Date(joiningDate)) / (1000 * 60 * 60 * 24)) + 1);

    // Prevent duplicate completion of the same lesson
    const alreadyCompleted = journey.completedLessons.some((l) => l.lessonId === lessonId);
    if (!alreadyCompleted) {
      journey.completedLessons.push({
        lessonId,
        lessonTitle,
        subject,
        source: source || 'Curriculum Lesson',
        completedAt: now,
      });

      // Add timeline event
      journey.timelineEvents.push({
        id: `evt-les-${Date.now()}`,
        type: 'LESSON_COMPLETED',
        title: `Lesson Completed: ${lessonTitle}`,
        description: `Successfully finished learning module in ${subject}. Source: ${source || 'Curriculum Lesson'}.`,
        subject,
        dayNumber,
        date: now,
        meta: { lessonId },
      });

      // Check lesson milestone
      if (journey.completedLessons.length === 1) {
        journey.milestones.push({
          id: `ms-first-les-${Date.now()}`,
          title: 'First Lesson Mastered',
          description: `Completed first interactive curriculum lesson (${lessonTitle}) on Day ${dayNumber}.`,
          category: 'LEARNING',
          badge: '📖',
          achievedAt: now,
        });
      }

      await journey.save();
    }

    res.json({
      success: true,
      message: 'Lesson completion recorded in learning journey.',
      totalCompletedLessons: journey.completedLessons.length,
    });
  } catch (err) {
    console.error('completeLesson error:', err);
    res.status(500).json({ error: 'Failed to record lesson completion: ' + err.message });
  }
};

// ─────────────────────────────────────────────────────────────
// 4. GET DIAGNOSTIC ASSESSMENT (DAY 1 BASELINE)
// ─────────────────────────────────────────────────────────────
exports.getDiagnosticAssessment = async (req, res) => {
  try {
    let diagnostic = await Assessment.findOne({ isDiagnostic: true });
    if (!diagnostic) {
      diagnostic = await Assessment.findOne({ id: 'asmt-diag-001' });
    }
    if (!diagnostic) {
      return res.status(404).json({ error: 'Diagnostic assessment not found.' });
    }
    res.json({ success: true, assessment: diagnostic });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch diagnostic assessment.' });
  }
};

// ─────────────────────────────────────────────────────────────
// 5. GET ALL CURRICULUM ASSESSMENTS FOR PRACTICE
// ─────────────────────────────────────────────────────────────
exports.getCurriculumAssessments = async (req, res) => {
  try {
    const studentId = getStudentId(req);
    const [assessments, submissions] = await Promise.all([
      Assessment.find().sort({ isDiagnostic: -1, createdAt: 1 }),
      AssessmentSubmission.find({ studentId }).sort({ submittedAt: -1 }),
    ]);

    // Attach previous attempt counts and best scores
    const enriched = assessments.map((asmt) => {
      const studentSubs = submissions.filter((s) => s.assessmentId === asmt.id);
      const attemptsCount = studentSubs.length;
      const bestScore = attemptsCount > 0 ? Math.max(...studentSubs.map((s) => s.percentage)) : null;
      const latestSub = attemptsCount > 0 ? studentSubs[0] : null;

      return {
        id: asmt.id,
        title: asmt.title,
        subject: asmt.subject,
        durationMinutes: asmt.durationMinutes,
        totalMarks: asmt.totalMarks,
        totalQuestions: asmt.questions.length,
        isDiagnostic: asmt.isDiagnostic || false,
        instructions: asmt.instructions,
        status: asmt.status,
        attemptsCount,
        bestScore,
        latestScore: latestSub ? latestSub.percentage : null,
        latestAttemptDate: latestSub ? latestSub.submittedAt : null,
      };
    });

    res.json({ success: true, assessments: enriched });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch assessments: ' + err.message });
  }
};

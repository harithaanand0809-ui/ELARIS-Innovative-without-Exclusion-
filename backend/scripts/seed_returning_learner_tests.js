const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'backend/.env' });

const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');

const seedTests = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const studentAliases = ['RL-2026-5467', 'ret-1795949289254'];

    // 1. Available / Active Test
    const activeTestId = 'test-rl-active-01';
    await Assessment.deleteOne({ id: activeTestId });
    await AssessmentSubmission.deleteMany({ assessmentId: activeTestId, studentId: { $in: studentAliases } });

    const activeTest = await Assessment.create({
      id: activeTestId,
      title: 'Linear Data Structures & Algorithm Foundations',
      subject: 'Data Structures & Algorithms',
      department: 'Computer Science & Engineering',
      academicYear: '2026',
      semester: 1,
      teacherId: 'usr-teacher-001',
      teacherName: 'Ms. Anitha R',
      classroomId: 'cls-dsa-101',
      classroomName: 'DSA Returning Cohort',
      assignedStudentIds: studentAliases,
      assignmentType: 'INDIVIDUAL',
      description: 'Comprehensive assessment on arrays, linked lists, stacks, queues, and asymptotic complexity.',
      instructions: 'Ensure a stable internet connection. Read each question carefully. Once started, the 30-minute timer will run continuously. Review all responses before final submission.',
      totalQuestions: 5,
      totalMarks: 20,
      maxMarks: 20,
      durationMinutes: 30,
      startDate: new Date(Date.now() - 3600000 * 24 * 2).toISOString().split('T')[0],
      startTime: '09:00 AM',
      startDateTime: new Date(Date.now() - 3600000 * 24 * 2),
      endDate: new Date(Date.now() + 3600000 * 24 * 14).toISOString().split('T')[0],
      endTime: '11:59 PM',
      endDateTime: new Date(Date.now() + 3600000 * 24 * 14),
      deadline: new Date(Date.now() + 3600000 * 24 * 14).toISOString().split('T')[0],
      deadlineDateTime: new Date(Date.now() + 3600000 * 24 * 14),
      status: 'ACTIVE',
      isPublished: true,
      allowRetake: false,
      maxAttempts: 1,
      questions: [
        {
          id: 'q1',
          question: 'What is the worst-case time complexity of searching for an element in an unsorted singly linked list of size n?',
          type: 'MCQ',
          options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
          correctOptionIndex: 2,
          marks: 4,
          topic: 'Linked Lists',
          explanation: 'In an unsorted singly linked list, one may need to traverse all n nodes to locate the target element or verify its absence.',
        },
        {
          id: 'q2',
          question: 'Which of the following data structures follow the LIFO (Last In First Out) operational principle?',
          type: 'MCQ',
          options: ['Queue', 'Stack', 'Priority Queue', 'Circular Buffer'],
          correctOptionIndex: 1,
          marks: 4,
          topic: 'Stacks',
          explanation: 'Stacks operate strictly on the Last-In First-Out (LIFO) order.',
        },
        {
          id: 'q3',
          question: 'Which of the following operations have an amortized O(1) time complexity when implemented with dynamic arrays? (Select all that apply)',
          type: 'MULTI_SELECT',
          options: ['Push to back', 'Pop from back', 'Search by value in unsorted array', 'Access by zero-based index'],
          correctOptionIndices: [0, 1, 3],
          marks: 4,
          topic: 'Dynamic Arrays',
          explanation: 'Push back, pop back, and direct index lookup are O(1) amortized or worst-case. Linear search is O(n).',
        },
        {
          id: 'q4',
          question: 'A queue implemented using a singly linked list requires pointers to both the head and tail for O(1) enqueue and dequeue operations.',
          type: 'TRUE_FALSE',
          options: ['True', 'False'],
          correctOptionIndex: 0,
          marks: 4,
          topic: 'Queues',
          explanation: 'Maintaining both head and tail pointers enables O(1) insertion at the tail and O(1) deletion from the head.',
        },
        {
          id: 'q5',
          question: 'Briefly explain the primary advantage of a Doubly Linked List over a Singly Linked List regarding node deletion when a direct pointer to the target node is provided.',
          type: 'SHORT_ANSWER',
          correctAnswerText: 'O(1) deletion without traversing from head',
          rubric: 'Full marks for mentioning O(1) time complexity or avoiding predecessor traversal.',
          marks: 4,
          topic: 'Linked Lists',
          explanation: 'Because each node stores a backward pointer (prev), the predecessor can be updated directly in O(1) time without traversing from the list head.',
        },
      ],
    });
    console.log('Created active test:', activeTest.id);

    // 2. Upcoming Test
    const upcomingTestId = 'test-rl-upcoming-02';
    await Assessment.deleteOne({ id: upcomingTestId });
    await AssessmentSubmission.deleteMany({ assessmentId: upcomingTestId, studentId: { $in: studentAliases } });

    const upcomingTest = await Assessment.create({
      id: upcomingTestId,
      title: 'Database Schema Design & Normalization Assessment',
      subject: 'Database Systems & SQL',
      department: 'Computer Science & Engineering',
      academicYear: '2026',
      semester: 1,
      teacherId: 'tch-1795460428869',
      teacherName: 'Prof. Sundar K',
      classroomId: 'cls-db-201',
      classroomName: 'Database Architectures',
      assignedStudentIds: studentAliases,
      assignmentType: 'INDIVIDUAL',
      description: 'Mid-term evaluation covering relational algebra, functional dependencies, 1NF, 2NF, 3NF, and BCNF.',
      instructions: 'This assessment is scheduled for the upcoming evaluation window. The start link will unlock automatically when the scheduled date and time arrive.',
      totalQuestions: 5,
      totalMarks: 25,
      maxMarks: 25,
      durationMinutes: 45,
      startDate: new Date(Date.now() + 3600000 * 24 * 5).toISOString().split('T')[0],
      startTime: '10:00 AM',
      startDateTime: new Date(Date.now() + 3600000 * 24 * 5),
      endDate: new Date(Date.now() + 3600000 * 24 * 6).toISOString().split('T')[0],
      endTime: '12:00 PM',
      endDateTime: new Date(Date.now() + 3600000 * 24 * 6),
      deadline: new Date(Date.now() + 3600000 * 24 * 6).toISOString().split('T')[0],
      deadlineDateTime: new Date(Date.now() + 3600000 * 24 * 6),
      status: 'UPCOMING',
      isPublished: true,
      allowRetake: false,
      maxAttempts: 1,
      questions: [
        {
          id: 'uq1',
          question: 'A relation is in Boyce-Codd Normal Form (BCNF) if and only if every determinant is a candidate key.',
          type: 'TRUE_FALSE',
          options: ['True', 'False'],
          correctOptionIndex: 0,
          marks: 5,
          topic: 'Normalization',
        },
        {
          id: 'uq2',
          question: 'Which normal form eliminates transitive functional dependencies for non-prime attributes?',
          type: 'MCQ',
          options: ['1NF', '2NF', '3NF', '4NF'],
          correctOptionIndex: 2,
          marks: 5,
          topic: '3NF',
        },
      ],
    });
    console.log('Created upcoming test:', upcomingTest.id);

    // 3. Graded Test with Published Result & Teacher Feedback
    const gradedTestId = 'test-rl-graded-03';
    await Assessment.deleteOne({ id: gradedTestId });
    await AssessmentSubmission.deleteMany({ assessmentId: gradedTestId, studentId: { $in: studentAliases } });

    const gradedTest = await Assessment.create({
      id: gradedTestId,
      title: 'Discrete Mathematics & Proof Techniques Quiz',
      subject: 'Foundational Mathematics',
      department: 'Mathematics & Computing',
      academicYear: '2026',
      semester: 1,
      teacherId: 'usr-teacher-002',
      teacherName: 'Dr. M. Sivaraman',
      classroomId: 'cls-math-102',
      classroomName: 'Discrete Maths Foundations',
      assignedStudentIds: studentAliases,
      assignmentType: 'INDIVIDUAL',
      description: 'First module quiz on mathematical induction, propositional logic, and set relations.',
      instructions: 'Complete all questions within the 30-minute allocation.',
      totalQuestions: 4,
      totalMarks: 20,
      maxMarks: 20,
      durationMinutes: 30,
      startDate: new Date(Date.now() - 3600000 * 24 * 12).toISOString().split('T')[0],
      startTime: '10:00 AM',
      startDateTime: new Date(Date.now() - 3600000 * 24 * 12),
      endDate: new Date(Date.now() - 3600000 * 24 * 5).toISOString().split('T')[0],
      endTime: '05:00 PM',
      endDateTime: new Date(Date.now() - 3600000 * 24 * 5),
      deadline: new Date(Date.now() - 3600000 * 24 * 5).toISOString().split('T')[0],
      deadlineDateTime: new Date(Date.now() - 3600000 * 24 * 5),
      status: 'CLOSED',
      isPublished: true,
      allowRetake: false,
      maxAttempts: 1,
      questions: [
        {
          id: 'gq1',
          question: 'What is the contrapositive of the proposition: "If P then Q"?',
          type: 'MCQ',
          options: ['If Q then P', 'If not P then not Q', 'If not Q then not P', 'Not P or Q'],
          correctOptionIndex: 2,
          marks: 5,
          topic: 'Propositional Logic',
          explanation: 'The contrapositive of P → Q is ¬Q → ¬P and is logically equivalent to the original statement.',
        },
        {
          id: 'gq2',
          question: 'Which step in mathematical induction establishes that the proposition holds for the smallest element in the domain?',
          type: 'MCQ',
          options: ['Inductive Hypothesis', 'Base Step', 'Inductive Step', 'Conclusion Step'],
          correctOptionIndex: 1,
          marks: 5,
          topic: 'Mathematical Induction',
          explanation: 'The Base Step verifies P(base) typically P(0) or P(1).',
        },
        {
          id: 'gq3',
          question: 'A relation that is reflexive, symmetric, and transitive is termed an Equivalence Relation.',
          type: 'TRUE_FALSE',
          options: ['True', 'False'],
          correctOptionIndex: 0,
          marks: 5,
          topic: 'Set Relations',
          explanation: 'By definition, an equivalence relation satisfies reflexivity, symmetry, and transitivity.',
        },
        {
          id: 'gq4',
          question: 'Explain why the principle of well-ordering on positive integers is equivalent to mathematical induction.',
          type: 'SHORT_ANSWER',
          correctAnswerText: 'Every non-empty subset of positive integers has a least element',
          marks: 5,
          topic: 'Well-Ordering Principle',
          explanation: 'The Well-Ordering Principle asserts that every non-empty set of positive integers contains a minimal element, which directly implies the validity of induction proofs.',
        },
      ],
    });
    console.log('Created graded test:', gradedTest.id);

    // Create Evaluated Submission for Anand
    const submissionId = `sub-rl-graded-03`;
    const submittedDate = new Date(Date.now() - 3600000 * 24 * 6);
    const evaluatedDate = new Date(Date.now() - 3600000 * 24 * 5);

    const submission = await AssessmentSubmission.create({
      id: submissionId,
      assessmentId: gradedTestId,
      assessmentTitle: gradedTest.title,
      subject: gradedTest.subject,
      studentId: 'RL-2026-5467',
      studentName: 'Anand Sundar',
      classroomId: gradedTest.classroomId,
      teacherId: gradedTest.teacherId,
      attemptNumber: 1,
      startedAt: new Date(submittedDate.getTime() - 22 * 60000),
      submittedAt: submittedDate,
      timeTakenMinutes: 22,
      answers: {
        gq1: 2,
        gq2: 1,
        gq3: 0,
        gq4: 'Every non-empty subset of positive integers contains a least element, forming the inductive basis.',
      },
      score: 18,
      totalMarks: 20,
      percentage: 90,
      totalQuestions: 4,
      correctAnswers: 3,
      incorrectAnswers: 0,
      unanswered: 0,
      status: 'GRADED',
      teacherFeedback: 'Exceptional logical rigor and well-structured inductive proofs! Exemplary precision demonstrated throughout.',
      evaluatedBy: 'Dr. M. Sivaraman',
      evaluatedAt: evaluatedDate,
      questionBreakdown: [
        {
          questionId: 'gq1',
          questionText: 'What is the contrapositive of the proposition: "If P then Q"?',
          questionType: 'MCQ',
          studentAnswer: 2,
          correctAnswer: 2,
          isCorrect: true,
          marksAwarded: 5,
          maxMarks: 5,
          explanation: 'The contrapositive of P → Q is ¬Q → ¬P and is logically equivalent.',
          teacherComment: 'Accurate deduction.',
        },
        {
          questionId: 'gq2',
          questionText: 'Which step in mathematical induction establishes that the proposition holds for the smallest element in the domain?',
          questionType: 'MCQ',
          studentAnswer: 1,
          correctAnswer: 1,
          isCorrect: true,
          marksAwarded: 5,
          maxMarks: 5,
          explanation: 'The Base Step verifies P(base).',
          teacherComment: 'Spot on.',
        },
        {
          questionId: 'gq3',
          questionText: 'A relation that is reflexive, symmetric, and transitive is termed an Equivalence Relation.',
          questionType: 'TRUE_FALSE',
          studentAnswer: 0,
          correctAnswer: 0,
          isCorrect: true,
          marksAwarded: 5,
          maxMarks: 5,
          explanation: 'Equivalence relation requires reflexivity, symmetry, and transitivity.',
          teacherComment: 'Correct property identification.',
        },
        {
          questionId: 'gq4',
          questionText: 'Explain why the principle of well-ordering on positive integers is equivalent to mathematical induction.',
          questionType: 'SHORT_ANSWER',
          studentAnswer: 'Every non-empty subset of positive integers contains a least element, forming the inductive basis.',
          correctAnswer: 'Every non-empty subset of positive integers has a least element',
          isCorrect: true,
          marksAwarded: 3,
          maxMarks: 5,
          explanation: 'Well-ordering guarantees the existence of a minimal element in counterexample sets.',
          teacherComment: 'Very good articulation, minor expansion on the contradiction mechanism suggested for full 5 marks.',
        },
      ],
    });
    console.log('Created evaluated submission:', submission.id, 'Score: 18/20 (90%)');

    await mongoose.disconnect();
    console.log('Seeding completed successfully!');
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
};

seedTests();

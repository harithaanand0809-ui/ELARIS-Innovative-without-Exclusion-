const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const Enrollment = require('../models/Enrollment');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Class = require('../models/Class');

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('[SEED] Connected to MongoDB');

    const classroomId = 'cls-1795565498631';
    const teacherId = 'usr-teacher-001';

    // 1. Ensure students are enrolled in this classroom
    const studentData = [
      { studentId: 'usr-student-001', studentName: 'Janu Shree L.S', email: 'janushree.cs@elaris.edu' },
      { studentId: 'usr-student-999', studentName: 'Ananya Sharma', email: 'ananya.sharma@elaris.edu' },
      { studentId: 'usr-student-002', studentName: 'V. Senthilkumar', email: 'senthil.cs@elaris.edu' },
      { studentId: 'usr-student-003', studentName: 'Karthik Raja S', email: 'karthik.cs@elaris.edu' },
    ];

    for (const s of studentData) {
      await User.findOneAndUpdate(
        { userId: s.studentId },
        {
          $set: {
            userId: s.studentId,
            name: s.studentName,
            email: s.email,
            role: 'student',
            department: 'Computer Science',
            academicYear: '1st Year',
          },
        },
        { upsert: true }
      );

      await Enrollment.findOneAndUpdate(
        { classId: classroomId, studentId: s.studentId },
        {
          $set: {
            id: `enr-${classroomId}-${s.studentId}`,
            classId: classroomId,
            studentId: s.studentId,
            studentName: s.studentName,
            status: 'ACTIVE',
            enrolledAt: new Date('2026-11-01'),
          },
        },
        { upsert: true }
      );
    }

    // Update class enrolled count
    await Class.findOneAndUpdate(
      { id: classroomId },
      {
        $set: {
          teacherId,
          enrolled: 4,
          capacity: 60,
          className: 'Data Structures and Algorithms',
          subject: 'Data Structures and Algorithms',
        },
      }
    );

    // 2. Setup 4 Assessments
    const tests = [
      {
        id: 'test-1795626100428',
        title: 'Continuous Assessment 1: Linear Data Structures',
        subject: 'Data Structures and Algorithms',
        classroomId,
        classroomName: 'Data Structures and Algorithms',
        teacherId,
        totalMarks: 20,
        maxMarks: 20,
        passingPercentage: 40,
        startDate: '2026-11-18',
        isPublished: true,
        status: 'COMPLETED',
      },
      {
        id: 'test-1795626220907',
        title: 'Continuous Assessment 2: Binary Trees & Heaps',
        subject: 'Data Structures and Algorithms',
        classroomId,
        classroomName: 'Data Structures and Algorithms',
        teacherId,
        totalMarks: 20,
        maxMarks: 20,
        passingPercentage: 40,
        startDate: '2026-11-21',
        isPublished: true,
        status: 'COMPLETED',
      },
      {
        id: 'test-1795626288467',
        title: 'Practice Assessment 3: Graph Traversal & Dijkstra Algorithm',
        subject: 'Data Structures and Algorithms',
        classroomId,
        classroomName: 'Data Structures and Algorithms',
        teacherId,
        totalMarks: 16,
        maxMarks: 16,
        passingPercentage: 40,
        startDate: '2026-11-24',
        isPublished: true,
        status: 'COMPLETED',
      },
      {
        id: 'test-1795626288704',
        title: 'Diagnostic Quiz 0: Discrete Mathematics & Proofs',
        subject: 'Data Structures and Algorithms',
        classroomId,
        classroomName: 'Data Structures and Algorithms',
        teacherId,
        totalMarks: 10,
        maxMarks: 10,
        passingPercentage: 40,
        startDate: '2026-11-12',
        isPublished: true,
        status: 'COMPLETED',
      },
    ];

    for (const t of tests) {
      await Assessment.findOneAndUpdate({ id: t.id }, { $set: t }, { upsert: true });
    }

    // 3. Clear old duplicate submissions for these tests and seed exact mutually exclusive submissions
    await AssessmentSubmission.deleteMany({
      assessmentId: { $in: tests.map((t) => t.id) },
    });

    const submissionsToSeed = [
      // Test 1: CA 1 Linear Data Structures (Total: 4 assigned)
      // usr-student-999: Passed (20/20, 100%)
      {
        id: 'sub-t1-usr-999',
        assessmentId: 'test-1795626100428',
        assessmentTitle: 'Continuous Assessment 1: Linear Data Structures',
        subject: 'Data Structures and Algorithms',
        studentId: 'usr-student-999',
        studentName: 'Ananya Sharma',
        classroomId,
        teacherId,
        score: 20,
        totalMarks: 20,
        percentage: 100,
        status: 'GRADED',
        submittedAt: new Date('2026-11-18T10:45:00Z'),
        teacherFeedback: 'Outstanding mastery of array and linked list algorithms.',
      },
      // usr-student-001: Needs Improvement (6/20, 30%)
      {
        id: 'sub-t1-usr-001',
        assessmentId: 'test-1795626100428',
        assessmentTitle: 'Continuous Assessment 1: Linear Data Structures',
        subject: 'Data Structures and Algorithms',
        studentId: 'usr-student-001',
        studentName: 'Janu Shree L.S',
        classroomId,
        teacherId,
        score: 6,
        totalMarks: 20,
        percentage: 30,
        status: 'GRADED',
        submittedAt: new Date('2026-11-18T11:05:00Z'),
        teacherFeedback: 'Need to review pointer manipulation in doubly linked lists.',
      },
      // (usr-student-003 is Absent - recorded in Attendance)
      // (usr-student-002 is Not Submitted)

      // Test 2: CA 2 Binary Trees & Heaps (Total: 4 assigned)
      // usr-student-999: Passed (18/20, 90%)
      {
        id: 'sub-t2-usr-999',
        assessmentId: 'test-1795626220907',
        assessmentTitle: 'Continuous Assessment 2: Binary Trees & Heaps',
        subject: 'Data Structures and Algorithms',
        studentId: 'usr-student-999',
        studentName: 'Ananya Sharma',
        classroomId,
        teacherId,
        score: 18,
        totalMarks: 20,
        percentage: 90,
        status: 'GRADED',
        submittedAt: new Date('2026-11-21T10:40:00Z'),
        teacherFeedback: 'Excellent tree traversal implementation.',
      },
      // usr-student-002: Passed (15/20, 75%)
      {
        id: 'sub-t2-usr-002',
        assessmentId: 'test-1795626220907',
        assessmentTitle: 'Continuous Assessment 2: Binary Trees & Heaps',
        subject: 'Data Structures and Algorithms',
        studentId: 'usr-student-002',
        studentName: 'V. Senthilkumar',
        classroomId,
        teacherId,
        score: 15,
        totalMarks: 20,
        percentage: 75,
        status: 'GRADED',
        submittedAt: new Date('2026-11-21T10:50:00Z'),
        teacherFeedback: 'Good comprehension of heap insert and extract-min.',
      },
      // usr-student-001: Needs Improvement (7/20, 35%)
      {
        id: 'sub-t2-usr-001',
        assessmentId: 'test-1795626220907',
        assessmentTitle: 'Continuous Assessment 2: Binary Trees & Heaps',
        subject: 'Data Structures and Algorithms',
        studentId: 'usr-student-001',
        studentName: 'Janu Shree L.S',
        classroomId,
        teacherId,
        score: 7,
        totalMarks: 20,
        percentage: 35,
        status: 'GRADED',
        submittedAt: new Date('2026-11-21T11:00:00Z'),
        teacherFeedback: 'Review binary search tree balancing and rotations.',
      },
      // (usr-student-003 is Not Submitted)

      // Test 3: Practice Assessment 3: Graph Traversal & Dijkstra (Total: 4 assigned)
      // usr-student-001: Passed (14/16, 88%)
      {
        id: 'sub-t3-usr-001',
        assessmentId: 'test-1795626288467',
        assessmentTitle: 'Practice Assessment 3: Graph Traversal & Dijkstra Algorithm',
        subject: 'Data Structures and Algorithms',
        studentId: 'usr-student-001',
        studentName: 'Janu Shree L.S',
        classroomId,
        teacherId,
        score: 14,
        totalMarks: 16,
        percentage: 88,
        status: 'GRADED',
        submittedAt: new Date('2026-11-24T14:30:00Z'),
        teacherFeedback: 'Strong improvement! Great graph adjacency list construction.',
      },
      // usr-student-999: Needs Improvement (4/16, 25%)
      {
        id: 'sub-t3-usr-999',
        assessmentId: 'test-1795626288467',
        assessmentTitle: 'Practice Assessment 3: Graph Traversal & Dijkstra Algorithm',
        subject: 'Data Structures and Algorithms',
        studentId: 'usr-student-999',
        studentName: 'Ananya Sharma',
        classroomId,
        teacherId,
        score: 4,
        totalMarks: 16,
        percentage: 25,
        status: 'GRADED',
        submittedAt: new Date('2026-11-24T14:40:00Z'),
        teacherFeedback: 'Need to review priority queue relaxation steps in Dijkstra.',
      },
      // (usr-student-002 is Absent - recorded in Attendance)
      // (usr-student-003 is Not Submitted)

      // Test 4: Diagnostic Quiz 0: Discrete Mathematics & Proofs (Total: 4 assigned)
      // usr-student-999: Passed (9/10, 90%)
      {
        id: 'sub-t4-usr-999',
        assessmentId: 'test-1795626288704',
        assessmentTitle: 'Diagnostic Quiz 0: Discrete Mathematics & Proofs',
        subject: 'Data Structures and Algorithms',
        studentId: 'usr-student-999',
        studentName: 'Ananya Sharma',
        classroomId,
        teacherId,
        score: 9,
        totalMarks: 10,
        percentage: 90,
        status: 'GRADED',
        submittedAt: new Date('2026-11-12T09:30:00Z'),
        teacherFeedback: 'Very strong foundation in propositional logic.',
      },
      // usr-student-001: Passed (8/10, 80%)
      {
        id: 'sub-t4-usr-001',
        assessmentId: 'test-1795626288704',
        assessmentTitle: 'Diagnostic Quiz 0: Discrete Mathematics & Proofs',
        subject: 'Data Structures and Algorithms',
        studentId: 'usr-student-001',
        studentName: 'Janu Shree L.S',
        classroomId,
        teacherId,
        score: 8,
        totalMarks: 10,
        percentage: 80,
        status: 'GRADED',
        submittedAt: new Date('2026-11-12T09:35:00Z'),
        teacherFeedback: 'Solid mathematical reasoning.',
      },
      // usr-student-002: Needs Improvement (3/10, 30%)
      {
        id: 'sub-t4-usr-002',
        assessmentId: 'test-1795626288704',
        assessmentTitle: 'Diagnostic Quiz 0: Discrete Mathematics & Proofs',
        subject: 'Data Structures and Algorithms',
        studentId: 'usr-student-002',
        studentName: 'V. Senthilkumar',
        classroomId,
        teacherId,
        score: 3,
        totalMarks: 10,
        percentage: 30,
        status: 'GRADED',
        submittedAt: new Date('2026-11-12T09:40:00Z'),
        teacherFeedback: 'Review induction and recursion basics.',
      },
      // (usr-student-003 is Absent - recorded in Attendance)
    ];

    for (const sub of submissionsToSeed) {
      await AssessmentSubmission.create(sub);
    }

    // 4. Record Attendance Absentees for specific tests
    // Test 1 (2026-11-18): usr-student-003 ABSENT
    await Attendance.findOneAndUpdate(
      { studentId: 'usr-student-003', classroomId, date: '2026-11-18' },
      {
        $set: {
          id: 'att-t1-usr-003',
          studentId: 'usr-student-003',
          studentName: 'Karthik Raja S',
          teacherId,
          classroomId,
          classroomName: 'Data Structures and Algorithms',
          subject: 'Data Structures and Algorithms',
          date: '2026-11-18',
          status: 'ABSENT',
          remarks: 'Officially recorded absent on assessment date.',
        },
      },
      { upsert: true }
    );

    // Test 3 (2026-11-24): usr-student-002 ABSENT
    await Attendance.findOneAndUpdate(
      { studentId: 'usr-student-002', classroomId, date: '2026-11-24' },
      {
        $set: {
          id: 'att-t3-usr-002',
          studentId: 'usr-student-002',
          studentName: 'V. Senthilkumar',
          teacherId,
          classroomId,
          classroomName: 'Data Structures and Algorithms',
          subject: 'Data Structures and Algorithms',
          date: '2026-11-24',
          status: 'ABSENT',
          remarks: 'Officially recorded absent on assessment date.',
        },
      },
      { upsert: true }
    );

    // Test 4 (2026-11-12): usr-student-003 ABSENT
    await Attendance.findOneAndUpdate(
      { studentId: 'usr-student-003', classroomId, date: '2026-11-12' },
      {
        $set: {
          id: 'att-t4-usr-003',
          studentId: 'usr-student-003',
          studentName: 'Karthik Raja S',
          teacherId,
          classroomId,
          classroomName: 'Data Structures and Algorithms',
          subject: 'Data Structures and Algorithms',
          date: '2026-11-12',
          status: 'ABSENT',
          remarks: 'Officially recorded absent on diagnostic test date.',
        },
      },
      { upsert: true }
    );

    console.log('[SEED SUCCESS] 4 Assessments, verified submissions, and official attendance records successfully updated.');
    process.exit(0);
  } catch (err) {
    console.error('Seed Error:', err);
    process.exit(1);
  }
}

seed();

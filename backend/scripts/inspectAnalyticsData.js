const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const Class = require('../models/Class');
const PrivateClassroom = require('../models/PrivateClassroom');
const Enrollment = require('../models/Enrollment');
const Attendance = require('../models/Attendance');
const User = require('../models/User');

async function main() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('[CONNECTED]');

    const classes = await Class.find().lean();
    console.log('Public Classes:', classes.map((c) => ({ id: c.id, name: c.className })));

    const pClasses = await PrivateClassroom.find().lean();
    console.log('Private Classes:', pClasses.map((c) => ({ id: c.classId || c.id, name: c.className })));

    const tests = await Assessment.find().lean();
    console.log(
      'Assessments:',
      tests.map((t) => ({ id: t.id, title: t.title, classId: t.classroomId, marks: t.totalMarks }))
    );

    const enrollments = await Enrollment.find().lean();
    console.log(
      'Enrollments:',
      enrollments.map((e) => ({ classId: e.classId, studentId: e.studentId, studentName: e.studentName, status: e.status }))
    );

    const subs = await AssessmentSubmission.find().lean();
    console.log(
      'Submissions:',
      subs.map((s) => ({
        id: s.id,
        studentId: s.studentId,
        studentName: s.studentName,
        testId: s.assessmentId,
        score: s.score,
        totalMarks: s.totalMarks,
        pct: s.percentage,
        status: s.status,
      }))
    );

    const att = await Attendance.find().lean();
    console.log(
      'Attendance:',
      att.map((a) => ({
        studentId: a.studentId,
        studentName: a.studentName,
        classroomId: a.classroomId,
        date: a.date,
        status: a.status,
      }))
    );

    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

main();

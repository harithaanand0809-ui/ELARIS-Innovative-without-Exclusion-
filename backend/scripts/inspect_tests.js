const mongoose = require('mongoose');
require('dotenv').config();
const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');

async function check() {
  await mongoose.connect(process.env.MONGODB_URI);
  const tests = await Assessment.find().lean();
  console.log('Total tests in DB:', tests.length);
  tests.forEach(t => {
    console.log(`- [${t.id}] ${t.title} | Subject: ${t.subject} | Teacher: ${t.teacherName} | Assigned: ${JSON.stringify(t.assignedStudentIds)} | Class: ${t.classroomId} | Type: ${t.assignmentType} | Published: ${t.isPublished} | Status: ${t.status}`);
  });
  const subs = await AssessmentSubmission.find().lean();
  console.log('Total submissions in DB:', subs.length);
  subs.forEach(s => {
    console.log(`- [${s.id}] Test: ${s.assessmentId} | Student: ${s.studentId} (${s.studentName}) | Status: ${s.status} | Score: ${s.score}/${s.totalMarks}`);
  });
  process.exit(0);
}
check();

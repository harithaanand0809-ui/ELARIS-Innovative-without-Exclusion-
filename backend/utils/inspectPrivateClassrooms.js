const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const backendEnvPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
} else {
  dotenv.config();
}

const PrivateClassroom = require('../models/PrivateClassroom');
const Enrollment = require('../models/Enrollment');

async function inspect() {
  await mongoose.connect(process.env.MONGODB_URI);
  const pvt = await PrivateClassroom.find();
  console.log(`--- PRIVATE CLASSROOMS (Count: ${pvt.length}) ---`);
  pvt.forEach(p => console.log(p.classId, '| code:', p.code, '| name:', p.className, '| subject:', p.subject, '| teacher:', p.teacherName, '| members:', JSON.stringify(p.members)));
  
  const enrolls = await Enrollment.find();
  console.log(`--- ENROLLMENTS (Count: ${enrolls.length}) ---`);
  enrolls.forEach(e => console.log(e.id, '| classId:', e.classId, '| studentId:', e.studentId, '| studentName:', e.studentName));

  process.exit(0);
}
inspect().catch(err => { console.error(err); process.exit(1); });

require('dotenv').config();
const mongoose = require('mongoose');

async function run() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/elaris';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB for deduplication.');

  const AssessmentSubmission = require('../models/AssessmentSubmission');
  const StudentAcademicJourney = require('../models/StudentAcademicJourney');

  // 1. Deduplicate AssessmentSubmissions
  const allSubmissions = await AssessmentSubmission.find({}).sort({ createdAt: 1, submittedAt: 1 });
  const seenAttempts = new Set();
  const duplicateIds = [];

  for (const sub of allSubmissions) {
    if (!sub.submittedAt && sub.status === 'GRADED') {
      duplicateIds.push(sub._id);
      continue;
    }
    const key = `${sub.studentId}___${sub.assessmentId}___${sub.attemptNumber || 1}`;
    if (seenAttempts.has(key)) {
      duplicateIds.push(sub._id);
    } else {
      seenAttempts.add(key);
    }
  }

  console.log(`Found ${duplicateIds.length} duplicate submission records to remove.`);
  if (duplicateIds.length > 0) {
    const res = await AssessmentSubmission.deleteMany({ _id: { $in: duplicateIds } });
    console.log(`Deleted ${res.deletedCount} duplicate submissions.`);
  }

  // 2. Build compound unique index
  try {
    await AssessmentSubmission.collection.createIndex(
      { studentId: 1, assessmentId: 1, attemptNumber: 1 },
      { unique: true, background: false }
    );
    console.log('Index { studentId: 1, assessmentId: 1, attemptNumber: 1 } ensured.');
  } catch (idxErr) {
    console.warn('Index notice:', idxErr.message);
  }

  // 3. Clean and verify StudentAcademicJourney baseline for students
  const journeys = await StudentAcademicJourney.find({});
  for (const j of journeys) {
    const studentSubs = await AssessmentSubmission.find({
      studentId: j.studentId,
      status: { $in: ['GRADED', 'SUBMITTED', 'PENDING_EVALUATION'] },
      submittedAt: { $ne: null }
    }).sort({ submittedAt: 1 });

    if (studentSubs.length > 0) {
      const firstVerified = studentSubs[0];
      j.baselineScore = firstVerified.percentage;
      j.baselineAssessmentId = firstVerified.assessmentId;
      j.baselineAssessmentTitle = firstVerified.assessmentTitle;
      j.baselineEstablishedDate = firstVerified.submittedAt;
      await j.save();
      console.log(`Fixed journey baseline for ${j.studentId}: ${j.baselineScore}% (${j.baselineAssessmentTitle})`);
    }
  }

  // 4. Output final status
  const finalSubs = await AssessmentSubmission.find({}).sort({ submittedAt: 1 });
  console.log(`Total remaining valid submissions: ${finalSubs.length}`);
  finalSubs.forEach(s => {
    console.log(` -> ID: ${s.id} | student: ${s.studentId} | test: ${s.assessmentTitle} | attempt: ${s.attemptNumber} | %: ${s.percentage} | status: ${s.status}`);
  });

  process.exit(0);
}

run().catch(err => {
  console.error('Deduplication failed:', err);
  process.exit(1);
});

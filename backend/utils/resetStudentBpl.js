const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const BplRecord = require('../models/BplRecord');

async function run() {
  try {
    const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/elaris';
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 4000 });
    console.log('Connected to MongoDB.');

    const studentId = 'usr-student-001';
    let record = await BplRecord.findOne({ studentId });
    console.log('Current record before reset:', record ? {
      studentId: record.studentId,
      status: record.status,
      isVerified: record.isVerified,
      applicationId: record.applicationId,
      draftStep: record.draftStep,
      completedSteps: record.completedSteps
    } : 'None found');

    if (process.argv.includes('--reset')) {
      if (record) {
        await BplRecord.deleteOne({ studentId });
        console.log(`Deleted BplRecord for ${studentId} to ensure clean Not Started state.`);
      }
    }

    await mongoose.disconnect();
    console.log('Done.');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

run();

const mongoose = require('mongoose');
require('dotenv').config();
const Certificate = require('../models/Certificate');

async function check() {
  await mongoose.connect(process.env.MONGODB_URI);
  const certs = await Certificate.find({
    $or: [
      { studentId: 'RL-2026-5467' },
      { studentId: 'ret-1795949289254' },
      { studentName: /Anand/i }
    ]
  }).lean();
  console.log('Found certificates for Anand:', certs.length);
  certs.forEach(c => {
    console.log(`- [${c.certificateNumber}] ${c.achievementTitle} | Type: ${c.certificateType} | Status: ${c.verificationStatus} | StudentId: ${c.studentId}`);
  });

  const totalCerts = await Certificate.countDocuments();
  console.log('Total certificates across system:', totalCerts);
  process.exit(0);
}
check();

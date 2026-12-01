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

const BplRecord = require('../models/BplRecord');

async function check() {
  await mongoose.connect(process.env.MONGODB_URI);
  const items = await BplRecord.find();
  console.log('Total BplRecords:', items.length);
  items.forEach(i => console.log(i._id.toString(), '| studentId:', i.studentId, '| status:', i.status, '| isVerified:', i.isVerified, '| appNo:', i.applicationId, '| cardNo:', i.bplCardNumber));
  process.exit(0);
}
check().catch(e => { console.error(e); process.exit(1); });

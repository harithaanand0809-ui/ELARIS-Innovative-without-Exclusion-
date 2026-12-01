require('dotenv').config({ path: 'backend/.env' });
const mongoose = require('mongoose');

async function check() {
  await mongoose.connect(process.env.MONGODB_URI);
  const cls = await mongoose.connection.db.collection('classes').findOne({ id: 'cls-1795565498631' });
  console.log('Class cls-1795565498631:', JSON.stringify(cls, null, 2));

  const enrolls = await mongoose.connection.db.collection('enrollments').find({
    $or: [{ classId: 'cls-1795565498631' }, { classroomId: 'cls-1795565498631' }]
  }).toArray();
  console.log('Enrolls count:', enrolls.length, 'sample:', enrolls.slice(0, 3));

  const allEnrolls = await mongoose.connection.db.collection('enrollments').find().toArray();
  console.log('All enrolls count:', allEnrolls.length, 'sample:', allEnrolls.slice(0, 3));

  const atts = await mongoose.connection.db.collection('attendances').find({
    $or: [{ classId: 'cls-1795565498631' }, { classroomId: 'cls-1795565498631' }]
  }).toArray();
  console.log('Atts count:', atts.length, 'sample:', atts.slice(0, 3));

  const allAtts = await mongoose.connection.db.collection('attendances').find().toArray();
  console.log('All atts count:', allAtts.length, 'sample:', allAtts.slice(0, 3));

  const rules = await mongoose.connection.db.collection('certificateeligibilities').find().toArray();
  console.log('Certificate rules count:', rules.length, 'sample:', rules);

  const reqs = await mongoose.connection.db.collection('certificaterequests').find().toArray();
  console.log('Certificate requests count:', reqs.length, 'sample:', reqs);

  await mongoose.disconnect();
}
check();

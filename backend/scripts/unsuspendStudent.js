require('dotenv').config({ path: 'backend/.env' });
const mongoose = require('mongoose');

async function fix() {
  await mongoose.connect(process.env.MONGODB_URI);
  await mongoose.connection.db.collection('users').updateOne(
    { userId: 'usr-student-002' },
    { $set: { status: 'active', suspensionReason: '' } }
  );
  await mongoose.connection.db.collection('users').updateOne(
    { userId: 'usr-student-001' },
    { $set: { status: 'active', suspensionReason: '' } }
  );

  const u2 = await mongoose.connection.db.collection('users').findOne({ userId: 'usr-student-002' });
  console.log('usr-student-002:', { email: u2.email, status: u2.status });
  const u1 = await mongoose.connection.db.collection('users').findOne({ userId: 'usr-student-001' });
  console.log('usr-student-001:', { email: u1.email, status: u1.status });

  await mongoose.disconnect();
}
fix();

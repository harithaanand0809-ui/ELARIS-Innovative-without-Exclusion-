const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'backend/.env' });

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
  const teachers = await User.find({ role: 'teacher' }).limit(5);
  console.log('Teachers:', teachers.map(t => ({ id: t.userId, name: t.name, email: t.email, subject: t.subject || t.specialization })));
  await mongoose.disconnect();
};
run();

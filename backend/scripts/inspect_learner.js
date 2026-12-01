const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'backend/.env' });

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
  const Classroom = mongoose.model('Classroom', new mongoose.Schema({}, { strict: false }));
  const TutorRequest = mongoose.model('TutorRequest', new mongoose.Schema({}, { strict: false }));

  const anand = await User.findOne({ email: 'anand.return.test1@elaris.edu' });
  console.log('Anand user:', anand ? { userId: anand.userId, studentId: anand.studentId, name: anand.name, enrolledClassrooms: anand.enrolledClassrooms } : null);

  const reqs = await TutorRequest.find({ studentId: { $in: [anand.userId, anand.studentId] } });
  console.log('Tutor requests count:', reqs.length);
  reqs.forEach(r => console.log('Req:', { id: r.id, teacherId: r.teacherId, teacherName: r.teacherName, status: r.status, type: r.type, classroomId: r.classroomId }));

  await mongoose.disconnect();
};
run();

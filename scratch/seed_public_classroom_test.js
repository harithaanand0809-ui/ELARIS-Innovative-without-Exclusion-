const mongoose = require('C:/Users/HARITHA/Desktop/elaris/backend/node_modules/mongoose');

const uri = 'mongodb+srv://harithaanand0809_db_user:gdzE75vNLnBVOuBz@cluster0.c7bzyca.mongodb.net/elaris?retryWrites=true&w=majority';

async function seed() {
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  const TutorRequest = require('C:/Users/HARITHA/Desktop/elaris/backend/models/TutorRequest');
  const Tutor = require('C:/Users/HARITHA/Desktop/elaris/backend/models/Tutor');
  const Notification = require('C:/Users/HARITHA/Desktop/elaris/backend/models/Notification');

  const studentId = 'RL-2026-5467';
  const studentName = 'Anand Sundar';
  const studentEmail = 'anand.return.test1@elaris.edu';

  // 1. Clean up existing public test requests for Anand to guarantee idempotency
  await TutorRequest.deleteMany({
    studentId,
    mentorshipType: 'PUBLIC'
  });

  // 2. Clean up old public notifications for clean state
  await Notification.deleteMany({
    studentId,
    type: 'classroom',
    title: { $regex: /Public/i }
  });

  const today = '2026-11-29';
  const pubReqId = 'tut-req-anand-pub-physics-01';

  // 3. Create Accepted PUBLIC TutorRequest with scheduled classes
  const scheduledClasses = [
    {
      classId: 'pubcls-phys-001',
      className: 'Fundamental Physics: Mechanics & Differential Motion',
      subject: 'Physics & Applied Mathematics',
      classroomType: 'PUBLIC',
      tutorId: 'tut-102',
      tutorName: 'Dr. Ramesh Ramanathan',
      studentId,
      studentName,
      tutorRequestId: pubReqId,
      classDate: today,
      startTime: '06:00 PM',
      endTime: '07:30 PM',
      mode: 'online',
      status: 'Join Now',
      meetUrl: 'https://meet.google.com/ela-public-physics',
      description: 'Open cohort lecture on Newtonian mechanics, coordinate transformations, and velocity vectors tailored for education returnees.',
      studyMaterials: [
        { title: 'Lecture Notes: Differential Kinematics Reference (PDF)', url: 'https://meet.google.com/ela-public-physics', type: 'PDF' }
      ]
    },
    {
      classId: 'pubcls-phys-002',
      className: 'Rotational Dynamics & Conservation Laws',
      subject: 'Physics & Applied Mathematics',
      classroomType: 'PUBLIC',
      tutorId: 'tut-102',
      tutorName: 'Dr. Ramesh Ramanathan',
      studentId,
      studentName,
      tutorRequestId: pubReqId,
      classDate: '2026-12-06',
      startTime: '06:00 PM',
      endTime: '07:30 PM',
      mode: 'online',
      status: 'Upcoming',
      meetUrl: 'https://meet.google.com/ela-public-physics',
      description: 'Torque, moment of inertia, angular momentum, and multi-body rotational equilibrium.',
      studyMaterials: [
        { title: 'Syllabus Handout: Rotational Mechanics Outline', url: 'https://meet.google.com/ela-public-physics', type: 'Handout' }
      ]
    },
    {
      classId: 'pubcls-phys-003',
      className: 'Thermodynamics & Heat Transfer Refresher',
      subject: 'Physics & Applied Mathematics',
      classroomType: 'PUBLIC',
      tutorId: 'tut-102',
      tutorName: 'Dr. Ramesh Ramanathan',
      studentId,
      studentName,
      tutorRequestId: pubReqId,
      classDate: '2026-11-22',
      startTime: '05:30 PM',
      endTime: '07:00 PM',
      mode: 'online',
      status: 'Completed',
      meetUrl: 'https://meet.google.com/ela-public-physics',
      description: 'Laws of thermodynamics, Carnot efficiency, entropy calculations, and real gases.',
      studyMaterials: []
    },
    {
      classId: 'pubcls-phys-004',
      className: 'Applied Optics & Wave Phenomena Seminar',
      subject: 'Physics & Applied Mathematics',
      classroomType: 'PUBLIC',
      tutorId: 'tut-102',
      tutorName: 'Dr. Ramesh Ramanathan',
      studentId,
      studentName,
      tutorRequestId: pubReqId,
      classDate: '2026-12-12',
      startTime: '06:30 PM',
      endTime: '08:00 PM',
      mode: 'online',
      status: 'Rescheduled',
      meetUrl: 'https://meet.google.com/ela-public-physics',
      description: 'Rescheduled due to department inter-collegiate science symposium. Revised date: Dec 12, 2026.',
      studyMaterials: []
    }
  ];

  await TutorRequest.create({
    id: pubReqId,
    studentId,
    studentName,
    studentEmail,
    studentDepartment: 'Higher Secondary (12th Grade)',
    tutorId: 'tut-102',
    tutorName: 'Dr. Ramesh Ramanathan',
    mentorshipType: 'PUBLIC',
    subject: 'Physics & Applied Mathematics',
    reason: 'Remedial physics and calculus bridging for university reentry',
    preferredSchedule: 'Mon, Wed, Fri 06:00 PM - 07:30 PM',
    modePreference: 'online',
    message: 'Returning scholar requesting free public cohort mentorship in foundational physics.',
    status: 'Active Mentorship',
    scheduledDate: today,
    meetUrl: 'https://meet.google.com/ela-public-physics',
    scheduledClasses
  });

  // 4. Create a Pending Request for another subject to demonstrate that pending requests DO NOT generate classroom access
  await TutorRequest.create({
    id: 'tut-req-anand-pending-chem-01',
    studentId,
    studentName,
    studentEmail,
    studentDepartment: 'Higher Secondary (12th Grade)',
    tutorId: 'tut-103',
    tutorName: 'Dr. Anita Desai',
    mentorshipType: 'PUBLIC',
    subject: 'Organic Chemistry & Molecular Reactions',
    reason: 'Organic synthesis bridge modules',
    preferredSchedule: 'Tuesday & Thursday Evenings',
    modePreference: 'online',
    message: 'Requesting public mentorship cohort for Organic Chemistry.',
    status: 'Pending Approval',
    scheduledDate: '2026-12-08',
    scheduledClasses: [
      {
        classId: 'pubcls-chem-pending',
        className: 'Hydrocarbons & Stereochemistry Bridge',
        subject: 'Organic Chemistry & Molecular Reactions',
        classroomType: 'PUBLIC',
        tutorId: 'tut-103',
        tutorName: 'Dr. Anita Desai',
        studentId,
        studentName,
        tutorRequestId: 'tut-req-anand-pending-chem-01',
        classDate: '2026-12-08',
        startTime: '05:00 PM',
        endTime: '06:30 PM',
        mode: 'online',
        status: 'Upcoming',
        meetUrl: '',
        description: 'Should not appear in Public Classroom because request is Pending Approval.'
      }
    ]
  });

  // 5. Create notifications in MongoDB
  await Notification.create([
    {
      id: `notif-pub-${Date.now()}-1`,
      studentId,
      title: 'Public Mentorship Accepted: Dr. Ramesh Ramanathan',
      message: 'Dr. Ramesh Ramanathan has accepted your public mentorship request in Physics & Applied Mathematics. Free cohort classes have been assigned to your Public Classroom.',
      type: 'classroom',
      link: '/returning-learner/public-classroom',
      read: false,
      createdAt: new Date(Date.now() - 3600000 * 5)
    },
    {
      id: `notif-pub-${Date.now()}-2`,
      studentId,
      title: 'New Public Class Assigned: Fundamental Physics: Mechanics',
      message: 'Dr. Ramesh Ramanathan has assigned a free public classroom session on 2026-11-29 (06:00 PM - 07:30 PM). Live joining is active today.',
      type: 'classroom',
      link: '/returning-learner/public-classroom',
      read: false,
      createdAt: new Date(Date.now() - 3600000 * 2)
    },
    {
      id: `notif-pub-${Date.now()}-3`,
      studentId,
      title: 'Public Class Rescheduled: Applied Optics & Wave Phenomena',
      message: 'Your public session has been rescheduled to 2026-12-12 (06:30 PM - 08:00 PM) due to department university symposium.',
      type: 'classroom',
      link: '/returning-learner/public-classroom',
      read: false,
      createdAt: new Date(Date.now() - 1800000)
    }
  ]);

  console.log('Seeded Public Classroom test data successfully.');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});

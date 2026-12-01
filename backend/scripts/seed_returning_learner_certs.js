const mongoose = require('mongoose');
require('dotenv').config();
const Certificate = require('../models/Certificate');
const User = require('../models/User');

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');

  // 1. Locate student Anand Sundar
  const student = await User.findOne({
    $or: [
      { email: 'anand.return.test1@elaris.edu' },
      { studentId: 'RL-2026-5467' },
      { userId: 'ret-1795949289254' }
    ]
  });

  if (!student) {
    console.error('Anand Sundar user record not found!');
    process.exit(1);
  }

  console.log('Found learner:', student.name, student.userId, student.studentId);

  // 2. Remove previous test certificates for Anand
  await Certificate.deleteMany({
    $or: [
      { studentId: student.userId },
      { studentId: student.studentId },
      { studentName: 'Anand Sundar' }
    ]
  });
  console.log('Cleared previous certificates for clean authentic test');

  // 3. Create Certificate 1: Public Classroom (Valid)
  const cert1 = new Certificate({
    id: `cert-${Date.now()}-1`,
    certificateId: 'ELARIS-PUB-2026-8812',
    certificateNumber: 'ELARIS-PUB-2026-8812',
    studentId: student.userId,
    teacherId: 'usr-teacher-001',
    classroomId: 'cls-math-101',
    courseId: 'CRS-CS-101',
    courseName: 'Computational Mathematics & Python Foundations',
    courseTitle: 'Computational Mathematics & Python Foundations',
    certificateType: 'Academic Excellence Award (Top 1 Gold)',
    certificateCategory: 'PUBLIC_CLASSROOM',
    category: 'PUBLIC_CLASSROOM',
    studentNameSnapshot: student.name,
    studentName: student.name,
    studentEmail: student.email,
    studentDepartment: 'B.Sc. Computer Applications (Returning Learner Track)',
    studentAcademicYear: '2026',
    achievementTitle: 'Excellence in Computational Mathematics & Python Programming',
    title: 'Excellence in Computational Mathematics & Python Programming',
    achievementDescription: 'Successfully completed 45 hours of intensive coursework, public classroom live sessions, and practical algorithm laboratory assignments with distinction.',
    issuingOrganization: 'ELARIS Inclusive Education & Academic Council',
    issuingAuthority: 'Dr. Ramesh Ramanathan, Professor & Public Classroom Lead',
    issuedBy: 'Dr. Ramesh Ramanathan',
    issuerSignatureTitle: 'Head of Public Learning Programs',
    templateId: 'gold_honors',
    verificationStatus: 'Valid',
    verificationToken: 'tok_pub_crs_8812_valid',
    verificationUrl: '/verify-certificate/ELARIS-PUB-2026-8812',
    qrCodeData: 'https://elaris.edu/verify/ELARIS-PUB-2026-8812',
    score: 95,
    rank: 1,
    issueDate: '2026-03-15'
  });

  // 4. Create Certificate 2: Private Classroom (Valid)
  const cert2 = new Certificate({
    id: `cert-${Date.now()}-2`,
    certificateId: 'ELARIS-PVT-2026-4521',
    certificateNumber: 'ELARIS-PVT-2026-4521',
    studentId: student.userId,
    teacherId: 'usr-teacher-002',
    classroomId: 'cls-priv-201',
    courseId: 'CRS-DS-201',
    courseName: 'Advanced Algorithms & Data Structures Mastery',
    courseTitle: 'Advanced Algorithms & Data Structures Mastery',
    certificateType: 'Private Mentorship Distinction',
    certificateCategory: 'PRIVATE_CLASSROOM',
    category: 'PRIVATE_CLASSROOM',
    studentNameSnapshot: student.name,
    studentName: student.name,
    studentEmail: student.email,
    studentDepartment: 'B.Sc. Computer Applications (Returning Learner Track)',
    studentAcademicYear: '2026',
    achievementTitle: 'Advanced Algorithms & 1-on-1 Mentorship Distinction',
    title: 'Advanced Algorithms & 1-on-1 Mentorship Distinction',
    achievementDescription: 'Awarded for exceptional analytical mastery, problem solving during private tutoring sessions, and completion of full stack capstone projects.',
    issuingOrganization: 'ELARIS Inclusive Education & Academic Council',
    issuingAuthority: 'Priya Sundaram, M.Tech, Senior Tutor & Academic Mentor',
    issuedBy: 'Priya Sundaram',
    issuerSignatureTitle: 'Director of Personalized Mentorship',
    templateId: 'merit_distinction',
    verificationStatus: 'Valid',
    verificationToken: 'tok_pvt_merit_4521_valid',
    verificationUrl: '/verify-certificate/ELARIS-PVT-2026-4521',
    qrCodeData: 'https://elaris.edu/verify/ELARIS-PVT-2026-4521',
    score: 91,
    rank: 2,
    issueDate: '2026-03-20'
  });

  // 5. Create Certificate 3: Course Completion (Valid)
  const cert3 = new Certificate({
    id: `cert-${Date.now()}-3`,
    certificateId: 'ELARIS-CRS-2026-7310',
    certificateNumber: 'ELARIS-CRS-2026-7310',
    studentId: student.userId,
    teacherId: 'usr-teacher-001',
    classroomId: 'cls-math-102',
    courseId: 'CRS-CS-102',
    courseName: 'Foundations of Modern Web Engineering',
    courseTitle: 'Foundations of Modern Web Engineering',
    certificateType: 'Course Completion Certificate',
    certificateCategory: 'COURSE_COMPLETION',
    category: 'COURSE_COMPLETION',
    studentNameSnapshot: student.name,
    studentName: student.name,
    studentEmail: student.email,
    studentDepartment: 'B.Sc. Computer Applications (Returning Learner Track)',
    studentAcademicYear: '2026',
    achievementTitle: 'Full-Stack Web Development Course Completion',
    title: 'Full-Stack Web Development Course Completion',
    achievementDescription: 'Successful completion of 12 modules encompassing React, Node.js, and Cloud Deployment architecture.',
    issuingOrganization: 'ELARIS Inclusive Education & Academic Council',
    issuingAuthority: 'Dr. Ramesh Ramanathan',
    issuedBy: 'Dr. Ramesh Ramanathan',
    issuerSignatureTitle: 'Faculty Lead',
    templateId: 'standard_completion',
    verificationStatus: 'Valid',
    verificationToken: 'tok_crs_valid_7310',
    verificationUrl: '/verify-certificate/ELARIS-CRS-2026-7310',
    qrCodeData: 'https://elaris.edu/verify/ELARIS-CRS-2026-7310',
    score: 88,
    issueDate: '2026-02-28'
  });

  // 6. Create Certificate 4: Workshop Training / Revoked status
  const cert4 = new Certificate({
    id: `cert-${Date.now()}-4`,
    certificateId: 'ELARIS-WKS-2026-1109',
    certificateNumber: 'ELARIS-WKS-2026-1109',
    studentId: student.userId,
    teacherId: 'usr-teacher-001',
    classroomId: 'cls-wks-05',
    courseId: 'CRS-WKS-05',
    courseName: 'Cloud Architecture Bootcamp',
    courseTitle: 'Cloud Architecture Bootcamp',
    certificateType: 'Workshop Training Certificate',
    certificateCategory: 'WORKSHOP_TRAINING',
    category: 'WORKSHOP_TRAINING',
    studentNameSnapshot: student.name,
    studentName: student.name,
    studentEmail: student.email,
    studentDepartment: 'B.Sc. Computer Applications (Returning Learner Track)',
    studentAcademicYear: '2026',
    achievementTitle: 'Cloud Architecture Intensive Bootcamp',
    title: 'Cloud Architecture Intensive Bootcamp',
    achievementDescription: 'Provisional workshop attendance certificate.',
    issuingOrganization: 'ELARIS Inclusive Education & Academic Council',
    issuingAuthority: 'Dr. Ramesh Ramanathan',
    issuedBy: 'Dr. Ramesh Ramanathan',
    issuerSignatureTitle: 'Workshop Coordinator',
    templateId: 'workshop_specialist',
    verificationStatus: 'Revoked',
    status: 'REVOKED',
    verified: false,
    revocationReason: 'Incomplete practical laboratory evaluation hours.',
    verificationToken: 'tok_wks_revoked_1109',
    verificationUrl: '/verify-certificate/ELARIS-WKS-2026-1109',
    qrCodeData: 'https://elaris.edu/verify/ELARIS-WKS-2026-1109',
    issueDate: '2026-02-10'
  });

  await cert1.save();
  await cert2.save();
  await cert3.save();
  await cert4.save();

  console.log('Successfully seeded 4 authentic test certificates for Anand Sundar:');
  console.log('1. [Valid Public Gold]', cert1.certificateNumber, cert1.achievementTitle);
  console.log('2. [Valid Private Merit]', cert2.certificateNumber, cert2.achievementTitle);
  console.log('3. [Valid Course Completion]', cert3.certificateNumber, cert3.achievementTitle);
  console.log('4. [Revoked Workshop]', cert4.certificateNumber, cert4.achievementTitle);

  process.exit(0);
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});

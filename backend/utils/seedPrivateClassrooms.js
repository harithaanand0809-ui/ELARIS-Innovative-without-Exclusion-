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

const PrivateClassroom = require('../models/PrivateClassroom');
const Enrollment = require('../models/Enrollment');

const genuinePrivateClassrooms = [
  // 1. Primary Active Private Classroom (Dr. K. Swaminathan)
  {
    classId: 'pvt-cse-101',
    code: 'ELARIS-CSE-2026',
    className: 'Advanced Data Structures & Algorithms Lab',
    subject: 'Data Structures & Algorithms',
    teacherName: 'Dr. K. Swaminathan',
    teacherId: 'usr-teacher-001',
    department: 'B.E. Computer Science and Engineering',
    academicYear: '2025-2026 (Semester 4)',
    description: 'Exclusive practical laboratory for B.E. CSE honors students focusing on complex graph theory, dynamic programming optimizations, memory profiling, and competitive problem-solving.',
    capacity: 40,
    schedule: 'Mondays & Wednesdays (10:00 AM – 11:30 AM)',
    status: 'ACTIVE',
    codeExpiresAt: null,
    members: ['usr-student-001'],
    meetUrl: 'https://meet.google.com/pvt-dsa-lab',
    hasValidMeetUrl: true,
    isDeleted: false,
    learningMaterials: [
      {
        id: 'mat-dsa-01',
        title: 'Advanced Graph Algorithms & Maximum Flow Lab Manual',
        type: 'Lab Manual (PDF)',
        url: '/assets/sample-notes-dsa.pdf',
        uploadedAt: new Date('2026-02-10'),
      },
      {
        id: 'mat-dsa-02',
        title: 'Dynamic Programming State Reduction & Bitmask DP Handout',
        type: 'Lecture Notes',
        url: '/assets/sample-notes-dsa.pdf',
        uploadedAt: new Date('2026-02-14'),
      },
      {
        id: 'mat-dsa-03',
        title: 'C++ STL Performance Analysis & Custom Allocators Repository',
        type: 'Code Repository',
        url: 'https://github.com/elaris-academic/adv-dsa-lab',
        uploadedAt: new Date('2026-02-18'),
      },
    ],
    assignments: [
      {
        id: 'asg-dsa-01',
        title: 'Implementation of Push-Relabel Algorithm for Maximum Bipartite Matching',
        dueDate: 'March 15, 2026 (11:59 PM)',
        totalMarks: 50,
        description: 'Implement the push-relabel algorithm with FIFO vertex selection rule. Benchmark against standard Ford-Fulkerson.',
        submissionCount: 14,
      },
      {
        id: 'asg-dsa-02',
        title: 'Segment Tree with Lazy Propagation for Range Minimum Query',
        dueDate: 'March 25, 2026 (11:59 PM)',
        totalMarks: 50,
        description: 'Construct a generic Segment Tree class handling point updates, range updates with lazy tags, and range sum queries in O(log N).',
        submissionCount: 8,
      },
    ],
    announcements: [
      {
        id: 'anc-dsa-01',
        title: 'Lab Session 4 Google Meet Link Updated',
        message: 'Please join our live interactive code walk through on Google Meet at 10:00 AM sharp this Wednesday.',
        date: 'Feb 24, 2026',
      },
      {
        id: 'anc-dsa-02',
        title: 'Assignment 1 Submissions Now Open',
        message: 'Ensure your C++ code complies with C++20 standards and includes test cases for large graphs.',
        date: 'Feb 20, 2026',
      },
    ],
  },

  // 2. Machine Learning & Neural Networks Research Lab (Dr. C. Vijay)
  {
    classId: 'pvt-aiml-202',
    code: 'ELARIS-AIML-2026',
    className: 'Machine Learning & Neural Networks Research Lab',
    subject: 'Artificial Intelligence & Machine Learning',
    teacherName: 'Dr. C. Vijay',
    teacherId: 'usr-teacher-002',
    department: 'B.Tech AI & Data Science',
    academicYear: '2025-2026 (Semester 4)',
    description: 'Hands-on deep learning laboratory covering backpropagation mathematics, PyTorch neural network architectures, CNN image classifiers, and Transformer attention mechanisms.',
    capacity: 35,
    schedule: 'Tuesdays & Thursdays (02:00 PM – 03:30 PM)',
    status: 'ACTIVE',
    codeExpiresAt: null,
    members: [],
    meetUrl: 'https://meet.google.com/pvt-aiml-lab',
    hasValidMeetUrl: true,
    isDeleted: false,
    learningMaterials: [
      {
        id: 'mat-ml-01',
        title: 'PyTorch Tensor Fundamentals & Autograd Computational Graph Guide',
        type: 'Lab Manual',
        url: '/assets/sample-ai-slides.pdf',
        uploadedAt: new Date('2026-02-12'),
      },
      {
        id: 'mat-ml-02',
        title: 'Convolutional Neural Networks & Feature Extraction Visual Cheat-Sheet',
        type: 'Lecture Notes',
        url: '/assets/sample-ai-slides.pdf',
        uploadedAt: new Date('2026-02-16'),
      },
    ],
    assignments: [
      {
        id: 'asg-ml-01',
        title: 'Building a ResNet-18 Image Classifier on Fashion-MNIST with Data Augmentation',
        dueDate: 'March 20, 2026 (11:59 PM)',
        totalMarks: 100,
        description: 'Achieve >92% test accuracy on Fashion-MNIST using custom residual blocks, dropout, and AdamW optimizer.',
        submissionCount: 5,
      },
    ],
    announcements: [
      {
        id: 'anc-ml-01',
        title: 'Welcome to Section A Private Lab Cohort',
        message: 'Please complete the PyTorch environment setup before Thursday afternoon session.',
        date: 'Feb 22, 2026',
      },
    ],
  },

  // 3. Different Classroom with Identical Name (Testing Requirement 13)
  {
    classId: 'pvt-aiml-303',
    code: 'ELARIS-AIML-SEC-B',
    className: 'Machine Learning & Neural Networks Research Lab', // Identical name, different classId & teacher!
    subject: 'Artificial Intelligence & Machine Learning',
    teacherName: 'Prof. S. Divya',
    teacherId: 'usr-teacher-003',
    department: 'B.Tech AI & Data Science (Section B)',
    academicYear: '2025-2026 (Semester 4)',
    description: 'Section B research cohort dedicated to recurrent architectures, LSTM sequence models, and automated NLP text generation pipelines.',
    capacity: 30,
    schedule: 'Fridays (09:00 AM – 11:00 AM)',
    status: 'ACTIVE',
    codeExpiresAt: null,
    members: [],
    meetUrl: 'https://meet.google.com/pvt-aiml-secb',
    hasValidMeetUrl: true,
    isDeleted: false,
    learningMaterials: [
      {
        id: 'mat-ml-secb-01',
        title: 'Natural Language Processing Tokenization & Word2Vec Embeddings',
        type: 'Lab Manual',
        url: '/assets/sample-ai-slides.pdf',
        uploadedAt: new Date('2026-02-15'),
      },
    ],
    assignments: [
      {
        id: 'asg-ml-secb-01',
        title: 'Sentiment Analysis with Bidirectional LSTM and Attention Layer',
        dueDate: 'March 28, 2026 (11:59 PM)',
        totalMarks: 50,
        description: 'Train a bidirectional LSTM on IMDB movie reviews with pre-trained GloVe embeddings.',
        submissionCount: 0,
      },
    ],
    announcements: [
      {
        id: 'anc-ml-secb-01',
        title: 'Section B Cohort Orientation',
        message: 'Section B meets Friday mornings. Note the unique invite code ELARIS-AIML-SEC-B.',
        date: 'Feb 23, 2026',
      },
    ],
  },

  // 4. Expired Invitation Code Classroom (Testing Requirement 10)
  {
    classId: 'pvt-os-404',
    code: 'EXPIRED-OS-2025',
    className: 'Operating Systems Kernel Engineering Workshop',
    subject: 'Operating Systems',
    teacherName: 'Prof. S. Karthikeyan',
    teacherId: 'usr-teacher-004',
    department: 'B.E. Information Technology',
    academicYear: '2025-2026',
    description: 'Specialized kernel compilation, system call tracing with strace, and custom loadable kernel module development.',
    capacity: 25,
    schedule: 'Saturdays (10:00 AM – 12:00 PM)',
    status: 'ACTIVE',
    codeExpiresAt: new Date('2025-12-31T23:59:59.000Z'), // Expired code
    members: [],
    meetUrl: 'https://meet.google.com/pvt-os-workshop',
    hasValidMeetUrl: true,
    isDeleted: false,
    learningMaterials: [],
    assignments: [],
    announcements: [],
  },

  // 5. Full Classroom (Testing Requirement 11)
  {
    classId: 'pvt-cloud-505',
    code: 'FULL-CLOUD-2026',
    className: 'Cloud Microservices & Kubernetes Intensive',
    subject: 'Cloud Computing & DevOps',
    teacherName: 'Dr. V. Rajesh',
    teacherId: 'usr-teacher-005',
    department: 'B.Tech Cloud Architecture',
    academicYear: '2025-2026',
    description: 'High-density microservices orchestration cohort. Capacity strictly limited to 2 scholars due to cloud compute cluster quotas.',
    capacity: 2,
    schedule: 'Wednesdays & Fridays (04:00 PM – 05:30 PM)',
    status: 'ACTIVE',
    codeExpiresAt: null,
    members: ['usr-student-002', 'usr-student-003'], // Fully booked 2/2
    meetUrl: 'https://meet.google.com/pvt-cloud-cohort',
    hasValidMeetUrl: true,
    isDeleted: false,
    learningMaterials: [],
    assignments: [],
    announcements: [],
  },

  // 6. Inactive / Suspended Classroom (Testing Requirement: Inactive classroom)
  {
    classId: 'pvt-arch-606',
    code: 'INACTIVE-ARCH-2026',
    className: 'Microprocessor & Computer Architecture Honors Seminar',
    subject: 'Computer Architecture',
    teacherName: 'Dr. N. Selvam',
    teacherId: 'usr-teacher-006',
    department: 'B.E. Electronics & Communication',
    academicYear: '2025-2026',
    description: 'Advanced pipeline hazards, branch prediction algorithms, and FPGA synthesizable core implementations.',
    capacity: 30,
    schedule: 'Thursdays (11:00 AM – 12:30 PM)',
    status: 'INACTIVE', // Inactive status
    codeExpiresAt: null,
    members: [],
    meetUrl: null,
    hasValidMeetUrl: false,
    isDeleted: false,
    learningMaterials: [],
    assignments: [],
    announcements: [],
  },
];

async function seed() {
  try {
    console.log('[SEED] Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('[SEED] Connected successfully!');

    // 1. Clean up duplicate enrollments in Enrollment collection
    const allEnrollments = await Enrollment.find();
    console.log(`[SEED] Checking ${allEnrollments.length} enrollment records for duplicates...`);
    const seenEnrollKeys = new Set();
    const duplicateEnrollmentIds = [];

    for (const enr of allEnrollments) {
      const key = `${enr.classId}__${enr.studentId}`;
      if (seenEnrollKeys.has(key)) {
        duplicateEnrollmentIds.push(enr._id);
      } else {
        seenEnrollKeys.add(key);
      }
    }

    if (duplicateEnrollmentIds.length > 0) {
      console.log(`[SEED] Purging ${duplicateEnrollmentIds.length} duplicate enrollment records...`);
      await Enrollment.deleteMany({ _id: { $in: duplicateEnrollmentIds } });
    }

    // 2. Upsert genuine private classrooms
    for (const p of genuinePrivateClassrooms) {
      // Ensure unique members array
      p.members = Array.from(new Set(p.members));
      p.enrollments = p.members.map((sid) => ({
        enrollmentId: `enr-${p.classId}-${sid}`,
        studentId: sid,
        studentName: sid === 'usr-student-001' ? 'Janu Shree L.S' : 'Student',
        enrolledAt: new Date('2026-02-01'),
        status: 'ACTIVE',
      }));

      await PrivateClassroom.findOneAndUpdate(
        { classId: p.classId },
        { $set: p },
        { upsert: true, new: true }
      );
      console.log(`[SEED] Upserted Private Classroom: [${p.classId}] ${p.className} (Code: ${p.code})`);

      // Ensure Enrollment collection has active enrollment record for enrolled members
      for (const sid of p.members) {
        await Enrollment.findOneAndUpdate(
          { classId: p.classId, studentId: sid },
          {
            $set: {
              id: `enr-${p.classId}-${sid}`,
              classId: p.classId,
              studentId: sid,
              studentName: sid === 'usr-student-001' ? 'Janu Shree L.S' : 'Student',
              classroomType: 'PRIVATE',
              status: 'ACTIVE',
              enrolledAt: new Date('2026-02-01'),
            },
          },
          { upsert: true, new: true }
        );
      }
    }

    const totalCount = await PrivateClassroom.countDocuments();
    console.log(`[SEED] Final total private classrooms in DB: ${totalCount}`);
    process.exit(0);
  } catch (err) {
    console.error('[SEED ERROR]:', err);
    process.exit(1);
  }
}

seed();

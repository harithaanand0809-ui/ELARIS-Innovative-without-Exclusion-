const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config({ path: 'backend/.env' });

const Assignment = require('../models/Assignment');

const seedHomework = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const studentAliases = ['RL-2026-5467', 'ret-1795949289254'];
    const assignedStudentsList = [
      { studentId: 'RL-2026-5467', studentName: 'Anand Sundar', studentEmail: 'anand.return.test1@elaris.edu' },
      { studentId: 'ret-1795949289254', studentName: 'Anand Sundar', studentEmail: 'anand.return.test1@elaris.edu' },
    ];

    // 1. Homework 1: New / Assigned (Ready for submission)
    const hw1Id = 'hwk-rl-01-dsa';
    await Assignment.deleteOne({ id: hw1Id });
    const hw1 = await Assignment.create({
      id: hw1Id,
      title: 'Algorithm Analysis: Asymptotic Notations & Recurrence Relations',
      subject: 'Data Structures and Algorithms',
      classroomId: 'cls-dsa-101',
      classroomName: 'DSA Returning Cohort',
      classroomType: 'PUBLIC',
      teacherId: 'usr-teacher-001',
      teacherName: 'Ms. Anitha R',
      description: 'Analyze recursive algorithms using Master Theorem and Substitution method. Submit detailed derivations.',
      instructions: 'Answer the analytical questions in the text response box or attach your handwritten/typed derivation PDF. Clearly state the base cases and constant factors.',
      tasks: '1. Solve T(n) = 2T(n/2) + O(n) using Master Theorem Case 2.\n2. Compare merge sort and quick sort worst-case recurrence trees.\n3. Formally prove that f(n) = 3n^2 + 5n is in Theta(n^2) by finding constants c1, c2, and n0.',
      assignedDate: new Date(Date.now() - 3600000 * 24 * 3).toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 3600000 * 24 * 10).toISOString().split('T')[0],
      submissionDeadline: new Date(Date.now() + 3600000 * 24 * 10).toISOString().split('T')[0] + ' 23:59:59',
      submissionType: 'both',
      visibility: 'selected_students',
      assignedStudents: assignedStudentsList,
      attachments: [
        {
          name: 'master_theorem_reference_sheet.pdf',
          url: '/uploads/homework/master_theorem_reference_sheet.pdf',
          fileType: 'PDF',
          fileSize: 245000,
        },
      ],
      status: 'PUBLISHED',
      allowResubmission: true,
      submissions: [],
    });
    console.log('Seeded Homework 1 (New / Available):', hw1.id);

    // 2. Homework 2: Returned for Correction (with teacher correction notes & history)
    const hw2Id = 'hwk-rl-02-db';
    await Assignment.deleteOne({ id: hw2Id });
    const hw2 = await Assignment.create({
      id: hw2Id,
      title: 'Relational Schema Design & BCNF Decomposition',
      subject: 'Database Systems & SQL',
      classroomId: 'cls-db-201',
      classroomName: 'Database Architectures',
      classroomType: 'PUBLIC',
      teacherId: 'tch-1795460428869',
      teacherName: 'Prof. Sundar K',
      description: 'Decompose given universal relation R(A, B, C, D, E) with functional dependencies into BCNF while checking dependency preservation.',
      instructions: 'Submit step-by-step canonical cover and testing for lossless join decomposition.',
      tasks: 'Task 1: Compute minimum canonical cover for F = {A->BC, CD->E, B->D, E->A}.\nTask 2: Identify violation of BCNF in R1(A,B,C) and carry out lossless binary decomposition.',
      assignedDate: new Date(Date.now() - 3600000 * 24 * 10).toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 3600000 * 24 * 5).toISOString().split('T')[0],
      submissionDeadline: new Date(Date.now() + 3600000 * 24 * 5).toISOString().split('T')[0] + ' 18:00:00',
      submissionType: 'both',
      visibility: 'selected_students',
      assignedStudents: assignedStudentsList,
      attachments: [
        {
          name: 'normalization_problem_specification.pdf',
          url: '/uploads/homework/normalization_problem_specification.pdf',
          fileType: 'PDF',
          fileSize: 184000,
        },
      ],
      status: 'PUBLISHED',
      allowResubmission: true,
      submissions: [
        {
          submissionId: `sub-hwk-db-01`,
          studentId: 'RL-2026-5467',
          studentName: 'Anand Sundar',
          studentEmail: 'anand.return.test1@elaris.edu',
          answerText: 'Universal relation decomposed into R1(A,B,C) and R2(C,D,E). Functional dependencies were partially verified against the candidate keys.',
          fileName: 'anand_bcnf_decomposition_draft.pdf',
          fileUrl: '/uploads/homework/anand_bcnf_decomposition_draft.pdf',
          fileSize: 412000,
          fileType: 'PDF',
          submissionType: 'both',
          status: 'RETURNED_FOR_CORRECTION',
          reviewStatus: 'Returned for Correction',
          teacherFeedback: 'Good start on the candidate key derivations, but your decomposition in Step 3 does not preserve the dependency B -> D. Please re-verify the lossless join test.',
          correctionNotes: 'Please revise Step 3: verify dependency preservation for B -> D and re-upload your amended proof. Ensure all intermediate relations are checked against BCNF determinants.',
          submittedAt: new Date(Date.now() - 3600000 * 24 * 4),
          reviewedAt: new Date(Date.now() - 3600000 * 24 * 2),
          reviewedBy: 'Prof. Sundar K',
          history: [
            {
              version: 1,
              submittedAt: new Date(Date.now() - 3600000 * 24 * 4),
              answerText: 'Initial draft: Universal relation decomposed into R1(A,B,C) and R2(C,D,E).',
              fileName: 'anand_bcnf_decomposition_draft.pdf',
              fileUrl: '/uploads/homework/anand_bcnf_decomposition_draft.pdf',
              fileSize: 412000,
              fileType: 'PDF',
              submissionType: 'both',
              teacherFeedback: 'Good start on the candidate key derivations, but your decomposition in Step 3 does not preserve the dependency B -> D.',
              correctionNotes: 'Please revise Step 3: verify dependency preservation for B -> D.',
              reviewStatus: 'Returned for Correction',
              reviewedAt: new Date(Date.now() - 3600000 * 24 * 2),
              reviewedBy: 'Prof. Sundar K',
            },
          ],
        },
      ],
    });
    console.log('Seeded Homework 2 (Returned for Correction):', hw2.id);

    // 3. Homework 3: Reviewed / Completed with Written Teacher Feedback
    const hw3Id = 'hwk-rl-03-math';
    await Assignment.deleteOne({ id: hw3Id });
    const hw3 = await Assignment.create({
      id: hw3Id,
      title: 'Induction Proofs & Recurrence Equations in Graph Theory',
      subject: 'Foundational Mathematics',
      classroomId: 'cls-math-102',
      classroomName: 'Discrete Maths Foundations',
      classroomType: 'PUBLIC',
      teacherId: 'usr-teacher-002',
      teacherName: 'Dr. M. Sivaraman',
      description: 'Structural induction exercises for planar graphs and chromatic polynomial computations.',
      instructions: 'Demonstrate base case, inductive hypothesis, and Euler\'s formula V - E + F = 2.',
      tasks: 'Prove that every simple connected planar graph has at least one vertex of degree at most 5.',
      assignedDate: new Date(Date.now() - 3600000 * 24 * 16).toISOString().split('T')[0],
      dueDate: new Date(Date.now() - 3600000 * 24 * 6).toISOString().split('T')[0],
      submissionDeadline: new Date(Date.now() - 3600000 * 24 * 6).toISOString().split('T')[0] + ' 17:00:00',
      submissionType: 'both',
      visibility: 'selected_students',
      assignedStudents: assignedStudentsList,
      attachments: [],
      status: 'PUBLISHED',
      allowResubmission: false,
      submissions: [
        {
          submissionId: `sub-hwk-math-01`,
          studentId: 'RL-2026-5467',
          studentName: 'Anand Sundar',
          studentEmail: 'anand.return.test1@elaris.edu',
          answerText: 'Proof by contradiction using Euler\'s formula V - E + F = 2. If every vertex has degree >= 6, then 2E = sum(deg(v)) >= 6V, which implies E >= 3V. For planar graphs with V >= 3, E <= 3V - 6, creating a direct contradiction.',
          fileName: 'anand_planar_graph_proof.pdf',
          fileUrl: '/uploads/homework/anand_planar_graph_proof.pdf',
          fileSize: 320000,
          fileType: 'PDF',
          submissionType: 'both',
          status: 'SUBMITTED',
          reviewStatus: 'Reviewed',
          teacherFeedback: 'Exemplary clarity in the contradiction argument! Your algebraic inequality steps following Euler\'s planar formula are thoroughly justified and mathematically sound.',
          correctionNotes: '',
          submittedAt: new Date(Date.now() - 3600000 * 24 * 8),
          reviewedAt: new Date(Date.now() - 3600000 * 24 * 6),
          reviewedBy: 'Dr. M. Sivaraman',
          history: [],
        },
      ],
    });
    console.log('Seeded Homework 3 (Reviewed with Teacher Feedback):', hw3.id);

    await mongoose.disconnect();
    console.log('Homework seeding completed successfully.');
  } catch (err) {
    console.error('Homework seeding error:', err);
    process.exit(1);
  }
};

seedHomework();

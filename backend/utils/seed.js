const Class = require('../models/Class');
const PublicClassroom = require('../models/PublicClassroom');
const BplRecord = require('../models/BplRecord');
const EbookProgress = require('../models/EbookProgress');

const StudentProfile = require('../models/StudentProfile');
const PrivateClassroom = require('../models/PrivateClassroom');
const Tutor = require('../models/Tutor');
const OfflineResource = require('../models/OfflineResource');
const Scholarship = require('../models/Scholarship');
const SupportProgramme = require('../models/SupportProgramme');
const Attendance = require('../models/Attendance');
const StudentProgress = require('../models/StudentProgress');
const CareerPathway = require('../models/CareerPathway');
const Opportunity = require('../models/Opportunity');
const Certificate = require('../models/Certificate');
const Assessment = require('../models/Assessment');
const Notification = require('../models/Notification');
const Assignment = require('../models/Assignment');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const SystemSetting = require('../models/SystemSetting');
const AiHealthCheck = require('../models/AiHealthCheck');

const seedDatabase = async () => {
  try {
    // 1. Public Classes - Completely dynamic: teachers create and publish classes via Teacher Portal.
    // Do not seed dummy or sample public classes.

    // 2. Public Classroom Showcase
    if (!(await PublicClassroom.findOne({ key: 'primary' }))) {
      await PublicClassroom.create({
        key: 'primary',
        teacherName: 'Ms. Anitha R',
        subjectName: 'Data Structures',
        totalStudents: 428,
        classDay: 'Monday – Friday',
        classTime: '10:00 AM – 11:00 AM',
        classDepartment: 'B.E. CSE – Semester 1',
        status: 'Active',
        mode: 'online',
        meetUrl: 'https://meet.google.com/qrs-twuv-xyz',
        hasConfiguredMeetUrl: true,
      });
    }

    // 3. BPL Record (Kept clean - zero fabricated verification records)
    // Real applications must start in 'not_submitted' state and follow genuine 6-step admin review flow.

    // 4. Student Profile
    if (!(await StudentProfile.findOne({ studentId: 'usr-student-001' }))) {
      await StudentProfile.create({
        studentId: 'usr-student-001',
        name: 'Janu Shree L.S',
        email: 'janushree.cs@elaris.edu',
        phone: '+91 98765 43210',
        institution: 'Government College of Technology',
        department: 'B.E. Computer Science and Engineering',
        academicYear: '1st Year',
        preferredLanguage: 'ta',
        teachingLanguage: 'en',
        learningGoals: ['Master Algorithms', 'Apply for Post-Matric Scholarship', 'Build AI Web Apps'],
      });
    }

    // 5. Private Classrooms
    if ((await PrivateClassroom.countDocuments()) === 0) {
      await PrivateClassroom.create({
        classId: 'pvt-cse-101',
        code: 'ELARIS-CSE-2026',
        className: 'Advanced Data Structures & Algorithms Lab',
        subject: 'Computer Science',
        teacherName: 'Dr. K. Swaminathan',
        department: 'B.E. CSE – Year 1',
        description: 'Restricted access lab session for practical coding assignments and weekly reviews.',
        members: ['usr-student-001'],
        meetUrl: 'https://meet.google.com/prv-elaris-cse',
      });
    }

    // 6. Tutors (Public & Private Academic Mentors)
    const seedTutors = [
      {
        id: 'tut-101',
        userId: 'usr-tutor-001',
        name: 'Priya Sundaram',
        subject: 'Discrete Mathematics & Graph Theory',
        subjects: ['Discrete Mathematics & Graph Theory', 'Data Structures & Algorithms', 'Theory of Computation'],
        areasOfExpertise: ['Combinatorics', 'Recurrence Relations', 'Tree & Graph Algorithms'],
        languages: ['Tamil', 'English'],
        qualification: 'M.Tech CSE, Anna University (Gold Medalist)',
        institution: 'Anna University, Chennai',
        experience: '5 years teaching undergraduate engineering',
        rating: 4.9,
        totalReviews: 28,
        isVerified: true,
        status: 'active',
        freeOrPaid: 'free',
        mode: 'both',
        avatar: '/assets/student -icons.png.jpeg',
        offersPublicMentorship: true,
        publicCapacity: 5,
        currentAssignedCount: 0,
        publicDays: 'Monday, Wednesday, Friday',
        publicTiming: '06:00 PM – 07:30 PM',
        offersPrivateMentorship: true,
        privateSlots: [
          { slotId: 'tut101-s1', day: 'Tuesday', startTime: '05:00 PM', endTime: '06:00 PM', isBooked: false },
          { slotId: 'tut101-s2', day: 'Thursday', startTime: '05:00 PM', endTime: '06:00 PM', isBooked: false },
          { slotId: 'tut101-s3', day: 'Saturday', startTime: '10:00 AM', endTime: '11:30 AM', isBooked: false },
        ],
      },
      {
        id: 'tut-102',
        userId: 'usr-tutor-002',
        name: 'Arun Kumar M.',
        subject: 'Python & Web Development Fundamentals',
        subjects: ['Python & Web Development Fundamentals', 'Database Management Systems', 'Full Stack MERN'],
        areasOfExpertise: ['Python Programming', 'REST APIs', 'SQL & NoSQL Database Design'],
        languages: ['Tamil', 'English', 'Telugu'],
        qualification: 'B.Tech IT, Senior Software Architect',
        institution: 'Madras Institute of Technology (MIT)',
        experience: '6 years industry mentoring',
        rating: 4.8,
        totalReviews: 24,
        isVerified: true,
        status: 'active',
        freeOrPaid: 'free',
        mode: 'both',
        avatar: '/assets/student -icons.png.jpeg',
        offersPublicMentorship: true,
        publicCapacity: 4,
        currentAssignedCount: 0,
        publicDays: 'Tuesday & Thursday',
        publicTiming: '07:00 PM – 08:30 PM',
        offersPrivateMentorship: true,
        privateSlots: [
          { slotId: 'tut102-s1', day: 'Monday', startTime: '07:00 PM', endTime: '08:00 PM', isBooked: false },
          { slotId: 'tut102-s2', day: 'Wednesday', startTime: '07:00 PM', endTime: '08:00 PM', isBooked: false },
          { slotId: 'tut102-s3', day: 'Sunday', startTime: '04:00 PM', endTime: '05:30 PM', isBooked: false },
        ],
      },
      {
        id: 'tut-103',
        userId: 'usr-tutor-003',
        name: 'K. Soundararajan',
        subject: 'Operating Systems & Systems Programming',
        subjects: ['Operating Systems & Systems Programming', 'Computer Architecture', 'C/C++ Systems Design'],
        areasOfExpertise: ['Kernel Concurrency', 'Virtual Memory Systems', 'Linux Shell & Processes'],
        languages: ['Tamil', 'English'],
        qualification: 'Ph.D. Scholar, IIT Madras',
        institution: 'Indian Institute of Technology (IIT) Madras',
        experience: '4 years systems laboratory instruction',
        rating: 4.9,
        totalReviews: 19,
        isVerified: true,
        status: 'active',
        freeOrPaid: 'free',
        mode: 'both',
        avatar: '/assets/student -icons.png.jpeg',
        offersPublicMentorship: true,
        publicCapacity: 3,
        currentAssignedCount: 0,
        publicDays: 'Monday & Wednesday',
        publicTiming: '05:00 PM – 06:30 PM',
        offersPrivateMentorship: true,
        privateSlots: [
          { slotId: 'tut103-s1', day: 'Friday', startTime: '04:00 PM', endTime: '05:00 PM', isBooked: false },
          { slotId: 'tut103-s2', day: 'Saturday', startTime: '02:00 PM', endTime: '03:00 PM', isBooked: false },
        ],
      },
    ];

    for (const t of seedTutors) {
      await Tutor.findOneAndUpdate({ id: t.id }, { $set: t }, { upsert: true, new: true });
    }

    // 7. Offline Learning Resources (BPL Eligible)
    if ((await OfflineResource.countDocuments()) === 0) {
      await OfflineResource.insertMany([
        {
          id: 'off-dsa-pdf',
          title: 'Complete Data Structures & Algorithms Study Notes (Tamil & English)',
          subject: 'Data Structures',
          fileSize: '8.4 MB',
          resourceType: 'PDF',
          downloadUrl: '/assets/sample-notes-dsa.pdf',
          bplEligibleOnly: true,
        },
        {
          id: 'off-math-audio',
          title: 'Discrete Mathematics Chapter 1-4 Concept Audio Walkthrough',
          subject: 'Mathematics',
          fileSize: '18.2 MB',
          resourceType: 'Audiobook',
          downloadUrl: '/assets/sample-audiobook-math.mp3',
          bplEligibleOnly: true,
        },
        {
          id: 'off-db-slides',
          title: 'Database Management Systems Visual Cheat-Sheet & Slides',
          subject: 'DBMS',
          fileSize: '6.1 MB',
          resourceType: 'Slides',
          downloadUrl: '/assets/sample-db-slides.pdf',
          bplEligibleOnly: true,
        },
      ]);
    }

    // 8. Scholarships
    if ((await Scholarship.countDocuments()) === 0) {
      await Scholarship.insertMany([
        {
          id: 'sch-pragati',
          title: 'AICTE Pragati Scholarship for Girl Students',
          provider: 'All India Council for Technical Education (AICTE)',
          description: 'Merit-cum-means financial assistance to empower girls pursuing degree education in technical institutions.',
          category: 'Women in STEM',
          educationLevel: 'B.E. / B.Tech 1st Year',
          amount: '₹50,000 per annum',
          deadline: '2026-12-31',
          officialUrl: 'https://scholarships.gov.in',
          isVerified: true,
          eligibilityCriteria: ['Admitted in 1st year of technical degree', 'Family income less than 8 LPA', 'Open to female candidates'],
          requiredDocuments: ['Income Certificate', '12th Marksheet', 'College Admission Letter', 'Bank Passbook'],
        },
        {
          id: 'sch-postmatric',
          title: 'Government of Tamil Nadu Post-Matric Scholarship Scheme',
          provider: 'Adi Dravidar and Tribal Welfare Department',
          description: 'Full tuition fee waiver and maintenance allowance for higher education students belonging to eligible communities.',
          category: 'Post-Matric / Tuition Waiver',
          educationLevel: 'Undergraduate Engineering',
          amount: 'Full Tuition Fee + ₹10,000 Maintenance',
          deadline: '2027-01-15',
          officialUrl: 'https://tn.gov.in/scholarships',
          isVerified: true,
          eligibilityCriteria: ['Permanent resident of Tamil Nadu', 'Income within prescribed limits', 'Regular student in approved college'],
          requiredDocuments: ['Community Certificate', 'Income Certificate', 'Aadhaar Card', 'Ration Card copy'],
        },
      ]);
    }

    // 9. Support Programmes (Health, Food, Transport)
    if ((await SupportProgramme.countDocuments()) === 0) {
      await SupportProgramme.insertMany([
        {
          id: 'hlth-01',
          type: 'health',
          title: 'Chief Minister Comprehensive Health Insurance & Student Wellness Check',
          provider: 'Government of Tamil Nadu Health Dept.',
          serviceArea: 'Tamil Nadu (Statewide)',
          eligibility: 'Enrolled students with family annual income <= 1.20 Lakhs or BPL card.',
          assistanceType: 'Full Cashless Hospitalization & Preventive Health Checkups',
          applicationDetails: 'Submit institutional bonafide along with Ration Card to the campus welfare officer.',
          officialUrl: 'https://cmchistn.com',
          isVerified: true,
        },
        {
          id: 'food-01',
          type: 'food',
          title: 'Subsidized Campus Nutrition & Midday Meal Scheme for Rural Scholars',
          provider: 'ELARIS Community Nutrition Initiative',
          serviceArea: 'Affiliated Technical Campuses',
          eligibility: 'Rural and BPL students with verified card.',
          assistanceType: 'Daily wholesome lunch coupon & breakfast supplement',
          applicationDetails: 'One-click verification using student BPL enrollment profile.',
          officialUrl: 'https://elaris.edu/nutrition',
          isVerified: true,
        },
        {
          id: 'trsp-01',
          type: 'transport',
          title: 'State Transport Corporation Free Student Bus Concession Pass',
          provider: 'Tamil Nadu State Transport Corporation (TNSTC)',
          serviceArea: 'District & Inter-City Transit Routes',
          eligibility: 'Regular bona-fide college students traveling between residence and institution.',
          assistanceType: '100% Free Travel Pass on all ordinary town & mofussil buses',
          applicationDetails: 'Apply with college bonafide certificate and smart card proof.',
          officialUrl: 'https://tnstc.in',
          isVerified: true,
        },
      ]);
    }

    // 10. Attendance Records
    if ((await Attendance.countDocuments()) === 0) {
      await Attendance.insertMany([
        { id: 'att-101', studentId: 'usr-student-001', subject: 'Data Structures and Algorithms', classroom: 'Lecture Hall 3', date: '2026-11-20', session: '10:00 AM – 11:00 AM', status: 'PRESENT' },
        { id: 'att-102', studentId: 'usr-student-001', subject: 'Data Structures and Algorithms', classroom: 'Lecture Hall 3', date: '2026-11-21', session: '10:00 AM – 11:00 AM', status: 'PRESENT' },
        { id: 'att-103', studentId: 'usr-student-001', subject: 'Data Structures and Algorithms', classroom: 'Lecture Hall 3', date: '2026-11-22', session: '10:00 AM – 11:00 AM', status: 'PRESENT' },
        { id: 'att-104', studentId: 'usr-student-001', subject: 'Discrete Mathematics', classroom: 'Room 204', date: '2026-11-22', session: '02:00 PM – 03:30 PM', status: 'PRESENT' },
        { id: 'att-105', studentId: 'usr-student-001', subject: 'Computer Networks', classroom: 'Room 102', date: '2026-11-23', session: '11:30 AM – 01:00 PM', status: 'PRESENT' },
      ]);
    }

    // 11. Student Progress
    if (!(await StudentProgress.findOne({ studentId: 'usr-student-001' }))) {
      await StudentProgress.create({
        studentId: 'usr-student-001',
        attendancePercentage: 96,
        completedLessons: 18,
        pendingLessons: 3,
        learningStreakDays: 14,
        overallScore: 92,
        quizScores: [
          { quizTitle: 'Stacks and Queues Assessment', score: 18, maxScore: 20 },
          { quizTitle: 'Graph Theory Foundations', score: 19, maxScore: 20 },
        ],
      });
    }

    // 12. Career Pathways
    if ((await CareerPathway.countDocuments()) === 0) {
      await CareerPathway.insertMany([
        {
          id: 'car-ai',
          title: 'Full-Stack AI & Cloud Software Engineer',
          category: 'Software Engineering & AI',
          description: 'Design and build resilient, modern web platforms integrating machine learning, cloud storage, and responsive web clients.',
          requiredSkills: ['JavaScript / TypeScript', 'React', 'Node.js / Express', 'MongoDB', 'Python'],
          educationalRequirements: 'B.E. / B.Tech in CSE, IT or allied disciplines',
          recommendedCourses: ['Full-Stack Web Architect', 'Modern Cloud Native Database Systems'],
          learningRoadmap: [
            { step: 1, title: 'Master Core Programming', detail: 'Data structures, algorithms, and modular design patterns.' },
            { step: 2, title: 'Front-End UI Architecture', detail: 'React, TypeScript, accessible UI design, and REST integration.' },
            { step: 3, title: 'Back-End & Cloud Systems', detail: 'Express, MongoDB Atlas, API security, and deployment pipelines.' },
          ],
        },
        {
          id: 'car-data',
          title: 'Data Analyst & Quantitative Researcher',
          category: 'Data Science & Analytics',
          description: 'Analyze real-world social and educational datasets to drive inclusive community impact and policy insights.',
          requiredSkills: ['SQL', 'Python', 'Pandas', 'Data Visualization', 'KaTeX / Statistical Modeling'],
          educationalRequirements: 'Undergraduate degree with mathematical or computational coursework',
          recommendedCourses: ['Applied Statistics', 'Database Management Systems'],
          learningRoadmap: [
            { step: 1, title: 'Mathematics & Linear Algebra', detail: 'Core mathematical principles and matrix transformations.' },
            { step: 2, title: 'Data Cleaning & Querying', detail: 'SQL relational analysis and MongoDB Aggregations.' },
            { step: 3, title: 'Interactive Visualizations', detail: 'Building dashboard analytics and insights reports.' },
          ],
        },
      ]);
    }

    // 13. Opportunities / Internships
    if ((await Opportunity.countDocuments()) === 0) {
      await Opportunity.insertMany([
        {
          id: 'opp-intern-01',
          role: 'Junior Full-Stack Web Development Intern',
          company: 'Tamil Nadu e-Governance Agency (TNeGA)',
          location: 'Chennai / Hybrid',
          type: 'internship',
          skills: ['React', 'Node.js', 'MongoDB', 'REST APIs'],
          stipendOrSalary: '₹15,000 / month',
          deadline: '2026-12-20',
          officialUrl: 'https://tnega.tn.gov.in/internships',
          isVerified: true,
        },
        {
          id: 'opp-intern-02',
          role: 'Open-Source Accessible Education Fellow',
          company: 'ELARIS Foundation',
          location: 'Remote',
          type: 'internship',
          skills: ['TypeScript', 'Inclusive Design', 'Multilingual UI'],
          stipendOrSalary: '₹18,000 / month',
          deadline: '2026-12-31',
          officialUrl: 'https://elaris.edu/careers',
          isVerified: true,
        },
      ]);
    }

    // 14. Certificates - Initial state is clean 0 records per user requirements
    // Certificates are generated dynamically when students complete verified activities.

    // 15. Assessments
    if ((await Assessment.countDocuments()) === 0) {
      await Assessment.create({
        id: 'asmt-dsa-01',
        title: 'Mid-Term Assessment: Linear Data Structures',
        subject: 'Data Structures and Algorithms',
        durationMinutes: 20,
        totalMarks: 20,
        deadline: '2026-12-05',
        instructions: 'Choose the single best answer for each question. 4 points per correct answer.',
        questions: [
          {
            id: 'q1',
            question: 'What is the worst-case time complexity of accessing an element in an array by index?',
            options: ['O(1)', 'O(n)', 'O(log n)', 'O(n^2)'],
            correctOptionIndex: 0,
            marks: 4,
          },
          {
            id: 'q2',
            question: 'Which data structure follows the Last In, First Out (LIFO) principle?',
            options: ['Queue', 'Stack', 'Tree', 'Graph'],
            correctOptionIndex: 1,
            marks: 4,
          },
          {
            id: 'q3',
            question: 'Which of the following operations in a singly linked list takes O(1) time if the head pointer is known?',
            options: ['Insertion at head', 'Insertion at tail (without tail pointer)', 'Search by value', 'Deletion of arbitrary node'],
            correctOptionIndex: 0,
            marks: 4,
          },
          {
            id: 'q4',
            question: 'In a circular queue with size N, when is the queue considered full?',
            options: ['(rear + 1) % N == front', 'rear == front', 'front == -1', 'rear == N'],
            correctOptionIndex: 0,
            marks: 4,
          },
          {
            id: 'q5',
            question: 'What is the primary advantage of a Doubly Linked List over a Singly Linked List?',
            options: ['Less memory usage', 'Bidirectional traversal', 'Constant time search', 'Automatic garbage collection'],
            correctOptionIndex: 1,
            marks: 4,
          },
        ],
      });
    }

    // 16. Notifications
    if ((await Notification.countDocuments()) === 0) {
      await Notification.insertMany([
        {
          id: 'notif-1',
          studentId: 'usr-student-001',
          title: 'Classroom Schedule Update',
          message: 'Data Structures & Algorithms session with Ms. Anitha R starts at 10:00 AM on Monday.',
          type: 'classroom',
          read: false,
          link: '/student/public-classroom',
        },
        {
          id: 'notif-2',
          studentId: 'usr-student-001',
          title: 'Scholarship Deadline Alert',
          message: 'AICTE Pragati Scholarship applications close on Dec 31, 2026. Submit documents early.',
          type: 'scholarship',
          read: false,
          link: '/student/dashboard',
        },
        {
          id: 'notif-3',
          studentId: 'usr-student-001',
          title: 'BPL Free Access Active',
          message: 'Your BPL verification has been successfully approved! Full digital library access is active.',
          type: 'system',
          read: true,
          link: '/student/ebooks',
        },
      ]);
    }

    // 17. Assignments & Doubts
    if ((await Assignment.countDocuments()) === 0) {
      await Assignment.create({
        id: 'asg-dsa-01',
        title: 'Assignment 1: Linked List Implementation & Reversal',
        subject: 'Data Structures and Algorithms',
        dueDate: '2026-11-30',
        totalMarks: 25,
        description: 'Implement a singly linked list in C++ or Python with methods to insert, delete, and reverse the list iteratively.',
        submissions: [
          {
            studentId: 'usr-student-001',
            studentName: 'Janu Shree L.S',
            answerText: 'Implemented complete reverseList method with O(n) time and O(1) auxiliary space.',
            fileAttachment: 'LinkedList_JanuShree.pdf',
            status: 'GRADED',
            grade: 24,
            feedback: 'Excellent clean pointer manipulation and edge-case handling!',
          },
        ],
        doubts: [
          {
            id: 'dbt-1',
            studentId: 'usr-student-001',
            studentName: 'Janu Shree L.S',
            question: 'How do we handle memory deallocation for circular linked lists in C++?',
            answer: 'Break the loop first by setting the last node next pointer to nullptr before deleting.',
            status: 'RESOLVED',
          },
        ],
      });
    }

    // 18. Users (Platform Ecosystem)
    if ((await User.countDocuments()) === 0) {
      await User.insertMany([
        {
          userId: 'usr-admin-001',
          name: 'Dr. S. Sundaresan',
          email: 'admin@elaris.edu',
          phone: '+91 94440 12345',
          role: 'primary_admin',
          status: 'active',
          verificationStatus: 'verified',
          department: 'Executive Academic Council',
          institution: 'ELARIS Central Directorate',
          permissions: ['*'],
        },
        {
          userId: 'usr-admin-002',
          name: 'Meena Raman',
          email: 'meena.admin@elaris.edu',
          phone: '+91 98840 54321',
          role: 'admin',
          status: 'active',
          verificationStatus: 'verified',
          department: 'Scholarship & Welfare Oversight',
          institution: 'ELARIS Welfare Wing',
          permissions: ['users.read', 'users.update', 'classrooms.manage', 'scholarships.manage', 'bpl.verify', 'attendance.read', 'safety.review'],
        },
        {
          userId: 'usr-mod-001',
          name: 'K. Rajesh',
          email: 'rajesh.mod@elaris.edu',
          phone: '+91 97720 67890',
          role: 'moderator',
          status: 'active',
          verificationStatus: 'verified',
          department: 'Student Safety Desk',
          institution: 'ELARIS Community Center',
          permissions: ['safety.review', 'anonymous.moderate'],
        },
        {
          userId: 'usr-teacher-001',
          name: 'Ms. Anitha R',
          email: 'anitha.cse@elaris.edu',
          phone: '+91 98401 23456',
          role: 'teacher',
          status: 'active',
          verificationStatus: 'verified',
          department: 'B.E. Computer Science and Engineering',
          institution: 'Government College of Technology',
          qualifications: 'M.E. Computer Science, 8 Years Teaching',
          teachingExperience: 'Assistant Professor, Algorithms & Data Structures',
        },
        {
          userId: 'usr-tutor-001',
          name: 'Priya Sundaram',
          email: 'priya.tutor@elaris.edu',
          phone: '+91 98402 34567',
          role: 'tutor',
          status: 'active',
          verificationStatus: 'verified',
          department: 'Discrete Mathematics',
          institution: 'Anna University Alumni',
          qualifications: 'M.Tech CSE, Gold Medalist',
          teachingExperience: '5 years peer and undergraduate tutoring',
        },
        {
          userId: 'usr-mentor-001',
          name: 'Dr. A. Ramanathan',
          email: 'ramanathan.mentor@elaris.edu',
          phone: '+91 98403 45678',
          role: 'mentor',
          status: 'active',
          verificationStatus: 'verified',
          department: 'Higher Education Guidance',
          institution: 'Directorate of Technical Education',
          qualifications: 'Ph.D. Computer Systems',
          teachingExperience: '20+ years academic mentorship',
        },
        {
          userId: 'usr-student-001',
          name: 'Janu Shree L.S',
          email: 'janushree.cs@elaris.edu',
          phone: '+91 98765 43210',
          role: 'student',
          status: 'active',
          verificationStatus: 'verified',
          department: 'B.E. Computer Science and Engineering',
          institution: 'Government College of Technology',
        },
        {
          userId: 'usr-student-002',
          name: 'V. Senthilkumar',
          email: 'senthil.rural@elaris.edu',
          phone: '+91 94441 98765',
          role: 'student',
          status: 'active',
          verificationStatus: 'pending',
          department: 'B.Tech Information Technology',
          institution: 'Salem Government Engineering College',
        },
      ]);
      console.log('MongoDB Seeded: Platform users initialized with RBAC roles.');
    }

    // Ensure all existing seeded users have hashed password for password123
    const bcrypt = require('bcryptjs');
    const usersWithoutPassword = await User.find({ $or: [{ password: '' }, { password: { $exists: false } }] });
    if (usersWithoutPassword.length > 0) {
      const defaultHash = await bcrypt.hash('password123', 10);
      await User.updateMany(
        { $or: [{ password: '' }, { password: { $exists: false } }] },
        { $set: { password: defaultHash } }
      );
      console.log(`[AUTH SYNC]: Hashed default passwords for ${usersWithoutPassword.length} users.`);
    }

    // 19. Initial System Settings
    if (!(await SystemSetting.findOne({ key: 'platform_config' }))) {
      await SystemSetting.create({
        key: 'platform_config',
        platformName: 'ELARIS – Innovation Without Exclusion',
        tagline: 'Education Without Barriers. Opportunities Without Limits.',
        maintenanceMode: false,
        publicRegistrationEnabled: true,
        maxUploadSizeBytes: 10485760,
        allowedFileTypes: ['.pdf', '.jpg', '.jpeg', '.png', '.mp3', '.mp4'],
        supportedLanguages: [
          { code: 'ta', name: 'Tamil (தமிழ்)' },
          { code: 'en', name: 'English' },
          { code: 'hi', name: 'Hindi (हिन्दी)' },
          { code: 'te', name: 'Telugu (తెలుగు)' },
          { code: 'kn', name: 'Kannada (ಕನ್ನಡ)' },
          { code: 'ml', name: 'Malayalam (മലയാളം)' },
        ],
        bplMaxAnnualIncome: 120000,
        bplAutoVerificationReview: false,
        scholarshipVerificationRequired: true,
        aiLiveLingoEnabled: true,
        notificationsEnabled: true,
      });
      console.log('MongoDB Seeded: System Settings initialized.');
    }

    // 20. Initial AI Health Check Records
    if ((await AiHealthCheck.countDocuments()) === 0) {
      await AiHealthCheck.insertMany([
        {
          serviceId: 'ai-livelingo',
          serviceName: 'ELARIA LiveLingo Multi-Dialect Subtitles',
          description: 'Real-time multilingual live classroom subtitle generation across 23 Indian languages.',
          status: 'ONLINE',
          modelName: 'Gemini 1.5 Flash Audio Streaming',
          latencyMs: 128,
          requestCount: 4210,
          errorCount: 2,
        },
        {
          serviceId: 'ai-chatbot',
          serviceName: 'Ask ELARIS Academic & Welfare Assistant',
          description: 'Context-grounded assistant for BPL verification, scholarships, and academic concepts.',
          status: 'ONLINE',
          modelName: 'Gemini 1.5 Pro Contextual Engine',
          latencyMs: 165,
          requestCount: 6850,
          errorCount: 3,
        },
        {
          serviceId: 'ai-stt',
          serviceName: 'Speech-to-Text & Classroom Transcriber',
          description: 'Continuous lecture transcription for deaf and hard-of-hearing learners.',
          status: 'ONLINE',
          modelName: 'Indic-Conformer Tamil/English v2',
          latencyMs: 110,
          requestCount: 2940,
          errorCount: 1,
        },
        {
          serviceId: 'ai-isl',
          serviceName: 'Indian Sign Language (ISL) Avatar Generator',
          description: 'Converts lecture transcripts into real-time 3D ISL sign gestures.',
          status: 'ONLINE',
          modelName: 'ELARIS ISL Spatial Synthesis Engine',
          latencyMs: 195,
          requestCount: 1480,
          errorCount: 5,
        },
        {
          serviceId: 'ai-tts',
          serviceName: 'Text-to-Speech Accessible Screen Reader',
          description: 'High-fidelity natural neural voice synthesis for blind and low-vision students.',
          status: 'ONLINE',
          modelName: 'Indic-TTS Neural Tamil/English',
          latencyMs: 98,
          requestCount: 3820,
          errorCount: 0,
        },
      ]);
      console.log('MongoDB Seeded: AI Services Health Check monitors initialized.');
    }

    // 21. Initial Audit Logs
    if ((await AuditLog.countDocuments()) === 0) {
      await AuditLog.insertMany([
        {
          logId: 'audit-001',
          actorId: 'usr-admin-001',
          actorName: 'Dr. S. Sundaresan',
          actorRole: 'primary_admin',
          action: 'PLATFORM_INITIALIZATION',
          resourceType: 'SystemSetting',
          resourceId: 'platform_config',
          reason: 'Initial platform setup and security baseline deployment',
          timestamp: new Date(),
        },
        {
          logId: 'audit-002',
          actorId: 'usr-admin-002',
          actorName: 'Meena Raman',
          actorRole: 'admin',
          action: 'BPL_APPROVED',
          resourceType: 'BplRecord',
          resourceId: 'usr-student-001',
          reason: 'Valid Tamil Nadu BPL Smart Card and Income Certificate (<= ₹1.20L) verified.',
          timestamp: new Date(),
        },
      ]);
      console.log('MongoDB Seeded: Immutable Audit Logs initialized.');
    }

    // 22. Seed Real E-Library Books & PDFs
    const seedBooksAndPdfs = require('./seedBooks');
    await seedBooksAndPdfs();

    // 23. Seed Teacher Professional & Other Degree Registrations (Templates 1 & 2)
    const seedTeacherRegistrations = require('./seedTeacherRegistrations');
    await seedTeacherRegistrations();

    console.log('[SEED COMPLETE]: All initial ELARIS collections successfully verified and populated.');
  } catch (err) {
    console.error('Error during database seeding:', err.message);
  }
};

module.exports = seedDatabase;

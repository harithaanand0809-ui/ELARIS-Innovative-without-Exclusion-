const fs = require('fs');
const path = require('path');
const Book = require('../models/Book');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const ReadingProgress = require('../models/ReadingProgress');
const TeacherAssignment = require('../models/TeacherAssignment');

// Helper to generate a syntactically valid PDF with rich, distinct academic curriculum content on every page
function generateValidPdf(filePath, title, author, totalPages, chapters) {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const objects = [];

  function addObject(content) {
    const objNum = objects.length + 1;
    objects.push({ num: objNum, offset: 0, content });
    return objNum;
  }

  // Obj 1: Catalog
  addObject('<< /Type /Catalog /Pages 2 0 R >>');
  // Obj 2: Pages (placeholder)
  addObject('');
  // Obj 3: Font
  addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');

  const pageObjNums = [];

  // Academic topic templates for generating distinct engineering & school curriculum pages
  const ACADEMIC_MODULES = [
    {
      subtitle: 'Foundations, Theoretical Framework & Axioms',
      theory1: 'This section establishes the formal definitions, concepts, and analytical boundaries.',
      theory2: 'Rigorous academic formulations require balancing conceptual clarity and real-world application.',
      formula: 'Key Theorem / Axiom: Principle of conservation and boundary stability verified across standard conditions.',
      application: 'Curriculum Standard: Prescribed by national academic bodies and higher education commissions.',
      exercise: 'Review Exercise: Formulate the core derivation and solve the chapter end-of-unit problems.'
    },
    {
      subtitle: 'Mathematical Formulations & Analytical Models',
      theory1: 'System state transitions and phenomena are governed by mathematical relationships and physical laws.',
      theory2: 'Derivations demonstrate how fundamental postulates extend to complex multidimensional systems.',
      formula: 'Governing Formula: Output response Y(t) = Integral[ H(t - tau) * X(tau) d tau ] over continuous domain.',
      application: 'Laboratory Benchmark: Validated across empirical observations and standardized assessment benchmarks.',
      exercise: 'Self-Study Problem: Calculate the first-order response and verify convergence conditions.'
    },
    {
      subtitle: 'Conceptual Architecture, Principles & Case Studies',
      theory1: 'Systematic taxonomy classifies core functional modules, operational domains, and environmental interactions.',
      theory2: 'Standardized workflows ensure reproducibility, safety, and alignment with modern professional standards.',
      formula: 'Efficiency Metric: System performance eta = Effective Output / Total Energy Input >= 0.88.',
      application: 'Industrial Case Study: Implementation in modern automated manufacturing and smart grid infrastructure.',
      exercise: 'Analytical Exercise: Compare and contrast top-down hierarchical design with modular decentralized design.'
    },
    {
      subtitle: 'Critical Analysis, Practical Demonstrations & Review',
      theory1: 'Hands-on experimentation validates theoretical hypotheses and reveals edge-case dynamics.',
      theory2: 'Comprehensive evaluation covers conceptual understanding, numerical synthesis, and critical thinking.',
      formula: 'Evaluation Criteria: Total Score = 0.4 * Conceptual Review + 0.3 * Practical Lab + 0.3 * Viva Voce.',
      application: 'Standard Assessment: Prepared for competitive examinations and professional accreditation.',
      exercise: 'Viva Practice: Explain three primary advantages and limitations of the discussed framework.'
    }
  ];

  for (let p = 1; p <= totalPages; p++) {
    const curChapter = (chapters && chapters.length > 0)
      ? (chapters.find((ch) => p >= ch.startPage && p <= ch.endPage) || chapters[0])
      : { title: 'General Curriculum Studies', startPage: 1, endPage: totalPages };

    const cleanTitle = (title || 'Academic E-Book').replace(/[()\\\\]/g, '');
    const cleanAuthor = (author || 'Academic Faculty').replace(/[()\\\\]/g, '');
    const cleanChapter = (curChapter.title || 'Curriculum Module').replace(/[()\\\\]/g, '');

    const chapterStart = curChapter.startPage || 1;
    const pageInChapter = p - chapterStart + 1;
    const modIdx = (pageInChapter - 1) % ACADEMIC_MODULES.length;
    const mod = ACADEMIC_MODULES[modIdx];
    const sectionNum = `Section ${Math.floor((pageInChapter - 1) / 4) + 1}.${modIdx + 1}`;

    const textLines = [
      'BT',
      '/F1 15 Tf',
      '45 745 Td',
      `(${cleanTitle}) Tj`,
      '/F1 9 Tf',
      '0 -18 Td',
      `(${cleanAuthor} | ELARIS Inclusive E-Library) Tj`,
      '/F1 12 Tf',
      '0 -32 Td',
      `(${cleanChapter}) Tj`,
      '/F1 10 Tf',
      '0 -22 Td',
      `(${sectionNum}: ${mod.subtitle}) Tj`,
      '/F1 9 Tf',
      '0 -24 Td',
      `(${mod.theory1}) Tj`,
      '0 -16 Td',
      `(${mod.theory2}) Tj`,
      '/F1 9 Tf',
      '0 -24 Td',
      `(${mod.formula}) Tj`,
      '/F1 9 Tf',
      '0 -22 Td',
      `(${mod.application}) Tj`,
      '0 -20 Td',
      `(${mod.exercise}) Tj`,
      '/F1 8 Tf',
      '0 -40 Td',
      `([Page ${p} of ${totalPages}]  -  ELARIS Digital Curriculum Archive) Tj`,
      'ET',
    ];

    const streamText = textLines.join('\n');
    const streamLen = Buffer.byteLength(streamText, 'utf8');
    const contentObjNum = addObject(`<< /Length ${streamLen} >>\nstream\n${streamText}\nendstream`);
    const pageObjNum = addObject(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${contentObjNum} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`
    );
    pageObjNums.push(`${pageObjNum} 0 R`);
  }

  // Set Pages object
  objects[1].content = `<< /Type /Pages /Kids [${pageObjNums.join(' ')}] /Count ${totalPages} >>`;

  let pdfOutput = '%PDF-1.4\n';
  for (const obj of objects) {
    obj.offset = Buffer.byteLength(pdfOutput, 'utf8');
    pdfOutput += `${obj.num} 0 obj\n${obj.content}\nendobj\n`;
  }

  const startXref = Buffer.byteLength(pdfOutput, 'utf8');
  pdfOutput += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const obj of objects) {
    pdfOutput += `${String(obj.offset).padStart(10, '0')} 00000 n \n`;
  }
  pdfOutput += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF\n`;

  fs.writeFileSync(filePath, pdfOutput, 'utf8');
}

// ─────────────────────────────────────────────────────────────
// COMPREHENSIVE CURRICULUM SEED DATA ACROSS ALL CATEGORIES
// ─────────────────────────────────────────────────────────────
const SEED_BOOKS = [
  // ==========================================================
  // SECTION 1: SCHOOL TEXTBOOKS (Class 1 to 12)
  // ==========================================================
  {
    bookId: 'book-school-cbse-10-sci',
    title: 'NCERT Science – Class X',
    author: 'National Council of Educational Research and Training (NCERT)',
    description: 'Official Class 10 Science textbook covering Chemical Reactions, Acids & Bases, Life Processes, Control and Coordination, Electricity, Magnetic Effects, and Our Environment.',
    isbn: '978-81-7450-492-0',
    educationLevel: 'school',
    board: 'CBSE',
    schoolClass: 'Class 10',
    medium: 'English',
    language: 'English',
    publisher: 'NCERT Publication Division',
    publicationYear: 2026,
    edition: 'National Curriculum Framework 2026',
    departments: ['School Education', 'Science'],
    academicYears: ['Class 10'],
    semesters: [1, 2],
    subjects: ['Science', 'Physics', 'Chemistry', 'Biology'],
    category: 'School Education',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'NCERT Official / ePathshala',
    sourceUrl: 'https://ncert.nic.in/textbook.php?jesc1=0-16',
    isExternalResource: false,
    licenseInfo: 'Educational Public Domain / Government of India OER',
    coverImage: '/assets/book-cover-dsa-large.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/ncert-science-class-10.pdf',
    totalPages: 260,
    isRecommended: true,
    downloadsCount: 1420,
    viewsCount: 3890,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Chemical Reactions and Equations', startPage: 1, endPage: 38, summary: 'Types of reactions, oxidation, reduction, balancing equations.' },
      { id: 'ch2', title: 'Chapter 2: Acids, Bases and Salts', startPage: 39, endPage: 82, summary: 'pH scale, indicators, preparation and properties of common salts.' },
      { id: 'ch3', title: 'Chapter 3: Life Processes & Cellular Respiration', startPage: 83, endPage: 140, summary: 'Nutrition in plants and humans, circulatory system, excretion.' },
      { id: 'ch4', title: 'Chapter 4: Electricity and Electric Circuits', startPage: 141, endPage: 198, summary: 'Ohm’s law, resistance, series and parallel circuits, electric power.' },
      { id: 'ch5', title: 'Chapter 5: Magnetic Effects of Electric Current', startPage: 199, endPage: 260, summary: 'Magnetic fields, Fleming’s left-hand rule, electromagnetic induction.' },
    ],
  },
  {
    bookId: 'book-school-cbse-10-math',
    title: 'NCERT Mathematics – Class X',
    author: 'NCERT Mathematics Textbook Development Committee',
    description: 'Comprehensive Class 10 Mathematics covering Real Numbers, Polynomials, Linear Equations, Quadratic Equations, Arithmetic Progressions, Triangles, Coordinate Geometry, and Trigonometry.',
    isbn: '978-81-7450-634-4',
    educationLevel: 'school',
    board: 'CBSE',
    schoolClass: 'Class 10',
    medium: 'English',
    language: 'English',
    publisher: 'NCERT Publication Division',
    publicationYear: 2026,
    departments: ['School Education', 'Mathematics'],
    academicYears: ['Class 10'],
    semesters: [1, 2],
    subjects: ['Mathematics', 'Trigonometry', 'Algebra', 'Geometry'],
    category: 'School Education',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'NCERT ePathshala',
    sourceUrl: 'https://epathshala.nic.in/process.php?id=students&type=e-Textbooks',
    isExternalResource: false,
    licenseInfo: 'Government of India Open Textbook Repository',
    coverImage: '/assets/book-cover-math.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/ncert-mathematics-class-10.pdf',
    totalPages: 310,
    isRecommended: true,
    downloadsCount: 1840,
    viewsCount: 4620,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Real Numbers & Fundamental Theorem of Arithmetic', startPage: 1, endPage: 45, summary: 'Euclid’s division lemma, irrational numbers proof.' },
      { id: 'ch2', title: 'Chapter 2: Polynomials & Quadratic Equations', startPage: 46, endPage: 110, summary: 'Zeroes of polynomials, quadratic formula, discriminant.' },
      { id: 'ch3', title: 'Chapter 3: Introduction to Trigonometry & Applications', startPage: 111, endPage: 180, summary: 'Trigonometric ratios, identities, heights and distances.' },
      { id: 'ch4', title: 'Chapter 4: Coordinate Geometry & Surface Areas', startPage: 181, endPage: 250, summary: 'Distance formula, section formula, volume of combination of solids.' },
      { id: 'ch5', title: 'Chapter 5: Statistics and Probability', startPage: 251, endPage: 310, summary: 'Mean, median, mode of grouped data, probability axioms.' },
    ],
  },
  {
    bookId: 'book-school-cbse-12-phy',
    title: 'NCERT Physics Part I & II – Class XII',
    author: 'NCERT Physics Department',
    description: 'Higher Secondary Class 12 Physics: Electrostatics, Current Electricity, Magnetism, Optics, Dual Nature of Radiation, Atoms, Nuclei, and Semiconductor Electronics.',
    isbn: '978-81-7450-508-8',
    educationLevel: 'school',
    board: 'CBSE',
    schoolClass: 'Class 12',
    medium: 'English',
    language: 'English',
    publisher: 'NCERT Publication Division',
    publicationYear: 2026,
    departments: ['School Education', 'Science'],
    academicYears: ['Class 12'],
    semesters: [1, 2],
    subjects: ['Physics', 'Electromagnetism', 'Optics', 'Semiconductors'],
    category: 'School Education',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'NCERT Official Portal',
    sourceUrl: 'https://ncert.nic.in/textbook.php',
    isExternalResource: false,
    licenseInfo: 'NCERT National Open Repository',
    coverImage: '/assets/book-cover-networks.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/ncert-physics-class-12.pdf',
    totalPages: 380,
    isRecommended: true,
    downloadsCount: 1620,
    viewsCount: 3950,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Electric Charges and Fields', startPage: 1, endPage: 65, summary: 'Coulomb’s law, electric field lines, Gauss’s theorem.' },
      { id: 'ch2', title: 'Chapter 2: Electrostatic Potential and Capacitance', startPage: 66, endPage: 130, summary: 'Potential due to dipole, capacitors in series and parallel, energy density.' },
      { id: 'ch3', title: 'Chapter 3: Electromagnetic Induction & Alternating Currents', startPage: 131, endPage: 210, summary: 'Faraday’s law, Lenz’s law, LC oscillations, transformers.' },
      { id: 'ch4', title: 'Chapter 4: Ray Optics and Optical Instruments', startPage: 211, endPage: 295, summary: 'Refraction, total internal reflection, lens maker’s formula, microscopes.' },
      { id: 'ch5', title: 'Chapter 5: Semiconductor Electronics: Materials and Devices', startPage: 296, endPage: 380, summary: 'p-n junction diodes, rectification, Zener diodes, logic gates.' },
    ],
  },
  {
    bookId: 'book-school-tn-10-tamil',
    title: 'Tamil Nadu State Board – 10th Standard Tamil (தமிழ்)',
    author: 'State Council of Educational Research and Training (SCERT Tamil Nadu)',
    description: 'அரசுப் பாடநூல் கழகம் – பத்தாம் வகுப்பு தமிழ் பாடநூல் (இயல் 1 முதல் 9 வரை): அன்னை மொழியே, காற்று, இசை, கல்வி, மொழிபெயர்ப்பு, இலக்கணம் மற்றும் மரபுக்கவிதைகள்.',
    isbn: '978-93-875-1234-5',
    educationLevel: 'school',
    board: 'Tamil Nadu State Board',
    schoolClass: 'Class 10',
    medium: 'Tamil',
    language: 'Tamil',
    publisher: 'Tamil Nadu Textbook and Educational Services Corporation',
    publicationYear: 2026,
    departments: ['School Education', 'Languages', 'Tamil'],
    academicYears: ['Class 10'],
    semesters: [1, 2],
    subjects: ['Tamil', 'Literature', 'Grammar'],
    category: 'School Education',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'Tamil Nadu Textbook Corporation',
    sourceUrl: 'https://textbookcorp.in/',
    isExternalResource: false,
    licenseInfo: 'Government of Tamil Nadu Open Educational Repository',
    coverImage: '/assets/book-cover-dsa-small.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/tn-state-board-class-10-tamil.pdf',
    totalPages: 240,
    isRecommended: true,
    downloadsCount: 1150,
    viewsCount: 2900,
    chapters: [
      { id: 'ch1', title: 'இயல் 1: அன்னை மொழியே & இரட்டுற மொழிதல்', startPage: 1, endPage: 45, summary: 'தமிழ் மொழியின் தனிச்சிறப்பு, கவிதை நயம், உரைநடை உலகம்.' },
      { id: 'ch2', title: 'இயல் 2: காற்றே வா & முல்லைப்பாட்டு', startPage: 46, endPage: 95, summary: 'இயற்கை பாதுகாப்பு, சங்க இலக்கிய நயம், சொல்லிலக்கணம்.' },
      { id: 'ch3', title: 'இயல் 3: கூட்டாஞ்சோறு & திருக்குறள் நீதிநெறிகள்', startPage: 96, endPage: 155, summary: 'விருந்தோம்பல் பண்பு, வாழ்வியல் அறநெறிகள், அணி இலக்கணம்.' },
      { id: 'ch4', title: 'இயல் 4: விண்ணைத் தாண்டிய தன்னம்பிக்கை & செயற்கை நுண்ணறிவு', startPage: 156, endPage: 240, summary: 'அறிவியல் சிந்தனைகள், மொழிபெயர்ப்புக் கலை, யாப்பிலக்கணம்.' },
    ],
  },
  {
    bookId: 'book-school-tn-12-cs',
    title: 'Tamil Nadu State Board – Class 12 Computer Science',
    author: 'Tamil Nadu SCERT Computer Science Curriculum Cell',
    description: 'Higher Secondary 2nd Year Computer Science: Problem Solving Techniques, Python Programming, Object-Oriented Concepts, SQL Database Management, and Data Visualization.',
    isbn: '978-93-875-9988-1',
    educationLevel: 'school',
    board: 'Tamil Nadu State Board',
    schoolClass: 'Class 12',
    medium: 'English',
    language: 'English',
    publisher: 'Tamil Nadu Textbook and Educational Services Corporation',
    publicationYear: 2026,
    departments: ['School Education', 'Computer Science'],
    academicYears: ['Class 12'],
    semesters: [1, 2],
    subjects: ['Computer Science', 'Python Programming', 'Database Systems'],
    category: 'School Education',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'Tamil Nadu Textbook Corporation / DIKSHA',
    sourceUrl: 'https://diksha.gov.in/tn',
    isExternalResource: false,
    licenseInfo: 'Government of Tamil Nadu Educational Materials',
    coverImage: '/assets/book-cover-dsa-large.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/tn-state-board-class-12-cs.pdf',
    totalPages: 280,
    isRecommended: true,
    downloadsCount: 1380,
    viewsCount: 3120,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Function Parameters and Data Abstraction', startPage: 1, endPage: 55, summary: 'Pure functions, impure functions, constructors and selectors.' },
      { id: 'ch2', title: 'Chapter 2: Scoping Rules & Dynamic Programming Algorithms', startPage: 56, endPage: 110, summary: 'LEGB rule, search algorithms, Fibonacci dynamic memoization.' },
      { id: 'ch3', title: 'Chapter 3: Python Object-Oriented Programming (OOP)', startPage: 111, endPage: 175, summary: 'Classes, constructors (__init__), private attributes, methods.' },
      { id: 'ch4', title: 'Chapter 4: Structured Query Language (SQL) and SQLite', startPage: 176, endPage: 235, summary: 'DDL, DML, DQL commands, joins, Python SQLite3 integration.' },
      { id: 'ch5', title: 'Chapter 5: Data Visualization using Matplotlib & Pyplot', startPage: 236, endPage: 280, summary: 'Bar charts, scatter plots, line graphs, statistical reporting.' },
    ],
  },
  {
    bookId: 'book-school-cbse-5-evs',
    title: 'NCERT Looking Around – Environmental Studies Class V',
    author: 'NCERT Primary Education Curriculum Group',
    description: 'Primary School Class 5 Environmental Studies: Super Senses, Snake Charmer’s Story, From Tasting to Digesting, Mangoes Round the Year, Seeds and Seeds, and Every Drop Counts.',
    isbn: '978-81-7450-812-6',
    educationLevel: 'school',
    board: 'CBSE',
    schoolClass: 'Class 5',
    medium: 'English',
    language: 'English',
    publisher: 'NCERT Publication Division',
    publicationYear: 2026,
    departments: ['School Education', 'Primary Studies'],
    academicYears: ['Class 5'],
    semesters: [1],
    subjects: ['Environmental Studies', 'Science', 'Social Studies'],
    category: 'School Education',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'NCERT ePathshala',
    sourceUrl: 'https://epathshala.nic.in/',
    isExternalResource: false,
    licenseInfo: 'NCERT Open Educational Resource',
    coverImage: '/assets/book-cover-math.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/ncert-evs-class-5.pdf',
    totalPages: 160,
    isRecommended: false,
    downloadsCount: 890,
    viewsCount: 2150,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Super Senses of Animals and Birds', startPage: 1, endPage: 40, summary: 'Sight, sound, smell senses in fauna and conservation reserves.' },
      { id: 'ch2', title: 'Chapter 2: Water Resources: Every Drop Counts', startPage: 41, endPage: 80, summary: 'Ghadsisar lake, rainwater harvesting, traditional water wisdom.' },
      { id: 'ch3', title: 'Chapter 3: Seeds and Seeds: Plant Propagation', startPage: 81, endPage: 120, summary: 'Germination conditions, seed dispersal vectors, pitcher plants.' },
      { id: 'ch4', title: 'Chapter 4: Up You Go! Mountain Climbing Expedition', startPage: 121, endPage: 160, summary: 'Mountaineering tools, leadership responsibilities, team dynamics.' },
    ],
  },

  // ==========================================================
  // SECTION 2: UNDERGRADUATE PROGRAMMES (UG)
  // ==========================================================
  {
    bookId: 'book-dsa-101',
    title: 'Data Structures and Algorithms',
    author: 'Ms. Anitha R (Department of Computer Science)',
    description: 'Foundational guide to algorithm analysis, linear structures, trees, and graph algorithms for undergraduate engineers.',
    isbn: '978-81-203-5120-1',
    educationLevel: 'undergraduate',
    degree: 'B.E. Computer Science and Engineering',
    university: 'Anna University',
    departments: ['Computer Science', 'Information Technology', 'B.E. Computer Science and Engineering'],
    academicYears: ['1st Year', 'Year 1'],
    semesters: [1],
    subjects: ['Data Structures and Algorithms', 'Programming Foundations'],
    category: 'Core Engineering',
    accessType: 'department_restricted',
    distributionType: 'SELECTED_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Department Library',
    coverImage: '/assets/book-cover-dsa-large.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/data-structures-and-algorithms.pdf',
    totalPages: 320,
    isRecommended: true,
    downloadsCount: 2450,
    viewsCount: 5800,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Algorithm Complexity & Big-O Notation', startPage: 1, endPage: 45, summary: 'Asymptotic notation, best/worst/average case analysis.' },
      { id: 'ch2', title: 'Chapter 2: Arrays, Dynamic Vectors, and Memory', startPage: 46, endPage: 92, summary: 'Linear arrays, pointer arithmetic, row/column major ordering.' },
      { id: 'ch3', title: 'Chapter 3: Singly, Doubly, and Circular Linked Lists', startPage: 93, endPage: 145, summary: 'Dynamic node allocation, pointer manipulation, circular list invariants.' },
      { id: 'ch4', title: 'Chapter 4: Stacks, Queues, and Circular Buffers', startPage: 146, endPage: 198, summary: 'LIFO & FIFO models, expression parsing, recursion call stacks.' },
      { id: 'ch5', title: 'Chapter 5: Binary Trees, BST, and Self-Balancing AVL Trees', startPage: 199, endPage: 260, summary: 'Tree traversals (inorder, preorder, postorder), height balancing.' },
      { id: 'ch6', title: 'Chapter 6: Graph Traversals: BFS, DFS, and Shortest Paths', startPage: 261, endPage: 320, summary: 'Adjacency matrices, Dijkstra algorithm, minimum spanning trees.' },
    ],
  },
  {
    bookId: 'book-math-102',
    title: 'Discrete Mathematics and Graph Theory',
    author: 'Prof. K. Swaminathan',
    description: 'Comprehensive discrete structures including propositional logic, set theory, combinatorics, and graph algorithms.',
    isbn: '978-81-203-4981-9',
    educationLevel: 'undergraduate',
    degree: 'B.E. Computer Science and Engineering',
    university: 'Anna University',
    departments: ['Computer Science', 'Information Technology', 'B.E. Computer Science and Engineering'],
    academicYears: ['1st Year', 'Year 1'],
    semesters: [1, 2],
    subjects: ['Discrete Mathematics', 'Graph Theory'],
    category: 'Textbook',
    accessType: 'department_restricted',
    distributionType: 'SELECTED_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Department Library',
    coverImage: '/assets/book-cover-math.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/discrete-mathematics.pdf',
    totalPages: 240,
    isRecommended: true,
    downloadsCount: 1620,
    viewsCount: 3900,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Propositional Logic and Predicates', startPage: 1, endPage: 48, summary: 'Truth tables, logical equivalences, quantifiers.' },
      { id: 'ch2', title: 'Chapter 2: Sets, Relations, and Functions', startPage: 49, endPage: 98, summary: 'Equivalence relations, partial orderings, surjective/injective mappings.' },
      { id: 'ch3', title: 'Chapter 3: Graph Theory Basics, Euler & Hamiltonian Circuits', startPage: 99, endPage: 160, summary: 'Isomorphism, planar graphs, Eulerian paths.' },
      { id: 'ch4', title: 'Chapter 4: Spanning Trees and Recurrence Relations', startPage: 161, endPage: 240, summary: 'Kruskal, Prim algorithms, generating functions.' },
    ],
  },
  {
    bookId: 'book-networks-103',
    title: 'Computer Networks and Distributed Systems',
    author: 'Dr. A. Ramanathan',
    description: 'Protocol architectures from physical bit transmissions to modern application layer HTTP/3, TCP flow control, and routing algorithms.',
    isbn: '978-81-203-4412-8',
    educationLevel: 'undergraduate',
    degree: 'B.E. Computer Science and Engineering',
    university: 'Anna University',
    departments: ['Computer Science', 'Information Technology', 'B.E. Computer Science and Engineering'],
    academicYears: ['1st Year', '2nd Year'],
    semesters: [2, 3],
    subjects: ['Computer Networks', 'Distributed Systems'],
    category: 'Core Engineering',
    accessType: 'department_restricted',
    distributionType: 'SELECTED_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Department Library',
    coverImage: '/assets/book-cover-networks.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/computer-networks.pdf',
    totalPages: 310,
    isRecommended: false,
    downloadsCount: 1410,
    viewsCount: 3300,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: OSI 7-Layer and TCP/IP Architectures', startPage: 1, endPage: 52, summary: 'Layer encapsulation, switching, network topologies.' },
      { id: 'ch2', title: 'Chapter 2: Data Link Layer & Framing Protocols', startPage: 53, endPage: 110, summary: 'Error detection (CRC), parity, sliding window protocols.' },
      { id: 'ch3', title: 'Chapter 3: IPv4/IPv6 Addressing and Router Forwarding', startPage: 111, endPage: 190, summary: 'CIDR, subnetting, OSPF, BGP protocols.' },
      { id: 'ch4', title: 'Chapter 4: Transport Layer: TCP Reliability and Flow Control', startPage: 191, endPage: 255, summary: '3-way handshake, congestion avoidance, UDP semantics.' },
      { id: 'ch5', title: 'Chapter 5: Application Protocols: HTTP/3, DNS, and TLS', startPage: 256, endPage: 310, summary: 'Secure sockets, QUIC transport, domain resolution.' },
    ],
  },
  {
    bookId: 'book-robotics-301',
    title: 'Robotics and Industrial Automation',
    author: 'Dr. M. Sivaraman (Dept of Mechatronics)',
    description: 'Forward and inverse kinematics, robot dynamics, actuator drives, machine vision integration, and PLC-based industrial workcells.',
    isbn: '978-93-898-1120-4',
    educationLevel: 'undergraduate',
    degree: 'B.E. Mechatronics Engineering',
    university: 'Anna University',
    departments: ['Mechatronics', 'Mechatronics Engineering', 'B.E. Mechatronics Engineering', 'Mechanical'],
    academicYears: ['3rd Year', 'Year 3'],
    semesters: [5, 6],
    subjects: ['Robotics', 'Industrial Automation', 'Kinematics'],
    category: 'Core Engineering',
    accessType: 'department_restricted',
    distributionType: 'SELECTED_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Department Library',
    coverImage: '/assets/book-cover-networks.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/robotics-and-industrial-automation.pdf',
    totalPages: 280,
    isRecommended: true,
    downloadsCount: 970,
    viewsCount: 2240,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Robotic Manipulator Kinematics (DH Parameters)', startPage: 1, endPage: 60, summary: 'Homogeneous transformation matrices, degree-of-freedom calculation.' },
      { id: 'ch2', title: 'Chapter 2: Actuators, Servomotors, and Pneumatic Drives', startPage: 61, endPage: 125, summary: 'Brushless DC motors, stepper torque curves, hydraulic proportional valves.' },
      { id: 'ch3', title: 'Chapter 3: Sensor Fusion & Computer Vision in Robotics', startPage: 126, endPage: 200, summary: 'LiDAR, ultrasonic sensors, OpenCV edge detection in assembly lines.' },
      { id: 'ch4', title: 'Chapter 4: PLC Automation, Ladder Logic, and SCADA', startPage: 201, endPage: 280, summary: 'IEC 61131-3 standards, timer circuits, HMI interfaces.' },
    ],
  },
  {
    bookId: 'book-ug-bsc-java',
    title: 'Object-Oriented Programming with Java',
    author: 'Prof. N. Meenakshi & Dr. S. Balaji',
    description: 'Standard textbook for B.Sc. Computer Science & BCA: Java Virtual Machine architecture, OOP principles, collections framework, exception handling, multithreading, and GUI design with JavaFX.',
    isbn: '978-93-898-4451-2',
    educationLevel: 'undergraduate',
    degree: 'B.Sc. Computer Science',
    university: 'Madras University',
    departments: ['Computer Science', 'B.Sc. Computer Science', 'BCA'],
    academicYears: ['2nd Year'],
    semesters: [3],
    subjects: ['Java Programming', 'Object Oriented Programming', 'Software Engineering'],
    category: 'Textbook',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Academic Press',
    coverImage: '/assets/book-cover-dsa-large.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/java-programming-bsc.pdf',
    totalPages: 310,
    isRecommended: true,
    downloadsCount: 1780,
    viewsCount: 4210,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Java Virtual Machine & Fundamental Syntax', startPage: 1, endPage: 55, summary: 'Bytecode execution, memory areas, primitive data types.' },
      { id: 'ch2', title: 'Chapter 2: Classes, Inheritance, and Polymorphism', startPage: 56, endPage: 120, summary: 'Encapsulation, abstract classes, interface contracts, dynamic binding.' },
      { id: 'ch3', title: 'Chapter 3: Exception Handling and File I/O Streams', startPage: 121, endPage: 185, summary: 'Try-catch-finally, custom exceptions, byte and character streams.' },
      { id: 'ch4', title: 'Chapter 4: Java Collections Framework & Generics', startPage: 186, endPage: 250, summary: 'List, Set, Map hierarchies, iterators, type safety.' },
      { id: 'ch5', title: 'Chapter 5: Multithreading and Concurrency Utilities', startPage: 251, endPage: 310, summary: 'Thread lifecycle, synchronization monitors, executor services.' },
    ],
  },
  {
    bookId: 'book-ug-bcom-corp-acc',
    title: 'Corporate Accounting & Financial Reporting',
    author: 'Dr. V. Rajendran (ICWAI Fellow)',
    description: 'Undergraduate B.Com. curriculum textbook: Issue of shares and debentures, final accounts of joint stock companies, valuation of goodwill and shares, amalgamation, and cash flow statements.',
    isbn: '978-81-269-8821-4',
    educationLevel: 'undergraduate',
    degree: 'B.Com.',
    university: 'Madras University',
    departments: ['Commerce', 'B.Com.', 'BBA'],
    academicYears: ['2nd Year'],
    semesters: [3, 4],
    subjects: ['Corporate Accounting', 'Financial Reporting', 'Auditing'],
    category: 'Textbook',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Academic Press',
    coverImage: '/assets/book-cover-math.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/corporate-accounting-bcom.pdf',
    totalPages: 340,
    isRecommended: true,
    downloadsCount: 1540,
    viewsCount: 3670,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Issue, Forfeiture & Reissue of Shares', startPage: 1, endPage: 68, summary: 'Equity shares, preference shares, call in arrears, forfeiture accounting.' },
      { id: 'ch2', title: 'Chapter 2: Redemption of Preference Shares & Debentures', startPage: 69, endPage: 135, summary: 'Capital redemption reserve, sinking fund investments, buyback of shares.' },
      { id: 'ch3', title: 'Chapter 3: Company Final Accounts (Schedule III)', startPage: 136, endPage: 210, summary: 'Statement of profit and loss, balance sheet presentation, corporate governance.' },
      { id: 'ch4', title: 'Chapter 4: Valuation of Goodwill and Equity Shares', startPage: 211, endPage: 275, summary: 'Super profit method, capitalization method, net asset valuation.' },
      { id: 'ch5', title: 'Chapter 5: Amalgamation, Absorption & Reconstruction', startPage: 276, endPage: 340, summary: 'AS-14 accounting for amalgamations, purchase consideration methods.' },
    ],
  },

  // ==========================================================
  // SECTION 3: POSTGRADUATE PROGRAMMES (PG)
  // ==========================================================
  {
    bookId: 'book-pg-me-dist-sys',
    title: 'Advanced Distributed Systems & Cloud Architecture',
    author: 'Dr. S. Sundaresan (ELARIS Academic Directorate)',
    description: 'Postgraduate textbook for M.E. / M.Tech Computer Science: Vector clocks, consensus algorithms (Paxos, Raft), distributed transactions (2PC, Saga), serverless computing, and fault tolerance.',
    isbn: '978-93-800-7711-9',
    educationLevel: 'postgraduate',
    degree: 'M.E. Computer Science and Engineering',
    university: 'Anna University',
    departments: ['Computer Science', 'M.E. Computer Science', 'M.Tech'],
    academicYears: ['1st Year (PG)'],
    semesters: [1, 2],
    subjects: ['Distributed Systems', 'Cloud Architecture', 'Consensus Algorithms'],
    category: 'Textbook',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Academic Press',
    coverImage: '/assets/book-cover-networks.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/advanced-distributed-systems.pdf',
    totalPages: 360,
    isRecommended: true,
    downloadsCount: 920,
    viewsCount: 2180,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Logical Time, Vector Clocks, and Snapshot Algorithms', startPage: 1, endPage: 70, summary: 'Lamport timestamps, causality tracking, Chandy-Lamport global snapshots.' },
      { id: 'ch2', title: 'Chapter 2: Distributed Consensus: Paxos, Raft, and Byzantine Faults', startPage: 71, endPage: 145, summary: 'Leader election, log replication, PBFT consensus protocols.' },
      { id: 'ch3', title: 'Chapter 3: Distributed Transactions: Two-Phase Commit and Saga Pattern', startPage: 146, endPage: 220, summary: 'ACID guarantees across shards, compensating transactions.' },
      { id: 'ch4', title: 'Chapter 4: Cloud-Native Microservices & Serverless Orchestration', startPage: 221, endPage: 290, summary: 'Kubernetes scheduling, service meshes (Istio), cold start optimizations.' },
      { id: 'ch5', title: 'Chapter 5: Eventual Consistency and Conflict-Free Replicated Data Types (CRDTs)', startPage: 291, endPage: 360, summary: 'State-based and operation-based CRDTs, Dynamo-style peer architectures.' },
    ],
  },
  {
    bookId: 'book-pg-msc-ds',
    title: 'Data Science & Machine Learning Foundations',
    author: 'Prof. K. Arulmozhi & Dr. P. Venkatesh',
    description: 'Postgraduate textbook for M.Sc. Data Science & MCA: Statistical estimation, linear classifiers, deep neural networks, transformer architectures, unsupervised clustering, and ML model evaluation.',
    isbn: '978-93-800-9922-3',
    educationLevel: 'postgraduate',
    degree: 'M.Sc. Data Science',
    university: 'Anna University',
    departments: ['Data Science', 'Computer Science', 'M.Sc. Data Science', 'MCA'],
    academicYears: ['1st Year (PG)', '2nd Year (PG)'],
    semesters: [1, 2],
    subjects: ['Data Science', 'Machine Learning', 'Deep Learning'],
    category: 'Textbook',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Academic Press',
    coverImage: '/assets/book-cover-dsa-large.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/data-science-machine-learning.pdf',
    totalPages: 380,
    isRecommended: true,
    downloadsCount: 1120,
    viewsCount: 2650,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Mathematical Foundations: Linear Algebra & Matrix Decompositions', startPage: 1, endPage: 75, summary: 'SVD, PCA dimensionality reduction, convex optimization.' },
      { id: 'ch2', title: 'Chapter 2: Supervised Learning: Regression, SVMs, and Ensemble Trees', startPage: 76, endPage: 155, summary: 'Ridge and Lasso regularization, gradient boosting, XGBoost algorithms.' },
      { id: 'ch3', title: 'Chapter 3: Deep Neural Networks and Backpropagation Calculus', startPage: 156, endPage: 230, summary: 'Activation dynamics, computational graphs, Adam optimizer convergence.' },
      { id: 'ch4', title: 'Chapter 4: Attention Mechanisms and Transformer Architectures', startPage: 231, endPage: 310, summary: 'Multi-head self-attention, positional encoding, encoder-decoder models.' },
      { id: 'ch5', title: 'Chapter 5: Model Fairness, Explainability (SHAP/LIME), and MLOps', startPage: 311, endPage: 380, summary: 'Feature attribution, model drift detection, automated deployment pipelines.' },
    ],
  },
  {
    bookId: 'book-pg-mba-strat',
    title: 'Strategic Management & Corporate Leadership',
    author: 'Prof. R. Christopher (ELARIS School of Management)',
    description: 'Postgraduate MBA core textbook: Industry environment analysis (Porter’s Five Forces), resource-based view (VRIO), blue ocean strategy, corporate diversification, mergers & acquisitions, and ethics.',
    isbn: '978-81-317-5544-0',
    educationLevel: 'postgraduate',
    degree: 'MBA',
    university: 'Anna University',
    departments: ['Management Studies', 'MBA', 'Business Administration'],
    academicYears: ['2nd Year (PG)'],
    semesters: [3],
    subjects: ['Strategic Management', 'Corporate Strategy', 'Business Leadership'],
    category: 'Textbook',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Academic Press',
    coverImage: '/assets/book-cover-dsa-small.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/strategic-management-mba.pdf',
    totalPages: 290,
    isRecommended: true,
    downloadsCount: 840,
    viewsCount: 1980,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: The Strategic Leadership Process and Stakeholder Value', startPage: 1, endPage: 55, summary: 'Vision, mission, triple bottom line, stakeholder analysis.' },
      { id: 'ch2', title: 'Chapter 2: External Environmental Scanning & Competitive Dynamics', startPage: 56, endPage: 115, summary: 'PESTEL analysis, Porter’s Five Forces, strategic group mapping.' },
      { id: 'ch3', title: 'Chapter 3: Internal Resource Audit & Core Competencies (VRIO)', startPage: 116, endPage: 175, summary: 'Tangible/intangible assets, dynamic capabilities, value chain audit.' },
      { id: 'ch4', title: 'Chapter 4: Corporate Diversification, Mergers, and Global Joint Ventures', startPage: 176, endPage: 235, summary: 'BCG matrix, horizontal/vertical integration, cross-border synergies.' },
      { id: 'ch5', title: 'Chapter 5: Strategy Implementation, Balanced Scorecard, and Governance', startPage: 236, endPage: 290, summary: 'Translating strategy into KPIs, agency theory, board oversight.' },
    ],
  },

  // ==========================================================
  // SECTION 4: PROFESSIONAL DEGREE PROGRAMMES
  // ==========================================================
  {
    bookId: 'book-prof-mbbs-anat',
    title: 'Human Anatomy & Systematic Physiology',
    author: 'Dr. B. K. Ramanathan (MBBS, MS) & Prof. S. Usha',
    description: 'Professional Medical Curriculum (MBBS): Musculoskeletal system, cardiovascular physiology, neuroanatomy, gastrointestinal functions, and clinical histology according to National Medical Commission standards.',
    isbn: '978-93-868-0112-8',
    educationLevel: 'professional',
    degree: 'MBBS',
    university: 'The Tamil Nadu Dr. M.G.R. Medical University',
    departments: ['Medical Sciences', 'MBBS', 'Health Sciences'],
    academicYears: ['1st Professional Year'],
    semesters: [1, 2],
    subjects: ['Human Anatomy', 'Physiology', 'Medical Sciences'],
    category: 'Professional',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Medical Science Repository',
    coverImage: '/assets/book-cover-dsa-large.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/human-anatomy-mbbs.pdf',
    totalPages: 420,
    isRecommended: true,
    downloadsCount: 1950,
    viewsCount: 4890,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: General Anatomy, Histology, and Cell Physiology', startPage: 1, endPage: 85, summary: 'Epithelial tissues, connective tissues, membrane transport mechanisms.' },
      { id: 'ch2', title: 'Chapter 2: Musculoskeletal Architecture & Biomechanics', startPage: 86, endPage: 170, summary: 'Bony landmarks, joint classifications, sliding filament theory.' },
      { id: 'ch3', title: 'Chapter 3: Cardiovascular System & Cardiac Hemodynamics', startPage: 171, endPage: 255, summary: 'Cardiac cycle, ECG waveforms, blood pressure regulation mechanisms.' },
      { id: 'ch4', title: 'Chapter 4: Central and Peripheral Neuroanatomy', startPage: 256, endPage: 340, summary: 'Cerebral cortex, cranial nerves, spinal tracts, autonomic system.' },
      { id: 'ch5', title: 'Chapter 5: Renal Physiology and Electrolyte Homeostasis', startPage: 341, endPage: 420, summary: 'Nephron glomerular filtration, acid-base regulation, micturition reflex.' },
    ],
  },
  {
    bookId: 'book-prof-bpharm-chem',
    title: 'Pharmaceutical Chemistry & Drug Formulation',
    author: 'Prof. T. Senthil Kumar (M.Pharm, Ph.D.)',
    description: 'Professional Pharmacy Curriculum (B.Pharm): Drug design, structure-activity relationship (SAR), stereochemistry of pharmaceuticals, synthesis of medicinal compounds, and pharmacopoeial standards.',
    isbn: '978-81-239-6610-3',
    educationLevel: 'professional',
    degree: 'B.Pharm.',
    university: 'The Tamil Nadu Dr. M.G.R. Medical University',
    departments: ['Pharmacy', 'B.Pharm', 'Pharmaceutical Sciences'],
    academicYears: ['2nd Year'],
    semesters: [3, 4],
    subjects: ['Medicinal Chemistry', 'Pharmaceutics', 'Drug Formulation'],
    category: 'Professional',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Pharmaceutical Archives',
    coverImage: '/assets/book-cover-math.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/pharmaceutical-chemistry-bpharm.pdf',
    totalPages: 320,
    isRecommended: true,
    downloadsCount: 890,
    viewsCount: 2130,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Physicochemical Properties and Biological Action', startPage: 1, endPage: 60, summary: 'Ionization, partition coefficient, hydrogen bonding in drug action.' },
      { id: 'ch2', title: 'Chapter 2: Chemistry of Autonomic and Cardiovascular Agents', startPage: 61, endPage: 130, summary: 'Adrenergic and cholinergic receptor agonists, beta blockers, SAR.' },
      { id: 'ch3', title: 'Chapter 3: Chemotherapeutic Agents: Antibiotics & Antivirals', startPage: 131, endPage: 195, summary: 'Penicillins, cephalosporins, quinolones, mechanism of inhibition.' },
      { id: 'ch4', title: 'Chapter 4: Formulation of Solid and Liquid Dosage Forms', startPage: 196, endPage: 260, summary: 'Tablet excipients, granulation methods, sterile ophthalmic preparations.' },
      { id: 'ch5', title: 'Chapter 5: Drug Stability Testing & Pharmacopoeial Assays', startPage: 261, endPage: 320, summary: 'ICH guidelines, accelerated degradation studies, HPLC quantification.' },
    ],
  },
  {
    bookId: 'book-prof-llb-const',
    title: 'Constitutional Law & Indian Jurisprudence',
    author: 'Hon. Justice (Retd.) K. Govindarajan & Prof. V. Lakshmi',
    description: 'Professional Law Curriculum (LLB / LLM): Historical evolution of the Indian Constitution, Fundamental Rights, Directive Principles, Judicial Review, Federal Relations, and Landmark Constitutional Bench Judgments.',
    isbn: '978-93-514-3320-1',
    educationLevel: 'professional',
    degree: 'LLB',
    university: 'Tamil Nadu Dr. Ambedkar Law University',
    departments: ['Law', 'LLB', 'Legal Studies'],
    academicYears: ['1st Year (Law)', '2nd Year (Law)'],
    semesters: [1, 2],
    subjects: ['Constitutional Law', 'Jurisprudence', 'Public Law'],
    category: 'Professional',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Legal Repository',
    coverImage: '/assets/book-cover-networks.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/constitutional-law-llb.pdf',
    totalPages: 370,
    isRecommended: true,
    downloadsCount: 1240,
    viewsCount: 3100,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Preamble, Constitutional Philosophy & Citizenship', startPage: 1, endPage: 68, summary: 'Sovereignty, secularism, socialism, citizenship provisions Articles 5-11.' },
      { id: 'ch2', title: 'Chapter 2: Fundamental Rights: Articles 14, 19, and 21', startPage: 69, endPage: 150, summary: 'Rule of law, reasonable restrictions, right to life and personal liberty.' },
      { id: 'ch3', title: 'Chapter 3: Directive Principles & Fundamental Duties', startPage: 151, endPage: 220, summary: 'Welfare state doctrine, uniform civil code, environmental protection duty.' },
      { id: 'ch4', title: 'Chapter 4: Union and State Judiciary: Writs and Judicial Review', startPage: 221, endPage: 295, summary: 'Articles 32 and 226 writ jurisdiction, basic structure doctrine (Kesavananda).' },
      { id: 'ch5', title: 'Chapter 5: Emergency Provisions, Amendment Powers & Federal Balance', startPage: 296, endPage: 370, summary: 'Articles 352, 356, 360, financial federalism, GST council mechanics.' },
    ],
  },
  {
    bookId: 'book-prof-barch-urban',
    title: 'Architectural Design & Sustainable Urbanism',
    author: 'Ar. Rajeshwari Sundaram (Council of Architecture)',
    description: 'Professional Architecture Curriculum (B.Arch): Climatology, passive solar design, sustainable construction materials, site planning, building bye-laws, and urban regeneration frameworks.',
    isbn: '978-93-890-5511-7',
    educationLevel: 'professional',
    degree: 'B.Arch.',
    university: 'Anna University',
    departments: ['Architecture', 'B.Arch', 'Urban Planning'],
    academicYears: ['3rd Year', '4th Year'],
    semesters: [5, 6],
    subjects: ['Architectural Design', 'Urban Planning', 'Sustainable Architecture'],
    category: 'Professional',
    accessType: 'common',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'ELARIS Architecture Studies Press',
    coverImage: '/assets/book-cover-dsa-small.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/architectural-design-barch.pdf',
    totalPages: 300,
    isRecommended: false,
    downloadsCount: 680,
    viewsCount: 1650,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Climate-Responsive Architectural Design', startPage: 1, endPage: 60, summary: 'Solar path diagrams, natural ventilation, thermal mass calculations.' },
      { id: 'ch2', title: 'Chapter 2: Vernacular Construction & Sustainable Materials', startPage: 61, endPage: 125, summary: 'Rammed earth, bamboo joinery, low embodied-carbon concrete.' },
      { id: 'ch3', title: 'Chapter 3: Urban Space Syntax and Pedestrian Circulation', startPage: 126, endPage: 185, summary: 'Public realm design, transit-oriented development (TOD), walkability.' },
      { id: 'ch4', title: 'Chapter 4: Building Bye-Laws, NBC 2026, and Fire Safety', startPage: 186, endPage: 240, summary: 'FSI/FAR calculations, egress widths, accessibility compliance (ADA/CPWD).' },
      { id: 'ch5', title: 'Chapter 5: Smart City Infrastructure & Ecological Restoration', startPage: 241, endPage: 300, summary: 'Urban sponge city principles, green roofs, decentralized waste management.' },
    ],
  },

  // ==========================================================
  // SECTION 5: OFFICIAL EXTERNAL EDUCATIONAL RESOURCE INTEGRATIONS
  // ==========================================================
  {
    bookId: 'book-ext-epathshala',
    title: 'NCERT ePathshala Central Repository',
    author: 'Ministry of Education & NCERT, Government of India',
    description: 'National educational portal offering free access to all NCERT school textbooks (Classes 1–12), audio, video, periodicals, and a variety of other print and non-print materials in English, Hindi, and Urdu.',
    isbn: 'GOV-IN-EPATHSHALA-2026',
    educationLevel: 'school',
    board: 'CBSE',
    schoolClass: 'Class 1 to 12',
    medium: 'English, Hindi, Urdu',
    language: 'English',
    publisher: 'National Council of Educational Research and Training',
    publicationYear: 2026,
    departments: ['School Education', 'All Boards'],
    academicYears: ['All School Classes'],
    semesters: [1, 2],
    subjects: ['All School Subjects', 'NCERT Curriculum'],
    category: 'School Education',
    accessType: 'external_open',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'NCERT ePathshala Portal',
    sourceUrl: 'https://epathshala.nic.in/',
    isExternalResource: true,
    licenseInfo: 'Government of India Open Educational Platform',
    coverImage: '/assets/book-cover-dsa-large.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/ncert-epathshala-guide.pdf',
    totalPages: 120,
    isRecommended: true,
    downloadsCount: 5200,
    viewsCount: 14200,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: About ePathshala & National Curriculum Framework', startPage: 1, endPage: 30, summary: 'Portal features, access guidelines, and mobile accessibility.' },
      { id: 'ch2', title: 'Chapter 2: Primary Classes 1 to 5 Digital Resources', startPage: 31, endPage: 60, summary: 'Foundational literacy and numeracy materials.' },
      { id: 'ch3', title: 'Chapter 3: Middle & Secondary Classes 6 to 10 Textbooks', startPage: 61, endPage: 90, summary: 'Science, Mathematics, Social Sciences, and Language textbooks.' },
      { id: 'ch4', title: 'Chapter 4: Senior Secondary Classes 11 and 12 Archives', startPage: 91, endPage: 120, summary: 'Physics, Chemistry, Biology, Mathematics, and Humanities syllabi.' },
    ],
  },
  {
    bookId: 'book-ext-diksha',
    title: 'DIKSHA – National Digital Platform for Teachers & Students',
    author: 'Ministry of Education, Government of India',
    description: 'DIKSHA is a nationwide digital platform for school education offering interactive QR-coded textbooks, video lessons, experiential learning worksheets, and teaching aids across 30+ Indian languages.',
    isbn: 'GOV-IN-DIKSHA-2026',
    educationLevel: 'school',
    board: 'CBSE, State Boards',
    schoolClass: 'Class 1 to 12',
    medium: 'Multilingual (30+ Languages)',
    language: 'English',
    publisher: 'Department of School Education and Literacy (DoSEL)',
    publicationYear: 2026,
    departments: ['School Education', 'Teacher Education'],
    academicYears: ['All School Classes'],
    semesters: [1, 2],
    subjects: ['Curriculum Content', 'Pedagogy', 'Interactive Lessons'],
    category: 'School Education',
    accessType: 'external_open',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'DIKSHA National Portal',
    sourceUrl: 'https://diksha.gov.in/',
    isExternalResource: true,
    licenseInfo: 'One Nation One Digital Platform (OER)',
    coverImage: '/assets/book-cover-math.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/diksha-national-portal-guide.pdf',
    totalPages: 140,
    isRecommended: true,
    downloadsCount: 6100,
    viewsCount: 18900,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: DIKSHA National Architecture & PM eVIDYA', startPage: 1, endPage: 35, summary: 'Digital infrastructure for knowledge sharing and assistive tools.' },
      { id: 'ch2', title: 'Chapter 2: QR Code Scannable Textbook System', startPage: 36, endPage: 70, summary: 'Linking physical textbooks to video explanations and quizzes.' },
      { id: 'ch3', title: 'Chapter 3: Inclusive Education & Accessibility Features', startPage: 71, endPage: 105, summary: 'Indian Sign Language (ISL) videos and audiobooks for visual impairment.' },
      { id: 'ch4', title: 'Chapter 4: State Board Integrations & Localized Curricula', startPage: 106, endPage: 140, summary: 'Tamil Nadu, Kerala, Karnataka, Maharashtra digital textbooks.' },
    ],
  },
  {
    bookId: 'book-ext-swayam',
    title: 'SWAYAM & NPTEL Central Academic Courseware',
    author: 'MHRD / AICTE / IIT Consortium',
    description: 'Study Webs of Active-Learning for Young Aspiring Minds (SWAYAM): Authorized online learning portal offering courses from Class 9 up to post-graduation, prepared by professors from top IITs, IISc, and IIMs.',
    isbn: 'GOV-IN-SWAYAM-2026',
    educationLevel: 'undergraduate',
    degree: 'B.E., B.Tech, M.E., MBA',
    university: 'IITs / IISc / AICTE',
    departments: ['Engineering', 'Sciences', 'Management', 'Humanities'],
    academicYears: ['All UG & PG Years'],
    semesters: [1, 2, 3, 4, 5, 6, 7, 8],
    subjects: ['Core Engineering', 'Computer Science', 'Management', 'Basic Sciences'],
    category: 'Core Engineering',
    accessType: 'external_open',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'SWAYAM Central Portal',
    sourceUrl: 'https://swayam.gov.in/',
    isExternalResource: true,
    licenseInfo: 'Government of India Free Online Education Initiative',
    coverImage: '/assets/book-cover-networks.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/swayam-nptel-courseware.pdf',
    totalPages: 160,
    isRecommended: true,
    downloadsCount: 4800,
    viewsCount: 13500,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: SWAYAM Credit Transfer Framework (UGC Gazette)', startPage: 1, endPage: 40, summary: 'Academic Bank of Credits (ABC) integration and exam registration.' },
      { id: 'ch2', title: 'Chapter 2: NPTEL Engineering Curricula & Video Lecture Transcripts', startPage: 41, endPage: 80, summary: 'Mechanical, Civil, Electrical, Computer Science lecture notes.' },
      { id: 'ch3', title: 'Chapter 3: Management, Commerce & Economics Programs', startPage: 81, endPage: 120, summary: 'IIM faculty curated case studies and financial modeling.' },
      { id: 'ch4', title: 'Chapter 4: Laboratory Simulation & Virtual Labs Network', startPage: 121, endPage: 160, summary: 'Remote interactive simulations for engineering and science labs.' },
    ],
  },
  {
    bookId: 'book-ext-ndli',
    title: 'National Digital Library of India (NDLI)',
    author: 'Indian Institute of Technology Kharagpur & Ministry of Education',
    description: 'NDLI is a virtual repository of learning resources containing over 100 million educational items across all subject domains, educational levels, and languages for learners across India.',
    isbn: 'GOV-IN-NDLI-2026',
    educationLevel: 'undergraduate',
    departments: ['All Academic Disciplines', 'Research'],
    academicYears: ['All Academic Years'],
    semesters: [1, 2, 3, 4, 5, 6, 7, 8],
    subjects: ['Interdisciplinary Studies', 'Research Papers', 'Digital Theses'],
    category: 'Reference',
    accessType: 'external_open',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'National Digital Library of India',
    sourceUrl: 'https://ndl.iitkgp.ac.in/',
    isExternalResource: true,
    licenseInfo: 'National Mission on Education through ICT (NMEICT)',
    coverImage: '/assets/book-cover-dsa-small.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/ndli-digital-library-guide.pdf',
    totalPages: 150,
    isRecommended: true,
    downloadsCount: 7100,
    viewsCount: 22100,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: NDLI Search Filters, Metadata, and Faceted Discovery', startPage: 1, endPage: 40, summary: 'Searching by difficulty level, subject hierarchy, and educational board.' },
      { id: 'ch2', title: 'Chapter 2: South Asian Heritage Collections & Manuscripts', startPage: 41, endPage: 80, summary: 'Rare classical texts, historical maps, and digital preservation.' },
      { id: 'ch3', title: 'Chapter 3: Shodhganga & Shodhgangotri: Indian Theses and Synopses', startPage: 81, endPage: 115, summary: 'Full-text access to doctoral dissertations across Indian universities.' },
      { id: 'ch4', title: 'Chapter 4: Assistive Technology for Persons with Disabilities (PwD)', startPage: 116, endPage: 150, summary: 'Daisy talking books, screen reader optimized texts, and OCR audio.' },
    ],
  },
  {
    bookId: 'book-ext-epgpathshala',
    title: 'e-PG Pathshala – Gateway to Post Graduate Courses',
    author: 'University Grants Commission (UGC) & INFLIBNET',
    description: 'MHRD/UGC initiative delivering high-quality, curriculum-based, interactive e-content across 70 postgraduate disciplines in social sciences, humanities, linguistic, basic, and applied sciences.',
    isbn: 'GOV-IN-EPG-2026',
    educationLevel: 'postgraduate',
    degree: 'M.Sc., M.A., M.Com., M.E.',
    university: 'UGC / INFLIBNET',
    departments: ['Postgraduate Studies', 'Sciences', 'Humanities', 'Commerce'],
    academicYears: ['PG Years 1 & 2'],
    semesters: [1, 2, 3, 4],
    subjects: ['Postgraduate Disciplines', 'Research Methodology'],
    category: 'Textbook',
    accessType: 'external_open',
    distributionType: 'ALL_DEPARTMENTS',
    sourceType: 'official_repository',
    sourceName: 'e-PG Pathshala / INFLIBNET',
    sourceUrl: 'https://epgp.inflibnet.ac.in/',
    isExternalResource: true,
    licenseInfo: 'UGC Open Educational Resource for Higher Education',
    coverImage: '/assets/book-cover-networks.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/epg-pathshala-guide.pdf',
    totalPages: 130,
    isRecommended: false,
    downloadsCount: 2300,
    viewsCount: 6800,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: 4-Quadrant E-Learning Approach (e-Text, Video, Self-Assessment, Learn More)', startPage: 1, endPage: 35, summary: 'UGC MOOCs pedagogical structure for PG learners.' },
      { id: 'ch2', title: 'Chapter 2: Science & Technology Modules Directory', startPage: 36, endPage: 70, summary: 'Biophysics, Computer Science, Environmental Science, Mathematics.' },
      { id: 'ch3', title: 'Chapter 3: Social Sciences & Humanities Modules', startPage: 71, endPage: 100, summary: 'Economics, History, Political Science, Sociology.' },
      { id: 'ch4', title: 'Chapter 4: Vidya-Mitra Integrated E-Content Portal', startPage: 101, endPage: 130, summary: 'One-stop portal for all UGC e-content projects.' },
    ],
  },

  // ==========================================================
  // SECTION 6: TEACHER SUBMISSIONS (for Review Desk Testing)
  // ==========================================================
  {
    bookId: 'book-tch-sub-001',
    title: 'Cloud-Native Microservices with Spring Boot & Docker',
    author: 'Ms. Anitha R (Department of Computer Science)',
    description: 'Instructor-curated laboratory guide to building resilient microservices using Java Spring Boot 3, Docker containerization, RESTful APIs, and PostgreSQL database migrations.',
    isbn: '978-93-898-9901-1',
    educationLevel: 'undergraduate',
    degree: 'B.E. Computer Science and Engineering',
    university: 'Anna University',
    departments: ['Computer Science', 'Information Technology'],
    academicYears: ['1st Year', '2nd Year'],
    semesters: [2],
    subjects: ['Cloud Computing', 'Microservices', 'Web Development'],
    category: 'Lab Manual',
    accessType: 'department_restricted',
    distributionType: 'SELECTED_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'Teacher Submission',
    coverImage: '/assets/book-cover-dsa-large.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/cloud-native-microservices.pdf',
    totalPages: 180,
    isRecommended: false,
    status: 'draft',
    approvalStatus: 'PENDING_REVIEW',
    uploadedBy: 'Ms. Anitha R',
    uploaderId: 'usr-teacher-001',
    uploaderRole: 'teacher',
    downloadsCount: 0,
    viewsCount: 14,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: Spring Boot Architecture & Dependency Injection', startPage: 1, endPage: 45, summary: 'Auto-configuration, Spring Beans, Actuator metrics.' },
      { id: 'ch2', title: 'Chapter 2: Dockerizing Spring Applications & Multi-Stage Builds', startPage: 46, endPage: 90, summary: 'Alpine Linux base images, container layering, docker-compose.' },
      { id: 'ch3', title: 'Chapter 3: API Gateway & Service Discovery with Eureka', startPage: 91, endPage: 135, summary: 'Client-side load balancing, circuit breaker with Resilience4j.' },
      { id: 'ch4', title: 'Chapter 4: Microservice Testing & Postman Collection Validations', startPage: 136, endPage: 180, summary: 'Testcontainers integration tests, mock MVC, contract testing.' },
    ],
  },
  {
    bookId: 'book-tch-sub-002',
    title: 'Industrial IoT & Edge Computing for Automation',
    author: 'Dr. M. Sivaraman (Dept of Mechatronics)',
    description: 'Advanced engineering manual covering MQTT protocol telemetry, ESP32 edge nodes, Node-RED dashboard automation, and Modbus RTU telemetry in manufacturing plants.',
    isbn: '978-93-898-9902-8',
    educationLevel: 'undergraduate',
    degree: 'B.E. Mechatronics Engineering',
    university: 'Anna University',
    departments: ['Mechatronics', 'Mechatronics Engineering'],
    academicYears: ['3rd Year'],
    semesters: [5],
    subjects: ['Industrial IoT', 'Edge Computing', 'Automation'],
    category: 'Lab Manual',
    accessType: 'department_restricted',
    distributionType: 'SELECTED_DEPARTMENTS',
    sourceType: 'uploaded_pdf',
    sourceName: 'Teacher Submission',
    coverImage: '/assets/book-cover-networks.png',
    pdfStorageKey: '/uploads/ebooks/pdfs/industrial-iot-automation.pdf',
    totalPages: 160,
    isRecommended: false,
    status: 'draft',
    approvalStatus: 'PENDING_REVIEW',
    uploadedBy: 'Dr. M. Sivaraman',
    uploaderId: 'usr-teacher-002',
    uploaderRole: 'teacher',
    downloadsCount: 0,
    viewsCount: 8,
    chapters: [
      { id: 'ch1', title: 'Chapter 1: IIoT Architectures & Sensor Interfacing', startPage: 1, endPage: 40, summary: 'I2C and SPI digital sensors, analog-to-digital sampling.' },
      { id: 'ch2', title: 'Chapter 2: MQTT Telemetry & Mosquitto Broker Security', startPage: 41, endPage: 80, summary: 'Publish/subscribe QoS levels, TLS encrypted sensor feeds.' },
      { id: 'ch3', title: 'Chapter 3: Edge Computing on Raspberry Pi & Node-RED Flow Design', startPage: 81, endPage: 120, summary: 'Low-latency alert processing, edge rule engines.' },
      { id: 'ch4', title: 'Chapter 4: SCADA Integration & Predictive Maintenance Analytics', startPage: 121, endPage: 160, summary: 'Vibration anomaly detection, motor bearing failure prediction.' },
    ],
  },
];

const seedBooksAndPdfs = async () => {
  try {
    const rootUploads = path.resolve(__dirname, '../../uploads/ebooks/pdfs');
    const publicUploads = path.resolve(__dirname, '../../frontend/public/uploads/ebooks/pdfs');

    if (!fs.existsSync(rootUploads)) fs.mkdirSync(rootUploads, { recursive: true });
    if (!fs.existsSync(publicUploads)) fs.mkdirSync(publicUploads, { recursive: true });

    // 1. Generate real syntactically valid PDF files on disk for all books
    for (const book of SEED_BOOKS) {
      const fileName = path.basename(book.pdfStorageKey);
      const rootPath = path.resolve(rootUploads, fileName);
      const publicPath = path.resolve(publicUploads, fileName);

      generateValidPdf(rootPath, book.title, book.author, book.totalPages, book.chapters);
      try {
        fs.copyFileSync(rootPath, publicPath);
      } catch (e) {
        // ignore copy errors
      }
    }
    console.log(`[E-LIBRARY SEED]: Generated ${SEED_BOOKS.length} valid PDF files in both backend and frontend uploads directories.`);

    // 2. Populate Book collection in MongoDB
    for (const b of SEED_BOOKS) {
      const isTeacherPending = b.approvalStatus === 'PENDING_REVIEW';
      await Book.findOneAndUpdate(
        { bookId: b.bookId },
        {
          $set: {
            ...b,
            status: isTeacherPending ? 'draft' : (b.status || 'published'),
            approvalStatus: b.approvalStatus || 'APPROVED',
            uploaderRole: b.uploaderRole || 'admin',
            publishedAt: isTeacherPending ? null : new Date(),
            updatedAt: new Date(),
          },
        },
        { upsert: true, new: true }
      );
    }
    console.log(`[E-LIBRARY SEED]: Seeded ${SEED_BOOKS.length} e-books in MongoDB Book collection.`);

    // 3. Ensure test student for Mechatronics Year 3 exists
    const mechatronicsStudent = await User.findOne({ userId: 'usr-student-003' });
    if (!mechatronicsStudent) {
      const bcrypt = require('bcryptjs');
      const hash = await bcrypt.hash('password123', 10);
      await User.create({
        userId: 'usr-student-003',
        studentId: 'usr-student-003',
        name: 'Karthik Raja S',
        email: 'karthik.mechatronics@elaris.edu',
        password: hash,
        phone: '+91 94443 21098',
        role: 'student',
        status: 'active',
        verificationStatus: 'verified',
        institution: 'Government College of Technology',
        department: 'B.E. Mechatronics Engineering',
        yearOfStudy: '3rd Year',
        academicYear: '3rd Year',
      });

      await StudentProfile.findOneAndUpdate(
        { studentId: 'usr-student-003' },
        {
          $set: {
            name: 'Karthik Raja S',
            email: 'karthik.mechatronics@elaris.edu',
            department: 'B.E. Mechatronics Engineering',
            institution: 'Government College of Technology',
            academicYear: '3rd Year',
            preferredLanguage: 'ta',
            teachingLanguage: 'en',
            learningGoals: ['Industrial Robotics', 'PLC Automation', 'Embedded Systems'],
          },
        },
        { upsert: true }
      );
      console.log('[E-LIBRARY SEED]: Seeded Mechatronics 3rd Year test scholar: usr-student-003.');
    }

    // 4. Ensure Janu Shree L.S (usr-student-001) has one active in-progress book for continue reading demo
    const januProgress = await ReadingProgress.findOne({ studentId: 'usr-student-001', bookId: 'book-dsa-101' });
    if (!januProgress) {
      await ReadingProgress.create({
        studentId: 'usr-student-001',
        bookId: 'book-dsa-101',
        currentPage: 85,
        highestPageReached: 85,
        totalPages: 320,
        progressPercentage: 27, // 85 / 320 * 100
        lastReadChapter: 'Chapter 2: Arrays, Dynamic Vectors, and Memory',
        status: 'in_progress',
        lastAccessedAt: new Date(),
        readingDuration: 1840,
      });
      console.log('[E-LIBRARY SEED]: Seeded realistic resume reading progress for Janu Shree L.S.');
    }

    // 5. Seed Teacher Assignments
    const bcrypt = require('bcryptjs');
    const teacherPassword = await bcrypt.hash('password123', 10);

    // Dr. M. Sivaraman
    await User.findOneAndUpdate(
      { userId: 'usr-teacher-002' },
      {
        $set: {
          userId: 'usr-teacher-002',
          name: 'Dr. M. Sivaraman',
          email: 'sivaraman.mechatronics@elaris.edu',
          password: teacherPassword,
          role: 'teacher',
          status: 'active',
          verificationStatus: 'verified',
          institution: 'Government College of Technology',
          department: 'B.E. Mechatronics Engineering',
        },
      },
      { upsert: true }
    );

    // Assignments for Ms. Anitha R (CSE)
    await TeacherAssignment.findOneAndUpdate(
      { teacherId: 'usr-teacher-001' },
      {
        $set: {
          teacherId: 'usr-teacher-001',
          teacherName: 'Ms. Anitha R',
          department: 'Computer Science',
          designation: 'Assistant Professor',
          assignedYears: ['1st Year', 'Year 1'],
          assignedSemesters: [1, 2],
          assignedSubjects: ['Data Structures and Algorithms', 'Programming Foundations', 'Discrete Mathematics'],
          assignedClasses: ['CSE-A', 'CSE-B'],
          allowDirectPublish: false,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    // Assignments for Dr. M. Sivaraman (Mechatronics)
    await TeacherAssignment.findOneAndUpdate(
      { teacherId: 'usr-teacher-002' },
      {
        $set: {
          teacherId: 'usr-teacher-002',
          teacherName: 'Dr. M. Sivaraman',
          department: 'B.E. Mechatronics Engineering',
          designation: 'Associate Professor & Head',
          assignedYears: ['3rd Year', 'Year 3'],
          assignedSemesters: [5, 6],
          assignedSubjects: ['Robotics and Industrial Automation', 'Microcontroller and PLC Programming', 'Sensor Technology'],
          assignedClasses: ['MCT-3A'],
          allowDirectPublish: false,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    console.log('[E-LIBRARY SEED]: Seeded all curriculum materials successfully.');
  } catch (err) {
    console.error('Error seeding e-books:', err);
  }
};

module.exports = seedBooksAndPdfs;

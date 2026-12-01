const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const backendEnvPath = path.resolve(__dirname, '../.env');
const rootEnvPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
} else if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
} else {
  dotenv.config();
}

const OfflineResource = require('../models/OfflineResource');

const genuineResources = [
  // 1. Study Notes (PDF)
  {
    id: 'off-dsa-pdf',
    title: 'Complete Data Structures & Algorithms Study Notes (Tamil & English)',
    subject: 'Data Structures',
    category: 'Study Notes (PDF)',
    fileSize: '8.4 MB',
    resourceType: 'PDF',
    format: 'PDF',
    faculty: 'Dr. R. Sundaram, Senior Professor CSE',
    durationOrPages: '64 Pages',
    description: 'Bilingual comprehensive study notes covering Arrays, Linked Lists, Stacks, Queues, Binary Trees, Graphs, Sorting algorithms, and asymptotic complexity analysis.',
    downloadUrl: '/assets/sample-notes-dsa.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS STUDY NOTES: DATA STRUCTURES & ALGORITHMS ===
Subject: Data Structures (CS3301)
Faculty: Dr. R. Sundaram (CSE)

CHAPTER 1: LINEAR DATA STRUCTURES
1.1 Arrays: Contiguous memory allocation, O(1) random access, insertion & deletion costs O(n).
1.2 Singly and Doubly Linked Lists: Dynamic node allocation, pointer manipulations, fast insert/delete at head.
1.3 Stacks: LIFO structure, push(), pop(), peek(). Applications: Expression evaluation, backtracking, call stack.
1.4 Queues: FIFO structure, enqueue(), dequeue(). Circular queues, priority queues, and deque.

CHAPTER 2: NON-LINEAR DATA STRUCTURES
2.1 Trees & Binary Search Trees: In-order, pre-order, and post-order traversals. Search complexity O(log n) balanced.
2.2 AVL Trees & Rotations: Self-balancing binary search trees maintaining height balance factor between -1 and +1.
2.3 Graphs: Adjacency matrix vs adjacency list representations. BFS (Breadth-First Search) using queues; DFS (Depth-First Search) using recursion or stacks.
2.4 Shortest Path: Dijkstra's Algorithm and Bellman-Ford comparisons.

CHAPTER 3: ALGORITHM COMPLEXITY & SORTING
- Quick Sort: Divide and conquer with pivot selection. Average: O(n log n), Worst: O(n^2).
- Merge Sort: Stable sorting algorithm with guaranteed O(n log n) runtime.
- Asymptotic Notations: Big O (upper bound), Omega (lower bound), Theta (tight bound).`
  },
  {
    id: 'off-os-notes',
    title: 'Operating Systems & Concurrency Architecture Notes',
    subject: 'Operating Systems',
    category: 'Study Notes (PDF)',
    fileSize: '6.2 MB',
    resourceType: 'PDF',
    format: 'PDF',
    faculty: 'Prof. S. Karthikeyan, Dept of IT',
    durationOrPages: '52 Pages',
    description: 'Detailed exam-ready notes on CPU scheduling, process synchronization, semaphores, deadlock handling, virtual memory management, and paging.',
    downloadUrl: '/assets/sample-os-notes.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS STUDY NOTES: OPERATING SYSTEMS & CONCURRENCY ===
Subject: Operating Systems (CS3451)
Faculty: Prof. S. Karthikeyan

CHAPTER 1: PROCESS MANAGEMENT & THREADS
1.1 Process States: New, Ready, Running, Waiting, Terminated. Process Control Block (PCB).
1.2 CPU Scheduling: FCFS, SJF, Priority Scheduling, Round Robin with quantum evaluation.
1.3 Multithreading: User-level vs Kernel-level threads, Thread pools and context switching overheads.

CHAPTER 2: PROCESS SYNCHRONIZATION & DEADLOCKS
2.1 Critical Section Problem: Mutual exclusion, Progress, Bounded waiting.
2.2 Semaphores & Mutex: Wait(P) and Signal(V) operations. Classic problems: Dining Philosophers, Producer-Consumer.
2.3 Deadlocks: 4 Necessary conditions (Mutual Exclusion, Hold & Wait, No Preemption, Circular Wait).
2.4 Banker's Algorithm for Deadlock Avoidance and Resource Allocation Graphs (RAG).

CHAPTER 3: MEMORY MANAGEMENT
3.1 Paging & Segmentation: Logical vs physical address translation via Memory Management Unit (MMU).
3.2 Page Replacement Algorithms: FIFO, LRU (Least Recently Used), Optimal Replacement.`
  },

  // 2. E-Books
  {
    id: 'off-db-ebook',
    title: 'Modern Database Management & SQL Mastery E-Book',
    subject: 'Database Systems',
    category: 'E-Books',
    fileSize: '14.8 MB',
    resourceType: 'E-Book',
    format: 'EPUB / PDF',
    faculty: 'Dr. A. Meenakshi, Head of Database Systems',
    durationOrPages: '180 Pages',
    description: 'Full textbook covering relational schema design, 1NF to BCNF normalization, advanced SQL queries, transaction management, ACID properties, and indexing.',
    downloadUrl: '/assets/sample-db-ebook.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS E-BOOK: MODERN DATABASE MANAGEMENT & SQL MASTERY ===
Author: Dr. A. Meenakshi
Edition: 2026 Academic Edition

SECTION 1: RELATIONAL DATABASE FOUNDATIONS
- Entity-Relationship (ER) Modeling: Strong/weak entity sets, cardinalities, generalization and specialization.
- Relational Algebra: Selection, Projection, Union, Set Difference, Cartesian Product, and Natural Joins.

SECTION 2: ADVANCED SQL PROGRAMMING
- Window Functions: ROW_NUMBER(), RANK(), DENSE_RANK(), LAG(), LEAD().
- Common Table Expressions (CTEs) & Recursive queries.
- Stored Procedures, Triggers, Views, and Materialized Views.

SECTION 3: NORMALIZATION & TRANSACTION PROCESSING
- 1NF (atomic attributes), 2NF (removal of partial dependencies), 3NF (removal of transitive dependencies), BCNF.
- Transaction ACID Properties: Atomicity, Consistency, Isolation, Durability.
- Two-Phase Locking (2PL), Timestamp Ordering, and Concurrency Control.`
  },
  {
    id: 'off-net-ebook',
    title: 'Fundamentals of Computer Networks & Cloud Protocols',
    subject: 'Computer Networks',
    category: 'E-Books',
    fileSize: '16.5 MB',
    resourceType: 'E-Book',
    format: 'PDF',
    faculty: 'Dr. V. Rajesh, Network Systems Specialist',
    durationOrPages: '210 Pages',
    description: 'Comprehensive textbook on OSI 7-layer model, TCP/IP stack, routing protocols (OSPF, BGP), subnetting, flow control, and modern cloud transport.',
    downloadUrl: '/assets/sample-net-ebook.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS E-BOOK: COMPUTER NETWORKS & CLOUD PROTOCOLS ===
Author: Dr. V. Rajesh

SECTION 1: PROTOCOL LAYERS & NETWORK MODELS
- OSI 7-Layer Reference Model vs TCP/IP 4-Layer Architecture.
- Physical Layer: Modulation, Multiplexing (TDM, FDM), Transmission media.
- Data Link Layer: Framing, Error detection (CRC, Parity), CSMA/CD, Flow control (Sliding Window).

SECTION 2: NETWORK & TRANSPORT LAYERS
- IPv4 & IPv6 Addressing, Subnet masking, VLSM calculation guides.
- Routing Algorithms: Distance Vector (RIP), Link State (OSPF), Path Vector (BGP).
- Transport Protocols: TCP 3-way handshake, Congestion control (Slow start, Congestion avoidance), UDP.`
  },

  // 3. Assignments
  {
    id: 'off-java-assign',
    title: 'Object-Oriented Programming Java Lab Exercises & Problem Pack',
    subject: 'Java Programming',
    category: 'Assignments',
    fileSize: '4.2 MB',
    resourceType: 'Assignment',
    format: 'PDF',
    faculty: 'Prof. P. Anand, Software Engineering',
    durationOrPages: '28 Pages / 15 Exercises',
    description: '15 hands-on programming problems with problem statements, starter templates, edge test cases, and expected outputs for offline coding practice.',
    downloadUrl: '/assets/sample-java-assign.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS ASSIGNMENT PACK: OOP WITH JAVA ===
Course: Object Oriented Programming Lab
Instructor: Prof. P. Anand

ASSIGNMENT 1: INHERITANCE & POLYMORPHISM
Problem Statement: Implement a Banking Management Hierarchy.
Base Class: Account (accountNumber, holderName, balance)
Derived Classes: SavingsAccount (interestRate, calculateInterest()) and CurrentAccount (overdraftLimit).
Requirement: Override withdraw() method to handle account-specific constraints. Throw InsufficientFundsException when overdraft is exceeded.

ASSIGNMENT 2: MULTITHREADED PRODUCER-CONSUMER
Problem Statement: Build a thread-safe circular buffer holding 10 elements.
Use wait() and notify() mechanisms inside synchronized blocks to coordinate producer and consumer threads.

ASSIGNMENT 3: GENERIC DATA STRUCTURE IMPLEMENTATION
Problem Statement: Develop a custom generic Stack<T> with push, pop, minElement() in O(1) time.`
  },
  {
    id: 'off-web-assign',
    title: 'Web Technologies & REST API Practical Assignment Pack',
    subject: 'Web Technologies',
    category: 'Assignments',
    fileSize: '5.1 MB',
    resourceType: 'Assignment',
    format: 'PDF',
    faculty: 'Prof. M. Priya, Web Systems Faculty',
    durationOrPages: '32 Pages / 12 Exercises',
    description: 'Project-based assignment packet covering HTML5 semantic markup, CSS Grid/Flexbox layouts, asynchronous JavaScript fetch API, and REST endpoint construction.',
    downloadUrl: '/assets/sample-web-assign.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS ASSIGNMENT PACK: FULL-STACK WEB TECHNOLOGIES ===
Instructor: Prof. M. Priya

PROJECT SPECIFICATION: STUDENT RESOURCE PORTAL
Milestone 1: Semantic HTML5 Structure with strict accessibility standards (WCAG 2.1 AA).
Milestone 2: Responsive CSS Design using CSS variables, Flexbox for navigation, and CSS Grid for dashboard cards.
Milestone 3: Client-side State Management using Vanilla JS ES6 Modules and IndexedDB for offline persistence.
Milestone 4: RESTful API Integration handling GET, POST, PUT, DELETE with Bearer token authentication headers.`
  },

  // 4. Audiobooks
  {
    id: 'off-math-audio',
    title: 'Discrete Mathematics Chapter 1-4 Concept Audio Walkthrough',
    subject: 'Discrete Mathematics',
    category: 'Audiobooks',
    fileSize: '18.2 MB',
    resourceType: 'Audiobook',
    format: 'MP3 Audio Guide',
    faculty: 'Dr. K. Radhakrishnan, Dept of Mathematics',
    durationOrPages: '58 Minutes Audio Guide',
    description: 'High-clarity audio guide explaining Mathematical Logic, Set Theory, Relations, Functions, Group Theory, and Combinatorics with spoken examples.',
    downloadUrl: '/assets/sample-audiobook-math.mp3',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS AUDIOBOOK TRANSCRIPT & LISTENING GUIDE ===
Title: Discrete Mathematics Audio Companion
Narrator: Dr. K. Radhakrishnan (Mathematics)
Total Audio Duration: 58:24

TRACK LIST:
00:00 - Introduction & Propositional Logic Basics
08:15 - Truth Tables, Tautology, Contradictions, and Logical Equivalence
17:30 - Predicate Logic & Universal vs Existential Quantifiers
26:45 - Set Operations, Venn Diagrams, and Power Sets
36:10 - Relations: Reflexive, Symmetric, Transitive, Equivalence Classes
47:20 - Pigeonhole Principle and Permutations vs Combinations
54:00 - Summary Review & Exam Preparation Tips

AUDIO SUMMARY:
This audio companion is specifically structured for students commuting or studying without screen access. Dr. Radhakrishnan articulates mathematical propositions through intuitive real-world logic, guiding listeners step-by-step through algebraic truth derivations.`
  },
  {
    id: 'off-se-audio',
    title: 'Software Engineering & Agile Lifecycle Audio Lecture',
    subject: 'Software Engineering',
    category: 'Audiobooks',
    fileSize: '15.6 MB',
    resourceType: 'Audiobook',
    format: 'MP3 Audio Guide',
    faculty: 'Dr. T. Vasanthi, Agile Practitioner',
    durationOrPages: '46 Minutes Audio Guide',
    description: 'Narrated audio lecture discussing SDLC models, Scrum rituals, sprint planning, user story estimation, code review principles, and automated CI/CD pipelines.',
    downloadUrl: '/assets/sample-audiobook-se.mp3',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS AUDIOBOOK: SOFTWARE ENGINEERING IN PRACTICE ===
Narrator: Dr. T. Vasanthi
Duration: 46:10

CHAPTER OUTLINE:
- Track 1 (00:00 - 10:20): Evolution of Software Methodologies: Waterfall vs Agile.
- Track 2 (10:21 - 22:45): The Scrum Framework: Roles (Product Owner, Scrum Master, Developers) and Ceremonies.
- Track 3 (22:46 - 34:15): Requirements Engineering: Writing testable user stories with Gherkin syntax (Given-When-Then).
- Track 4 (34:16 - 46:10): Quality Assurance, Code Review best practices, and Automated Deployment pipelines.`
  },

  // 5. Video Lessons
  {
    id: 'off-compiler-video',
    title: 'Compiler Design Lexical Analysis & Parsing Masterclass',
    subject: 'Compiler Design',
    category: 'Video Lessons',
    fileSize: '28.5 MB',
    resourceType: 'Video Lesson',
    format: 'MP4 / Visual Interactive',
    faculty: 'Prof. G. Balaji, Dept of CSE',
    durationOrPages: '42 Minutes Video Lecture',
    description: 'Comprehensive video lecture with synchronized slide checkpoints detailing regular expressions, NFA to DFA conversion, LL(1) and LR parsing tables.',
    downloadUrl: '/assets/sample-compiler-video.mp4',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS VIDEO LESSON: COMPILER DESIGN & LEXICAL ANALYSIS ===
Instructor: Prof. G. Balaji
Duration: 42:15 (Offline Video & Synchronized Script)

VIDEO MODULE BREAKDOWN:
00:00 - 07:30: Phases of a Compiler (Lexical, Syntax, Semantic, Intermediate Code, Optimizer, Code Gen)
07:31 - 18:40: Regular Expressions to Non-deterministic Finite Automata (Thompson Construction)
18:41 - 29:10: Subset Construction Algorithm: Converting NFA to Minimum DFA
29:11 - 42:15: Context-Free Grammars and LL(1) Parsing Table Construction: FIRST & FOLLOW Set calculations

KEY TAKEAWAYS FOR OFFLINE STUDY:
1. Lexical Analyzer generates a stream of tokens for the parser.
2. An ambiguous grammar cannot be parsed by LL(1) or LR(1) parsers without disambiguation rules.
3. Left recursion must be eliminated before constructing predictive parsers.`
  },
  {
    id: 'off-dld-video',
    title: 'Digital Logic & Microprocessor Architecture Interactive Video',
    subject: 'Digital Electronics',
    category: 'Video Lessons',
    fileSize: '24.0 MB',
    resourceType: 'Video Lesson',
    format: 'MP4 / Visual Interactive',
    faculty: 'Dr. N. Selvam, Embedded Systems Specialist',
    durationOrPages: '38 Minutes Video Lecture',
    description: 'Offline video masterclass on Boolean algebra simplification, Karnaugh maps, multiplexers, flip-flops, registers, and 8086 microprocessor architecture.',
    downloadUrl: '/assets/sample-dld-video.mp4',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS VIDEO LESSON: DIGITAL LOGIC & MICROPROCESSORS ===
Instructor: Dr. N. Selvam
Duration: 38:00

KEY TOPICS DEMONSTRATED ON WHITEBOARD:
1. K-Map Minimization: 2, 3, and 4-variable grouping techniques to minimize Boolean expressions into Sum of Products (SOP).
2. Combinational Logic: Encoders, Decoders, 4:1 Multiplexers, Half Adder, Full Adder circuits.
3. Sequential Logic: SR, JK, D, and T Flip-Flops; Race around condition in JK and Master-Slave solution.
4. Microprocessor 8086: Bus Interface Unit (BIU) vs Execution Unit (EU), 16-bit register architecture, and segment registers.`
  },

  // 6. Presentation Slides
  {
    id: 'off-db-slides',
    title: 'Database Management Systems Visual Cheat-Sheet & Slides',
    subject: 'DBMS',
    category: 'Presentation Slides',
    fileSize: '6.1 MB',
    resourceType: 'Slides',
    format: 'PPTX / Visual Slides',
    faculty: 'Dr. A. Meenakshi, Head of Database Systems',
    durationOrPages: '48 Visual Slides',
    description: 'High-impact slide presentation summarizing SQL Joins, B-Tree indexes, query optimization plans, and NoSQL document storage models.',
    downloadUrl: '/assets/sample-db-slides.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS PRESENTATION SLIDES: DBMS VISUAL CHEAT-SHEET ===
48 Slide Deck Prepared for Quick Revision

SLIDE 1-8: RELATIONAL MODEL & KEYS
- Super Key, Candidate Key, Primary Key, Foreign Key.
- Integrity Constraints: Domain integrity, Entity integrity, Referential integrity.

SLIDE 9-20: SQL QUERY VISUAL PATTERNS
- INNER JOIN vs LEFT OUTER JOIN vs FULL JOIN Venn diagrams.
- Correlated subqueries vs Subqueries in FROM clause.
- GROUP BY with HAVING clause execution sequence.

SLIDE 21-36: STORAGE & INDEXING
- Clustered vs Non-Clustered B+ Tree Indexing.
- Dense vs Sparse Indices; Hash Indexing trade-offs.

SLIDE 37-48: TRANSACTION MANAGEMENT
- Concurrency Anomalies: Dirty Read, Non-repeatable Read, Phantom Read.
- Isolation Levels: Read Uncommitted, Read Committed, Repeatable Read, Serializable.`
  },
  {
    id: 'off-ai-slides',
    title: 'Artificial Intelligence & Neural Networks Visual Deck',
    subject: 'Artificial Intelligence',
    category: 'Presentation Slides',
    fileSize: '9.8 MB',
    resourceType: 'Slides',
    format: 'Visual Slide Deck',
    faculty: 'Dr. C. Vijay, Machine Learning Faculty',
    durationOrPages: '56 Visual Slides',
    description: 'Visual slide deck featuring heuristic search algorithms (A*, Minimax, Alpha-Beta pruning), perceptrons, multi-layer neural nets, and gradient descent.',
    downloadUrl: '/assets/sample-ai-slides.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS PRESENTATION SLIDES: ARTIFICIAL INTELLIGENCE ===
56 Visual Slide Deck for Comprehensive Revision

SLIDE 1-15: INTELLIGENT AGENTS & SEARCH STRATEGIES
- PEAS Architecture (Performance measure, Environment, Actuators, Sensors).
- Uninformed Search: BFS, DFS, Uniform Cost Search.
- Informed Search: Greedy Best-First Search and A* Search (f(n) = g(n) + h(n)).
- Heuristic Admissibility and Consistency proofs.

SLIDE 16-32: ADVERSARIAL SEARCH & GAMES
- Minimax Algorithm for two-player zero-sum games.
- Alpha-Beta Pruning: Mathematical optimization cutting unpromising branches.

SLIDE 33-56: FOUNDATIONS OF NEURAL NETWORKS
- Single Layer Perceptron and Linear Separability limitations (XOR problem).
- Backpropagation Algorithm: Chain rule calculus for updating weights across hidden layers.
- Activation Functions: Sigmoid, Tanh, ReLU, Softmax comparisons.`
  },

  // 7. Practice Materials
  {
    id: 'off-algo-practice',
    title: 'Algorithm Analysis & Dynamic Programming Practice Problem Set',
    subject: 'Algorithms',
    category: 'Practice Materials',
    fileSize: '7.3 MB',
    resourceType: 'Practice Material',
    format: 'PDF Workbook',
    faculty: 'Dr. R. Sundaram, Senior Professor CSE',
    durationOrPages: '75 Practice Questions',
    description: '75 categorized practice problems spanning Divide & Conquer, Greedy Strategy, Dynamic Programming (0/1 Knapsack, LCS, Matrix Chain), and NP-Completeness.',
    downloadUrl: '/assets/sample-algo-practice.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS PRACTICE WORKBOOK: ALGORITHM ANALYSIS ===
Author: Dr. R. Sundaram
Contains 75 Curated Problems with Detailed Explanations

SECTION 1: GREEDY METHODS
Problem 1: Fractional Knapsack Problem. Calculate maximum profit given weights and values using value-to-weight ratio ordering.
Problem 2: Huffman Coding. Build optimal prefix code tree for given character frequencies. Compute average code length.
Problem 3: Minimum Spanning Tree. Implement Kruskal's algorithm with Disjoint-Set Union (DSU) and Prim's algorithm.

SECTION 2: DYNAMIC PROGRAMMING
Problem 4: 0/1 Knapsack Problem. Formulate the Bellman recurrence relation: V[i, w] = max(V[i-1, w], V[i-1, w-w_i] + v_i).
Problem 5: Longest Common Subsequence (LCS). Construct the 2D DP matrix for sequences 'ACCGGTCGAGTGCGCGGAAGCCGGCCGAA' and 'GTCGTTCGGAATGCCGTTGCTCTGTAAA'. Trace the backtracking path.
Problem 6: Matrix Chain Multiplication. Determine minimum scalar multiplications needed for a sequence of 6 matrices.`
  },
  {
    id: 'off-sql-practice',
    title: 'SQL Query Practice Workbook with 120 Relational Exercises',
    subject: 'Database Systems',
    category: 'Practice Materials',
    fileSize: '5.4 MB',
    resourceType: 'Practice Material',
    format: 'PDF Workbook',
    faculty: 'Dr. A. Meenakshi, Head of Database Systems',
    durationOrPages: '120 Practice Problems',
    description: '120 real-world practice queries from basic SELECT statements to multi-table joins, subqueries, aggregations, window ranking, and query tuning.',
    downloadUrl: '/assets/sample-sql-practice.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS PRACTICE WORKBOOK: 120 SQL EXERCISES ===
Author: Dr. A. Meenakshi

DATABASE SCHEMA:
Employees(emp_id, emp_name, dept_id, salary, hire_date, manager_id)
Departments(dept_id, dept_name, location)
Projects(project_id, project_name, budget)
Assignments(emp_id, project_id, hours_worked)

EXERCISE 1: Find the 3rd highest salary without using LIMIT or OFFSET keywords.
Solution:
SELECT MIN(salary) FROM (
  SELECT DISTINCT salary FROM Employees ORDER BY salary DESC
) WHERE ROWNUM <= 3;

EXERCISE 2: List departments where average salary exceeds the company-wide average salary.
Solution:
SELECT d.dept_name, AVG(e.salary) as avg_sal
FROM Departments d JOIN Employees e ON d.dept_id = e.dept_id
GROUP BY d.dept_id, d.dept_name
HAVING AVG(e.salary) > (SELECT AVG(salary) FROM Employees);`
  },

  // 8. Previous Question Papers
  {
    id: 'off-univ-papers',
    title: 'Anna University & Autonomous Colleges End-Semester Question Bank (2020-2025)',
    subject: 'Computer Science & IT',
    category: 'Previous Question Papers',
    fileSize: '11.2 MB',
    resourceType: 'Question Papers',
    format: 'PDF Archive',
    faculty: 'Academic Examination Board & Curriculum Cell',
    durationOrPages: '95 Pages / 10 Semesters',
    description: 'Official solved semester examination question papers with model answer keys, mark distributions, and examiner tips for B.E. / B.Tech CSE & IT degrees.',
    downloadUrl: '/assets/sample-univ-papers.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS QUESTION BANK: 5-YEAR UNIVERSITY PAPERS (2020-2025) ===
Compilation: Academic Examination Board

PAPER 1: CS8391 - DATA STRUCTURES (NOV/DEC 2024)
PART A (10 x 2 = 20 Marks):
1. What is an Abstract Data Type (ADT)? Give two examples.
2. Formulate the recurrence relation for Tower of Hanoi.
3. Compare singly linked list with doubly linked list.
4. Define balance factor in AVL tree.
5. What are the applications of Breadth First Search?
6. Write the prefix notation for the infix expression: (A + B) * (C - D).
7. What is hashing? Define collision resolution by chaining.
8. State the conditions under which Dijkstra's algorithm fails.
9. Differentiate internal sorting and external sorting.
10. Calculate the maximum number of nodes in a binary tree of height 5.

PART B (5 x 13 = 65 Marks):
11. (a) (i) Describe array implementation of Queue with overflow & underflow handling. [7 Marks]
        (ii) Evaluate the postfix expression 6 2 3 + - 3 8 2 / + * 2 ^ 3 + using stack. [6 Marks]
    OR
    (b) Construct an AVL tree by inserting the following elements: 21, 26, 30, 9, 4, 14, 28, 18, 15, 10, 2, 3, 7.`
  },
  {
    id: 'off-gate-papers',
    title: 'GATE Computer Science 10-Year Topic-Wise Solved Papers',
    subject: 'GATE CSE / Higher Studies',
    category: 'Previous Question Papers',
    fileSize: '19.4 MB',
    resourceType: 'Question Papers',
    format: 'PDF Solved Archive',
    faculty: 'ELARIS GATE & Competitive Exam Mentors',
    durationOrPages: '140 Solved Problems',
    description: '10 years of GATE CSE examination questions categorized by topic: Discrete Math, Theory of Computation, Compilers, OS, DBMS, Networks, and Algorithms.',
    downloadUrl: '/assets/sample-gate-papers.pdf',
    bplEligibleOnly: true,
    contentPayload: `=== ELARIS GATE CSE 10-YEAR SOLVED QUESTION BANK ===
Editorial: ELARIS Higher Studies & Competitive Cell

SUBJECT: THEORY OF COMPUTATION
Question 1 (GATE CSE):
Consider the language L = {a^n b^n c^m d^m | n >= 1, m >= 1}. Which of the following is true?
(A) L is regular.
(B) L is context-free but not deterministic context-free.
(C) L is deterministic context-free.
(D) L is not context-free.
Answer: (C)
Explanation: We can construct a Deterministic Pushdown Automaton (DPDA). Push 'a' onto the stack; for every 'b', pop an 'a'. Once stack is empty of 'a's, push 'c's; for every 'd', pop a 'c'. Since the transitions are deterministic, L is DCFL.

SUBJECT: COMPUTER NETWORKS
Question 2 (GATE CSE):
An organization is granted the block 130.56.0.0/16. The administrator wants to create 1024 subnets. Find the subnet mask and number of usable host addresses per subnet.
Answer: Subnet Mask: 255.255.255.192 (/26); Usable hosts per subnet: 62.
Explanation: 1024 = 2^10 subnets. Add 10 bits to 16-bit prefix: /26. Remaining host bits: 32 - 26 = 6 bits. Usable hosts = 2^6 - 2 = 62.`
  }
];

async function seed() {
  try {
    const uri = process.env.MONGODB_URI;
    console.log('[SEED] Connecting to MongoDB...');
    await mongoose.connect(uri);
    console.log('[SEED] Connected successfully!');

    // First deduplicate: find any duplicate IDs in the collection
    const all = await OfflineResource.find();
    console.log(`[SEED] Existing records in DB: ${all.length}`);
    const seenIds = new Set();
    const toDeleteIds = [];
    for (const item of all) {
      if (seenIds.has(item.id)) {
        toDeleteIds.push(item._id);
      } else {
        seenIds.add(item.id);
      }
    }

    if (toDeleteIds.length > 0) {
      console.log(`[SEED] Removing ${toDeleteIds.length} duplicate records...`);
      await OfflineResource.deleteMany({ _id: { $in: toDeleteIds } });
    }

    // Upsert all genuine resources by unique 'id'
    for (const r of genuineResources) {
      await OfflineResource.findOneAndUpdate(
        { id: r.id },
        { $set: r },
        { upsert: true, new: true }
      );
      console.log(`[SEED] Upserted: [${r.category}] - ${r.title}`);
    }

    const finalCount = await OfflineResource.countDocuments();
    console.log(`[SEED] Final total unique resources in DB: ${finalCount}`);
    process.exit(0);
  } catch (err) {
    console.error('[SEED ERROR]:', err);
    process.exit(1);
  }
}

seed();

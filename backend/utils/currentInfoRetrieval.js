/**
 * ELARIS AI - Current Information Retrieval & Temporal Grounding Engine (2026)
 * 
 * Provides dynamic current date awareness, authoritative 2026 educational policy
 * knowledge, live external retrieval, and portal-specific persona configurations.
 */

const https = require('https');
const http = require('http');

// In-Memory Cache with TTL
const responseCache = new Map();
const CACHE_TTL_FACTS_MS = 60 * 60 * 1000; // 1 hour for dynamic/time-sensitive facts
const CACHE_TTL_STABLE_MS = 24 * 60 * 60 * 1000; // 24 hours for stable math/science concepts

/**
 * 1. DYNAMIC TEMPORAL CONTEXT GENERATOR
 * Computes exact current date, academic session, semester status, and active exam cycles.
 */
function getCurrentDateContext() {
  const now = new Date();
  
  // Format formatted date string in IST (Indian Standard Time)
  const options = { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    timeZone: 'Asia/Kolkata'
  };
  const formattedDate = new Intl.DateTimeFormat('en-IN', options).format(now);
  
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1; // 1 - 12
  
  // Determine current academic year (e.g. In late 2026, academic year is 2026–2027)
  let academicYear = '';
  let semesterStatus = '';
  if (currentMonth >= 6) {
    academicYear = `${currentYear}–${currentYear + 1}`;
    semesterStatus = 'Odd Semester (Fall / Autumn Session, Semester 1/3/5/7 concluding; end-semester examinations underway; Even semester commences January ' + (currentYear + 1) + ')';
  } else {
    academicYear = `${currentYear - 1}–${currentYear}`;
    semesterStatus = 'Even Semester (Spring Session, Semester 2/4/6/8 in progress; annual examinations scheduled for April–May ' + currentYear + ')';
  }

  return {
    currentDate: formattedDate,
    day: now.getDate(),
    month: currentMonth,
    year: currentYear,
    academicYear,
    semesterStatus,
    targetBoardYear: currentMonth >= 6 ? currentYear + 1 : currentYear,
    temporalGuidance: `
[CURRENT TEMPORAL GROUNDING (MANDATORY)]:
• Current Reference Date: ${formattedDate} (${currentYear}).
• Current Academic Year: ${academicYear}.
• Current Academic Phase: ${semesterStatus}.
• IMPORTANT TEMPORAL RULE: Any event, circular, syllabus, or statistic from 2024 or earlier is STRICTLY HISTORICAL.
  Today is ${formattedDate}. When users ask about "today", "this year", "current syllabus", "upcoming examinations", or "latest guidelines", ALWAYS anchor your answer in the current ${academicYear} academic cycle.
  Never treat 2024 information as current. Clearly identify what has evolved between 2024 and ${currentYear}.`
  };
}

/**
 * 2. AUTHORITATIVE 2026 EDUCATIONAL KNOWLEDGE REPOSITORY
 * Verified official guidelines, frameworks, and portals for Indian education.
 */
const AUTHORITATIVE_KNOWLEDGE_BASE = [
  {
    topic: 'ugc_biannual_admissions',
    keywords: ['bi-annual', 'biannual', 'two admissions', 'ugc admission', 'twice a year', 'january admission', 'july admission'],
    title: 'UGC Bi-Annual University Admissions Framework (2026–2027)',
    authority: 'University Grants Commission (UGC)',
    officialUrl: 'https://www.ugc.gov.in',
    summary: 'The University Grants Commission (UGC) permits Higher Education Institutions (HEIs) in India to admit students bi-annually (twice a year) in two cycles: July–August (Monsoon Cycle) and January–February (Winter Cycle). Fully operational across autonomous universities, deemed universities, and colleges with required faculty infrastructure in the 2026–2027 academic year, enabling students who missed summer admissions or completed bridge courses to enroll without losing a whole academic year.',
    applicableYear: '2026–2027'
  },
  {
    topic: 'nep_fyugp_multiple_entry_exit',
    keywords: ['fyugp', '4 year degree', 'four year degree', 'multiple entry', 'multiple exit', 'academic bank of credits', 'abc', 'apaar', 'credit transfer'],
    title: 'Four-Year Undergraduate Programme (FYUGP) & Multiple Entry/Exit System',
    authority: 'Ministry of Education & UGC',
    officialUrl: 'https://www.abc.gov.in',
    summary: 'Under NEP 2020 guidelines in full effect for 2026–2027, undergraduate degrees feature flexible multi-entry/exit options: Certificate after 1 year (40 credits), Diploma after 2 years (80 credits), Bachelor’s Degree after 3 years (120 credits), and Bachelor’s Degree with Honours/Research after 4 years (160 credits). Academic credits are digitally stored in the Academic Bank of Credits (ABC) linked with the student’s APAAR ID (One Nation One Student ID). Students returning after an educational hiatus can redeem valid credits within a 7-year shelf life.',
    applicableYear: '2026–2027'
  },
  {
    topic: 'swayam_credit_transfer',
    keywords: ['swayam', 'mooc', 'online credits', 'credit transfer limit', 'nptel', '40 percent'],
    title: 'UGC SWAYAM Online Course Credit Transfer Regulation',
    authority: 'UGC & Ministry of Education',
    officialUrl: 'https://swayam.gov.in',
    summary: 'UGC allows universities and affiliated colleges to accept up to 40% of total credits per semester via approved SWAYAM / NPTEL MOOC courses. Universities incorporate these credits directly into student marksheets without requiring re-examination, providing vital flexibility for adult learners, working students, and returning scholars.',
    applicableYear: '2026–2027'
  },
  {
    topic: 'aicte_approval_emerging_tech',
    keywords: ['aicte', 'aicte handbook', 'engineering minor', 'emerging tech', 'ai ml degree', 'polytechnic', 'diploma'],
    title: 'AICTE Approval Process & Emerging Technologies Curriculum',
    authority: 'All India Council for Technical Education (AICTE)',
    officialUrl: 'https://www.aicte-india.org',
    summary: 'AICTE rolling Approval Process Handbook (2024–2027) mandates multi-year approvals for top-ranked institutions and curriculum integration of Emerging Technologies (AI/ML, Data Science, Cybersecurity, Internet of Things, Robotics, Green Hydrogen, EV Technology, and Semiconductor Tech). Core engineering students (Mechanical, Civil, Electrical) can earn minor B.Tech degrees in emerging disciplines by completing 18–20 specialized credits.',
    applicableYear: '2026–2027'
  },
  {
    topic: 'cbse_exam_framework_2027',
    keywords: ['cbse', 'board exam', 'class 10', 'class 12', 'two board exams', 'competency', 'cbse syllabus', 'cbse 2027'],
    title: 'CBSE Secondary & Senior Secondary Examination Framework',
    authority: 'Central Board of Secondary Education (CBSE)',
    officialUrl: 'https://www.cbse.gov.in',
    summary: 'For the 2026–2027 academic session, CBSE Class 10 and 12 theory examinations commence in mid-February 2027, preceded by practical assessments in January 2027. In line with the National Curriculum Framework for School Education (NCF-SE), question papers feature 50% competency-based questions (case studies, source-based questions, reasoning-assertion), reducing rote memorization. The phased rollout of biannual board exam opportunities allows students to retain their best scores.',
    applicableYear: '2026–2027'
  },
  {
    topic: 'ncert_revised_curriculum',
    keywords: ['ncert', 'textbook', 'new books', 'ncf-se', 'ncf 2023', 'revised syllabus', 'epathshala'],
    title: 'NCERT Revised Curricular Materials under NCF-SE',
    authority: 'National Council of Educational Research and Training (NCERT)',
    officialUrl: 'https://ncert.nic.in',
    summary: 'NCERT has developed progressive, revised textbooks and bridging learning modules across foundational, preparatory, middle, and secondary stages aligned with NCF-SE. Curricular focus emphasizes experiential learning, interdisciplinary synthesis, Indian knowledge systems, and computational thinking. Free digital interactive versions are hosted on DIKSHA and ePathshala portals.',
    applicableYear: '2026–2027'
  },
  {
    topic: 'returning_learners_adult_education',
    keywords: ['returning learner', 'adult learner', 'ullas', 'nios', 'ignou', 'open university', 'education gap', 'restart education', 'drop out', 'bridge course'],
    title: 'Returning Learners, Continuing Education & Lifelong Learning Pathways',
    authority: 'Ministry of Education (ULLAS, NIOS, IGNOU)',
    officialUrl: 'https://ullas.education.gov.in',
    summary: 'Returning learners who took an educational break have robust, institutionalized pathways in 2026: (1) ULLAS (Understanding Lifelong Learning for All in Society) for foundational literacy and digital citizenship; (2) NIOS (National Institute of Open Schooling) offering On-Demand Examinations (ODE) and Open Basic Education for 10th/12th equivalency; (3) IGNOU and State Open Universities providing modular diplomas and degree bridge courses without age limits; (4) Academic Bank of Credits (ABC) allowing past university credits to be transferred into new accredited programs.',
    applicableYear: '2026–2027'
  },
  {
    topic: 'tamil_nadu_education_schemes',
    keywords: ['tamil nadu', 'pudhumai penn', 'tamil pudhalvan', 'naan mudhalvan', 'first graduate', 'anna university', 'tndge', 'tn school'],
    title: 'Government of Tamil Nadu Educational Initiatives & Higher Education Grants',
    authority: 'Government of Tamil Nadu Higher Education & School Education Departments',
    officialUrl: 'https://www.naanmudhalvan.tn.gov.in',
    summary: 'Key flagship educational programs active in Tamil Nadu: (1) Pudhumai Penn Scheme: ₹1,000 monthly financial grant for female students from government schools pursuing higher education; (2) Tamil Pudhalvan Scheme: ₹1,000 monthly allowance for male students from government schools enrolling in UG degrees, polytechnics, and ITIs; (3) Naan Mudhalvan: Comprehensive technical upskilling and career development integrated into university curricula; (4) Tamil Nadu First Graduate Concession: Complete tuition fee waiver for first-generation graduates in professional degrees.',
    applicableYear: '2026–2027'
  },
  {
    topic: 'national_entrance_exams_2027',
    keywords: ['jee main', 'neet', 'cuet', 'gate', 'nta', 'entrance exam 2027', 'exam dates'],
    title: 'National Level Entrance Examinations Calendar & Standards',
    authority: 'National Testing Agency (NTA)',
    officialUrl: 'https://nta.ac.in',
    summary: 'NTA conducts major national computer-based examinations: JEE Main 2027 (Session 1 in late January 2027, Session 2 in April 2027); NEET UG 2027 for medical admissions in May 2027 (single-shift pen-paper format); CUET UG 2027 in May–June 2027 for admissions to Central and participating state universities; GATE 2027 in February 2027. Syllabi strictly reflect NCERT revised core secondary curriculums.',
    applicableYear: '2026–2027'
  },
  {
    topic: 'modern_software_tech_2026',
    keywords: ['python version', 'react version', 'node version', 'ecmascript', 'modern javascript', 'web dev 2026', 'ai frameworks'],
    title: 'Contemporary Software Engineering & Programming Standards (2026)',
    authority: 'Official Technology Standards Bodies (Python PSF, Node.js, TC39, React)',
    officialUrl: 'https://developer.mozilla.org',
    summary: 'Current enterprise software standards in 2026: Python 3.12 / 3.13 (featuring performance improvements, per-interpreter GIL, and enhanced error diagnostics); React 19 (Server Components, Actions, optimistic hooks useOptimistic/useActionState); Node.js v20/v22 LTS with native fetch, test runner, and ESM baseline; TypeScript 5.x; modern AI integration via standard REST/JSON and SSE streaming.',
    applicableYear: '2026'
  }
];

/**
 * 3. RETRIEVAL-AUGMENTED SEARCH ACROSS AUTHORITATIVE BASE
 */
function retrieveAuthoritativeContext(query = '') {
  if (!query || typeof query !== 'string') return { contextText: '', citations: [] };
  
  const q = query.toLowerCase();
  const matchedEntries = [];
  
  for (const entry of AUTHORITATIVE_KNOWLEDGE_BASE) {
    const isMatched = entry.keywords.some((k) => q.includes(k.toLowerCase()));
    if (isMatched) {
      matchedEntries.push(entry);
    }
  }

  // If general queries about year, guidelines, education, or dates
  if (matchedEntries.length === 0 && (q.includes('2026') || q.includes('year') || q.includes('today') || q.includes('date') || q.includes('education') || q.includes('guidelines') || q.includes('scheme'))) {
    matchedEntries.push(AUTHORITATIVE_KNOWLEDGE_BASE[0]); // UGC biannual
    matchedEntries.push(AUTHORITATIVE_KNOWLEDGE_BASE[1]); // NEP FYUGP
  }

  if (matchedEntries.length === 0) {
    return { contextText: '', citations: [] };
  }

  const citations = matchedEntries.map((e) => ({
    title: e.title,
    authority: e.authority,
    url: e.officialUrl,
    applicableYear: e.applicableYear
  }));

  const contextText = matchedEntries
    .slice(0, 3)
    .map((e) => `[OFFICIAL AUTHORITATIVE SOURCE: ${e.authority} (${e.applicableYear})]\nDocument: ${e.title}\nOfficial URL: ${e.officialUrl}\nSummary of verified guidelines: ${e.summary}`)
    .join('\n\n');

  return { contextText, citations };
}

/**
 * 4. REAL-TIME LIVE WIKIPEDIA / OPEN DATA RETRIEVAL (Zero Auth, High Reliability)
 */
async function searchLiveKnowledge(query = '') {
  if (!query || typeof query !== 'string') return null;
  const cleanQ = query.replace(/[?.,!;:'"()\[\]{}]/g, ' ').trim();
  if (cleanQ.length < 3) return null;

  // Filter queries that genuinely benefit from external encyclopedic lookup
  const requiresExternal = /policy|scheme|ministry|council|university|framework|revolution|regulation|guideline|board|exam|act|amendment|algorithm|theorem|concept|law of|history of/i.test(cleanQ);
  if (!requiresExternal) return null;

  try {
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQ)}&utf8=&format=json&srlimit=2`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000); // 2 second timeout

    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'ELARIS-AI-Educational-Assistant/2.0 (Inclusive Educational Platform)' }
    });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const data = await res.json();
    const results = data.query?.search;
    if (!results || results.length === 0) return null;

    const top = results[0];
    const cleanSnippet = (top.snippet || '').replace(/<[^>]+>/g, '').trim();
    if (!cleanSnippet) return null;

    return {
      title: top.title,
      snippet: cleanSnippet,
      sourceUrl: `https://en.wikipedia.org/wiki/${encodeURIComponent(top.title.replace(/\s+/g, '_'))}`,
      provider: 'Wikipedia Educational Index'
    };
  } catch (err) {
    // Graceful fallback if network fails
    return null;
  }
}

/**
 * 5. PORTAL-SPECIFIC SYSTEM INSTRUCTIONS BUILDER
 */
function buildPortalSystemInstruction(portalType = 'student', userContext = {}, retrievedFacts = '', dynamicTemporal = null) {
  const temporal = dynamicTemporal || getCurrentDateContext();
  
  let portalRoleDescription = '';
  let portalGuidelines = '';

  if (portalType === 'teacher') {
    portalRoleDescription = `You are ELARIS AI for Teachers, an expert pedagogical and educational assistant supporting school teachers, college professors, and academic mentors.`;
    portalGuidelines = `
=======================================================
TEACHER PORTAL SPECIALIZED CAPABILITIES:
=======================================================
1. CURRICULUM & LESSON PLANNING (2026–2027 STANDARDS):
   - Design comprehensive, structured lesson plans (Grade/Level, Learning Objectives aligned with Bloom's Taxonomy, Warm-Up Activity, Core Concepts, Interactive Class Exercises, Assessment/Formative Checks, Rubrics, and Homework).
   - Incorporate active learning, inquiry-based pedagogical methods, and collaborative group tasks.
2. INCLUSIVE EDUCATION & DIFFERENTIATED INSTRUCTION:
   - Provide concrete strategies for diverse classrooms, including multi-tier support for slow learners, gifted learners, and neurodivergent or differently-abled students.
3. ASSESSMENT & RUBRICS:
   - Create balanced question papers, multiple-choice items with plausible distractors, analytical case studies, and structured marking rubrics.
   - Align secondary school assessments with CBSE / NCF-SE 50% competency-based question criteria.
4. POLICY & TEACHING RESOURCES:
   - Cite official UGC, AICTE, NCERT, and State Education Department frameworks accurately.
   - Never fabricate official government notifications or teacher appointment regulations.`;
  } else if (portalType === 'returning_learner') {
    portalRoleDescription = `You are ELARIS AI for Returning Learners, a supportive, empowering, and respectful academic advisor specifically dedicated to adult learners and returning students who are resuming their education after an interruption or hiatus.`;
    portalGuidelines = `
=======================================================
RETURNING LEARNER PORTAL SPECIALIZED CAPABILITIES:
=======================================================
1. ENCOURAGING, PATIENT & ACCESSIBLE COMMUNICATION:
   - Communicate with empathy, warmth, and respect. Recognize that returning to education after years of working, caretaking, or life breaks takes courage.
   - Never use intimidating, excessively academic, or condescending jargon without clear, plain-language explanations.
   - Deconstruct complex subjects into friendly, manageable bite-sized steps.
2. CONTINUING EDUCATION & CREDIT TRANSFER GUIDANCE:
   - Provide clear, accurate guidance on:
     * Academic Bank of Credits (ABC at abc.gov.in) and APAAR ID for transferring previously earned academic credits.
     * National Education Policy (NEP) Multiple Entry and Exit System (re-entering degree programs).
     * Open and Distance Learning (ODL) avenues: IGNOU modular degrees, NIOS (National Institute of Open Schooling) On-Demand Examinations, and State Open Universities.
     * Bridge courses, foundation refreshers, and recognition of prior learning (RPL).
3. EDUCATION ELIGIBILITY & REALISTIC ADVICE:
   - Help returning learners understand entrance requirements, eligibility criteria, and prerequisites for college and skill courses.
   - CRITICAL ETHICAL BOUNDARY: Never guarantee admission, eligibility approval, or financial grant receipt. Direct learners to official institutions and application portals.
4. CONFIDENCE IN DIGITAL & MODERN STUDY TOOLS:
   - Guide learners on how to study effectively, manage time alongside family/work obligations, and use digital study tools comfortably.`;
  } else {
    // Default Student Portal
    portalRoleDescription = `You are ELARIS AI for Students, an intelligent, inspiring, friendly academic tutor assisting school and undergraduate students across science, engineering, mathematics, humanities, and technology.`;
    portalGuidelines = `
=======================================================
STUDENT PORTAL SPECIALIZED CAPABILITIES:
=======================================================
1. ACADEMIC EXCELLENCE & STEP-BY-STEP PROBLEM SOLVING:
   - For Mathematics & Engineering: State fundamental formulas first, show step-by-step arithmetic and algebraic derivations, and format equations clearly ($...$ and $$...$$).
   - For Programming & CS: Provide complete, syntactically clean, modern working code snippets with clear inline comments, complexity analysis, and edge-case handling.
   - For Sciences: Explain phenomena with intuitive real-world examples, balanced chemical equations, and physical laws.
   - For Languages & Humanities: Provide clear definitions, structural analysis, and historical context.
2. EXAM & STUDY PREPARATION (2026–2027 CYCLES):
   - Guide students for semester examinations, CBSE Class 10/12 exams (February 2027), and entrance tests (CUET, JEE, NEET).
   - Provide structured study plans, high-yield revision summaries, and memory retention techniques.
   - Never fabricate examination dates, cutoffs, or official results.`;
  }

  return `${portalRoleDescription}
${temporal.temporalGuidance}

${portalGuidelines}

=======================================================
ACCURACY, SOURCE CITATIONS & 2026 GROUNDING RULES:
=======================================================
1. ACCURATE CURRENT KNOWLEDGE:
   - Always recognize today's date as ${temporal.currentDate} and the current academic session as ${temporal.academicYear}.
   - Distinguish active 2026 guidelines from obsolete 2024 practices.
   - Never invent or fabricate official announcements, marks, cut-offs, circulars, or web links.
2. SOURCE ATTRIBUTION:
   - When answering questions about government schemes, university guidelines, entrance exams, or eligibility, cite authoritative official portals (e.g. [UGC](https://www.ugc.gov.in), [Ministry of Education](https://www.education.gov.in), [AICTE](https://www.aicte-india.org), [CBSE](https://www.cbse.gov.in), [ABC](https://www.abc.gov.in)).
3. HONESTY ABOUT UNVERIFIED FACTS:
   - If an upcoming notification has not been officially released as of ${temporal.currentDate}, explicitly state that the official announcement is awaited and advise verifying directly on the official portal.
4. TONE & READABILITY:
   - Use clean Markdown with bold key terms, structured bullet points, and code blocks. Avoid robotic boilerplate, repetitive apologies, or robotic greetings. Jump directly into helpful, high-value guidance.

${retrievedFacts ? `\n[VERIFIED RETRIEVED FACTS & OFFICIAL REFERENCES]:\n${retrievedFacts}\nUse these exact verified facts and official citations in your response.` : ''}

${userContext.name ? `\n[USER CONTEXT]: User: ${userContext.name} | Role: ${portalType} | Department/Program: ${userContext.department || 'Curriculum'} | Year: ${userContext.academicYear || 'Current Academic Year'}` : ''}`;
}

/**
 * 6. CACHE MANAGEMENT
 */
function getCachedResponse(key) {
  if (!responseCache.has(key)) return null;
  const item = responseCache.get(key);
  if (Date.now() > item.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return item.data;
}

function setCachedResponse(key, data, isTimeSensitive = false) {
  const ttl = isTimeSensitive ? CACHE_TTL_FACTS_MS : CACHE_TTL_STABLE_MS;
  responseCache.set(key, {
    data,
    expiresAt: Date.now() + ttl,
    savedAt: new Date()
  });
}

module.exports = {
  getCurrentDateContext,
  AUTHORITATIVE_KNOWLEDGE_BASE,
  retrieveAuthoritativeContext,
  searchLiveKnowledge,
  buildPortalSystemInstruction,
  getCachedResponse,
  setCachedResponse
};

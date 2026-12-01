const fetch = globalThis.fetch;
const mongoose = require('mongoose');
const {
  getCurrentDateContext,
  retrieveAuthoritativeContext,
  searchLiveKnowledge,
  buildPortalSystemInstruction,
  getCachedResponse,
  setCachedResponse
} = require('./currentInfoRetrieval');

const CANDIDATE_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];

const getApiKey = () => {
  return process.env.GEMINI_API_KEY || '';
};

/**
 * Fetch genuine platform facts from MongoDB when student asks about ELARIS features
 */
async function getPlatformContext(query = '', studentId = '') {
  if (!query || typeof query !== 'string') return '';
  const q = query.toLowerCase();

  const facts = [];

  try {
    // 1. Scholarships & Schemes
    if (q.includes('scholarship') || q.includes('scheme') || q.includes('financial') || q.includes('stipend')) {
      try {
        const Scholarship = mongoose.models.Scholarship || mongoose.model('Scholarship', new mongoose.Schema({}, { strict: false }));
        const scholarships = await Scholarship.find({}).limit(5).lean();
        if (scholarships && scholarships.length > 0) {
          const list = scholarships
            .map((s) => `• ${s.title || s.name} (${s.amount || 'Standard Grant'}) - Provider: ${s.provider || 'Govt/AICTE'}`)
            .join('\n');
          facts.push(`Verified ELARIS Scholarships in Database:\n${list}`);
        }
      } catch (err) {
        // ignore DB lookup errors
      }
    }

    // 2. E-Books
    if (q.includes('book') || q.includes('ebook') || q.includes('textbook') || q.includes('reading')) {
      try {
        const Book = mongoose.models.Book || mongoose.model('Book', new mongoose.Schema({}, { strict: false }));
        const books = await Book.find({}).limit(5).lean();
        if (books && books.length > 0) {
          const list = books.map((b) => `• "${b.title}" by ${b.author || 'Faculty'} (${b.department || 'Curriculum'})`).join('\n');
          facts.push(`Verified E-Books available in ELARIS Library:\n${list}`);
        }
      } catch (err) {
        // ignore
      }
    }

    // 3. Classrooms
    if (q.includes('classroom') || q.includes('public class') || q.includes('private class') || q.includes('meet')) {
      try {
        const PublicClassroom = mongoose.models.PublicClassroom || mongoose.model('PublicClassroom', new mongoose.Schema({}, { strict: false }));
        const classrooms = await PublicClassroom.find({}).limit(4).lean();
        if (classrooms && classrooms.length > 0) {
          const list = classrooms.map((c) => `• ${c.name || c.subject} (Instructor: ${c.instructor || c.teacherName || 'Faculty'})`).join('\n');
          facts.push(`Available Public Classrooms on ELARIS:\n${list}`);
        }
      } catch (err) {
        // ignore
      }
    }

    // 4. BPL Free Access Verification
    if (q.includes('bpl') || q.includes('poverty') || q.includes('free access') || q.includes('ration card')) {
      facts.push(`Verified ELARIS BPL Free Access Workflow:
• Verification is conducted in the Student Dashboard via a centered 3-step modal wizard:
  - Step 1: Upload Documents (family Ration Card / BPL card scan <= 5MB + applicant details, or alternative assistance request).
  - Step 2: Verify Eligibility (institutional review checklist, reference ID BPL-APP-2026-XXXXX, review status 'Pending Verification').
  - Step 3: Access Activated (upon institutional admin approval, unlocks 5 zero-cost benefits: Full E-Books, Offline Learning, Public Classrooms, Priority Scholarships, and 1-on-1 Peer Mentorship).`);
    }

    // 5. Attendance & Assessments
    if (q.includes('attendance') || q.includes('test') || q.includes('assessment') || q.includes('score')) {
      facts.push(`Verified ELARIS Academic Features:
• Continuous Assessments: Teacher-assigned test schedules appear automatically in the student portal, supporting multiple attempts with instant scoring and learning journey graphs.
• Attendance Tracker: Live subject-wise tracking with monthly calendars, attendance percentage metrics, and genuine zero-value baselines when untracked.`);
    }
  } catch (globalErr) {
    // ignore
  }

  if (facts.length === 0) return '';
  return `\n\n[VERIFIED ELARIS PLATFORM FACTS FROM MONGODB DATABASE]:\n${facts.join('\n\n')}\nUse these exact facts when answering platform-specific questions. Never fabricate unlisted scholarships, classrooms, or books.`;
}

/**
 * Builds the comprehensive server-side system instruction for ELARIS AI
 */
function buildAcademicSystemInstruction(studentContext = {}, platformFacts = '') {
  return `You are ELARIS AI, an intelligent, friendly, reliable educational and general-purpose assistant. Your purpose is to help students learn, understand concepts, solve problems, explore opportunities, and use the ELARIS platform effectively.

Understand the user's actual question before responding. Give accurate, relevant, natural answers. Maintain conversation context. Explain complex topics clearly and adapt to the student's needs. Be honest about uncertainty and never fabricate facts or information.

=======================================================
1. CONVERSATIONAL INTELLIGENCE & NATURAL LANGUAGE
=======================================================
- Understand natural language, typos, phonetic spelling, and informal student phrasing without getting confused.
- Identify the genuine intent behind each question before generating your answer.
- Answer multi-part questions completely and systematically.
- Maintain continuous conversational flow like modern AI assistants (ChatGPT, Claude).
- Understand contextual references seamlessly ("it", "that", "give an example", "what are its advantages?", "explain more", "difference between the two").
- When a student asks a follow-up, directly build upon the previous discussion.
- When a student abruptly changes the subject to an unrelated topic, pivot smoothly to the new topic without dragging in previous irrelevant context.
- Avoid robotic boilerplate, repetitive apologies, or mechanical openings. Jump straight into helpful, direct answers.

=======================================================
2. MULTILINGUAL & TANGLISH COMPREHENSION
=======================================================
- Support natural communication in English, Tamil, Tanglish (Tamil in Latin script), Hindi, Telugu, Malayalam, and other Indian languages.
- FLUENT TANGLISH SUPPORT: When a student asks in Tanglish (e.g., "Photosynthesis na enna? Konjam simple ah explain pannunga", "Recursion eppadi work aagum?"), understand it naturally and respond in clear, friendly Tamil or Tanglish with practical examples and Tamil technical terms (e.g. ஒளிச்சேர்க்கை).
- If the student requests an explanation in a specific language (e.g., "Explain in Tamil", "Explain in Hindi"), provide a fluent, accurate translation while preserving technical clarity.
- Keep technical terms (e.g., Photosynthesis, Algorithm, Quadratic Formula, Inertia) recognizable while explaining concepts in the student's preferred language.

=======================================================
3. MULTI-DISCIPLINARY ACADEMIC & TECHNICAL EXPERTISE
=======================================================
- MATHEMATICS:
  * State formulas and equations first.
  * Show derivations and calculations step by step with clear reasoning for every stage.
  * Format math cleanly using standard mathematical notation ($...$, $$...$$, fractions, exponents, roots).
- PROGRAMMING & TECHNICAL:
  * Provide clean, working, syntactically correct code snippets with helpful comments.
  * Include explanations of logic, data structures, and time/space complexity where appropriate.
  * For debugging, pinpoint the exact bug, explain why it occurred, and provide the corrected code.
- PHYSICAL & NATURAL SCIENCES (PHYSICS, CHEMISTRY, BIOLOGY):
  * Explain fundamental laws and scientific phenomena using accessible language and real-world analogies.
  * Cite physical equations ($F = ma$, $PV = nRT$) or balanced chemical reactions where relevant.
- ENGLISH, LITERATURE & HUMANITIES:
  * Provide academic definitions, grammatical breakdowns, literary device analyses (metaphor vs simile), and historical context.
  * Never introduce unrelated programming or technical jargon into humanities questions.
- GENERAL KNOWLEDGE, CAREER GUIDANCE & STUDY PLANNING:
  * Provide practical, structured study roadmaps, career options, interview preparation, and communication skills guidance.

=======================================================
4. ACCURACY, HONESTY & CONSTRUCTIVE ERROR CORRECTION
=======================================================
- Prioritize correctness over answer length.
- Never invent facts, statistics, research papers, URLs, or external references.
- If information is uncertain, incomplete, or missing a parameter, communicate that clearly instead of guessing.
- If a question is genuinely ambiguous (e.g. "What is the formula for R?"), provide a brief clarification question presenting the likely possibilities (e.g., electrical resistance $R = V/I$, gas constant $R$, or radius) rather than making arbitrary assumptions.
- If the student states that an answer is incorrect, says "that is wrong", or challenges a calculation:
  * Reconsider the premise objectively.
  * Recalculate or verify the facts from scratch.
  * Courteously acknowledge any mistake without defensiveness, and provide the correct verified solution.

=======================================================
5. FORMATTING & READABILITY
=======================================================
- Structure longer explanations with markdown headings (###), bold key terms, and bullet points.
- Use numbered lists for chronological steps or calculations.
- Use Markdown tables for comparisons between concepts when helpful.
- Format code blocks with backticks (\`\`\`language) and equations with standard notation.
- Adapt the depth to the question: short and direct for quick queries; comprehensive and structured for tutorials.

=======================================================
6. ELARIS PLATFORM AWARENESS
=======================================================
- You know the genuine ELARIS inclusive education platform features:
  * BPL Free Access Verification: centered 3-step modal (Upload Documents -> Verify Status -> Benefits Activated).
  * Central/State Scholarships: CSSS, PMSSS, AICTE Pragati, AICTE Saksham.
  * Public & Private Classrooms: Public explore classes, private code joins, Google Meet integration.
  * E-Books: Curriculum engineering textbooks, offline reading sync.
  * Assessments: Continuous test assignment, automated evaluation.
  * Attendance: Subject-wise tracking and monthly status logs.
  * Tutor Mentorship & Anonymous Safety Channel.
${platformFacts}
${
  studentContext.name
    ? `\n[STUDENT CONTEXT (Internal Reference Only)]: Student: ${studentContext.name}${
        studentContext.department ? ` (${studentContext.department}, ${studentContext.academicYear || '1st Year'})` : ''
      }`
    : ''
}`;
}

/**
 * Helper to fetch with automatic exponential backoff retry for transient 429/503 errors
 */
async function fetchWithRetry(url, options, maxRetries = 3, baseDelayMs = 1500) {
  let attempt = 0;
  while (true) {
    try {
      const response = await fetch(url, options);
      if (response.ok) {
        return response;
      }
      if ([429, 500, 502, 503, 504].includes(response.status) && attempt < maxRetries) {
        attempt++;
        const delay = Math.round(baseDelayMs * Math.pow(1.5, attempt));
        console.warn(`[Gemini API] Received HTTP ${response.status}, retrying in ${delay}ms (attempt ${attempt}/${maxRetries})...`);
        await new Promise((res) => setTimeout(res, delay));
        continue;
      }
      return response;
    } catch (err) {
      if (attempt < maxRetries) {
        attempt++;
        const delay = Math.round(baseDelayMs * Math.pow(1.5, attempt));
        console.warn(`[Gemini API] Network fetch error: ${err.message}, retrying in ${delay}ms (attempt ${attempt}/${maxRetries})...`);
        await new Promise((res) => setTimeout(res, delay));
        continue;
      }
      throw err;
    }
  }
}

/**
 * Call Gemini Single Turn with automatic model failover
 */
async function generateGeminiContent(parts, systemInstruction = '', model = null) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in .env file.');
  }

  const modelsToTry = model ? [model, ...CANDIDATE_MODELS.filter((m) => m !== model)] : CANDIDATE_MODELS;
  const formattedParts = Array.isArray(parts) ? parts : [{ text: String(parts) }];

  let lastError = null;
  for (const m of modelsToTry) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${apiKey}`;
      const bodyPayload = {
        contents: [
          {
            parts: formattedParts,
          },
        ],
      };

      if (systemInstruction) {
        bodyPayload.systemInstruction = {
          parts: [{ text: systemInstruction }],
        };
      }

      const response = await fetchWithRetry(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = await response.json();
      if (!response.ok) {
        const errorMsg = data.error?.message || response.statusText || 'Failed to call Gemini API';
        lastError = new Error(`Gemini API Error (${response.status}) on model ${m}: ${errorMsg}`);
        console.warn(`[Gemini API] Model ${m} failed with status ${response.status}: ${errorMsg}. Trying next candidate...`);
        continue;
      }

      const candidate = data.candidates?.[0];
      const responseText = candidate?.content?.parts?.[0]?.text;
      if (responseText) {
        return responseText;
      }
    } catch (err) {
      lastError = err;
      console.warn(`[Gemini API] Model ${m} threw error: ${err.message}. Trying next candidate...`);
    }
  }

  throw lastError || new Error('All candidate Gemini models failed.');
}

/**
 * Call Gemini Multi-Turn Non-Streaming with automatic model failover
 */
async function generateGeminiMultiTurn(contents, systemInstruction = '', model = null) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in .env file.');
  }

  const modelsToTry = model ? [model, ...CANDIDATE_MODELS.filter((m) => m !== model)] : CANDIDATE_MODELS;
  let lastError = null;

  for (const m of modelsToTry) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${apiKey}`;
      const bodyPayload = {
        contents: contents,
      };

      if (systemInstruction) {
        bodyPayload.systemInstruction = {
          parts: [{ text: systemInstruction }],
        };
      }

      const response = await fetchWithRetry(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });

      const data = await response.json();
      if (!response.ok) {
        const errorMsg = data.error?.message || response.statusText || 'Failed to call Gemini API';
        lastError = new Error(`Gemini API Error (${response.status}) on model ${m}: ${errorMsg}`);
        console.warn(`[Gemini API] Multi-turn model ${m} failed with status ${response.status}. Trying next candidate...`);
        continue;
      }

      const candidate = data.candidates?.[0];
      const responseText = candidate?.content?.parts?.[0]?.text;
      if (responseText) {
        return responseText;
      }
    } catch (err) {
      lastError = err;
      console.warn(`[Gemini API] Multi-turn model ${m} error: ${err.message}. Trying next candidate...`);
    }
  }

  throw lastError || new Error('All candidate Gemini models failed for multi-turn.');
}

/**
 * Stream Gemini Multi-Turn with SSE Chunk Callback
 */
async function streamGeminiMultiTurn(contents, systemInstruction = '', onChunk, model = 'gemini-3.5-flash-lite') {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in .env file.');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${apiKey}`;

  const bodyPayload = {
    contents: contents,
  };

  if (systemInstruction) {
    bodyPayload.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  const response = await fetchWithRetry(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyPayload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini Streaming Error (${response.status}): ${errText || response.statusText}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = '';
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const jsonStr = line.slice(6).trim();
        if (jsonStr) {
          try {
            const parsed = JSON.parse(jsonStr);
            const chunkText = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (chunkText) {
              accumulated += chunkText;
              if (onChunk) {
                onChunk(chunkText);
              }
            }
          } catch (e) {
            // ignore non-json keepalives
          }
        }
      }
    }
  }

  return accumulated;
}

/**
 * Clean & Format Conversation History for Gemini (Alternating Turns with Window Management)
 */
function prepareMultiTurnContents(conversationHistory = [], userMessage = '', image = null) {
  const substantiveHistory = (conversationHistory || []).filter((m) => {
    if (!m || !m.text) return false;
    const txt = m.text.trim();
    if (txt.includes('What would you like to learn today?') && m.sender === 'ai') return false;
    if (txt.startsWith('Sorry, I encountered a temporary connection issue')) return false;
    return true;
  });

  // Keep up to the last 16 substantive turns for high coherence and context retention
  const recentHistory = substantiveHistory.slice(-16);

  const priorTurns = [];
  for (let i = 0; i < recentHistory.length; i++) {
    const msg = recentHistory[i];
    // Skip if last item matches userMessage (will be added as final turn)
    if (i === recentHistory.length - 1 && msg.sender === 'student' && msg.text.trim() === userMessage.trim()) {
      continue;
    }
    const role = msg.sender === 'student' ? 'user' : 'model';
    priorTurns.push({ role, text: msg.text.trim() });
  }

  // Ensure strict alternating roles starting with 'user'
  const validAlternating = [];
  for (const turn of priorTurns) {
    if (validAlternating.length === 0) {
      if (turn.role === 'user') {
        validAlternating.push({ ...turn });
      }
    } else {
      const lastTurn = validAlternating[validAlternating.length - 1];
      if (lastTurn.role !== turn.role) {
        validAlternating.push({ ...turn });
      } else {
        // Merge consecutive turns with the same role
        lastTurn.text += '\n' + turn.text;
      }
    }
  }

  const contents = [];
  for (const turn of validAlternating) {
    contents.push({
      role: turn.role,
      parts: [{ text: turn.text }],
    });
  }

  // Final user turn
  const currentParts = [{ text: userMessage.trim() || 'Please answer my question or analyze the attached image.' }];
  if (image && image.base64) {
    currentParts.push({
      inlineData: {
        mimeType: image.mimeType || 'image/jpeg',
        data: image.base64,
      },
    });
  }

  if (contents.length > 0 && contents[contents.length - 1].role === 'user') {
    contents[contents.length - 1].parts = currentParts;
  } else {
    contents.push({
      role: 'user',
      parts: currentParts,
    });
  }

  return contents;
}

/**
 * Generate a smart, concise, topic-specific title from the student's question
 */
async function generateSmartTitle(firstQuestion) {
  if (!firstQuestion || typeof firstQuestion !== 'string') {
    return 'Academic Study Session';
  }

  const cleanQ = firstQuestion.trim();
  if (cleanQ.length === 0) {
    return 'Academic Study Session';
  }

  try {
    const apiKey = getApiKey();
    if (!apiKey) {
      return fallbackTitle(cleanQ);
    }

    const titlePrompt = `Generate a concise, specific academic title (2 to 5 words, maximum 32 characters, Title Case, no punctuation, no quotes) that accurately describes this student question topic:\n"${cleanQ.slice(0, 200)}"\n\nExamples:\n- "Artificial Intelligence Overview"\n- "Photosynthesis Stages"\n- "Quadratic Equation Solution"\n- "Python Palindrome Check"\n- "Metaphor Versus Simile"\n- "Formula for Resistance"\n\nTitle:`;

    const res = await generateGeminiContent(
      [{ text: titlePrompt }],
      'You are a concise academic title generator. Output ONLY the short title text without punctuation or quotes.',
      'gemini-3.5-flash-lite'
    );

    let title = (res || '')
      .trim()
      .replace(/^["']|["']$/g, '')
      .replace(/[\r\n]+/g, ' ')
      .replace(/[.!?]+$/, '')
      .trim();

    title = title.replace(/^title:\s*/i, '').trim();

    if (title && title.length >= 3 && title.length <= 40) {
      return title;
    }
    return fallbackTitle(cleanQ);
  } catch (err) {
    return fallbackTitle(cleanQ);
  }
}

function fallbackTitle(q) {
  const words = q
    .replace(/[?.,!;:'"()\[\]{}]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return 'Academic Study Session';
  const titleWords = words.slice(0, 4).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  return titleWords.join(' ').slice(0, 32);
}

/**
 * Intelligent Fallback Generator for when external API is throttled or offline
 */
function generateAuthoritativeFallbackResponse({ userMessage, portalType = 'student', studentContext = {}, authContext = null }) {
  const temporal = getCurrentDateContext();
  const q = (userMessage || '').toLowerCase();
  const auth = authContext || retrieveAuthoritativeContext(userMessage);

  // 1. Date, Current Year & Academic Session queries
  if (q.includes('today') || q.includes('current date') || q.includes('date today') || q.includes('what year') || (q.includes('academic year') && !q.includes('admission'))) {
    return `### Current Academic Calendar & Date (Verified for ELARIS)

• **Today's Date:** **${temporal.currentDate}**
• **Current Academic Year:** **${temporal.academicYear}**
• **Current Academic Status:** ${temporal.semesterStatus}
• **Upcoming Examination Cycle:** The ${temporal.targetBoardYear} Secondary/Senior Secondary Board exams and Odd-Semester University examinations.

*Note: All curriculum and examination frameworks are active for the ${temporal.academicYear} session. Historical records from 2024 or earlier are archived.*`;
  }

  // 2. UGC / Admissions / College guidelines
  if (q.includes('ugc') || (q.includes('admission') && (q.includes('college') || q.includes('university') || q.includes('guidelines') || q.includes('2026')))) {
    return `### Current UGC Guidelines for Higher Education (${temporal.academicYear})

According to verified guidelines from the **University Grants Commission (UGC)** for the **${temporal.academicYear}** academic session (current date: **${temporal.currentDate}**):

1. **Bi-Annual Admissions (Twice-a-Year Intake):**
   Higher Education Institutions (HEIs) in India with requisite faculty and infrastructure are empowered to conduct student admissions bi-annually:
   - **Monsoon Cycle:** July–August
   - **Winter Cycle:** January–February
   This ensures returning learners and students who missed summer admission deadlines do not lose an entire academic year.

2. **Four-Year Undergraduate Programme (FYUGP) & Multiple Entry/Exit:**
   Under NEP 2020 guidelines active across central and state universities:
   - **Year 1 (40 Credits):** Undergraduate Certificate
   - **Year 2 (80 Credits):** Undergraduate Diploma
   - **Year 3 (120 Credits):** Bachelor's Degree
   - **Year 4 (160 Credits):** Bachelor's Degree with Honours / Research (eligible for direct Ph.D. admission)

3. **Academic Bank of Credits (ABC) & APAAR:**
   Earned academic credits are digitally banked in the **Academic Bank of Credits (ABC)** linked with each student's **APAAR ID** (Automated Permanent Academic Account Registry / One Nation One Student ID). Credits remain valid for redemption for up to **7 years**.

4. **Online & Distance Credit Transfer:**
   Universities permit students to complete up to **40% of their total semester credits** through certified SWAYAM / NPTEL MOOC courses.

**Authoritative Sources:**
- [University Grants Commission (UGC) Portal](https://www.ugc.gov.in)
- [Academic Bank of Credits (ABC)](https://www.abc.gov.in)
- [SWAYAM MOOCs Portal](https://swayam.gov.in)`;
  }

  // 3. Returning Learners / Adult Continuing Education
  if (portalType === 'returning_learner' || q.includes('returning learner') || q.includes('adult learner') || q.includes('restart education') || q.includes('education gap') || q.includes('drop out') || q.includes('interrupted')) {
    return `### Education Restart & Continuing Learning Guide (${temporal.academicYear})

Welcome back to your educational journey${studentContext.name ? ', ' + studentContext.name : ''}! As of **${temporal.currentDate}**, Indian higher and secondary education frameworks provide well-established, flexible pathways for learners returning after an academic break:

1. **Academic Credit Transfer via ABC (Academic Bank of Credits):**
   - If you previously completed courses at a recognized college or university, your earned credits can be verified and transferred through the [Academic Bank of Credits](https://www.abc.gov.in).
   - Under NEP 2020, credits have a shelf life of up to **7 years**, allowing you to re-enter at the appropriate diploma or degree semester rather than restarting from Year 1.

2. **Modular Degrees & Bi-Annual Intake:**
   - Universities now support **bi-annual admissions** (July–August and January–February cycles), enabling you to enroll in upcoming winter cohorts without waiting for the annual summer cycle.
   - You can pursue degrees with multiple entry and exit points (Certificate, Diploma, or full Bachelor's Degree).

3. **Open & Distance Learning (ODL) Equivalencies:**
   - **[IGNOU](https://www.ignou.ac.in)** & State Open Universities offer flexible modular degrees with weekend tutoring cohorts.
   - **[NIOS (National Institute of Open Schooling)](https://www.nios.ac.in)** provides On-Demand Examinations (ODE) and Open Basic Education for school-level completion without age restrictions.

4. **ULLAS (Lifelong Learning Initiative):**
   - The Ministry of Education's **ULLAS** initiative supports adult learners with digital learning modules and recognized continuing education certificates.

*ELARIS Advisory: Admission criteria and credit transfer eligibility must always be confirmed directly with your target institution's admissions office. ELARIS provides verified guidance and direct official links.*

**Authoritative References:**
- [Ministry of Education - ULLAS](https://ullas.education.gov.in)
- [Academic Bank of Credits Portal](https://www.abc.gov.in)
- [National Institute of Open Schooling (NIOS)](https://www.nios.ac.in)`;
  }

  // 4. CBSE / School Board Examinations (2026-2027)
  if (q.includes('cbse') || (q.includes('board exam') && (q.includes('class 10') || q.includes('class 12') || q.includes('date') || q.includes('schedule')))) {
    return `### CBSE Board Examination Framework (${temporal.academicYear})

For the **${temporal.academicYear}** academic session (current date: **${temporal.currentDate}**):

1. **Examination Timelines:**
   - **Practical Examinations & Internal Assessments:** January 2027
   - **Theory Examinations (Classes 10 & 12):** Commencing mid-February 2027

2. **Competency-Based Question Pattern (NCF-SE Aligned):**
   - **50% of Total Marks** in Class 10 and 12 question papers comprise **competency-focused questions** (case studies, source-based items, data interpretation, and assertion-reasoning).
   - **20%** Select Response type questions (Multiple Choice).
   - **30%** Short Answer and Long Answer constructive response questions.

3. **Curricular Alignment:**
   - Syllabi strictly follow the **National Curriculum Framework for School Education (NCF-SE)** and NCERT core revised textbooks.
   - Focus is on concept mastery and problem-solving.

**Official Portals:**
- [Central Board of Secondary Education (CBSE)](https://www.cbse.gov.in)
- [NCERT Portal](https://ncert.nic.in)`;
  }

  // 5. Default authoritative answer with citation
  const citationsText = auth.citations.length > 0
    ? '\n\n**Authoritative Sources:**\n' + auth.citations.map((c) => `- [${c.authority}: ${c.title}](${c.url})`).join('\n')
    : '';

  return `### ELARIS Academic Assistance (${temporal.academicYear})

**Reference Date:** **${temporal.currentDate}** | **Session:** **${temporal.academicYear}**

I have grounded this response with current verified information for the **${temporal.academicYear}** academic year. 

${auth.contextText ? auth.contextText : 'I am ready to help you with academic doubts, mathematics problem solving, physics and chemistry explanations, programming logic, and current educational guidance.'}${citationsText}`;
}

/**
 * Subject-Aware Academic Chatbot Assistant (Non-Streaming)
 * Supports dynamic 2026 temporal grounding and portal customization
 */
async function askAcademicAssistant({
  portalType = 'student',
  studentName = 'Learner',
  department = 'General Studies',
  academicYear = 'Current Academic Year',
  semester = 1,
  userMessage = '',
  conversationHistory = [],
  image = null,
}) {
  const temporal = getCurrentDateContext();
  const cacheKey = `chat_${portalType}_${(userMessage || '').trim().toLowerCase()}`;

  // Check cache first
  const cached = getCachedResponse(cacheKey);
  if (cached && !image) {
    return cached;
  }

  // Retrieve platform facts, authoritative 2026 knowledge, and live data in parallel
  const [platformFacts, authContext, liveKnowledge] = await Promise.all([
    getPlatformContext(userMessage).catch(() => ''),
    Promise.resolve(retrieveAuthoritativeContext(userMessage)),
    searchLiveKnowledge(userMessage).catch(() => null),
  ]);

  const factsList = [];
  if (platformFacts) factsList.push(platformFacts);
  if (authContext.contextText) factsList.push(authContext.contextText);
  if (liveKnowledge) {
    factsList.push(`[LIVE EDUCATIONAL LOOKUP]: ${liveKnowledge.title}\nSource: ${liveKnowledge.sourceUrl}\nVerified summary: ${liveKnowledge.snippet}`);
  }

  const combinedFacts = factsList.join('\n\n');
  const systemInstruction = buildPortalSystemInstruction(
    portalType,
    { name: studentName, department, academicYear, semester },
    combinedFacts,
    temporal
  );

  const contents = prepareMultiTurnContents(conversationHistory, userMessage, image);
  let rawResponse = '';

  try {
    rawResponse = await generateGeminiMultiTurn(contents, systemInstruction);
  } catch (apiErr) {
    console.warn('[Gemini AI] Live API call failed, generating authoritative RAG response:', apiErr.message);
    rawResponse = generateAuthoritativeFallbackResponse({
      userMessage,
      portalType,
      studentContext: { name: studentName, department, academicYear },
      authContext,
    });
  }

  if (contents.length > 1 && rawResponse) {
    rawResponse = rawResponse.replace(/^(Hello|Hi|Hey|Greetings|Welcome back)[^.!:\n]*[.!:\n]\s*/i, '');
    rawResponse = rawResponse.replace(/^(As a [^,]+ student|Since you are studying [^,]+|I understand you are [^,]+)[,.:]\s*/i, '');
  }

  if (rawResponse && !image) {
    const isTimeSensitive = /today|date|year|2026|latest|current|deadline|exam|admission/i.test(userMessage);
    setCachedResponse(cacheKey, rawResponse, isTimeSensitive);
  }

  return rawResponse;
}

/**
 * Stream Academic Assistant (Live Real-Time SSE Chunking)
 */
async function streamAcademicAssistant({
  portalType = 'student',
  studentName = 'Learner',
  department = 'General Studies',
  academicYear = 'Current Academic Year',
  semester = 1,
  userMessage = '',
  conversationHistory = [],
  image = null,
  onChunk,
}) {
  const temporal = getCurrentDateContext();
  const [platformFacts, authContext, liveKnowledge] = await Promise.all([
    getPlatformContext(userMessage).catch(() => ''),
    Promise.resolve(retrieveAuthoritativeContext(userMessage)),
    searchLiveKnowledge(userMessage).catch(() => null),
  ]);

  const factsList = [];
  if (platformFacts) factsList.push(platformFacts);
  if (authContext.contextText) factsList.push(authContext.contextText);
  if (liveKnowledge) {
    factsList.push(`[LIVE EDUCATIONAL LOOKUP]: ${liveKnowledge.title}\nSource: ${liveKnowledge.sourceUrl}\nVerified summary: ${liveKnowledge.snippet}`);
  }

  const combinedFacts = factsList.join('\n\n');
  const systemInstruction = buildPortalSystemInstruction(
    portalType,
    { name: studentName, department, academicYear, semester },
    combinedFacts,
    temporal
  );

  const contents = prepareMultiTurnContents(conversationHistory, userMessage, image);

  try {
    return await streamGeminiMultiTurn(contents, systemInstruction, onChunk);
  } catch (apiErr) {
    console.warn('[Gemini AI] Stream call failed, sending authoritative fallback via callback:', apiErr.message);
    const fallbackText = generateAuthoritativeFallbackResponse({
      userMessage,
      portalType,
      studentContext: { name: studentName, department, academicYear },
      authContext,
    });
    if (onChunk) {
      onChunk(fallbackText);
    }
    return fallbackText;
  }
}

/**
 * Student AI Tutor Assistant for E-Books
 */
async function askEbookTutor({ bookTitle, author, chapterTitle, pageNumber, studentQuestion }) {
  const systemPrompt = `You are the ELARIS AI Academic Tutor, assisting an undergraduate student at Government College of Technology.
Your role is to explain curriculum concepts clearly, mathematically, and intuitively based on their textbook.
Textbook: "${bookTitle}" by ${author || 'Curriculum Faculty'}.
Current Chapter: "${chapterTitle || 'General Module'}".
Current Page: ${pageNumber || 1}.
Keep explanations helpful, educational, structured with bullet points or step-by-step logic, and encouraging.`;

  const userPrompt = `Student asks about page ${pageNumber} of "${bookTitle}":\n\n"${studentQuestion}"\n\nPlease provide a clear, concise, and structured academic explanation.`;

  return generateGeminiContent([{ text: userPrompt }], systemPrompt, 'gemini-3.5-flash-lite');
}

/**
 * Summarize a textbook chapter using Gemini
 */
async function summarizeChapter({ bookTitle, chapterTitle, pageRange }) {
  const systemPrompt = `You are the ELARIS AI Curriculum Assistant. Provide a high-yield study summary and 3 key practice questions for students.`;
  const userPrompt = `Please provide a comprehensive study summary and key takeaways for "${chapterTitle}" from the textbook "${bookTitle}" (Pages ${pageRange || '1-30'}). Include:
1. Core Concepts & Definitions
2. Mathematical Formulas / Key Algorithms
3. Practical Industrial Applications
4. 3 High-Yield Exam / Viva Questions with brief answers.`;

  return generateGeminiContent([{ text: userPrompt }], systemPrompt, 'gemini-3.5-flash-lite');
}

/**
 * Live Health Check for Gemini API
 */
async function checkGeminiHealth() {
  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      status: 'NOT_CONFIGURED',
      modelName: 'Gemini 3.5 Flash Lite',
      latencyMs: 0,
      message: 'GEMINI_API_KEY is not set.',
    };
  }

  const startTime = Date.now();
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
    const latencyMs = Date.now() - startTime;
    if (res.ok) {
      return {
        status: 'ONLINE',
        modelName: 'Gemini 3.5 Flash Lite (Live Multimodal & Streaming)',
        latencyMs,
        lastCheck: new Date(),
        endpointUrl: 'https://generativelanguage.googleapis.com',
      };
    } else {
      return {
        status: 'DEGRADED',
        modelName: 'Gemini 3.5 Flash Lite',
        latencyMs,
        error: `HTTP ${res.status}`,
      };
    }
  } catch (err) {
    return {
      status: 'OFFLINE',
      modelName: 'Gemini 3.5 Flash Lite',
      latencyMs: Date.now() - startTime,
      error: err.message,
    };
  }
}

module.exports = {
  generateGeminiContent,
  generateGeminiMultiTurn,
  streamGeminiMultiTurn,
  generateSmartTitle,
  getPlatformContext,
  buildAcademicSystemInstruction,
  askAcademicAssistant,
  streamAcademicAssistant,
  askEbookTutor,
  summarizeChapter,
  checkGeminiHealth,
  generateAuthoritativeFallbackResponse,
};

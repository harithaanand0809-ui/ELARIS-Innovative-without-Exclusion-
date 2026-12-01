const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });
const {
  getCurrentDateContext,
  retrieveAuthoritativeContext,
  searchLiveKnowledge,
  buildPortalSystemInstruction
} = require('../backend/utils/currentInfoRetrieval');

async function testTeacherAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  const question = "Please draft a structured lesson plan for Class 10 on 'Electric Current and Resistance' aligned with the current 2026 CBSE and NCF-SE competency assessment guidelines.";

  const temporal = getCurrentDateContext();
  const authContext = retrieveAuthoritativeContext(question);
  const liveKnowledge = await searchLiveKnowledge(question);

  let combinedFacts = [];
  if (authContext.contextText) combinedFacts.push(authContext.contextText);
  if (liveKnowledge) combinedFacts.push(`[LIVE REFERENCE]: ${liveKnowledge.title} - ${liveKnowledge.snippet}`);

  const systemInstruction = buildPortalSystemInstruction('teacher', { name: 'Prof. Anitha', department: 'Physics / Science' }, combinedFacts.join('\n\n'), temporal);

  console.log('Calling Gemini for Teacher...');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: question }] }],
      systemInstruction: { parts: [{ text: systemInstruction }] }
    })
  });

  const data = await res.json();
  if (res.ok) {
    console.log('\n--- Teacher AI Response ---');
    console.log(data.candidates?.[0]?.content?.parts?.[0]?.text?.slice(0, 1000));
  } else {
    console.log('Error:', data.error);
  }
}

testTeacherAI().catch(console.error);

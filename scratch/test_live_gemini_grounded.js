const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });
const {
  getCurrentDateContext,
  retrieveAuthoritativeContext,
  searchLiveKnowledge,
  buildPortalSystemInstruction
} = require('../backend/utils/currentInfoRetrieval');

async function testLiveGeminiWithGrounding() {
  const apiKey = process.env.GEMINI_API_KEY;
  const question = "What is today's date, what is the current academic year, and can you explain the UGC bi-annual admission policy in India?";

  const temporal = getCurrentDateContext();
  const authContext = retrieveAuthoritativeContext(question);
  const liveKnowledge = await searchLiveKnowledge(question);

  let combinedFacts = [];
  if (authContext.contextText) combinedFacts.push(authContext.contextText);
  if (liveKnowledge) combinedFacts.push(`[LIVE REFERENCE]: ${liveKnowledge.title} - ${liveKnowledge.snippet}`);

  const systemInstruction = buildPortalSystemInstruction('student', { name: 'Kavitha Sundar' }, combinedFacts.join('\n\n'), temporal);

  console.log('Calling Gemini with dynamic 2026 instruction...');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: question }] }],
      systemInstruction: { parts: [{ text: systemInstruction }] }
    })
  });

  console.log('Gemini status:', res.status);
  const data = await res.json();
  if (res.ok) {
    console.log('\n--- Gemini Generated Response ---');
    console.log(data.candidates?.[0]?.content?.parts?.[0]?.text);
  } else {
    console.log('Error:', data.error);
  }
}

testLiveGeminiWithGrounding().catch(console.error);

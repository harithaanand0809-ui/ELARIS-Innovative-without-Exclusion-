const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });
const {
  getCurrentDateContext,
  retrieveAuthoritativeContext,
  searchLiveKnowledge,
  buildPortalSystemInstruction
} = require('../backend/utils/currentInfoRetrieval');

async function testReturningLearner() {
  const apiKey = process.env.GEMINI_API_KEY;
  const question = "I dropped out of college 3 years ago. How can I resume my studies, transfer my past credits, and what are my options in 2026?";

  const temporal = getCurrentDateContext();
  const authContext = retrieveAuthoritativeContext(question);
  const liveKnowledge = await searchLiveKnowledge(question);

  let combinedFacts = [];
  if (authContext.contextText) combinedFacts.push(authContext.contextText);
  if (liveKnowledge) combinedFacts.push(`[LIVE REFERENCE]: ${liveKnowledge.title} - ${liveKnowledge.snippet}`);

  const systemInstruction = buildPortalSystemInstruction('returning_learner', { name: 'Anand Sundar' }, combinedFacts.join('\n\n'), temporal);

  console.log('Calling Gemini for Returning Learner...');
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
    console.log('\n--- Returning Learner AI Response ---');
    console.log(data.candidates?.[0]?.content?.parts?.[0]?.text);
  } else {
    console.log('Error:', data.error);
  }
}

testReturningLearner().catch(console.error);

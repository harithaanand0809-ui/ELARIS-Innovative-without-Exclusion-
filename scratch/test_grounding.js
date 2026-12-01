const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function testGrounding() {
  const apiKey = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: "What is today's current date and what is the latest CBSE class 10/12 board exam schedule for 2026-2027?" }] }],
      tools: [{ googleSearch: {} }]
    })
  });

  console.log('Status with googleSearch:', res.status);
  const data = await res.json();
  if (res.ok) {
    console.log('Output:', data.candidates?.[0]?.content?.parts?.[0]?.text?.slice(0, 300));
    console.log('Grounding metadata:', data.candidates?.[0]?.groundingMetadata);
  } else {
    console.log('Error:', data.error);
  }
}

testGrounding().catch(console.error);

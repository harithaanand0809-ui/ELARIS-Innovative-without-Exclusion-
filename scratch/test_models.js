const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function testGeminiModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  const models = ['gemini-2.5-flash-lite', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-flash-lite-latest'];

  for (const m of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: "Hello, reply with only 'READY'." }] }]
        })
      });
      console.log(`Model ${m} status:`, res.status);
      if (res.ok) {
        const data = await res.json();
        console.log(`Model ${m} output:`, data.candidates?.[0]?.content?.parts?.[0]?.text);
      } else {
        const err = await res.json();
        console.log(`Model ${m} error:`, err.error?.message?.slice(0, 100));
      }
    } catch (e) {
      console.log(`Model ${m} threw:`, e.message);
    }
  }
}

testGeminiModels().catch(console.error);

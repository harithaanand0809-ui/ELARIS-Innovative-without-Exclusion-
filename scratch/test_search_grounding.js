const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });

async function testModel(modelName) {
  console.log(`\nTesting model: ${modelName}`);
  const apiKey = process.env.GEMINI_API_KEY;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`;

  const body = {
    contents: [
      {
        parts: [{ text: "What is today's date and what are the major educational reforms in India under NEP for 2026?" }]
      }
    ],
    tools: [
      {
        googleSearch: {}
      }
    ]
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  console.log('Status:', res.status);
  const data = await res.json();
  if (data.candidates?.[0]) {
    console.log('Candidate text sample:', data.candidates[0].content?.parts?.[0]?.text?.slice(0, 300));
    console.log('Grounding metadata present?', Boolean(data.candidates[0].groundingMetadata));
    if (data.candidates[0].groundingMetadata?.groundingChunks) {
      console.log('Grounding sources count:', data.candidates[0].groundingMetadata.groundingChunks.length);
      console.log('First 2 sources:', data.candidates[0].groundingMetadata.groundingChunks.slice(0, 2));
    }
  } else {
    console.log('Error data:', JSON.stringify(data, null, 2));
  }
}

async function run() {
  await testModel('gemini-3.8-flash');
  await testModel('gemini-3.5-flash-lite');
  await testModel('gemini-3.5-flash');
}

run().catch(console.error);

require('dotenv').config({ path: 'backend/.env' });

async function checkModels() {
  const apiKey = process.env.GEMINI_API_KEY;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);
  const data = await res.json();
  if (data.models) {
    console.log('Available models count:', data.models.length);
    data.models.filter(m => m.name.includes('flash') || m.name.includes('pro')).forEach(m => {
      console.log(' -', m.name, '| methods:', m.supportedGenerationMethods);
    });
  } else {
    console.log('Response:', data);
  }
}

checkModels().catch(console.error);

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });
const { askAcademicAssistant } = require('../backend/utils/geminiAi');

async function testCurrentInfo() {
  const q = "What is the current academic year, what is today's date, and what are the current UGC or AICTE guidelines for 2026?";
  console.log('Asking Gemini AI:', q);
  const response = await askAcademicAssistant({
    studentName: 'Anand Sundar',
    department: 'Computer Science',
    academicYear: 'Final Year',
    userMessage: q
  });
  console.log('\n--- Gemini AI Response ---');
  console.log(response);
}

testCurrentInfo().catch(console.error);

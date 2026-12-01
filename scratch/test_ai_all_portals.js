async function runTests() {
  console.log('=======================================================');
  console.log('Testing ELARIS AI Endpoints Across Portals (2026 Update)');
  console.log('=======================================================');

  // 1. Student Portal AI
  console.log('\n--- 1. Testing Student Portal AI ---');
  const studentRes = await fetch('http://localhost:8787/api/student/ai-assistant/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': 'usr-student-001'
    },
    body: JSON.stringify({
      text: "What is today's date, what is the current academic year, and how do the 2026 UGC guidelines differ from 2024?"
    })
  });
  const studentData = await studentRes.json();
  console.log('Student AI Status:', studentRes.status, 'Success:', studentData.success);
  console.log('Student AI Sample Output:\n', studentData.responseMessage?.text?.slice(0, 450));

  // 2. Teacher Portal AI
  console.log('\n--- 2. Testing Teacher Portal AI ---');
  const teacherRes = await fetch('http://localhost:8787/api/teacher/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-teacher-id': 'usr-teacher-001'
    },
    body: JSON.stringify({
      text: "Draft a concise lesson plan outline for Class 10 Physics on Ohm's Law adhering to the current 2026 NCF-SE competency guidelines."
    })
  });
  const teacherData = await teacherRes.json();
  console.log('Teacher AI Status:', teacherRes.status, 'Success:', teacherData.success);
  console.log('Teacher AI Sample Output:\n', (teacherData.message?.text || teacherData.messages?.[teacherData.messages.length - 1]?.text)?.slice(0, 450));

  // 3. Returning Learner AI
  console.log('\n--- 3. Testing Returning Learner Portal AI ---');
  const returnRes = await fetch('http://localhost:8787/api/ai/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-user-id': 'ret-1795949289254',
      'x-portal-type': 'returning_learner'
    },
    body: JSON.stringify({
      text: "I want to resume my engineering degree after taking a 3-year hiatus. What are the 2026 ABC credit transfer rules and multiple entry/exit options?",
      portalType: 'returning_learner'
    })
  });
  const returnData = await returnRes.json();
  console.log('Returning Learner AI Status:', returnRes.status, 'Success:', returnData.success);
  console.log('Returning Learner AI Sample Output:\n', returnData.responseMessage?.text?.slice(0, 450));
}

runTests().catch(console.error);

const {
  getCurrentDateContext,
  retrieveAuthoritativeContext,
  searchLiveKnowledge,
  buildPortalSystemInstruction
} = require('../backend/utils/currentInfoRetrieval');

async function test() {
  console.log('--- 1. Date Context ---');
  const dateCtx = getCurrentDateContext();
  console.log('Current Date:', dateCtx.currentDate);
  console.log('Academic Year:', dateCtx.academicYear);
  console.log('Semester Status:', dateCtx.semesterStatus);

  console.log('\n--- 2. Authoritative Retrieval ---');
  const ugcRes = retrieveAuthoritativeContext('What are the latest UGC guidelines for university admissions?');
  console.log('Found citations:', ugcRes.citations.length);
  ugcRes.citations.forEach(c => console.log(' -', c.title, '| URL:', c.url));

  const returnRes = retrieveAuthoritativeContext('How can an adult returning learner transfer past college credits?');
  console.log('\nReturning learner citations:', returnRes.citations.length);
  returnRes.citations.forEach(c => console.log(' -', c.title, '| Authority:', c.authority));

  console.log('\n--- 3. Live Wiki Lookup ---');
  const live = await searchLiveKnowledge('National Education Policy 2020');
  console.log('Live search result:', live ? live.title : 'None');

  console.log('\n--- 4. Portal System Instructions ---');
  const studentPrompt = buildPortalSystemInstruction('student', { name: 'Kavitha' });
  console.log('Student prompt starts with:', studentPrompt.slice(0, 100));

  const teacherPrompt = buildPortalSystemInstruction('teacher', { name: 'Prof. Anitha' });
  console.log('Teacher prompt starts with:', teacherPrompt.slice(0, 100));

  const returnPrompt = buildPortalSystemInstruction('returning_learner', { name: 'Anand Sundar' });
  console.log('Returning Learner prompt starts with:', returnPrompt.slice(0, 100));
}

test().catch(console.error);

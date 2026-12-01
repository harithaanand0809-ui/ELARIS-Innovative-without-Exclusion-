async function test() {
  const res = await fetch('http://localhost:8787/api/returning-learner/scholarships?filter=Tamil%20Nadu');
  const data = await res.json();
  console.log('TN filter totalCount:', data.totalCount);
  console.log('Sample titles:');
  data.scholarships.slice(0, 5).forEach(s => console.log(' -', s.title));

  const resMerit = await fetch('http://localhost:8787/api/returning-learner/scholarships?filter=merit-based');
  const dMerit = await resMerit.json();
  console.log('Merit filter totalCount:', dMerit.totalCount);
}

test().catch(console.error);

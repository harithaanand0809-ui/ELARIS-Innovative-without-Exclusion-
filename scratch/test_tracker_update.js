async function testPragati() {
  const headers = {
    'Content-Type': 'application/json',
    'x-user-id': 'ret-1795949289254'
  };

  const updateRes = await fetch(`http://localhost:8787/api/returning-learner/scholarships/tracker/SCT-1796031992774-72e7aa`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({
      status: 'Ready to Apply',
      personalNotes: 'AICTE Pragati documents gathered and ready to apply.',
      applicationDate: '2026-11-29'
    })
  });
  const updateData = await updateRes.json();
  console.log('Updated item 2 title:', updateData.tracker?.scholarshipTitle, 'status:', updateData.tracker?.trackingStatus);

  const getRes = await fetch('http://localhost:8787/api/returning-learner/scholarships/tracker', { headers });
  const getData = await getRes.json();
  console.log('List after updating item 2:');
  getData.tracker.forEach(t => console.log(' -', t.id, t.scholarshipTitle, '| Status:', t.trackingStatus, '| Notes:', t.personalNotes));
}

testPragati().catch(console.error);

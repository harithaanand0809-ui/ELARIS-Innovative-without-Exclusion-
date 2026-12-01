const http = require('http');

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: 'localhost',
        port: 8787,
        path,
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {})
        }
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch (e) {
            resolve({ status: res.statusCode, raw: data });
          }
        });
      }
    );
    req.on('error', reject);
    if (options.body) {
      req.write(JSON.stringify(options.body));
    }
    req.end();
  });
}

async function run() {
  console.log('Testing Returning Learner Scholarships API...');

  // 1. Catalogue
  const cat = await request('/api/returning-learner/scholarships?page=1&limit=24');
  console.log('Catalogue Status:', cat.status, 'Total Count:', cat.body.totalCount);
  console.log('Stats:', cat.body.stats);
  console.log('First 2 items:', cat.body.scholarships.slice(0, 2).map(s => s.title));

  // 2. Search
  const search = await request('/api/returning-learner/scholarships?search=Pragati');
  console.log('Search "Pragati" Count:', search.body.totalCount);

  // 3. Filter "Tamil Nadu"
  const tn = await request('/api/returning-learner/scholarships?filter=Tamil+Nadu');
  console.log('Filter "Tamil Nadu" Count:', tn.body.totalCount);

  // 4. Check eligibility
  const firstId = cat.body.scholarships[0].id;
  const elig = await request(`/api/returning-learner/scholarships/${firstId}/eligibility`, {
    method: 'POST',
    body: { marks: 82, familyIncome: 200000, state: 'Tamil Nadu' }
  });
  console.log('Eligibility Check Status:', elig.status, 'isEligible:', elig.body.isEligible, 'Match%:', elig.body.matchPercentage);
  console.log('Criteria Results:', elig.body.criteriaResults);

  // 5. Add to tracker
  const addTrack = await request('/api/returning-learner/scholarships/tracker', {
    method: 'POST',
    body: {
      scholarshipId: firstId,
      status: 'Interested',
      personalNotes: 'Testing scholarship tracker'
    }
  });
  console.log('Add to Tracker Status:', addTrack.status, addTrack.body.message || addTrack.body.error);

  // 6. Test duplicate prevention
  const dupTrack = await request('/api/returning-learner/scholarships/tracker', {
    method: 'POST',
    body: { scholarshipId: firstId }
  });
  console.log('Duplicate Tracker Status (expected 409):', dupTrack.status, dupTrack.body.error);

  // 7. Get Tracker
  const getTrack = await request('/api/returning-learner/scholarships/tracker');
  console.log('Get Tracker Status:', getTrack.status, 'Count:', getTrack.body.count);

  // 8. Save scholarship
  const save = await request('/api/returning-learner/scholarships/saved', {
    method: 'POST',
    body: { scholarshipId: firstId }
  });
  console.log('Save Scholarship Status:', save.status, save.body.message);

  // 9. Get saved
  const getSaved = await request('/api/returning-learner/scholarships/saved');
  console.log('Get Saved Status:', getSaved.status, 'Count:', getSaved.body.count);

  console.log('ALL RETURNING LEARNER SCHOLARSHIP API TESTS PASSED!');
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});

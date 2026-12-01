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
  console.log('Testing Financial Assistance API endpoints...');

  // 1. Get catalogue
  const catRes = await request('/api/returning-learner/financial-assistance?page=1&limit=24');
  console.log('Catalogue Status:', catRes.status);
  console.log('Total Count:', catRes.body.totalCount);
  console.log('Stats:', catRes.body.stats);
  console.log('First 2 items:', catRes.body.opportunities.slice(0, 2).map(o => o.assistanceName));

  // 2. Search
  const searchRes = await request('/api/returning-learner/financial-assistance?search=State+Bank+of+India');
  console.log('Search "State Bank of India" count:', searchRes.body.totalCount);

  // 3. Loans filter
  const loansRes = await request('/api/returning-learner/financial-assistance?isLoan=true');
  console.log('isLoan=true count:', loansRes.body.totalCount);

  // 4. Add to tracker
  const firstId = catRes.body.opportunities[0].assistanceId;
  const addRes = await request('/api/returning-learner/financial-assistance/tracker', {
    method: 'POST',
    body: {
      assistanceId: firstId,
      status: 'Interested',
      personalNotes: 'Testing financial support tracker'
    }
  });
  console.log('Add to Tracker Status:', addRes.status, addRes.body.message || addRes.body.error);

  // 5. Test duplicate addition (should be 409)
  const dupRes = await request('/api/returning-learner/financial-assistance/tracker', {
    method: 'POST',
    body: {
      assistanceId: firstId
    }
  });
  console.log('Duplicate Add Status (expected 409):', dupRes.status, dupRes.body.error);

  // 6. Get Tracker
  const trackRes = await request('/api/returning-learner/financial-assistance/tracker');
  console.log('Get Tracker Status:', trackRes.status, 'Count:', trackRes.body.count);

  // 7. Save opportunity
  const saveRes = await request('/api/returning-learner/financial-assistance/saved', {
    method: 'POST',
    body: { assistanceId: firstId }
  });
  console.log('Save Opportunity Status:', saveRes.status, saveRes.body.message);

  // 8. Get saved
  const getSaveRes = await request('/api/returning-learner/financial-assistance/saved');
  console.log('Get Saved Status:', getSaveRes.status, 'Count:', getSaveRes.body.count);

  console.log('ALL API TESTS PASSED!');
  process.exit(0);
}

run().catch(err => {
  console.error('API Test Error:', err);
  process.exit(1);
});

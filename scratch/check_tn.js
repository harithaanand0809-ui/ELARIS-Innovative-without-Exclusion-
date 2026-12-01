const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../backend/.env') });
const mongoose = require('mongoose');
const Scholarship = require('../backend/models/Scholarship');

async function check() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/elaris';
  console.log('Connecting to URI:', uri.replace(/:[^:]*@/, ':***@'));
  await mongoose.connect(uri);
  const count = await Scholarship.countDocuments();
  console.log('Scholarship count via model:', count);
  const doc = await Scholarship.findOne().lean();
  console.log('Sample keys:', Object.keys(doc || {}));
  console.log('State field:', doc?.state, 'eligibleStates field:', doc?.eligibleStates, 'level:', doc?.educationLevels, 'sector:', doc?.sector);

  const tnCount = await Scholarship.countDocuments({
    $or: [
      { state: /tamil/i },
      { eligibleStates: /tamil/i },
      { name: /tamil/i },
      { description: /tamil/i }
    ]
  });
  console.log('TN count in collection with or:', tnCount);

  const byStateField = await Scholarship.countDocuments({ state: /tamil/i });
  console.log('Count where state matches tamil:', byStateField);

  const byEligStatesField = await Scholarship.countDocuments({ eligibleStates: /tamil/i });
  console.log('Count where eligibleStates matches tamil:', byEligStatesField);

  const sampleTN = await Scholarship.findOne({
    $or: [{ state: /tamil/i }, { eligibleStates: /tamil/i }, { name: /tamil/i }]
  }).lean();
  console.log('Sample TN doc:', {
    name: sampleTN?.name,
    state: sampleTN?.state,
    eligibleStates: sampleTN?.eligibleStates,
    sector: sampleTN?.sector
  });

  process.exit(0);
}

check().catch(e => { console.error(e); process.exit(1); });

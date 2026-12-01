const mongoose = require('mongoose');
require('dotenv').config({ path: './backend/.env' });

async function check() {
  await mongoose.connect(process.env.MONGODB_URI);
  const bySector = await mongoose.connection.db.collection('scholarships').aggregate([
    { $group: { _id: '$sector', count: { $sum: 1 } } }
  ]).toArray();
  console.log('By sector:', bySector);

  const tnCount = await mongoose.connection.db.collection('scholarships').countDocuments({
    eligibleStates: { $in: ['Tamil Nadu', 'All India'] }
  });
  console.log('Tamil Nadu / All India eligible:', tnCount);
  process.exit(0);
}
check();

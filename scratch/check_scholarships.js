require('dotenv').config({ path: 'backend/.env' });
const mongoose = require('mongoose');

async function check() {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  const coll = mongoose.connection.db.collection('scholarships');
  const total = await coll.countDocuments();
  const central = await coll.countDocuments({ sector: 'Central Government' });
  const state = await coll.countDocuments({ sector: 'State Government' });
  const tn = await coll.countDocuments({ eligibleStates: 'Tamil Nadu' });
  const merit = await coll.countDocuments({ category: 'Merit-Based' });
  const need = await coll.countDocuments({ category: 'Need-Based' });
  const pvt = await coll.countDocuments({ sector: { $in: ['Private', 'Corporate', 'NGO / Foundation'] } });

  console.log({ total, central, state, tn, merit, need, pvt });
  process.exit(0);
}

check().catch(err => {
  console.error(err);
  process.exit(1);
});

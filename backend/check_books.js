require('dotenv').config({ path: '.env' });
const mongoose = require('mongoose');
const Book = require('./models/Book');

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  const count = await Book.countDocuments();
  console.log('Total books in DB:', count);
  const sample = await Book.find().select('bookId title sourceName sourceType isExternalResource educationLevel schoolClass degree').limit(5);
  console.log('Sample books:', JSON.stringify(sample, null, 2));
  const sources = await Book.aggregate([{ $group: { _id: '$sourceName', count: { $sum: 1 } } }]);
  console.log('Sources breakdown:', JSON.stringify(sources, null, 2));
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

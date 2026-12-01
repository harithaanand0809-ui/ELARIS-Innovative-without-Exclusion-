const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/elaris';
  try {
    const conn = await mongoose.connect(uri);
    console.log(`[DATABASE ACTIVE]: Connected to MongoDB at ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.error(`[DATABASE ERROR]: Could not connect to MongoDB: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

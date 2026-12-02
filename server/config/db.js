const mongoose = require('mongoose');

module.exports = async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/life_manager';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log(`MongoDB connected (${mongoose.connection.name})`);
  } catch (err) {
    console.error('\nCould not connect to MongoDB at:', uri);
    console.error('   ->', err.message);
    console.error('   Make sure MongoDB is running locally (mongod), or put a MongoDB Atlas');
    console.error('   connection string in server/.env as MONGO_URI.\n');
    process.exit(1);
  }
};

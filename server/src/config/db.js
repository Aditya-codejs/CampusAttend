const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connection established');
  } catch (error) {
    console.error('MongoDB connection failed:', error.name || 'Unknown error', error.code || '');
    process.exit(1);
  }
};

module.exports = connectDB;

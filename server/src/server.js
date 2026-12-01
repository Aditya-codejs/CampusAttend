require('dotenv').config();
const connectDB = require('./config/db');
const { initMailer } = require('./config/mailer');
const { startCronJobs } = require('./jobs/attendanceCron');
const app = require('./app');

const PORT = process.env.PORT || 5000;
const dns = require('node:dns');

dns.setServers(['8.8.8.8', '8.8.4.4']);
const startServer = async () => {
  try {
    await connectDB();
    initMailer();
    startCronJobs();

    app.listen(PORT, () => {
      console.log(`\n🚀 CampusAttend Server running on port ${PORT}`);
      console.log(`   Mode: ${process.env.NODE_ENV || 'development'}`);
      console.log(`   API: http://localhost:${PORT}/api`);
      console.log(`   Health: http://localhost:${PORT}/api/health\n`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();

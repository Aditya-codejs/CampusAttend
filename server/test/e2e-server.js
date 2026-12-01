const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const API_PORT = Number(process.env.E2E_API_PORT || 5500);
const TEST_DB_NAME = 'attendance_e2e';
const TEST_ADMIN_EMAIL = 'e2e-admin@campusattend.test';
const TEST_ADMIN_PASSWORD = 'temporary-e2e-account-only';

let memoryServer;
let httpServer;

const stop = async () => {
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
    httpServer = null;
  }
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

const start = async () => {
  process.env.NODE_ENV = 'test';
  process.env.PORT = String(API_PORT);
  process.env.JWT_SECRET = 'e2e-only-secret-not-for-production';
  process.env.JWT_EXPIRE = '1h';
  process.env.CLIENT_URL = 'http://127.0.0.1:5183';
  process.env.MIN_ATTENDANCE_PERCENT = '75';
  process.env.WARNING_ATTENDANCE_PERCENT = '65';
  process.env.EDIT_WINDOW_HOURS = '24';
  delete process.env.SMTP_USER;
  delete process.env.SMTP_PASS;

  memoryServer = await MongoMemoryServer.create({
    instance: { ip: '127.0.0.1' },
  });
  const uri = memoryServer.getUri(TEST_DB_NAME);
  if (!uri.includes('127.0.0.1') || !uri.includes(`/${TEST_DB_NAME}`)) {
    throw new Error('Refusing to start E2E server without its isolated in-memory database');
  }

  await mongoose.connect(uri);
  const User = require('../src/models/User');
  await User.create({
    name: 'E2E Test Administrator',
    email: TEST_ADMIN_EMAIL,
    password: TEST_ADMIN_PASSWORD,
    role: 'admin',
    status: 'approved',
    isActive: true,
  });

  const app = require('../src/app');
  httpServer = app.listen(API_PORT, '127.0.0.1', () => {
    console.log(`[E2E] Isolated API ready on port ${API_PORT}`);
  });
};

start().catch(async (error) => {
  console.error('[E2E] Failed to start isolated API:', error.message);
  await stop();
  process.exitCode = 1;
});

process.on('SIGINT', async () => {
  await stop();
  process.exit(0);
});
process.on('SIGTERM', async () => {
  await stop();
  process.exit(0);
});

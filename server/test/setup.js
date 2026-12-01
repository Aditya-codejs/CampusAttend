process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-only-jwt-secret-not-for-production';
process.env.JWT_EXPIRE = '1h';
process.env.MIN_ATTENDANCE_PERCENT = '75';
process.env.WARNING_ATTENDANCE_PERCENT = '65';
process.env.EDIT_WINDOW_HOURS = '24';
delete process.env.SMTP_USER;
delete process.env.SMTP_PASS;

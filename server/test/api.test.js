const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

let memoryServer;
let app;
let User;
let Attendance;
let Department;
let Course;
let Section;
let Subject;
let LeaveRequest;
let CorrectionRequest;

beforeAll(async () => {
  process.env.CLIENT_URL = 'http://localhost:5173';
  memoryServer = await MongoMemoryServer.create();
  const uri = memoryServer.getUri('attendance_test');
  if (!uri.includes('127.0.0.1') || !uri.includes('/attendance_test')) {
    throw new Error('Refusing to run API tests without the isolated in-memory test database');
  }

  await mongoose.connect(uri);

  User = require('../src/models/User');
  Attendance = require('../src/models/Attendance');
  Department = require('../src/models/Department');
  Course = require('../src/models/Course');
  Section = require('../src/models/Section');
  Subject = require('../src/models/Subject');
  LeaveRequest = require('../src/models/LeaveRequest');
  CorrectionRequest = require('../src/models/CorrectionRequest');
  app = require('../src/app');

  await Promise.all([
    User.init(),
    Attendance.init(),
    LeaveRequest.init(),
    CorrectionRequest.init(),
  ]);
}, 300000);

beforeEach(async () => {
  for (const collection of Object.values(mongoose.connection.collections)) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
});

const createUser = async (role, data = {}) => {
  const user = await User.create({
    name: `${role} Test User`,
    email: `${role}-${Math.random().toString(36).slice(2)}@example.test`,
    password: 'test-password-123',
    role,
    ...data,
  });

  if (role === 'faculty' && data.status === 'approved') {
    await User.updateOne({ _id: user._id }, { $set: { status: 'approved' } });
    user.status = 'approved';
  }

  return user;
};

const tokenFor = (user) => user.getSignedJwtToken();

const createAcademicFixture = async () => {
  const department = await Department.create({ name: 'Test Department', code: 'TST' });
  const course = await Course.create({
    name: 'Test Course',
    code: 'TSTC',
    department: department._id,
    duration: 4,
  });
  const section = await Section.create({
    name: 'TST-A',
    course: course._id,
    department: department._id,
    semester: 1,
    academicYear: '2026-27',
  });
  const subject = await Subject.create({
    name: 'Test Subject',
    code: 'TST101',
    department: department._id,
    course: course._id,
    semester: 1,
  });

  return { department, course, section, subject };
};

describe('Authentication and registration API', () => {
  it('registers a student, hashes the password, and rejects duplicate email', async () => {
    const payload = {
      name: 'Test Student',
      email: 'student@example.test',
      password: 'test-password-123',
      rollNumber: 'TEST001',
    };

    const response = await request(app).post('/api/auth/register/student').send(payload);
    expect(response.status).toBe(201);
    expect(response.body.data.user).toMatchObject({
      name: payload.name,
      email: payload.email,
      role: 'student',
    });
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user.password).toBeUndefined();

    const savedUser = await User.findOne({ email: payload.email }).select('+password');
    expect(savedUser.password).not.toBe(payload.password);
    await expect(savedUser.matchPassword(payload.password)).resolves.toBe(true);

    const duplicateResponse = await request(app).post('/api/auth/register/student').send(payload);
    expect(duplicateResponse.status).toBe(400);
    expect(duplicateResponse.body.error).toBe('Email already registered');
  });

  it('registers faculty as pending and blocks login pending approval', async () => {
    const response = await request(app).post('/api/auth/register/faculty').send({
      name: 'Test Faculty',
      email: 'faculty@example.test',
      password: 'test-password-123',
      employeeId: 'FAC001',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user).toMatchObject({
      email: 'faculty@example.test',
      role: 'faculty',
      status: 'pending',
    });
    expect(response.body.data.token).toBeUndefined();

    const loginResponse = await request(app).post('/api/auth/login').send({
      email: 'faculty@example.test',
      password: 'test-password-123',
    });
    expect(loginResponse.status).toBe(403);
    expect(loginResponse.body.error).toMatch(/pending admin approval/i);
  });

  it('rejects missing and invalid credentials without returning a token', async () => {
    const missingResponse = await request(app).post('/api/auth/login').send({ email: 'x@example.test' });
    expect(missingResponse.status).toBe(400);

    await createUser('student', { email: 'login@example.test' });
    const invalidResponse = await request(app).post('/api/auth/login').send({
      email: 'login@example.test',
      password: 'incorrect-password',
    });
    expect(invalidResponse.status).toBe(401);
    expect(invalidResponse.body.data).toBeUndefined();
  });

  it('authenticates admins with normalized email and rejects non-admin admin API access', async () => {
    await createUser('admin', { email: 'admin-login@example.test' });
    const loginResponse = await request(app).post('/api/auth/login').send({
      email: '  ADMIN-LOGIN@EXAMPLE.TEST ',
      password: 'test-password-123',
    });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body.data.user).toMatchObject({
      email: 'admin-login@example.test',
      role: 'admin',
    });
    expect(loginResponse.body.data.token).toEqual(expect.any(String));

    const invalidPasswordResponse = await request(app).post('/api/auth/login').send({
      email: 'admin-login@example.test',
      password: 'incorrect-password',
    });
    expect(invalidPasswordResponse.status).toBe(401);

    const statsResponse = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${loginResponse.body.data.token}`);
    expect(statsResponse.status).toBe(200);

    const faculty = await createUser('faculty', { status: 'approved' });
    const facultyResponse = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${tokenFor(faculty)}`);
    expect(facultyResponse.status).toBe(403);
  });

  it('rejects incomplete or invalid student registration data', async () => {
    const missingFields = await request(app)
      .post('/api/auth/register/student')
      .send({ name: 'Incomplete Student', email: 'incomplete@example.test' });
    const invalidEmail = await request(app)
      .post('/api/auth/register/student')
      .send({ name: 'Invalid Email', email: 'invalid-email', password: 'valid-password' });
    const shortPassword = await request(app)
      .post('/api/auth/register/student')
      .send({ name: 'Short Password', email: 'short@example.test', password: '123' });

    expect(missingFields.status).toBe(400);
    expect(invalidEmail.status).toBe(400);
    expect(shortPassword.status).toBe(400);
  });
});

describe('Account profile and password APIs', () => {
  it('updates a profile and changes the password only with the current password', async () => {
    const student = await createUser('student', { email: 'profile@example.test' });
    const token = tokenFor(student);

    const profileResponse = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated Student', phone: '+1 555 0100' });

    expect(profileResponse.status).toBe(200);
    expect(profileResponse.body.data).toMatchObject({
      name: 'Updated Student',
      phone: '+1 555 0100',
      email: 'profile@example.test',
    });

    const meResponse = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meResponse.status).toBe(200);
    expect(meResponse.body.data.name).toBe('Updated Student');

    const invalidChange = await request(app)
      .put('/api/auth/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'wrong-password', newPassword: 'new-password-123' });
    expect(invalidChange.status).toBe(401);

    const changeResponse = await request(app)
      .put('/api/auth/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'test-password-123', newPassword: 'new-password-123' });
    expect(changeResponse.status).toBe(200);

    const oldPasswordLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'profile@example.test', password: 'test-password-123' });
    const newPasswordLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'profile@example.test', password: 'new-password-123' });
    expect(oldPasswordLogin.status).toBe(401);
    expect(newPasswordLogin.status).toBe(200);
  });

  it('sends a reset URL, consumes its token once, and accepts the new password', async () => {
    const student = await createUser('student', { email: 'reset@example.test' });
    const emailService = require('../src/services/emailService');
    const originalSendPasswordResetEmail = emailService.sendPasswordResetEmail;
    let resetUrl;
    emailService.sendPasswordResetEmail = async (_email, _name, url) => {
      resetUrl = url;
      return { success: true };
    };

    let forgotResponse;
    try {
      forgotResponse = await request(app)
        .post('/api/auth/forgot-password')
        .send({ email: student.email });
    } finally {
      emailService.sendPasswordResetEmail = originalSendPasswordResetEmail;
    }

    expect(forgotResponse.status).toBe(200);
    expect(resetUrl).toMatch(/\/reset-password\/[a-f0-9]+$/);
    const resetToken = new URL(resetUrl).pathname.split('/').pop();

    const resetResponse = await request(app)
      .put(`/api/auth/reset-password/${resetToken}`)
      .send({ password: 'reset-password-123' });
    expect(resetResponse.status).toBe(200);

    const reusedTokenResponse = await request(app)
      .put(`/api/auth/reset-password/${resetToken}`)
      .send({ password: 'another-password-123' });
    expect(reusedTokenResponse.status).toBe(400);

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({ email: student.email, password: 'reset-password-123' });
    expect(loginResponse.status).toBe(200);
  });

  it('does not disclose whether an email is registered during password reset', async () => {
    const knownEmail = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'not-registered@example.test' });
    const missingEmail = await request(app)
      .post('/api/auth/forgot-password')
      .send({});

    expect(knownEmail.status).toBe(200);
    expect(knownEmail.body.message).toMatch(/if an account exists/i);
    expect(missingEmail.status).toBe(400);
  });
});

describe('Role-protected API access', () => {
  it('requires authentication and limits admin endpoints to administrators', async () => {
    const student = await createUser('student');
    const admin = await createUser('admin');

    const anonymousResponse = await request(app).get('/api/admin/faculty-approvals');
    expect(anonymousResponse.status).toBe(401);

    const studentResponse = await request(app)
      .get('/api/admin/faculty-approvals')
      .set('Authorization', `Bearer ${tokenFor(student)}`);
    expect(studentResponse.status).toBe(403);

    const adminResponse = await request(app)
      .get('/api/admin/faculty-approvals')
      .set('Authorization', `Bearer ${tokenFor(admin)}`);
    expect(adminResponse.status).toBe(200);
    expect(adminResponse.body.data).toEqual([]);
  });

  it('rejects student attempts to mark attendance and faculty access to student-only endpoints', async () => {
    const student = await createUser('student');
    const faculty = await createUser('faculty', { status: 'approved' });

    const markResponse = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${tokenFor(student)}`)
      .send({ sectionId: '000000000000000000000001', subjectId: '000000000000000000000002', date: new Date(), records: [] });
    expect(markResponse.status).toBe(403);

    const ownAttendanceResponse = await request(app)
      .get('/api/attendance/my')
      .set('Authorization', `Bearer ${tokenFor(faculty)}`);
    expect(ownAttendanceResponse.status).toBe(403);
  });

  it('rejects invalid bearer tokens', async () => {
    const response = await request(app)
      .get('/api/attendance/my')
      .set('Authorization', 'Bearer invalid-token');
    expect(response.status).toBe(401);
  });
});

describe('Attendance management API', () => {
  it('persists faculty roll call and returns the student attendance summary', async () => {
    const department = await Department.create({ name: 'Test Department', code: 'TST' });
    const course = await Course.create({
      name: 'Test Course',
      code: 'TSTC',
      department: department._id,
      duration: 4,
    });
    const section = await Section.create({
      name: 'TST-A',
      course: course._id,
      department: department._id,
      semester: 1,
      academicYear: '2026-27',
    });
    const subject = await Subject.create({
      name: 'Test Subject',
      code: 'TST101',
      department: department._id,
      course: course._id,
      semester: 1,
    });
    const student = await createUser('student', { section: section._id });
    const faculty = await createUser('faculty', { status: 'approved' });
    await Section.findByIdAndUpdate(section._id, { $addToSet: { students: student._id } });

    const attendanceDate = '2026-11-10';
    const markResponse = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${tokenFor(faculty)}`)
      .send({
        sectionId: section._id.toString(),
        subjectId: subject._id.toString(),
        date: attendanceDate,
        records: [{ studentId: student._id.toString(), status: 'present' }],
      });

    expect(markResponse.status).toBe(403);
    expect(markResponse.body.error).toMatch(/not assigned/i);
    expect(await Attendance.countDocuments({ student: student._id, subject: subject._id })).toBe(0);

    const admin = await createUser('admin');
    const assignmentResponse = await request(app)
      .put(`/api/admin/users/${faculty._id}/assignments`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`)
      .send({
        assignedSectionIds: [section._id.toString()],
        assignedSubjectIds: [subject._id.toString()],
      });
    expect(assignmentResponse.status).toBe(200);
    expect(assignmentResponse.body.data.assignedSections).toContain(section._id.toString());
    expect(assignmentResponse.body.data.assignedSubjects).toContain(subject._id.toString());

    const authorizedMarkResponse = await request(app)
      .post('/api/attendance')
      .set('Authorization', `Bearer ${tokenFor(await User.findById(faculty._id))}`)
      .send({
        sectionId: section._id.toString(),
        subjectId: subject._id.toString(),
        date: attendanceDate,
        records: [{ studentId: student._id.toString(), status: 'present' }],
      });
    expect(authorizedMarkResponse.status).toBe(200);
    expect(await Attendance.countDocuments({ student: student._id, subject: subject._id })).toBe(1);

    const summaryResponse = await request(app)
      .get('/api/attendance/my')
      .set('Authorization', `Bearer ${tokenFor(student)}`);
    expect(summaryResponse.status).toBe(200);
    expect(summaryResponse.body.data).toHaveLength(1);
    expect(summaryResponse.body.data[0]).toMatchObject({
      attended: 1,
      total: 1,
      percentage: 100,
      attendanceStatus: 'safe',
    });
  });

  describe('Full API route and workflow coverage', () => {
    it('requires authentication on every private API route', async () => {
      const routes = [
        ['get', '/api/auth/me'],
        ['put', '/api/auth/me'],
        ['put', '/api/auth/me/password'],
        ['post', '/api/attendance'],
        ['get', '/api/attendance/my'],
        ['get', '/api/attendance/my/subject/000000000000000000000001'],
        ['get', '/api/attendance/whatif'],
        ['get', '/api/attendance/class/000000000000000000000001/000000000000000000000002'],
        ['get', '/api/attendance/defaulters/000000000000000000000001'],
        ['put', '/api/attendance/000000000000000000000001'],
        ['post', '/api/leave'],
        ['get', '/api/leave/my'],
        ['get', '/api/leave/pending'],
        ['put', '/api/leave/000000000000000000000001/review'],
        ['post', '/api/correction'],
        ['get', '/api/correction/my'],
        ['get', '/api/correction/pending'],
        ['put', '/api/correction/000000000000000000000001/reply'],
        ['get', '/api/admin/faculty-approvals'],
        ['put', '/api/admin/faculty-approvals/000000000000000000000001'],
        ['get', '/api/admin/attendance'],
        ['put', '/api/admin/attendance/000000000000000000000001/approve-edit'],
        ['put', '/api/admin/attendance/000000000000000000000001/condone'],
        ['get', '/api/admin/users'],
        ['put', '/api/admin/users/000000000000000000000001/toggle-active'],
        ['put', '/api/admin/users/000000000000000000000001/assignments'],
        ['get', '/api/admin/audit-logs'],
        ['get', '/api/admin/stats'],
        ['post', '/api/academic/departments'],
        ['put', '/api/academic/departments/000000000000000000000001'],
        ['delete', '/api/academic/departments/000000000000000000000001'],
        ['post', '/api/academic/courses'],
        ['put', '/api/academic/courses/000000000000000000000001'],
        ['delete', '/api/academic/courses/000000000000000000000001'],
        ['post', '/api/academic/sections'],
        ['put', '/api/academic/sections/000000000000000000000001'],
        ['delete', '/api/academic/sections/000000000000000000000001'],
        ['post', '/api/academic/semesters'],
        ['put', '/api/academic/semesters/000000000000000000000001'],
        ['get', '/api/academic/timetables'],
        ['post', '/api/academic/timetables'],
        ['put', '/api/academic/timetables/000000000000000000000001'],
        ['delete', '/api/academic/timetables/000000000000000000000001'],
        ['post', '/api/subjects'],
        ['put', '/api/subjects/000000000000000000000001'],
        ['delete', '/api/subjects/000000000000000000000001'],
        ['get', '/api/notifications'],
        ['put', '/api/notifications/read-all'],
        ['put', '/api/notifications/000000000000000000000001/read'],
        ['get', '/api/reports/student/pdf'],
        ['get', '/api/reports/student/csv'],
        ['get', '/api/reports/admin/pdf'],
        ['get', '/api/reports/admin/csv'],
      ];

      for (const [method, route] of routes) {
        const response = await request(app)[method](route).send({});
        expect(response.status, `${method.toUpperCase()} ${route}`).toBe(401);
      }
    });

    it('scopes academic catalogs and timetables to the authenticated faculty or student', async () => {
      const { department, course, section, subject } = await createAcademicFixture();
      const secondSection = await Section.create({
        name: 'TST-B',
        course: course._id,
        department: department._id,
        semester: 1,
        academicYear: '2026-27',
      });
      const secondSubject = await Subject.create({
        name: 'Second Subject',
        code: 'TST201',
        department: department._id,
        course: course._id,
        semester: 1,
      });
      const student = await createUser('student', { section: section._id, course: course._id, rollNumber: 'QA001' });
      const faculty = await createUser('faculty', { status: 'approved' });
      const admin = await createUser('admin');
      await Section.findByIdAndUpdate(section._id, { $addToSet: { students: student._id } });
      await User.findByIdAndUpdate(faculty._id, {
        assignedSections: [section._id],
        assignedSubjects: [subject._id],
      });
      const facultyToken = tokenFor(await User.findById(faculty._id));
      const studentToken = tokenFor(student);
      const adminToken = tokenFor(admin);

      const publicSections = await request(app).get('/api/academic/sections');
      expect(publicSections.status).toBe(200);
      expect(publicSections.body.data).toHaveLength(2);
      expect(publicSections.body.data[0]).not.toHaveProperty('students');
      expect((await request(app).get('/api/academic/departments')).status).toBe(200);
      expect((await request(app).get('/api/academic/courses')).status).toBe(200);
      expect((await request(app).get('/api/academic/semesters')).status).toBe(200);

      const facultySections = await request(app)
        .get('/api/academic/sections')
        .set('Authorization', `Bearer ${facultyToken}`);
      expect(facultySections.status).toBe(200);
      expect(facultySections.body.data).toHaveLength(1);
      expect(facultySections.body.data[0].students[0]).toMatchObject({
        name: student.name,
        rollNumber: student.rollNumber,
      });
      expect(facultySections.body.data[0].students[0]).not.toHaveProperty('email');

      const facultySubjects = await request(app)
        .get('/api/subjects')
        .set('Authorization', `Bearer ${facultyToken}`);
      expect(facultySubjects.status).toBe(200);
      expect(facultySubjects.body.data.map((item) => item.code)).toEqual([subject.code]);

      const createTimetable = (assignedSection, assignedSubject, room) => request(app)
        .post('/api/academic/timetables')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          section: assignedSection._id,
          subject: assignedSubject._id,
          faculty: faculty._id,
          dayOfWeek: 1,
          startTime: '09:00',
          endTime: '10:00',
          room,
        });
      const firstTimetable = await createTimetable(section, subject, 'A101');
      const secondTimetable = await createTimetable(secondSection, secondSubject, 'B101');
      expect(firstTimetable.status).toBe(201);
      expect(secondTimetable.status).toBe(201);

      const facultyTimetables = await request(app)
        .get('/api/academic/timetables')
        .set('Authorization', `Bearer ${facultyToken}`);
      expect(facultyTimetables.status).toBe(200);
      expect(facultyTimetables.body.data).toHaveLength(1);
      expect(facultyTimetables.body.data[0].section._id).toBe(section._id.toString());
      const adminTimetables = await request(app)
        .get('/api/academic/timetables')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminTimetables.status).toBe(200);
      expect(adminTimetables.body.data).toHaveLength(2);

      const crossSectionTimetable = await request(app)
        .get('/api/academic/timetables')
        .query({ sectionId: secondSection._id.toString() })
        .set('Authorization', `Bearer ${facultyToken}`);
      expect(crossSectionTimetable.status).toBe(403);

      const studentOwnTimetable = await request(app)
        .get('/api/academic/timetables')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(studentOwnTimetable.status).toBe(200);
      expect(studentOwnTimetable.body.data).toHaveLength(1);

      const crossSectionStudentTimetable = await request(app)
        .get('/api/academic/timetables')
        .query({ sectionId: secondSection._id.toString() })
        .set('Authorization', `Bearer ${studentToken}`);
      expect(crossSectionStudentTimetable.status).toBe(403);
    });

    it('validates admin filters, prevents regex interpretation, and completes admin workflows', async () => {
      const { section, subject } = await createAcademicFixture();
      const student = await createUser('student', { name: 'Synthetic Student', section: section._id });
      const faculty = await createUser('faculty', { status: 'approved' });
      const pendingFaculty = await createUser('faculty', { email: 'pending-approval@example.test' });
      const admin = await createUser('admin');
      const adminToken = tokenFor(admin);
      const auth = (method, route) => request(app)[method](route).set('Authorization', `Bearer ${adminToken}`);

      const invalidSearch = await auth('get', '/api/admin/users').query({ search: '.*' });
      expect(invalidSearch.status).toBe(200);
      expect(invalidSearch.body.data.total).toBe(0);
      expect((await auth('get', '/api/admin/users').query({ page: 0 })).status).toBe(400);
      expect((await auth('get', '/api/admin/faculty-approvals').query({ status: 'any' })).status).toBe(400);
      expect((await auth('get', '/api/admin/audit-logs').query({ startDate: 'invalid' })).status).toBe(400);
      expect((await auth('get', '/api/admin/attendance').query({ status: 'anything' })).status).toBe(400);
      expect((await auth('put', `/api/admin/users/${faculty._id}/assignments`).send({
        assignedSectionIds: ['invalid'],
        assignedSubjectIds: [],
      })).status).toBe(400);

      const pendingList = await auth('get', '/api/admin/faculty-approvals');
      expect(pendingList.status).toBe(200);
      expect(pendingList.body.data.some((user) => user._id === pendingFaculty._id.toString())).toBe(true);

      const approved = await auth('put', `/api/admin/faculty-approvals/${pendingFaculty._id}`)
        .send({ action: 'approve' });
      expect(approved.status).toBe(200);
      expect(approved.body.data.status).toBe('approved');
      const rejectedFaculty = await createUser('faculty', { email: 'rejected-faculty@example.test' });
      const rejected = await auth('put', `/api/admin/faculty-approvals/${rejectedFaculty._id}`)
        .send({ action: 'reject', reason: 'Synthetic QA rejection' });
      expect(rejected.status).toBe(200);
      expect(rejected.body.data.status).toBe('rejected');

      const attendance = await Attendance.create({
        student: student._id,
        subject: subject._id,
        faculty: faculty._id,
        section: section._id,
        date: new Date('2026-11-10T00:00:00.000Z'),
        status: 'absent',
      });

      const registry = await auth('get', '/api/admin/attendance')
        .query({ studentId: student._id.toString(), page: 1, limit: 1 });
      expect(registry.status).toBe(200);
      expect(registry.body.data).toMatchObject({ total: 1, page: 1, pages: 1 });
      expect(registry.body.data.records).toHaveLength(1);

      const editApproval = await auth('put', `/api/admin/attendance/${attendance._id}/approve-edit`)
        .send({ status: 'present', remarks: 'Synthetic administrator correction' });
      expect(editApproval.status).toBe(200);
      expect(editApproval.body.data).toMatchObject({ status: 'present', adminApproved: true });

      const condone = await auth('put', `/api/admin/attendance/${student._id}/condone`)
        .send({ subjectId: subject._id, remarks: 'Synthetic approved exception' });
      expect(condone.status).toBe(200);
      expect((await Attendance.findById(attendance._id)).remarks).toContain('Synthetic approved exception');

      const assignments = await auth('put', `/api/admin/users/${faculty._id}/assignments`)
        .send({ assignedSectionIds: [section._id], assignedSubjectIds: [subject._id] });
      expect(assignments.status).toBe(200);
      expect(assignments.body.data.password).toBeUndefined();

      const users = await auth('get', '/api/admin/users').query({ role: 'student', search: 'Synthetic' });
      expect(users.status).toBe(200);
      expect(users.body.data.users).toHaveLength(1);
      expect(users.body.data.users[0].password).toBeUndefined();

      const deactivate = await auth('put', `/api/admin/users/${student._id}/toggle-active`).send({});
      expect(deactivate.status).toBe(200);
      expect(deactivate.body.data.isActive).toBe(false);
      expect((await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${adminToken}`)).status)
        .toBe(200);

      const auditLogs = await auth('get', '/api/admin/audit-logs').query({ action: 'ATTENDANCE' });
      expect(auditLogs.status).toBe(200);
      expect(auditLogs.body.data.logs.length).toBeGreaterThan(0);
    });

    it('serves private notifications and synthetic attendance reports, and reports database health', async () => {
      const { section, subject } = await createAcademicFixture();
      const student = await createUser('student', {
        email: 'report-student@example.test',
        rollNumber: 'REPORT001',
        section: section._id,
      });
      const otherStudent = await createUser('student');
      const faculty = await createUser('faculty', { status: 'approved' });
      const admin = await createUser('admin');
      const Notification = require('../src/models/Notification');
      const [ownedNotification, otherNotification] = await Notification.create([
        { recipient: student._id, title: 'Synthetic notice', message: 'Test notification' },
        { recipient: otherStudent._id, title: 'Private notice', message: 'Must remain private' },
      ]);
      await Attendance.create([
        {
        student: student._id,
        subject: subject._id,
        faculty: faculty._id,
        section: section._id,
        date: new Date('2026-11-10T00:00:00.000Z'),
        status: 'present',
        remarks: 'Synthetic attendance record',
        },
        {
          student: student._id,
          subject: subject._id,
          faculty: faculty._id,
          section: section._id,
          date: new Date('2026-11-11T00:00:00.000Z'),
          status: 'absent',
          remarks: '=sample',
        },
      ]);

      const studentToken = tokenFor(student);
      const adminToken = tokenFor(admin);
      const notifications = await request(app)
        .get('/api/notifications')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(notifications.status).toBe(200);
      expect(notifications.body.data.notifications).toHaveLength(1);
      expect(notifications.body.data.unreadCount).toBe(1);

      const deniedRead = await request(app)
        .put(`/api/notifications/${otherNotification._id}/read`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(deniedRead.status).toBe(404);

      const markedRead = await request(app)
        .put(`/api/notifications/${ownedNotification._id}/read`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(markedRead.status).toBe(200);
      const markedAllRead = await request(app)
        .put('/api/notifications/read-all')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(markedAllRead.status).toBe(200);

      for (const [route, token, contentType] of [
        ['/api/reports/student/pdf', studentToken, 'application/pdf'],
        ['/api/reports/student/csv', studentToken, 'text/csv'],
        ['/api/reports/admin/pdf', adminToken, 'application/pdf'],
        ['/api/reports/admin/csv', adminToken, 'text/csv'],
      ]) {
        const response = await request(app).get(route).set('Authorization', `Bearer ${token}`);
        expect(response.status, route).toBe(200);
        expect(response.headers['content-type']).toContain(contentType);
        expect(response.headers['content-disposition']).toContain('attachment;');
        if (contentType === 'text/csv') {
          expect(response.text).toContain('Synthetic attendance record');
          expect(response.text).toContain("'=sample");
        }
      }

      const health = await request(app).get('/api/health');
      expect(health.status).toBe(200);
      expect(health.body).toMatchObject({ success: true, database: 'connected' });

      const notFound = await request(app).get('/api/not-a-route').query({ token: 'synthetic-secret-value' });
      expect(notFound.status).toBe(404);
      expect(notFound.body.error).toBe('Route not found');
      expect(JSON.stringify(notFound.body)).not.toContain('synthetic-secret-value');
    });

    it('tests student subject history, assigned-class records, defaulters, and attendance edits', async () => {
      const { section, subject } = await createAcademicFixture();
      const student = await createUser('student', { section: section._id, rollNumber: 'HIST001' });
      const faculty = await createUser('faculty', {
        status: 'approved',
        assignedSections: [section._id],
        assignedSubjects: [subject._id],
      });
      const otherFaculty = await createUser('faculty', { status: 'approved' });
      await Section.findByIdAndUpdate(section._id, { $addToSet: { students: student._id } });
      const dates = ['2026-11-10T00:00:00.000Z', '2026-11-11T00:00:00.000Z'];
      const records = await Attendance.create(dates.map((date, index) => ({
        student: student._id,
        subject: subject._id,
        faculty: faculty._id,
        section: section._id,
        date: new Date(date),
        status: index === 0 ? 'present' : 'absent',
        remarks: 'Synthetic record',
      })));
      const studentToken = tokenFor(student);
      const facultyToken = tokenFor(faculty);
      const otherFacultyToken = tokenFor(otherFaculty);

      const subjectHistory = await request(app)
        .get(`/api/attendance/my/subject/${subject._id}`)
        .set('Authorization', `Bearer ${studentToken}`);
      expect(subjectHistory.status).toBe(200);
      expect(subjectHistory.body.data.summary).toMatchObject({ attended: 1, total: 2, percentage: 50 });

      const classRecords = await request(app)
        .get(`/api/attendance/class/${section._id}/${subject._id}`)
        .set('Authorization', `Bearer ${facultyToken}`);
      expect(classRecords.status).toBe(200);
      expect(classRecords.body.data).toHaveLength(2);

      const unassignedClass = await request(app)
        .get(`/api/attendance/class/${section._id}/${subject._id}`)
        .set('Authorization', `Bearer ${otherFacultyToken}`);
      expect(unassignedClass.status).toBe(403);
      const unassignedDefaulters = await request(app)
        .get(`/api/attendance/defaulters/${section._id}`)
        .query({ subjectId: subject._id.toString() })
        .set('Authorization', `Bearer ${otherFacultyToken}`);
      expect(unassignedDefaulters.status).toBe(403);

      const defaulters = await request(app)
        .get(`/api/attendance/defaulters/${section._id}`)
        .query({ subjectId: subject._id.toString() })
        .set('Authorization', `Bearer ${facultyToken}`);
      expect(defaulters.status).toBe(200);
      expect(defaulters.body.data).toHaveLength(1);
      expect(defaulters.body.data[0]).toMatchObject({
        student: { id: student._id.toString() },
        attended: 1,
        total: 2,
        percentage: 50,
      });

      const invalidEdit = await request(app)
        .put(`/api/attendance/${records[0]._id}`)
        .set('Authorization', `Bearer ${facultyToken}`)
        .send({ status: 'unknown' });
      expect(invalidEdit.status).toBe(400);

      const clearRemarks = await request(app)
        .put(`/api/attendance/${records[0]._id}`)
        .set('Authorization', `Bearer ${facultyToken}`)
        .send({ status: 'late', remarks: '' });
      expect(clearRemarks.status).toBe(200);
      expect(clearRemarks.body.data).toMatchObject({ status: 'late', remarks: '' });

      const lockedRecord = await Attendance.create({
        student: student._id,
        subject: subject._id,
        faculty: faculty._id,
        section: section._id,
        date: new Date('2026-11-12T00:00:00.000Z'),
        status: 'absent',
        isLocked: true,
        remarks: 'Existing remark',
      });
      const editRequest = await request(app)
        .put(`/api/attendance/${lockedRecord._id}`)
        .set('Authorization', `Bearer ${facultyToken}`)
        .send({ remarks: '' });
      expect(editRequest.status).toBe(200);
      expect(editRequest.body.data.requiresAdminApproval).toBe(true);
      expect(editRequest.body.data.remarks).toBe('');

      const forbiddenStudentReport = await request(app)
        .get('/api/reports/admin/csv')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(forbiddenStudentReport.status).toBe(403);
      const forbiddenFacultyReport = await request(app)
        .get('/api/reports/student/csv')
        .set('Authorization', `Bearer ${facultyToken}`);
      expect(forbiddenFacultyReport.status).toBe(403);
    });

    it('covers academic create, update, and soft-delete endpoints', async () => {
      const { department, course, section, subject } = await createAcademicFixture();
      const admin = await createUser('admin');
      const token = tokenFor(admin);
      const auth = (method, route) => request(app)[method](route).set('Authorization', `Bearer ${token}`);

      const newDepartment = await auth('post', '/api/academic/departments')
        .send({ name: 'Synthetic Department', code: 'SYN' });
      expect(newDepartment.status).toBe(201);
      const departmentId = newDepartment.body.data._id;
      expect((await auth('put', `/api/academic/departments/${departmentId}`).send({ description: 'Updated' })).status)
        .toBe(200);
      expect((await auth('delete', `/api/academic/departments/${departmentId}`).send({})).status).toBe(200);

      const newCourse = await auth('post', '/api/academic/courses').send({
        name: 'Synthetic Course',
        code: 'SYNC',
        department: department._id,
        duration: 3,
      });
      expect(newCourse.status).toBe(201);
      expect((await auth('put', `/api/academic/courses/${newCourse.body.data._id}`).send({ duration: 4 })).status)
        .toBe(200);
      expect((await auth('delete', `/api/academic/courses/${newCourse.body.data._id}`).send({})).status).toBe(200);

      const newSection = await auth('post', '/api/academic/sections').send({
        name: 'SYN-A',
        course: course._id,
        department: department._id,
        semester: 2,
        academicYear: '2026-27',
      });
      expect(newSection.status).toBe(201);
      expect((await auth('put', `/api/academic/sections/${newSection.body.data._id}`).send({ name: 'SYN-B' })).status)
        .toBe(200);
      expect((await auth('delete', `/api/academic/sections/${newSection.body.data._id}`).send({})).status).toBe(200);

      const newSubject = await auth('post', '/api/subjects').send({
        name: 'Synthetic Subject',
        code: 'SYN101',
        department: department._id,
        course: course._id,
        semester: 1,
      });
      expect(newSubject.status).toBe(201);
      expect((await auth('put', `/api/subjects/${newSubject.body.data._id}`).send({ credits: 4 })).status).toBe(200);
      expect((await auth('delete', `/api/subjects/${newSubject.body.data._id}`).send({})).status).toBe(200);

      const semester = await auth('post', '/api/academic/semesters').send({
        name: 'Synthetic Semester',
        startDate: '2026-08-01',
        endDate: '2026-12-31',
        isCurrent: true,
      });
      expect(semester.status).toBe(201);
      expect((await auth('put', `/api/academic/semesters/${semester.body.data._id}`).send({ name: 'Updated Semester' }))
        .status).toBe(200);

      const faculty = await createUser('faculty', { status: 'approved' });
      const timetable = await auth('post', '/api/academic/timetables').send({
        section: section._id,
        subject: subject._id,
        faculty: faculty._id,
        dayOfWeek: 2,
        startTime: '10:00',
        endTime: '11:00',
        room: 'SYN101',
      });
      expect(timetable.status).toBe(201);
      expect((await auth('put', `/api/academic/timetables/${timetable.body.data._id}`).send({ room: 'SYN102' })).status)
        .toBe(200);
      expect((await auth('delete', `/api/academic/timetables/${timetable.body.data._id}`).send({})).status).toBe(200);
    });
  });

  describe('Student requests and attendance calculations', () => {
    it('submits and reviews leave and correction requests, updating attendance', async () => {
      const { section, subject } = await createAcademicFixture();
      const student = await createUser('student', {
        email: 'requests-student@example.test',
        section: section._id,
      });
      const faculty = await createUser('faculty', {
        email: 'requests-faculty@example.test',
        status: 'approved',
        assignedSections: [section._id],
        assignedSubjects: [subject._id],
      });
      const unassignedFaculty = await createUser('faculty', {
        email: 'unassigned-faculty@example.test',
        status: 'approved',
      });
      await Section.findByIdAndUpdate(section._id, { $addToSet: { students: student._id } });

      const correctionDate = new Date('2026-11-10T00:00:00.000Z');
      const leaveDate = new Date('2026-11-11T00:00:00.000Z');
      await Attendance.create([
        {
          student: student._id,
          subject: subject._id,
          faculty: faculty._id,
          section: section._id,
          date: correctionDate,
          status: 'absent',
        },
        {
          student: student._id,
          subject: subject._id,
          faculty: faculty._id,
          section: section._id,
          date: leaveDate,
          status: 'absent',
        },
      ]);

      const studentToken = tokenFor(student);
      const facultyToken = tokenFor(faculty);
      const unassignedFacultyToken = tokenFor(unassignedFaculty);
      const leaveResponse = await request(app)
        .post('/api/leave')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          subjectId: subject._id.toString(),
          fromDate: '2026-11-11',
          toDate: '2026-11-11',
          reason: 'Synthetic QA leave request',
        });

      expect(leaveResponse.status).toBe(201);
      expect(leaveResponse.body.data.status).toBe('pending');
      expect(leaveResponse.body.data.reportCode).toEqual(expect.any(String));

      const ownLeaves = await request(app)
        .get('/api/leave/my')
        .set('Authorization', `Bearer ${studentToken}`);
      expect(ownLeaves.status).toBe(200);
      expect(ownLeaves.body.data).toHaveLength(1);

      const pendingLeaves = await request(app)
        .get('/api/leave/pending')
        .set('Authorization', `Bearer ${facultyToken}`);
      expect(pendingLeaves.status).toBe(200);
      expect(pendingLeaves.body.data).toHaveLength(1);

      const unassignedPendingLeaves = await request(app)
        .get('/api/leave/pending')
        .set('Authorization', `Bearer ${unassignedFacultyToken}`);
      expect(unassignedPendingLeaves.status).toBe(200);
      expect(unassignedPendingLeaves.body.data).toHaveLength(0);

      const forbiddenLeaveReview = await request(app)
        .put(`/api/leave/${leaveResponse.body.data._id}/review`)
        .set('Authorization', `Bearer ${unassignedFacultyToken}`)
        .send({ status: 'approved', remarks: 'Unauthorized QA attempt' });
      expect(forbiddenLeaveReview.status).toBe(403);

      const reviewLeave = await request(app)
        .put(`/api/leave/${leaveResponse.body.data._id}/review`)
        .set('Authorization', `Bearer ${facultyToken}`)
        .send({ status: 'approved', remarks: 'Synthetic QA approval' });
      expect(reviewLeave.status).toBe(200);
      expect(reviewLeave.body.data.status).toBe('approved');
      expect((await Attendance.findOne({ student: student._id, date: leaveDate })).status).toBe('on_leave');

      const verification = await request(app)
        .get(`/api/leave/verify/${leaveResponse.body.data.reportCode}`);
      expect(verification.status).toBe(200);
      expect(verification.body.data.studentName).toBe('s***');

      const correctionResponse = await request(app)
        .post('/api/correction')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          attendanceId: (await Attendance.findOne({ student: student._id, date: correctionDate }))._id.toString(),
          reason: 'I attended this synthetic class',
          evidence: 'QA evidence note',
        });
      expect(correctionResponse.status).toBe(201);
      expect(correctionResponse.body.data.status).toBe('pending');

      const duplicateCorrection = await request(app)
        .post('/api/correction')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          attendanceId: correctionResponse.body.data.attendance,
          reason: 'Duplicate request',
        });
      expect(duplicateCorrection.status).toBe(400);

      const pendingCorrections = await request(app)
        .get('/api/correction/pending')
        .set('Authorization', `Bearer ${facultyToken}`);
      expect(pendingCorrections.status).toBe(200);
      expect(pendingCorrections.body.data).toHaveLength(1);

      const unassignedPendingCorrections = await request(app)
        .get('/api/correction/pending')
        .set('Authorization', `Bearer ${unassignedFacultyToken}`);
      expect(unassignedPendingCorrections.status).toBe(200);
      expect(unassignedPendingCorrections.body.data).toHaveLength(0);

      const forbiddenCorrectionReview = await request(app)
        .put(`/api/correction/${correctionResponse.body.data._id}/reply`)
        .set('Authorization', `Bearer ${unassignedFacultyToken}`)
        .send({ message: 'Unauthorized QA attempt', action: 'approve', newStatus: 'present' });
      expect(forbiddenCorrectionReview.status).toBe(403);

      const legacyUiPayload = await request(app)
        .put(`/api/correction/${correctionResponse.body.data._id}/reply`)
        .set('Authorization', `Bearer ${facultyToken}`)
        .send({ message: 'Reviewed', status: 'resolved' });
      expect(legacyUiPayload.status).toBe(400);

      const invalidMessage = await request(app)
        .put(`/api/correction/${correctionResponse.body.data._id}/reply`)
        .set('Authorization', `Bearer ${facultyToken}`)
        .send({ action: 'reply', message: 42 });
      expect(invalidMessage.status).toBe(400);

      const reviewCorrection = await request(app)
        .put(`/api/correction/${correctionResponse.body.data._id}/reply`)
        .set('Authorization', `Bearer ${facultyToken}`)
        .send({ message: 'Verified attendance', action: 'approve', newStatus: 'present' });
      expect(reviewCorrection.status).toBe(200);
      expect(reviewCorrection.body.data.status).toBe('approved');
      expect((await Attendance.findById(correctionResponse.body.data.attendance)).status).toBe('present');
      expect(await CorrectionRequest.countDocuments({ student: student._id, status: 'approved' })).toBe(1);

      const publicVerification = await LeaveRequest.findById(leaveResponse.body.data._id);
      expect(publicVerification.status).toBe('approved');
    });

    it('calculates safe, warning, shortage, and what-if attendance percentages', async () => {
      const { section, subject: safeSubject, department, course } = await createAcademicFixture();
      const warningSubject = await Subject.create({
        name: 'Warning Subject',
        code: 'TST102',
        department: department._id,
        course: course._id,
        semester: 1,
      });
      const shortageSubject = await Subject.create({
        name: 'Shortage Subject',
        code: 'TST103',
        department: department._id,
        course: course._id,
        semester: 1,
      });
      const student = await createUser('student', { email: 'percentages@example.test' });
      const faculty = await createUser('faculty', { status: 'approved' });
      const baseDate = new Date('2026-11-01T00:00:00.000Z');
      const records = [];
      const addRecords = (subject, statuses, dayOffset) => {
        statuses.forEach((status, index) => {
          records.push({
            student: student._id,
            subject: subject._id,
            faculty: faculty._id,
            section: section._id,
            date: new Date(baseDate.getTime() + (dayOffset + index) * 86400000),
            status,
          });
        });
      };

      addRecords(safeSubject, ['present', 'present', 'late', 'absent'], 0);
      addRecords(warningSubject, ['present', 'present', 'absent'], 10);
      addRecords(shortageSubject, ['present', 'absent'], 20);
      await Attendance.create(records);

      const token = tokenFor(student);
      const summaryResponse = await request(app)
        .get('/api/attendance/my')
        .set('Authorization', `Bearer ${token}`);
      expect(summaryResponse.status).toBe(200);
      const summaries = Object.fromEntries(
        summaryResponse.body.data.map((summary) => [summary.subjectCode, summary])
      );
      expect(summaries.TST101).toMatchObject({ attended: 3, total: 4, percentage: 75, attendanceStatus: 'safe' });
      expect(summaries.TST102).toMatchObject({ attended: 2, total: 3, percentage: 66.67, attendanceStatus: 'warning' });
      expect(summaries.TST103).toMatchObject({ attended: 1, total: 2, percentage: 50, attendanceStatus: 'shortage' });

      const whatIfResponse = await request(app)
        .get('/api/attendance/whatif')
        .query({ subjectId: warningSubject._id.toString(), additionalAttended: 1, additionalTotal: 1 })
        .set('Authorization', `Bearer ${token}`);
      expect(whatIfResponse.status).toBe(200);
      expect(whatIfResponse.body.data).toMatchObject({
        current: { attended: 2, total: 3, percentage: 66.67 },
        projected: { attended: 3, total: 4, percentage: 75 },
        classesNeeded: 1,
        canMiss: 0,
      });
    });
  });

  it('returns only the authenticated student’s attendance records', async () => {
    const department = await Department.create({ name: 'Test Department', code: 'TST' });
    const course = await Course.create({
      name: 'Test Course',
      code: 'TSTC',
      department: department._id,
      duration: 4,
    });
    const section = await Section.create({
      name: 'TST-A',
      course: course._id,
      department: department._id,
      semester: 1,
      academicYear: '2026-27',
    });
    const subject = await Subject.create({
      name: 'Test Subject',
      code: 'TST101',
      department: department._id,
      course: course._id,
      semester: 1,
    });
    const faculty = await createUser('faculty', { status: 'approved' });
    const student = await createUser('student');
    const otherStudent = await createUser('student');

    await Attendance.create({
      student,
      subject,
      faculty,
      section,
      date: new Date('2026-11-10'),
      status: 'absent',
    });
    await Attendance.create({
      student: otherStudent,
      subject,
      faculty,
      section,
      date: new Date('2026-11-10'),
      status: 'present',
    });

    const response = await request(app)
      .get('/api/attendance/my')
      .set('Authorization', `Bearer ${tokenFor(student)}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].total).toBe(1);
    expect(response.body.data[0].attended).toBe(0);
  });
});

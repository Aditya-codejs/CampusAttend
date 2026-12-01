require('dotenv').config();
const mongoose = require('mongoose');

const User = require('../models/User');
const Department = require('../models/Department');
const Course = require('../models/Course');
const Subject = require('../models/Subject');
const Section = require('../models/Section');
const Semester = require('../models/Semester');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/attendance_system');
    console.log('Connected to MongoDB for seeding...');

    // ===== DEPARTMENTS =====
    const deptData = [
      { name: 'Computer Science & Engineering', code: 'CSE', description: 'Department of Computer Science' },
      { name: 'Electrical Engineering', code: 'EE', description: 'Department of Electrical Engineering' },
      { name: 'Mechanical Engineering', code: 'ME', description: 'Department of Mechanical Engineering' },
      { name: 'Civil Engineering', code: 'CE', description: 'Department of Civil Engineering' },
      { name: 'Electronics & Communication', code: 'ECE', description: 'Department of Electronics' },
    ];

    const departments = {};
    for (const d of deptData) {
      let dept = await Department.findOne({ code: d.code });
      if (!dept) {
        dept = await Department.create(d);
        console.log(`Created department: ${dept.name}`);
      }
      departments[d.code] = dept;
    }

    // ===== COURSES =====
    const courseData = [
      { name: 'B.Tech Computer Science', code: 'BTCS', department: 'CSE', duration: 4 },
      { name: 'B.Tech Electrical Engineering', code: 'BTEE', department: 'EE', duration: 4 },
      { name: 'B.Tech Mechanical Engineering', code: 'BTME', department: 'ME', duration: 4 },
      { name: 'B.Tech Civil Engineering', code: 'BTCE', department: 'CE', duration: 4 },
      { name: 'B.Tech Electronics & Comm', code: 'BTECE', department: 'ECE', duration: 4 },
      { name: 'M.Tech Computer Science', code: 'MTCS', department: 'CSE', duration: 2 },
    ];

    const courses = {};
    for (const c of courseData) {
      let course = await Course.findOne({ code: c.code });
      if (!course) {
        course = await Course.create({ ...c, department: departments[c.department]._id });
        console.log(`Created course: ${course.name}`);
      }
      courses[c.code] = course;
    }

    // ===== SUBJECTS =====
    const subjectData = [
      { name: 'Data Structures & Algorithms', code: 'CSE201', department: 'CSE', course: 'BTCS', semester: 2, credits: 4 },
      { name: 'Object Oriented Programming', code: 'CSE202', department: 'CSE', course: 'BTCS', semester: 2, credits: 3 },
      { name: 'Database Management Systems', code: 'CSE301', department: 'CSE', course: 'BTCS', semester: 3, credits: 4 },
      { name: 'Operating Systems', code: 'CSE302', department: 'CSE', course: 'BTCS', semester: 3, credits: 3 },
      { name: 'Computer Networks', code: 'CSE401', department: 'CSE', course: 'BTCS', semester: 4, credits: 3 },
      { name: 'Software Engineering', code: 'CSE402', department: 'CSE', course: 'BTCS', semester: 4, credits: 3 },
      { name: 'Web Technologies', code: 'CSE403', department: 'CSE', course: 'BTCS', semester: 4, credits: 3 },
      { name: 'Circuit Theory', code: 'EE201', department: 'EE', course: 'BTEE', semester: 2, credits: 4 },
      { name: 'Electrical Machines', code: 'EE301', department: 'EE', course: 'BTEE', semester: 3, credits: 4 },
      { name: 'Engineering Mechanics', code: 'ME201', department: 'ME', course: 'BTME', semester: 2, credits: 4 },
    ];

    const subjects = {};
    for (const s of subjectData) {
      let subject = await Subject.findOne({ code: s.code });
      if (!subject) {
        subject = await Subject.create({
          ...s,
          department: departments[s.department]._id,
          course: courses[s.course]._id,
        });
        console.log(`Created subject: ${subject.name}`);
      }
      subjects[s.code] = subject;
    }

    // ===== CURRENT SEMESTER =====
    let currentSemester = await Semester.findOne({ isCurrent: true });
    if (!currentSemester) {
      currentSemester = await Semester.create({
        name: 'Even Semester 2024-25',
        startDate: new Date('2025-01-01'),
        endDate: new Date('2025-06-30'),
        isActive: true,
        isCurrent: true,
      });
      console.log('Created current semester');
    }

    // ===== SECTIONS =====
    const sectionData = [
      { name: 'CSE-A', course: 'BTCS', department: 'CSE', semester: 4, academicYear: '2024-25' },
      { name: 'CSE-B', course: 'BTCS', department: 'CSE', semester: 4, academicYear: '2024-25' },
      { name: 'EE-A', course: 'BTEE', department: 'EE', semester: 4, academicYear: '2024-25' },
    ];

    const sections = {};
    for (const s of sectionData) {
      let section = await Section.findOne({ name: s.name, academicYear: s.academicYear });
      if (!section) {
        section = await Section.create({
          ...s,
          course: courses[s.course]._id,
          department: departments[s.department]._id,
        });
        console.log(`Created section: ${section.name}`);
      }
      sections[s.name] = section;
    }

    // ===== ADMIN USER =====
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@campusattend.local';
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (adminPassword) {
      let admin = await User.findOne({ email: adminEmail, role: 'admin' });
      if (!admin) {
        admin = await User.create({
          name: process.env.ADMIN_NAME || 'CampusAttend Administrator',
          email: adminEmail,
          password: adminPassword,
          role: 'admin',
          status: 'approved',
          isActive: true,
        });
        console.log(`\n✅ Admin created: ${adminEmail}`);
      } else {
        console.log(`Admin already exists: ${adminEmail}`);
      }
    }

    // ===== DEMO DATA =====
    if (process.env.SEED_DEMO_DATA === 'true' && process.env.NODE_ENV !== 'production') {
      console.log('\nSeeding demo data...');

      // Demo faculty
      const demoFaculty = await User.findOne({ email: 'faculty@demo.com' });
      if (!demoFaculty) {
        await User.create({
          name: 'Dr. Demo Faculty',
          email: 'faculty@demo.com',
          password: 'Faculty@123',
          role: 'faculty',
          employeeId: 'EMP001',
          department: departments['CSE']._id,
          assignedSubjects: [subjects['CSE401']._id, subjects['CSE402']._id],
          assignedSections: [sections['CSE-A']._id],
          status: 'approved',
        });
        console.log('Created demo faculty account');
      }

      // Demo student
      const demoStudent = await User.findOne({ email: 'student@demo.com' });
      if (!demoStudent) {
        const student = await User.create({
          name: 'Demo Student',
          email: 'student@demo.com',
          password: 'Student@123',
          role: 'student',
          rollNumber: 'CS21001',
          course: courses['BTCS']._id,
          section: sections['CSE-A']._id,
          academicYear: '2024-25',
          status: 'approved',
        });
        await Section.findByIdAndUpdate(sections['CSE-A']._id, {
          $addToSet: { students: student._id },
        });
        console.log('Created demo student account');
      }
    }

    console.log('\n✅ Seeding complete!\n');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();

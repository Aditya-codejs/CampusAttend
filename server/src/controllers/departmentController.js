const Department = require('../models/Department');
const Course = require('../models/Course');
const Subject = require('../models/Subject');
const Section = require('../models/Section');
const Semester = require('../models/Semester');
const Timetable = require('../models/Timetable');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// ===== DEPARTMENTS =====
const getDepartments = async (req, res) => {
  const depts = await Department.find({ isActive: true }).sort({ name: 1 });
  sendSuccess(res, depts);
};
const createDepartment = async (req, res) => {
  const dept = await Department.create(req.body);
  sendSuccess(res, dept, 'Department created', 201);
};
const updateDepartment = async (req, res) => {
  const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!dept) return sendError(res, 'Department not found', 404);
  sendSuccess(res, dept, 'Department updated');
};
const deleteDepartment = async (req, res) => {
  const department = await Department.findByIdAndUpdate(req.params.id, { isActive: false });
  if (!department) return sendError(res, 'Department not found', 404);
  sendSuccess(res, null, 'Department deactivated');
};

// ===== COURSES =====
const getCourses = async (req, res) => {
  const filter = { isActive: true };
  if (req.query.departmentId) filter.department = req.query.departmentId;
  const courses = await Course.find(filter).populate('department', 'name code').sort({ name: 1 });
  sendSuccess(res, courses);
};
const createCourse = async (req, res) => {
  const course = await Course.create(req.body);
  sendSuccess(res, course, 'Course created', 201);
};
const updateCourse = async (req, res) => {
  const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!course) return sendError(res, 'Course not found', 404);
  sendSuccess(res, course, 'Course updated');
};
const deleteCourse = async (req, res) => {
  const course = await Course.findByIdAndUpdate(req.params.id, { isActive: false });
  if (!course) return sendError(res, 'Course not found', 404);
  sendSuccess(res, null, 'Course deactivated');
};

// ===== SUBJECTS =====
const getSubjects = async (req, res) => {
  const filter = { isActive: true };
  if (req.query.departmentId) filter.department = req.query.departmentId;
  if (req.query.courseId) filter.course = req.query.courseId;
  if (req.query.semester) filter.semester = req.query.semester;
  if (req.user?.role === 'faculty') {
    filter._id = { $in: req.user.assignedSubjects };
  }
  const subjects = await Subject.find(filter)
    .populate('department', 'name')
    .populate('course', 'name code')
    .sort({ name: 1 });
  sendSuccess(res, subjects);
};
const createSubject = async (req, res) => {
  const subject = await Subject.create(req.body);
  sendSuccess(res, subject, 'Subject created', 201);
};
const updateSubject = async (req, res) => {
  const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!subject) return sendError(res, 'Subject not found', 404);
  sendSuccess(res, subject, 'Subject updated');
};
const deleteSubject = async (req, res) => {
  const subject = await Subject.findByIdAndUpdate(req.params.id, { isActive: false });
  if (!subject) return sendError(res, 'Subject not found', 404);
  sendSuccess(res, null, 'Subject deactivated');
};

// ===== SECTIONS =====
const getSections = async (req, res) => {
  const filter = { isActive: true };
  if (req.query.courseId) filter.course = req.query.courseId;
  if (req.query.departmentId) filter.department = req.query.departmentId;
  if (req.user?.role === 'faculty') {
    filter._id = { $in: req.user.assignedSections };
  }
  const query = Section.find(filter)
    .populate('course', 'name code')
    .populate('department', 'name')
    .sort({ name: 1 });
  if (req.user?.role === 'admin' || req.user?.role === 'faculty') {
    query.populate('students', 'name rollNumber');
  } else {
    query.select('-students');
  }
  const sections = await query;
  sendSuccess(res, sections);
};
const createSection = async (req, res) => {
  const section = await Section.create(req.body);
  sendSuccess(res, section, 'Section created', 201);
};
const updateSection = async (req, res) => {
  const section = await Section.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!section) return sendError(res, 'Section not found', 404);
  sendSuccess(res, section, 'Section updated');
};
const deleteSection = async (req, res) => {
  const section = await Section.findByIdAndUpdate(req.params.id, { isActive: false });
  if (!section) return sendError(res, 'Section not found', 404);
  sendSuccess(res, null, 'Section deactivated');
};

// ===== SEMESTERS =====
const getSemesters = async (req, res) => {
  const semesters = await Semester.find({ isActive: true }).sort({ startDate: -1 });
  sendSuccess(res, semesters);
};
const createSemester = async (req, res) => {
  if (req.body.isCurrent) {
    await Semester.updateMany({}, { isCurrent: false });
  }
  const semester = await Semester.create(req.body);
  sendSuccess(res, semester, 'Semester created', 201);
};
const updateSemester = async (req, res) => {
  if (req.body.isCurrent) {
    await Semester.updateMany({ _id: { $ne: req.params.id } }, { isCurrent: false });
  }
  const semester = await Semester.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!semester) return sendError(res, 'Semester not found', 404);
  sendSuccess(res, semester, 'Semester updated');
};

// ===== TIMETABLES =====
const getTimetables = async (req, res) => {
  const filter = { isActive: true };
  if (req.user.role === 'student') {
    if (!req.user.section) return sendSuccess(res, []);
    if (req.query.sectionId && req.query.sectionId !== req.user.section.toString()) {
      return sendError(res, 'You are not assigned to this section', 403);
    }
    filter.section = req.user.section;
  } else if (req.user.role === 'faculty') {
    const assignedSections = req.user.assignedSections || [];
    const assignedSubjects = req.user.assignedSubjects || [];
    if (!assignedSections.length || !assignedSubjects.length) return sendSuccess(res, []);
    if (req.query.sectionId && !assignedSections.some((id) => id.toString() === req.query.sectionId)) {
      return sendError(res, 'You are not assigned to this section', 403);
    }
    if (req.query.facultyId && req.query.facultyId !== req.user._id.toString()) {
      return sendError(res, 'You may only view your own timetable', 403);
    }
    filter.section = req.query.sectionId || { $in: assignedSections };
    filter.subject = { $in: assignedSubjects };
    filter.faculty = req.user._id;
  } else {
    if (req.query.sectionId) filter.section = req.query.sectionId;
    if (req.query.facultyId) filter.faculty = req.query.facultyId;
  }
  const timetables = await Timetable.find(filter)
    .populate('section', 'name')
    .populate('subject', 'name code')
    .populate('faculty', 'name')
    .sort({ dayOfWeek: 1, startTime: 1 });
  sendSuccess(res, timetables);
};
const createTimetable = async (req, res) => {
  const timetable = await Timetable.create(req.body);
  sendSuccess(res, timetable, 'Timetable entry created', 201);
};
const updateTimetable = async (req, res) => {
  const timetable = await Timetable.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!timetable) return sendError(res, 'Timetable entry not found', 404);
  sendSuccess(res, timetable, 'Timetable updated');
};
const deleteTimetable = async (req, res) => {
  const timetable = await Timetable.findByIdAndUpdate(req.params.id, { isActive: false });
  if (!timetable) return sendError(res, 'Timetable entry not found', 404);
  sendSuccess(res, null, 'Timetable entry removed');
};

module.exports = {
  getDepartments, createDepartment, updateDepartment, deleteDepartment,
  getCourses, createCourse, updateCourse, deleteCourse,
  getSubjects, createSubject, updateSubject, deleteSubject,
  getSections, createSection, updateSection, deleteSection,
  getSemesters, createSemester, updateSemester,
  getTimetables, createTimetable, updateTimetable, deleteTimetable,
};

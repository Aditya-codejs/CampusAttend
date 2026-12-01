const Attendance = require('../models/Attendance');
const User = require('../models/User');
const Subject = require('../models/Subject');
const Section = require('../models/Section');
const Semester = require('../models/Semester');
const mongoose = require('mongoose');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { calculateAttendancePercentage, getAttendanceStatus, getClassesNeeded, getClassesCanMiss } = require('../utils/calculatePercentage');
const { logAction } = require('../services/auditService');
const { createNotification } = require('../services/notificationService');
const { isAssignedToClass, isAssignedToSection } = require('../utils/authorization');

// @desc    Mark attendance for a class
// @route   POST /api/attendance
// @access  Faculty
const markAttendance = async (req, res) => {
  const { sectionId, subjectId, date, records, semesterId } = req.body;
  if (!sectionId || !subjectId || !date || !Array.isArray(records) || records.length === 0) {
    return sendError(res, 'Missing required fields', 400);
  }
  if (!mongoose.isValidObjectId(sectionId) || !mongoose.isValidObjectId(subjectId)) {
    return sendError(res, 'Invalid section or subject', 400);
  }
  if (req.user.role === 'faculty' && !isAssignedToClass(req.user, sectionId, subjectId)) {
    return sendError(res, 'You are not assigned to this section and subject', 403);
  }

  const section = await Section.findOne({ _id: sectionId, isActive: true }).select('course department');
  const subject = await Subject.findOne({ _id: subjectId, isActive: true }).select('course department');
  if (!section || !subject) return sendError(res, 'Section or subject not found', 404);
  if (section.course.toString() !== subject.course.toString()) {
    return sendError(res, 'Subject does not belong to this section’s course', 400);
  }

  const allowedStatuses = ['present', 'absent', 'late', 'on_leave'];
  const studentIds = records.map((record) => record?.studentId);
  if (
    studentIds.some((id) => !mongoose.isValidObjectId(id))
    || new Set(studentIds.map(String)).size !== studentIds.length
    || records.some((record) => !record || typeof record !== 'object'
      || (record.status !== undefined && !allowedStatuses.includes(record.status))
      || (record.remarks !== undefined && typeof record.remarks !== 'string'))
  ) {
    return sendError(res, 'Invalid attendance records', 400);
  }
  const enrolledStudents = await User.find({
    _id: { $in: studentIds },
    role: 'student',
    section: sectionId,
    isActive: true,
  }).select('_id');
  if (enrolledStudents.length !== studentIds.length) {
    return sendError(res, 'Attendance records must belong to active students in this section', 403);
  }

  const attendanceDate = new Date(date);
  if (Number.isNaN(attendanceDate.getTime())) return sendError(res, 'Invalid attendance date', 400);
  attendanceDate.setUTCHours(0, 0, 0, 0);

  const currentSemester = semesterId || (await Semester.findOne({ isCurrent: true }))?._id;

  const operations = records.map((rec) => ({
    updateOne: {
      filter: { student: rec.studentId, subject: subjectId, date: attendanceDate },
      update: {
        $set: {
          student: rec.studentId,
          subject: subjectId,
          faculty: req.user._id,
          section: sectionId,
          date: attendanceDate,
          status: rec.status || 'absent',
          markedAt: new Date(),
          remarks: rec.remarks || '',
          semester: currentSemester,
          isLocked: false,
        },
      },
      upsert: true,
    },
  }));

  await Attendance.bulkWrite(operations);
  await logAction(req.user, 'MARK_ATTENDANCE', 'Attendance', sectionId, { subjectId, date, count: records.length }, req);

  sendSuccess(res, null, `Attendance marked for ${records.length} students`);
};

// @desc    Get student's own attendance summary
// @route   GET /api/attendance/my
// @access  Student
const getMyAttendance = async (req, res) => {
  const minPct = parseFloat(process.env.MIN_ATTENDANCE_PERCENT) || 75;
  const warnPct = parseFloat(process.env.WARNING_ATTENDANCE_PERCENT) || 65;

  const records = await Attendance.find({ student: req.user._id })
    .populate('subject', 'name code credits')
    .populate('faculty', 'name')
    .sort({ date: -1 });

  // Group by subject
  const subjectMap = {};
  records.forEach((rec) => {
    if (!rec.subject) return;
    const key = rec.subject._id.toString();
    if (!subjectMap[key]) {
      subjectMap[key] = {
        subjectId: rec.subject._id,
        subjectName: rec.subject.name,
        subjectCode: rec.subject.code,
        attended: 0,
        total: 0,
        records: [],
      };
    }
    subjectMap[key].total++;
    if (rec.status === 'present' || rec.status === 'late') subjectMap[key].attended++;
    subjectMap[key].records.push({
      id: rec._id,
      date: rec.date,
      status: rec.status,
      remarks: rec.remarks,
    });
  });

  const summary = Object.values(subjectMap).map((s) => {
    const percentage = calculateAttendancePercentage(s.attended, s.total);
    return {
      ...s,
      percentage,
      attendanceStatus: getAttendanceStatus(percentage, minPct, warnPct),
      classesNeeded: getClassesNeeded(s.attended, s.total, minPct),
      canMiss: getClassesCanMiss(s.attended, s.total, minPct),
    };
  });

  sendSuccess(res, summary, 'Attendance fetched');
};

// @desc    Get detailed attendance for a specific subject
// @route   GET /api/attendance/my/subject/:subjectId
// @access  Student
const getMySubjectAttendance = async (req, res) => {
  const records = await Attendance.find({
    student: req.user._id,
    subject: req.params.subjectId,
  })
    .populate('faculty', 'name')
    .sort({ date: -1 });

  const minPct = parseFloat(process.env.MIN_ATTENDANCE_PERCENT) || 75;
  const warnPct = parseFloat(process.env.WARNING_ATTENDANCE_PERCENT) || 65;

  const attended = records.filter((r) => r.status === 'present' || r.status === 'late').length;
  const percentage = calculateAttendancePercentage(attended, records.length);

  sendSuccess(res, {
    records,
    summary: {
      attended,
      total: records.length,
      percentage,
      attendanceStatus: getAttendanceStatus(percentage, minPct, warnPct),
    },
  });
};

// @desc    Get class attendance for faculty
// @route   GET /api/attendance/class/:sectionId/:subjectId
// @access  Faculty
const getClassAttendance = async (req, res) => {
  const { sectionId, subjectId } = req.params;
  const { date, startDate, endDate } = req.query;
  if (req.user.role === 'faculty' && !isAssignedToClass(req.user, sectionId, subjectId)) {
    return sendError(res, 'You are not assigned to this section and subject', 403);
  }

  const filter = { section: sectionId, subject: subjectId };

  if (date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const nextDay = new Date(d);
    nextDay.setDate(nextDay.getDate() + 1);
    filter.date = { $gte: d, $lt: nextDay };
  } else if (startDate && endDate) {
    filter.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
  }

  const records = await Attendance.find(filter)
    .populate('student', 'name rollNumber')
    .sort({ date: -1, 'student.name': 1 });

  sendSuccess(res, records);
};

// @desc    Edit attendance record
// @route   PUT /api/attendance/:id
// @access  Faculty/Admin
const editAttendance = async (req, res) => {
  const record = await Attendance.findById(req.params.id);
  if (!record) return sendError(res, 'Attendance record not found', 404);
  if (req.user.role === 'faculty' && !isAssignedToClass(req.user, record.section, record.subject)) {
    return sendError(res, 'You are not assigned to this section and subject', 403);
  }
  if (req.body.status !== undefined && !['present', 'absent', 'late', 'on_leave'].includes(req.body.status)) {
    return sendError(res, 'Invalid attendance status', 400);
  }
  if (req.body.remarks !== undefined && typeof req.body.remarks !== 'string') {
    return sendError(res, 'Remarks must be a string', 400);
  }
  if (req.body.status === undefined && req.body.remarks === undefined) {
    return sendError(res, 'No attendance changes were provided', 400);
  }

  const editWindowHours = parseInt(process.env.EDIT_WINDOW_HOURS) || 24;
  const windowCutoff = new Date(Date.now() - editWindowHours * 60 * 60 * 1000);

  if (record.isLocked && req.user.role !== 'admin') {
    // Faculty trying to edit after window - requires admin approval
    record.requiresAdminApproval = true;
    if (req.body.remarks !== undefined) record.remarks = req.body.remarks;
    await record.save();
    return sendSuccess(res, record, 'Edit request submitted for admin approval');
  }

  const oldStatus = record.status;
  record.status = req.body.status || record.status;
  if (req.body.remarks !== undefined) record.remarks = req.body.remarks;
  record.isEdited = true;
  record.editedAt = new Date();
  record.editedBy = req.user._id;

  if (req.user.role === 'admin') {
    record.adminApproved = true;
    record.adminApprovedBy = req.user._id;
    record.requiresAdminApproval = false;
  }

  await record.save();

  await logAction(req.user, 'EDIT_ATTENDANCE', 'Attendance', record._id, {
    oldStatus,
    newStatus: record.status,
  }, req);

  sendSuccess(res, record, 'Attendance updated');
};

// @desc    Get defaulter list for a section
// @route   GET /api/attendance/defaulters/:sectionId
// @access  Faculty/Admin
const getDefaulters = async (req, res) => {
  const { sectionId } = req.params;
  const { subjectId } = req.query;
  if (!mongoose.isValidObjectId(sectionId) || (subjectId && !mongoose.isValidObjectId(subjectId))) {
    return sendError(res, 'Invalid section or subject', 400);
  }
  if (req.user.role === 'faculty' && (
    !isAssignedToSection(req.user, sectionId)
    || (subjectId && !isAssignedToClass(req.user, sectionId, subjectId))
  )) {
    return sendError(res, 'You are not assigned to this section and subject', 403);
  }
  const minPct = parseFloat(process.env.MIN_ATTENDANCE_PERCENT) || 75;

  const section = await Section.findById(sectionId).populate('students', 'name rollNumber email');
  if (!section) return sendError(res, 'Section not found', 404);

  const defaulters = [];

  for (const student of section.students) {
    const filter = { student: student._id, section: sectionId };
    if (subjectId) filter.subject = subjectId;
    else if (req.user.role === 'faculty') filter.subject = { $in: req.user.assignedSubjects };

    const records = await Attendance.find(filter);
    const attended = records.filter((r) => r.status === 'present' || r.status === 'late').length;
    const percentage = calculateAttendancePercentage(attended, records.length);

    if (percentage < minPct) {
      defaulters.push({
        student: { id: student._id, name: student.name, rollNumber: student.rollNumber, email: student.email },
        attended,
        total: records.length,
        percentage,
        shortage: minPct - percentage,
      });
    }
  }

  sendSuccess(res, defaulters);
};

// @desc    What-if calculator for student
// @route   GET /api/attendance/whatif
// @access  Student
const whatIfCalculator = async (req, res) => {
  const { subjectId, additionalAttended, additionalTotal } = req.query;
  if (!mongoose.isValidObjectId(subjectId)) {
    return sendError(res, 'A valid subjectId is required', 400);
  }
  const parseCount = (value) => {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
    const parsed = Number(value);
    return Number.isSafeInteger(parsed) ? parsed : null;
  };
  const extraAttendedValue = parseCount(additionalAttended);
  const extraTotalValue = parseCount(additionalTotal);
  if (extraAttendedValue === null || extraTotalValue === null) {
    return sendError(res, 'Additional attendance counts must be non-negative integers', 400);
  }
  const extraAttended = extraAttendedValue ?? 0;
  const extraTotal = extraTotalValue ?? extraAttended;
  if (extraAttended > extraTotal || extraTotal > 10000) {
    return sendError(res, 'Additional attendance counts are inconsistent or too large', 400);
  }
  const minPct = parseFloat(process.env.MIN_ATTENDANCE_PERCENT) || 75;

  const records = await Attendance.find({
    student: req.user._id,
    subject: subjectId,
  });

  const attended = records.filter((r) => r.status === 'present' || r.status === 'late').length;
  const total = records.length;

  const projectedAttended = attended + extraAttended;
  const projectedTotal = total + extraTotal;

  const currentPct = calculateAttendancePercentage(attended, total);
  const projectedPct = calculateAttendancePercentage(projectedAttended, projectedTotal);

  sendSuccess(res, {
    current: { attended, total, percentage: currentPct },
    projected: { attended: projectedAttended, total: projectedTotal, percentage: projectedPct },
    classesNeeded: getClassesNeeded(attended, total, minPct),
    canMiss: getClassesCanMiss(attended, total, minPct),
  });
};

module.exports = {
  markAttendance,
  getMyAttendance,
  getMySubjectAttendance,
  getClassAttendance,
  editAttendance,
  getDefaulters,
  whatIfCalculator,
};

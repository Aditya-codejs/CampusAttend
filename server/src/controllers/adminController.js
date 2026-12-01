const mongoose = require('mongoose');
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const AuditLog = require('../models/AuditLog');
const Department = require('../models/Department');
const Section = require('../models/Section');
const Subject = require('../models/Subject');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { logAction } = require('../services/auditService');
const { sendFacultyApprovedEmail, sendFacultyRejectedEmail } = require('../services/emailService');
const { createNotification } = require('../services/notificationService');
const { calculateAttendancePercentage } = require('../utils/calculatePercentage');

const parsePagination = (pageValue, limitValue, maxLimit = 100) => {
  const page = Number(pageValue);
  const limit = Number(limitValue);
  const skip = (page - 1) * limit;
  if (!Number.isSafeInteger(page) || page < 1
    || !Number.isSafeInteger(limit) || limit < 1 || limit > maxLimit
    || !Number.isSafeInteger(skip)) {
    return null;
  }
  return { page, limit, skip };
};

const parseDateRange = (startDate, endDate) => {
  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;
  if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))
    || (start && end && start > end)) {
    return null;
  }
  return { start, end };
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// @desc    Get pending faculty registrations
// @route   GET /api/admin/faculty-approvals
// @access  Admin
const getFacultyApprovals = async (req, res) => {
  const { status = 'pending' } = req.query;
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return sendError(res, 'Invalid faculty status filter', 400);
  }
  const faculty = await User.find({ role: 'faculty', status })
    .populate('department', 'name code')
    .sort({ createdAt: -1 });
  sendSuccess(res, faculty);
};

// @desc    Approve or reject faculty
// @route   PUT /api/admin/faculty-approvals/:id
// @access  Admin
const reviewFacultyApproval = async (req, res) => {
  const { action, reason } = req.body; // action: approve/reject
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 'Invalid faculty identifier', 400);
  if (!['approve', 'reject'].includes(action)) return sendError(res, 'Invalid action', 400);
  const faculty = await User.findById(req.params.id);
  if (!faculty || faculty.role !== 'faculty') return sendError(res, 'Faculty not found', 404);

  if (action === 'approve') {
    faculty.status = 'approved';
    await faculty.save();
    await sendFacultyApprovedEmail(faculty.email, faculty.name).catch(() => {});
    await createNotification(faculty._id, 'Account Approved', 'Your faculty account has been approved. You can now log in.', 'success');
  } else if (action === 'reject') {
    faculty.status = 'rejected';
    faculty.rejectionReason = reason || '';
    await faculty.save();
    await sendFacultyRejectedEmail(faculty.email, faculty.name, reason).catch(() => {});
  }

  await logAction(req.user, `FACULTY_${action.toUpperCase()}`, 'User', faculty._id, { reason }, req);
  sendSuccess(res, faculty, `Faculty ${action}d`);
};

// @desc    Get master attendance registry
// @route   GET /api/admin/attendance
// @access  Admin
const getAttendanceRegistry = async (req, res) => {
  const { studentId, subjectId, sectionId, startDate, endDate, status, page = 1, limit = 50 } = req.query;
  const pagination = parsePagination(page, limit);
  const dateRange = parseDateRange(startDate, endDate);
  if (!pagination) return sendError(res, 'Invalid pagination parameters', 400);
  if (!dateRange) return sendError(res, 'Invalid date range', 400);
  if ([studentId, subjectId, sectionId].some((id) => id && !mongoose.isValidObjectId(id))) {
    return sendError(res, 'Invalid resource identifier', 400);
  }
  if (status && !['present', 'absent', 'late', 'on_leave'].includes(status)) {
    return sendError(res, 'Invalid attendance status', 400);
  }
  const filter = {};
  if (studentId) filter.student = studentId;
  if (subjectId) filter.subject = subjectId;
  if (sectionId) filter.section = sectionId;
  if (status) filter.status = status;
  if (startDate || endDate) {
    filter.date = {};
    if (dateRange.start) filter.date.$gte = dateRange.start;
    if (dateRange.end) filter.date.$lte = dateRange.end;
  }

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .populate('student', 'name rollNumber')
      .populate('subject', 'name code')
      .populate('faculty', 'name')
      .populate('section', 'name')
      .sort({ date: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Attendance.countDocuments(filter),
  ]);

  sendSuccess(res, {
    records,
    total,
    page: pagination.page,
    pages: Math.ceil(total / pagination.limit),
  });
};

// @desc    Approve admin-required attendance edit
// @route   PUT /api/admin/attendance/:id/approve-edit
// @access  Admin
const approveAttendanceEdit = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 'Invalid attendance identifier', 400);
  const record = await Attendance.findById(req.params.id);
  if (!record) return sendError(res, 'Record not found', 404);

  const { status, remarks } = req.body;
  if (status && !['present', 'absent', 'late', 'on_leave'].includes(status)) {
    return sendError(res, 'Invalid attendance status', 400);
  }
  if (status) record.status = status;
  if (remarks !== undefined) record.remarks = remarks;
  record.adminApproved = true;
  record.adminApprovedBy = req.user._id;
  record.requiresAdminApproval = false;
  record.isEdited = true;
  record.editedAt = new Date();
  record.editedBy = req.user._id;

  await record.save();
  await logAction(req.user, 'APPROVE_ATTENDANCE_EDIT', 'Attendance', record._id, { status, remarks }, req);
  sendSuccess(res, record, 'Attendance edit approved');
};

// @desc    Condone student attendance shortage
// @route   PUT /api/admin/attendance/:studentId/condone
// @access  Admin
const condoneShortage = async (req, res) => {
  const { subjectId, remarks } = req.body;
  const { studentId } = req.params;
  if (!mongoose.isValidObjectId(studentId) || !mongoose.isValidObjectId(subjectId)) {
    return sendError(res, 'Invalid student or subject identifier', 400);
  }
  if (typeof remarks !== 'string' || !remarks.trim()) {
    return sendError(res, 'Remarks are required', 400);
  }
  const student = await User.findOne({ _id: studentId, role: 'student' }).select('_id');
  const subject = await Subject.findOne({ _id: subjectId, isActive: true }).select('_id');
  if (!student || !subject) return sendError(res, 'Student or subject not found', 404);

  const result = await Attendance.updateMany(
    { student: studentId, subject: subjectId },
    { $set: { remarks: `Condoned by admin: ${remarks.trim()}` } }
  );
  if (result.matchedCount === 0) return sendError(res, 'Attendance records not found', 404);

  await logAction(req.user, 'CONDONE_SHORTAGE', 'User', studentId, { subjectId, remarks }, req);
  sendSuccess(res, null, 'Shortage condoned');
};

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Admin
const getAllUsers = async (req, res) => {
  const { role, search, page = 1, limit = 20 } = req.query;
  const pagination = parsePagination(page, limit);
  if (!pagination) return sendError(res, 'Invalid pagination parameters', 400);
  if (role && !['student', 'faculty', 'admin'].includes(role)) {
    return sendError(res, 'Invalid role filter', 400);
  }
  const filter = {};
  if (role) filter.role = role;
  if (search) {
    const safeSearch = escapeRegex(search);
    filter.$or = [
      { name: { $regex: safeSearch, $options: 'i' } },
      { email: { $regex: safeSearch, $options: 'i' } },
      { rollNumber: { $regex: safeSearch, $options: 'i' } },
      { employeeId: { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter)
      .populate('course', 'name code')
      .populate('department', 'name code')
      .populate('assignedSubjects', 'name code')
      .populate('assignedSections', 'name')
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    User.countDocuments(filter),
  ]);

  sendSuccess(res, {
    users,
    total,
    page: pagination.page,
    pages: Math.ceil(total / pagination.limit),
  });
};

const updateFacultyAssignments = async (req, res) => {
  const { assignedSectionIds, assignedSubjectIds } = req.body;
  if (!Array.isArray(assignedSectionIds) || !Array.isArray(assignedSubjectIds)) {
    return sendError(res, 'Section and subject assignments must be arrays', 400);
  }
  if (!mongoose.isValidObjectId(req.params.id)
    || [...assignedSectionIds, ...assignedSubjectIds].some((id) => !mongoose.isValidObjectId(id))) {
    return sendError(res, 'Invalid faculty, section, or subject identifier', 400);
  }

  const faculty = await User.findOne({ _id: req.params.id, role: 'faculty' });
  if (!faculty) return sendError(res, 'Faculty not found', 404);

  const sectionIds = [...new Set(assignedSectionIds.map(String))];
  const subjectIds = [...new Set(assignedSubjectIds.map(String))];
  const [sections, subjects] = await Promise.all([
    Section.find({ _id: { $in: sectionIds }, isActive: true }).select('_id'),
    Subject.find({ _id: { $in: subjectIds }, isActive: true }).select('_id'),
  ]);
  if (sections.length !== sectionIds.length || subjects.length !== subjectIds.length) {
    return sendError(res, 'One or more selected sections or subjects do not exist', 400);
  }

  faculty.assignedSections = sections.map((section) => section._id);
  faculty.assignedSubjects = subjects.map((subject) => subject._id);
  await faculty.save();
  await logAction(req.user, 'UPDATE_FACULTY_ASSIGNMENTS', 'User', faculty._id, {
    assignedSectionIds: sectionIds,
    assignedSubjectIds: subjectIds,
  }, req);

  sendSuccess(res, faculty, 'Faculty assignments updated');
};

// @desc    Toggle user active status
// @route   PUT /api/admin/users/:id/toggle-active
// @access  Admin
const toggleUserActive = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 'Invalid user identifier', 400);
  if (req.params.id === req.user._id.toString()) {
    return sendError(res, 'You cannot deactivate your own account', 400);
  }
  const user = await User.findById(req.params.id);
  if (!user) return sendError(res, 'User not found', 404);
  user.isActive = !user.isActive;
  await user.save();
  await logAction(req.user, user.isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER', 'User', user._id, {}, req);
  sendSuccess(res, { isActive: user.isActive }, `User ${user.isActive ? 'activated' : 'deactivated'}`);
};

// @desc    Get paginated audit logs
// @route   GET /api/admin/audit-logs
// @access  Admin
const getAuditLogs = async (req, res) => {
  const { action, actorId, startDate, endDate, page = 1, limit = 50 } = req.query;
  const pagination = parsePagination(page, limit);
  const dateRange = parseDateRange(startDate, endDate);
  if (!pagination) return sendError(res, 'Invalid pagination parameters', 400);
  if (!dateRange) return sendError(res, 'Invalid date range', 400);
  if (actorId && !mongoose.isValidObjectId(actorId)) return sendError(res, 'Invalid actor identifier', 400);
  const filter = {};
  if (action) filter.action = { $regex: escapeRegex(action), $options: 'i' };
  if (actorId) filter.actor = actorId;
  if (startDate || endDate) {
    filter.timestamp = {};
    if (dateRange.start) filter.timestamp.$gte = dateRange.start;
    if (dateRange.end) filter.timestamp.$lte = dateRange.end;
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ timestamp: -1 }).skip(pagination.skip).limit(pagination.limit),
    AuditLog.countDocuments(filter),
  ]);

  sendSuccess(res, {
    logs,
    total,
    page: pagination.page,
    pages: Math.ceil(total / pagination.limit),
  });
};

// @desc    Dashboard analytics stats
// @route   GET /api/admin/stats
// @access  Admin
const getDashboardStats = async (req, res) => {
  const [totalStudents, totalFaculty, totalDepts, pendingFaculty, totalAttendance, totalAbsent, sections] =
    await Promise.all([
      User.countDocuments({ role: 'student', isActive: true }),
      User.countDocuments({ role: 'faculty', status: 'approved', isActive: true }),
      Department.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'faculty', status: 'pending' }),
      Attendance.countDocuments({}),
      Attendance.countDocuments({ status: 'absent' }),
      Section.find({ isActive: true }).select('name academicYear'),
    ]);

  const overallPct = totalAttendance > 0
    ? Math.round(((totalAttendance - totalAbsent) / totalAttendance) * 100)
    : 0;

  // Trend: last 7 days attendance
  const trend = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const nextD = new Date(d);
    nextD.setDate(nextD.getDate() + 1);

    const [present, absent, late] = await Promise.all([
      Attendance.countDocuments({ date: { $gte: d, $lt: nextD }, status: 'present' }),
      Attendance.countDocuments({ date: { $gte: d, $lt: nextD }, status: 'absent' }),
      Attendance.countDocuments({ date: { $gte: d, $lt: nextD }, status: 'late' }),
    ]);

    trend.push({
      date: d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' }),
      present,
      absent,
      late,
    });
  }

  sendSuccess(res, {
    counts: { totalStudents, totalFaculty, totalDepts, pendingFaculty, sections: sections.length },
    overallAttendancePercent: overallPct,
    trend,
  });
};

module.exports = {
  getFacultyApprovals,
  reviewFacultyApproval,
  getAttendanceRegistry,
  approveAttendanceEdit,
  condoneShortage,
  getAllUsers,
  toggleUserActive,
  updateFacultyAssignments,
  getAuditLogs,
  getDashboardStats,
};

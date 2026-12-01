const LeaveRequest = require('../models/LeaveRequest');
const Attendance = require('../models/Attendance');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { logAction } = require('../services/auditService');
const { createNotification } = require('../services/notificationService');
const { sendLeaveStatusEmail } = require('../services/emailService');
const generateReportCode = require('../utils/generateReportCode');
const { isAssignedToSection, isAssignedToClass } = require('../utils/authorization');
const mongoose = require('mongoose');
const User = require('../models/User');
const Section = require('../models/Section');
const Subject = require('../models/Subject');

// @desc    Submit leave request
// @route   POST /api/leave
// @access  Student
const submitLeave = async (req, res) => {
  const { subjectId, fromDate, toDate, reason } = req.body;
  if (typeof reason !== 'string' || !reason.trim()) {
    return sendError(res, 'A reason is required', 400);
  }
  const start = new Date(fromDate);
  const end = new Date(toDate);
  if (!fromDate || !toDate || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return sendError(res, 'A valid leave date range is required', 400);
  }
  if (subjectId && !mongoose.isValidObjectId(subjectId)) {
    return sendError(res, 'Invalid subject', 400);
  }
  if (subjectId) {
    const subject = await Subject.findOne({ _id: subjectId, isActive: true }).select('course');
    if (!subject) return sendError(res, 'Subject not found', 404);
    if (req.user.course && subject.course.toString() !== req.user.course.toString()) {
      return sendError(res, 'Subject is not part of your course', 400);
    }
  }

  const attachments = req.files
    ? req.files.map((f) => ({ filename: f.originalname, path: `/uploads/${f.filename}`, mimetype: f.mimetype }))
    : [];

  const reportCode = generateReportCode();

  const leave = await LeaveRequest.create({
    student: req.user._id,
    subject: subjectId || undefined,
    fromDate: start,
    toDate: end,
    reason: reason.trim(),
    attachments,
    reportCode,
  });

  await logAction(req.user, 'SUBMIT_LEAVE', 'LeaveRequest', leave._id, { fromDate, toDate }, req);
  sendSuccess(res, leave, 'Leave request submitted', 201);
};

// @desc    Get student's own leaves
// @route   GET /api/leave/my
// @access  Student
const getMyLeaves = async (req, res) => {
  const leaves = await LeaveRequest.find({ student: req.user._id })
    .populate('subject', 'name code')
    .populate('reviewedBy', 'name')
    .sort({ createdAt: -1 });
  sendSuccess(res, leaves);
};

// @desc    Get pending leaves for faculty to review
// @route   GET /api/leave/pending
// @access  Faculty/Admin
const getPendingLeaves = async (req, res) => {
  const { sectionId, status = 'pending' } = req.query;
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return sendError(res, 'Invalid leave status', 400);
  }
  if (sectionId && !mongoose.isValidObjectId(sectionId)) {
    return sendError(res, 'Invalid section', 400);
  }

  const studentFilter = {};
  if (req.user.role === 'faculty') {
    const assignedSectionIds = req.user.assignedSections || [];
    if (sectionId && !isAssignedToSection(req.user, sectionId)) {
      return sendError(res, 'You are not assigned to this section', 403);
    }
    if (!assignedSectionIds.length) return sendSuccess(res, []);
    const sections = await Section.find({
      _id: { $in: sectionId ? [sectionId] : assignedSectionIds },
      isActive: true,
    }).select('students');
    const studentIds = sections.flatMap((s) => s.students);
    studentFilter.student = { $in: studentIds };
    studentFilter.$or = [
      { subject: null },
      { subject: { $in: req.user.assignedSubjects || [] } },
    ];
  } else if (sectionId) {
    const students = await User.find({ role: 'student', section: sectionId }).distinct('_id');
    studentFilter.student = { $in: students };
  }

  const leaves = await LeaveRequest.find({ ...studentFilter, status })
    .populate('student', 'name rollNumber email')
    .populate('subject', 'name code')
    .sort({ createdAt: -1 });

  sendSuccess(res, leaves);
};

// @desc    Review leave request (approve/reject)
// @route   PUT /api/leave/:id/review
// @access  Faculty/Admin
const reviewLeave = async (req, res) => {
  const { status, remarks } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return sendError(res, 'Leave status must be approved or rejected', 400);
  }
  if (remarks !== undefined && typeof remarks !== 'string') {
    return sendError(res, 'Remarks must be a string', 400);
  }

  const leave = await LeaveRequest.findById(req.params.id).populate('student', 'name email section');
  if (!leave) return sendError(res, 'Leave request not found', 404);

  if (leave.status !== 'pending') return sendError(res, 'Leave has already been reviewed', 400);
  if (req.user.role === 'faculty') {
    const assigned = leave.subject
      ? isAssignedToClass(req.user, leave.student.section, leave.subject)
      : isAssignedToSection(req.user, leave.student.section);
    if (!assigned) return sendError(res, 'You are not assigned to this student’s section and subject', 403);
  }

  leave.status = status;
  leave.remarks = remarks || '';
  leave.reviewedBy = req.user._id;
  leave.reviewedAt = new Date();
  await leave.save();

  // If approved, update attendance records to 'on_leave'
  if (status === 'approved') {
    const startDate = new Date(leave.fromDate);
    const endDate = new Date(leave.toDate);

    await Attendance.updateMany(
      {
        student: leave.student._id,
        date: { $gte: startDate, $lte: endDate },
        ...(leave.subject ? { subject: leave.subject } : {}),
      },
      { status: 'on_leave', remarks: `Leave approved: ${remarks || ''}` }
    );
  }

  // Notify student
  await createNotification(
    leave.student._id,
    `Leave Request ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    `Your leave request from ${leave.fromDate.toLocaleDateString()} to ${leave.toDate.toLocaleDateString()} has been ${status}.`,
    status === 'approved' ? 'success' : 'danger',
    '/student/leaves'
  );

  await sendLeaveStatusEmail(
    leave.student.email,
    leave.student.name,
    status,
    leave.fromDate.toLocaleDateString(),
    leave.toDate.toLocaleDateString(),
    remarks
  ).catch(() => {});

  await logAction(req.user, 'REVIEW_LEAVE', 'LeaveRequest', leave._id, { status, remarks }, req);
  sendSuccess(res, leave, `Leave ${status}`);
};

// @desc    Public verification of leave
// @route   GET /api/leave/verify/:code
// @access  Public
const verifyLeave = async (req, res) => {
  const leave = await LeaveRequest.findOne({ reportCode: req.params.code })
    .populate('student', 'name rollNumber')
    .populate('subject', 'name code');

  if (!leave) return sendError(res, 'Invalid verification code', 404);

  // Return masked data
  sendSuccess(res, {
    reportCode: leave.reportCode,
    studentName: leave.student?.name ? leave.student.name[0] + '***' : 'N/A',
    rollNumber: leave.student?.rollNumber ? `${leave.student.rollNumber[0]}***` : 'N/A',
    subject: leave.subject?.name || 'All Subjects',
    fromDate: leave.fromDate,
    toDate: leave.toDate,
    status: leave.status,
    createdAt: leave.createdAt,
  });
};

module.exports = { submitLeave, getMyLeaves, getPendingLeaves, reviewLeave, verifyLeave };

const CorrectionRequest = require('../models/CorrectionRequest');
const Attendance = require('../models/Attendance');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { logAction } = require('../services/auditService');
const { createNotification } = require('../services/notificationService');
const { sendCorrectionUpdateEmail } = require('../services/emailService');
const { isAssignedToClass } = require('../utils/authorization');
const mongoose = require('mongoose');

// @desc    Submit correction request
// @route   POST /api/correction
// @access  Student
const submitCorrection = async (req, res) => {
  const { attendanceId, reason, evidence } = req.body;
  if (!mongoose.isValidObjectId(attendanceId)) {
    return sendError(res, 'A valid attendanceId is required', 400);
  }
  if (typeof reason !== 'string' || !reason.trim()) {
    return sendError(res, 'A correction reason is required', 400);
  }
  if (evidence !== undefined && typeof evidence !== 'string') {
    return sendError(res, 'Evidence must be a string', 400);
  }

  const attendance = await Attendance.findById(attendanceId);
  if (!attendance) return sendError(res, 'Attendance record not found', 404);

  if (attendance.student.toString() !== req.user._id.toString()) {
    return sendError(res, 'Not authorized to request correction for this record', 403);
  }

  const existing = await CorrectionRequest.findOne({ attendance: attendanceId, status: 'pending' });
  if (existing) return sendError(res, 'A pending correction request already exists for this record', 400);

  const correction = await CorrectionRequest.create({
    student: req.user._id,
    attendance: attendanceId,
    reason: reason.trim(),
    evidence: evidence || '',
    thread: [{ sender: req.user._id, senderName: req.user.name, message: reason }],
  });

  await logAction(req.user, 'SUBMIT_CORRECTION', 'CorrectionRequest', correction._id, { attendanceId }, req);
  sendSuccess(res, correction, 'Correction request submitted', 201);
};

// @desc    Get student's correction requests
// @route   GET /api/correction/my
// @access  Student
const getMyCorrections = async (req, res) => {
  const corrections = await CorrectionRequest.find({ student: req.user._id })
    .populate({ path: 'attendance', populate: { path: 'subject', select: 'name code' } })
    .populate('resolvedBy', 'name')
    .sort({ createdAt: -1 });
  sendSuccess(res, corrections);
};

// @desc    Get pending correction requests for faculty
// @route   GET /api/correction/pending
// @access  Faculty/Admin
const getPendingCorrections = async (req, res) => {
  const { status = 'pending' } = req.query;
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return sendError(res, 'Invalid correction status', 400);
  }
  const filter = { status };
  if (req.user.role === 'faculty') {
    if (!req.user.assignedSections.length || !req.user.assignedSubjects.length) {
      return sendSuccess(res, []);
    }
    const attendanceIds = await Attendance.distinct('_id', {
      section: { $in: req.user.assignedSections },
      subject: { $in: req.user.assignedSubjects },
    });
    filter.attendance = { $in: attendanceIds };
  }

  const corrections = await CorrectionRequest.find(filter)
    .populate('student', 'name rollNumber email')
    .populate({ path: 'attendance', populate: { path: 'subject', select: 'name code' } })
    .sort({ createdAt: -1 });
  sendSuccess(res, corrections);
};

// @desc    Reply and resolve correction request
// @route   PUT /api/correction/:id/reply
// @access  Faculty/Admin
const replyToCorrection = async (req, res) => {
  const { message, action } = req.body; // action: approve/reject/reply
  if (!['approve', 'reject', 'reply'].includes(action)) {
    return sendError(res, 'Invalid correction action', 400);
  }
  if (typeof message !== 'string' || !message.trim()) {
    return sendError(res, 'Reply message is required', 400);
  }
  const { newStatus } = req.body;
  if (newStatus && !['present', 'absent', 'late', 'on_leave'].includes(newStatus)) {
    return sendError(res, 'Invalid attendance status', 400);
  }

  const correction = await CorrectionRequest.findById(req.params.id).populate('student', 'name email');
  if (!correction) return sendError(res, 'Correction request not found', 404);
  if (!correction.student) return sendError(res, 'Correction student not found', 404);
  if (action !== 'reply' && correction.status !== 'pending') {
    return sendError(res, 'Correction request has already been reviewed', 400);
  }
  if (newStatus && action !== 'approve') {
    return sendError(res, 'Attendance status can only be set when approving', 400);
  }
  const attendance = await Attendance.findById(correction.attendance).select('student section subject');
  if (!attendance || attendance.student.toString() !== correction.student._id.toString()) {
    return sendError(res, 'Correction attendance record not found', 404);
  }
  if (req.user.role === 'faculty') {
    if (!isAssignedToClass(req.user, attendance.section, attendance.subject)) {
      return sendError(res, 'You are not assigned to this student’s section and subject', 403);
    }
  }

  correction.thread.push({
    sender: req.user._id,
    senderName: req.user.name,
    message,
    timestamp: new Date(),
  });

  if (action === 'approve') {
    correction.status = 'approved';
    correction.resolvedBy = req.user._id;
    correction.resolvedAt = new Date();

    // Update the attendance record
    await Attendance.findByIdAndUpdate(correction.attendance, {
      status: newStatus || 'present',
      isEdited: true,
      editedAt: new Date(),
      editedBy: req.user._id,
      remarks: `Correction approved: ${message}`,
    });
  } else if (action === 'reject') {
    correction.status = 'rejected';
    correction.resolvedBy = req.user._id;
    correction.resolvedAt = new Date();
  }

  await correction.save();

  if (action !== 'reply') {
    await createNotification(
      correction.student._id,
      `Correction Request ${correction.status}`,
      message,
      correction.status === 'approved' ? 'success' : 'danger',
      '/student/attendance'
    );

    await sendCorrectionUpdateEmail(
      correction.student.email,
      correction.student.name,
      correction.status,
      message
    ).catch(() => {});
  }

  await logAction(req.user, 'CORRECTION_REPLY', 'CorrectionRequest', correction._id, { action, message }, req);
  sendSuccess(res, correction, 'Reply sent');
};

module.exports = { submitCorrection, getMyCorrections, getPendingCorrections, replyToCorrection };

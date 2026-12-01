const User = require('../models/User');
const Department = require('../models/Department');
const Course = require('../models/Course');
const Subject = require('../models/Subject');
const Section = require('../models/Section');
const Semester = require('../models/Semester');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { sendWelcomeEmail } = require('../services/emailService');
const { logAction } = require('../services/auditService');
const crypto = require('crypto');

// @desc    Register student
// @route   POST /api/auth/register/student
// @access  Public
const registerStudent = async (req, res) => {
  const { name, email, password, rollNumber, courseId, sectionId, academicYear, phone } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) return sendError(res, 'Email already registered', 400);

  if (rollNumber) {
    const existingRoll = await User.findOne({ rollNumber });
    if (existingRoll) return sendError(res, 'Roll number already registered', 400);
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'student',
    rollNumber,
    course: courseId,
    section: sectionId,
    academicYear,
    phone,
    enrollmentDate: new Date(),
    status: 'approved',
  });

  // Add student to section
  if (sectionId) {
    await Section.findByIdAndUpdate(sectionId, { $addToSet: { students: user._id } });
  }

  await sendWelcomeEmail(email, name, 'student').catch(() => {});
  await logAction(user, 'STUDENT_REGISTER', 'User', user._id, { email }, req);

  const token = user.getSignedJwtToken();
  sendSuccess(res, { token, user: { id: user._id, name, email, role: 'student' } }, 'Registration successful', 201);
};

// @desc    Register faculty
// @route   POST /api/auth/register/faculty
// @access  Public
const registerFaculty = async (req, res) => {
  const { name, email, password, employeeId, departmentId, phone } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) return sendError(res, 'Email already registered', 400);

  if (employeeId) {
    const existingEmp = await User.findOne({ employeeId });
    if (existingEmp) return sendError(res, 'Employee ID already registered', 400);
  }

  const user = await User.create({
    name,
    email,
    password,
    role: 'faculty',
    employeeId,
    department: departmentId,
    phone,
    status: 'pending',
  });

  await sendWelcomeEmail(email, name, 'faculty').catch(() => {});
  await logAction(user, 'FACULTY_REGISTER', 'User', user._id, { email, employeeId }, req);

  sendSuccess(res, { user: { id: user._id, name, email, role: 'faculty', status: 'pending' } }, 'Registration submitted. Awaiting admin approval.', 201);
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

  if (!normalizedEmail || typeof password !== 'string' || !password) {
    return sendError(res, 'Please provide email and password', 400);
  }

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) return sendError(res, 'Invalid credentials', 401);

  const isMatch = await user.matchPassword(password);
  if (!isMatch) return sendError(res, 'Invalid credentials', 401);

  if (!user.isActive) return sendError(res, 'Your account has been deactivated', 401);

  if (user.role === 'faculty' && user.status === 'pending') {
    return sendError(res, 'Your faculty account is pending admin approval', 403);
  }

  if (user.role === 'faculty' && user.status === 'rejected') {
    return sendError(res, 'Your faculty registration was rejected', 403);
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  await logAction(user, 'LOGIN', 'User', user._id, { email: normalizedEmail }, req);

  const token = user.getSignedJwtToken();
  const userData = {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    profilePicture: user.profilePicture,
  };

  sendSuccess(res, { token, user: userData }, 'Login successful');
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('course', 'name code')
    .populate('section', 'name')
    .populate('department', 'name code')
    .populate('assignedSubjects', 'name code')
    .populate('assignedSections', 'name');

  sendSuccess(res, user, 'Profile fetched');
};

// @desc    Update profile
// @route   PUT /api/auth/me
// @access  Private
const updateProfile = async (req, res) => {
  const { name, phone } = req.body;
  const updateData = {};
  if (name) updateData.name = name;
  if (phone) updateData.phone = phone;
  if (req.file) updateData.profilePicture = `/uploads/${req.file.filename}`;

  const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true });
  await logAction(req.user, 'PROFILE_UPDATE', 'User', req.user._id, updateData, req);
  sendSuccess(res, user, 'Profile updated');
};

// @desc    Change password
// @route   PUT /api/auth/me/password
// @access  Private
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) return sendError(res, 'User not found', 404);

  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) return sendError(res, 'Current password is incorrect', 401);

  user.password = newPassword;
  await user.save();

  await logAction(req.user, 'PASSWORD_CHANGE', 'User', req.user._id, {}, req);
  sendSuccess(res, null, 'Password changed successfully');
};

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  const { email } = req.body;
  if (typeof email !== 'string' || !email.trim()) {
    return sendError(res, 'Please provide an email address', 400);
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() });

  const responseMessage = 'If an account exists for that email, a password reset email has been sent';
  if (!user) return sendSuccess(res, null, responseMessage);

  const resetToken = user.getResetPasswordToken();
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  const { sendPasswordResetEmail } = require('../services/emailService');
  await sendPasswordResetEmail(user.email, user.name, resetUrl).catch(() => {});

  sendSuccess(res, null, responseMessage);
};

// @desc    Reset password
// @route   PUT /api/auth/reset-password/:token
// @access  Public
const resetPassword = async (req, res) => {
  const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpire: { $gt: Date.now() },
  });

  if (!user) return sendError(res, 'Invalid or expired reset token', 400);

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();

  await logAction(user, 'PASSWORD_RESET', 'User', user._id, { email: user.email }, req);
  sendSuccess(res, null, 'Password reset successful');
};

module.exports = {
  registerStudent,
  registerFaculty,
  login,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
};

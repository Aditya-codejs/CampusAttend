const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { generateStudentPDF, generateCSV, generateAdminPDF } = require('../services/reportService');
const { calculateAttendancePercentage } = require('../utils/calculatePercentage');

// @desc    Download student PDF report
// @route   GET /api/reports/student/pdf
// @access  Student
const studentPDF = async (req, res) => {
  const student = await User.findById(req.user._id)
    .populate('course', 'name code')
    .populate('section', 'name');

  const records = await Attendance.find({ student: req.user._id }).populate('subject', 'name code');

  const subjectMap = {};
  records.forEach((rec) => {
    if (!rec.subject) return;
    const key = rec.subject._id.toString();
    if (!subjectMap[key]) subjectMap[key] = { subjectName: rec.subject.name, subjectCode: rec.subject.code, attended: 0, total: 0 };
    subjectMap[key].total++;
    if (rec.status === 'present' || rec.status === 'late') subjectMap[key].attended++;
  });

  const attendanceData = Object.values(subjectMap).map((s) => ({
    ...s,
    percentage: calculateAttendancePercentage(s.attended, s.total),
  }));

  const studentInfo = {
    name: student.name,
    rollNumber: student.rollNumber,
    course: student.course?.name,
    section: student.section?.name,
  };

  const pdfBuffer = await generateStudentPDF(attendanceData, studentInfo);
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="attendance-${student.rollNumber || student._id}.pdf"`,
  });
  res.send(pdfBuffer);
};

// @desc    Download student CSV report
// @route   GET /api/reports/student/csv
// @access  Student
const studentCSV = async (req, res) => {
  const records = await Attendance.find({ student: req.user._id })
    .populate('subject', 'name code')
    .populate('faculty', 'name')
    .sort({ date: -1 });

  const data = records.map((r) => ({
    date: r.date.toLocaleDateString('en-IN'),
    subjectName: r.subject?.name || '',
    subjectCode: r.subject?.code || '',
    status: r.status,
    markedBy: r.faculty?.name || '',
    remarks: r.remarks || '',
  }));

  const csv = await generateCSV(data);
  res.set({
    'Content-Type': 'text/csv',
    'Content-Disposition': `attachment; filename="attendance-${req.user._id}.csv"`,
  });
  res.send(csv);
};

// @desc    Admin full report PDF
// @route   GET /api/reports/admin/pdf
// @access  Admin
const adminPDF = async (req, res) => {
  const { sectionId, subjectId, startDate, endDate } = req.query;
  const filter = {};
  if (sectionId) filter.section = sectionId;
  if (subjectId) filter.subject = subjectId;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }

  const records = await Attendance.find(filter)
    .populate('student', 'name rollNumber')
    .populate('subject', 'name code')
    .populate('section', 'name')
    .sort({ date: -1 })
    .limit(500);

  const data = records.map((r) => ({
    date: r.date.toLocaleDateString('en-IN'),
    student: r.student?.name || '',
    rollNumber: r.student?.rollNumber || '',
    subject: r.subject?.name || '',
    section: r.section?.name || '',
    status: r.status,
  }));

  const pdfBuffer = await generateAdminPDF(data, 'Master Attendance Registry');
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': 'attachment; filename="attendance-registry.pdf"',
  });
  res.send(pdfBuffer);
};

// @desc    Admin full report CSV
// @route   GET /api/reports/admin/csv
// @access  Admin
const adminCSV = async (req, res) => {
  const { sectionId, subjectId, startDate, endDate } = req.query;
  const filter = {};
  if (sectionId) filter.section = sectionId;
  if (subjectId) filter.subject = subjectId;
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }

  const records = await Attendance.find(filter)
    .populate('student', 'name rollNumber')
    .populate('subject', 'name code')
    .populate('section', 'name')
    .sort({ date: -1 });

  const data = records.map((r) => ({
    date: r.date.toLocaleDateString('en-IN'),
    student: r.student?.name || '',
    rollNumber: r.student?.rollNumber || '',
    subject: r.subject?.name || '',
    section: r.section?.name || '',
    status: r.status,
    remarks: r.remarks || '',
  }));

  const csv = await generateCSV(data, ['date', 'student', 'rollNumber', 'subject', 'section', 'status', 'remarks']);
  res.set({
    'Content-Type': 'text/csv',
    'Content-Disposition': 'attachment; filename="attendance-registry.csv"',
  });
  res.send(csv);
};

module.exports = { studentPDF, studentCSV, adminPDF, adminCSV };

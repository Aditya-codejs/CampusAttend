const mongoose = require('mongoose');

const AttendanceSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true },
    date: { type: Date, required: true },
    status: {
      type: String,
      enum: ['present', 'absent', 'late', 'on_leave'],
      required: true,
      default: 'absent',
    },
    markedAt: { type: Date, default: Date.now },
    editedAt: { type: Date },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isEdited: { type: Boolean, default: false },
    requiresAdminApproval: { type: Boolean, default: false },
    adminApproved: { type: Boolean, default: false },
    adminApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    remarks: { type: String, default: '' },
    semester: { type: mongoose.Schema.Types.ObjectId, ref: 'Semester' },
    isLocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Compound index to prevent duplicates
AttendanceSchema.index({ student: 1, subject: 1, date: 1 }, { unique: true });
AttendanceSchema.index({ section: 1, subject: 1, date: 1 });

module.exports = mongoose.model('Attendance', AttendanceSchema);

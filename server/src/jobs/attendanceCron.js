const cron = require('node-cron');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { calculateAttendancePercentage, getAttendanceStatus } = require('../utils/calculatePercentage');
const { notifyShortageStudents } = require('../services/notificationService');
const { sendLowAttendanceWarning, sendWeeklySummaryEmail } = require('../services/emailService');

const startCronJobs = () => {
  // 1. Nightly at 23:59 – recalculate attendance percentages & flag shortage students
  cron.schedule('59 23 * * *', async () => {
    console.log('[CRON] Running nightly attendance recalculation...');
    try {
      const minPct = parseFloat(process.env.MIN_ATTENDANCE_PERCENT) || 75;
      const warnPct = parseFloat(process.env.WARNING_ATTENDANCE_PERCENT) || 65;

      const students = await User.find({ role: 'student', isActive: true });

      const shortageStudents = [];

      for (const student of students) {
        // Get all attendance records
        const records = await Attendance.find({ student: student._id });
        const subjectMap = {};

        records.forEach((rec) => {
          const subId = rec.subject.toString();
          if (!subjectMap[subId]) subjectMap[subId] = { attended: 0, total: 0 };
          subjectMap[subId].total++;
          if (rec.status === 'present' || rec.status === 'late') subjectMap[subId].attended++;
        });

        let hasShortage = false;
        for (const [, counts] of Object.entries(subjectMap)) {
          const pct = calculateAttendancePercentage(counts.attended, counts.total);
          const status = getAttendanceStatus(pct, minPct, warnPct);
          if (status === 'shortage') hasShortage = true;
        }

        if (hasShortage) {
          shortageStudents.push(student);
        }
      }

      if (shortageStudents.length > 0) {
        await notifyShortageStudents(shortageStudents);
        console.log(`[CRON] Notified ${shortageStudents.length} shortage students`);
      }
    } catch (err) {
      console.error('[CRON] Nightly recalculation error:', err.message);
    }
  });

  // 2. Every Sunday at 8am – send weekly summary emails
  cron.schedule('0 8 * * 0', async () => {
    console.log('[CRON] Sending weekly summary emails...');
    try {
      const students = await User.find({ role: 'student', isActive: true });
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      for (const student of students) {
        const weekRecords = await Attendance.find({
          student: student._id,
          date: { $gte: oneWeekAgo },
        }).populate('subject', 'name code');

        if (weekRecords.length === 0) continue;

        const subjectMap = {};
        weekRecords.forEach((rec) => {
          if (!rec.subject) return;
          const key = rec.subject._id.toString();
          if (!subjectMap[key]) {
            subjectMap[key] = {
              subject: rec.subject.name,
              weekClasses: 0,
              attended: 0,
            };
          }
          subjectMap[key].weekClasses++;
          if (rec.status === 'present' || rec.status === 'late') subjectMap[key].attended++;
        });

        // Get overall attendance
        const allRecords = await Attendance.find({ student: student._id }).populate('subject', 'name');
        const overallMap = {};
        allRecords.forEach((rec) => {
          if (!rec.subject) return;
          const key = rec.subject._id.toString();
          if (!overallMap[key]) overallMap[key] = { attended: 0, total: 0 };
          overallMap[key].total++;
          if (rec.status === 'present' || rec.status === 'late') overallMap[key].attended++;
        });

        const summaryData = Object.entries(subjectMap).map(([key, val]) => ({
          subject: val.subject,
          weekClasses: val.weekClasses,
          percentage: overallMap[key]
            ? Math.round((overallMap[key].attended / overallMap[key].total) * 100)
            : 0,
        }));

        await sendWeeklySummaryEmail(student.email, student.name, summaryData);
      }
      console.log('[CRON] Weekly summaries sent');
    } catch (err) {
      console.error('[CRON] Weekly summary error:', err.message);
    }
  });

  // 3. Every hour – auto-lock attendance records past edit window
  cron.schedule('0 * * * *', async () => {
    try {
      const editWindowHours = parseInt(process.env.EDIT_WINDOW_HOURS) || 24;
      const cutoff = new Date(Date.now() - editWindowHours * 60 * 60 * 1000);

      const result = await Attendance.updateMany(
        { isLocked: false, markedAt: { $lt: cutoff } },
        { isLocked: true }
      );

      if (result.modifiedCount > 0) {
        console.log(`[CRON] Auto-locked ${result.modifiedCount} attendance records`);
      }
    } catch (err) {
      console.error('[CRON] Auto-lock error:', err.message);
    }
  });

  console.log('[CRON] All cron jobs scheduled');
};

module.exports = { startCronJobs };

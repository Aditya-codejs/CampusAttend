const { sendEmail } = require('../config/mailer');

const appName = 'CampusAttend';

const templates = {
  welcome: (name, role) => ({
    subject: `Welcome to ${appName}!`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:#4f46e5;">Welcome to ${appName}, ${name}!</h2>
        <p>Your ${role} account has been created successfully.</p>
        ${role === 'faculty' ? '<p><strong>Note:</strong> Your account is pending administrator approval. You will be notified once approved.</p>' : ''}
        <p>If you have any questions, please contact the administrator.</p>
        <p>Best regards,<br>The ${appName} Team</p>
      </div>
    `,
  }),

  facultyApproved: (name) => ({
    subject: `Your Faculty Account Has Been Approved - ${appName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:#16a34a;">Account Approved!</h2>
        <p>Dear ${name},</p>
        <p>Your faculty account on ${appName} has been approved by the administrator.</p>
        <p>You can now log in and start managing attendance for your classes.</p>
        <p>Best regards,<br>The ${appName} Team</p>
      </div>
    `,
  }),

  facultyRejected: (name, reason) => ({
    subject: `Faculty Registration Status - ${appName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:#dc2626;">Registration Update</h2>
        <p>Dear ${name},</p>
        <p>Unfortunately, your faculty registration on ${appName} has not been approved.</p>
        ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
        <p>Please contact the administrator for more information.</p>
        <p>Best regards,<br>The ${appName} Team</p>
      </div>
    `,
  }),

  lowAttendanceWarning: (name, subject, percentage) => ({
    subject: `Attendance Warning: ${subject} - ${appName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:#d97706;">⚠️ Low Attendance Warning</h2>
        <p>Dear ${name},</p>
        <p>Your attendance in <strong>${subject}</strong> has dropped to <strong>${percentage}%</strong>.</p>
        <p>The minimum required attendance is 75%. Please attend classes regularly to avoid shortage.</p>
        <p>Log in to ${appName} to view your complete attendance details.</p>
        <p>Best regards,<br>The ${appName} Team</p>
      </div>
    `,
  }),

  leaveStatus: (name, status, fromDate, toDate, remarks) => ({
    subject: `Leave Request ${status.charAt(0).toUpperCase() + status.slice(1)} - ${appName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:${status === 'approved' ? '#16a34a' : '#dc2626'};">Leave Request ${status.charAt(0).toUpperCase() + status.slice(1)}</h2>
        <p>Dear ${name},</p>
        <p>Your leave request from <strong>${fromDate}</strong> to <strong>${toDate}</strong> has been <strong>${status}</strong>.</p>
        ${remarks ? `<p><strong>Remarks:</strong> ${remarks}</p>` : ''}
        <p>Best regards,<br>The ${appName} Team</p>
      </div>
    `,
  }),

  correctionUpdate: (name, status, remarks) => ({
    subject: `Attendance Correction Request Update - ${appName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:${status === 'approved' ? '#16a34a' : '#dc2626'};">Correction Request ${status}</h2>
        <p>Dear ${name},</p>
        <p>Your attendance correction request has been <strong>${status}</strong>.</p>
        ${remarks ? `<p><strong>Remarks:</strong> ${remarks}</p>` : ''}
        <p>Best regards,<br>The ${appName} Team</p>
      </div>
    `,
  }),

  weeklySummary: (name, summaryData) => ({
    subject: `Weekly Attendance Summary - ${appName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:#4f46e5;">Weekly Attendance Summary</h2>
        <p>Dear ${name},</p>
        <p>Here is your attendance summary for this week:</p>
        <table style="width:100%;border-collapse:collapse;margin-top:20px;">
          <thead>
            <tr style="background:#4f46e5;color:white;">
              <th style="padding:10px;text-align:left;">Subject</th>
              <th style="padding:10px;text-align:center;">This Week</th>
              <th style="padding:10px;text-align:center;">Overall %</th>
            </tr>
          </thead>
          <tbody>
            ${summaryData.map((s, i) => `
              <tr style="background:${i % 2 === 0 ? '#f9fafb' : 'white'};">
                <td style="padding:10px;">${s.subject}</td>
                <td style="padding:10px;text-align:center;">${s.weekClasses} classes</td>
                <td style="padding:10px;text-align:center;color:${s.percentage >= 75 ? '#16a34a' : s.percentage >= 65 ? '#d97706' : '#dc2626'}">${s.percentage}%</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <p style="margin-top:20px;">Best regards,<br>The ${appName} Team</p>
      </div>
    `,
  }),

  passwordReset: (name, resetUrl) => ({
    subject: `Password Reset Request - ${appName}`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
        <h2 style="color:#4f46e5;">Password Reset</h2>
        <p>Dear ${name},</p>
        <p>You requested a password reset. Click the button below to reset your password:</p>
        <div style="text-align:center;margin:30px 0;">
          <a href="${resetUrl}" style="background:#4f46e5;color:white;padding:12px 30px;border-radius:6px;text-decoration:none;display:inline-block;">Reset Password</a>
        </div>
        <p>This link expires in 10 minutes. If you did not request this, please ignore this email.</p>
        <p>Best regards,<br>The ${appName} Team</p>
      </div>
    `,
  }),
};

const sendWelcomeEmail = async (email, name, role) => {
  const { subject, html } = templates.welcome(name, role);
  return await sendEmail(email, subject, html);
};

const sendFacultyApprovedEmail = async (email, name) => {
  const { subject, html } = templates.facultyApproved(name);
  return await sendEmail(email, subject, html);
};

const sendFacultyRejectedEmail = async (email, name, reason) => {
  const { subject, html } = templates.facultyRejected(name, reason);
  return await sendEmail(email, subject, html);
};

const sendLowAttendanceWarning = async (email, name, subject, percentage) => {
  const { subject: emailSubject, html } = templates.lowAttendanceWarning(name, subject, percentage);
  return await sendEmail(email, emailSubject, html);
};

const sendLeaveStatusEmail = async (email, name, status, fromDate, toDate, remarks) => {
  const { subject, html } = templates.leaveStatus(name, status, fromDate, toDate, remarks);
  return await sendEmail(email, subject, html);
};

const sendCorrectionUpdateEmail = async (email, name, status, remarks) => {
  const { subject, html } = templates.correctionUpdate(name, status, remarks);
  return await sendEmail(email, subject, html);
};

const sendWeeklySummaryEmail = async (email, name, summaryData) => {
  const { subject, html } = templates.weeklySummary(name, summaryData);
  return await sendEmail(email, subject, html);
};

const sendPasswordResetEmail = async (email, name, resetUrl) => {
  const { subject, html } = templates.passwordReset(name, resetUrl);
  return await sendEmail(email, subject, html);
};

module.exports = {
  sendWelcomeEmail,
  sendFacultyApprovedEmail,
  sendFacultyRejectedEmail,
  sendLowAttendanceWarning,
  sendLeaveStatusEmail,
  sendCorrectionUpdateEmail,
  sendWeeklySummaryEmail,
  sendPasswordResetEmail,
};

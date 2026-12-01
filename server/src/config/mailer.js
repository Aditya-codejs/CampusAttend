const nodemailer = require('nodemailer');

let transporter = null;
let smtpConfigured = false;

const initMailer = () => {
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    smtpConfigured = true;
    console.log('SMTP mailer configured');
  } else {
    console.log('SMTP not configured - emails will be logged to console');
  }
};

const sendEmail = async (to, subject, html, text = '') => {
  if (!smtpConfigured || !transporter) {
    console.log('\n========== EMAIL LOG ==========');
    console.log(`TO: ${to}`);
    console.log(`SUBJECT: ${subject}`);
    console.log(`BODY: ${text || html.replace(/<[^>]*>/g, '')}`);
    console.log('================================\n');
    return { success: true, preview: 'Email logged to console' };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || 'CampusAttend <no-reply@college.edu>',
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''),
    });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email send error:', error.message);
    console.log('\n========== EMAIL FALLBACK LOG ==========');
    console.log(`TO: ${to}`);
    console.log(`SUBJECT: ${subject}`);
    console.log('=========================================\n');
    return { success: false, error: error.message };
  }
};

module.exports = { initMailer, sendEmail };

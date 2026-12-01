const Notification = require('../models/Notification');

const createNotification = async (recipientId, title, message, type = 'info', link = '') => {
  try {
    const notification = await Notification.create({
      recipient: recipientId,
      title,
      message,
      type,
      link,
    });
    return notification;
  } catch (err) {
    console.error('Notification creation error:', err.message);
  }
};

const notifyShortageStudents = async (students) => {
  const notifications = students.map((student) => ({
    recipient: student._id,
    title: 'Attendance Shortage Warning',
    message: `Your attendance has dropped below the required threshold. Please contact your faculty immediately.`,
    type: 'danger',
    link: '/student/attendance',
  }));

  try {
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }
  } catch (err) {
    console.error('Bulk notification error:', err.message);
  }
};

const markNotificationRead = async (notificationId, userId) => {
  return await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: userId },
    { isRead: true },
    { new: true }
  );
};

const markAllRead = async (userId) => {
  return await Notification.updateMany({ recipient: userId, isRead: false }, { isRead: true });
};

module.exports = { createNotification, notifyShortageStudents, markNotificationRead, markAllRead };

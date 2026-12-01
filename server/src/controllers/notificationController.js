const Notification = require('../models/Notification');
const { sendSuccess, sendError } = require('../utils/apiResponse');
const { markNotificationRead, markAllRead } = require('../services/notificationService');

// @desc    Get user's notifications
// @route   GET /api/notifications
// @access  Private
const getNotifications = async (req, res) => {
  const notifications = await Notification.find({ recipient: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });
  sendSuccess(res, { notifications, unreadCount });
};

// @desc    Mark notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
const markRead = async (req, res) => {
  const notification = await markNotificationRead(req.params.id, req.user._id);
  if (!notification) return sendError(res, 'Notification not found', 404);
  sendSuccess(res, notification, 'Marked as read');
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
const markAllAsRead = async (req, res) => {
  await markAllRead(req.user._id);
  sendSuccess(res, null, 'All notifications marked as read');
};

module.exports = { getNotifications, markRead, markAllAsRead };

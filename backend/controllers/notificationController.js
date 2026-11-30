const notificationModel = require('../models/notificationModel');

const getMyNotifications = async (req, res) => {
  try {
    const notifications = await notificationModel.findByUser(req.user.id);
    const unread = await notificationModel.unreadCount(req.user.id);
    res.json({ notifications, unreadCount: unread });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const markRead = async (req, res) => {
  try {
    const notification = await notificationModel.markRead(req.params.id, req.user.id);
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    res.json(notification);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

const markAllRead = async (req, res) => {
  try {
    const count = await notificationModel.markAllRead(req.user.id);
    res.json({ message: 'All notifications marked read', updated: count });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getMyNotifications, markRead, markAllRead };

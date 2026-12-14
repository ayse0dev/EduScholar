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

const pushService = require('../services/pushNotificationService');

const getPushStatus = async (req, res) => {
  try {
    res.json({
      fcmConfigured: pushService.isFcmConfigured(),
      provider: 'fcm',
      activeDevices: await pushService.getActiveDeviceCount(req.user.id),
      preferences: await pushService.getUserNotificationPreferences(req.user.id),
    });
  } catch (error) {
    console.error('[notificationController] getPushStatus error:', error);
    res.status(500).json({ message: 'Unable to check push notification status.' });
  }
};

const registerPushToken = async (req, res) => {
  const { token, platform, deviceId, deviceName } = req.body || {};
  if (typeof token !== 'string' || token.trim().length < 20) {
    return res.status(400).json({ message: 'A valid push device token is required.' });
  }
  try {
    await pushService.registerDeviceToken(req.user.id, { token, platform, deviceId, deviceName });
    res.json({
      success: true,
      fcmConfigured: pushService.isFcmConfigured(),
      activeDevices: await pushService.getActiveDeviceCount(req.user.id),
    });
  } catch (error) {
    console.error('[notificationController] registerPushToken error:', error);
    res.status(500).json({ message: 'Unable to register this device for push notifications.' });
  }
};

const unregisterPushToken = async (req, res) => {
  try {
    const deactivated = await pushService.unregisterDeviceToken(req.user.id, req.body?.token || req.query?.token || '');
    res.json({ success: true, deactivated });
  } catch (error) {
    console.error('[notificationController] unregisterPushToken error:', error);
    res.status(500).json({ message: 'Unable to remove this device from push notifications.' });
  }
};

const getNotificationPreferences = async (req, res) => {
  try {
    res.json({
      success: true,
      fcmConfigured: pushService.isFcmConfigured(),
      preferences: await pushService.getUserNotificationPreferences(req.user.id),
    });
  } catch (error) {
    console.error('[notificationController] getNotificationPreferences error:', error);
    res.status(500).json({ message: 'Unable to load notification preferences.' });
  }
};

const updateNotificationPreferences = async (req, res) => {
  try {
    res.json({
      success: true,
      fcmConfigured: pushService.isFcmConfigured(),
      preferences: await pushService.saveUserNotificationPreferences(req.user.id, req.body || {}),
    });
  } catch (error) {
    console.error('[notificationController] updateNotificationPreferences error:', error);
    res.status(500).json({ message: 'Unable to save notification preferences.' });
  }
};

module.exports = {
  getMyNotifications,
  markRead,
  markAllRead,
  getPushStatus,
  registerPushToken,
  unregisterPushToken,
  getNotificationPreferences,
  updateNotificationPreferences,
};

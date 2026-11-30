const portalSettingsModel = require('../models/portalSettingsModel');
const { broadcast } = require('../realtime/socketServer');

const getSettings = async (req, res) => {
  try {
    const settings = await portalSettingsModel.getPortalSettings();
    res.json({ success: true, data: settings });
  } catch (error) {
    console.error('[portalSettingsController] getSettings error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve portal settings' });
  }
};

const updateSettings = async (req, res) => {
  try {
    if (req.user?.role === 'student') {
      return res.status(403).json({ success: false, message: 'Only administrators can modify portal intake settings.' });
    }

    const updated = await portalSettingsModel.updatePortalSettings(req.body);

    try {
      broadcast({
        type: 'PORTAL_STATUS_CHANGED',
        isOpen: updated.isOpen,
        data: updated,
        updatedBy: req.user?.name || 'Administrator',
        timestamp: new Date().toISOString(),
      });
    } catch (wsErr) {
    }

    res.json({
      success: true,
      message: `Application Portal intake is now ${updated.isOpen ? 'OPEN (Accepting Applications)' : 'CLOSED (Submissions Locked)'}`,
      data: updated,
    });
  } catch (error) {
    console.error('[portalSettingsController] updateSettings error:', error);
    res.status(500).json({ success: false, message: 'Failed to update portal settings: ' + error.message });
  }
};

module.exports = { getSettings, updateSettings };

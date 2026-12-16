const express = require('express');
const router = express.Router();
const liveChatModel = require('../models/liveChatModel');
const authMiddleware = require('../middleware/auth');

// Who may open a chat: any staff member, the signed-in student who started it, or a
// guest holding the access key the chat was started with (sent as X-Chat-Key).
const chatAccess = (session, req) => {
  const role = String(req.user?.role || '').toLowerCase();
  if (req.user && role !== 'student') return 'staff';
  if (req.user && session.user_id && Number(session.user_id) === Number(req.user.id)) return 'owner';
  if (liveChatModel.accessKeyMatches(session, req.get('X-Chat-Key'))) return 'owner';
  return null;
};

router.post('/start', authMiddleware.optional, async (req, res) => {
  try {
    const { name, complete_name, guest_name, email, guest_email, category, initial_message, message } = req.body;
    
    const finalName = complete_name || name || guest_name;
    const finalMessage = initial_message || message;

    if (!finalName || !finalName.trim()) {
      return res.status(400).json({ success: false, message: 'Complete Name is required to start live chat.' });
    }

    if (!category) {
      return res.status(400).json({ success: false, message: 'Please select a Concern Category.' });
    }

    if (!finalMessage || !finalMessage.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter your message or concern.' });
    }

    const session = await liveChatModel.createSession({
      guest_name: finalName.trim(),
      guest_email: email || guest_email || null,
      category,
      initial_message: finalMessage.trim(),
      // Link the chat to a signed-in student so an expired chat becomes a ticket in their account.
      user_id: String(req.user?.role || '').toLowerCase() === 'student' ? req.user.id : null,
    });

    res.status(201).json({
      success: true,
      message: 'Live chat session initialized successfully.',
      data: session,
    });
  } catch (err) {
    console.error('Error starting live chat session:', err);
    res.status(500).json({ success: false, message: err.message || 'Failed to start live chat session' });
  }
});

router.get('/sessions', authMiddleware, async (req, res) => {
  try {
    if (req.user?.role === 'student') {
      return res.status(403).json({ success: false, message: 'Access restricted to staff and administrators.' });
    }

    const result = await liveChatModel.getSessions(req.query);
    res.json({
      success: true,
      data: result.sessions,
      stats: result.stats,
    });
  } catch (err) {
    console.error('Error fetching live chat sessions:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch live chat sessions' });
  }
});

router.get('/sessions/:id', authMiddleware.optional, async (req, res) => {
  try {
    await liveChatModel.autoCloseInactiveSessions();

    const session = await liveChatModel.getSessionById(req.params.id, { withAccessKeyHash: true });
    // A chat the caller may not open gets the same answer as one that does not exist.
    if (!session || !chatAccess(session, req)) {
      return res.status(404).json({ success: false, message: 'Live chat session not found.' });
    }

    res.json({ success: true, data: liveChatModel.hideKey(session) });
  } catch (err) {
    console.error('Error fetching session details:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch session details' });
  }
});

router.post('/sessions/:id/messages', authMiddleware.optional, async (req, res) => {
  try {
    const message = typeof req.body?.message === 'string' ? req.body.message : '';
    if (!message.trim()) {
      return res.status(400).json({ success: false, message: 'Message text cannot be empty.' });
    }

    const session = await liveChatModel.getSessionById(req.params.id, { withAccessKeyHash: true });
    const access = session ? chatAccess(session, req) : null;
    if (!access) {
      return res.status(404).json({ success: false, message: 'Live chat session not found.' });
    }

    // The sender is decided here, never taken from the request, so nobody can post as staff.
    const isStaff = access === 'staff';
    const msg = await liveChatModel.sendMessage(session.id, {
      sender_type: isStaff ? 'admin' : session.user_id ? 'student' : 'guest',
      sender_id: req.user?.id || null,
      sender_name: isStaff ? req.user.name || 'Support Officer' : session.guest_name,
      message: message.trim(),
    });

    res.status(201).json({ success: true, data: msg });
  } catch (err) {
    console.error('Error sending message in live chat:', err);
    res.status(400).json({ success: false, message: err.message || 'Failed to send message' });
  }
});

router.put('/sessions/:id/accept', authMiddleware, async (req, res) => {
  try {
    if (req.user?.role === 'student') {
      return res.status(403).json({ success: false, message: 'Only staff and admins can accept chats.' });
    }

    const session = await liveChatModel.acceptSession(parseInt(req.params.id, 10), req.user);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    res.json({ success: true, message: `Chat #${session.session_code} accepted successfully!`, data: session });
  } catch (err) {
    console.error('Error accepting chat session:', err);
    res.status(500).json({ success: false, message: err.message || 'Failed to accept chat' });
  }
});

router.put('/sessions/:id/status', authMiddleware, async (req, res) => {
  try {
    if (req.user?.role === 'student') {
      return res.status(403).json({ success: false, message: 'Only staff and admins can modify chat status.' });
    }

    const { status, remarks } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, message: 'Status is required.' });
    }

    const session = await liveChatModel.updateSessionStatus(parseInt(req.params.id, 10), status, req.user, remarks);
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }

    res.json({
      success: true,
      message: `Chat #${session.session_code} updated to status "${status}" (Archived for administrative reference).`,
      data: session,
    });
  } catch (err) {
    console.error('Error updating chat status:', err);
    res.status(500).json({ success: false, message: err.message || 'Failed to update chat status' });
  }
});

router.post('/check-inactivity', async (req, res) => {
  try {
    const expiredCount = await liveChatModel.autoCloseInactiveSessions();
    res.json({ success: true, expiredCount });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to check inactivity' });
  }
});

module.exports = router;

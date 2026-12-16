const ticketModel = require('../models/ticketModel');
const { broadcast } = require('../realtime/socketServer');

const getTickets = async (req, res) => {
  try {
    const isStudent = req.user?.role === 'student';
    const tickets = isStudent
      ? await ticketModel.findByUser(req.user.id)
      : await ticketModel.findAll(req.query);

    res.json({ success: true, data: tickets });
  } catch (error) {
    console.error('[ticketController] getTickets error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve support tickets' });
  }
};

const getTicketById = async (req, res) => {
  try {
    const ticket = await ticketModel.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    if (req.user?.role === 'student' && ticket.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    res.json({ success: true, data: ticket });
  } catch (error) {
    console.error('[ticketController] getTicketById error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve ticket' });
  }
};

const createTicket = async (req, res) => {
  try {
    if (req.user?.role === 'student') {
      const ticketCount = await ticketModel.countByUser(req.user.id);
      if (ticketCount >= 3) {
        return res.status(400).json({
          success: false,
          message: 'Ticketing limit reached: Students are restricted to a maximum of 3 active support tickets in the queue.',
        });
      }
    }

    const ticket = await ticketModel.create(req.body, req.user);

    try {
      broadcast({
        type: 'NEW_SUPPORT_TICKET',
        data: ticket,
        timestamp: new Date().toISOString(),
      });
    } catch (wsErr) {
    }

    res.status(201).json({
      success: true,
      message: `Support Ticket #${ticket.ticket_code} created successfully! Our team has been notified.`,
      data: ticket,
    });
  } catch (error) {
    console.error('[ticketController] createTicket error:', error);
    res.status(500).json({ success: false, message: 'Failed to create support ticket: ' + error.message });
  }
};

const updateStatus = async (req, res) => {
  try {
    if (req.user?.role === 'student') {
      return res.status(403).json({ success: false, message: 'Only staff can update ticket status.' });
    }

    const { status, adminNotes, resolutionRemarks } = req.body;
    const ticket = await ticketModel.updateStatus(req.params.id, {
      status: status || 'Closed',
      adminNotes,
      resolutionRemarks,
      adminUser: req.user,
    });

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    try {
      broadcast({
        type: 'TICKET_STATUS_UPDATED',
        data: ticket,
        updatedBy: req.user?.name,
        timestamp: new Date().toISOString(),
      });
    } catch (wsErr) {
    }

    res.json({
      success: true,
      message: `Ticket #${ticket.ticket_code} marked as ${ticket.status}.`,
      data: ticket,
    });
  } catch (error) {
    console.error('[ticketController] updateStatus error:', error);
    res.status(500).json({ success: false, message: 'Failed to update ticket: ' + error.message });
  }
};

const closeTicket = async (req, res) => {
  try {
    if (req.user?.role === 'student') {
      return res.status(403).json({ success: false, message: 'Only staff can close tickets.' });
    }

    const { resolutionRemarks, adminNotes } = req.body;
    const ticket = await ticketModel.updateStatus(req.params.id, {
      status: 'Closed',
      adminNotes,
      resolutionRemarks: resolutionRemarks || 'Inquiry addressed and marked as closed by administrator.',
      adminUser: req.user,
    });

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    try {
      broadcast({
        type: 'TICKET_STATUS_UPDATED',
        data: ticket,
        updatedBy: req.user?.name,
        timestamp: new Date().toISOString(),
      });
    } catch (wsErr) {
    }

    res.json({
      success: true,
      message: `Support Ticket #${ticket.ticket_code} has been successfully CLOSED!`,
      data: ticket,
    });
  } catch (error) {
    console.error('[ticketController] closeTicket error:', error);
    res.status(500).json({ success: false, message: 'Failed to close ticket: ' + error.message });
  }
};

const handleInactivityTimeout = async (req, res) => {
  try {
    // A student may only let their own ticket time out; staff may close any.
    if (req.user?.role === 'student') {
      const existing = await ticketModel.findById(req.params.id);
      if (!existing || Number(existing.user_id) !== Number(req.user.id)) {
        return res.status(404).json({ success: false, message: 'Ticket not found' });
      }
    }

    const ticket = await ticketModel.updateStatus(req.params.id, {
      status: 'Closed',
      resolutionRemarks: 'Auto-closed due to applicant inactivity (2-minute session timeout).',
      adminUser: { id: 1, name: 'System Auto-Guardian' },
    });

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    try {
      broadcast({
        type: 'TICKET_STATUS_UPDATED',
        data: ticket,
        updatedBy: 'System Auto-Guardian',
        timestamp: new Date().toISOString(),
      });
    } catch (wsErr) {
    }

    res.json({
      success: true,
      message: `Ticket #${ticket.ticket_code} has been automatically closed due to 2 minutes of applicant inactivity.`,
      data: ticket,
    });
  } catch (error) {
    console.error('[ticketController] handleInactivityTimeout error:', error);
    res.status(500).json({ success: false, message: 'Failed to auto-close ticket: ' + error.message });
  }
};

module.exports = { getTickets, getTicketById, createTicket, updateStatus, closeTicket, handleInactivityTimeout };

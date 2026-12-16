const { pool } = require('../config/db');
const crypto = require('crypto');
const { broadcast } = require('../realtime/socketServer');

// A chat's access key is given once, to whoever started it, and only its hash is stored.
// Guests have no login, so the key is what lets them read and post in their own chat.
const hashAccessKey = (key) => crypto.createHash('sha256').update(String(key)).digest('hex');
const hideKey = (session) => {
  if (session) delete session.access_key_hash;
  return session;
};

const accessKeyMatches = (session, key) => {
  if (!session?.access_key_hash || !key) return false;
  const given = Buffer.from(hashAccessKey(key), 'hex');
  const stored = Buffer.from(String(session.access_key_hash), 'hex');
  return given.length === stored.length && crypto.timingSafeEqual(given, stored);
};

const ALLOWED_CATEGORIES = [
  'Scholarship Application',
  'Requirements',
  'Application Status',
  'Scholarship Renewal',
  'Grant/Disbursement',
  'Account/Login',
  'Technical Support',
  'Other Concern',
];

const getQueuePosition = async (sessionId) => {
  try {
    const sessionRes = await pool.query('SELECT created_at, status FROM live_chat_sessions WHERE id = $1', [sessionId]);
    if (!sessionRes.rows[0] || sessionRes.rows[0].status !== 'Waiting') return 0;
    
    const createdAt = sessionRes.rows[0].created_at;
    const countRes = await pool.query(
      `SELECT COUNT(*)::integer as position 
       FROM live_chat_sessions 
       WHERE status = 'Waiting' AND created_at <= $1`,
      [createdAt]
    );
    return countRes.rows[0]?.position || 1;
  } catch (err) {
    console.error('[liveChatModel.getQueuePosition] Error:', err.message);
    return 1;
  }
};

const createSession = async ({ guest_name, guest_email, category, initial_message, user_id }) => {
  try {
    const activeCheck = await pool.query(
      `SELECT COUNT(*)::integer as count 
       FROM live_chat_sessions 
       WHERE status IN ('Waiting', 'Active') 
         AND (
           (user_id IS NOT NULL AND user_id = $1)
           OR (guest_email IS NOT NULL AND LOWER(guest_email) = LOWER($2))
         )`,
      [user_id || -1, guest_email || '']
    );

    if (activeCheck.rows[0]?.count >= 3) {
      throw new Error('Queue limit reached: You are restricted to a maximum of 3 active live chat requests in the queue. Please resolve your existing chats first.');
    }

    const sessionCode = `LIVE-${crypto.randomInt(100000, 1000000)}`;
    const accessKey = crypto.randomBytes(24).toString('base64url');
    const selectedCategory = ALLOWED_CATEGORIES.includes(category) ? category : 'Other Concern';

    const res = await pool.query(
      `INSERT INTO live_chat_sessions 
         (session_code, guest_name, guest_email, user_id, category, initial_message, status, access_key_hash)
       VALUES ($1, $2, $3, $4, $5, $6, 'Waiting', $7)
       RETURNING *`,
      [sessionCode, guest_name, guest_email || null, user_id || null, selectedCategory, initial_message, hashAccessKey(accessKey)]
    );

    const session = hideKey(res.rows[0]);

    await pool.query(
      `INSERT INTO live_chat_messages (session_id, sender_type, sender_id, sender_name, message)
       VALUES ($1, $2, $3, $4, $5)`,
      [session.id, user_id ? 'student' : 'guest', user_id || null, guest_name, initial_message]
    );

    const queuePosition = await getQueuePosition(session.id);
    session.queue_position = queuePosition;

    broadcast({
      type: 'LIVE_CHAT_EVENT',
      action: 'NEW_SESSION',
      session,
      timestamp: new Date().toISOString(),
    });

    return { ...session, access_key: accessKey };
  } catch (err) {
    console.error('[liveChatModel.createSession] Error:', err.message);
    throw err;
  }
};

const getSessions = async (filters = {}) => {
  try {
    const { status, search } = filters;
    let query = `
      SELECT s.*, 
             COALESCE(
               (SELECT COUNT(*)::integer FROM live_chat_sessions w WHERE w.status = 'Waiting' AND w.created_at <= s.created_at), 
               0
             ) as queue_position,
             (SELECT COUNT(*)::integer FROM live_chat_messages m WHERE m.session_id = s.id) as message_count
      FROM live_chat_sessions s
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'All') {
      if (status === 'Expired/Closed' || status === 'Expired' || status === 'Closed') {
        params.push('Expired');
        params.push('Closed');
        query += ` AND (s.status = $1 OR s.status = $2)`;
      } else {
        params.push(status);
        query += ` AND s.status = $${params.length}`;
      }
    }

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (s.session_code ILIKE $${params.length} OR s.guest_name ILIKE $${params.length} OR s.category ILIKE $${params.length} OR s.initial_message ILIKE $${params.length})`;
    }

    query += ` ORDER BY CASE 
                 WHEN s.status = 'Waiting' THEN 1 
                 WHEN s.status = 'Active' THEN 2 
                 WHEN s.status = 'Resolved' THEN 3 
                 ELSE 4 
               END, s.created_at DESC`;

    const res = await pool.query(query, params);

    const statsRes = await pool.query(`
      SELECT 
        COUNT(CASE WHEN status = 'Active' THEN 1 END)::integer as active_count,
        COUNT(CASE WHEN status = 'Waiting' THEN 1 END)::integer as waiting_count,
        COUNT(CASE WHEN status = 'Resolved' THEN 1 END)::integer as resolved_count,
        COUNT(CASE WHEN status IN ('Expired', 'Closed') THEN 1 END)::integer as expired_count,
        COUNT(CASE WHEN status = 'Archived' THEN 1 END)::integer as archived_count,
        COUNT(*)::integer as total_count
      FROM live_chat_sessions
    `);

    return {
      sessions: res.rows.map(hideKey),
      stats: statsRes.rows[0] || { active_count: 0, waiting_count: 0, resolved_count: 0, expired_count: 0, archived_count: 0, total_count: 0 },
    };
  } catch (err) {
    console.error('[liveChatModel.getSessions] Error:', err.message);
    throw err;
  }
};

const getSessionById = async (idOrCode, { withAccessKeyHash = false } = {}) => {
  try {
    const isNumeric = !isNaN(Number(idOrCode)) && /^\d+$/.test(String(idOrCode));
    let sessionRes;
    if (isNumeric) {
      sessionRes = await pool.query('SELECT * FROM live_chat_sessions WHERE id = $1::integer', [parseInt(idOrCode, 10)]);
    } else {
      sessionRes = await pool.query('SELECT * FROM live_chat_sessions WHERE session_code = $1::varchar', [String(idOrCode)]);
    }

    const session = sessionRes.rows[0];
    if (!session) return null;
    if (!withAccessKeyHash) hideKey(session);

    if (session.status === 'Waiting') {
      session.queue_position = await getQueuePosition(session.id);
    } else {
      session.queue_position = 0;
    }

    const messagesRes = await pool.query(
      `SELECT * FROM live_chat_messages WHERE session_id = $1 ORDER BY created_at ASC`,
      [session.id]
    );

    session.messages = messagesRes.rows;
    return session;
  } catch (err) {
    console.error('[liveChatModel.getSessionById] Error:', err.message);
    throw err;
  }
};

const sendMessage = async (sessionId, { sender_type, sender_id, sender_name, message }) => {
  try {
    const sessionRes = await pool.query('SELECT * FROM live_chat_sessions WHERE id = $1', [sessionId]);
    const session = sessionRes.rows[0];
    if (!session) throw new Error('Live chat session not found');

    if (session.status === 'Expired' || session.status === 'Closed' || session.status === 'Archived') {
      throw new Error('This live chat session has ended and is read-only.');
    }

    const msgRes = await pool.query(
      `INSERT INTO live_chat_messages (session_id, sender_type, sender_id, sender_name, message)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [sessionId, sender_type, sender_id || null, sender_name, message]
    );

    const savedMsg = msgRes.rows[0];

    await pool.query(
      `UPDATE live_chat_sessions 
       SET last_message_at = NOW(), 
           last_user_activity_at = CASE WHEN $2 IN ('student', 'guest') THEN NOW() ELSE last_user_activity_at END,
           updated_at = NOW() 
       WHERE id = $1`,
      [sessionId, sender_type]
    );

    broadcast({
      type: 'LIVE_CHAT_EVENT',
      action: 'NEW_MESSAGE',
      sessionId,
      message: savedMsg,
      timestamp: new Date().toISOString(),
    });

    return savedMsg;
  } catch (err) {
    console.error('[liveChatModel.sendMessage] Error:', err.message);
    throw err;
  }
};

const acceptSession = async (sessionId, adminUser) => {
  try {
    const res = await pool.query(
      `UPDATE live_chat_sessions
       SET status = 'Active',
           assigned_admin_id = $2,
           assigned_admin_name = $3,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [sessionId, adminUser.id, adminUser.name || 'Financial Aid Officer']
    );

    const session = hideKey(res.rows[0]);
    if (!session) return null;

    const sysMsg = `🟢 Admin Officer ${adminUser.name || 'Officer'} has joined the chat session. How can we assist you today?`;
    await pool.query(
      `INSERT INTO live_chat_messages (session_id, sender_type, sender_id, sender_name, message)
       VALUES ($1, 'system', $2, 'System Desk', $3)`,
      [sessionId, adminUser.id, sysMsg]
    );

    broadcast({
      type: 'LIVE_CHAT_EVENT',
      action: 'SESSION_ACCEPTED',
      session,
      timestamp: new Date().toISOString(),
    });

    return session;
  } catch (err) {
    console.error('[liveChatModel.acceptSession] Error:', err.message);
    throw err;
  }
};

const updateSessionStatus = async (sessionId, status, adminUser = null, remarks = '') => {
  try {
    const validStatuses = ['Active', 'Resolved', 'Expired', 'Closed', 'Archived'];
    if (!validStatuses.includes(status)) throw new Error('Invalid chat status');

    const res = await pool.query(
      `UPDATE live_chat_sessions
       SET status = $2,
           closed_at = CASE WHEN $2 IN ('Resolved', 'Expired', 'Closed', 'Archived') THEN NOW() ELSE closed_at END,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [sessionId, status]
    );

    const session = hideKey(res.rows[0]);
    if (!session) return null;

    const officerName = adminUser?.name || 'Administrator';
    let sysText = `🔵 Chat session marked as ${status.toUpperCase()} by ${officerName}.`;
    if (status === 'Expired') {
      sysText = `🔴 Chat session auto-closed due to 2 minutes of user inactivity. Closed conversations are archived for administrative reference.`;
    } else if (status === 'Resolved') {
      sysText = `🔵 Inquiry resolved by Officer ${officerName}. ${remarks ? `Remarks: ${remarks}. ` : ''}Conversation archived for administrative reference.`;
    }

    await pool.query(
      `INSERT INTO live_chat_messages (session_id, sender_type, sender_id, sender_name, message)
       VALUES ($1, 'system', $2, 'System Desk', $3)`,
      [sessionId, adminUser?.id || null, sysText]
    );

    broadcast({
      type: 'LIVE_CHAT_EVENT',
      action: 'STATUS_UPDATED',
      session,
      timestamp: new Date().toISOString(),
    });

    return session;
  } catch (err) {
    console.error('[liveChatModel.updateSessionStatus] Error:', err.message);
    throw err;
  }
};

// Turns an expired chat into a help-desk ticket so the question is not lost.
// The ticket carries the whole transcript; staff answer it from the inquiry desk.
const createFollowUpTicket = async (session) => {
  const ticketModel = require('./ticketModel');
  const messagesRes = await pool.query(
    `SELECT sender_type, sender_name, message, created_at FROM live_chat_messages
     WHERE session_id = $1 AND sender_type <> 'system' ORDER BY created_at ASC`,
    [session.id]
  );
  const transcript = messagesRes.rows
    .map((m) => {
      const time = new Date(m.created_at).toLocaleTimeString('en-PH', { timeZone: 'Asia/Manila', hour: '2-digit', minute: '2-digit' });
      return `[${time}] ${m.sender_name || m.sender_type}: ${m.message}`;
    })
    .join('\n');
  const description = [
    `This ticket was opened automatically because live chat ${session.session_code} closed after 2 minutes without a reply from the applicant.`,
    '',
    `Original concern: ${session.initial_message}`,
    transcript ? `\nChat transcript:\n${transcript}` : '',
  ].join('\n');

  const ticket = await ticketModel.create(
    {
      subject: `Live chat follow-up: ${session.category}`.slice(0, 255),
      category: session.category || 'General Inquiry',
      priority: 'Medium',
      description,
      conversation_id: `conv_livechat_${String(session.session_code).toLowerCase()}`,
    },
    {
      id: session.user_id || null,
      name: session.guest_name,
      email: session.guest_email || null,
      role: session.user_id ? 'student' : 'guest',
    }
  );

  await pool.query('UPDATE live_chat_sessions SET ticket_code = $2 WHERE id = $1', [session.id, ticket.ticket_code]);
  await pool.query(
    `INSERT INTO live_chat_messages (session_id, sender_type, sender_id, sender_name, message)
     VALUES ($1, 'system', NULL, 'System Desk', $2)`,
    [
      session.id,
      `🎫 Your concern was saved as support ticket #${ticket.ticket_code}. The help desk will follow up${session.user_id ? ' in My tickets on the Contact page' : session.guest_email ? ` at ${session.guest_email}` : ''}.`,
    ]
  );
  return ticket;
};

const autoCloseInactiveSessions = async () => {
  try {
    // Expire and return the sessions in one statement, so two requests at the same
    // moment cannot both expire the same chat (and open two tickets for it).
    const inactiveRes = await pool.query(`
      UPDATE live_chat_sessions
      SET status = 'Expired', closed_at = NOW(), updated_at = NOW()
      WHERE status IN ('Waiting', 'Active')
        AND last_user_activity_at < NOW() - INTERVAL '2 minutes'
      RETURNING *
    `);

    for (const session of inactiveRes.rows.map(hideKey)) {
      await pool.query(
        `INSERT INTO live_chat_messages (session_id, sender_type, sender_id, sender_name, message)
         VALUES ($1, 'system', NULL, 'System Desk', $2)`,
        [session.id, '🔴 Chat session auto-closed due to 2 minutes of user inactivity. Closed conversations are archived for administrative reference.']
      );
      broadcast({ type: 'LIVE_CHAT_EVENT', action: 'STATUS_UPDATED', session, timestamp: new Date().toISOString() });
      console.log(`[liveChatModel.autoCloseInactiveSessions] Auto-closed inactive session #${session.session_code}`);
      if (session.ticket_code) continue;
      try {
        const ticket = await createFollowUpTicket(session);
        console.log(`[liveChatModel.autoCloseInactiveSessions] Session #${session.session_code} saved as ticket #${ticket.ticket_code}`);
      } catch (ticketErr) {
        console.error('[liveChatModel.autoCloseInactiveSessions] Could not create follow-up ticket:', ticketErr.message);
      }
    }

    return inactiveRes.rows.length;
  } catch (err) {
    console.error('[liveChatModel.autoCloseInactiveSessions] Error:', err.message);
    return 0;
  }
};

module.exports = {
  accessKeyMatches,
  hideKey,
  ALLOWED_CATEGORIES,
  createSession,
  getSessions,
  getSessionById,
  sendMessage,
  acceptSession,
  updateSessionStatus,
  autoCloseInactiveSessions,
};

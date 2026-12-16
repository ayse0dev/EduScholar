const { WebSocketServer, WebSocket } = require('ws');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/jwt');

let wss = null;

// A connection starts anonymous. The browser signs it in by sending
// { type: 'AUTH', token } (and { type: 'AUTH', token: null } on sign-out), so the
// token never appears in a URL or a server log. Events then go only to whoever
// may see them: see canReceive().
const STUDENT_OWNED_TABLES = new Set(['applications', 'documents', 'student_registry']);

const isStaff = (viewer) => Boolean(viewer) && String(viewer.role || '').toLowerCase() !== 'student';

function canReceive(viewer, event) {
  if (!viewer) return false;
  if (event?.type !== 'DB_EVENT') {
    // Live chat and ticket events from the models are for the help desk.
    return isStaff(viewer);
  }
  const ownerId = Number(event.record?.user_id);
  const ownsIt = Number.isFinite(ownerId) && ownerId === Number(viewer.id);
  if (event.table === 'notifications') return ownsIt;
  if (STUDENT_OWNED_TABLES.has(event.table)) return ownsIt || isStaff(viewer);
  // users, school_aid_distributions and anything added later: staff only.
  return isStaff(viewer);
}

function viewerFromToken(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded?.id ? { id: decoded.id, role: decoded.role, exp: decoded.exp } : null;
  } catch (_) {
    return null;
  }
}

function initSocketServer(server) {
  wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });

  wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.viewer = null;
    ws.on('pong', () => { ws.isAlive = true; });

    ws.send(JSON.stringify({
      type: 'CONNECTED',
      message: 'EduScholar Real-time Event Stream Connected',
      timestamp: new Date().toISOString(),
    }));

    ws.on('message', (message) => {
      try {
        const parsed = JSON.parse(message.toString());
        if (parsed.type === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
        } else if (parsed.type === 'AUTH') {
          ws.viewer = viewerFromToken(parsed.token);
          ws.send(JSON.stringify({ type: 'AUTH_RESULT', authenticated: Boolean(ws.viewer) }));
        }
      } catch (err) {
      }
    });

    ws.on('error', (err) => {
      console.warn('[WebSocket] Client error:', err.message);
    });
  });

  const interval = setInterval(() => {
    if (!wss) return;
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) return ws.terminate();
      // A token that has expired since sign-in stops receiving events.
      if (ws.viewer && ws.viewer.exp && ws.viewer.exp * 1000 < Date.now()) ws.viewer = null;
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on('close', () => {
    clearInterval(interval);
  });

  console.log('[WebSocket] Server listening on path /ws');
  return wss;
}

function broadcast(eventPayload) {
  if (!wss) return;
  let event = eventPayload;
  if (typeof eventPayload === 'string') {
    try { event = JSON.parse(eventPayload); } catch (_) { return; }
  }
  const data = JSON.stringify(event);

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && canReceive(client.viewer, event)) {
      try {
        client.send(data);
      } catch (e) {
        console.error('[WebSocket] Broadcast error:', e.message);
      }
    }
  });
}

module.exports = {
  initSocketServer,
  broadcast,
  canReceive,
};

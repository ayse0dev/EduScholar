// Realtime NOTIFY trigger function, shared by every table trigger that feeds the
// "eduscholar_events" channel (see realtime/pgListener.js).
//
// Postgres refuses a NOTIFY payload of 8000 bytes or more, and the error aborts the
// INSERT/UPDATE that fired the trigger. The old function sent the whole row, so saving
// a document (whose file_data holds the base64 file) always failed. This version:
//   - drops columns that must never be broadcast (file data, password hashes);
//   - falls back to just the row id (and owner, so the realtime stream can route it)
//     when the payload is still too large.
// Listeners that need the full row reload it by id.
const notifyFunctionSql = (name) => `
CREATE OR REPLACE FUNCTION ${name}()
RETURNS trigger AS $$
DECLARE
  rec JSONB;
  payload TEXT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    rec := to_jsonb(OLD);
  ELSE
    rec := to_jsonb(NEW);
  END IF;
  rec := rec - 'file_data' - 'password' - 'password_hash';

  payload := jsonb_build_object(
    'table', TG_TABLE_NAME,
    'action', TG_OP,
    'record', rec,
    'timestamp', CURRENT_TIMESTAMP
  )::text;

  IF octet_length(payload) > 7900 THEN
    payload := jsonb_build_object(
      'table', TG_TABLE_NAME,
      'action', TG_OP,
      'record', jsonb_build_object('id', rec -> 'id', 'user_id', rec -> 'user_id'),
      'truncated', true,
      'timestamp', CURRENT_TIMESTAMP
    )::text;
  END IF;

  PERFORM pg_notify('eduscholar_events', payload);

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
`;

// schema.sql uses notify_eduscholar_events, the older triggers.sql uses notify_eduscholar_event.
// Replacing both keeps every existing trigger pointed at the safe version.
async function migrateRealtimeNotify(targetPool) {
  await targetPool.query(notifyFunctionSql('notify_eduscholar_events'));
  await targetPool.query(notifyFunctionSql('notify_eduscholar_event'));
}

module.exports = { migrateRealtimeNotify, notifyFunctionSql };

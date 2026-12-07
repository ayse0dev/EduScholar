CREATE OR REPLACE FUNCTION notify_eduscholar_event()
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
      'record', jsonb_build_object('id', rec -> 'id'),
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

DROP TRIGGER IF EXISTS trg_applications_notify ON applications;
CREATE TRIGGER trg_applications_notify
AFTER INSERT OR UPDATE OR DELETE ON applications
FOR EACH ROW EXECUTE FUNCTION notify_eduscholar_event();

DROP TRIGGER IF EXISTS trg_notifications_notify ON notifications;
CREATE TRIGGER trg_notifications_notify
AFTER INSERT OR UPDATE OR DELETE ON notifications
FOR EACH ROW EXECUTE FUNCTION notify_eduscholar_event();

DROP TRIGGER IF EXISTS trg_distributions_notify ON school_aid_distributions;
CREATE TRIGGER trg_distributions_notify
AFTER INSERT OR UPDATE OR DELETE ON school_aid_distributions
FOR EACH ROW EXECUTE FUNCTION notify_eduscholar_event();

DROP TRIGGER IF EXISTS trg_registry_notify ON student_registry;
CREATE TRIGGER trg_registry_notify
AFTER INSERT OR UPDATE OR DELETE ON student_registry
FOR EACH ROW EXECUTE FUNCTION notify_eduscholar_event();

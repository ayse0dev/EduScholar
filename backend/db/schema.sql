BEGIN;

DROP TABLE IF EXISTS wallet_linking_sessions CASCADE;
DROP TABLE IF EXISTS student_payout_wallets CASCADE;
DROP TABLE IF EXISTS passkey_challenges CASCADE;
DROP TABLE IF EXISTS user_passkeys CASCADE;
DROP TABLE IF EXISTS qr_login_challenges CASCADE;
DROP TABLE IF EXISTS trusted_student_devices CASCADE;
DROP TABLE IF EXISTS notification_preferences CASCADE;
DROP TABLE IF EXISTS device_push_tokens CASCADE;
DROP TABLE IF EXISTS calendar_events CASCADE;
DROP TABLE IF EXISTS system_logs CASCADE;
DROP TABLE IF EXISTS treasury_budgets CASCADE;
DROP TABLE IF EXISTS payment_history CASCADE;
DROP TABLE IF EXISTS student_evaluations CASCADE;
DROP TABLE IF EXISTS education_monitoring_reports CASCADE;
DROP TABLE IF EXISTS school_aid_distributions CASCADE;
DROP TABLE IF EXISTS student_registry CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS documents CASCADE;
DROP TABLE IF EXISTS applications CASCADE;
DROP TABLE IF EXISTS opportunities CASCADE;
DROP TABLE IF EXISTS bursaries CASCADE;
DROP TABLE IF EXISTS scholarships CASCADE;
DROP TABLE IF EXISTS partner_schools CASCADE;
DROP TABLE IF EXISTS email_logs CASCADE;
DROP TABLE IF EXISTS user_otps CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(200) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin', 'supervisor', 'school_coordinator', 'treasury', 'system_admin')),
  student_id VARCHAR(50),
  department VARCHAR(150),
  major VARCHAR(150),
  gpa NUMERIC(4,2),
  financial_aid_year VARCHAR(30) DEFAULT '2026-2027',
  avatar TEXT,
  phone VARCHAR(50),
  address TEXT,
  barangay VARCHAR(100),
  district VARCHAR(100),
  city VARCHAR(100) DEFAULT 'Quezon City',
  province VARCHAR(100) DEFAULT 'Metro Manila',
  zip_code VARCHAR(20) DEFAULT '1100',
  is_pwd BOOLEAN DEFAULT FALSE,
  is_solo_parent BOOLEAN DEFAULT FALSE,
  is_indigenous BOOLEAN DEFAULT FALSE,
  is_4ps BOOLEAN DEFAULT FALSE,
  is_kasambahay_or_toda BOOLEAN DEFAULT FALSE,
  is_email_verified BOOLEAN DEFAULT FALSE,
  status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'pending', 'suspended')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  mpin_hash TEXT,
  mpin_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  mpin_device_token_hash VARCHAR(64),
  mpin_failed_attempts INTEGER NOT NULL DEFAULT 0,
  mpin_locked_until TIMESTAMPTZ,
  mpin_updated_at TIMESTAMPTZ
);

CREATE TABLE user_otps (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  email VARCHAR(200) NOT NULL,
  otp_code VARCHAR(200) NOT NULL,
  otp_purpose VARCHAR(50) DEFAULT 'login' CHECK (otp_purpose IN ('login', 'register', 'verify_email', 'reset_password')),
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER DEFAULT 0,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_user_otps_email ON user_otps(email, otp_purpose, consumed_at);

CREATE TABLE email_logs (
  id SERIAL PRIMARY KEY,
  recipient_email VARCHAR(200) NOT NULL,
  recipient_name VARCHAR(150),
  email_type VARCHAR(50) NOT NULL,
  subject VARCHAR(255) NOT NULL,
  code_or_url TEXT,
  dispatch_method VARCHAR(50) DEFAULT 'simulation',
  status VARCHAR(50) DEFAULT 'sent',
  sent_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_email_logs_recipient ON email_logs(recipient_email, sent_at);

CREATE TABLE partner_schools (
  id SERIAL PRIMARY KEY,
  school_id VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  short_name VARCHAR(100) NOT NULL,
  school_type VARCHAR(50) NOT NULL DEFAULT 'LGU University' CHECK (school_type IN ('Private', 'Public', 'SUC', 'LUC', 'LGU University')),
  address TEXT NOT NULL,
  contact_person VARCHAR(150),
  contact_number VARCHAR(50),
  email VARCHAR(150),
  partnership_status VARCHAR(30) DEFAULT 'Accredited' CHECK (partnership_status IN ('Accredited', 'Partner Active', 'Pending', 'Expired')),
  active_scholars INTEGER DEFAULT 0,
  scholarship_slots INTEGER DEFAULT 500,
  programs_offered TEXT,
  partnership_start DATE,
  partnership_end DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE scholarships (
  id SERIAL PRIMARY KEY,
  program_code VARCHAR(50) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  short_title VARCHAR(100) NOT NULL,
  category_id VARCHAR(50) NOT NULL,
  category_title VARCHAR(150) NOT NULL,
  level VARCHAR(100) NOT NULL,
  badge VARCHAR(100),
  summary TEXT,
  tuition_grant VARCHAR(100),
  stipend VARCHAR(100),
  total_max VARCHAR(100),
  amount NUMERIC(12,2) DEFAULT 0,
  min_gwa_text VARCHAR(100),
  min_gwa_number NUMERIC(4,2),
  qualifications JSONB DEFAULT '[]',
  required_documents JSONB DEFAULT '[]',
  deadline DATE,
  status VARCHAR(20) DEFAULT 'Open' CHECK (status IN ('Open', 'Upcoming', 'Closed', 'Ongoing')),
  slots INTEGER DEFAULT 1000,
  applied_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE bursaries (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  type VARCHAR(100) NOT NULL DEFAULT 'Emergency Hardship',
  amount NUMERIC(12,2) NOT NULL,
  deadline DATE,
  eligibility TEXT,
  funds_available NUMERIC(12,2) DEFAULT 500000,
  description TEXT,
  requirement_notes TEXT,
  status VARCHAR(20) DEFAULT 'Ongoing' CHECK (status IN ('Ongoing', 'Upcoming', 'Closed'))
);

CREATE TABLE opportunities (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  provider_name VARCHAR(200) NOT NULL,
  provider_logo TEXT,
  provider_type VARCHAR(100) DEFAULT 'Government',
  category VARCHAR(100) NOT NULL,
  funding_type VARCHAR(100) DEFAULT 'Merit-Based',
  eligibility_badge VARCHAR(150),
  deadline DATE,
  external_url TEXT,
  description TEXT,
  amount NUMERIC(12,2),
  location VARCHAR(150) DEFAULT 'Quezon City',
  status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'closing_soon', 'closed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE applications (
  id SERIAL PRIMARY KEY,
  application_code VARCHAR(60) UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL DEFAULT 'Scholarship',
  program_id VARCHAR(50),
  program_name VARCHAR(255) NOT NULL,
  reference_id VARCHAR(100),
  title VARCHAR(255),
  district VARCHAR(100),
  barangay VARCHAR(100),
  amount NUMERIC(12,2) DEFAULT 0,
  status VARCHAR(50) NOT NULL DEFAULT 'Under Review',
  submission_date DATE DEFAULT CURRENT_DATE,
  disbursement_date DATE,
  progress INTEGER DEFAULT 40,
  requirements_count INTEGER DEFAULT 4,
  completed_requirements INTEGER DEFAULT 4,
  job_id INTEGER,
  awarded_by_user_id INTEGER,
  notes TEXT,
  form_data JSONB DEFAULT '{}',
  documents_submitted JSONB DEFAULT '[]',
  document_checks JSONB DEFAULT '{}',
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE documents (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  application_id INTEGER REFERENCES applications(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  upload_date DATE DEFAULT CURRENT_DATE,
  status VARCHAR(30) DEFAULT 'verified' CHECK (status IN ('verified', 'pending', 'rejected')),
  size VARCHAR(30) DEFAULT '1.2 MB',
  file_path TEXT,
  mime_type VARCHAR(100) DEFAULT 'application/pdf',
  expiry_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  file_data TEXT,
  reviewer_feedback TEXT,
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewer_name VARCHAR(150),
  reviewed_at TIMESTAMPTZ,
  resubmission_of_id INTEGER REFERENCES documents(id) ON DELETE SET NULL
);

CREATE TABLE calendar_events (
  id SERIAL PRIMARY KEY,
  event_code VARCHAR(50) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  event_date DATE NOT NULL,
  event_time VARCHAR(30) DEFAULT '08:00 AM',
  category VARCHAR(50) NOT NULL DEFAULT 'General',
  target_audience VARCHAR(100) DEFAULT 'All Students',
  description TEXT,
  priority VARCHAR(20) DEFAULT 'Normal',
  send_notification BOOLEAN DEFAULT FALSE,
  is_official_lgu BOOLEAN DEFAULT TRUE,
  created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE device_push_tokens (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  platform VARCHAR(24) NOT NULL DEFAULT 'android',
  device_id VARCHAR(120),
  device_name VARCHAR(160),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_device_push_tokens_user_active ON device_push_tokens(user_id, is_active);

CREATE TABLE notification_preferences (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  push_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  scholarship_updates BOOLEAN NOT NULL DEFAULT TRUE,
  application_updates BOOLEAN NOT NULL DEFAULT TRUE,
  document_reminders BOOLEAN NOT NULL DEFAULT TRUE,
  announcements BOOLEAN NOT NULL DEFAULT TRUE,
  support_messages BOOLEAN NOT NULL DEFAULT TRUE,
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  vibration_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Fingerprint sign-in on the student APK: the phone keeps an Ed25519 key behind the biometric prompt.
CREATE TABLE trusted_student_devices (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  device_id VARCHAR(128) NOT NULL UNIQUE,
  device_name VARCHAR(160) NOT NULL DEFAULT 'Android Device',
  platform VARCHAR(40) NOT NULL DEFAULT 'android',
  public_key_hex VARCHAR(64) NOT NULL,
  biometric_type VARCHAR(60) DEFAULT 'biometric',
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_trusted_devices_user ON trusted_student_devices(user_id) WHERE revoked_at IS NULL;

CREATE TABLE qr_login_challenges (
  challenge_id VARCHAR(64) PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id VARCHAR(80) NOT NULL,
  nonce VARCHAR(128) NOT NULL,
  verification_method VARCHAR(32) NOT NULL,
  device_id VARCHAR(128),
  attempts INTEGER NOT NULL DEFAULT 0,
  consumed BOOLEAN NOT NULL DEFAULT FALSE,
  consumed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  ip_address VARCHAR(80),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_qr_challenges_expires ON qr_login_challenges(expires_at);

-- Passkeys (WebAuthn) for the student app when it runs in a browser.
CREATE TABLE user_passkeys (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  credential_id TEXT NOT NULL UNIQUE,
  public_key TEXT NOT NULL,
  counter BIGINT NOT NULL DEFAULT 0,
  device_name VARCHAR(160) NOT NULL DEFAULT 'Passkey Device',
  device_type VARCHAR(40) NOT NULL DEFAULT 'singleDevice',
  backed_up BOOLEAN NOT NULL DEFAULT FALSE,
  transports TEXT[],
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_user_passkeys_user ON user_passkeys(user_id) WHERE revoked_at IS NULL;

CREATE TABLE passkey_challenges (
  challenge_id VARCHAR(64) PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  challenge TEXT NOT NULL,
  purpose VARCHAR(32) NOT NULL,
  rp_id VARCHAR(160) NOT NULL,
  expected_origin VARCHAR(255) NOT NULL,
  consumed BOOLEAN NOT NULL DEFAULT FALSE,
  consumed_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_passkey_challenges_expires ON passkey_challenges(expires_at);

-- GCash / Maya payout wallets. Numbers, names and provider tokens are stored encrypted.
CREATE TABLE student_payout_wallets (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  application_id INTEGER,
  provider VARCHAR(20) NOT NULL CHECK (provider IN ('gcash', 'maya')),
  linking_method VARCHAR(30) NOT NULL CHECK (linking_method IN ('provider_oauth', 'manual_fallback')),
  verification_status VARCHAR(30) NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('verified', 'pending', 'identity_mismatch', 'unlinked', 'change_pending_review')),
  wallet_mobile_encrypted TEXT,
  wallet_mobile_masked VARCHAR(32),
  wallet_mobile_hash VARCHAR(64),
  account_holder_encrypted TEXT,
  account_holder_masked VARCHAR(160),
  provider_account_id VARCHAR(120),
  provider_access_token_encrypted TEXT,
  provider_refresh_token_encrypted TEXT,
  identity_match_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  consent_granted_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ,
  reviewed_by VARCHAR(100),
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  unlinked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_payout_wallets_user ON student_payout_wallets(user_id, verification_status);
-- One active wallet per student.
CREATE UNIQUE INDEX uq_payout_wallets_one_active ON student_payout_wallets(user_id)
  WHERE verification_status IN ('verified', 'pending', 'change_pending_review');

CREATE TABLE wallet_linking_sessions (
  id SERIAL PRIMARY KEY,
  session_id VARCHAR(64) UNIQUE NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  application_id INTEGER,
  provider VARCHAR(20) NOT NULL CHECK (provider IN ('gcash', 'maya')),
  state_hash VARCHAR(64) UNIQUE NOT NULL,
  pkce_verifier_encrypted TEXT NOT NULL,
  redirect_uri TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'completed', 'expired', 'failed', 'cancelled', 'mismatch')),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_wallet_sessions_user ON wallet_linking_sessions(user_id, provider, status);

CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(30) DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  is_read BOOLEAN DEFAULT FALSE,
  category VARCHAR(50) DEFAULT 'application_status',
  link VARCHAR(255),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE student_registry (
  id SERIAL PRIMARY KEY,
  student_id VARCHAR(50) UNIQUE NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  school VARCHAR(200) NOT NULL,
  program_id VARCHAR(100) NOT NULL,
  program_name VARCHAR(255) NOT NULL,
  current_term VARCHAR(100) NOT NULL DEFAULT '1st Sem AY 2026-2027',
  scholarship_age VARCHAR(100) DEFAULT 'Year 2 (3rd Semester)',
  gwa NUMERIC(4,2) DEFAULT 1.75,
  units_enrolled INTEGER DEFAULT 18,
  status VARCHAR(50) DEFAULT 'Active Good Standing',
  grant_amount NUMERIC(12,2) DEFAULT 10000,
  disbursement_status VARCHAR(50) DEFAULT 'Disbursed',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE school_aid_distributions (
  id SERIAL PRIMARY KEY,
  batch_code VARCHAR(60) UNIQUE NOT NULL,
  program_name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  term VARCHAR(100) NOT NULL,
  beneficiary_count INTEGER NOT NULL DEFAULT 0,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  disbursement_channel VARCHAR(100) NOT NULL DEFAULT 'Landbank ATM / Cash Card',
  payout_date DATE NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Processing' CHECK (status IN ('Completed', 'Processing', 'Scheduled', 'Auditing')),
  fund_source VARCHAR(150) DEFAULT 'QCYDO General Scholarship Fund 2026',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE education_monitoring_reports (
  id SERIAL PRIMARY KEY,
  audit_code VARCHAR(50) UNIQUE NOT NULL,
  student_id VARCHAR(50) NOT NULL,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL,
  avatar TEXT,
  barangay VARCHAR(150) NOT NULL,
  school VARCHAR(200) NOT NULL,
  program VARCHAR(255) NOT NULL,
  semester_aid_amount NUMERIC(12,2) DEFAULT 10000,
  current_term VARCHAR(100) NOT NULL,
  current_gwa NUMERIC(4,2) NOT NULL,
  units_enrolled INTEGER NOT NULL DEFAULT 18,
  units_passed INTEGER NOT NULL DEFAULT 18,
  incomplete_units INTEGER NOT NULL DEFAULT 0,
  class_attendance_rate NUMERIC(5,2) DEFAULT 98.5,
  community_service_hours INTEGER DEFAULT 30,
  required_service_hours INTEGER DEFAULT 30,
  retention_status VARCHAR(50) DEFAULT 'Retention Cleared',
  subjects JSONB DEFAULT '[]',
  registrar_verified BOOLEAN DEFAULT TRUE,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE student_evaluations (
  id SERIAL PRIMARY KEY,
  student_id VARCHAR(50) NOT NULL,
  student_name VARCHAR(150) NOT NULL,
  supervisor_name VARCHAR(150) NOT NULL,
  department VARCHAR(150) NOT NULL,
  performance_rating NUMERIC(3,1) DEFAULT 4.8,
  attendance_rating NUMERIC(3,1) DEFAULT 5.0,
  compliance_status VARCHAR(50) DEFAULT 'Exemplary',
  evaluation_period VARCHAR(100) DEFAULT 'Mid-Term AY 2026-2027',
  remarks TEXT,
  submitted_date DATE DEFAULT CURRENT_DATE
);

CREATE TABLE payment_history (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  paid_date DATE DEFAULT CURRENT_DATE,
  description VARCHAR(255),
  period VARCHAR(100)
);

CREATE TABLE treasury_budgets (
  id SERIAL PRIMARY KEY,
  fund_name VARCHAR(200) NOT NULL,
  fiscal_year VARCHAR(30) DEFAULT '2026',
  total_allocation NUMERIC(14,2) NOT NULL,
  disbursed_amount NUMERIC(14,2) DEFAULT 0,
  committed_amount NUMERIC(14,2) DEFAULT 0,
  status VARCHAR(30) DEFAULT 'Active'
);

CREATE TABLE system_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER,
  action VARCHAR(100) NOT NULL,
  details TEXT,
  ip_address VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id SERIAL PRIMARY KEY,
  ticket_code VARCHAR(50) UNIQUE NOT NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  applicant_name VARCHAR(150),
  applicant_email VARCHAR(200),
  subject VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'General Inquiry',
  priority VARCHAR(30) DEFAULT 'Medium',
  status VARCHAR(30) DEFAULT 'Open',
  description TEXT NOT NULL,
  conversation_id VARCHAR(100),
  admin_notes TEXT,
  resolution_remarks TEXT,
  closed_at TIMESTAMPTZ,
  closed_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON support_tickets(user_id, status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_code ON support_tickets(ticket_code);

CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  conversation_id VARCHAR(100) NOT NULL,
  sender_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  sender_name VARCHAR(150),
  sender_role VARCHAR(50) DEFAULT 'student',
  recipient_id INTEGER,
  recipient_role VARCHAR(50),
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_chat_messages_conv ON chat_messages(conversation_id, created_at);

CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY,
  announcement_code VARCHAR(50) UNIQUE,
  title VARCHAR(255) NOT NULL,
  target_group VARCHAR(100) DEFAULT 'All Students',
  message TEXT NOT NULL,
  priority VARCHAR(30) DEFAULT 'normal',
  sent_by VARCHAR(150),
  created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  status VARCHAR(30) DEFAULT 'active',
  program VARCHAR(30) DEFAULT 'General',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_announcements_status ON announcements(status, created_at);

CREATE TABLE IF NOT EXISTS portal_settings (
  id SERIAL PRIMARY KEY,
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS treasury_fund_pools (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  funder_agency VARCHAR(255),
  funder_type VARCHAR(150),
  revenue_source VARCHAR(255),
  total_budget NUMERIC(14,2) DEFAULT 0,
  disbursed_amount NUMERIC(14,2) DEFAULT 0,
  committed_amount NUMERIC(14,2) DEFAULT 0,
  fiscal_year VARCHAR(50) DEFAULT 'FY 2026-2027',
  status VARCHAR(50) DEFAULT 'Active',
  contact_person VARCHAR(150),
  tranches_released INTEGER DEFAULT 0,
  paid_out_amount NUMERIC(14,2) DEFAULT 0,
  purpose VARCHAR(30) DEFAULT 'scholarship',
  last_drawdown_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS treasury_drawdown_requests (
  id VARCHAR(50) PRIMARY KEY,
  fund_id VARCHAR(50) REFERENCES treasury_fund_pools(id),
  fund_name VARCHAR(255),
  funder_agency VARCHAR(255),
  requested_amount NUMERIC(14,2) NOT NULL,
  tranche_name VARCHAR(255),
  target_programs JSONB DEFAULT '[]',
  justification TEXT,
  status VARCHAR(100) DEFAULT 'Submitted to Funder Treasury',
  requested_by VARCHAR(150),
  requested_date DATE DEFAULT CURRENT_DATE,
  approved_date DATE,
  voucher_number VARCHAR(100),
  disbursed_to_vault BOOLEAN DEFAULT FALSE,
  requested_by_user_id INTEGER,
  approved_by_user_id INTEGER,
  approval_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION notify_eduscholar_events()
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

DROP TRIGGER IF EXISTS trg_applications_realtime ON applications;
CREATE TRIGGER trg_applications_realtime
AFTER INSERT OR UPDATE OR DELETE ON applications
FOR EACH ROW EXECUTE FUNCTION notify_eduscholar_events();

DROP TRIGGER IF EXISTS trg_registry_realtime ON student_registry;
CREATE TRIGGER trg_registry_realtime
AFTER INSERT OR UPDATE OR DELETE ON student_registry
FOR EACH ROW EXECUTE FUNCTION notify_eduscholar_events();

DROP TRIGGER IF EXISTS trg_documents_realtime ON documents;
CREATE TRIGGER trg_documents_realtime
AFTER INSERT OR UPDATE OR DELETE ON documents
FOR EACH ROW EXECUTE FUNCTION notify_eduscholar_events();

DROP TRIGGER IF EXISTS trg_notifications_realtime ON notifications;
CREATE TRIGGER trg_notifications_realtime
AFTER INSERT OR UPDATE OR DELETE ON notifications
FOR EACH ROW EXECUTE FUNCTION notify_eduscholar_events();

DROP TRIGGER IF EXISTS trg_distributions_realtime ON school_aid_distributions;
CREATE TRIGGER trg_distributions_realtime
AFTER INSERT OR UPDATE OR DELETE ON school_aid_distributions
FOR EACH ROW EXECUTE FUNCTION notify_eduscholar_events();

DROP TRIGGER IF EXISTS trg_users_realtime ON users;
CREATE TRIGGER trg_users_realtime
AFTER INSERT OR UPDATE OR DELETE ON users
FOR EACH ROW EXECUTE FUNCTION notify_eduscholar_events();

COMMIT;


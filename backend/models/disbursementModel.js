const { pool } = require('../config/db');

let ensured = false;

async function ensureDisbursementTable(targetPool = pool) {
  if (targetPool === pool && ensured) return;
  await targetPool.query(`
    CREATE TABLE IF NOT EXISTS disbursements (
      id SERIAL PRIMARY KEY,
      disbursement_id VARCHAR(100) UNIQUE NOT NULL,
      student_id VARCHAR(100) NOT NULL,
      application_id VARCHAR(100) NOT NULL,
      amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      currency VARCHAR(10) DEFAULT 'PHP',
      initiated_by VARCHAR(100) NOT NULL,
      approved_by VARCHAR(100),
      status VARCHAR(50) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ELIGIBLE', 'SCHEDULED', 'PROCESSING', 'RELEASED', 'RECONCILED', 'ON_HOLD', 'CANCELLED')),
      bank_reference VARCHAR(100),
      notes TEXT,
      initiated_at TIMESTAMPTZ DEFAULT NOW(),
      approved_at TIMESTAMPTZ,
      released_at TIMESTAMPTZ
    );
    ALTER TABLE disbursements ADD COLUMN IF NOT EXISTS type VARCHAR(20) DEFAULT 'SCHOLARSHIP';
    ALTER TABLE disbursements ADD COLUMN IF NOT EXISTS fund_id VARCHAR(50);
    ALTER TABLE disbursements ADD COLUMN IF NOT EXISTS term VARCHAR(100);
    ALTER TABLE disbursements ADD COLUMN IF NOT EXISTS user_id INTEGER;
    ALTER TABLE disbursements ADD COLUMN IF NOT EXISTS released_by VARCHAR(100);
    ALTER TABLE disbursements ADD COLUMN IF NOT EXISTS reconciled_at TIMESTAMPTZ;
    ALTER TABLE disbursements ADD COLUMN IF NOT EXISTS reconciled_by VARCHAR(150);
    ALTER TABLE disbursements ADD COLUMN IF NOT EXISTS settlement_hash VARCHAR(255);
    ALTER TABLE disbursements ADD COLUMN IF NOT EXISTS batch_id VARCHAR(100);
    CREATE INDEX IF NOT EXISTS idx_disbursements_student_term ON disbursements(student_id, term, type);
    CREATE INDEX IF NOT EXISTS idx_disbursements_status ON disbursements(status);
  `);
  if (targetPool === pool) ensured = true;
}

module.exports = { ensureDisbursementTable };

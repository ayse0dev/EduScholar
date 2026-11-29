// backend/services/disbursementService.js
// Payout ledger: scholarship / bursary / work-study payouts with two-person approval and
// vault-balance control. A payout is only RELEASED if a matching fund pool's vault
// (credited drawdowns minus payouts already made) can cover it.
const { pool } = require('../config/db');
const { ensureDisbursementTable } = require('../models/disbursementModel');

class PayoutError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const POOL_PURPOSE = { SCHOLARSHIP: 'scholarship', BURSARY: 'bursary', WORK_STUDY: 'work_study' };

// Forward-only workflow. PENDING -> SCHEDULED happens only through approve() (two-person rule).
const TRANSITIONS = {
  PENDING: ['ON_HOLD', 'CANCELLED'],
  SCHEDULED: ['PROCESSING', 'RELEASED', 'ON_HOLD', 'CANCELLED'],
  PROCESSING: ['RELEASED', 'ON_HOLD', 'CANCELLED'],
  ON_HOLD: ['SCHEDULED', 'CANCELLED'],
  RELEASED: ['RECONCILED'],
};

const AWARDED = ['approved', 'granted', 'paid', 'awarded', 'disbursed', 'released'];
const actorId = (actor) => String(actor?.id ?? 'SYSTEM');

async function withTx(fn) {
  await ensureDisbursementTable();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function nextDisbursementId(client) {
  const r = await client.query(
    `SELECT COALESCE(MAX(CAST(SUBSTRING(disbursement_id FROM '[0-9]+$') AS INTEGER)), 0) + 1 AS next FROM disbursements`
  );
  return `DISB-${new Date().getFullYear()}-${String(r.rows[0].next).padStart(4, '0')}`;
}

async function insertDisbursement(client, d) {
  const id = await nextDisbursementId(client);
  const r = await client.query(
    `INSERT INTO disbursements
       (disbursement_id, student_id, application_id, amount, initiated_by, status, notes, type, term, user_id, initiated_at)
     VALUES ($1, $2, $3, $4, $5, 'PENDING', $6, $7, $8, $9, NOW())
     RETURNING *`,
    [id, d.studentId, d.applicationId || 'N/A', d.amount, d.initiatedBy, d.notes || null, d.type, d.term || null, d.userId || null]
  );
  return r.rows[0];
}

// ---------------------------------------------------------------------------
// Approve: PENDING -> SCHEDULED. The approver must be a different person than the initiator.
// ---------------------------------------------------------------------------
async function approveWithClient(client, disbursementId, actor, notes) {
  const r = await client.query('SELECT * FROM disbursements WHERE disbursement_id = $1 FOR UPDATE', [disbursementId]);
  const d = r.rows[0];
  if (!d) throw new PayoutError(`Disbursement ${disbursementId} not found`, 404);
  if (d.status !== 'PENDING') throw new PayoutError(`Disbursement ${disbursementId} is ${d.status}; only PENDING payouts can be approved.`, 409);
  if (d.initiated_by === actorId(actor)) {
    throw new PayoutError('Segregation of duties: the person who initiated a payout cannot approve it. Another authorized officer must approve.', 403);
  }
  const u = await client.query(
    `UPDATE disbursements SET approved_by = $1, approved_at = NOW(), status = 'SCHEDULED', notes = COALESCE($2, notes)
     WHERE disbursement_id = $3 RETURNING *`,
    [actorId(actor), notes || null, disbursementId]
  );
  return u.rows[0];
}

const approve = (disbursementId, actor, notes) => withTx((client) => approveWithClient(client, disbursementId, actor, notes));

// ---------------------------------------------------------------------------
// Status transitions (hold, cancel, process, release, reconcile)
// ---------------------------------------------------------------------------
async function transitionWithClient(client, disbursementId, to, actor, { notes, bankReference } = {}) {
  const r = await client.query('SELECT * FROM disbursements WHERE disbursement_id = $1 FOR UPDATE', [disbursementId]);
  const d = r.rows[0];
  if (!d) throw new PayoutError(`Disbursement ${disbursementId} not found`, 404);

  const allowed = TRANSITIONS[d.status];
  if (!allowed) throw new PayoutError(`Disbursement ${disbursementId} is ${d.status} and can no longer be changed.`, 409);
  if (!allowed.includes(to)) {
    throw new PayoutError(`Invalid step: ${d.status} can only move to ${allowed.join(' or ')}.`, 409);
  }
  if (to === 'SCHEDULED' && !d.approved_by) {
    throw new PayoutError('This payout has not been approved yet; approve it instead.', 409);
  }

  let fundId = d.fund_id;
  if (to === 'RELEASED') {
    // The vault must be able to cover the payout: credited drawdowns minus payouts already released.
    const purpose = POOL_PURPOSE[d.type] || 'scholarship';
    const pools = await client.query(
      `SELECT * FROM treasury_fund_pools WHERE purpose = $1 AND COALESCE(status, 'Active') = 'Active' ORDER BY id FOR UPDATE`,
      [purpose]
    );
    const amount = Number(d.amount);
    const fund = pools.rows.find((p) => Number(p.disbursed_amount) - Number(p.paid_out_amount || 0) >= amount);
    if (!fund) {
      const vault = pools.rows.reduce((a, p) => a + Number(p.disbursed_amount) - Number(p.paid_out_amount || 0), 0);
      throw new PayoutError(
        `Insufficient ${purpose.replace('_', '-')} vault balance: ₱${vault.toLocaleString()} available, ₱${amount.toLocaleString()} needed. Ask the City Treasury to credit a fund drawdown first (Treasury > Budget).`,
        409
      );
    }
    await client.query(
      'UPDATE treasury_fund_pools SET paid_out_amount = COALESCE(paid_out_amount, 0) + $1, updated_at = NOW() WHERE id = $2',
      [amount, fund.id]
    );
    fundId = fund.id;
  }

  const u = await client.query(
    `UPDATE disbursements SET
       status = $1::varchar,
       fund_id = $2,
       notes = COALESCE($3, notes),
       bank_reference = COALESCE($4, bank_reference),
       released_by = CASE WHEN $1::varchar = 'RELEASED' THEN $5::varchar ELSE released_by END,
       released_at = CASE WHEN $1::varchar = 'RELEASED' THEN NOW() ELSE released_at END,
       reconciled_at = CASE WHEN $1::varchar = 'RECONCILED' THEN NOW() ELSE reconciled_at END
     WHERE disbursement_id = $6 RETURNING *`,
    [to, fundId, notes || null, bankReference || null, actorId(actor), disbursementId]
  );
  const updated = u.rows[0];

  if (to === 'RELEASED' && updated.user_id) {
    // conditional insert: a failed statement would abort the whole transaction
    await client.query(
      `INSERT INTO payment_history (user_id, amount, paid_date, description, period)
       SELECT u.id, $2, CURRENT_DATE, $3, $4 FROM users u WHERE u.id = $1`,
      [
        updated.user_id,
        updated.amount,
        `${updated.type === 'WORK_STUDY' ? 'Work-study payroll' : updated.type === 'BURSARY' ? 'Bursary' : 'Scholarship'} payout ${updated.disbursement_id}`,
        updated.term || null,
      ]
    );
  }

  if (to === 'CANCELLED' && d.type === 'WORK_STUDY') {
    // free the hours so they can be paid in another payroll run
    await client.query('UPDATE work_study_logs SET disbursement_id = NULL WHERE disbursement_id = $1', [d.id]);
  }
  return updated;
}

const transition = (disbursementId, to, actor, opts) => withTx((client) => transitionWithClient(client, disbursementId, to, actor, opts));

// ---------------------------------------------------------------------------
// Work-study payroll: approved, not-yet-paid hours x job rate, one payout per student
// ---------------------------------------------------------------------------
async function pendingWorkStudyHours() {
  await ensureDisbursementTable();
  const r = await pool.query(
    `SELECT l.user_id, u.name AS student_name, u.student_id,
            COUNT(*)::int AS logs, SUM(l.hours_logged)::numeric AS hours,
            SUM(l.hours_logged * COALESCE(j.hourly_rate, 120))::numeric AS amount
     FROM work_study_logs l
     JOIN work_study_jobs j ON j.id = l.job_id
     LEFT JOIN users u ON u.id = l.user_id
     WHERE l.status = 'Approved' AND l.disbursement_id IS NULL
     GROUP BY l.user_id, u.name, u.student_id
     ORDER BY u.name`
  );
  return r.rows.map((x) => ({ ...x, hours: Number(x.hours), amount: Number(Number(x.amount).toFixed(2)) }));
}

async function generateWorkStudyPayroll(actor) {
  return withTx(async (client) => {
    // lock the unpaid approved logs first (FOR UPDATE cannot be combined with GROUP BY)
    await client.query(`SELECT id FROM work_study_logs WHERE status = 'Approved' AND disbursement_id IS NULL FOR UPDATE`);
    const groups = await client.query(
      `SELECT l.user_id, u.student_id, ARRAY_AGG(l.id) AS log_ids, SUM(l.hours_logged)::numeric AS hours,
              SUM(l.hours_logged * COALESCE(j.hourly_rate, 120))::numeric AS amount
       FROM work_study_logs l
       JOIN work_study_jobs j ON j.id = l.job_id
       LEFT JOIN users u ON u.id = l.user_id
       WHERE l.status = 'Approved' AND l.disbursement_id IS NULL
       GROUP BY l.user_id, u.student_id`
    );
    const created = [];
    const period = new Date().toISOString().slice(0, 7);
    for (const g of groups.rows) {
      const amount = Number(Number(g.amount).toFixed(2));
      if (amount <= 0) continue;
      const d = await insertDisbursement(client, {
        studentId: g.student_id || String(g.user_id),
        userId: g.user_id,
        applicationId: 'WORK-STUDY',
        amount,
        initiatedBy: actorId(actor),
        type: 'WORK_STUDY',
        term: `Payroll ${period}`,
        notes: `${g.log_ids.length} approved time log(s), ${Number(g.hours)} hrs`,
      });
      await client.query('UPDATE work_study_logs SET disbursement_id = $1 WHERE id = ANY($2::int[])', [d.id, g.log_ids]);
      created.push(d);
    }
    return created;
  });
}

// ---------------------------------------------------------------------------
// Scholar payouts driven by the Treasury "Payroll Authorization" screen (student_registry)
// ---------------------------------------------------------------------------
async function findScholar(key) {
  const r = await pool.query(`SELECT * FROM student_registry WHERE id::text = $1 OR student_id = $1 LIMIT 1`, [String(key)]);
  return r.rows[0] || null;
}

async function findTermDisbursement(client, scholar) {
  const r = await client.query(
    `SELECT * FROM disbursements
     WHERE student_id = $1 AND COALESCE(term, '') = $2 AND type = 'SCHOLARSHIP' AND status <> 'CANCELLED'
     ORDER BY id DESC LIMIT 1 FOR UPDATE`,
    [scholar.student_id, scholar.current_term || '']
  );
  return r.rows[0] || null;
}

/**
 * Mirror a registry disbursement_status change into the payout ledger.
 * Throws PayoutError (4xx) when the change is not allowed; returns the disbursement or null.
 */
async function syncFromRegistry(scholarKey, disbursementStatus, actor) {
  const money = ['Approved for Payout', 'Authorized', 'Disbursed', 'On-Hold', 'Scheduled', 'Pending', 'Reconciled'];
  if (!money.includes(disbursementStatus)) return null;

  const scholar = await findScholar(scholarKey);
  if (!scholar) return null; // the registry controller returns the 404

  return withTx(async (client) => {
    const existing = await findTermDisbursement(client, scholar);

    // ---- authorize
    if (disbursementStatus === 'Approved for Payout' || disbursementStatus === 'Authorized') {
      if (existing && ['RELEASED', 'RECONCILED'].includes(existing.status)) {
        throw new PayoutError(`This scholar was already paid for ${scholar.current_term} (${existing.disbursement_id}).`, 409);
      }
      let d = existing;
      if (!d) {
        const amount = Number(scholar.grant_amount) || 0;
        if (amount <= 0) throw new PayoutError('This scholar has no grant amount set, so a payout cannot be created.', 422);
        let awardedBy = 'SYSTEM';
        let applicationId = 'REGISTRY';
        if (scholar.user_id) {
          const a = await client.query(
            `SELECT id, application_code, awarded_by_user_id FROM applications
             WHERE user_id = $1 AND LOWER(status) = ANY($2::text[]) ORDER BY id DESC LIMIT 1`,
            [scholar.user_id, AWARDED]
          );
          if (a.rows[0]) {
            applicationId = a.rows[0].application_code || String(a.rows[0].id);
            if (a.rows[0].awarded_by_user_id != null) awardedBy = String(a.rows[0].awarded_by_user_id);
          }
        }
        d = await insertDisbursement(client, {
          studentId: scholar.student_id,
          userId: scholar.user_id,
          applicationId,
          amount,
          initiatedBy: awardedBy,
          type: 'SCHOLARSHIP',
          term: scholar.current_term || '',
          notes: `Grant for ${scholar.current_term || 'current term'}`,
        });
      }
      if (d.status === 'PENDING') d = await approveWithClient(client, d.disbursement_id, actor);
      else if (d.status === 'ON_HOLD' && d.approved_by) d = await transitionWithClient(client, d.disbursement_id, 'SCHEDULED', actor);
      return d;
    }

    // ---- release
    if (disbursementStatus === 'Disbursed') {
      if (!existing) throw new PayoutError('Authorize this payout first (Approved for Payout) before marking it Disbursed.', 409);
      if (['RELEASED', 'RECONCILED'].includes(existing.status)) return existing;
      if (existing.status === 'PENDING') throw new PayoutError('This payout is not approved yet. Another officer must authorize it first.', 409);
      return transitionWithClient(client, existing.disbursement_id, 'RELEASED', actor);
    }

    // ---- hold
    if (disbursementStatus === 'On-Hold') {
      if (existing && ['PENDING', 'SCHEDULED', 'PROCESSING'].includes(existing.status)) {
        return transitionWithClient(client, existing.disbursement_id, 'ON_HOLD', actor);
      }
      return existing;
    }

    // ---- reconcile
    if (disbursementStatus === 'Reconciled') {
      if (existing && existing.status === 'RELEASED') return transitionWithClient(client, existing.disbursement_id, 'RECONCILED', actor);
      return existing;
    }

    // ---- reset back to Scheduled/Pending: cancel anything not yet paid; paid money is never un-paid
    if (existing && ['PENDING', 'SCHEDULED', 'PROCESSING', 'ON_HOLD'].includes(existing.status)) {
      return transitionWithClient(client, existing.disbursement_id, 'CANCELLED', actor, { notes: 'Reset to scheduled' });
    }
    return existing;
  });
}

async function list({ status, type, search } = {}) {
  await ensureDisbursementTable();
  const clauses = [];
  const values = [];
  if (status && status !== 'All') { values.push(status); clauses.push(`d.status = $${values.length}`); }
  if (type && type !== 'All') { values.push(type); clauses.push(`d.type = $${values.length}`); }
  if (search) { values.push(`%${search}%`); clauses.push(`(d.disbursement_id ILIKE $${values.length} OR d.student_id ILIKE $${values.length} OR u.name ILIKE $${values.length})`); }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const r = await pool.query(
    `SELECT d.*, u.name AS student_name, ui.name AS initiated_by_name, ua.name AS approved_by_name
     FROM disbursements d
     LEFT JOIN users u ON u.id = d.user_id
     LEFT JOIN users ui ON ui.id::text = d.initiated_by
     LEFT JOIN users ua ON ua.id::text = d.approved_by
     ${where}
     ORDER BY d.id DESC LIMIT 500`,
    values
  );
  return r.rows.map((x) => ({ ...x, amount: Number(x.amount) }));
}

module.exports = {
  PayoutError,
  approve,
  transition,
  generateWorkStudyPayroll,
  pendingWorkStudyHours,
  syncFromRegistry,
  list,
};

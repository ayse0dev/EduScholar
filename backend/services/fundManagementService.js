// backend/services/fundManagementService.js
const { pool } = require('../config/db');
const { broadcast } = require('../realtime/socketServer');

/**
 * Scholarship Fund & Revenue Treasury Service
 * 
 * Manages government fund sources, donor endowments, and Funder Drawdown Pull Requests.
 * Allows administrators to request budget tranches from the City Treasury / Sponsoring Agencies
 * with official voucher issuance and audit trail. Connected to PostgreSQL.
 */

// Error carrying an HTTP status so routes can return a meaningful 4xx instead of a blanket 500.
class FundError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

// Allowed forward-only workflow for a drawdown request.
const DRAWDOWN_TRANSITIONS = {
  'Submitted to Funder Treasury': ['Pending Accountant Pre-Audit', 'Rejected'],
  'Pending Accountant Pre-Audit': ['Pending Treasury Warrant', 'Rejected'],
  'Pending Treasury Warrant': ['Ready for Disbursement', 'Rejected'],
  'Ready for Disbursement': ['Transferred & Credited', 'Rejected'],
};

class FundManagementService {
  /**
   * Get all fund pools with calculated remaining balances
   */
  async getFundPools() {
    const res = await pool.query('SELECT * FROM treasury_fund_pools ORDER BY created_at ASC');
    return res.rows.map((pool) => {
      const totalBudget = parseFloat(pool.total_budget) || 0;
      const disbursed = parseFloat(pool.disbursed_amount) || 0;
      const committed = parseFloat(pool.committed_amount) || 0;
      const paidOut = parseFloat(pool.paid_out_amount) || 0;
      const remaining = totalBudget - (disbursed + committed);
      const utilization = totalBudget > 0 ? Math.round(((disbursed + committed) / totalBudget) * 100) : 0;

      return {
        ...pool,
        total_budget: totalBudget,
        disbursed_amount: disbursed,
        committed_amount: committed,
        paid_out_amount: paidOut,
        // credited to the vault by Treasury minus what has already been paid out to students/workers
        vault_balance: Math.max(0, disbursed - paidOut),
        remaining_balance: Math.max(0, remaining),
        utilization_rate: `${utilization}%`,
      };
    });
  }

  /**
   * Get all funder drawdown pull requests
   */
  async getDrawdownRequests() {
    const res = await pool.query('SELECT * FROM treasury_drawdown_requests ORDER BY requested_date DESC, created_at DESC');
    return res.rows.map((req) => ({
      ...req,
      requested_amount: parseFloat(req.requested_amount) || 0,
      target_programs: typeof req.target_programs === 'string' ? JSON.parse(req.target_programs) : (req.target_programs || []),
    }));
  }

  /**
   * Create a new formal Funder Drawdown Pull Request.
   * Safeguards: explicit positive amount, valid fund, amount <= remaining balance
   * (checked under a row lock so concurrent requests cannot overspend).
   */
  async createDrawdownRequest({ fund_id, requested_amount, tranche_name, target_programs, justification }, actor = {}) {
    const amount = Number(requested_amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new FundError('A requested amount greater than zero is required.', 400);
    }
    if (!fund_id) {
      throw new FundError('Please choose the fund pool to draw from (fund_id is required).', 400);
    }

    const client = await pool.connect();
    let newRequest;
    let fund;
    let reqId;
    try {
      await client.query('BEGIN');

      const fundRes = await client.query('SELECT * FROM treasury_fund_pools WHERE id = $1 FOR UPDATE', [fund_id]);
      fund = fundRes.rows[0];
      if (!fund) throw new FundError('Fund pool not found.', 404);
      if (fund.status && fund.status !== 'Active') {
        throw new FundError(`Fund pool "${fund.name}" is ${fund.status} and cannot receive new requests.`, 409);
      }

      const remaining = (parseFloat(fund.total_budget) || 0) - (parseFloat(fund.disbursed_amount) || 0) - (parseFloat(fund.committed_amount) || 0);
      if (amount > remaining) {
        throw new FundError(
          `Requested ₱${amount.toLocaleString()} exceeds the remaining balance of ₱${Math.max(0, remaining).toLocaleString()} in "${fund.name}".`,
          422
        );
      }

      const seqRes = await client.query(
        `SELECT COALESCE(MAX(CAST(SUBSTRING(id FROM '[0-9]+$') AS INTEGER)), 0) + 1 AS next FROM treasury_drawdown_requests`
      );
      reqId = `DR-QC-2026-${String(seqRes.rows[0].next).padStart(3, '0')}`;
      const voucherNumber = `QC-TREASURY-REQ-${Date.now().toString().slice(-6)}`;
      const reqDate = new Date().toISOString().split('T')[0];
      const programsArr = Array.isArray(target_programs) && target_programs.length > 0
        ? target_programs
        : ['Economic Scholarship (Need-Based)', 'Tertiary Academic'];

      const insertRes = await client.query(
        `INSERT INTO treasury_drawdown_requests
         (id, fund_id, fund_name, funder_agency, requested_amount, tranche_name, target_programs, justification, status, requested_by, requested_by_user_id, requested_date, voucher_number, disbursed_to_vault)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, 'Pending Accountant Pre-Audit', $9, $10, $11, $12, FALSE)
         RETURNING *`,
        [
          reqId,
          fund.id,
          fund.name,
          fund.funder_agency,
          amount,
          tranche_name || `Disbursement Tranche (${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })})`,
          JSON.stringify(programsArr),
          justification || 'Official scholarship grant tranche requested for qualified student scholars.',
          actor.name || 'Quezon City Scholarship Board Administrator',
          actor.id ?? null,
          reqDate,
          voucherNumber,
        ]
      );

      await client.query(
        `UPDATE treasury_fund_pools
         SET committed_amount = committed_amount + $1, updated_at = NOW()
         WHERE id = $2`,
        [amount, fund.id]
      );

      await client.query('COMMIT');
      newRequest = { ...insertRes.rows[0], requested_amount: amount, target_programs: programsArr };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }

    // Dispatch real-time in-app notification to City Treasury and System Admins
    try {
      const treasuryUsers = await pool.query("SELECT id FROM users WHERE role IN ('treasury', 'system_admin')");
      for (const tUser of treasuryUsers.rows) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'warning', FALSE, 'fund_grant_request', '/treasury/budget')`,
          [
            tUser.id,
            `🏛️ Grant Fund Request: ₱${amount.toLocaleString()} (${fund.name})`,
            `Administrator requested a budget drawdown of ₱${amount.toLocaleString()} for "${newRequest.tranche_name}". Please review and authorize grant release in Treasury Portal.`,
          ]
        );
      }

      broadcast({
        type: 'FUND_GRANT_REQUESTED',
        data: newRequest,
        timestamp: new Date().toISOString(),
      });
    } catch (notifErr) {
      console.warn('[fundManagementService] Treasury notification note:', notifErr.message);
    }

    return {
      success: true,
      message: `Funder Drawdown Request ${reqId} for ₱${amount.toLocaleString()} successfully submitted to ${fund.funder_agency}!`,
      data: newRequest,
    };
  }

  /**
   * Move a drawdown request through its workflow.
   * Safeguards: forward-only transitions, the requester cannot act on their own request,
   * crediting happens exactly once, and rejecting releases the committed amount.
   */
  async updateDrawdownStatus(id, newStatus, approvalNotes = '', actor = {}) {
    // Legacy alias used by older clients
    if (newStatus === 'Approved') newStatus = 'Transferred & Credited';

    const client = await pool.connect();
    let updatedReq;
    let reqAmount = 0;
    let reqRow;
    let isCredited = false;
    try {
      await client.query('BEGIN');

      const reqRes = await client.query('SELECT * FROM treasury_drawdown_requests WHERE id = $1 FOR UPDATE', [id]);
      reqRow = reqRes.rows[0];
      if (!reqRow) throw new FundError('Drawdown request not found', 404);

      const allowed = DRAWDOWN_TRANSITIONS[reqRow.status];
      if (!allowed) {
        throw new FundError(`Request ${id} is already "${reqRow.status}" and can no longer be changed.`, 409);
      }
      if (!allowed.includes(newStatus)) {
        throw new FundError(`Invalid step: "${reqRow.status}" can only move to ${allowed.map((x) => `"${x}"`).join(' or ')}.`, 409);
      }
      if (reqRow.requested_by_user_id != null && actor.id != null && String(reqRow.requested_by_user_id) === String(actor.id)) {
        throw new FundError('Segregation of duties: you cannot approve or process a drawdown request that you submitted.', 403);
      }

      reqAmount = parseFloat(reqRow.requested_amount) || 0;
      isCredited = newStatus === 'Transferred & Credited';
      const isRejected = newStatus === 'Rejected';
      const approvedDate = isCredited ? new Date().toISOString().split('T')[0] : reqRow.approved_date;

      const updateReqRes = await client.query(
        `UPDATE treasury_drawdown_requests
         SET status = $1, approved_date = $2, disbursed_to_vault = $3, approval_notes = $4,
             approved_by_user_id = $5, updated_at = NOW()
         WHERE id = $6
         RETURNING *`,
        [newStatus, approvedDate, isCredited ? true : reqRow.disbursed_to_vault, approvalNotes || reqRow.approval_notes, actor.id ?? null, id]
      );

      if (isCredited) {
        // Move from committed to disbursed in fund pool
        await client.query(
          `UPDATE treasury_fund_pools
           SET committed_amount = GREATEST(0, committed_amount - $1),
               disbursed_amount = disbursed_amount + $1,
               tranches_released = tranches_released + 1,
               last_drawdown_date = $2,
               updated_at = NOW()
           WHERE id = $3`,
          [reqAmount, approvedDate, reqRow.fund_id]
        );
      } else if (isRejected) {
        // Release the reserved amount back to the pool
        await client.query(
          `UPDATE treasury_fund_pools
           SET committed_amount = GREATEST(0, committed_amount - $1), updated_at = NOW()
           WHERE id = $2`,
          [reqAmount, reqRow.fund_id]
        );
      }

      await client.query('COMMIT');
      updatedReq = {
        ...updateReqRes.rows[0],
        requested_amount: reqAmount,
        target_programs: typeof updateReqRes.rows[0].target_programs === 'string'
          ? JSON.parse(updateReqRes.rows[0].target_programs)
          : (updateReqRes.rows[0].target_programs || []),
      };
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }

    if (isCredited) {
      // Dispatch notification to Admins that funds have been credited
      try {
        const adminUsers = await pool.query("SELECT id FROM users WHERE role IN ('admin', 'system_admin')");
        for (const aUser of adminUsers.rows) {
          await pool.query(
            `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
             VALUES ($1, $2, $3, 'success', FALSE, 'fund_credited', '/admin/funds')`,
            [
              aUser.id,
              `✅ Funds Credited: ₱${reqAmount.toLocaleString()}`,
              `City Treasury approved and credited ${reqRow.tranche_name} (₱${reqAmount.toLocaleString()}) to active vault.`,
            ]
          );
        }

        broadcast({
          type: 'FUND_CREDITED',
          data: updatedReq,
          timestamp: new Date().toISOString(),
        });
      } catch (notifErr) {
        console.warn('[fundManagementService] Admin notification note:', notifErr.message);
      }
    }

    return {
      success: true,
      message: `Drawdown Request ${id} status updated to "${newStatus}"`,
      data: updatedReq,
    };
  }

  /**
   * Create a new Fund Pool
   */
  async createFundPool(poolData) {
    const id = `FUND-CUSTOM-${Date.now().toString().slice(-4)}`;
    const totalBudget = parseFloat(poolData.total_budget) || 5000000.00;

    const res = await pool.query(
      `INSERT INTO treasury_fund_pools 
       (id, name, funder_agency, funder_type, revenue_source, total_budget, disbursed_amount, committed_amount, fiscal_year, status, contact_person, tranches_released, last_drawdown_date, purpose)
       VALUES ($1, $2, $3, $4, $5, $6, 0.00, 0.00, $7, 'Active', $8, 0, NULL, $9)
       RETURNING *`,
      [
        id,
        poolData.name,
        poolData.funder_agency || 'Quezon City Local Government Unit',
        poolData.funder_type || 'LGU Educational Appropriation',
        poolData.revenue_source || 'City Special Education Allocation',
        totalBudget,
        poolData.fiscal_year || 'FY 2026-2027',
        poolData.contact_person || 'City Budget Office',
        ['scholarship', 'bursary', 'work_study'].includes(poolData.purpose) ? poolData.purpose : 'scholarship',
      ]
    );

    const poolRow = res.rows[0];
    return {
      ...poolRow,
      total_budget: totalBudget,
      disbursed_amount: 0,
      committed_amount: 0,
      remaining_balance: totalBudget,
      utilization_rate: '0%',
    };
  }
}

module.exports = new FundManagementService();
module.exports.FundError = FundError;

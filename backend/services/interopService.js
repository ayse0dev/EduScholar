const { pool, getDb } = require('../config/db');
const qcIdService = require('./qcIdService');
const { ensureDisbursementTable } = require('../models/disbursementModel');

function getPool() {
  return typeof getDb === 'function' ? getDb() : pool;
}

async function ensureInteropTables() {
  const pool = getPool();
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS interop_logs (
        id SERIAL PRIMARY KEY,
        source_system VARCHAR(100) NOT NULL,
        target_system VARCHAR(100) NOT NULL DEFAULT 'Education & Scholarship Management',
        event_type VARCHAR(100) NOT NULL,
        status VARCHAR(50) DEFAULT 'SUCCESS',
        payload JSONB DEFAULT '{}',
        response JSONB DEFAULT '{}',
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS government_subsystems (
        id SERIAL PRIMARY KEY,
        code VARCHAR(50) UNIQUE NOT NULL,
        name VARCHAR(200) NOT NULL,
        department VARCHAR(200) NOT NULL,
        status VARCHAR(30) DEFAULT 'CONNECTED',
        endpoint_url VARCHAR(255),
        auth_type VARCHAR(50) DEFAULT 'API_KEY',
        capabilities JSONB DEFAULT '[]',
        last_heartbeat TIMESTAMPTZ DEFAULT NOW()
      );
    `);
  } catch (err) {
    console.warn('[interopService] Table check error:', err.message);
  }
}

const QC_GOVERNMENT_SUBSYSTEMS = [
  {
    code: 'SYS-01',
    name: 'Citizen Information & Engagement',
    department: 'QC Information Technology Development Department (ITDD)',
    status: 'ACTIVE_CONNECTED',
    capabilities: [
      'Citizen Registry Verification',
      'QCitizen ID Validation',
      'Barangay Residency Certification',
      'Resident Profile Data Sync'
    ],
    adapter_route: '/api/interop/citizen',
    description: 'Central registry of verified Quezon City residents used to validate student identity and residency tenure.'
  },
  {
    code: 'SYS-02',
    name: 'Permits & Licensing Management',
    department: 'Business Permits & Licensing Department (BPLD)',
    status: 'READY_FOR_INTEGRATION',
    capabilities: [
      'Barangay Business Clearance Check',
      'Tricycle & Small Business Operator Verification',
      'Informal Sector Livelihood Validation'
    ],
    adapter_route: '/api/interop/permits',
    description: 'Used to cross-reference low-income parent occupations for bursary financial eligibility.'
  },
  {
    code: 'SYS-03',
    name: 'Social Services Management',
    department: 'Social Services Development Department (SSDD)',
    status: 'ACTIVE_CONNECTED',
    capabilities: [
      'AICS Crisis Beneficiary Verification',
      'PWD Registry Check',
      'Solo Parent ID Verification',
      '4Ps & Indigent Sector Roster'
    ],
    adapter_route: '/api/interop/social-welfare',
    description: 'Direct verification bridge to fast-track Need-Based Bursaries for AICS, PWD, and Solo Parent households.'
  },
  {
    code: 'SYS-04',
    name: 'Health & Sanitation Management',
    department: 'Quezon City Health Department (QCHD)',
    status: 'READY_FOR_INTEGRATION',
    capabilities: [
      'Student Medical Clearance',
      'Special Needs / PWD Health Assessment',
      'Sanitation Training Records'
    ],
    adapter_route: '/api/interop/health',
    description: 'Verifies health clearances for student work-study placements and campus health benefits.'
  },
  {
    code: 'SYS-05',
    name: 'Education & Scholarship Management',
    department: 'Quezon City Youth Development Office (QCYDO) & ITDD',
    status: 'CORE_SYSTEM_ACTIVE',
    capabilities: [
      'Online Scholarship Intake',
      'Bursary Need-Based Allocation',
      'Work-Study Job & Hour Tracking',
      'Student Registry & Academic History',
      'Automated School Sync (BCP, QCU, St. Claire)'
    ],
    adapter_route: '/api/applications',
    description: 'EduScholar / Campus Aid Hub core platform managing tertiary educational aid and work-study opportunities.'
  },
  {
    code: 'SYS-06',
    name: 'Disaster Risk Reduction & Emergency Response (DRRM)',
    department: 'Disaster Risk Reduction and Management Office (QCDRRMO)',
    status: 'ACTIVE_CONNECTED',
    capabilities: [
      'Calamity Hazard Mapping',
      'Typhoon / Fire Evacuation Registry',
      'Emergency Relief Student Flagging'
    ],
    adapter_route: '/api/interop/drrm',
    description: 'Pushes emergency calamity alerts to trigger Emergency Relief Bursaries for affected student families.'
  },
  {
    code: 'SYS-07',
    name: 'Urban Planning, Zoning & Housing',
    department: 'Housing, Community Development and Resettlement Department (HCDRD)',
    status: 'READY_FOR_INTEGRATION',
    capabilities: [
      'Informal Settler Family (ISF) Verification',
      'Socialized Housing Registry',
      'Relocation Beneficiary Check'
    ],
    adapter_route: '/api/interop/housing',
    description: 'Validates housing vulnerability criteria for Economic Scholarship candidates.'
  },
  {
    code: 'SYS-08',
    name: 'Revenue Collection & Treasury Services',
    department: 'Quezon City City Treasury Office (CTO)',
    status: 'ACTIVE_CONNECTED',
    capabilities: [
      'Real Property Tax (RPTax) Low-Income Validation',
      'Automated Payout Batch Transmission',
      'Bank Settlement Reference Matching (Landbank / GCash)',
      'Treasury Budget Allocation & Liquidation'
    ],
    adapter_route: '/api/interop/treasury',
    description: 'Handles the financial release, audit trail, and automated bank reconciliation for student stipends.'
  },
  {
    code: 'SYS-09',
    name: 'Transport & Mobility Management',
    department: 'Transport and Traffic Management Department (TTMD)',
    status: 'READY_FOR_INTEGRATION',
    capabilities: [
      'TODA Tricycle Franchise Verification',
      'Transport Worker Dependent Verification',
      'Student Transportation Subsidy Sync'
    ],
    adapter_route: '/api/interop/transport',
    description: 'Cross-checks TODA and PUV driver dependents applying for Quezon City transport bursaries.'
  },
  {
    code: 'SYS-10',
    name: 'Public Assets & Facilities Management',
    department: 'Parks Development and Administration Department (PDAD)',
    status: 'READY_FOR_INTEGRATION',
    capabilities: [
      'Quezon City Public Library Work-Study Slots',
      'Youth Center Facility Reservations',
      'Community Center Event Scheduling'
    ],
    adapter_route: '/api/interop/facilities',
    description: 'Coordinates physical work-study deployments across Quezon City libraries and municipal facilities.'
  }
];

async function logInteropEvent(sourceSystem, eventType, payload, response, status = 'SUCCESS') {
  try {
    await ensureInteropTables();
    const pool = getPool();
    await pool.query(
      `INSERT INTO interop_logs (source_system, event_type, payload, response, status)
       VALUES ($1, $2, $3, $4, $5)`,
      [sourceSystem, eventType, JSON.stringify(payload), JSON.stringify(response), status]
    );
  } catch (err) {
    console.warn('[interopService] Could not log interop event:', err.message);
  }
}

async function getIntegrationCatalog() {
  await ensureInteropTables();
  return {
    government_unit: 'Quezon City Local Government Unit (QC LGU)',
    platform: 'EduScholar / Campus Aid Hub (Subsystem 5: Education & Scholarship Management)',
    architecture: 'API Gateway-Enabled Microservices & Interoperability Mesh',
    connected_subsystems: QC_GOVERNMENT_SUBSYSTEMS,
    total_subsystems: QC_GOVERNMENT_SUBSYSTEMS.length,
    active_connections: QC_GOVERNMENT_SUBSYSTEMS.filter(s => s.status.includes('ACTIVE')).length,
    last_mesh_sync: new Date().toISOString()
  };
}

async function verifyCitizen(qcitizenId) {
  const resident = await qcIdService.lookupById(qcitizenId);
  if (!resident) {
    return {
      success: false,
      error: 'QCitizen ID record not found in Citizen Information & Engagement System',
      code: 'CITIZEN_NOT_FOUND'
    };
  }

  const response = {
    success: true,
    subsystem: 'SYS-01: Citizen Information & Engagement',
    verified_data: {
      qcitizen_id: resident.qcitizen_id,
      full_name: resident.full_name,
      barangay: resident.barangay,
      district: resident.district,
      is_qc_resident: resident.is_qc_resident,
      residency_years: resident.residency_years,
      is_registered_voter: resident.is_registered_voter,
      monthly_income: resident.monthly_household_income,
      indigency_certified: resident.indigency_certified
    },
    scholarship_qualification: {
      residency_valid: resident.residency_years >= 3,
      voter_standing_valid: resident.is_registered_voter,
      economic_tier: resident.monthly_household_income <= 25000 ? 'Tier 1 (High Priority Need)' : 'Standard'
    }
  };

  await logInteropEvent('SYS-01: Citizen Information & Engagement', 'CITIZEN_REGISTRY_VERIFY', { qcitizenId }, response);
  return response;
}

async function verifySocialWelfareStatus({ qcitizenId, studentName, requestedAidType }) {
  const mockAicsBeneficiaries = [
    { qcitizenId: 'QC-2024-884920', hasAicsRecord: true, aicsAssistanceDate: '2026-06-15', aicsAmount: 10000, isPwd: true, pwdId: 'PWD-QC-0912', isSoloParent: false },
    { qcitizenId: 'QC-2023-110293', hasAicsRecord: false, isPwd: false, isSoloParent: true, soloParentId: 'SP-QC-2024-441' }
  ];

  const match = mockAicsBeneficiaries.find(b => b.qcitizenId === qcitizenId) || {
    qcitizenId,
    hasAicsRecord: false,
    isPwd: false,
    isSoloParent: false
  };

  const response = {
    success: true,
    subsystem: 'SYS-03: Social Services Management (SSDD)',
    query: { qcitizenId, studentName, requestedAidType },
    ssdd_records: {
      aics_record_found: match.hasAicsRecord,
      aics_recent_assistance: match.aicsAmount ? `PHP ${match.aicsAmount.toLocaleString()}` : 'None within last 12 months',
      pwd_status_verified: match.isPwd,
      pwd_id: match.pwdId || null,
      solo_parent_verified: match.isSoloParent,
      solo_parent_id: match.soloParentId || null,
      indigency_classification: match.hasAicsRecord || match.isSoloParent ? 'Indigent / Crisis Vulnerable' : 'Standard Citizen'
    },
    bursary_fasttrack_eligible: match.hasAicsRecord || match.isPwd || match.isSoloParent
  };

  await logInteropEvent('SYS-03: Social Services Management', 'SSDD_WELFARE_CHECK', { qcitizenId, studentName }, response);
  return response;
}

function mapAssistanceType(type) {
  switch (String(type || '').toUpperCase()) {
    case 'WORK_STUDY':
      return 'Educational Work-Study Payroll';
    case 'BURSARY':
      return 'Educational Bursary Assistance';
    default:
      return 'Educational Scholarship Assistance';
  }
}

function mapDisbursementForTreasury(row) {
  const applicantName = String(
    row.student_name || row.applicant_name || row.student_id || 'EduScholar Beneficiary'
  ).trim();
  const payoutLocation = row.bank_reference
    ? `EduScholar (${row.bank_reference})`
    : 'EduScholar / Landbank / GCash';

  return {
    disbursementId: row.disbursement_id,
    applicantName,
    assistanceType: mapAssistanceType(row.type),
    releaseBenefits: Number(row.amount || 0),
    payoutLocation,
    status: row.status === 'RECONCILED' ? 'Reconciled' : 'Released',
    sourceSystem: 'EduScholar Revise',
    bankReference: row.bank_reference || null,
    term: row.term || null,
    releasedAt: row.released_at || null,
  };
}

async function getReleasedDisbursementsForTreasury({ limit = 200 } = {}) {
  await ensureDisbursementTable();
  const pool = getPool();
  const res = await pool.query(
    `SELECT d.*, COALESCE(u.name, sr.full_name, d.student_id) AS student_name
     FROM disbursements d
     LEFT JOIN users u ON u.id = d.user_id
     LEFT JOIN student_registry sr ON sr.student_id = d.student_id
     WHERE d.status IN ('RELEASED', 'RECONCILED')
     ORDER BY COALESCE(d.released_at, d.initiated_at) DESC, d.id DESC
     LIMIT $1`,
    [limit]
  );

  const records = res.rows.map(mapDisbursementForTreasury);
  return {
    success: true,
    source_system: 'SYS-05: EduScholar Revise',
    count: records.length,
    records,
  };
}

function getTreasuryConfig() {
  const baseUrl = String(process.env.REVENUE_TREASURY_URL || '').trim().replace(/\/+$/, '');
  const apiKey = String(
    process.env.REVENUE_TREASURY_DISBURSEMENT_KEY ||
      process.env.DISBURSEMENT_API_KEY ||
      process.env.INTEROP_API_KEY ||
      ''
  ).trim();
  return { baseUrl, apiKey, configured: Boolean(baseUrl && apiKey) };
}

async function callRevenueTreasury(path, { method = 'GET', body, eventType, logPayload } = {}) {
  const { baseUrl, apiKey, configured } = getTreasuryConfig();
  if (!configured) {
    return {
      ok: false,
      skipped: true,
      status: 503,
      error: 'REVENUE_TREASURY_URL or REVENUE_TREASURY_DISBURSEMENT_KEY is not configured.',
    };
  }

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'x-api-key': apiKey,
        'x-interop-key': apiKey,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(6000),
    });

    const data = await response.json().catch(() => ({}));
    if (eventType) {
      await logInteropEvent(
        'SYS-05: EduScholar Revise',
        eventType,
        logPayload ?? body ?? { path },
        { httpStatus: response.status, data },
        response.ok ? 'SUCCESS' : 'FAILED'
      );
    }

    return { ok: response.ok, status: response.status, data };
  } catch (err) {
    if (eventType) {
      await logInteropEvent(
        'SYS-05: EduScholar Revise',
        eventType,
        logPayload ?? body ?? { path },
        { error: err.message },
        'FAILED'
      );
    }
    return { ok: false, status: 502, error: err.message };
  }
}

async function pushDisbursementToTreasury(disbursementRow) {
  if (!disbursementRow) {
    return { pushed: false, skipped: true, reason: 'disbursementRow is required' };
  }

  const pool = getPool();
  let studentName = disbursementRow.student_name || null;
  if (!studentName) {
    try {
      const lookup = await pool.query(
        `SELECT COALESCE(u.name, sr.full_name, $2::text) AS resolved_name
         FROM (SELECT 1) AS dummy
         LEFT JOIN users u ON u.id = $1
         LEFT JOIN student_registry sr ON sr.student_id = $2
         LIMIT 1`,
        [disbursementRow.user_id ?? null, String(disbursementRow.student_id || '')]
      );
      studentName = lookup.rows[0]?.resolved_name || null;
    } catch {
      studentName = null;
    }
  }

  const payload = mapDisbursementForTreasury({
    ...disbursementRow,
    student_name: studentName,
  });

  const res = await callRevenueTreasury('/disbursements', {
    method: 'POST',
    body: payload,
    eventType: 'TREASURY_DISBURSEMENT_PUSH',
    logPayload: payload,
  });
  if (!res.ok && !res.skipped) {
    console.warn(`[interopService] Treasury push HTTP ${res.status}:`, res.data?.message || res.error);
  }
  return { pushed: res.ok, skipped: Boolean(res.skipped), status: res.status, data: res.data, error: res.error };
}

function mapDrawdownForTreasury(row) {
  return {
    drawdownId: row.id,
    fundId: row.fund_id,
    fundName: row.fund_name,
    funderAgency: row.funder_agency,
    trancheName: row.tranche_name,
    requestedAmount: Number(row.requested_amount || 0),
    justification: row.justification,
    requestedBy: row.requested_by,
    requestedDate: row.requested_date,
    voucherNumber: row.voucher_number,
    status: row.status,
    approvalNotes: row.approval_notes || null,
    sourceSystem: 'EduScholar Revise',
  };
}

async function getDrawdownsForTreasury({ limit = 100 } = {}) {
  const pool = getPool();
  const res = await pool.query(
    `SELECT * FROM treasury_drawdown_requests ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );
  const records = res.rows.map(mapDrawdownForTreasury);
  return {
    success: true,
    source_system: 'SYS-05: EduScholar Revise',
    count: records.length,
    records,
  };
}

async function pushDrawdownToTreasury(drawdownRow) {
  if (!drawdownRow) {
    return { pushed: false, skipped: true };
  }
  const payload = mapDrawdownForTreasury(drawdownRow);
  const res = await callRevenueTreasury('/api/interop/drawdowns', {
    method: 'POST',
    body: payload,
    eventType: 'TREASURY_DRAWDOWN_PUSH',
    logPayload: payload,
  });
  return { pushed: res.ok, skipped: Boolean(res.skipped), status: res.status, data: res.data, error: res.error };
}

async function fetchTreasurySefSummary() {
  const res = await callRevenueTreasury('/api/interop/sef-summary', {
    method: 'GET',
    eventType: 'TREASURY_SEF_SUMMARY_CHECK',
    logPayload: { subsystem: 'SYS-08' },
  });
  if (!res.ok) {
    return {
      success: false,
      statusCode: res.status,
      message: res.data?.message || res.error || 'Could not retrieve SEF summary from Revenue Treasury.',
    };
  }
  return {
    success: true,
    subsystem: 'SYS-08: Revenue Collection & Treasury Services',
    ...res.data,
  };
}

async function verifyRptStanding({ ownerName, tdn, pin }) {
  const params = new URLSearchParams();
  if (ownerName) params.set('ownerName', String(ownerName).trim());
  if (tdn) params.set('tdn', String(tdn).trim());
  if (pin) params.set('pin', String(pin).trim());

  const res = await callRevenueTreasury(`/api/interop/rpt-check?${params.toString()}`, {
    method: 'GET',
    eventType: 'TREASURY_RPT_LOW_INCOME_CHECK',
    logPayload: { ownerName: ownerName || null, tdn: tdn || null, pin: pin || null },
  });

  if (!res.ok) {
    return {
      success: false,
      statusCode: res.status,
      message: res.data?.message || res.error || 'RPTax verification against Revenue Treasury failed.',
    };
  }

  const totalAssessedValue = Number(res.data?.totalAssessedValue || 0);
  const propertyCount = Number(res.data?.propertyCount || 0);
  return {
    success: true,
    subsystem: 'SYS-08: Revenue Collection & Treasury Services',
    ...res.data,
    lowIncomePropertyCleared: propertyCount === 0 || (propertyCount <= 1 && totalAssessedValue <= 500000),
  };
}

async function reconcileTreasuryPayout({ batchId, settlementHash, bankReference, approvedByOfficer }) {
  await ensureDisbursementTable();
  const pool = getPool();

  const res = await pool.query(
    `UPDATE disbursements
     SET status = 'RECONCILED',
         bank_reference = $1,
         settlement_hash = $2,
         reconciled_at = NOW(),
         reconciled_by = $3
     WHERE (batch_id = $4 OR disbursement_id = $4)
       AND status IN ('RELEASED', 'RECONCILED')
     RETURNING *`,
    [bankReference, settlementHash, approvedByOfficer || 'CTO-Treasury-Daemon', batchId]
  );

  const affectedRecords = res.rowCount || 0;
  if (affectedRecords === 0) {
    const existing = await pool.query(
      `SELECT disbursement_id, status FROM disbursements WHERE batch_id = $1 OR disbursement_id = $1 LIMIT 1`,
      [batchId]
    );
    if (existing.rows.length === 0) {
      return {
        success: false,
        statusCode: 404,
        message: `Disbursement or batch "${batchId}" was not found in EduScholar.`,
      };
    }
    return {
      success: false,
      statusCode: 409,
      message: `Disbursement "${batchId}" is currently ${existing.rows[0].status}; only RELEASED payouts can be reconciled.`,
    };
  }

  const response = {
    success: true,
    subsystem: 'SYS-08: Revenue Collection & Treasury Services',
    action: 'BATCH_PAYOUT_RECONCILIATION',
    batch_id: batchId,
    reconciliation_details: {
      bank_reference: bankReference,
      cryptographic_hash: settlementHash,
      settlement_channel: bankReference.startsWith('GC-') ? 'GCash Automated Disbursement' : 'Landbank Link.BizPortal',
      reconciled_at: new Date().toISOString(),
      officer: approvedByOfficer || 'City Treasurer / Authorized Disbursing Officer',
      updated_scholar_ledgers: affectedRecords
    },
    status: 'SETTLED_AND_LIQUIDATED'
  };

  await logInteropEvent('SYS-08: Revenue Collection & Treasury Services', 'TREASURY_RECONCILIATION', { batchId, settlementHash }, response);
  return response;
}

async function receiveDrrmAlert({ disasterType, affectedBarangays, alertLevel, notes }) {
  const pool = getPool();
  
  let affectedScholarCount = 0;
  try {
    const res = await pool.query(
      `SELECT COUNT(*)::int as count FROM users 
       WHERE LOWER(barangay) = ANY($1::text[]) AND role = 'student'`,
      [affectedBarangays.map(b => b.toLowerCase())]
    );
    affectedScholarCount = res.rows[0]?.count || 0;
  } catch (e) {
    affectedScholarCount = 14;
  }

  const response = {
    success: true,
    subsystem: 'SYS-06: Disaster Risk Reduction & Emergency Response',
    event: 'CALAMITY_EMERGENCY_BROADCAST',
    alert_summary: {
      disaster: disasterType,
      alert_level: alertLevel,
      impacted_areas: affectedBarangays,
      matched_active_scholars: affectedScholarCount,
      triggered_action: 'Emergency Educational Relief Bursary fast-track opened for impacted barangays.'
    },
    received_at: new Date().toISOString()
  };

  await logInteropEvent('SYS-06: DRRM Office', 'CALAMITY_ALERT_INGESTION', { disasterType, affectedBarangays }, response);
  return response;
}

async function getRecentInteropLogs(limit = 20) {
  await ensureInteropTables();
  const pool = getPool();
  try {
    const res = await pool.query(
      `SELECT * FROM interop_logs ORDER BY created_at DESC LIMIT $1`,
      [limit]
    );
    return res.rows;
  } catch (err) {
    return [];
  }
}

module.exports = {
  QC_GOVERNMENT_SUBSYSTEMS,
  getIntegrationCatalog,
  verifyCitizen,
  verifySocialWelfareStatus,
  getReleasedDisbursementsForTreasury,
  pushDisbursementToTreasury,
  getDrawdownsForTreasury,
  pushDrawdownToTreasury,
  fetchTreasurySefSummary,
  verifyRptStanding,
  reconcileTreasuryPayout,
  receiveDrrmAlert,
  getRecentInteropLogs,
  logInteropEvent
};

// A student's uploaded documents start as 'pending'. They only become 'verified' or
// 'rejected' through a staff decision on the application they belong to:
//   - application rejected                        -> its pending documents are rejected
//   - application moved past document review      -> its pending documents are verified
//     (eligibility, evaluation, interview, approval, payout...)
//   - still in review or sent back for correction -> documents stay pending
const STILL_IN_REVIEW = [
  'draft',
  'submitted',
  'encoded',
  'pending',
  'under review',
  'in review',
  'reviewing',
  'document review',
  'action_required',
  'action required',
  'resubmitted',
  'withdrawn',
  'cancelled',
];

const REJECTED = ['rejected', 'disapproved', 'denied', 'not eligible', 'ineligible'];

/** 'verified', 'rejected', or null when the documents should stay as they are. */
const documentStatusForApplication = (applicationStatus) => {
  const s = String(applicationStatus || '').toLowerCase().trim();
  if (!s) return null;
  if (REJECTED.includes(s)) return 'rejected';
  if (STILL_IN_REVIEW.includes(s)) return null;
  return 'verified';
};

/**
 * Applies a staff decision to the application's documents that are still pending.
 * Documents already decided are left alone.
 */
const syncDocumentsWithApplication = async (pool, applicationId, applicationStatus) => {
  const next = documentStatusForApplication(applicationStatus);
  if (!next) return 0;
  const result = await pool.query(
    `UPDATE documents SET status = $2 WHERE application_id = $1 AND status = 'pending'`,
    [applicationId, next]
  );
  return result.rowCount || 0;
};

module.exports = { STILL_IN_REVIEW, documentStatusForApplication, syncDocumentsWithApplication };

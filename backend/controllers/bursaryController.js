// backend/controllers/bursaryController.js
const bursaryModel = require('../models/bursaryModel');
const { pool } = require('../config/db');

const STATUSES = ['Ongoing', 'Upcoming', 'Closed'];
const AWARDED = ['approved', 'granted', 'awarded', 'disbursed', 'released', 'paid'];

// Returns an error message, or null when the payload is valid. `partial` skips required checks.
const validateBursary = (b, partial = false) => {
  if (!partial || b.title !== undefined) {
    if (!String(b.title || '').trim()) return 'Title is required.';
  }
  if (!partial || b.amount !== undefined) {
    if (!(Number(b.amount) > 0)) return 'Amount per student must be greater than zero.';
  }
  if (b.funds_available !== undefined && !(Number(b.funds_available) >= 0)) return 'Funds available cannot be negative.';
  if (b.status !== undefined && !STATUSES.includes(b.status)) return `Status must be one of: ${STATUSES.join(', ')}.`;
  if (b.amount !== undefined && b.funds_available !== undefined && Number(b.funds_available) > 0 && Number(b.amount) > Number(b.funds_available)) {
    return 'Amount per student cannot be more than the total funds for this program.';
  }
  return null;
};

// @desc   Get all bursaries
// @route  GET /api/bursaries
const getBursaries = async (req, res) => {
  try {
    const filters = {
      type: req.query.type,
      status: req.query.status,
      search: req.query.search,
    };
    const bursaries = await bursaryModel.findAll(filters);
    res.json(bursaries);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc   Get single bursary
// @route  GET /api/bursaries/:id
const getBursary = async (req, res) => {
  try {
    const bursary = await bursaryModel.findById(req.params.id);
    if (!bursary) return res.status(404).json({ message: 'Bursary not found' });
    res.json(bursary);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc   Create a bursary
// @route  POST /api/bursaries
const createBursary = async (req, res) => {
  try {
    const problem = validateBursary(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const bursary = await bursaryModel.create(req.body);
    res.status(201).json(bursary);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc   Update a bursary (status 'Closed' stops new applications; nothing is deleted)
// @route  PUT /api/bursaries/:id
const updateBursary = async (req, res) => {
  try {
    if (!/^\d+$/.test(String(req.params.id))) return res.status(404).json({ message: 'Bursary not found' });
    const problem = validateBursary(req.body, true);
    if (problem) return res.status(400).json({ message: problem });
    const updated = await bursaryModel.update(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: 'Bursary not found' });
    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to update bursary' });
  }
};

// @desc   Admin overview: every bursary with applicant / awarded counts, plus the bursary fund pools
// @route  GET /api/bursaries/admin/overview
const getOverview = async (req, res) => {
  try {
    const list = await pool.query(
      `SELECT b.*,
         COUNT(a.id) FILTER (WHERE LOWER(a.status) NOT IN ('draft','cancelled')) AS applicants,
         COUNT(a.id) FILTER (WHERE LOWER(a.status) IN ('under review','pending','submitted','pending review')) AS to_review,
         COUNT(a.id) FILTER (WHERE LOWER(a.status) = 'waitlisted') AS waitlisted,
         COUNT(a.id) FILTER (WHERE LOWER(a.status) = ANY($1::text[])) AS awarded_count,
         COALESCE(SUM(a.amount) FILTER (WHERE LOWER(a.status) = ANY($1::text[])), 0) AS awarded_amount
       FROM bursaries b
       LEFT JOIN applications a ON a.program_id = 'bursary-' || b.id::text AND LOWER(a.type) = 'bursary'
       GROUP BY b.id ORDER BY b.title ASC`,
      [AWARDED]
    );
    const pools = await pool.query(
      `SELECT id, name, total_budget, disbursed_amount, committed_amount, paid_out_amount
       FROM treasury_fund_pools WHERE purpose = 'bursary' ORDER BY id`
    );
    res.json({ bursaries: list.rows, fundPools: pools.rows });
  } catch (error) {
    console.error('[bursaryController] overview error:', error);
    res.status(500).json({ message: 'Failed to load bursary overview' });
  }
};

module.exports = { getBursaries, getBursary, createBursary, updateBursary, getOverview };

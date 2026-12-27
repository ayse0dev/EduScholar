const documentModel = require('../models/documentModel');
const { pushNotificationRows } = require('../services/pushNotificationService');

const getMyDocuments = async (req, res) => {
  try {
    if (req.user.role === 'supervisor') {
      // Only the documents of one of their own work-study applicants.
      const studentId = Number(req.query.userId);
      if (!(await supervisesApplicant(req.user, studentId))) {
        return res.status(403).json({ message: 'Supervisors can only see documents of applicants to their own work-study jobs.' });
      }
      return res.json(await documentModel.findByUser(studentId));
    }
    if (req.user.role !== 'student') {
      if (req.query.applicationId) {
        const docs = await documentModel.findByApplication(req.query.applicationId);
        return res.json(docs);
      }
      if (req.query.userId) {
        const docs = await documentModel.findByUser(Number(req.query.userId));
        return res.json(docs);
      }
      const allDocs = await documentModel.findAll(req.query);
      return res.json(allDocs);
    }

    const documents = await documentModel.findSummaryByUser(req.user.id);
    res.json(documents);
  } catch (error) {
    console.error('[documentController] getMyDocuments error:', error);
    res.status(500).json({ message: 'Server error fetching documents' });
  }
};

const createDocument = async (req, res) => {
  try {
    const { name, category, size, expiryDate, applicationId, fileData, mimeType, filePath } = req.body;
    const document = await documentModel.create({
      user_id: req.user.id,
      application_id: applicationId || null,
      name,
      category,
      size: size || '1.2 MB',
      file_data: fileData || null,
      file_path: filePath || null,
      mime_type: mimeType || 'application/pdf',
      expiry_date: expiryDate || null,
    });
    res.status(201).json(document);
  } catch (error) {
    console.error('[documentController] createDocument error:', error);
    res.status(500).json({ message: 'Server error uploading document' });
  }
};

const STAFF_ROLES = ['admin', 'system_admin', 'school_coordinator'];
const canAccess = (user, doc) => doc && (Number(doc.user_id) === Number(user.id) || STAFF_ROLES.includes(user.role));

// Supervisors handle work-study only. They may open (never change or delete) the documents
// of a student who applied to one of the jobs they supervise, to decide that application.
const supervisesApplicant = async (user, studentId) => {
  if (user?.role !== 'supervisor' || !studentId) return false;
  const { pool } = require('../config/db');
  const r = await pool.query(
    `SELECT 1 FROM applications a JOIN work_study_jobs j ON j.id = a.job_id
      WHERE a.user_id = $1 AND LOWER(a.type) = 'work-study' AND j.supervisor_user_id = $2 LIMIT 1`,
    [studentId, user.id]
  );
  return r.rowCount > 0;
};
const canRead = async (user, doc) => Boolean(doc) && (canAccess(user, doc) || (await supervisesApplicant(user, doc.user_id)));

const MIME_BY_EXT = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

// Sends the stored file itself, for the vault's preview and download.
// file_data holds a data URL ("data:<type>;base64,<data>") or, for older rows, bare base64.
const getDocumentFile = async (req, res) => {
  try {
    const doc = await documentModel.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    if (!(await canRead(req.user, doc))) return res.status(403).json({ message: 'You cannot open this document' });

    const raw = String(doc.file_data || '');
    if (!raw) return res.status(404).json({ message: 'No file was stored for this document', code: 'NO_FILE' });
    const match = raw.match(/^data:([^;,]+)?(;base64)?,(.*)$/s);
    const ext = String(doc.name || '').split('.').pop().toLowerCase();
    const type = (match && match[1]) || MIME_BY_EXT[ext] || doc.mime_type || 'application/octet-stream';
    const body = match ? (match[2] ? Buffer.from(match[3], 'base64') : Buffer.from(decodeURIComponent(match[3]))) : Buffer.from(raw, 'base64');

    const safeName = String(doc.name || 'document').replace(/["\r\n]/g, '');
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Length', body.length);
    res.setHeader('Content-Disposition', `${req.query.download ? 'attachment' : 'inline'}; filename="${safeName}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(body);
  } catch (error) {
    console.error('[documentController] getDocumentFile error:', error);
    res.status(500).json({ message: 'Server error opening document' });
  }
};

const deleteDocument = async (req, res) => {
  try {
    const doc = await documentModel.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    if (!canAccess(req.user, doc)) return res.status(403).json({ message: 'You cannot delete this document' });
    const removed = await documentModel.remove(req.params.id);
    if (!removed) return res.status(404).json({ message: 'Document not found' });
    res.json({ message: 'Document deleted', id: removed.id });
  } catch (error) {
    console.error('[documentController] deleteDocument error:', error);
    res.status(500).json({ message: 'Server error deleting document' });
  }
};

const audit = async (req, entry) => {
  try {
    await require('../models/auditLogModel').recordAuditLog({
      actorId: req.user.email || String(req.user.id),
      actorRole: req.user.role || 'student',
      entityType: 'document',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      ...entry,
    });
  } catch (err) {
    console.warn('[documentController] audit note:', err.message);
  }
};

// One document's record including the stored file, for the mobile viewer.
const getDocumentById = async (req, res) => {
  try {
    const doc = await documentModel.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    if (!(await canRead(req.user, doc))) return res.status(403).json({ message: 'You cannot open this document' });
    res.json(doc);
  } catch (error) {
    console.error('[documentController] getDocumentById error:', error);
    res.status(500).json({ message: 'Server error fetching document' });
  }
};

// Review and resubmission trail for a document and the one it replaced.
const getDocumentHistory = async (req, res) => {
  try {
    const doc = await documentModel.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    if (!(await canRead(req.user, doc))) return res.status(403).json({ message: 'You cannot open this document' });

    const entityIds = [String(doc.id)];
    if (doc.resubmission_of_id) entityIds.push(String(doc.resubmission_of_id));
    const { pool } = require('../config/db');
    const result = await pool.query(
      `SELECT id, actor_id, actor_role, action, previous_state, new_state, entity_id, rationale, timestamp
         FROM audit_logs
        WHERE entity_type = 'document' AND entity_id = ANY($1::text[])
        ORDER BY timestamp DESC
        LIMIT 50`,
      [entityIds]
    ).catch((err) => {
      console.warn('[documentController] history query note:', err.message);
      return { rows: [] };
    });

    res.json({ documentId: doc.id, verificationStatus: doc.status, history: result.rows });
  } catch (error) {
    console.error('[documentController] getDocumentHistory error:', error);
    res.status(500).json({ message: 'Server error fetching document history' });
  }
};

// The student corrects a document's category when it was filed under the wrong requirement.
const updateDocumentCategory = async (req, res) => {
  try {
    const doc = await documentModel.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    if (!canAccess(req.user, doc)) return res.status(403).json({ message: 'You cannot change this document' });
    if (doc.status === 'verified') return res.status(400).json({ message: 'Verified documents cannot be reclassified.' });

    const category = String(req.body?.category || '').trim().slice(0, 95);
    if (!category) return res.status(400).json({ message: 'A document category is required.' });

    const updated = await documentModel.updateCategory(doc.id, category);
    await audit(req, {
      action: 'DOCUMENT_CATEGORY_UPDATED',
      previousState: doc.category,
      newState: category,
      entityId: String(doc.id),
      rationale: `Category changed from "${doc.category}" to "${category}"`,
    });
    res.json({ success: true, document: updated });
  } catch (error) {
    console.error('[documentController] updateDocumentCategory error:', error);
    res.status(500).json({ message: 'Server error updating document category' });
  }
};

// The student uploads a corrected copy. The original row is kept and the new one links back to it.
const resubmitVaultDocument = async (req, res) => {
  try {
    const original = await documentModel.findById(req.params.id);
    if (!original) return res.status(404).json({ message: 'Original document not found.' });
    if (Number(original.user_id) !== Number(req.user.id)) {
      return res.status(403).json({ message: 'You can only resubmit your own documents.' });
    }
    if (original.status === 'verified') {
      return res.status(400).json({ message: 'This document is already approved and does not need resubmission.' });
    }

    const { name, size, fileData, mimeType, category } = req.body || {};
    if (typeof fileData !== 'string' || !fileData) {
      return res.status(400).json({ message: 'Please scan or attach a replacement file.' });
    }

    const replacement = await documentModel.create({
      user_id: original.user_id,
      application_id: original.application_id,
      name: String(name || original.name).trim().slice(0, 240),
      category: String(category || original.category).trim().slice(0, 95),
      status: 'pending',
      size: size || null,
      file_data: fileData,
      mime_type: mimeType || original.mime_type || 'application/pdf',
      resubmission_of_id: original.id,
    });
    delete replacement.file_data;

    await audit(req, {
      action: 'DOCUMENT_RESUBMITTED',
      previousState: original.status,
      newState: 'pending',
      entityId: String(replacement.id),
      rationale: `Replacement uploaded for document #${original.id} (${original.name})`,
    });

    try {
      const { pool } = require('../config/db');
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
         SELECT id, $1, $2, 'info', false, 'document_review', '/admin/review-queue'
           FROM users WHERE role IN ('admin', 'system_admin', 'school_coordinator')`,
        [
          `Document resubmitted: ${replacement.category}`,
          `${req.user.name || 'A student'} uploaded a corrected copy (${replacement.name}) replacing document #${original.id}.`,
        ]
      );
    } catch (notifErr) {
      console.warn('[documentController] resubmit notification note:', notifErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Corrected document submitted for verification.',
      document: replacement,
      replacedDocumentId: original.id,
      validation: null,
    });
  } catch (error) {
    console.error('[documentController] resubmitVaultDocument error:', error);
    res.status(500).json({ message: 'Server error resubmitting document' });
  }
};

// Staff verify a document or send it back with feedback; the student is notified either way.
const reviewDocumentFeedback = async (req, res) => {
  try {
    const doc = await documentModel.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found.' });

    const { status, feedback, reviewerFeedback } = req.body || {};
    const STATUS_MAP = { verified: 'verified', pending: 'pending', rejected: 'rejected', needs_clarification: 'pending', resubmission_requested: 'rejected' };
    const nextStatus = STATUS_MAP[status];
    if (!nextStatus) {
      return res.status(400).json({ message: `Status must be one of: ${Object.keys(STATUS_MAP).join(', ')}.` });
    }
    const feedbackText = String(reviewerFeedback ?? feedback ?? '').trim().slice(0, 2000);
    if ((nextStatus === 'rejected' || status === 'needs_clarification') && !feedbackText) {
      return res.status(400).json({ message: 'Please tell the student what to correct or clarify.' });
    }

    const updated = await documentModel.updateReview(doc.id, {
      status: nextStatus,
      reviewerFeedback: feedbackText || null,
      reviewedBy: req.user.id,
      reviewerName: req.user.name || req.user.role,
    });

    await audit(req, {
      action: `DOCUMENT_${String(status).toUpperCase()}`,
      previousState: doc.status,
      newState: nextStatus,
      entityId: String(doc.id),
      rationale: feedbackText || `Document marked ${status}`,
    });

    try {
      const { pool } = require('../config/db');
      const title = nextStatus === 'rejected'
        ? `Action needed: ${doc.name} needs correction`
        : nextStatus === 'verified'
          ? `Document approved: ${doc.name}`
          : `Document under review: ${doc.name}`;
      const message = nextStatus === 'rejected'
        ? `Reviewer feedback: ${feedbackText} Open your Document Vault to upload a corrected copy.`
        : feedbackText || `Your ${doc.category} (${doc.name}) was marked ${nextStatus}.`;
      const notice = await pool.query(
        `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
         VALUES ($1, $2, $3, $4, false, 'document_review', '/vault')
         RETURNING id, user_id, title, message, category, link`,
        [doc.user_id, title, message, nextStatus === 'rejected' ? 'warning' : 'success']
      );
      await pushNotificationRows(notice.rows);
    } catch (notifErr) {
      console.warn('[documentController] review notification note:', notifErr.message);
    }

    res.json({ success: true, document: updated });
  } catch (error) {
    console.error('[documentController] reviewDocumentFeedback error:', error);
    res.status(500).json({ message: 'Server error saving document review' });
  }
};

module.exports = {
  getMyDocuments,
  createDocument,
  deleteDocument,
  getDocumentFile,
  getDocumentById,
  getDocumentHistory,
  updateDocumentCategory,
  resubmitVaultDocument,
  reviewDocumentFeedback,
};

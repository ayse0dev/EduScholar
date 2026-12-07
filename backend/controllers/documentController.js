const documentModel = require('../models/documentModel');

const getMyDocuments = async (req, res) => {
  try {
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

const STAFF_ROLES = ['admin', 'system_admin', 'school_coordinator', 'supervisor'];
const canAccess = (user, doc) => doc && (Number(doc.user_id) === Number(user.id) || STAFF_ROLES.includes(user.role));

const MIME_BY_EXT = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };

// Sends the stored file itself, for the vault's preview and download.
// file_data holds a data URL ("data:<type>;base64,<data>") or, for older rows, bare base64.
const getDocumentFile = async (req, res) => {
  try {
    const doc = await documentModel.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    if (!canAccess(req.user, doc)) return res.status(403).json({ message: 'You cannot open this document' });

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

module.exports = { getMyDocuments, createDocument, deleteDocument, getDocumentFile };

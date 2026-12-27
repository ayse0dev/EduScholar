const express = require('express');
const { pool } = require('../config/db');
const authMiddleware = require('../middleware/auth');
const newsroom = require('../models/newsroomModel');
const facebook = require('../services/facebookService');

const { requireRole, ROLES } = authMiddleware;
const router = express.Router();

const idParam = (req) => {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
};

router.get('/posts', async (req, res) => {
  try {
    res.json({ success: true, data: await newsroom.listPosts(pool, { kind: req.query.kind }) });
  } catch (err) {
    console.error('[newsroom] list failed:', err.message);
    res.status(500).json({ success: false, message: 'Could not load the newsroom.' });
  }
});

router.get('/posts/:id/image', async (req, res) => {
  const id = idParam(req);
  if (!id) return res.status(404).end();
  try {
    const row = await newsroom.getImage(pool, id);
    if (!row) return res.status(404).end();
    res.set('Content-Type', row.image_type || 'image/jpeg');
    res.set('Cache-Control', 'public, max-age=86400');
    res.set('ETag', `"np-${id}-${new Date(row.updated_at).getTime()}"`);
    res.send(row.image_data);
  } catch (err) {
    console.error('[newsroom] image failed:', err.message);
    res.status(500).end();
  }
});

router.get('/admin/posts', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    res.json({ success: true, data: await newsroom.listPosts(pool, { includeDrafts: true }) });
  } catch (err) {
    console.error('[newsroom] admin list failed:', err.message);
    res.status(500).json({ success: false, message: 'Could not load the posts.' });
  }
});

router.get('/facebook-status', authMiddleware, requireRole([...ROLES.ALL_STAFF, ...ROLES.SUPERVISOR]), (req, res) => {
  res.json({ success: true, enabled: facebook.isEnabled() });
});

router.post('/posts/:id/facebook', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  const id = idParam(req);
  if (!id) return res.status(404).json({ success: false, message: 'Post not found.' });
  if (!facebook.isEnabled()) return res.status(400).json({ success: false, message: 'Facebook posting is not set up yet.' });
  try {
    const result = await newsroom.shareToFacebook(pool, id);
    if (result.notFound) return res.status(404).json({ success: false, message: 'Post not found.' });
    if (result.error) return res.status(400).json({ success: false, message: result.error });
    res.json({ success: true, data: result.post });
  } catch (err) {
    console.error('[newsroom] facebook share failed:', err.message);
    res.status(500).json({ success: false, message: 'Could not share the post.' });
  }
});

router.post('/posts', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    const result = await newsroom.createPost(pool, req.body || {}, req.user?.id);
    if (result.error) return res.status(400).json({ success: false, message: result.error });
    let post = result.post;
    if (req.body?.share_facebook && facebook.isEnabled() && post.status === 'published') {
      post = (await newsroom.shareToFacebook(pool, post.id)).post || post;
    }
    res.status(201).json({ success: true, data: post });
  } catch (err) {
    console.error('[newsroom] create failed:', err.message);
    res.status(500).json({ success: false, message: 'Could not save the post.' });
  }
});

router.put('/posts/:id', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  const id = idParam(req);
  if (!id) return res.status(404).json({ success: false, message: 'Post not found.' });
  try {
    const result = await newsroom.updatePost(pool, id, req.body || {});
    if (result.error) return res.status(400).json({ success: false, message: result.error });
    if (result.notFound) return res.status(404).json({ success: false, message: 'Post not found.' });
    let post = result.post;
    if (req.body?.share_facebook && facebook.isEnabled() && post.status === 'published' && !post.facebook_post_id) {
      post = (await newsroom.shareToFacebook(pool, post.id)).post || post;
    }
    res.json({ success: true, data: post });
  } catch (err) {
    console.error('[newsroom] update failed:', err.message);
    res.status(500).json({ success: false, message: 'Could not save the post.' });
  }
});

router.delete('/posts/:id', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  const id = idParam(req);
  if (!id) return res.status(404).json({ success: false, message: 'Post not found.' });
  try {
    const removed = await newsroom.deletePost(pool, id);
    if (!removed) return res.status(404).json({ success: false, message: 'Post not found.' });
    res.json({ success: true });
  } catch (err) {
    console.error('[newsroom] delete failed:', err.message);
    res.status(500).json({ success: false, message: 'Could not delete the post.' });
  }
});

module.exports = router;

import express from 'express';
import pool from '../../config/database.js';
import { body, validationResult } from 'express-validator';
import { authenticateUser } from '../middleware/userAuth.js';

const router = express.Router();

// Track job view (for mobile app)
router.post('/track-view', [
  body('job_id').isInt().withMessage('Job ID is required'),
  body('user_id').optional().isInt().withMessage('User ID must be an integer')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
  }

  const { job_id, user_id } = req.body;
  const ip_address = req.ip || req.connection.remoteAddress;
  const user_agent = req.get('User-Agent');

  try {
    // Insert job view
    await pool.execute(
      'INSERT INTO job_views (job_id, user_id, ip_address, user_agent) VALUES (?, ?, ?, ?)',
      [job_id, user_id || null, ip_address, user_agent]
    );

    // Track user activity
    if (user_id) {
      await pool.execute(
        'INSERT INTO user_activity (user_id, activity_type, job_id, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)',
        [user_id, 'job_view', job_id, ip_address, user_agent]
      );
    }

    res.status(200).json({ success: true, message: 'View tracked successfully' });
  } catch (error) {
    console.error('Track view error:', error);
    res.status(500).json({ success: false, message: 'Failed to track view', error: error.message });
  }
});

// Track job like (for mobile app)
router.post('/track-like', [
  body('job_id').isInt().withMessage('Job ID is required'),
  body('user_id').isInt().withMessage('User ID is required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
  }

  const { job_id, user_id } = req.body;
  const ip_address = req.ip || req.connection.remoteAddress;
  const user_agent = req.get('User-Agent');

  try {
    // Check if already liked
    const [existingLike] = await pool.execute(
      'SELECT id FROM job_likes WHERE user_id = ? AND job_id = ?',
      [user_id, job_id]
    );

    if (existingLike.length > 0) {
      return res.status(400).json({ success: false, message: 'Job already liked' });
    }

    // Insert job like
    await pool.execute(
      'INSERT INTO job_likes (job_id, user_id) VALUES (?, ?)',
      [job_id, user_id]
    );

    // Track user activity
    await pool.execute(
      'INSERT INTO user_activity (user_id, activity_type, job_id, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)',
      [user_id, 'job_like', job_id, ip_address, user_agent]
    );

    res.status(200).json({ success: true, message: 'Like tracked successfully' });
  } catch (error) {
    console.error('Track like error:', error);
    res.status(500).json({ success: false, message: 'Failed to track like', error: error.message });
  }
});

// Remove job like (for mobile app)
router.delete('/track-like', [
  body('job_id').isInt().withMessage('Job ID is required'),
  body('user_id').isInt().withMessage('User ID is required')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
  }

  const { job_id, user_id } = req.body;

  try {
    const [result] = await pool.execute(
      'DELETE FROM job_likes WHERE user_id = ? AND job_id = ?',
      [user_id, job_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Like not found' });
    }

    res.status(200).json({ success: true, message: 'Like removed successfully' });
  } catch (error) {
    console.error('Remove like error:', error);
    res.status(500).json({ success: false, message: 'Failed to remove like', error: error.message });
  }
});

// Track search (for mobile app)
router.post('/track-search', [
  body('search_query').trim().isLength({ min: 1 }).withMessage('Search query is required'),
  body('user_id').optional().isInt().withMessage('User ID must be an integer')
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
  }

  const { search_query, user_id } = req.body;
  const ip_address = req.ip || req.connection.remoteAddress;
  const user_agent = req.get('User-Agent');

  try {
    // Track user activity
    await pool.execute(
      'INSERT INTO user_activity (user_id, activity_type, search_query, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)',
      [user_id || null, 'search', search_query, ip_address, user_agent]
    );

    res.status(200).json({ success: true, message: 'Search tracked successfully' });
  } catch (error) {
    console.error('Track search error:', error);
    res.status(500).json({ success: false, message: 'Failed to track search', error: error.message });
  }
});

// Get job analytics (for mobile app)
router.get('/job/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // Get job views count
    const [viewsResult] = await pool.execute(
      'SELECT COUNT(*) as view_count FROM job_views WHERE job_id = ?',
      [id]
    );

    // Get job likes count
    const [likesResult] = await pool.execute(
      'SELECT COUNT(*) as like_count FROM job_likes WHERE job_id = ?',
      [id]
    );

    // Get applications count
    const [applicationsResult] = await pool.execute(
      'SELECT COUNT(*) as application_count FROM job_applications WHERE job_id = ?',
      [id]
    );

    res.status(200).json({
      success: true,
      data: {
        job_id: parseInt(id),
        views: viewsResult[0].view_count,
        likes: likesResult[0].like_count,
        applications: applicationsResult[0].application_count
      }
    });
  } catch (error) {
    console.error('Get job analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to get job analytics', error: error.message });
  }
});

export default router;

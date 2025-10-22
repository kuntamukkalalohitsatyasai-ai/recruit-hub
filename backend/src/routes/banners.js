import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import pool from '../../config/database.js';

const router = express.Router();

// Get all banners
router.get('/', async (req, res) => {
  try {
    const { active_only = 'true', position = '' } = req.query;

    let query = 'SELECT * FROM banners';
    let params = [];

    if (active_only === 'true') {
      query += ' WHERE is_active = true';
    }

    if (position) {
      query += active_only === 'true' ? ' AND position = ?' : ' WHERE position = ?';
      params.push(position);
    }

    query += ' ORDER BY created_at DESC';

    const [banners] = await pool.execute(query, params);

    res.json({
      success: true,
      data: {
        banners
      }
    });
  } catch (error) {
    console.error('Get banners error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch banners'
    });
  }
});

// Get banner by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [banners] = await pool.execute(
      'SELECT * FROM banners WHERE id = ?',
      [id]
    );

    if (banners.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Banner not found'
      });
    }

    res.json({
      success: true,
      data: {
        banner: banners[0]
      }
    });
  } catch (error) {
    console.error('Get banner error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch banner'
    });
  }
});

// Create banner (Admin only)
router.post('/', authenticateToken, requireAdmin, [
  body('title').trim().isLength({ min: 2 }).withMessage('Title must be at least 2 characters'),
  body('image_url').trim().notEmpty().withMessage('Image URL is required'),
  body('position').isIn(['top', 'middle', 'bottom']).withMessage('Invalid position'),
  body('link_url').optional().trim().isURL().withMessage('Invalid link URL'),
  body('start_date').optional().isISO8601().withMessage('Invalid start date format'),
  body('end_date').optional().isISO8601().withMessage('Invalid end date format')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { title, description, image_url, link_url, position, start_date, end_date } = req.body;

    const [result] = await pool.execute(
      'INSERT INTO banners (title, description, image_url, link_url, position, start_date, end_date) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [title, description || null, image_url, link_url || null, position, start_date || null, end_date || null]
    );

    res.status(201).json({
      success: true,
      message: 'Banner created successfully',
      data: {
        banner_id: result.insertId
      }
    });
  } catch (error) {
    console.error('Create banner error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create banner'
    });
  }
});

// Update banner (Admin only)
router.put('/:id', authenticateToken, requireAdmin, [
  body('title').optional().trim().isLength({ min: 2 }).withMessage('Title must be at least 2 characters'),
  body('image_url').optional().trim().notEmpty().withMessage('Image URL is required'),
  body('position').optional().isIn(['top', 'middle', 'bottom']).withMessage('Invalid position'),
  body('link_url').optional().trim().isURL().withMessage('Invalid link URL'),
  body('start_date').optional().isISO8601().withMessage('Invalid start date format'),
  body('end_date').optional().isISO8601().withMessage('Invalid end date format')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const updateData = req.body;

    // Check if banner exists
    const [banners] = await pool.execute('SELECT id FROM banners WHERE id = ?', [id]);
    if (banners.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Banner not found'
      });
    }

    const updateFields = [];
    const updateValues = [];

    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined && key !== 'id') {
        updateFields.push(`${key} = ?`);
        updateValues.push(updateData[key]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    updateValues.push(id);

    await pool.execute(
      `UPDATE banners SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      updateValues
    );

    res.json({
      success: true,
      message: 'Banner updated successfully'
    });
  } catch (error) {
    console.error('Update banner error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update banner'
    });
  }
});

// Toggle banner status (Admin only)
router.patch('/:id/toggle-status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [banners] = await pool.execute('SELECT is_active FROM banners WHERE id = ?', [id]);
    if (banners.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Banner not found'
      });
    }

    const newStatus = !banners[0].is_active;

    await pool.execute(
      'UPDATE banners SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newStatus, id]
    );

    res.json({
      success: true,
      message: `Banner ${newStatus ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Toggle banner status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle banner status'
    });
  }
});

// Delete banner (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [banners] = await pool.execute('SELECT id FROM banners WHERE id = ?', [id]);
    if (banners.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Banner not found'
      });
    }

    await pool.execute('DELETE FROM banners WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Banner deleted successfully'
    });
  } catch (error) {
    console.error('Delete banner error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete banner'
    });
  }
});

export default router;

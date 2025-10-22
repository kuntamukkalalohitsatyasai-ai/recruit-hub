import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import pool from '../../config/database.js';

const router = express.Router();

// Get all premium posters
router.get('/', async (req, res) => {
  try {
    const { active_only = 'true' } = req.query;

    let query = 'SELECT * FROM premium_posters';
    let params = [];

    if (active_only === 'true') {
      query += ' WHERE is_active = true';
    }

    query += ' ORDER BY created_at DESC';

    const [posters] = await pool.execute(query, params);

    res.json({
      success: true,
      data: {
        posters
      }
    });
  } catch (error) {
    console.error('Get premium posters error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch premium posters'
    });
  }
});

// Get premium poster by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [posters] = await pool.execute(
      'SELECT * FROM premium_posters WHERE id = ?',
      [id]
    );

    if (posters.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Premium poster not found'
      });
    }

    res.json({
      success: true,
      data: {
        poster: posters[0]
      }
    });
  } catch (error) {
    console.error('Get premium poster error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch premium poster'
    });
  }
});

// Create premium poster (Admin only)
router.post('/', authenticateToken, requireAdmin, [
  body('title').trim().isLength({ min: 2 }).withMessage('Title must be at least 2 characters'),
  body('image_url').trim().notEmpty().withMessage('Image URL is required'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be positive'),
  body('link_url').optional().trim().isURL().withMessage('Invalid link URL')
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

    const { title, description, image_url, link_url, price } = req.body;

    const [result] = await pool.execute(
      'INSERT INTO premium_posters (title, description, image_url, link_url, price) VALUES (?, ?, ?, ?, ?)',
      [title, description || null, image_url, link_url || null, price || null]
    );

    res.status(201).json({
      success: true,
      message: 'Premium poster created successfully',
      data: {
        poster_id: result.insertId
      }
    });
  } catch (error) {
    console.error('Create premium poster error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create premium poster'
    });
  }
});

// Update premium poster (Admin only)
router.put('/:id', authenticateToken, requireAdmin, [
  body('title').optional().trim().isLength({ min: 2 }).withMessage('Title must be at least 2 characters'),
  body('image_url').optional().trim().notEmpty().withMessage('Image URL is required'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be positive'),
  body('link_url').optional().trim().isURL().withMessage('Invalid link URL')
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

    // Check if poster exists
    const [posters] = await pool.execute('SELECT id FROM premium_posters WHERE id = ?', [id]);
    if (posters.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Premium poster not found'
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
      `UPDATE premium_posters SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      updateValues
    );

    res.json({
      success: true,
      message: 'Premium poster updated successfully'
    });
  } catch (error) {
    console.error('Update premium poster error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update premium poster'
    });
  }
});

// Toggle premium poster status (Admin only)
router.patch('/:id/toggle-status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [posters] = await pool.execute('SELECT is_active FROM premium_posters WHERE id = ?', [id]);
    if (posters.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Premium poster not found'
      });
    }

    const newStatus = !posters[0].is_active;

    await pool.execute(
      'UPDATE premium_posters SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newStatus, id]
    );

    res.json({
      success: true,
      message: `Premium poster ${newStatus ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Toggle premium poster status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle premium poster status'
    });
  }
});

// Delete premium poster (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [posters] = await pool.execute('SELECT id FROM premium_posters WHERE id = ?', [id]);
    if (posters.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Premium poster not found'
      });
    }

    await pool.execute('DELETE FROM premium_posters WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Premium poster deleted successfully'
    });
  } catch (error) {
    console.error('Delete premium poster error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete premium poster'
    });
  }
});

export default router;

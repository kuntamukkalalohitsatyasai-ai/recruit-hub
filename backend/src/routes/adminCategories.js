import express from 'express';
import { body, validationResult } from 'express-validator';
import pool from '../../config/database.js';
import { authenticateAdmin } from '../middleware/adminAuth.js';

const router = express.Router();

// Get all categories
router.get('/', async (req, res) => {
  try {
    const [categories] = await pool.execute(`
      SELECT id, name, icon, is_active, created_at, updated_at
      FROM categories
      ORDER BY name ASC
    `);

    res.json({
      success: true,
      data: {
        categories
      }
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch categories',
      error: error.message
    });
  }
});

// Get single category
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const [categories] = await pool.execute(`
      SELECT id, name, icon, is_active, created_at, updated_at
      FROM categories
      WHERE id = ?
    `, [id]);

    if (categories.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.json({
      success: true,
      data: {
        category: categories[0]
      }
    });
  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch category',
      error: error.message
    });
  }
});

// Create category
router.post('/', [
  body('name').trim().isLength({ min: 1 }).withMessage('Name is required'),
  body('icon').optional().trim().isString().withMessage('Icon must be a string'),
  body('is_active').optional().isBoolean().withMessage('is_active must be boolean')
], authenticateAdmin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, icon, is_active = true } = req.body;

    // Check if category already exists
    const [existing] = await pool.execute(`
      SELECT id FROM categories WHERE name = ?
    `, [name]);

    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Category with this name already exists'
      });
    }

    const [result] = await pool.execute(`
      INSERT INTO categories (name, icon, is_active)
      VALUES (?, ?, ?)
    `, [name, icon || null, is_active]);

    // Fetch the created category
    const [categories] = await pool.execute(`
      SELECT id, name, icon, is_active, created_at, updated_at
      FROM categories
      WHERE id = ?
    `, [result.insertId]);

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: {
        category: categories[0]
      }
    });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create category',
      error: error.message
    });
  }
});

// Update category
router.put('/:id', [
  body('name').optional().trim().isLength({ min: 1 }).withMessage('Name cannot be empty'),
  body('icon').optional().trim().isString().withMessage('Icon must be a string'),
  body('is_active').optional().isBoolean().withMessage('is_active must be boolean')
], authenticateAdmin, async (req, res) => {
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
    const { name, icon, is_active } = req.body;

    // Check if category exists
    const [existing] = await pool.execute(`
      SELECT id FROM categories WHERE id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Check if name is being changed and if new name already exists
    if (name) {
      const [duplicate] = await pool.execute(`
        SELECT id FROM categories WHERE name = ? AND id != ?
      `, [name, id]);

      if (duplicate.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Category with this name already exists'
        });
      }
    }

    // Build update query dynamically
    const updates = [];
    const values = [];

    if (name !== undefined) {
      updates.push('name = ?');
      values.push(name);
    }
    if (icon !== undefined) {
      updates.push('icon = ?');
      values.push(icon);
    }
    if (is_active !== undefined) {
      updates.push('is_active = ?');
      values.push(is_active);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id);

    await pool.execute(`
      UPDATE categories
      SET ${updates.join(', ')}
      WHERE id = ?
    `, values);

    // Fetch the updated category
    const [categories] = await pool.execute(`
      SELECT id, name, icon, is_active, created_at, updated_at
      FROM categories
      WHERE id = ?
    `, [id]);

    res.json({
      success: true,
      message: 'Category updated successfully',
      data: {
        category: categories[0]
      }
    });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update category',
      error: error.message
    });
  }
});

// Delete category
router.delete('/:id', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if category exists
    const [existing] = await pool.execute(`
      SELECT id FROM categories WHERE id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Check if category is being used by any jobs
    const [jobs] = await pool.execute(`
      SELECT id FROM jobs WHERE category_id = ?
    `, [id]);

    if (jobs.length > 0) {
      // Soft-delete (archive) if in use
      await pool.execute(`
        UPDATE categories SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = ?
      `, [id]);

      const [updated] = await pool.execute(`
        SELECT id, name, icon, is_active, created_at, updated_at
        FROM categories
        WHERE id = ?
      `, [id]);

      return res.status(200).json({
        success: true,
        message: 'Category archived because it is used by existing jobs',
        data: { category: updated[0] }
      });
    }

    await pool.execute(`
      DELETE FROM categories WHERE id = ?
    `, [id]);

    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete category',
      error: error.message
    });
  }
});

// Archive category (soft delete)
router.patch('/:id/archive', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.execute(`
      SELECT id FROM categories WHERE id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    await pool.execute(`
      UPDATE categories SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `, [id]);

    const [updated] = await pool.execute(`
      SELECT id, name, icon, is_active, created_at, updated_at
      FROM categories
      WHERE id = ?
    `, [id]);

    res.json({
      success: true,
      message: 'Category archived successfully',
      data: { category: updated[0] }
    });
  } catch (error) {
    console.error('Archive category error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to archive category',
      error: error.message
    });
  }
});

// Restore category
router.patch('/:id/restore', authenticateAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.execute(`
      SELECT id FROM categories WHERE id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    await pool.execute(`
      UPDATE categories SET is_active = true, updated_at = CURRENT_TIMESTAMP WHERE id = ?
    `, [id]);

    const [updated] = await pool.execute(`
      SELECT id, name, icon, is_active, created_at, updated_at
      FROM categories
      WHERE id = ?
    `, [id]);

    res.json({
      success: true,
      message: 'Category restored successfully',
      data: { category: updated[0] }
    });
  } catch (error) {
    console.error('Restore category error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to restore category',
      error: error.message
    });
  }
});

export default router;

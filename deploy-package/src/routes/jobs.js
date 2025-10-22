import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import pool from '../../config/database.js';

const router = express.Router();

// Get all jobs
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      category = '', 
      location = '',
      employment_type = '',
      experience_level = '',
      salary_min = '',
      salary_max = '',
      featured = ''
    } = req.query;

    const offset = (page - 1) * limit;

    let query = `
      SELECT j.*, c.name as category_name, u.name as posted_by_name
      FROM jobs j
      LEFT JOIN categories c ON j.category_id = c.id
      LEFT JOIN users u ON j.posted_by = u.id
      WHERE j.is_active = true
    `;
    let params = [];

    if (search) {
      query += ' AND (j.title LIKE ? OR j.description LIKE ? OR j.company LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (category) {
      query += ' AND j.category_id = ?';
      params.push(category);
    }

    if (location) {
      query += ' AND j.location LIKE ?';
      params.push(`%${location}%`);
    }

    if (employment_type) {
      query += ' AND j.employment_type = ?';
      params.push(employment_type);
    }

    if (experience_level) {
      query += ' AND j.experience_level = ?';
      params.push(experience_level);
    }

    if (salary_min) {
      query += ' AND j.salary_max >= ?';
      params.push(salary_min);
    }

    if (salary_max) {
      query += ' AND j.salary_min <= ?';
      params.push(salary_max);
    }

    if (featured === 'true') {
      query += ' AND j.is_featured = true';
    }

    query += ' ORDER BY j.is_featured DESC, j.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [jobs] = await pool.execute(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM jobs j WHERE j.is_active = true';
    let countParams = [];

    if (search) {
      countQuery += ' AND (j.title LIKE ? OR j.description LIKE ? OR j.company LIKE ?)';
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (category) {
      countQuery += ' AND j.category_id = ?';
      countParams.push(category);
    }

    if (location) {
      countQuery += ' AND j.location LIKE ?';
      countParams.push(`%${location}%`);
    }

    if (employment_type) {
      countQuery += ' AND j.employment_type = ?';
      countParams.push(employment_type);
    }

    if (experience_level) {
      countQuery += ' AND j.experience_level = ?';
      countParams.push(experience_level);
    }

    if (salary_min) {
      countQuery += ' AND j.salary_max >= ?';
      countParams.push(salary_min);
    }

    if (salary_max) {
      countQuery += ' AND j.salary_min <= ?';
      countParams.push(salary_max);
    }

    if (featured === 'true') {
      countQuery += ' AND j.is_featured = true';
    }

    const [countResult] = await pool.execute(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      success: true,
      data: {
        jobs,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Get jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch jobs'
    });
  }
});

// Get job by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [jobs] = await pool.execute(`
      SELECT j.*, c.name as category_name, u.name as posted_by_name
      FROM jobs j
      LEFT JOIN categories c ON j.category_id = c.id
      LEFT JOIN users u ON j.posted_by = u.id
      WHERE j.id = ? AND j.is_active = true
    `, [id]);

    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    res.json({
      success: true,
      data: {
        job: jobs[0]
      }
    });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch job'
    });
  }
});

// Create job (Admin only)
router.post('/', authenticateToken, requireAdmin, [
  body('title').trim().isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('company').trim().isLength({ min: 2 }).withMessage('Company name must be at least 2 characters'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('category_id').isInt().withMessage('Valid category ID is required'),
  body('employment_type').isIn(['full-time', 'part-time', 'contract', 'internship']).withMessage('Invalid employment type'),
  body('experience_level').isIn(['entry', 'mid', 'senior', 'executive']).withMessage('Invalid experience level'),
  body('salary_min').optional().isFloat({ min: 0 }).withMessage('Salary must be positive'),
  body('salary_max').optional().isFloat({ min: 0 }).withMessage('Salary must be positive'),
  body('application_deadline').optional().isISO8601().withMessage('Invalid deadline format')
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

    const {
      title,
      description,
      company,
      location,
      category_id,
      employment_type,
      experience_level,
      salary_min,
      salary_max,
      application_deadline,
      is_featured = false
    } = req.body;

    const [result] = await pool.execute(`
      INSERT INTO jobs (
        title, description, company, location, category_id, employment_type,
        experience_level, salary_min, salary_max, application_deadline,
        is_featured, posted_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title, description, company, location, category_id, employment_type,
      experience_level, salary_min || null, salary_max || null, application_deadline || null,
      is_featured, req.user.id
    ]);

    res.status(201).json({
      success: true,
      message: 'Job created successfully',
      data: {
        job_id: result.insertId
      }
    });
  } catch (error) {
    console.error('Create job error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create job'
    });
  }
});

// Update job (Admin only)
router.put('/:id', authenticateToken, requireAdmin, [
  body('title').optional().trim().isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
  body('description').optional().trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('company').optional().trim().isLength({ min: 2 }).withMessage('Company name must be at least 2 characters'),
  body('location').optional().trim().notEmpty().withMessage('Location is required'),
  body('employment_type').optional().isIn(['full-time', 'part-time', 'contract', 'internship']).withMessage('Invalid employment type'),
  body('experience_level').optional().isIn(['entry', 'mid', 'senior', 'executive']).withMessage('Invalid experience level'),
  body('salary_min').optional().isFloat({ min: 0 }).withMessage('Salary must be positive'),
  body('salary_max').optional().isFloat({ min: 0 }).withMessage('Salary must be positive')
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

    // Check if job exists
    const [jobs] = await pool.execute('SELECT id FROM jobs WHERE id = ?', [id]);
    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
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
      `UPDATE jobs SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      updateValues
    );

    res.json({
      success: true,
      message: 'Job updated successfully'
    });
  } catch (error) {
    console.error('Update job error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update job'
    });
  }
});

// Toggle job status (Admin only)
router.patch('/:id/toggle-status', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [jobs] = await pool.execute('SELECT is_active FROM jobs WHERE id = ?', [id]);
    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    const newStatus = !jobs[0].is_active;

    await pool.execute(
      'UPDATE jobs SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newStatus, id]
    );

    res.json({
      success: true,
      message: `Job ${newStatus ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Toggle job status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle job status'
    });
  }
});

// Delete job (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const [jobs] = await pool.execute('SELECT id FROM jobs WHERE id = ?', [id]);
    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    await pool.execute('DELETE FROM jobs WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Job deleted successfully'
    });
  } catch (error) {
    console.error('Delete job error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete job'
    });
  }
});

export default router;

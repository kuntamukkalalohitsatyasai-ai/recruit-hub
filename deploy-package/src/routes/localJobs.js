import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateAdmin } from '../middleware/adminAuth.js';
import { uploadSingle, getFileUrl, deleteFile } from '../utils/upload.js';
import pool from '../../config/database.js';

const router = express.Router();

// Middleware to protect all local jobs routes
router.use(authenticateAdmin);

// Get all local jobs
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
      SELECT lj.*
      FROM local_jobs lj
      WHERE lj.is_active = true
    `;
    let params = [];

    if (search) {
      query += ' AND (lj.title LIKE ? OR lj.description LIKE ? OR lj.company LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Note: category filtering removed as local_jobs table doesn't have category_id

    if (location) {
      query += ' AND lj.location LIKE ?';
      params.push(`%${location}%`);
    }

    if (employment_type) {
      query += ' AND lj.employment_type = ?';
      params.push(employment_type);
    }

    if (experience_level) {
      query += ' AND lj.experience_level = ?';
      params.push(experience_level);
    }

    if (salary_min) {
      query += ' AND lj.salary_min >= ?';
      params.push(salary_min);
    }

    if (salary_max) {
      query += ' AND lj.salary_max <= ?';
      params.push(salary_max);
    }

    // Note: featured filtering removed as local_jobs table doesn't have is_featured column

    query += ` ORDER BY lj.created_at DESC LIMIT ${parseInt(limit)} OFFSET ${parseInt(offset)}`;

    const [jobs] = await pool.execute(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM local_jobs lj WHERE lj.is_active = true';
    let countParams = [];

    if (search) {
      countQuery += ' AND (lj.title LIKE ? OR lj.description LIKE ? OR lj.company LIKE ?)';
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    // Note: category filtering removed as local_jobs table doesn't have category_id

    if (location) {
      countQuery += ' AND lj.location LIKE ?';
      countParams.push(`%${location}%`);
    }

    if (employment_type) {
      countQuery += ' AND lj.employment_type = ?';
      countParams.push(employment_type);
    }

    if (experience_level) {
      countQuery += ' AND lj.experience_level = ?';
      countParams.push(experience_level);
    }

    if (salary_min) {
      countQuery += ' AND lj.salary_min >= ?';
      countParams.push(salary_min);
    }

    if (salary_max) {
      countQuery += ' AND lj.salary_max <= ?';
      countParams.push(salary_max);
    }

    // Note: featured filtering removed as local_jobs table doesn't have is_featured column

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
    console.error('Get local jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch local jobs'
    });
  }
});

// Get local job by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [jobs] = await pool.execute(`
      SELECT lj.*
      FROM local_jobs lj
      WHERE lj.id = ? AND lj.is_active = true
    `, [id]);

    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Local job not found'
      });
    }

    res.json({
      success: true,
      data: {
        job: jobs[0]
      }
    });
  } catch (error) {
    console.error('Get local job error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch local job'
    });
  }
});

// Create local job (Admin only)
router.post('/', uploadSingle('image'), [
  body('title').trim().isLength({ min: 3 }).withMessage('Title must be at least 3 characters'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('company').trim().isLength({ min: 2 }).withMessage('Company name must be at least 2 characters'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  // Note: category_id validation removed as local_jobs table doesn't have this column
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

    // Handle image upload
    let image_url = null;
    if (req.file) {
      image_url = getFileUrl(req, req.file.path);
    }

    // Debug parameters
    console.log('Create local job parameters:', {
      title, description, company, location, category_id, employment_type,
      experience_level, salary_min, salary_max, application_deadline,
      is_featured, admin_id: req.admin?.id, image_url
    });

    const [result] = await pool.execute(`
      INSERT INTO local_jobs (
        title, description, company, location, employment_type,
        experience_level, salary_min, salary_max, application_deadline,
        image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title, description, company, location, employment_type,
      experience_level, salary_min || null, salary_max || null, application_deadline || null,
      image_url
    ]);

    res.status(201).json({
      success: true,
      message: 'Local job created successfully',
      data: {
        job_id: result.insertId
      }
    });
  } catch (error) {
    console.error('Create local job error:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to create local job',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update local job (Admin only)
router.put('/:id', uploadSingle('image'), [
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

    // Check if job exists and get current image
    const [jobs] = await pool.execute('SELECT id, image_url FROM local_jobs WHERE id = ?', [id]);
    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Local job not found'
      });
    }

    const currentJob = jobs[0];

    // Handle image upload
    if (req.file) {
      // Delete old image if exists
      if (currentJob.image_url) {
        const oldImagePath = currentJob.image_url.replace(`${req.protocol}://${req.get('host')}/`, '');
        deleteFile(oldImagePath);
      }
      
      // Add new image URL to update data
      updateData.image_url = getFileUrl(req, req.file.path);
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
      `UPDATE local_jobs SET ${updateFields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      updateValues
    );

    res.json({
      success: true,
      message: 'Local job updated successfully'
    });
  } catch (error) {
    console.error('Update local job error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update local job'
    });
  }
});

// Toggle local job status (Admin only)
router.patch('/:id/toggle-status', async (req, res) => {
  try {
    const { id } = req.params;

    const [jobs] = await pool.execute('SELECT is_active FROM local_jobs WHERE id = ?', [id]);
    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Local job not found'
      });
    }

    const newStatus = !jobs[0].is_active;

    await pool.execute(
      'UPDATE local_jobs SET is_active = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [newStatus, id]
    );

    res.json({
      success: true,
      message: `Local job ${newStatus ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Toggle local job status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle local job status'
    });
  }
});

// Delete local job (Admin only)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [jobs] = await pool.execute('SELECT id, image_url FROM local_jobs WHERE id = ?', [id]);
    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Local job not found'
      });
    }

    const job = jobs[0];

    // Delete associated image file if exists
    if (job.image_url) {
      const imagePath = job.image_url.replace(`${req.protocol}://${req.get('host')}/`, '');
      deleteFile(imagePath);
    }

    await pool.execute('DELETE FROM local_jobs WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Local job deleted successfully'
    });
  } catch (error) {
    console.error('Delete local job error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete local job'
    });
  }
});

export default router;

import express from 'express';
import { body, validationResult, query } from 'express-validator';
import pool from '../../config/database.js';
import { authenticateAdmin } from '../middleware/adminAuth.js';

const router = express.Router();

// Apply admin authentication to all routes
router.use(authenticateAdmin);

// Get all jobs with pagination and filters
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('search').optional().isString().withMessage('Search must be a string'),
  query('category').optional().isString().withMessage('Category must be a string'),
  query('employment_type').optional().isIn(['full-time', 'part-time', 'contract', 'internship']).withMessage('Invalid employment type'),
  query('experience_level').optional().isIn(['entry', 'mid', 'senior', 'executive']).withMessage('Invalid experience level'),
  query('is_active').optional().isBoolean().withMessage('is_active must be boolean'),
  query('is_featured').optional().isBoolean().withMessage('is_featured must be boolean')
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
      page = 1,
      limit = 10,
      search,
      category,
      employment_type,
      experience_level,
      is_active,
      is_featured
    } = req.query;

    const offset = (page - 1) * limit;
    let whereConditions = [];
    let queryParams = [];

    // Build WHERE conditions
    if (search) {
      whereConditions.push('(j.title LIKE ? OR j.description LIKE ? OR j.company LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (category) {
      whereConditions.push('j.category = ?');
      queryParams.push(category);
    }

    if (employment_type) {
      whereConditions.push('j.employment_type = ?');
      queryParams.push(employment_type);
    }

    if (experience_level) {
      whereConditions.push('j.experience_level = ?');
      queryParams.push(experience_level);
    }

    if (is_active !== undefined) {
      whereConditions.push('j.is_active = ?');
      queryParams.push(is_active === 'true');
    }

    if (is_featured !== undefined) {
      whereConditions.push('j.is_featured = ?');
      queryParams.push(is_featured === 'true');
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Test with absolute simplest query
    const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM jobs');
    const total = countResult[0].total;

    // Get jobs with pagination - using string concatenation to avoid parameter issues
    const limitNum = parseInt(limit);
    const offsetNum = offset;
    const [jobs] = await pool.execute(`
      SELECT 
        j.*,
        u.name as posted_by_name,
        u.email as posted_by_email
      FROM jobs j
      LEFT JOIN users u ON j.posted_by = u.id
      ORDER BY j.created_at DESC
      LIMIT ${limitNum} OFFSET ${offsetNum}
    `);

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
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch jobs',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get job by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [jobs] = await pool.execute(`
      SELECT 
        j.*,
        u.name as posted_by_name,
        u.email as posted_by_email
      FROM jobs j
      LEFT JOIN users u ON j.posted_by = u.id
      WHERE j.id = ?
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

// Create new job
router.post('/', [
  body('title').trim().isLength({ min: 1 }).withMessage('Title is required'),
  body('subtitle').optional().trim().isString().withMessage('Subtitle must be a string'),
  body('description').optional().trim().isString().withMessage('Description must be a string'),
  body('category').trim().isLength({ min: 1 }).withMessage('Category is required'),
  body('from_date').isISO8601().withMessage('From date is required and must be a valid date'),
  body('to_date').isISO8601().withMessage('To date is required and must be a valid date'),
  body('application_link').optional().isURL().withMessage('Application link must be a valid URL'),
  body('image_url').optional().isString().withMessage('Image URL must be a string'),
  body('is_featured').optional().isBoolean().withMessage('is_featured must be boolean')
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
      subtitle,
      description,
      category,
      from_date,
      to_date,
      application_link,
      image_url,
      is_featured = false
    } = req.body;

    // Validate date range
    if (from_date >= to_date) {
      return res.status(400).json({
        success: false,
        message: 'From date must be before To date'
      });
    }

    const [result] = await pool.execute(`
      INSERT INTO jobs (
        title, subtitle, description, category, from_date, to_date,
        application_link, image_url, posted_by, is_featured
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      title, subtitle || null, description || null, category,
      from_date, to_date, application_link || null, image_url || null,
      req.admin.id, is_featured
    ]);

    const jobId = result.insertId;

    // Get the created job with all details
    const [jobs] = await pool.execute(`
      SELECT 
        j.*,
        u.name as posted_by_name,
        u.email as posted_by_email
      FROM jobs j
      LEFT JOIN users u ON j.posted_by = u.id
      WHERE j.id = ?
    `, [jobId]);

    res.status(201).json({
      success: true,
      message: 'Job created successfully',
      data: {
        job: jobs[0]
      }
    });
  } catch (error) {
    console.error('Create job error:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Failed to create job',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Update job
router.put('/:id', [
  body('title').optional().trim().isLength({ min: 1 }).withMessage('Title cannot be empty'),
  body('description').optional().trim().isLength({ min: 1 }).withMessage('Description cannot be empty'),
  body('company').optional().trim().isLength({ min: 1 }).withMessage('Company cannot be empty'),
  body('location').optional().trim().isLength({ min: 1 }).withMessage('Location cannot be empty'),
  body('salary_min').optional().isFloat({ min: 0 }).withMessage('Salary min must be a positive number'),
  body('salary_max').optional().isFloat({ min: 0 }).withMessage('Salary max must be a positive number'),
  body('employment_type').optional().isIn(['full-time', 'part-time', 'contract', 'internship']).withMessage('Invalid employment type'),
  body('experience_level').optional().isIn(['entry', 'mid', 'senior', 'executive']).withMessage('Invalid experience level'),
  body('category').optional().isString().withMessage('Category must be a string'),
  body('application_deadline').optional().isISO8601().withMessage('Application deadline must be a valid date'),
  body('is_active').optional().isBoolean().withMessage('is_active must be boolean'),
  body('is_featured').optional().isBoolean().withMessage('is_featured must be boolean')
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
    const [existingJobs] = await pool.execute('SELECT id FROM jobs WHERE id = ?', [id]);
    if (existingJobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    // Validate salary range if both are provided
    if (updateData.salary_min && updateData.salary_max && updateData.salary_min > updateData.salary_max) {
      return res.status(400).json({
        success: false,
        message: 'Salary minimum cannot be greater than salary maximum'
      });
    }

    // Check if category exists (if provided)
    if (updateData.category) {
      const [categories] = await pool.execute('SELECT name FROM categories WHERE name = ?', [updateData.category]);
      if (categories.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Category not found'
        });
      }
    }

    // Build update query dynamically
    const updateFields = [];
    const updateValues = [];

    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        updateFields.push(`${key} = ?`);
        updateValues.push(updateData[key]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
    }

    updateValues.push(id);

    await pool.execute(`
      UPDATE jobs 
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `, updateValues);

    // Get updated job
    const [jobs] = await pool.execute(`
      SELECT 
        j.*,
        u.name as posted_by_name,
        u.email as posted_by_email
      FROM jobs j
      LEFT JOIN users u ON j.posted_by = u.id
      WHERE j.id = ?
    `, [id]);

    res.json({
      success: true,
      message: 'Job updated successfully',
      data: {
        job: jobs[0]
      }
    });
  } catch (error) {
    console.error('Update job error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update job'
    });
  }
});

// Delete job
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Check if job exists
    const [existingJobs] = await pool.execute('SELECT id FROM jobs WHERE id = ?', [id]);
    if (existingJobs.length === 0) {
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

// Toggle job active status
router.patch('/:id/toggle-active', async (req, res) => {
  try {
    const { id } = req.params;

    const [jobs] = await pool.execute('SELECT id, is_active FROM jobs WHERE id = ?', [id]);
    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    const newStatus = !jobs[0].is_active;
    await pool.execute('UPDATE jobs SET is_active = ? WHERE id = ?', [newStatus, id]);

    res.json({
      success: true,
      message: `Job ${newStatus ? 'activated' : 'deactivated'} successfully`,
      data: {
        is_active: newStatus
      }
    });
  } catch (error) {
    console.error('Toggle job status error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle job status'
    });
  }
});

// Toggle job featured status
router.patch('/:id/toggle-featured', async (req, res) => {
  try {
    const { id } = req.params;

    const [jobs] = await pool.execute('SELECT id, is_featured FROM jobs WHERE id = ?', [id]);
    if (jobs.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Job not found'
      });
    }

    const newStatus = !jobs[0].is_featured;
    await pool.execute('UPDATE jobs SET is_featured = ? WHERE id = ?', [newStatus, id]);

    res.json({
      success: true,
      message: `Job ${newStatus ? 'featured' : 'unfeatured'} successfully`,
      data: {
        is_featured: newStatus
      }
    });
  } catch (error) {
    console.error('Toggle job featured error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle job featured status'
    });
  }
});

export default router;

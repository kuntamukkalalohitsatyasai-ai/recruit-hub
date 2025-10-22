import express from 'express';
import { body, validationResult, query } from 'express-validator';
import pool from '../../config/database.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all active jobs with pagination and filters (for mobile app)
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('search').optional().isString().withMessage('Search must be a string'),
  query('category_id').optional().isInt().withMessage('Category ID must be an integer'),
  query('employment_type').optional().isIn(['full-time', 'part-time', 'contract', 'internship']).withMessage('Invalid employment type'),
  query('experience_level').optional().isIn(['entry', 'mid', 'senior', 'executive']).withMessage('Invalid experience level'),
  query('location').optional().isString().withMessage('Location must be a string'),
  query('salary_min').optional().isFloat({ min: 0 }).withMessage('Salary min must be a positive number'),
  query('featured').optional().isBoolean().withMessage('Featured must be boolean')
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
      limit = 20,
      search,
      category_id,
      employment_type,
      experience_level,
      location,
      salary_min,
      featured
    } = req.query;

    const offset = (page - 1) * limit;
    let whereConditions = ['j.is_active = true'];
    let queryParams = [];

    // Build WHERE conditions
    if (search) {
      whereConditions.push('(j.title LIKE ? OR j.description LIKE ? OR j.company LIKE ?)');
      queryParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (category_id) {
      whereConditions.push('j.category_id = ?');
      queryParams.push(category_id);
    }

    if (employment_type) {
      whereConditions.push('j.employment_type = ?');
      queryParams.push(employment_type);
    }

    if (experience_level) {
      whereConditions.push('j.experience_level = ?');
      queryParams.push(experience_level);
    }

    if (location) {
      whereConditions.push('j.location LIKE ?');
      queryParams.push(`%${location}%`);
    }

    if (salary_min) {
      whereConditions.push('(j.salary_min >= ? OR j.salary_max >= ?)');
      queryParams.push(salary_min, salary_min);
    }

    if (featured === 'true') {
      whereConditions.push('j.is_featured = true');
    }

    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    // Get total count - simplified
    const [countResult] = await pool.execute('SELECT COUNT(*) as total FROM jobs WHERE is_active = true');
    const total = countResult[0].total;

    // Get jobs with pagination - using string concatenation
    const limitNum = parseInt(limit);
    const offsetNum = offset;
    const [jobs] = await pool.execute(`
      SELECT 
        j.id,
        j.title,
        j.subtitle,
        j.description,
        j.category,
        j.from_date,
        j.to_date,
        j.application_link,
        j.image_url,
        j.is_featured,
        j.created_at
      FROM jobs j
      WHERE j.is_active = true
      ORDER BY j.is_featured DESC, j.created_at DESC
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
    res.status(500).json({
      success: false,
      message: 'Failed to fetch jobs'
    });
  }
});

// Get featured jobs (for mobile app homepage)
router.get('/featured', async (req, res) => {
  try {
    const [jobs] = await pool.execute(`
      SELECT 
        j.id,
        j.title,
        j.subtitle,
        j.description,
        j.category,
        j.from_date,
        j.to_date,
        j.application_link,
        j.image_url,
        j.created_at
      FROM jobs j
      WHERE j.is_active = true AND j.is_featured = true
      ORDER BY j.created_at DESC
      LIMIT 10
    `);

    res.json({
      success: true,
      data: {
        jobs
      }
    });
  } catch (error) {
    console.error('Get featured jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch featured jobs'
    });
  }
});

// Get job by ID (for mobile app)
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const [jobs] = await pool.execute(`
      SELECT 
        j.id,
        j.title,
        j.description,
        j.company,
        j.location,
        j.salary_min,
        j.salary_max,
        j.employment_type,
        j.experience_level,
        j.is_featured,
        j.application_deadline,
        j.created_at,
        c.name as category_name,
        c.icon as category_icon,
        c.description as category_description
      FROM jobs j
      LEFT JOIN categories c ON j.category_id = c.id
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

// Get job categories (for mobile app filters)
router.get('/categories/list', async (req, res) => {
  try {
    const [categories] = await pool.execute(`
      SELECT 
        c.id,
        c.name,
        c.description,
        c.icon,
        COUNT(j.id) as job_count
      FROM categories c
      LEFT JOIN jobs j ON c.id = j.category_id AND j.is_active = true
      WHERE c.is_active = true
      GROUP BY c.id, c.name, c.description, c.icon
      ORDER BY c.name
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
      message: 'Failed to fetch categories'
    });
  }
});

// Search jobs (for mobile app search)
router.get('/search/query', [
  query('q').notEmpty().withMessage('Search query is required'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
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

    const { q, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    // Get total count
    const [countResult] = await pool.execute(`
      SELECT COUNT(*) as total 
      FROM jobs j 
      LEFT JOIN categories c ON j.category_id = c.id 
      WHERE j.is_active = true 
      AND (j.title LIKE ? OR j.description LIKE ? OR j.company LIKE ? OR j.location LIKE ?)
    `, [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`]);

    const total = countResult[0].total;

    // Get search results
    const [jobs] = await pool.execute(`
      SELECT 
        j.id,
        j.title,
        j.description,
        j.company,
        j.location,
        j.salary_min,
        j.salary_max,
        j.employment_type,
        j.experience_level,
        j.is_featured,
        j.application_deadline,
        j.created_at,
        c.name as category_name,
        c.icon as category_icon
      FROM jobs j
      LEFT JOIN categories c ON j.category_id = c.id
      WHERE j.is_active = true 
      AND (j.title LIKE ? OR j.description LIKE ? OR j.company LIKE ? OR j.location LIKE ?)
      ORDER BY j.is_featured DESC, j.created_at DESC
      LIMIT ? OFFSET ?
    `, [`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, parseInt(limit), offset]);

    res.json({
      success: true,
      data: {
        jobs,
        query: q,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Search jobs error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search jobs'
    });
  }
});

// Get jobs by category (for mobile app category pages)
router.get('/category/:categoryId', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50')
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

    const { categoryId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    // Check if category exists
    const [categories] = await pool.execute('SELECT id, name FROM categories WHERE id = ? AND is_active = true', [categoryId]);
    if (categories.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    // Get total count
    const [countResult] = await pool.execute(`
      SELECT COUNT(*) as total 
      FROM jobs j 
      WHERE j.category_id = ? AND j.is_active = true
    `, [categoryId]);

    const total = countResult[0].total;

    // Get jobs
    const [jobs] = await pool.execute(`
      SELECT 
        j.id,
        j.title,
        j.description,
        j.company,
        j.location,
        j.salary_min,
        j.salary_max,
        j.employment_type,
        j.experience_level,
        j.is_featured,
        j.application_deadline,
        j.created_at,
        c.name as category_name,
        c.icon as category_icon
      FROM jobs j
      LEFT JOIN categories c ON j.category_id = c.id
      WHERE j.category_id = ? AND j.is_active = true
      ORDER BY j.is_featured DESC, j.created_at DESC
      LIMIT ? OFFSET ?
    `, [categoryId, parseInt(limit), offset]);

    res.json({
      success: true,
      data: {
        category: categories[0],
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
    console.error('Get jobs by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch jobs by category'
    });
  }
});

export default router;

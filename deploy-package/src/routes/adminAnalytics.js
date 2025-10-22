import express from 'express';
import pool from '../../config/database.js';
import { authenticateAdmin } from '../middleware/adminAuth.js';

const router = express.Router();

// Middleware to protect admin analytics routes
router.use(authenticateAdmin);

// Get dashboard statistics
router.get('/dashboard', async (req, res) => {
  try {
    // Get total jobs count
    const [totalJobsResult] = await pool.execute('SELECT COUNT(*) as total FROM jobs');
    const totalJobs = totalJobsResult[0].total;

    // Get active jobs count
    const [activeJobsResult] = await pool.execute('SELECT COUNT(*) as total FROM jobs WHERE is_active = true');
    const activeJobs = activeJobsResult[0].total;

    // Get total users count
    const [totalUsersResult] = await pool.execute('SELECT COUNT(*) as total FROM users WHERE role = "user"');
    const totalUsers = totalUsersResult[0].total;

    // Get total views count
    const [totalViewsResult] = await pool.execute('SELECT COUNT(*) as total FROM job_views');
    const totalViews = totalViewsResult[0].total;

    // Get total likes count
    const [totalLikesResult] = await pool.execute('SELECT COUNT(*) as total FROM job_likes');
    const totalLikes = totalLikesResult[0].total;

    // Get pending applications count
    const [pendingApplicationsResult] = await pool.execute('SELECT COUNT(*) as total FROM job_applications WHERE status = "pending"');
    const pendingApplications = pendingApplicationsResult[0].total;

    // Get views growth (last 30 days vs previous 30 days)
    const [viewsGrowthResult] = await pool.execute(`
      SELECT 
        COUNT(CASE WHEN viewed_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as current_period,
        COUNT(CASE WHEN viewed_at >= DATE_SUB(NOW(), INTERVAL 60 DAY) AND viewed_at < DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as previous_period
      FROM job_views
    `);
    
    const currentViews = viewsGrowthResult[0].current_period;
    const previousViews = viewsGrowthResult[0].previous_period;
    const viewsGrowth = previousViews > 0 ? Math.round(((currentViews - previousViews) / previousViews) * 100) : 0;

    // Get likes growth (last 7 days vs previous 7 days)
    const [likesGrowthResult] = await pool.execute(`
      SELECT 
        COUNT(CASE WHEN liked_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 END) as current_period,
        COUNT(CASE WHEN liked_at >= DATE_SUB(NOW(), INTERVAL 14 DAY) AND liked_at < DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 1 END) as previous_period
      FROM job_likes
    `);
    
    const currentLikes = likesGrowthResult[0].current_period;
    const previousLikes = likesGrowthResult[0].previous_period;
    const likesGrowth = previousLikes > 0 ? Math.round(((currentLikes - previousLikes) / previousLikes) * 100) : 0;

    // Get users growth (last month vs previous month)
    const [usersGrowthResult] = await pool.execute(`
      SELECT 
        COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as current_period,
        COUNT(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 60 DAY) AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 END) as previous_period
      FROM users WHERE role = "user"
    `);
    
    const currentUsers = usersGrowthResult[0].current_period;
    const previousUsers = usersGrowthResult[0].previous_period;
    const usersGrowth = previousUsers > 0 ? Math.round(((currentUsers - previousUsers) / previousUsers) * 100) : 0;

    res.status(200).json({
      success: true,
      data: {
        totalJobs,
        activeJobs,
        totalUsers,
        totalViews,
        totalLikes,
        pendingApplications,
        growth: {
          users: usersGrowth,
          views: viewsGrowth,
          likes: likesGrowth
        }
      }
    });
  } catch (error) {
    console.error('Get dashboard analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to get dashboard analytics', error: error.message });
  }
});

// Get job analytics for a specific job
router.get('/job/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // Get job details
    const [jobResult] = await pool.execute('SELECT * FROM jobs WHERE id = ?', [id]);
    if (jobResult.length === 0) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    // Get views count
    const [viewsResult] = await pool.execute('SELECT COUNT(*) as count FROM job_views WHERE job_id = ?', [id]);
    const views = viewsResult[0].count;

    // Get likes count
    const [likesResult] = await pool.execute('SELECT COUNT(*) as count FROM job_likes WHERE job_id = ?', [id]);
    const likes = likesResult[0].count;

    // Get applications count
    const [applicationsResult] = await pool.execute('SELECT COUNT(*) as count FROM job_applications WHERE job_id = ?', [id]);
    const applications = applicationsResult[0].count;

    // Get views by day (last 30 days)
    const [viewsByDayResult] = await pool.execute(`
      SELECT DATE(viewed_at) as date, COUNT(*) as count 
      FROM job_views 
      WHERE job_id = ? AND viewed_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY DATE(viewed_at)
      ORDER BY date DESC
    `, [id]);

    res.status(200).json({
      success: true,
      data: {
        job: jobResult[0],
        analytics: {
          views,
          likes,
          applications,
          viewsByDay: viewsByDayResult
        }
      }
    });
  } catch (error) {
    console.error('Get job analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to get job analytics', error: error.message });
  }
});

// Get user activity analytics
router.get('/user-activity', async (req, res) => {
  try {
    const { days = 30 } = req.query;

    // Get activity by type
    const [activityResult] = await pool.execute(`
      SELECT activity_type, COUNT(*) as count 
      FROM user_activity 
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY activity_type
      ORDER BY count DESC
    `, [days]);

    // Get daily activity (last 30 days)
    const [dailyActivityResult] = await pool.execute(`
      SELECT DATE(created_at) as date, COUNT(*) as count 
      FROM user_activity 
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `, [days]);

    // Get top searched terms
    const [searchTermsResult] = await pool.execute(`
      SELECT search_query, COUNT(*) as count 
      FROM user_activity 
      WHERE activity_type = 'search' AND created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
      GROUP BY search_query
      ORDER BY count DESC
      LIMIT 10
    `, [days]);

    res.status(200).json({
      success: true,
      data: {
        activityByType: activityResult,
        dailyActivity: dailyActivityResult,
        topSearchTerms: searchTermsResult
      }
    });
  } catch (error) {
    console.error('Get user activity analytics error:', error);
    res.status(500).json({ success: false, message: 'Failed to get user activity analytics', error: error.message });
  }
});

export default router;

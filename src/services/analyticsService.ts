const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

export interface DashboardStats {
  totalJobs: number;
  activeJobs: number;
  totalUsers: number;
  totalViews: number;
  totalLikes: number;
  pendingApplications: number;
  growth: {
    users: number;
    views: number;
    likes: number;
  };
}

export interface JobAnalytics {
  job_id: number;
  views: number;
  likes: number;
  applications: number;
}

export interface UserActivity {
  activityByType: Array<{
    activity_type: string;
    count: number;
  }>;
  dailyActivity: Array<{
    date: string;
    count: number;
  }>;
  topSearchTerms: Array<{
    search_query: string;
    count: number;
  }>;
}

class AnalyticsService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('admin_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  async getDashboardStats(): Promise<{ success: boolean; data: DashboardStats }> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/analytics/dashboard`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch dashboard stats');
      }

      return data;
    } catch (error) {
      console.error('Get dashboard stats error:', error);
      throw error;
    }
  }

  async getJobAnalytics(jobId: number): Promise<{ success: boolean; data: { job: any; analytics: JobAnalytics } }> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/analytics/job/${jobId}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch job analytics');
      }

      return data;
    } catch (error) {
      console.error('Get job analytics error:', error);
      throw error;
    }
  }

  async getUserActivity(days: number = 30): Promise<{ success: boolean; data: UserActivity }> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/analytics/user-activity?days=${days}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch user activity');
      }

      return data;
    } catch (error) {
      console.error('Get user activity error:', error);
      throw error;
    }
  }

  // Mobile app analytics tracking methods
  async trackJobView(jobId: number, userId?: number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/user/analytics/track-view`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ job_id: jobId, user_id: userId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to track view');
      }

      return data;
    } catch (error) {
      console.error('Track job view error:', error);
      throw error;
    }
  }

  async trackJobLike(jobId: number, userId: number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/user/analytics/track-like`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ job_id: jobId, user_id: userId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to track like');
      }

      return data;
    } catch (error) {
      console.error('Track job like error:', error);
      throw error;
    }
  }

  async removeJobLike(jobId: number, userId: number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/user/analytics/track-like`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ job_id: jobId, user_id: userId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to remove like');
      }

      return data;
    } catch (error) {
      console.error('Remove job like error:', error);
      throw error;
    }
  }

  async trackSearch(searchQuery: string, userId?: number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/user/analytics/track-search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ search_query: searchQuery, user_id: userId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to track search');
      }

      return data;
    } catch (error) {
      console.error('Track search error:', error);
      throw error;
    }
  }

  async getJobAnalyticsForMobile(jobId: number): Promise<{ success: boolean; data: JobAnalytics }> {
    try {
      const response = await fetch(`${API_BASE_URL}/user/analytics/job/${jobId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to get job analytics');
      }

      return data;
    } catch (error) {
      console.error('Get job analytics for mobile error:', error);
      throw error;
    }
  }
}

// Create a singleton instance
export const analyticsService = new AnalyticsService();
export default analyticsService;

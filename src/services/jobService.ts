const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

export interface Job {
  id: number;
  title: string;
  subtitle?: string;
  description?: string;
  category: string;
  from_date: string;
  to_date: string;
  application_link?: string;
  image_url?: string;
  posted_by?: number;
  posted_by_name?: string;
  posted_by_email?: string;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateJobData {
  title: string;
  subtitle?: string;
  description?: string;
  category: string;
  from_date: string;
  to_date: string;
  application_link?: string;
  image_url?: string;
  is_featured?: boolean;
}

export interface UpdateJobData extends Partial<CreateJobData> {
  is_active?: boolean;
}

export interface JobFilters {
  page?: number;
  limit?: number;
  search?: string;
  category_id?: number;
  employment_type?: string;
  experience_level?: string;
  is_active?: boolean;
  is_featured?: boolean;
}

export interface JobResponse {
  success: boolean;
  message?: string;
  data: {
    jobs: Job[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  };
}

export interface SingleJobResponse {
  success: boolean;
  message?: string;
  data: {
    job: Job;
  };
}

class JobService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('admin_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  async getJobs(page: number = 1, limit: number = 10): Promise<JobResponse> {
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('page', page.toString());
      queryParams.append('limit', limit.toString());

      const response = await fetch(`${API_BASE_URL}/admin/jobs?${queryParams}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch jobs');
      }

      return data;
    } catch (error) {
      console.error('Get jobs error:', error);
      throw error;
    }
  }

  async getJob(id: number): Promise<SingleJobResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/jobs/${id}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch job');
      }

      return data;
    } catch (error) {
      console.error('Get job error:', error);
      throw error;
    }
  }

  async createJob(jobData: CreateJobData): Promise<SingleJobResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/jobs`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(jobData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create job');
      }

      return data;
    } catch (error) {
      console.error('Create job error:', error);
      throw error;
    }
  }

  async updateJob(id: number, jobData: UpdateJobData): Promise<SingleJobResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/jobs/${id}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(jobData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update job');
      }

      return data;
    } catch (error) {
      console.error('Update job error:', error);
      throw error;
    }
  }

  async deleteJob(id: number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/jobs/${id}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete job');
      }

      return data;
    } catch (error) {
      console.error('Delete job error:', error);
      throw error;
    }
  }

  async toggleJobStatus(id: number): Promise<{ success: boolean; message: string; data: { is_active: boolean } }> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/jobs/${id}/toggle-status`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to toggle job status');
      }

      return data;
    } catch (error) {
      console.error('Toggle job status error:', error);
      throw error;
    }
  }

  async toggleJobFeatured(id: number): Promise<{ success: boolean; message: string; data: { is_featured: boolean } }> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/jobs/${id}/toggle-featured`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to toggle job featured status');
      }

      return data;
    } catch (error) {
      console.error('Toggle job featured error:', error);
      throw error;
    }
  }
}

// Create a singleton instance
export const jobService = new JobService();
export default jobService;

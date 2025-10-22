const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

export interface LocalJob {
  id: number;
  title: string;
  description: string;
  company: string;
  location: string;
  salary_min?: number;
  salary_max?: number;
  employment_type: 'full-time' | 'part-time' | 'contract' | 'internship';
  experience_level: 'entry' | 'mid' | 'senior' | 'executive';
  category_id?: number;
  category_name?: string;
  posted_by?: number;
  posted_by_name?: string;
  is_active: boolean;
  is_featured: boolean;
  application_deadline?: string;
  image_url?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateLocalJobData {
  title: string;
  description: string;
  company: string;
  location: string;
  salary_min?: number;
  salary_max?: number;
  employment_type?: 'full-time' | 'part-time' | 'contract' | 'internship';
  experience_level?: 'entry' | 'mid' | 'senior' | 'executive';
  category_id?: number;
  is_active?: boolean;
  is_featured?: boolean;
  application_deadline?: string;
}

export interface LocalJobsResponse {
  success: boolean;
  message?: string;
  data: {
    jobs: LocalJob[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface SingleLocalJobResponse {
  success: boolean;
  message?: string;
  data: {
    job: LocalJob;
  };
}

class LocalJobService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('admin_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  async getLocalJobs(page: number = 1, limit: number = 10): Promise<LocalJobsResponse> {
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('page', page.toString());
      queryParams.append('limit', limit.toString());

      const response = await fetch(`${API_BASE_URL}/local-jobs?${queryParams}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch local jobs');
      }

      return data;
    } catch (error) {
      console.error('Get local jobs error:', error);
      throw error;
    }
  }

  async getLocalJob(id: number): Promise<SingleLocalJobResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/local-jobs/${id}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch local job');
      }

      return data;
    } catch (error) {
      console.error('Get local job error:', error);
      throw error;
    }
  }

  async createLocalJob(jobData: CreateLocalJobData, imageFile?: File): Promise<SingleLocalJobResponse> {
    try {
      const formData = new FormData();
      
      // Add all job data fields
      Object.keys(jobData).forEach(key => {
        const value = jobData[key as keyof CreateLocalJobData];
        if (value !== undefined && value !== null) {
          formData.append(key, value.toString());
        }
      });

      // Add image file if provided
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const response = await fetch(`${API_BASE_URL}/local-jobs`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create local job');
      }

      return data;
    } catch (error) {
      console.error('Create local job error:', error);
      throw error;
    }
  }

  async updateLocalJob(id: number, jobData: Partial<CreateLocalJobData>, imageFile?: File): Promise<SingleLocalJobResponse> {
    try {
      const formData = new FormData();
      
      // Add all job data fields
      Object.keys(jobData).forEach(key => {
        const value = jobData[key as keyof CreateLocalJobData];
        if (value !== undefined && value !== null) {
          formData.append(key, value.toString());
        }
      });

      // Add image file if provided
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const response = await fetch(`${API_BASE_URL}/local-jobs/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update local job');
      }

      return data;
    } catch (error) {
      console.error('Update local job error:', error);
      throw error;
    }
  }

  async deleteLocalJob(id: number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/local-jobs/${id}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete local job');
      }

      return data;
    } catch (error) {
      console.error('Delete local job error:', error);
      throw error;
    }
  }

  async toggleLocalJobStatus(id: number): Promise<{ success: boolean; message: string; data: { is_active: boolean } }> {
    try {
      const response = await fetch(`${API_BASE_URL}/local-jobs/${id}/toggle-status`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to toggle local job status');
      }

      return data;
    } catch (error) {
      console.error('Toggle local job status error:', error);
      throw error;
    }
  }
}

// Create a singleton instance
export const localJobService = new LocalJobService();
export default localJobService;

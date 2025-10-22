const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

export interface Category {
  id: number;
  name: string;
  icon?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateCategoryData {
  name: string;
  icon?: string;
  is_active?: boolean;
}

export interface UpdateCategoryData extends Partial<CreateCategoryData> {}

export interface CategoriesResponse {
  success: boolean;
  message?: string;
  data: {
    categories: Category[];
  };
}

export interface SingleCategoryResponse {
  success: boolean;
  message?: string;
  data: {
    category: Category;
  };
}

class CategoryService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('admin_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  async getCategories(): Promise<CategoriesResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/categories`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch categories');
      }

      return data;
    } catch (error) {
      console.error('Get categories error:', error);
      throw error;
    }
  }

  async getCategory(id: number): Promise<SingleCategoryResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/categories/${id}`, {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch category');
      }

      return data;
    } catch (error) {
      console.error('Get category error:', error);
      throw error;
    }
  }

  async createCategory(categoryData: CreateCategoryData): Promise<SingleCategoryResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/categories`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(categoryData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create category');
      }

      return data;
    } catch (error) {
      console.error('Create category error:', error);
      throw error;
    }
  }

  async updateCategory(id: number, categoryData: UpdateCategoryData): Promise<SingleCategoryResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/categories/${id}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(categoryData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update category');
      }

      return data;
    } catch (error) {
      console.error('Update category error:', error);
      throw error;
    }
  }

  async deleteCategory(id: number): Promise<{ success: boolean; message: string; data?: { category: Category } }> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/categories/${id}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete category');
      }

      return data;
    } catch (error) {
      console.error('Delete category error:', error);
      throw error;
    }
  }

  async archiveCategory(id: number): Promise<SingleCategoryResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/categories/${id}/archive`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to archive category');
      }

      return data;
    } catch (error) {
      console.error('Archive category error:', error);
      throw error;
    }
  }

  async restoreCategory(id: number): Promise<SingleCategoryResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/categories/${id}/restore`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to restore category');
      }

      return data;
    } catch (error) {
      console.error('Restore category error:', error);
      throw error;
    }
  }
}

// Create a singleton instance
export const categoryService = new CategoryService();
export default categoryService;

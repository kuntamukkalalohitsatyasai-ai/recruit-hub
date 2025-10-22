const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  role: string;
  phone?: string;
  avatar?: string;
  created_at: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    admin: AdminUser;
    token: string;
  };
}

export interface AuthError {
  success: false;
  message: string;
  errors?: Array<{
    field: string;
  }>;
}

class AuthService {
  private token: string | null = null;
  private admin: AdminUser | null = null;

  constructor() {
    // Load token and admin data from localStorage on initialization
    this.token = localStorage.getItem('admin_token');
    const adminData = localStorage.getItem('admin_data');
    if (adminData) {
      try {
        this.admin = JSON.parse(adminData);
      } catch (error) {
        console.error('Error parsing admin data from localStorage:', error);
        this.clearAuth();
      }
    }
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success) {
        this.token = data.data.token;
        this.admin = data.data.admin;
        
        // Store in localStorage
        localStorage.setItem('admin_token', this.token);
        localStorage.setItem('admin_data', JSON.stringify(this.admin));
      }

      return data;
    } catch (error) {
      console.error('Login error:', error);
      throw new Error('Network error during login');
    }
  }

  async logout(): Promise<void> {
    try {
      if (this.token) {
        await fetch(`${API_BASE_URL}/admin/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json',
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      this.clearAuth();
    }
  }

  async getProfile(): Promise<AdminUser> {
    if (!this.token) {
      throw new Error('No authentication token');
    }

    try {
      const response = await fetch(`${API_BASE_URL}/admin/auth/profile`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        this.admin = data.data.admin;
        localStorage.setItem('admin_data', JSON.stringify(this.admin));
        return this.admin;
      } else {
        throw new Error(data.message || 'Failed to get profile');
      }
    } catch (error) {
      console.error('Get profile error:', error);
      throw error;
    }
  }

  async verifyToken(): Promise<boolean> {
    if (!this.token) {
      return false;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/admin/auth/verify`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Token verification error:', error);
      return false;
    }
  }

  getToken(): string | null {
    return this.token;
  }

  getAdmin(): AdminUser | null {
    return this.admin;
  }

  isAuthenticated(): boolean {
    return !!this.token && !!this.admin;
  }

  private clearAuth(): void {
    this.token = null;
    this.admin = null;
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_data');
  }
}

// Create a singleton instance
export const authService = new AuthService();
export default authService;

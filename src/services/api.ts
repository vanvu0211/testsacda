import axios, { AxiosInstance } from 'axios';

const API_BASE_URL = 'https://personalfinance.tryasp.net';

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  email: string;
  fullName: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  isActive: boolean;
  roles: string[];
}

export interface LoginResponse {
  success: boolean;
  data: {
    token: string;
    refreshToken: string;
    expiresAt: string;
    user: User;
  };
  message?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  errors?: string[];
}

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true;

          try {
            const refreshToken = localStorage.getItem('refreshToken');
            const token = localStorage.getItem('token');

            if (refreshToken && token) {
              const response = await axios.post(`${API_BASE_URL}/api/auth/refresh`, {
                token,
                refreshToken,
              });

              const { token: newToken, refreshToken: newRefreshToken } = response.data.data;
              
              localStorage.setItem('token', newToken);
              localStorage.setItem('refreshToken', newRefreshToken);

              originalRequest.headers.Authorization = `Bearer ${newToken}`;
              return this.client(originalRequest);
            }
          } catch (refreshError) {
            // Refresh failed, redirect to login
            localStorage.removeItem('token');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('user');
            window.location.href = '/login';
            return Promise.reject(refreshError);
          }
        }

        return Promise.reject(error);
      }
    );
  }

  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await this.client.post<LoginResponse>('/api/auth/login', credentials);
    return response.data;
  }

  async register(data: RegisterRequest): Promise<ApiResponse<User>> {
    const response = await this.client.post<ApiResponse<User>>('/api/auth/register', data);
    return response.data;
  }

  async getCurrentUser(): Promise<ApiResponse<User>> {
    const response = await this.client.get<ApiResponse<User>>('/api/auth/me');
    return response.data;
  }

  async changePassword(oldPassword: string, newPassword: string): Promise<ApiResponse<boolean>> {
    const response = await this.client.post<ApiResponse<boolean>>('/api/auth/change-password', {
      oldPassword,
      newPassword,
    });
    return response.data;
  }

  // Generic API methods
  get<T>(url: string, config?: any): Promise<T> {
    return this.client.get<T>(url, config).then(res => res.data);
  }

  post<T>(url: string, data?: any, config?: any): Promise<T> {
    return this.client.post<T>(url, data, config).then(res => res.data);
  }

  put<T>(url: string, data?: any, config?: any): Promise<T> {
    return this.client.put<T>(url, data, config).then(res => res.data);
  }

  delete<T>(url: string, config?: any): Promise<T> {
    return this.client.delete<T>(url, config).then(res => res.data);
  }
}

export const apiClient = new ApiClient();

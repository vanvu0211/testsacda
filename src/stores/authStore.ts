import { create } from 'zustand';
import { apiClient, User, LoginRequest } from '../services/api';
import { signalRService } from '../services/signalr';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: localStorage.getItem('token'),
  isAuthenticated: !!localStorage.getItem('token'),
  isLoading: false,
  error: null,

  login: async (credentials: LoginRequest) => {
    set({ isLoading: true, error: null });
    
    try {
      const response = await apiClient.login(credentials);
      
      if (response.success && response.data) {
        const { token, refreshToken, user } = response.data;
        
        localStorage.setItem('token', token);
        localStorage.setItem('refreshToken', refreshToken);
        localStorage.setItem('user', JSON.stringify(user));
        
        set({
          user,
          token,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });

        // Connect to SignalR
        try {
          await signalRService.connect();
        } catch (signalRError) {
          console.error('SignalR connection failed:', signalRError);
          // Don't fail login if SignalR fails
        }
      } else {
        throw new Error(response.message || 'Login failed');
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Login failed';
      set({
        isLoading: false,
        error: errorMessage,
      });
      throw error;
    }
  },

  logout: async () => {
    // Disconnect SignalR
    await signalRService.disconnect();
    
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      error: null,
    });
  },

  loadUser: async () => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      set({ isAuthenticated: false, user: null });
      return;
    }

    set({ isLoading: true });

    try {
      const response = await apiClient.getCurrentUser();
      
      if (response.success && response.data) {
        set({
          user: response.data,
          token,
          isAuthenticated: true,
          isLoading: false,
        });

        // Connect to SignalR if not connected
        if (!signalRService.isConnected()) {
          try {
            await signalRService.connect();
          } catch (signalRError) {
            console.error('SignalR connection failed:', signalRError);
          }
        }
      } else {
        throw new Error('Failed to load user');
      }
    } catch (error) {
      console.error('Failed to load user:', error);
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
      
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
  },

  clearError: () => set({ error: null }),
}));

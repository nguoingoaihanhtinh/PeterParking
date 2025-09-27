import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from './ApiService';

// Types
interface User {
  _id: string;
  phoneNumber: string;
  role: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

// Auth Actions
type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_USER'; payload: { user: User; token: string } }
  | { type: 'CLEAR_USER' }
  | { type: 'UPDATE_USER'; payload: User };

// Initial State
const initialState: AuthState = {
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
};

// Auth Reducer
const authReducer = (state: AuthState, action: AuthAction): AuthState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_USER':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        isAuthenticated: true,
        isLoading: false,
      };
    case 'CLEAR_USER':
      return {
        ...state,
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: action.payload,
      };
    default:
      return state;
  }
};

// Auth Context
interface AuthContextType extends AuthState {
  register: (phoneNumber: string, role?: string) => Promise<{ success: boolean; message: string }>;
  login: (phoneNumber: string, otpCode: string) => Promise<{ success: boolean; message: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth Provider
interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Load user data on app start
  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      const token = await apiService.getStoredToken();
      const user = await apiService.getStoredUser();

      if (token && user) {
        dispatch({ type: 'SET_USER', payload: { user, token } });
      }
      
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error) {
      console.error('Error loading stored auth:', error);
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const register = async (phoneNumber: string, role: string = 'user'): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await apiService.register(phoneNumber, role);
      return { success: true, message: response.message };
    } catch (error: any) {
      const message = error.response?.data?.message || 'Registration failed';
      return { success: false, message };
    }
  };

  const login = async (phoneNumber: string, otpCode: string): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await apiService.login(phoneNumber, otpCode);
      dispatch({ type: 'SET_USER', payload: { user: response.user, token: response.access_token } });
      return { success: true, message: 'Login successful' };
    } catch (error: any) {
      const message = error.response?.data?.message || 'Login failed';
      return { success: false, message };
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await apiService.logout();
      dispatch({ type: 'CLEAR_USER' });
    } catch (error) {
      console.error('Error during logout:', error);
      dispatch({ type: 'CLEAR_USER' });
    }
  };

  const contextValue: AuthContextType = {
    ...state,
    register,
    login,
    logout,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to use auth context
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
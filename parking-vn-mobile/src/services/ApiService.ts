import axios, { AxiosInstance, AxiosResponse } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// API configuration
const API_BASE_URL = 'http://localhost:3000'; // Change this to your actual API URL

// Types
interface ParkingLot {
  _id: string;
  name: string;
  distance: number;
  availability: {
    freeSpots: number;
    totalSpots: number;
    occupancyRate: number;
  };
  pricing: {
    hourlyRate: number;
    reservedPrice: number;
  };
  address: {
    street: string;
    district: string;
    city: string;
  };
}

interface RegisterRequest {
  phoneNumber: string;
  role: string;
}

interface LoginRequest {
  phoneNumber: string;
  otpCode: string;
}

interface AuthResponse {
  access_token: string;
  user: {
    _id: string;
    phoneNumber: string;
    role: string;
  };
}

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to include auth token
    this.api.interceptors.request.use(
      async (config) => {
        try {
          const token = await AsyncStorage.getItem('auth_token');
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        } catch (error) {
          console.error('Error getting auth token:', error);
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Add response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Token expired or invalid - clear local storage
          AsyncStorage.removeItem('auth_token');
          AsyncStorage.removeItem('user_data');
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async register(phoneNumber: string, role: string = 'user'): Promise<{ message: string }> {
    const response: AxiosResponse<{ message: string }> = await this.api.post('/auth/register', {
      phoneNumber,
      role,
    });
    return response.data;
  }

  async login(phoneNumber: string, otpCode: string): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await this.api.post('/auth/login', {
      phoneNumber,
      otpCode,
    });
    
    // Store token and user data
    if (response.data.access_token) {
      await AsyncStorage.setItem('auth_token', response.data.access_token);
      await AsyncStorage.setItem('user_data', JSON.stringify(response.data.user));
    }
    
    return response.data;
  }

  async logout(): Promise<void> {
    await AsyncStorage.removeItem('auth_token');
    await AsyncStorage.removeItem('user_data');
  }

  // Parking lot endpoints
  async getNearbyLots(lat: number, lng: number, radius: number = 2000): Promise<ParkingLot[]> {
    const response: AxiosResponse<ParkingLot[]> = await this.api.get('/lots/nearby', {
      params: {
        lat,
        lng,
        radius,
      },
    });
    return response.data;
  }

  async getLotById(lotId: string): Promise<ParkingLot> {
    const response: AxiosResponse<ParkingLot> = await this.api.get(`/lots/${lotId}`);
    return response.data;
  }

  // Provider endpoints
  async createLot(lotData: any): Promise<ParkingLot> {
    const response: AxiosResponse<ParkingLot> = await this.api.post('/lots', lotData);
    return response.data;
  }

  async updateLot(lotId: string, updates: any): Promise<ParkingLot> {
    const response: AxiosResponse<ParkingLot> = await this.api.patch(`/lots/${lotId}`, updates);
    return response.data;
  }

  async getMyLots(): Promise<ParkingLot[]> {
    const response: AxiosResponse<ParkingLot[]> = await this.api.get('/lots/my-lots');
    return response.data;
  }

  // Reservation endpoints
  async createReservation(reservationData: any): Promise<any> {
    const response = await this.api.post('/reservations', reservationData);
    return response.data;
  }

  async getMyReservations(): Promise<any[]> {
    const response = await this.api.get('/reservations/my-reservations');
    return response.data;
  }

  // Utility methods
  async getStoredToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem('auth_token');
    } catch (error) {
      console.error('Error getting stored token:', error);
      return null;
    }
  }

  async getStoredUser(): Promise<any | null> {
    try {
      const userData = await AsyncStorage.getItem('user_data');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error getting stored user:', error);
      return null;
    }
  }

  // Test connection
  async testConnection(): Promise<boolean> {
    try {
      const response = await axios.get(`${API_BASE_URL}/health`, { timeout: 5000 });
      return response.status === 200;
    } catch (error) {
      console.error('API connection test failed:', error);
      return false;
    }
  }
}

export const apiService = new ApiService();
export type { ParkingLot, AuthResponse };
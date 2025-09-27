import axios, { AxiosInstance, AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  ApiResponse, 
  PaginatedResponse, 
  User, 
  ParkingLot, 
  ParkingSpot, 
  Reservation,
  NearbySearchParams,
  CreateLotForm,
  ProviderStats
} from '../types';

// API Configuration
const API_BASE_URL = __DEV__ ? 'http://localhost:3000' : 'https://api.parkingvn.com';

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

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      async (config) => {
        const token = await AsyncStorage.getItem('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.response?.status === 401) {
          // Token expired, redirect to authentication
          await AsyncStorage.multiRemove(['auth_token', 'user_data']);
          // You might want to emit an event here to redirect to login
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth APIs
  async register(phoneNumber: string, role: 'user' | 'provider'): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.post('/auth/register', { phoneNumber, role });
    return response.data;
  }

  async verifyOTP(phoneNumber: string, otp: string): Promise<ApiResponse<{ user: User; token: string }>> {
    const response = await this.api.post('/auth/verify-otp', { phoneNumber, otp });
    return response.data;
  }

  async login(phoneNumber: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.post('/auth/login', { phoneNumber });
    return response.data;
  }

  // User APIs
  async getProfile(): Promise<ApiResponse<User>> {
    const response = await this.api.get('/users/profile');
    return response.data;
  }

  // Parking Lot APIs
  async getNearbyLots(params: NearbySearchParams): Promise<ApiResponse<ParkingLot[]>> {
    const response = await this.api.get('/lots/nearby', { params });
    return response.data;
  }

  async getLotDetails(lotId: string): Promise<ApiResponse<ParkingLot & { spots: ParkingSpot[] }>> {
    const response = await this.api.get(`/lots/${lotId}`);
    return response.data;
  }

  async getLotSpots(lotId: string): Promise<ApiResponse<ParkingSpot[]>> {
    const response = await this.api.get(`/lots/${lotId}/spots`);
    return response.data;
  }

  // Reservation APIs
  async createReservation(
    lotId: string, 
    spotName: string, 
    durationHours: number
  ): Promise<ApiResponse<Reservation>> {
    const response = await this.api.post('/reservations', {
      lotId,
      spotName,
      durationHours,
    });
    return response.data;
  }

  async getUserReservations(status?: string): Promise<ApiResponse<Reservation[]>> {
    const params = status ? { status } : {};
    const response = await this.api.get('/reservations/my', { params });
    return response.data;
  }

  async cancelReservation(reservationId: string): Promise<ApiResponse<{ message: string }>> {
    const response = await this.api.patch(`/reservations/${reservationId}/cancel`);
    return response.data;
  }

  async extendReservation(
    reservationId: string, 
    additionalHours: number
  ): Promise<ApiResponse<Reservation>> {
    const response = await this.api.patch(`/reservations/${reservationId}/extend`, {
      additionalHours,
    });
    return response.data;
  }

  // Provider APIs
  async getProviderLots(): Promise<ApiResponse<ParkingLot[]>> {
    const response = await this.api.get('/provider/lots');
    return response.data;
  }

  async createLot(lotData: CreateLotForm): Promise<ApiResponse<ParkingLot>> {
    const response = await this.api.post('/provider/lots', lotData);
    return response.data;
  }

  async updateLot(lotId: string, lotData: Partial<CreateLotForm>): Promise<ApiResponse<ParkingLot>> {
    const response = await this.api.patch(`/provider/lots/${lotId}`, lotData);
    return response.data;
  }

  async updateSpotStatus(
    spotId: string, 
    status: ParkingSpot['status'], 
    dueTime?: string
  ): Promise<ApiResponse<ParkingSpot>> {
    const response = await this.api.patch(`/provider/spots/${spotId}`, {
      status,
      dueTime,
    });
    return response.data;
  }

  async getProviderStats(): Promise<ApiResponse<ProviderStats>> {
    const response = await this.api.get('/provider/stats');
    return response.data;
  }

  async getLotReservations(lotId: string): Promise<ApiResponse<Reservation[]>> {
    const response = await this.api.get(`/provider/lots/${lotId}/reservations`);
    return response.data;
  }

  // Generic error handler
  handleError(error: any): string {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.message) {
      return error.message;
    }
    return 'An unexpected error occurred';
  }
}

export const apiService = new ApiService();
export default apiService;
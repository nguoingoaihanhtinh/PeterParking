// User Types
export interface User {
  _id: string;
  phoneNumber: string;
  role: 'user' | 'provider' | 'admin';
  isVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

// Location Types
export interface Location {
  type: 'Point';
  coordinates: [number, number]; // [longitude, latitude]
}

export interface Region {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

// Parking Lot Types
export interface ParkingLot {
  _id: string;
  name: string;
  location: Location;
  address: string;
  providerId: string;
  pricePerHour: number;
  reservedPrice: number;
  layout: ParkingLayout;
  isActive: boolean;
  isVerified: boolean;
  distance?: number; // in meters
  availability?: {
    freeSpots: number;
    totalSpots: number;
    occupancyRate: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface ParkingLayout {
  rows: string[];
  columns: number;
}

// Parking Spot Types
export interface ParkingSpot {
  _id: string;
  lotId: string;
  spotName: string; // e.g., "A1", "B3"
  status: 'free' | 'occupied' | 'reserved' | 'maintenance';
  currentReservation?: string; // reservationId
  dueTime?: string;
  createdAt: string;
  updatedAt: string;
}

// Reservation Types
export interface Reservation {
  _id: string;
  userId: string;
  lotId: string;
  spotId: string;
  spotName: string;
  startTime: string;
  dueTime: string;
  status: 'active' | 'completed' | 'expired' | 'cancelled';
  totalPrice: number;
  paymentStatus: 'pending' | 'paid' | 'refunded';
  lot?: ParkingLot; // populated
  createdAt: string;
  updatedAt: string;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// Navigation Types
export type RootTabParamList = {
  Map: undefined;
  Reservations: undefined;
  Provider: undefined;
  Profile: undefined;
};

export type MapStackParamList = {
  MapView: undefined;
  LotDetails: { lotId: string };
  SpotSelection: { lotId: string };
  ReservationConfirm: { 
    lotId: string; 
    spotId: string; 
    spotName: string; 
  };
};

// Form Types
export interface LoginForm {
  phoneNumber: string;
  otp: string;
}

export interface RegisterForm {
  phoneNumber: string;
  role: 'user' | 'provider';
}

export interface CreateLotForm {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  pricePerHour: number;
  reservedPrice: number;
  layout: ParkingLayout;
}

export interface NearbySearchParams {
  latitude: number;
  longitude: number;
  radius?: number; // in meters, default 2000
  maxPrice?: number;
  minAvailable?: number;
}

// Provider Dashboard Types
export interface ProviderStats {
  totalLots: number;
  totalSpots: number;
  occupiedSpots: number;
  todayRevenue: number;
  monthlyRevenue: number;
  activeReservations: number;
}

// Error Types
export interface ApiError {
  message: string;
  error: string;
  statusCode: number;
}
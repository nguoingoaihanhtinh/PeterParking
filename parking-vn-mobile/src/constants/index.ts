// API Configuration
export const API_CONFIG = {
  BASE_URL: __DEV__ ? 'http://localhost:3000' : 'https://api.parkingvn.com',
  TIMEOUT: 10000,
};

// Colors
export const COLORS = {
  primary: '#2E8B57',
  secondary: '#2196F3',
  success: '#4CAF50',
  warning: '#FF9800',
  error: '#F44336',
  background: '#f5f5f5',
  white: '#ffffff',
  black: '#000000',
  text: '#333333',
  textSecondary: '#666666',
  textLight: '#999999',
  border: '#e0e0e0',
  shadow: 'rgba(0, 0, 0, 0.1)',
};

// Spot Status Colors
export const SPOT_COLORS = {
  free: COLORS.success,
  occupied: COLORS.error,
  reserved: COLORS.warning,
  maintenance: '#9E9E9E',
  selected: COLORS.secondary,
  empty: '#f5f5f5',
};

// Map Configuration
export const MAP_CONFIG = {
  DEFAULT_REGION: {
    latitude: 10.8231, // Ho Chi Minh City
    longitude: 106.6297,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  },
  HANOI_REGION: {
    latitude: 21.0285,
    longitude: 105.8542,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  },
  DEFAULT_RADIUS: 2000, // 2km
  ZOOM_LEVEL: {
    CITY: 0.0922,
    DISTRICT: 0.01,
    STREET: 0.005,
  },
};

// Search Configuration
export const SEARCH_CONFIG = {
  DEFAULT_RADIUS: 2000,
  MAX_RADIUS: 10000,
  MIN_RADIUS: 500,
  RADIUS_OPTIONS: [500, 1000, 2000, 5000],
};

// Phone Number Configuration
export const PHONE_CONFIG = {
  COUNTRY_CODE: '+84',
  REGEX: /^\+84[3-9]\d{7,8}$/,
  FORMAT_DISPLAY: (phone: string) => phone.replace(/(\+84)(\d{3})(\d{3})(\d{3})/, '$1 $2 $3 $4'),
  FORMAT_INPUT: (phone: string) => {
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '84' + cleaned.slice(1);
    } else if (!cleaned.startsWith('84')) {
      cleaned = '84' + cleaned;
    }
    return '+' + cleaned;
  },
};

// Storage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'auth_token',
  USER_DATA: 'user_data',
  LAST_LOCATION: 'last_location',
  SEARCH_HISTORY: 'search_history',
  PREFERENCES: 'user_preferences',
};

// App Configuration
export const APP_CONFIG = {
  NAME: 'ParkingVN',
  VERSION: '1.0.0',
  MIN_ANDROID_VERSION: 21,
  MIN_IOS_VERSION: '12.0',
  SUPPORTED_LANGUAGES: ['vi', 'en'],
  DEFAULT_LANGUAGE: 'vi',
};

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Unable to connect to the server. Please check your internet connection.',
  LOCATION_ERROR: 'Unable to get your location. Please enable location services.',
  PERMISSION_DENIED: 'Permission denied. Please enable the required permissions.',
  INVALID_PHONE: 'Please enter a valid Vietnamese phone number.',
  INVALID_OTP: 'Please enter a valid 6-digit OTP code.',
  GENERIC_ERROR: 'An unexpected error occurred. Please try again.',
  SESSION_EXPIRED: 'Your session has expired. Please login again.',
};

// Success Messages
export const SUCCESS_MESSAGES = {
  LOGIN_SUCCESS: 'Welcome to ParkingVN!',
  LOGOUT_SUCCESS: 'You have been logged out successfully.',
  REGISTRATION_SUCCESS: 'Account created successfully!',
  OTP_SENT: 'OTP code has been sent to your phone.',
  RESERVATION_SUCCESS: 'Parking spot reserved successfully!',
  RESERVATION_CANCELLED: 'Reservation cancelled successfully.',
  RESERVATION_EXTENDED: 'Reservation extended successfully.',
};

// Validation Rules
export const VALIDATION = {
  OTP_LENGTH: 6,
  PHONE_MIN_LENGTH: 10,
  PHONE_MAX_LENGTH: 15,
  PASSWORD_MIN_LENGTH: 8,
  MAX_LOT_NAME_LENGTH: 100,
  MAX_ADDRESS_LENGTH: 200,
  MIN_PRICE: 1000, // VND
  MAX_PRICE: 1000000, // VND
  MAX_SPOTS_PER_LOT: 500,
  MAX_GRID_ROWS: 26, // A-Z
  MAX_GRID_COLUMNS: 50,
};

// Time Formats
export const TIME_FORMATS = {
  DISPLAY_DATE: 'DD/MM/YYYY',
  DISPLAY_TIME: 'HH:mm',
  DISPLAY_DATETIME: 'DD/MM/YYYY HH:mm',
  ISO_FORMAT: 'YYYY-MM-DDTHH:mm:ss.SSSZ',
};

// Currency Configuration
export const CURRENCY_CONFIG = {
  LOCALE: 'vi-VN',
  CURRENCY: 'VND',
  FORMAT: (amount: number) => new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount),
  FORMAT_SHORT: (amount: number) => {
    if (amount >= 1000000) {
      return `${(amount / 1000000).toFixed(1)}M đ`;
    }
    if (amount >= 1000) {
      return `${(amount / 1000).toFixed(0)}K đ`;
    }
    return `${amount} đ`;
  },
};

// Animation Durations
export const ANIMATION = {
  FAST: 200,
  NORMAL: 300,
  SLOW: 500,
  MAP_ANIMATION: 1000,
};

// Screen Dimensions
export const SCREEN = {
  MIN_TOUCH_SIZE: 44,
  HEADER_HEIGHT: 60,
  TAB_BAR_HEIGHT: 80,
  BOTTOM_SHEET_SNAP_POINTS: ['25%', '50%', '90%'],
};

export default {
  API_CONFIG,
  COLORS,
  SPOT_COLORS,
  MAP_CONFIG,
  SEARCH_CONFIG,
  PHONE_CONFIG,
  STORAGE_KEYS,
  APP_CONFIG,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  VALIDATION,
  TIME_FORMATS,
  CURRENCY_CONFIG,
  ANIMATION,
  SCREEN,
};
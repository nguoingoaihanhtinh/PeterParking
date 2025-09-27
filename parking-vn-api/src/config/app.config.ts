import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigins: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  
  jwt: {
    secret: process.env.JWT_SECRET || 'fallback-secret-change-in-production',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'fallback-refresh-secret',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  
  sms: {
    gatewayUrl: process.env.SMS_GATEWAY_URL || 'https://api.viettel.vn/sms/v1',
    apiKey: process.env.SMS_GATEWAY_API_KEY || '',
    senderId: process.env.SMS_GATEWAY_SENDER_ID || 'ParkingVN',
    otpLength: parseInt(process.env.SMS_OTP_LENGTH || '6', 10),
    otpExpiresIn: parseInt(process.env.SMS_OTP_EXPIRES_IN || '300', 10),
    developmentMode: process.env.SMS_DEVELOPMENT_MODE === 'true',
    defaultOtp: process.env.SMS_DEFAULT_OTP || '123456',
  },
  
  googleMaps: {
    apiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  },
  
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    rateLimitEnabled: process.env.RATE_LIMIT_ENABLED === 'true',
  },
  
  admin: {
    phoneNumber: process.env.ADMIN_PHONE_NUMBER || '+84987654321',
  },
}));

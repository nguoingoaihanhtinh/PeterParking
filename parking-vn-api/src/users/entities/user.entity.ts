export interface UserProfile {
  name?: string;
  preferredLanguage: 'vi' | 'en';
}

export interface User {
  id: string;
  phoneNumber: string;
  role: 'user' | 'provider' | 'admin';
  isVerified: boolean;
  profile?: UserProfile;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type UserRole = 'user' | 'provider' | 'admin';

export interface CreateUserDto {
  phoneNumber: string;
  role: UserRole;
  profile?: {
    name?: string;
    preferredLanguage?: 'vi' | 'en';
  };
}

export interface UpdateUserDto {
  profile?: {
    name?: string;
    preferredLanguage?: 'vi' | 'en';
  };
  isVerified?: boolean;
  lastLoginAt?: Date;
}

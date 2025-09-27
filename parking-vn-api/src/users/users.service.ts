import { Injectable, ConflictException, UnauthorizedException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import { User, UserDocument } from './schemas/user.schema';
import { RegisterUserDto, LoginUserDto } from './dto';

@Injectable()
export class UsersService {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
  ) {}

  async register(registerUserDto: RegisterUserDto): Promise<{ message: string; otpCode: string }> {
    const { phoneNumber, role, name, preferredLanguage } = registerUserDto;

    // Check if user already exists
    const existingUser = await this.userModel.findOne({ phoneNumber });
    if (existingUser) {
      throw new ConflictException('Phone number already registered');
    }

    // Generate 6-digit OTP
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Create user with profile and store OTP temporarily
    const user = new this.userModel({
      phoneNumber,
      role,
      profile: {
        name,
        preferredLanguage: preferredLanguage || 'vi',
      },
      authMethods: {
        phone: true,
        google: false,
      },
      // Store OTP temporarily for verification (expires in 5 minutes)
      tempOtp: {
        code: otpCode,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
      },
    });

    await user.save();

    // TODO: Send SMS OTP via Vietnamese SMS gateway
    this.logger.log(`Registration OTP for ${phoneNumber}: ${otpCode}`);

    return {
      message: 'Registration successful. Please verify with OTP sent to your phone.',
      otpCode, // TODO: Remove in production - only for testing
    };
  }

  async login(loginUserDto: LoginUserDto): Promise<{ accessToken: string; user: any }> {
    const { phoneNumber, otpCode } = loginUserDto;

    // Find user
    const user = await this.userModel.findOne({ phoneNumber });
    if (!user) {
      throw new UnauthorizedException('Invalid phone number or OTP');
    }

    // Verify OTP - check both stored OTP and test OTPs
    const testOtps = ['123456', '000000']; // Test OTPs for development
    let isValidOtp = false;

    // Check test OTPs first (convert both to string for comparison)
    if (testOtps.includes(otpCode.toString())) {
      isValidOtp = true;
    } 
    // Check stored OTP from registration
    else if (user.tempOtp && user.tempOtp.code === otpCode.toString()) {
      // Verify OTP hasn't expired
      if (user.tempOtp.expiresAt && user.tempOtp.expiresAt > new Date()) {
        isValidOtp = true;
        // Clear the temp OTP after successful verification
        user.tempOtp = undefined;
      } else {
        this.logger.warn(`Expired OTP attempt for ${phoneNumber}: ${otpCode}`);
        throw new UnauthorizedException('OTP has expired. Please register again.');
      }
    }

    if (!isValidOtp) {
      this.logger.warn(`Invalid OTP attempt for ${phoneNumber}: ${otpCode}`);
      throw new UnauthorizedException('Invalid phone number or OTP');
    }

    // Update verification status and last login
    user.isVerified = true;
    user.lastLoginAt = new Date();
    await user.save();

    // Generate JWT
    const payload = { 
      sub: user._id, 
      phoneNumber: user.phoneNumber, 
      role: user.role 
    };
    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: {
        id: user._id,
        phoneNumber: user.phoneNumber,
        role: user.role,
        isVerified: user.isVerified,
        profile: user.profile,
      },
    };
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id);
  }

  async findByPhone(phoneNumber: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ phoneNumber });
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email: email.toLowerCase() });
  }

  async findByGoogleId(googleId: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ googleId });
  }

  async createFromGoogle(googleData: {
    googleId: string;
    email: string | null;
    displayName: string | null;
    avatar: string | null;
    role: 'user' | 'provider' | 'admin';
  }): Promise<UserDocument> {
    const user = new this.userModel({
      googleId: googleData.googleId,
      email: googleData.email?.toLowerCase(),
      role: googleData.role,
      profile: {
        displayName: googleData.displayName,
        avatar: googleData.avatar,
        preferredLanguage: 'vi',
      },
      authMethods: {
        phone: false,
        google: true,
      },
      isVerified: true, // Google accounts are pre-verified
    });

    return user.save();
  }

  async linkGoogleAccount(userId: string, googleId: string): Promise<UserDocument> {
    const user = await this.userModel.findById(userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    user.googleId = googleId;
    user.authMethods.google = true;
    
    return user.save();
  }

  // Constitutional compliance: No location storage
  async getProfile(userId: string): Promise<any> {
    const user = await this.userModel.findById(userId, '-__v');
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      id: user._id,
      phoneNumber: user.phoneNumber,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      profile: user.profile,
      authMethods: user.authMethods,
      lastLoginAt: user.lastLoginAt,
      createdAt: (user as any).createdAt,
    };
  }
}
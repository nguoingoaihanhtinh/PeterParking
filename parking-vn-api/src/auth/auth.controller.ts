import { 
  Controller, 
  Post, 
  Body, 
  Get, 
  UseGuards, 
  Req, 
  Res 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';
import { UsersService } from '../users/users.service';
import { RegisterUserDto, LoginUserDto } from '../users/dto';
import { GoogleOAuthGuard } from './guards/google-oauth.guard';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Register with phone number (SMS OTP)' })
  @ApiResponse({ status: 201, description: 'Registration successful, OTP sent' })
  @ApiResponse({ status: 409, description: 'Phone number already registered' })
  async register(@Body() registerUserDto: RegisterUserDto) {
    return this.usersService.register(registerUserDto);
  }

  @Post('login')
  @ApiOperation({ summary: 'Login with phone number and OTP' })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Invalid phone number or OTP' })
  async login(@Body() loginUserDto: LoginUserDto) {
    return this.usersService.login(loginUserDto);
  }

  @Get('google')
  @UseGuards(GoogleOAuthGuard)
  @ApiOperation({ summary: 'Initiate Google OAuth login' })
  @ApiResponse({ status: 200, description: 'Redirects to Google OAuth' })
  async googleAuth(@Req() req: any) {
    // Initiates Google OAuth flow
    // The guard redirects to Google
  }

  @Get('google/callback')
  @UseGuards(GoogleOAuthGuard)
  @ApiOperation({ summary: 'Google OAuth callback' })
  @ApiResponse({ status: 200, description: 'Google OAuth successful' })
  async googleAuthRedirect(@Req() req: any, @Res() res: Response) {
    try {
      const { userId, email, role } = req.user;
      
      // Generate JWT for the authenticated user
      const payload = { 
        sub: userId, 
        email, 
        role,
        authMethod: 'google'
      };
      const accessToken = this.jwtService.sign(payload);
      
      // Get user profile
      const user = await this.usersService.getProfile(userId);
      
      // In production, you might want to redirect to your frontend with the token
      // For now, return JSON response
      res.json({
        message: 'Google authentication successful',
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          profile: user.profile,
          authMethods: user.authMethods,
        },
      });
    } catch (error) {
      res.status(401).json({
        message: 'Google authentication failed',
        error: error.message,
      });
    }
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh JWT token' })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  async refreshToken(@Body() body: { refreshToken: string }) {
    // TODO: Implement refresh token logic
    // This is a placeholder for future implementation
    return {
      message: 'Refresh token endpoint - to be implemented',
    };
  }
}
import { Controller, Post, Get, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { RegisterUserDto, LoginUserDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Authentication')
@Controller('auth')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  @ApiOperation({ 
    summary: 'Register new user',
    description: 'Register with Vietnamese phone number and receive SMS OTP' 
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Registration successful, OTP sent to phone',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        otpCode: { type: 'string', description: 'Temporary - for testing only' }
      }
    }
  })
  @ApiResponse({ status: 409, description: 'Phone number already registered' })
  async register(@Body() registerUserDto: RegisterUserDto) {
    return this.usersService.register(registerUserDto);
  }

  @Post('login')
  @ApiOperation({ 
    summary: 'Login with phone and OTP',
    description: 'Verify SMS OTP and receive JWT access token' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Login successful',
    schema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string' },
        user: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            phoneNumber: { type: 'string' },
            role: { type: 'string', enum: ['user', 'provider', 'admin'] },
            isVerified: { type: 'boolean' },
            profile: { type: 'object' }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 401, description: 'Invalid phone number or OTP' })
  async login(@Body() loginUserDto: LoginUserDto) {
    return this.usersService.login(loginUserDto);
  }

  @Get('profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Get user profile',
    description: 'Get current user profile information' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'User profile retrieved successfully' 
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfile(@Request() req) {
    return this.usersService.getProfile(req.user.sub);
  }
}
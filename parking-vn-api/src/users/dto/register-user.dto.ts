import { IsEnum, IsOptional, IsPhoneNumber, IsString, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterUserDto {
  @ApiProperty({
    description: 'Vietnamese phone number in E.164 format (+84xxxxxxxxx)',
    example: '+84901234567'
  })
  @IsPhoneNumber('VN', { message: 'Must be a valid Vietnamese phone number' })
  @Transform(({ value }) => value.replace(/\s+/g, '')) // Remove spaces
  phoneNumber: string;

  @ApiProperty({
    enum: ['user', 'provider', 'admin'],
    description: 'User role in the system'
  })
  @IsEnum(['user', 'provider', 'admin'])
  role: 'user' | 'provider' | 'admin';

  @ApiPropertyOptional({
    description: 'Optional user display name',
    maxLength: 100
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @ApiPropertyOptional({
    enum: ['vi', 'en'],
    description: 'Preferred language',
    default: 'vi'
  })
  @IsOptional()
  @IsEnum(['vi', 'en'])
  preferredLanguage?: 'vi' | 'en' = 'vi';
}
import { IsPhoneNumber, IsString, Length } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class LoginUserDto {
  @ApiProperty({
    description: 'Vietnamese phone number in E.164 format (+84xxxxxxxxx)',
    example: '+84901234567'
  })
  @IsPhoneNumber('VN', { message: 'Must be a valid Vietnamese phone number' })
  @Transform(({ value }) => value.replace(/\s+/g, '')) // Remove spaces
  phoneNumber: string;

  @ApiProperty({
    description: '6-digit SMS OTP code',
    example: '123456'
  })
  @IsString()
  @Length(6, 6, { message: 'OTP code must be exactly 6 digits' })
  otpCode: string;
}
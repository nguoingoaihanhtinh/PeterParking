import { Type } from 'class-transformer';
import { 
  IsString, 
  IsOptional, 
  IsNumber, 
  Min, 
  Max, 
  IsLatitude, 
  IsLongitude, 
  ValidateNested, 
  IsArray, 
  ArrayMinSize, 
  ArrayMaxSize,
  Matches,
  MaxLength
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class AddressDto {
  @ApiProperty({ description: 'Street address', example: '123 Nguyen Trai' })
  @IsString()
  @MaxLength(200)
  street: string;

  @ApiProperty({ description: 'District', example: 'District 1' })
  @IsString()
  @MaxLength(100)
  district: string;

  @ApiProperty({ description: 'City', example: 'Ho Chi Minh City' })
  @IsString()
  @MaxLength(100)
  city: string;
}

class PricingDto {
  @ApiProperty({ 
    description: 'Hourly rate in VND', 
    minimum: 1000, 
    maximum: 100000,
    example: 8000 
  })
  @IsNumber()
  @Min(1000)
  @Max(100000)
  hourlyRate: number;

  @ApiProperty({ 
    description: 'Reservation fee in VND', 
    minimum: 0, 
    maximum: 50000,
    example: 15000 
  })
  @IsNumber()
  @Min(0)
  @Max(50000)
  reservationFee: number;
}

class LayoutDto {
  @ApiProperty({ 
    description: 'Row identifiers (A-Z)', 
    example: ['A', 'B', 'C'] 
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @Matches(/^[A-Z]$/, { each: true, message: 'Row names must be single uppercase letters' })
  rows: string[];

  @ApiProperty({ 
    description: 'Number of columns per row', 
    minimum: 1, 
    maximum: 20,
    example: 10 
  })
  @IsNumber()
  @Min(1)
  @Max(20)
  columns: number;
}

class OperatingHoursDto {
  @ApiProperty({ description: 'Opening time (HH:MM)', example: '06:00' })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: 'Time must be in HH:MM format' })
  open: string;

  @ApiProperty({ description: 'Closing time (HH:MM)', example: '22:00' })
  @IsString()
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, { message: 'Time must be in HH:MM format' })
  close: string;
}

export class CreateLotDto {
  @ApiProperty({ description: 'Parking lot name', example: 'Times Square Parking' })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: 'Optional description', example: 'Covered parking with security' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ 
    description: 'Latitude (within Vietnam bounds)', 
    minimum: 8.183, 
    maximum: 23.393,
    example: 10.7756 
  })
  @IsLatitude()
  @Min(8.183)
  @Max(23.393)
  lat: number;

  @ApiProperty({ 
    description: 'Longitude (within Vietnam bounds)', 
    minimum: 102.144, 
    maximum: 109.469,
    example: 106.7019 
  })
  @IsLongitude()
  @Min(102.144)
  @Max(109.469)
  lng: number;

  @ApiProperty({ description: 'Physical address' })
  @ValidateNested()
  @Type(() => AddressDto)
  address: AddressDto;

  @ApiProperty({ description: 'Pricing configuration' })
  @ValidateNested()
  @Type(() => PricingDto)
  pricing: PricingDto;

  @ApiProperty({ description: 'Parking lot layout' })
  @ValidateNested()
  @Type(() => LayoutDto)
  layout: LayoutDto;

  @ApiProperty({ description: 'Operating hours' })
  @ValidateNested()
  @Type(() => OperatingHoursDto)
  operatingHours: OperatingHoursDto;

  @ApiPropertyOptional({ 
    description: 'Lot features', 
    example: ['covered', 'security', 'ev_charging'] 
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];
}
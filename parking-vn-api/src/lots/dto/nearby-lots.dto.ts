import { Type } from 'class-transformer';
import { IsLatitude, IsLongitude, IsOptional, IsInt, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class NearbyLotsDto {
  @ApiProperty({ 
    description: 'Latitude (within Vietnam bounds)', 
    minimum: 8.183, 
    maximum: 23.393,
    example: 10.7756 
  })
  @Type(() => Number)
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
  @Type(() => Number)
  @IsLongitude()
  @Min(102.144)
  @Max(109.469)
  lng: number;

  @ApiPropertyOptional({ 
    description: 'Search radius in meters', 
    minimum: 100, 
    maximum: 5000,
    default: 2000,
    example: 2000 
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(5000)
  radius?: number = 2000;

  @ApiPropertyOptional({ 
    description: 'Maximum price per hour in VND', 
    minimum: 1000,
    example: 15000 
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1000)
  maxPrice?: number;

  @ApiPropertyOptional({ 
    description: 'Minimum available spots required', 
    minimum: 1,
    example: 2 
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  minAvailable?: number;
}
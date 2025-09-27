import { IsEnum, IsOptional, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateSpotDto {
  @ApiPropertyOptional({ 
    enum: ['free', 'occupied', 'reserved', 'maintenance'],
    description: 'New spot status' 
  })
  @IsOptional()
  @IsEnum(['free', 'occupied', 'reserved', 'maintenance'])
  status?: 'free' | 'occupied' | 'reserved' | 'maintenance';

  @ApiPropertyOptional({ 
    description: 'Due time for current occupancy (ISO 8601)',
    example: '2024-01-15T16:00:00.000Z' 
  })
  @IsOptional()
  @IsDateString()
  dueTime?: string;

  @ApiPropertyOptional({ 
    enum: ['reservation', 'walk-in', 'maintenance'],
    description: 'Type of occupancy' 
  })
  @IsOptional()
  @IsEnum(['reservation', 'walk-in', 'maintenance'])
  occupancyType?: 'reservation' | 'walk-in' | 'maintenance';
}
import { Type } from 'class-transformer';
import { IsString, IsNumber, Min, Max, IsDateString, IsMongoId, Matches, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReservationDto {
  @ApiProperty({ 
    description: 'Parking lot MongoDB ObjectId',
    example: '60d21b4667d0d8992e610c85' 
  })
  @IsMongoId()
  lotId: string;

  @ApiProperty({ 
    description: 'Specific spot name to reserve',
    example: 'A3' 
  })
  @IsString()
  @Matches(/^[A-Z][0-9]{1,2}$/, { message: 'Spot name must be in format like A1, B3, C10' })
  spotName: string;

  @ApiProperty({ 
    description: 'Reservation start time (ISO 8601)',
    example: '2024-01-15T14:00:00.000Z' 
  })
  @IsDateString()
  startTime: string;

  @ApiProperty({ 
    description: 'Duration in minutes', 
    minimum: 15, 
    maximum: 480,
    example: 120 
  })
  @Type(() => Number)
  @IsNumber()
  @Min(15, { message: 'Minimum reservation is 15 minutes' })
  @Max(480, { message: 'Maximum reservation is 8 hours' })
  duration: number; // minutes

  @ApiPropertyOptional({ 
    description: 'Optional notes for the reservation',
    example: 'Need accessible spot' 
  })
  @IsOptional()
  @IsString()
  notes?: string;
}
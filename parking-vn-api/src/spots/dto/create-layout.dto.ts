import { IsArray, IsInt, Min, Max, ArrayMaxSize, IsString, Matches, ValidateNested } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateLayoutDto {
  @ApiProperty({
    description: 'Row identifiers (A-Z)',
    example: ['A', 'B', 'C'],
    maxLength: 10,
    type: [String]
  })
  @IsArray()
  @ArrayMaxSize(10, { message: 'Maximum 10 rows allowed' })
  @IsString({ each: true })
  @Matches(/^[A-Z]$/, { each: true, message: 'Row names must be single uppercase letters (A-Z)' })
  rows: string[];

  @ApiProperty({
    description: 'Number of columns (spots per row)',
    example: 12,
    minimum: 1,
    maximum: 20
  })
  @IsInt()
  @Min(1, { message: 'At least 1 column required' })
  @Max(20, { message: 'Maximum 20 columns allowed' })
  columns: number;
}

export class BulkSpotUpdateDto {
  @ApiProperty({
    description: 'List of spot updates',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        spotName: { type: 'string', example: 'A1' },
        status: { type: 'string', enum: ['free', 'occupied', 'maintenance'] },
        dueTime: { type: 'string', format: 'date-time', nullable: true }
      }
    }
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SpotUpdateItem)
  spots: SpotUpdateItem[];
}

class SpotUpdateItem {
  @IsString()
  @Matches(/^[A-Z][0-9]{1,2}$/, { message: 'Spot name must be in format A1, B3, etc.' })
  spotName: string;

  @IsString()
  @Matches(/^(free|occupied|maintenance)$/, { message: 'Status must be: free, occupied, or maintenance' })
  status: 'free' | 'occupied' | 'maintenance';

  @ApiProperty({
    description: 'Due time for occupied spots (optional)',
    type: 'string',
    format: 'date-time',
    required: false
  })
  dueTime?: Date;
}
import { 
  Controller, 
  Get, 
  Post, 
  Put,
  Patch, 
  Delete, 
  Body, 
  Param, 
  Query, 
  UseGuards, 
  Request,
  ValidationPipe,
  ParseIntPipe,
  BadRequestException
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { LotsService } from './lots.service';
import { SpotsService } from '../spots/spots.service';
import { CreateLotDto } from './dto';
import { UpdateSpotDto, CreateLayoutDto } from '../spots/dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { OwnershipGuard } from '../auth/ownership.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Provider - Parking Lot Management')
@Controller('provider/lots')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('provider')
@ApiBearerAuth()
export class ProviderLotsController {
  constructor(
    private readonly lotsService: LotsService,
    private readonly spotsService: SpotsService
  ) {}

  @Post()
  @ApiOperation({ 
    summary: 'Create a new parking lot',
    description: 'Create a new parking lot with defined layout. Automatically generates spots based on grid configuration.' 
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Parking lot created successfully',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Unique lot identifier' },
        name: { type: 'string', description: 'Lot name' },
        location: { type: 'object', description: 'GeoJSON Point' },
        address: { type: 'object', description: 'Full address' },
        pricing: { type: 'object', description: 'Pricing configuration' },
        layout: { type: 'object', description: 'Grid layout with rows and columns' },
        status: { type: 'string', enum: ['active', 'maintenance', 'suspended'] },
        isVerified: { type: 'boolean', description: 'Admin verification status' }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Invalid input data or coordinates outside Vietnam' })
  async createLot(
    @Body(ValidationPipe) createLotDto: CreateLotDto,
    @Request() req: any
  ) {
    return this.lotsService.create(createLotDto, req.user.sub);
  }

  @Get()
  @ApiOperation({ 
    summary: 'Get all lots owned by provider',
    description: 'Retrieve all parking lots owned by the authenticated provider with basic statistics' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'List of provider lots with statistics',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          address: { type: 'object' },
          layout: { type: 'object' },
          availability: { type: 'object', description: 'Real-time availability stats' },
          status: { type: 'string' },
          isVerified: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' }
        }
      }
    }
  })
  async getProviderLots(@Request() req: any) {
    return this.lotsService.findByProvider(req.user.sub);
  }

  @Get(':id')
  @UseGuards(OwnershipGuard)
  @ApiOperation({ 
    summary: 'Get provider lot details',
    description: 'Get detailed information about a specific lot owned by the provider' 
  })
  @ApiParam({ name: 'id', description: 'Parking lot ID' })
  @ApiResponse({ 
    status: 200, 
    description: 'Detailed lot information' 
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Can only access own lots' })
  @ApiResponse({ status: 404, description: 'Lot not found' })
  async getLotDetails(
    @Param('id') lotId: string,
    @Request() req: any
  ) {
    return this.lotsService.findOne(lotId);
  }

  @Get(':id/grid')
  @UseGuards(OwnershipGuard)
  @ApiOperation({ 
    summary: 'Get lot grid layout with real-time spot status',
    description: 'Get the complete grid layout with current status of all parking spots for provider dashboard' 
  })
  @ApiParam({ name: 'id', description: 'Parking lot ID' })
  @ApiResponse({ 
    status: 200, 
    description: 'Grid layout with spot status',
    schema: {
      type: 'object',
      properties: {
        lot: { type: 'object', description: 'Lot basic information' },
        layout: { type: 'object', description: 'Grid configuration' },
        grid: { 
          type: 'object', 
          description: 'Organized grid data by rows and columns',
          additionalProperties: {
            type: 'object',
            additionalProperties: {
              type: 'object',
              properties: {
                spotName: { type: 'string' },
                status: { type: 'string', enum: ['free', 'occupied', 'reserved', 'maintenance'] },
                occupancy: { type: 'object' },
                dueTime: { type: 'string', format: 'date-time', nullable: true }
              }
            }
          }
        },
        statistics: { type: 'object', description: 'Real-time availability statistics' }
      }
    }
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Can only access own lots' })
  @ApiResponse({ status: 404, description: 'Lot not found' })
  async getLotGrid(
    @Param('id') lotId: string,
    @Request() req: any
  ) {
    return this.lotsService.findWithGrid(lotId, req.user.sub);
  }

  @Put(':id/layout')
  @UseGuards(OwnershipGuard)
  @ApiOperation({ 
    summary: 'Update lot layout (DESTRUCTIVE)',
    description: 'Update the grid layout of a parking lot. WARNING: This will recreate all spots and cancel existing reservations.' 
  })
  @ApiParam({ name: 'id', description: 'Parking lot ID' })
  @ApiResponse({ 
    status: 200, 
    description: 'Layout updated successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        lot: { type: 'object' },
        spotsCreated: { type: 'number' },
        reservationsCancelled: { type: 'number' }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Invalid layout configuration' })
  @ApiResponse({ status: 403, description: 'Forbidden - Can only modify own lots' })
  @ApiResponse({ status: 404, description: 'Lot not found' })
  async updateLotLayout(
    @Param('id') lotId: string,
    @Body(ValidationPipe) layoutDto: CreateLayoutDto,
    @Request() req: any
  ) {
    return this.lotsService.updateLayout(lotId, layoutDto, req.user.sub);
  }

  @Patch(':id/spots/:spotName')
  @UseGuards(OwnershipGuard)
  @ApiOperation({ 
    summary: 'Update individual spot status',
    description: 'Update the status of a specific parking spot (e.g., mark as occupied for walk-in customers)' 
  })
  @ApiParam({ name: 'id', description: 'Parking lot ID' })
  @ApiParam({ name: 'spotName', description: 'Spot name (e.g., A1, B3)', example: 'A1' })
  @ApiResponse({ 
    status: 200, 
    description: 'Spot status updated successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        spot: { 
          type: 'object',
          properties: {
            spotName: { type: 'string' },
            status: { type: 'string' },
            occupancy: { type: 'object' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Invalid status transition or spot configuration' })
  @ApiResponse({ status: 403, description: 'Forbidden - Can only modify own lots' })
  @ApiResponse({ status: 404, description: 'Spot not found' })
  @ApiResponse({ status: 409, description: 'Conflict - Cannot modify spot with active reservation' })
  async updateSpotStatus(
    @Param('id') lotId: string,
    @Param('spotName') spotName: string,
    @Body(ValidationPipe) updateSpotDto: UpdateSpotDto,
    @Request() req: any
  ) {
    return this.spotsService.updateSpotStatus(
      lotId, 
      spotName, 
      updateSpotDto,
      req.user.sub
    );
  }

  @Patch(':id/spots/bulk')
  @UseGuards(OwnershipGuard)
  @ApiOperation({ 
    summary: 'Bulk update multiple spot statuses',
    description: 'Update status of multiple spots at once for efficient management (e.g., mark row A as occupied)' 
  })
  @ApiParam({ name: 'id', description: 'Parking lot ID' })
  @ApiResponse({ 
    status: 200, 
    description: 'Bulk update completed',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        updated: { type: 'number', description: 'Number of spots updated' },
        skipped: { type: 'number', description: 'Number of spots skipped due to reservations' },
        results: { 
          type: 'array',
          items: {
            type: 'object',
            properties: {
              spotName: { type: 'string' },
              status: { type: 'string' },
              updated: { type: 'boolean' },
              reason: { type: 'string' }
            }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Can only modify own lots' })
  @ApiResponse({ status: 404, description: 'Lot not found' })
  async bulkUpdateSpots(
    @Param('id') lotId: string,
    @Body(ValidationPipe) bulkUpdateDto: any, // TODO: Create proper DTO
    @Request() req: any
  ) {
    return this.spotsService.bulkUpdateSpots(lotId, bulkUpdateDto, req.user.sub);
  }

  @Get(':id/analytics')
  @UseGuards(OwnershipGuard)
  @ApiOperation({ 
    summary: 'Get lot analytics and statistics',
    description: 'Get comprehensive analytics for the parking lot including occupancy patterns, revenue, and utilization' 
  })
  @ApiParam({ name: 'id', description: 'Parking lot ID' })
  @ApiQuery({ name: 'period', enum: ['day', 'week', 'month'], required: false, description: 'Analytics period' })
  @ApiResponse({ 
    status: 200, 
    description: 'Lot analytics data',
    schema: {
      type: 'object',
      properties: {
        occupancy: { 
          type: 'object',
          properties: {
            current: { type: 'object' },
            average: { type: 'number' },
            peak: { type: 'object' },
            trends: { type: 'array' }
          }
        },
        revenue: { 
          type: 'object',
          properties: {
            total: { type: 'number' },
            reservations: { type: 'number' },
            walkIns: { type: 'number' }
          }
        },
        utilization: { 
          type: 'object',
          properties: {
            hourly: { type: 'array' },
            daily: { type: 'array' },
            weekly: { type: 'array' }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Can only access own lots' })
  @ApiResponse({ status: 404, description: 'Lot not found' })
  async getLotAnalytics(
    @Param('id') lotId: string,
    @Query('period') period: 'day' | 'week' | 'month' = 'week',
    @Request() req: any
  ) {
    return this.lotsService.getAnalytics(lotId, period, req.user.sub);
  }

  @Delete(':id')
  @UseGuards(OwnershipGuard)
  @ApiOperation({ 
    summary: 'Delete parking lot (DESTRUCTIVE)',
    description: 'Permanently delete a parking lot and all associated spots. Active reservations will be cancelled.' 
  })
  @ApiParam({ name: 'id', description: 'Parking lot ID' })
  @ApiResponse({ 
    status: 200, 
    description: 'Lot deleted successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        deletedLot: { type: 'string' },
        spotsDeleted: { type: 'number' },
        reservationsCancelled: { type: 'number' }
      }
    }
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Can only delete own lots' })
  @ApiResponse({ status: 404, description: 'Lot not found' })
  @ApiResponse({ status: 409, description: 'Conflict - Cannot delete lot with active reservations' })
  async deleteLot(
    @Param('id') lotId: string,
    @Query('force') force: boolean = false,
    @Request() req: any
  ) {
    return this.lotsService.delete(lotId, req.user.sub, force);
  }
}
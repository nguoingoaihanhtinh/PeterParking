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
  Request 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { LotsService } from './lots.service';
import { SpotsService } from '../spots/spots.service';
import { CreateLotDto, NearbyLotsDto } from './dto';
import { UpdateSpotDto } from '../spots/dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Parking Lots')
@Controller('lots')
export class LotsController {
  constructor(
    private readonly lotsService: LotsService,
    private readonly spotsService: SpotsService
  ) {}

  @Get('nearby')
  @ApiOperation({ 
    summary: 'Find nearby parking lots',
    description: 'Get parking lots near specified coordinates with real-time availability' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Nearby lots with availability information',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          distance: { type: 'number' },
          distanceKm: { type: 'number' },
          location: { type: 'object' },
          address: { type: 'object' },
          pricing: { type: 'object' },
          availability: {
            type: 'object',
            properties: {
              freeSpots: { type: 'number' },
              totalSpots: { type: 'number' },
              reservedSpots: { type: 'number' },
              occupiedSpots: { type: 'number' }
            }
          }
        }
      }
    }
  })
  async findNearby(@Query() nearbyDto: NearbyLotsDto) {
    return this.lotsService.findNearby(nearbyDto);
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Get parking lot details',
    description: 'Get detailed information about a specific parking lot including grid layout' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Parking lot details with grid layout' 
  })
  @ApiResponse({ status: 404, description: 'Parking lot not found' })
  async findOne(@Param('id') id: string) {
    return this.lotsService.findWithGrid(id);
  }

  @Get(':id/spots')
  @ApiOperation({ 
    summary: 'Get parking lot spots',
    description: 'Get all parking spots for a specific lot with their current status' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'List of parking spots with status',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          spotName: { type: 'string' },
          status: { type: 'string', enum: ['free', 'occupied', 'reserved', 'maintenance'] },
          position: { type: 'object' },
          occupancy: { type: 'object' }
        }
      }
    }
  })
  @ApiResponse({ status: 404, description: 'Parking lot not found' })
  async getLotSpots(@Param('id') lotId: string) {
    return this.spotsService.findLotSpots(lotId);
  }

  @Get(':id/spots/:spotName')
  @ApiOperation({ 
    summary: 'Get specific parking spot',
    description: 'Get details of a specific parking spot by name (e.g., A1, B3)' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Parking spot details' 
  })
  @ApiResponse({ status: 404, description: 'Spot not found' })
  async getSpotByName(
    @Param('id') lotId: string, 
    @Param('spotName') spotName: string
  ) {
    return this.spotsService.findSpotByName(lotId, spotName);
  }

  @Patch(':id/spots/:spotName')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('provider')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Update parking spot status (Provider only)',
    description: 'Update the status of a specific parking spot. Only the lot owner can update their spots.' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Spot status updated successfully' 
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Can only update own lots' })
  @ApiResponse({ status: 404, description: 'Spot not found' })
  @ApiResponse({ status: 409, description: 'Spot cannot be updated due to existing reservation' })
  async updateSpotStatus(
    @Param('id') lotId: string,
    @Param('spotName') spotName: string,
    @Body() updateSpotDto: UpdateSpotDto,
    @Request() req: any
  ) {
    return this.spotsService.updateSpotStatus(
      lotId, 
      spotName, 
      updateSpotDto, 
      req.user.sub
    );
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('provider')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Create parking lot (Provider only)',
    description: 'Create a new parking lot with layout. Automatically generates spots based on grid.' 
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Parking lot created successfully' 
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Provider role required' })
  @ApiResponse({ status: 400, description: 'Invalid coordinates or data' })
  async create(@Body() createLotDto: CreateLotDto, @Request() req) {
    return this.lotsService.create(createLotDto, req.user.sub);
  }

  @Get('provider/my-lots')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('provider')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Get provider\'s lots',
    description: 'Get all parking lots owned by the authenticated provider' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Provider\'s parking lots' 
  })
  async getProviderLots(@Request() req) {
    return this.lotsService.findProviderLots(req.user.sub);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('provider')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Update parking lot (Provider only)',
    description: 'Update parking lot details. Provider can only update their own lots.' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Parking lot updated successfully' 
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Can only update own lots' })
  @ApiResponse({ status: 404, description: 'Parking lot not found' })
  async update(@Param('id') id: string, @Body() updateData: any, @Request() req) {
    return this.lotsService.updateLot(id, updateData, req.user.sub);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('provider')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Delete parking lot (Provider only)',
    description: 'Delete parking lot and all its spots. Provider can only delete their own lots.' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Parking lot deleted successfully' 
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Can only delete own lots' })
  @ApiResponse({ status: 404, description: 'Parking lot not found' })
  async delete(@Param('id') id: string, @Request() req) {
    await this.lotsService.deleteLot(id, req.user.sub);
    return { message: 'Parking lot deleted successfully' };
  }
}
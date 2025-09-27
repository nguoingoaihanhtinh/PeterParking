import { 
  Controller, 
  Get, 
  Post, 
  Put, 
  Body, 
  Param, 
  Query, 
  UseGuards, 
  Request 
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { ReservationsService } from './reservations.service';
import { CreateReservationDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Reservations')
@Controller('reservations')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Post()
  @ApiOperation({ 
    summary: 'Reserve a parking spot',
    description: 'Reserve a specific spot by name (e.g., A3) for a specified duration' 
  })
  @ApiResponse({ 
    status: 201, 
    description: 'Reservation created successfully',
    schema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        spotName: { type: 'string', example: 'A3' },
        timing: { type: 'object' },
        pricing: { type: 'object' },
        status: { type: 'string', example: 'active' }
      }
    }
  })
  @ApiResponse({ status: 409, description: 'Spot not available' })
  @ApiResponse({ status: 404, description: 'Parking lot not found' })
  async create(@Body() createReservationDto: CreateReservationDto, @Request() req) {
    return this.reservationsService.create(createReservationDto, req.user.sub);
  }

  @Get()
  @ApiOperation({ 
    summary: 'Get user reservations',
    description: 'Get all reservations for the authenticated user' 
  })
  @ApiQuery({ 
    name: 'status', 
    required: false, 
    enum: ['active', 'completed', 'expired', 'cancelled', 'extended'],
    description: 'Filter by reservation status' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'User reservations retrieved successfully' 
  })
  async findUserReservations(@Request() req, @Query('status') status?: string) {
    return this.reservationsService.findUserReservations(req.user.sub, status);
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Get reservation details',
    description: 'Get detailed information about a specific reservation' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Reservation details retrieved successfully' 
  })
  @ApiResponse({ status: 404, description: 'Reservation not found' })
  async findOne(@Param('id') id: string, @Request() req) {
    return this.reservationsService.findOne(id, req.user.sub);
  }

  @Put(':id/cancel')
  @ApiOperation({ 
    summary: 'Cancel reservation',
    description: 'Cancel an active reservation (must be at least 15 minutes before start time)' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Reservation cancelled successfully' 
  })
  @ApiResponse({ status: 400, description: 'Cannot cancel reservation' })
  @ApiResponse({ status: 404, description: 'Reservation not found' })
  async cancel(@Param('id') id: string, @Request() req) {
    return this.reservationsService.cancelReservation(id, req.user.sub);
  }

  @Put(':id/extend')
  @ApiOperation({ 
    summary: 'Extend reservation',
    description: 'Extend an active reservation by additional minutes' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Reservation extended successfully' 
  })
  @ApiResponse({ status: 400, description: 'Cannot extend reservation' })
  async extend(
    @Param('id') id: string, 
    @Body('additionalMinutes') additionalMinutes: number,
    @Request() req
  ) {
    return this.reservationsService.extendReservation(id, req.user.sub, additionalMinutes);
  }

  @Put(':id/checkin')
  @ApiOperation({ 
    summary: 'Check in to reservation',
    description: 'Check in to confirm arrival (allowed 15 minutes before start time)' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Checked in successfully' 
  })
  @ApiResponse({ status: 400, description: 'Cannot check in' })
  async checkIn(@Param('id') id: string, @Request() req) {
    return this.reservationsService.checkInReservation(id, req.user.sub);
  }

  @Put(':id/checkout')
  @ApiOperation({ 
    summary: 'Check out of reservation',
    description: 'Check out to complete the reservation and free the spot' 
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Checked out successfully' 
  })
  @ApiResponse({ status: 400, description: 'Cannot check out' })
  async checkOut(@Param('id') id: string, @Request() req) {
    return this.reservationsService.checkOutReservation(id, req.user.sub);
  }
}
import {
  Controller,
  Get,
  Put,
  Patch,
  Param,
  Body,
  UseGuards,
  Request,
  HttpStatus,
} from '@nestjs/common';
import { 
  ApiTags, 
  ApiOperation, 
  ApiResponse, 
  ApiBearerAuth,
  ApiParam
} from '@nestjs/swagger';
import { SpotsService } from './spots.service';
import { UpdateSpotDto } from './dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Parking Spots')
@Controller('spots')
export class SpotsController {
  constructor(private readonly spotsService: SpotsService) {}

  @Get(':id')
  @ApiOperation({ 
    summary: 'Get parking spot details',
    description: 'Retrieve details of a specific parking spot by ID'
  })
  @ApiParam({ name: 'id', description: 'Spot ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Spot details retrieved successfully' 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Spot not found' 
  })
  async getSpotById(@Param('id') spotId: string) {
    // This would need to be implemented in the service
    // For now, return a placeholder response
    return { message: 'Spot details endpoint - to be implemented' };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('provider', 'admin')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Update parking spot status',
    description: 'Update the occupancy status of a parking spot. Only the lot owner can update their spots.'
  })
  @ApiParam({ name: 'id', description: 'Spot ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Spot status updated successfully' 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Spot not found' 
  })
  @ApiResponse({ 
    status: HttpStatus.FORBIDDEN, 
    description: 'Not authorized to update this spot' 
  })
  @ApiResponse({ 
    status: HttpStatus.CONFLICT, 
    description: 'Spot cannot be updated due to existing reservation' 
  })
  async updateSpotStatus(
    @Param('id') spotId: string,
    @Body() updateSpotDto: UpdateSpotDto,
    @Request() req: any
  ) {
    // For now, this is a simplified implementation
    // In a full implementation, we'd need to lookup the spot by ID first
    // to get the lotId and spotName, then call the service
    
    return { 
      message: 'Direct spot update by ID - implementation needed',
      spotId,
      updates: updateSpotDto,
      providerId: req.user.sub
    };
  }
}
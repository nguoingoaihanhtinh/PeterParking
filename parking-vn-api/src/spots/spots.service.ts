import { Injectable, NotFoundException, ForbiddenException, ConflictException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ParkingSpot, ParkingSpotDocument } from './schemas/parking-spot.schema';
import { ParkingLot, ParkingLotDocument } from '../lots/schemas/parking-lot.schema';
import { UpdateSpotDto } from './dto';

@Injectable()
export class SpotsService {
  constructor(
    @InjectModel(ParkingSpot.name) private spotModel: Model<ParkingSpotDocument>,
    @InjectModel(ParkingLot.name) private lotModel: Model<ParkingLotDocument>,
  ) {}

  async findLotSpots(lotId: string): Promise<ParkingSpotDocument[]> {
    return this.spotModel.find({ lotId }).sort({ spotName: 1 });
  }

  async findSpotByName(lotId: string, spotName: string): Promise<ParkingSpotDocument> {
    const spot = await this.spotModel.findOne({ lotId, spotName });
    if (!spot) {
      throw new NotFoundException(`Spot ${spotName} not found in this lot`);
    }
    return spot;
  }

  async updateSpotStatus(
    lotId: string, 
    spotName: string, 
    updateDto: UpdateSpotDto, 
    providerId: string
  ): Promise<ParkingSpotDocument | null> {
    // Verify lot ownership
    const lot = await this.lotModel.findById(lotId);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }

    if (lot.providerId.toString() !== providerId) {
      throw new ForbiddenException('You can only update spots in your own lots');
    }

    // Find the spot
    const spot = await this.spotModel.findOne({ lotId, spotName });
    if (!spot) {
      throw new NotFoundException(`Spot ${spotName} not found`);
    }

    // Check for conflicts with reservations
    if (updateDto.status === 'occupied' && spot.status === 'reserved' && spot.currentReservation) {
      throw new ConflictException(`Spot ${spotName} is reserved and cannot be marked as occupied manually`);
    }

    // Update spot status
    const updates: any = {};
    
    if (updateDto.status) {
      updates.status = updateDto.status;
      
      if (updateDto.status === 'free') {
        updates.occupancy = {
          isOccupied: false,
          occupancyType: 'walk-in',
        };
        updates.$unset = { currentReservation: 1 };
      } else if (updateDto.status === 'occupied') {
        updates.occupancy = {
          isOccupied: true,
          occupiedAt: new Date(),
          dueTime: updateDto.dueTime ? new Date(updateDto.dueTime) : undefined,
          occupancyType: updateDto.occupancyType || 'walk-in',
        };
      } else if (updateDto.status === 'maintenance') {
        updates.occupancy = {
          isOccupied: true,
          occupiedAt: new Date(),
          occupancyType: 'maintenance',
        };
        updates.$unset = { currentReservation: 1 };
      }
    }

    return this.spotModel.findOneAndUpdate(
      { lotId, spotName },
      updates,
      { new: true }
    );
  }

  async getSpotAvailability(lotId: string): Promise<any> {
    const spots = await this.spotModel.find({ lotId });
    
    const availability = {
      totalSpots: spots.length,
      freeSpots: spots.filter(s => s.status === 'free').length,
      occupiedSpots: spots.filter(s => s.status === 'occupied').length,
      reservedSpots: spots.filter(s => s.status === 'reserved').length,
      maintenanceSpots: spots.filter(s => s.status === 'maintenance').length,
      occupancyRate: 0,
    };

    if (availability.totalSpots > 0) {
      availability.occupancyRate = Math.round(
        ((availability.occupiedSpots + availability.reservedSpots) / availability.totalSpots) * 100
      );
    }

    return availability;
  }

  // Constitutional compliance: Atomic spot reservation
  async reserveSpot(
    lotId: string, 
    spotName: string, 
    reservationData: any
  ): Promise<ParkingSpotDocument> {
    const spot = await this.spotModel.findOneAndUpdate(
      { 
        lotId, 
        spotName, 
        status: 'free' // Only reserve if currently free
      },
      {
        status: 'reserved',
        occupancy: {
          isOccupied: true,
          occupiedAt: new Date(),
          dueTime: reservationData.dueTime,
          occupancyType: 'reservation',
        },
        currentReservation: {
          reservationId: reservationData.reservationId,
          userId: reservationData.userId,
          expiresAt: reservationData.dueTime,
        },
      },
      { new: true }
    );

    if (!spot) {
      throw new ConflictException(`Spot ${spotName} is not available for reservation`);
    }

    return spot;
  }

  async releaseSpot(lotId: string, spotName: string): Promise<ParkingSpotDocument | null> {
    return this.spotModel.findOneAndUpdate(
      { lotId, spotName },
      {
        status: 'free',
        occupancy: {
          isOccupied: false,
          occupancyType: 'walk-in',
        },
        $unset: { currentReservation: 1 },
      },
      { new: true }
    );
  }

  async bulkUpdateSpots(lotId: string, bulkUpdateDto: any, providerId: string): Promise<any> {
    // Verify lot ownership
    const lot = await this.lotModel.findById(lotId);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }

    if (lot.providerId.toString() !== providerId) {
      throw new ForbiddenException('You can only update your own parking lots');
    }

    const results: any[] = [];
    let updated = 0;
    let skipped = 0;

    for (const spotUpdate of bulkUpdateDto.spots) {
      try {
        const spot = await this.spotModel.findOne({
          lotId,
          spotName: spotUpdate.spotName
        });

        if (!spot) {
          results.push({
            spotName: spotUpdate.spotName,
            status: 'not_found',
            updated: false,
            reason: 'Spot not found'
          });
          skipped++;
          continue;
        }

        // Check if spot has active reservation
        if (spot.status === 'reserved' && spotUpdate.status !== 'reserved') {
          results.push({
            spotName: spotUpdate.spotName,
            status: spot.status,
            updated: false,
            reason: 'Cannot modify spot with active reservation'
          });
          skipped++;
          continue;
        }

        // Update spot
        const updateData: any = {
          status: spotUpdate.status,
        };

        if (spotUpdate.status === 'occupied' && spotUpdate.dueTime) {
          updateData.occupancy = {
            isOccupied: true,
            occupiedAt: new Date(),
            dueTime: new Date(spotUpdate.dueTime),
            occupancyType: 'walk-in',
          };
        } else if (spotUpdate.status === 'free') {
          updateData.occupancy = {
            isOccupied: false,
            occupancyType: 'walk-in',
          };
          updateData.$unset = { currentReservation: 1 };
        }

        await this.spotModel.findByIdAndUpdate(spot._id, updateData);

        results.push({
          spotName: spotUpdate.spotName,
          status: spotUpdate.status,
          updated: true,
          reason: 'Success'
        });
        updated++;

      } catch (error) {
        results.push({
          spotName: spotUpdate.spotName,
          status: 'error',
          updated: false,
          reason: error.message
        });
        skipped++;
      }
    }

    return {
      message: `Bulk update completed: ${updated} updated, ${skipped} skipped`,
      updated,
      skipped,
      results
    };
  }
}
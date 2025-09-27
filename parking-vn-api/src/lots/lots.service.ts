import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Connection } from 'mongoose';
import { ParkingLot, ParkingLotDocument } from './schemas/parking-lot.schema';
import { ParkingSpot, ParkingSpotDocument } from '../spots/schemas/parking-spot.schema';
import { CreateLotDto, NearbyLotsDto } from './dto';

@Injectable()
export class LotsService {
  constructor(
    @InjectModel(ParkingLot.name) private lotModel: Model<ParkingLotDocument>,
    @InjectModel(ParkingSpot.name) private spotModel: Model<ParkingSpotDocument>,
    @InjectConnection() private connection: Connection,
  ) {}

  async create(createLotDto: CreateLotDto, providerId: string): Promise<ParkingLotDocument> {
    const { lat, lng, address, pricing, layout, operatingHours, features, ...lotData } = createLotDto;

    // Validate Vietnam coordinates
    if (lat < 8.183 || lat > 23.393 || lng < 102.144 || lng > 109.469) {
      throw new BadRequestException('Coordinates must be within Vietnam bounds');
    }

    // Create transaction for atomic lot + spots creation
    const session = await this.connection.startSession();
    
    try {
      return await session.withTransaction(async () => {
        // Create parking lot
        const lot = new this.lotModel({
          ...lotData,
          location: {
            type: 'Point',
            coordinates: [lng, lat], // MongoDB uses [lng, lat]
          },
          address: {
            ...address,
            coordinates: [lng, lat],
          },
          providerId,
          pricing,
          layout: {
            ...layout,
            totalSpots: layout.rows.length * layout.columns,
          },
          operatingHours,
          metadata: {
            features: features || [],
          },
          status: 'active',
          isVerified: false, // Admin must verify
        });

        const savedLot = await lot.save({ session });

        // Auto-generate parking spots based on layout
        const spots: any[] = [];
        for (const row of layout.rows) {
          for (let col = 1; col <= layout.columns; col++) {
            const spotName = `${row}${col}`;
            spots.push({
              lotId: savedLot._id,
              spotName,
              position: { row, column: col },
              status: 'free',
              occupancy: {
                isOccupied: false,
                occupancyType: 'walk-in',
              },
              metadata: { spotType: 'standard' },
            });
          }
        }

        await this.spotModel.insertMany(spots, { session });

        return savedLot;
      });
    } finally {
      await session.endSession();
    }
  }

  async findNearby(nearbyDto: NearbyLotsDto): Promise<any[]> {
    const { lat, lng, radius = 2000, maxPrice, minAvailable } = nearbyDto;

    // Build aggregation pipeline for geospatial query with availability
    const pipeline: any[] = [
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [lng, lat] },
          distanceField: 'distance',
          maxDistance: radius,
          spherical: true,
          query: { 
            status: 'active', 
            isVerified: true 
          },
        },
      },
      {
        $lookup: {
          from: 'parkingspots',
          localField: '_id',
          foreignField: 'lotId',
          as: 'spots',
        },
      },
      {
        $addFields: {
          availability: {
            freeSpots: {
              $size: {
                $filter: {
                  input: '$spots',
                  cond: { $eq: ['$$this.status', 'free'] },
                },
              },
            },
            totalSpots: { $size: '$spots' },
            reservedSpots: {
              $size: {
                $filter: {
                  input: '$spots',
                  cond: { $eq: ['$$this.status', 'reserved'] },
                },
              },
            },
            occupiedSpots: {
              $size: {
                $filter: {
                  input: '$spots',
                  cond: { $eq: ['$$this.status', 'occupied'] },
                },
              },
            },
          },
          distanceKm: { $round: [{ $divide: ['$distance', 1000] }, 2] },
        },
      },
    ];

    // Add price filter if specified
    if (maxPrice) {
      pipeline.push({ $match: { 'pricing.hourlyRate': { $lte: maxPrice } } });
    }

    // Add minimum availability filter
    if (minAvailable) {
      pipeline.push({ $match: { 'availability.freeSpots': { $gte: minAvailable } } });
    }

    // Clean up response
    pipeline.push({
      $project: {
        spots: 0, // Don't return individual spots in list view
        __v: 0,
        providerId: 0, // Constitutional compliance
      },
    });

    pipeline.push({ $sort: { distance: 1 } });
    pipeline.push({ $limit: 20 }); // Limit results for performance

    return this.lotModel.aggregate(pipeline);
  }

  async findOne(id: string): Promise<ParkingLotDocument> {
    const lot = await this.lotModel.findById(id);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }
    return lot;
  }

  async findWithGrid(id: string, userId?: string): Promise<any> {
    const lot = await this.lotModel.findById(id);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }

    // Get all spots for this lot
    const spots = await this.spotModel.find({ lotId: id }).sort({ spotName: 1 });

    // Organize spots into grid format
    const grid = {};
    spots.forEach(spot => {
      if (!grid[spot.position.row]) {
        grid[spot.position.row] = {};
      }
      grid[spot.position.row][spot.position.column] = {
        spotName: spot.spotName,
        status: spot.status,
        occupancy: spot.occupancy,
        metadata: spot.metadata,
        // Constitutional compliance: only show due time, not user details
        dueTime: spot.currentReservation?.expiresAt,
      };
    });

    return {
      ...lot.toJSON(),
      grid,
      availability: {
        freeSpots: spots.filter(s => s.status === 'free').length,
        totalSpots: spots.length,
        reservedSpots: spots.filter(s => s.status === 'reserved').length,
        occupiedSpots: spots.filter(s => s.status === 'occupied').length,
      },
    };
  }

  async findProviderLots(providerId: string): Promise<ParkingLotDocument[]> {
    return this.lotModel.find({ providerId }).sort({ createdAt: -1 });
  }

  async updateLot(id: string, updateData: any, providerId: string): Promise<ParkingLotDocument | null> {
    const lot = await this.lotModel.findById(id);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }

    // Constitutional compliance: Provider autonomy
    if (lot.providerId.toString() !== providerId) {
      throw new ForbiddenException('You can only update your own parking lots');
    }

    return this.lotModel.findByIdAndUpdate(id, updateData, { new: true });
  }

  async deleteLot(id: string, providerId: string): Promise<void> {
    const lot = await this.lotModel.findById(id);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }

    if (lot.providerId.toString() !== providerId) {
      throw new ForbiddenException('You can only delete your own parking lots');
    }

    const session = await this.connection.startSession();
    try {
      await session.withTransaction(async () => {
        // Delete all spots first
        await this.spotModel.deleteMany({ lotId: id }, { session });
        // Delete the lot
        await this.lotModel.findByIdAndDelete(id, { session });
      });
    } finally {
      await session.endSession();
    }
  }

  // Provider-specific methods
  async findByProvider(providerId: string): Promise<any[]> {
    const pipeline: any[] = [
      { $match: { providerId: providerId } },
      {
        $lookup: {
          from: 'parkingspots',
          localField: '_id',
          foreignField: 'lotId',
          as: 'spots',
        },
      },
      {
        $addFields: {
          availability: {
            freeSpots: {
              $size: {
                $filter: {
                  input: '$spots',
                  cond: { $eq: ['$$this.status', 'free'] },
                },
              },
            },
            totalSpots: { $size: '$spots' },
            reservedSpots: {
              $size: {
                $filter: {
                  input: '$spots',
                  cond: { $eq: ['$$this.status', 'reserved'] },
                },
              },
            },
            occupiedSpots: {
              $size: {
                $filter: {
                  input: '$spots',
                  cond: { $eq: ['$$this.status', 'occupied'] },
                },
              },
            },
          },
        },
      },
      {
        $project: {
          spots: 0, // Don't return individual spots in list view
          __v: 0,
        },
      },
      { $sort: { createdAt: -1 } },
    ];

    return this.lotModel.aggregate(pipeline);
  }

  async updateLayout(lotId: string, layoutDto: any, providerId: string): Promise<any> {
    const lot = await this.lotModel.findById(lotId);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }

    // Constitutional compliance: Provider autonomy
    if (lot.providerId.toString() !== providerId) {
      throw new ForbiddenException('You can only update your own parking lots');
    }

    const session = await this.connection.startSession();
    
    try {
      return await session.withTransaction(async () => {
        // Get existing reservations count for reporting
        const existingReservations = await this.spotModel.countDocuments({
          lotId,
          status: 'reserved'
        });

        // Delete all existing spots
        await this.spotModel.deleteMany({ lotId }, { session });

        // Update lot layout
        const updatedLot = await this.lotModel.findByIdAndUpdate(
          lotId,
          {
            layout: {
              rows: layoutDto.rows,
              columns: layoutDto.columns,
              totalSpots: layoutDto.rows.length * layoutDto.columns,
            },
          },
          { new: true, session }
        );

        // Generate new spots
        const spots: any[] = [];
        for (const row of layoutDto.rows) {
          for (let col = 1; col <= layoutDto.columns; col++) {
            const spotName = `${row}${col}`;
            spots.push({
              lotId: lotId,
              spotName,
              position: { row, column: col },
              status: 'free',
              occupancy: {
                isOccupied: false,
                occupancyType: 'walk-in',
              },
              metadata: { spotType: 'standard' },
            });
          }
        }

        await this.spotModel.insertMany(spots, { session });

        return {
          message: 'Layout updated successfully',
          lot: updatedLot,
          spotsCreated: spots.length,
          reservationsCancelled: existingReservations,
        };
      });
    } finally {
      await session.endSession();
    }
  }

  async delete(lotId: string, providerId: string, force: boolean = false): Promise<any> {
    const lot = await this.lotModel.findById(lotId);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }

    // Constitutional compliance: Provider autonomy
    if (lot.providerId.toString() !== providerId) {
      throw new ForbiddenException('You can only delete your own parking lots');
    }

    // Check for active reservations
    const activeReservations = await this.spotModel.countDocuments({
      lotId,
      status: { $in: ['reserved', 'occupied'] }
    });

    if (activeReservations > 0 && !force) {
      throw new BadRequestException(
        `Cannot delete lot with ${activeReservations} active reservations. Use force=true to override.`
      );
    }

    const session = await this.connection.startSession();
    
    try {
      return await session.withTransaction(async () => {
        // Count spots for reporting
        const spotsCount = await this.spotModel.countDocuments({ lotId });

        // Delete all spots
        await this.spotModel.deleteMany({ lotId }, { session });

        // Delete the lot
        await this.lotModel.findByIdAndDelete(lotId, { session });

        return {
          message: 'Parking lot deleted successfully',
          deletedLot: lotId,
          spotsDeleted: spotsCount,
          reservationsCancelled: activeReservations,
        };
      });
    } finally {
      await session.endSession();
    }
  }

  async getAnalytics(lotId: string, period: string, providerId: string): Promise<any> {
    const lot = await this.lotModel.findById(lotId);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }

    // Constitutional compliance: Provider autonomy
    if (lot.providerId.toString() !== providerId) {
      throw new ForbiddenException('You can only access analytics for your own parking lots');
    }

    // Calculate date range based on period
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case 'day':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // Get current occupancy
    const spots = await this.spotModel.find({ lotId });
    const currentOccupancy = {
      freeSpots: spots.filter(s => s.status === 'free').length,
      totalSpots: spots.length,
      reservedSpots: spots.filter(s => s.status === 'reserved').length,
      occupiedSpots: spots.filter(s => s.status === 'occupied').length,
      occupancyRate: spots.length > 0 ? 
        (spots.filter(s => s.status !== 'free').length / spots.length) * 100 : 0
    };

    // TODO: Implement detailed analytics from reservations collection
    // This would require aggregation pipelines on the reservations collection
    // For now, return basic current status

    return {
      occupancy: {
        current: currentOccupancy,
        average: currentOccupancy.occupancyRate, // Placeholder
        peak: { time: now.toISOString(), rate: currentOccupancy.occupancyRate },
        trends: [] // Placeholder for time-series data
      },
      revenue: {
        total: 0, // Would calculate from completed reservations
        reservations: 0,
        walkIns: 0
      },
      utilization: {
        hourly: [],
        daily: [],
        weekly: []
      }
    };
  }
}
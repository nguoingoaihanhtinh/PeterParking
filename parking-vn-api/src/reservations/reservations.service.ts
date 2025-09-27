import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Connection } from 'mongoose';
import { Reservation, ReservationDocument } from './schemas/reservation.schema';
import { ParkingLot, ParkingLotDocument } from '../lots/schemas/parking-lot.schema';
import { SpotsService } from '../spots/spots.service';
import { CreateReservationDto } from './dto';

@Injectable()
export class ReservationsService {
  constructor(
    @InjectModel(Reservation.name) private reservationModel: Model<ReservationDocument>,
    @InjectModel(ParkingLot.name) private lotModel: Model<ParkingLotDocument>,
    private spotsService: SpotsService,
    @InjectConnection() private connection: Connection,
  ) {}

  async create(createReservationDto: CreateReservationDto, userId: string): Promise<ReservationDocument> {
    const { lotId, spotName, startTime, duration, notes } = createReservationDto;

    // Verify lot exists and is active
    const lot = await this.lotModel.findById(lotId);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }

    if (lot.status !== 'active' || !lot.isVerified) {
      throw new BadRequestException('Parking lot is not available for reservations');
    }

    // Find the specific spot
    const spot = await this.spotsService.findSpotByName(lotId, spotName);

    // Calculate timing
    const reservedAt = new Date();
    const startDateTime = new Date(startTime);
    const dueTime = new Date(startDateTime.getTime() + duration * 60 * 1000);

    // Validate start time (not in the past, reasonable future limit)
    if (startDateTime < reservedAt) {
      throw new BadRequestException('Start time cannot be in the past');
    }

    const maxAdvanceHours = 24;
    if (startDateTime > new Date(reservedAt.getTime() + maxAdvanceHours * 60 * 60 * 1000)) {
      throw new BadRequestException(`Reservations can only be made up to ${maxAdvanceHours} hours in advance`);
    }

    // Create atomic transaction for reservation + spot update
    const session = await this.connection.startSession();
    
    try {
      return await session.withTransaction(async () => {
        // Create reservation first
        const reservation = new this.reservationModel({
          userId,
          lotId,
          spotId: spot._id,
          spotName,
          timing: {
            reservedAt,
            startTime: startDateTime,
            dueTime,
            duration,
          },
          pricing: {
            reservationFee: lot.pricing.reservationFee,
            hourlyRate: lot.pricing.hourlyRate,
            totalAmount: 0, // Will be calculated by pre-save middleware
            currency: 'VND',
          },
          status: 'active',
          payment: {
            method: 'future_integration', // TODO: VNPay/MoMo integration
          },
        });

        const savedReservation = await reservation.save({ session });

        // Atomically reserve the spot
        await this.spotsService.reserveSpot(lotId, spotName, {
          reservationId: savedReservation._id,
          userId,
          dueTime,
        });

        return savedReservation;
      });
    } catch (error) {
      if (error.message.includes('not available for reservation')) {
        throw new ConflictException(`Spot ${spotName} is already reserved or occupied`);
      }
      throw error;
    } finally {
      await session.endSession();
    }
  }

  async findUserReservations(userId: string, status?: string): Promise<ReservationDocument[]> {
    const query: any = { userId };
    if (status) {
      query.status = status;
    }

    return this.reservationModel
      .find(query)
      .populate('lotId', 'name address pricing operatingHours')
      .sort({ createdAt: -1 })
      .limit(50);
  }

  async findOne(id: string, userId: string): Promise<ReservationDocument> {
    const reservation = await this.reservationModel
      .findOne({ _id: id, userId })
      .populate('lotId', 'name address pricing operatingHours');

    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }

    return reservation;
  }

  async cancelReservation(id: string, userId: string): Promise<ReservationDocument> {
    const reservation = await this.reservationModel.findOne({ _id: id, userId });
    
    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }

    if (reservation.status !== 'active') {
      throw new BadRequestException('Only active reservations can be cancelled');
    }

    // Check if cancellation is allowed (e.g., not too close to start time)
    const now = new Date();
    const startTime = reservation.timing.startTime;
    const minCancelTime = 15; // minutes before start

    if (startTime.getTime() - now.getTime() < minCancelTime * 60 * 1000) {
      throw new BadRequestException(`Cancellation must be at least ${minCancelTime} minutes before start time`);
    }

    const session = await this.connection.startSession();
    
    try {
      return await session.withTransaction(async () => {
        // Update reservation status
        reservation.status = 'cancelled';
        const cancelledReservation = await reservation.save({ session });

        // Release the spot
        await this.spotsService.releaseSpot(reservation.lotId.toString(), reservation.spotName);

        return cancelledReservation;
      });
    } finally {
      await session.endSession();
    }
  }

  async extendReservation(id: string, userId: string, additionalMinutes: number): Promise<ReservationDocument> {
    const reservation = await this.reservationModel.findOne({ _id: id, userId });
    
    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }

    if (reservation.status !== 'active') {
      throw new BadRequestException('Only active reservations can be extended');
    }

    // Validate extension
    if (additionalMinutes < 15 || additionalMinutes > 240) {
      throw new BadRequestException('Extension must be between 15 minutes and 4 hours');
    }

    const lot = await this.lotModel.findById(reservation.lotId);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }
    const newDueTime = new Date(reservation.timing.dueTime.getTime() + additionalMinutes * 60 * 1000);
    const additionalCost = Math.ceil(additionalMinutes / 60) * lot.pricing.hourlyRate;

    // Add extension record
    reservation.extensions.push({
      extendedAt: new Date(),
      additionalTime: additionalMinutes,
      additionalCost,
      newDueTime,
    });

    // Update timing
    reservation.timing.dueTime = newDueTime;
    reservation.timing.duration += additionalMinutes;
    reservation.status = 'extended';

    return reservation.save();
  }

  async checkInReservation(id: string, userId: string): Promise<ReservationDocument> {
    const reservation = await this.reservationModel.findOne({ _id: id, userId });
    
    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }

    if (reservation.status !== 'active') {
      throw new BadRequestException('Reservation is not active');
    }

    const now = new Date();
    
    // Allow check-in 15 minutes before start time
    const earliestCheckIn = new Date(reservation.timing.startTime.getTime() - 15 * 60 * 1000);
    if (now < earliestCheckIn) {
      throw new BadRequestException('Check-in is only allowed 15 minutes before start time');
    }

    // Check if too late
    if (now > reservation.timing.dueTime) {
      throw new BadRequestException('Reservation has expired');
    }

    reservation.usage = {
      checkedInAt: now,
    };

    return reservation.save();
  }

  async checkOutReservation(id: string, userId: string): Promise<ReservationDocument> {
    const reservation = await this.reservationModel.findOne({ _id: id, userId });
    
    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }

    if (!reservation.usage?.checkedInAt) {
      throw new BadRequestException('Must check in before checking out');
    }

    if (reservation.usage.checkedOutAt) {
      throw new BadRequestException('Already checked out');
    }

    const now = new Date();
    const actualDuration = Math.ceil((now.getTime() - reservation.usage.checkedInAt.getTime()) / (60 * 1000));

    const session = await this.connection.startSession();
    
    try {
      return await session.withTransaction(async () => {
        // Update reservation
        if (!reservation.usage) {
          reservation.usage = { checkedInAt: new Date() };
        }
        reservation.usage.checkedOutAt = now;
        reservation.usage.actualDuration = actualDuration;
        reservation.status = 'completed';

        const completedReservation = await reservation.save({ session });

        // Release the spot
        await this.spotsService.releaseSpot(reservation.lotId.toString(), reservation.spotName);

        return completedReservation;
      });
    } finally {
      await session.endSession();
    }
  }
}
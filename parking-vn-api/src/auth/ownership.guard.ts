import { Injectable, CanActivate, ExecutionContext, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ParkingLot, ParkingLotDocument } from '../lots/schemas/parking-lot.schema';

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(
    @InjectModel(ParkingLot.name) private lotModel: Model<ParkingLotDocument>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const lotId = request.params.id;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    if (!lotId) {
      throw new ForbiddenException('Lot ID required');
    }

    // Find the parking lot
    const lot = await this.lotModel.findById(lotId);
    if (!lot) {
      throw new NotFoundException('Parking lot not found');
    }

    // Check ownership - only providers can own lots
    if (user.role !== 'provider') {
      throw new ForbiddenException('Only providers can manage parking lots');
    }

    // Check if user owns this lot
    if (lot.providerId.toString() !== user.sub) {
      throw new ForbiddenException('You can only access your own parking lots');
    }

    return true;
  }
}
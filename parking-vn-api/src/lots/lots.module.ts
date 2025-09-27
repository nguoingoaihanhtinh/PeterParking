import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LotsController } from './lots.controller';
import { ProviderLotsController } from './provider-lots.controller';
import { LotsService } from './lots.service';
import { SpotsService } from '../spots/spots.service';
import { ParkingLot, ParkingLotSchema } from './schemas/parking-lot.schema';
import { ParkingSpot, ParkingSpotSchema } from '../spots/schemas/parking-spot.schema';
import { OwnershipGuard } from '../auth/ownership.guard';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ParkingLot.name, schema: ParkingLotSchema },
      { name: ParkingSpot.name, schema: ParkingSpotSchema },
    ]),
    forwardRef(() => UsersModule), // Avoid circular dependency
  ],
  controllers: [LotsController, ProviderLotsController],
  providers: [LotsService, SpotsService, OwnershipGuard],
  exports: [LotsService, SpotsService, OwnershipGuard],
})
export class LotsModule {}
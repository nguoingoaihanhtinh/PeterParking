import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SpotsService } from './spots.service';
import { ParkingSpot, ParkingSpotSchema } from './schemas/parking-spot.schema';
import { ParkingLot, ParkingLotSchema } from '../lots/schemas/parking-lot.schema';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ParkingSpot.name, schema: ParkingSpotSchema },
      { name: ParkingLot.name, schema: ParkingLotSchema },
    ]),
    forwardRef(() => UsersModule),
  ],
  providers: [SpotsService],
  exports: [SpotsService],
})
export class SpotsModule {}
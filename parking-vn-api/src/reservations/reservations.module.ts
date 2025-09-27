import { Module, forwardRef } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ReservationsController } from './reservations.controller';
import { ReservationsService } from './reservations.service';
import { Reservation, ReservationSchema } from './schemas/reservation.schema';
import { ParkingLot, ParkingLotSchema } from '../lots/schemas/parking-lot.schema';
import { UsersModule } from '../users/users.module';
import { SpotsModule } from '../spots/spots.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Reservation.name, schema: ReservationSchema },
      { name: ParkingLot.name, schema: ParkingLotSchema },
    ]),
    forwardRef(() => UsersModule),
    SpotsModule,
  ],
  controllers: [ReservationsController],
  providers: [ReservationsService],
  exports: [ReservationsService],
})
export class ReservationsModule {}
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type ParkingSpotDocument = ParkingSpot & Document;

@Schema({ 
  timestamps: true,
  collection: 'parkingspots'
})
export class ParkingSpot {
  @Prop({ 
    type: MongooseSchema.Types.ObjectId, 
    ref: 'ParkingLot', 
    required: true,
    index: true
  })
  lotId: MongooseSchema.Types.ObjectId;

  @Prop({ 
    required: true,
    match: /^[A-Z][0-9]{1,2}$/, // A1, B3, C10 format
    index: true
  })
  spotName: string;

  @Prop({
    type: {
      row: { type: String, required: true, match: /^[A-Z]$/ },
      column: { type: Number, required: true, min: 1, max: 20 }
    },
    _id: false
  })
  position: {
    row: string; // 'A'
    column: number; // 1
  };

  @Prop({ 
    enum: ['free', 'occupied', 'reserved', 'maintenance'],
    default: 'free',
    index: true
  })
  status: 'free' | 'occupied' | 'reserved' | 'maintenance';

  @Prop({
    type: {
      isOccupied: { type: Boolean, default: false },
      occupiedAt: Date,
      dueTime: { type: Date, index: true }, // CRITICAL: for cleanup jobs
      occupancyType: { 
        type: String, 
        enum: ['reservation', 'walk-in', 'maintenance'],
        default: 'walk-in'
      }
    },
    _id: false
  })
  occupancy: {
    isOccupied: boolean;
    occupiedAt?: Date;
    dueTime?: Date; // When current occupancy expires
    occupancyType: 'reservation' | 'walk-in' | 'maintenance';
  };

  @Prop({
    type: {
      reservationId: { 
        type: MongooseSchema.Types.ObjectId, 
        ref: 'Reservation',
        index: true, // Sparse index for quick reservation lookups
        sparse: true
      },
      userId: { 
        type: MongooseSchema.Types.ObjectId, 
        ref: 'User'
      },
      expiresAt: Date
    },
    _id: false
  })
  currentReservation?: {
    reservationId: MongooseSchema.Types.ObjectId;
    userId: MongooseSchema.Types.ObjectId;
    expiresAt: Date;
  };

  @Prop({
    type: {
      spotType: { 
        type: String, 
        enum: ['standard', 'compact', 'disabled', 'ev_charging'],
        default: 'standard'
      },
      notes: String
    },
    _id: false
  })
  metadata?: {
    spotType: 'standard' | 'compact' | 'disabled' | 'ev_charging';
    notes?: string;
  };
}

export const ParkingSpotSchema = SchemaFactory.createForClass(ParkingSpot);

// CRITICAL: Compound unique index for spot identification
ParkingSpotSchema.index({ lotId: 1, spotName: 1 }, { unique: true });
ParkingSpotSchema.index({ lotId: 1, status: 1 });
ParkingSpotSchema.index({ 'currentReservation.reservationId': 1 }, { sparse: true });
ParkingSpotSchema.index({ 'occupancy.dueTime': 1 }, { sparse: true });

// Virtual for constitutional compliance
ParkingSpotSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

ParkingSpotSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete (ret as any)._id;
    delete (ret as any).__v;
    return ret;
  }
});

// Pre-save middleware for data consistency
ParkingSpotSchema.pre('save', function() {
  // Ensure occupancy status matches spot status
  if (this.status === 'free') {
    this.occupancy.isOccupied = false;
    this.occupancy.occupiedAt = undefined;
    this.occupancy.dueTime = undefined;
    this.currentReservation = undefined;
  } else if (this.status === 'occupied' || this.status === 'reserved') {
    this.occupancy.isOccupied = true;
    if (!this.occupancy.occupiedAt) {
      this.occupancy.occupiedAt = new Date();
    }
  }
});

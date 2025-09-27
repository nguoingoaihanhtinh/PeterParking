import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type ReservationDocument = Reservation & Document;

@Schema({ 
  timestamps: true,
  collection: 'reservations'
})
export class Reservation {
  @Prop({ 
    type: MongooseSchema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  })
  userId: MongooseSchema.Types.ObjectId;

  @Prop({ 
    type: MongooseSchema.Types.ObjectId, 
    ref: 'ParkingLot', 
    required: true,
    index: true
  })
  lotId: MongooseSchema.Types.ObjectId;

  @Prop({ 
    type: MongooseSchema.Types.ObjectId, 
    ref: 'ParkingSpot', 
    required: true,
    index: true
  })
  spotId: MongooseSchema.Types.ObjectId;

  @Prop({ 
    required: true,
    match: /^[A-Z][0-9]{1,2}$/ // A1, B3 format
  })
  spotName: string; // Denormalized for quick access

  @Prop({
    type: {
      reservedAt: { type: Date, required: true, default: Date.now },
      startTime: { type: Date, required: true },
      dueTime: { type: Date, required: true, index: true }, // CRITICAL: for cleanup
      duration: { type: Number, required: true, min: 15, max: 480 } // Minutes
    },
    _id: false
  })
  timing: {
    reservedAt: Date;
    startTime: Date;
    dueTime: Date;
    duration: number; // Minutes
  };

  @Prop({
    type: {
      reservationFee: { type: Number, required: true, min: 0 },
      hourlyRate: { type: Number, required: true, min: 1000 },
      totalAmount: { type: Number, required: true, min: 0 },
      currency: { type: String, default: 'VND', enum: ['VND'] }
    },
    _id: false
  })
  pricing: {
    reservationFee: number; // VND flat fee
    hourlyRate: number; // VND rate at booking time
    totalAmount: number; // VND total paid
    currency: 'VND';
  };

  @Prop({ 
    enum: ['active', 'completed', 'expired', 'cancelled', 'extended'],
    default: 'active',
    index: true
  })
  status: 'active' | 'completed' | 'expired' | 'cancelled' | 'extended';

  @Prop({
    type: {
      method: { type: String, default: 'future_integration' },
      transactionId: String,
      paidAt: Date,
      refundedAt: Date
    },
    _id: false
  })
  payment?: {
    method: string; // Future: VNPay, MoMo integration
    transactionId?: string;
    paidAt?: Date;
    refundedAt?: Date;
  };

  @Prop({
    type: {
      checkedInAt: Date,
      checkedOutAt: Date,
      actualDuration: Number // Minutes actually used
    },
    _id: false
  })
  usage?: {
    checkedInAt?: Date;
    checkedOutAt?: Date;
    actualDuration?: number;
  };

  @Prop([{
    extendedAt: { type: Date, required: true },
    additionalTime: { type: Number, required: true, min: 15 },
    additionalCost: { type: Number, required: true, min: 0 },
    newDueTime: { type: Date, required: true }
  }])
  extensions: Array<{
    extendedAt: Date;
    additionalTime: number; // Minutes
    additionalCost: number; // VND
    newDueTime: Date;
  }>;
}

export const ReservationSchema = SchemaFactory.createForClass(Reservation);

// CRITICAL: Indexes for efficient queries
ReservationSchema.index({ userId: 1, status: 1, createdAt: -1 });
ReservationSchema.index({ lotId: 1, status: 1 });
ReservationSchema.index({ spotId: 1, status: 1 });
ReservationSchema.index({ 'timing.dueTime': 1, status: 1 });
ReservationSchema.index({ status: 1, createdAt: -1 });

// Virtual for constitutional compliance
ReservationSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

ReservationSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete (ret as any)._id;
    delete (ret as any).__v;
    return ret;
  }
});

// Pre-save middleware for pricing calculation
ReservationSchema.pre('save', function() {
  if (this.isNew || this.isModified('timing.duration') || this.isModified('pricing.reservationFee')) {
    // Calculate total based on reservation fee + (duration/60 * hourlyRate)
    const hours = this.timing.duration / 60;
    const hourlyCharge = Math.ceil(hours) * this.pricing.hourlyRate;
    this.pricing.totalAmount = this.pricing.reservationFee + hourlyCharge;
  }
});

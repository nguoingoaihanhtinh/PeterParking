import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type ParkingLotDocument = ParkingLot & Document;

@Schema({ 
  timestamps: true,
  collection: 'parkinglots'
})
export class ParkingLot {
  @Prop({ required: true, maxlength: 100 })
  name: string;

  @Prop({ maxlength: 500 })
  description?: string;

  @Prop({
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number],
      required: true
    }
  })
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat] format for MongoDB
  };

  @Prop({
    type: {
      street: { type: String, required: true },
      district: { type: String, required: true },
      city: { type: String, required: true },
      coordinates: [Number] // For address geocoding
    },
    _id: false
  })
  address: {
    street: string;
    district: string;  
    city: string;
    coordinates?: [number, number];
  };

  @Prop({ 
    type: MongooseSchema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true
  })
  providerId: MongooseSchema.Types.ObjectId;

  @Prop({
    type: {
      hourlyRate: { 
        type: Number, 
        required: true, 
        min: 1000, 
        max: 100000 // VND limits
      },
      reservationFee: { 
        type: Number, 
        required: true, 
        min: 0, 
        max: 50000 // VND limits
      },
      currency: { 
        type: String, 
        default: 'VND',
        enum: ['VND']
      }
    },
    _id: false
  })
  pricing: {
    hourlyRate: number; // VND per hour
    reservationFee: number; // VND flat fee
    currency: 'VND';
  };

  @Prop({
    type: {
      rows: { type: [String], required: true, maxlength: 10 },
      columns: { type: Number, required: true, min: 1, max: 20 },
      totalSpots: { type: Number, required: true }
    },
    _id: false
  })
  layout: {
    rows: string[]; // ['A', 'B', 'C']
    columns: number; // 10
    totalSpots: number; // Calculated: rows.length * columns
  };

  @Prop({ 
    enum: ['active', 'maintenance', 'suspended'],
    default: 'active',
    index: true
  })
  status: 'active' | 'maintenance' | 'suspended';

  @Prop({
    type: {
      open: { type: String, required: true, match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/ },
      close: { type: String, required: true, match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/ },
      timezone: { type: String, default: 'Asia/Ho_Chi_Minh' }
    },
    _id: false
  })
  operatingHours: {
    open: string; // '06:00'
    close: string; // '22:00'  
    timezone: string;
  };

  @Prop({ 
    default: false,
    index: true
  })
  isVerified: boolean; // Admin verification

  @Prop({
    type: {
      features: [String], // ['covered', 'security', 'ev_charging']
      capacity: Number,
      notes: String
    },
    _id: false
  })
  metadata?: {
    features?: string[];
    capacity?: number;
    notes?: string;
  };
}

export const ParkingLotSchema = SchemaFactory.createForClass(ParkingLot);

// CRITICAL: Geospatial index for Vietnam parking queries
ParkingLotSchema.index({ location: '2dsphere' });
ParkingLotSchema.index({ providerId: 1, status: 1 });
ParkingLotSchema.index({ isVerified: 1, status: 1 });
ParkingLotSchema.index({ 'address.city': 1, 'address.district': 1 });

// Virtual for constitutional compliance
ParkingLotSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

ParkingLotSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete (ret as any)._id;
    delete (ret as any).__v;
    return ret;
  }
});

// Pre-save middleware to calculate totalSpots
ParkingLotSchema.pre('save', function() {
  if (this.layout && this.layout.rows && this.layout.columns) {
    this.layout.totalSpots = this.layout.rows.length * this.layout.columns;
  }
});

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ 
  timestamps: true,
  collection: 'users'
})
export class User {
  @Prop({ 
    unique: true,
    sparse: true, // Allow null values for Google-only users
    match: /^\+84[0-9]{9,10}$/, // Vietnam E.164 format validation
    index: true
  })
  phoneNumber?: string;

  @Prop({ 
    unique: true,
    sparse: true, // Allow null values for phone-only users
    lowercase: true,
    index: true
  })
  email?: string;

  @Prop({
    unique: true,
    sparse: true,
    index: true
  })
  googleId?: string;

  @Prop({ 
    required: true,
    enum: ['user', 'provider', 'admin'],
    index: true
  })
  role: 'user' | 'provider' | 'admin';

  @Prop({ 
    default: false,
    index: true
  })
  isVerified: boolean;

  @Prop({
    type: {
      name: { type: String, maxlength: 100 },
      displayName: { type: String, maxlength: 100 }, // For Google users
      avatar: { type: String }, // Google profile picture URL
      preferredLanguage: { 
        type: String, 
        enum: ['vi', 'en'], 
        default: 'vi' 
      }
    },
    _id: false
  })
  profile?: {
    name?: string;
    displayName?: string;
    avatar?: string;
    preferredLanguage: 'vi' | 'en';
  };

  @Prop({
    type: {
      phone: { type: Boolean, default: false },
      google: { type: Boolean, default: false }
    },
    _id: false
  })
  authMethods: {
    phone: boolean;
    google: boolean;
  };

  @Prop({
    type: {
      code: { type: String },
      expiresAt: { type: Date }
    },
    _id: false
  })
  tempOtp?: {
    code: string;
    expiresAt: Date;
  };

  @Prop()
  lastLoginAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);

// Compound indexes for efficient queries
UserSchema.index({ role: 1, isVerified: 1 });
UserSchema.index({ email: 1, googleId: 1 }, { sparse: true });
UserSchema.index({ createdAt: 1 });

// Virtual for constitutional compliance - no location storage
UserSchema.virtual('id').get(function() {
  return this._id.toHexString();
});

UserSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete (ret as any)._id;
    delete (ret as any).__v;
    delete (ret as any).googleId; // Never expose Google ID
    // Constitutional compliance: never expose sensitive data
    if (ret.phoneNumber) {
      ret.phoneNumber = ret.phoneNumber.replace(/(\+84)(\d{6})(\d{3,4})/, '$1******$3');
    }
    return ret;
  }
});

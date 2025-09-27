# GitHub Copilot Instructions: Mobile Parking Availability System

**Project**: ParkingVN - Real-time parking availability system for Vietnam
**Framework**: NestJS with TypeScript, MongoDB, WebSocket real-time updates
**Target**: Vietnam market with constitutional compliance requirements

## Project Architecture Overview

### Core Technologies
- **Backend**: NestJS (modular TypeScript framework)
- **Database**: MongoDB with Mongoose ODM, geospatial 2dsphere indexing
- **Authentication**: Phone number + SMS OTP, JWT with role-based guards
- **Real-time**: WebSocket Gateway for live spot updates
- **Geolocation**: MongoDB $geoNear queries for proximity search
- **Testing**: Jest for unit tests, Supertest for integration tests

### Key Design Patterns
- **Repository Pattern**: Mongoose models with service layer abstraction
- **Guard Pattern**: JWT, Role, and Ownership guards for security
- **DTO Pattern**: Class-validator for request/response validation
- **Module Pattern**: Feature-based NestJS modules (auth, lots, reservations, admin)
- **Event-Driven**: WebSocket events for real-time status propagation

## Constitutional Compliance Requirements

### Privacy Protection (NON-NEGOTIABLE)
```typescript
// ✅ CORRECT: Ephemeral location data
async findNearbyLots(lat: number, lng: number) {
  // Use coordinates for query, don't store in user profile
  return this.lotRepository.findNearLocation(lat, lng);
}

// ❌ INCORRECT: Storing location data
async findNearbyLots(userId: string, lat: number, lng: number) {
  await this.userService.updateLocation(userId, lat, lng); // VIOLATION
  return this.lotRepository.findNearLocation(lat, lng);
}
```

### Provider Autonomy
```typescript
// ✅ CORRECT: Provider controls their data
@UseGuards(JwtAuthGuard, OwnershipGuard)
async updateLotPricing(@Param('lotId') lotId: string, @Body() pricing: UpdatePricingDto) {
  // OwnershipGuard ensures provider owns this lot
  return this.lotService.updatePricing(lotId, pricing);
}

// ❌ INCORRECT: Platform overriding provider settings
async adjustMarketPricing() {
  // Platform cannot modify provider pricing
  await this.lotService.bulkUpdatePricing(marketRates); // VIOLATION
}
```

### Data Accuracy
```typescript
// ✅ CORRECT: Atomic spot reservation
async createReservation(createReservationDto: CreateReservationDto) {
  return this.connection.transaction(async (session) => {
    // Atomic update prevents double-booking
    const spot = await this.spotModel.findOneAndUpdate(
      { _id: spotId, status: 'free' },
      { status: 'reserved', currentReservation: reservationData },
      { session, new: true }
    );
    if (!spot) throw new ConflictException('Spot not available');
    
    return this.reservationModel.create([reservationData], { session });
  });
}
```

## Coding Standards and Patterns

### NestJS Module Structure
```typescript
// Feature module organization
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ParkingLot.name, schema: ParkingLotSchema },
      { name: ParkingSpot.name, schema: ParkingSpotSchema }
    ]),
    forwardRef(() => ReservationModule) // Avoid circular dependencies
  ],
  controllers: [LotController, ProviderLotController],
  providers: [LotService, SpotService, LotRepository],
  exports: [LotService] // Export for other modules
})
export class LotModule {}
```

### MongoDB Schema Definitions
```typescript
// Use Mongoose decorators with proper indexing
@Schema({ timestamps: true })
export class ParkingLot {
  @Prop({ required: true, maxlength: 100 })
  name: string;

  @Prop({
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number],
      required: true,
      index: '2dsphere' // Geospatial index
    }
  })
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true })
  providerId: MongooseSchema.Types.ObjectId;

  @Prop({
    rows: [String],
    columns: { type: Number, min: 1, max: 20 }
  })
  layout: {
    rows: string[];
    columns: number;
  };
}

// Compound index for efficient spot queries
ParkingSpotSchema.index({ lotId: 1, spotName: 1 }, { unique: true });
```

### Authentication & Authorization Guards
```typescript
// JWT Guard with role validation
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;

    const { user } = context.switchToHttp().getRequest();
    return requiredRoles.some((role) => user.role === role);
  }
}

// Ownership Guard for provider resources
@Injectable()
export class OwnershipGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const { user, params } = request;
    
    if (user.role !== 'provider') return false;
    
    const lot = await this.lotService.findOne(params.lotId);
    return lot?.providerId.toString() === user.id;
  }
}
```

### DTO Validation with Vietnam-specific Rules
```typescript
// Request validation with Vietnamese phone format
export class RegisterUserDto {
  @IsPhoneNumber('VN') // Vietnam phone validation
  @Transform(({ value }) => value.replace(/\s+/g, '')) // Remove spaces
  phoneNumber: string;

  @IsEnum(['user', 'provider', 'admin'])
  role: UserRole;

  @IsOptional()
  @IsEnum(['vi', 'en'])
  preferredLanguage?: 'vi' | 'en' = 'vi'; // Default Vietnamese
}

// Location validation within Vietnam bounds
export class NearbyLotsDto {
  @IsLatitude()
  @Min(8.183) @Max(23.393) // Vietnam latitude bounds
  lat: number;

  @IsLongitude()
  @Min(102.144) @Max(109.469) // Vietnam longitude bounds
  lng: number;

  @IsOptional()
  @IsInt() @Min(100) @Max(5000)
  radius?: number = 2000; // Default 2km radius
}
```

### Geospatial Query Patterns
```typescript
// Efficient geospatial aggregation with lot details
async findNearbyWithAvailability(lat: number, lng: number, radius: number = 2000) {
  return this.parkingLotModel.aggregate([
    {
      $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distance',
        maxDistance: radius,
        spherical: true,
        query: { status: 'active', isVerified: true }
      }
    },
    {
      $lookup: {
        from: 'parkingspots',
        localField: '_id',
        foreignField: 'lotId',
        as: 'spots'
      }
    },
    {
      $addFields: {
        availability: {
          freeSpots: {
            $size: { $filter: { input: '$spots', cond: { $eq: ['$$this.status', 'free'] } } }
          },
          totalSpots: { $size: '$spots' },
          occupancyRate: {
            $divide: [
              { $size: { $filter: { input: '$spots', cond: { $ne: ['$$this.status', 'free'] } } } },
              { $size: '$spots' }
            ]
          }
        }
      }
    },
    { $project: { spots: 0 } } // Don't return individual spots in list view
  ]);
}
```

### WebSocket Implementation
```typescript
// WebSocket Gateway with room-based subscriptions
@WebSocketGateway({
  namespace: 'user',
  cors: { origin: process.env.CORS_ORIGINS?.split(',') }
})
export class UserGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token;
      const user = await this.authService.verifyToken(token);
      client.data.user = user;
    } catch (error) {
      client.disconnect();
    }
  }

  @SubscribeMessage('subscribe-lot')
  async handleSubscribeLot(client: Socket, payload: { lotId: string }) {
    await client.join(`lot:${payload.lotId}`);
    return { status: 'subscribed', lotId: payload.lotId };
  }

  // Emit to specific lot subscribers
  async notifySpotUpdate(lotId: string, spotData: any) {
    this.server.to(`lot:${lotId}`).emit('spot-updated', {
      lotId,
      ...spotData,
      timestamp: new Date().toISOString()
    });
  }
}
```

### Error Handling and Validation
```typescript
// Custom exception filters for API consistency
@Injectable()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const status = exception.getStatus();

    const errorResponse = {
      success: false,
      error: exception.name.replace('Exception', '').toUpperCase(),
      message: exception.message,
      timestamp: new Date().toISOString(),
      path: request.url,
      ...(process.env.NODE_ENV === 'development' && { stack: exception.stack })
    };

    response.status(status).json(errorResponse);
  }
}

// Business logic validation
async validateReservationConstraints(spotId: string, duration: number, startTime: Date) {
  // Constitutional requirement: prevent double-booking
  const existingReservation = await this.reservationModel.findOne({
    spotId,
    status: 'active',
    'timing.dueTime': { $gt: startTime }
  });
  
  if (existingReservation) {
    throw new ConflictException('Spot already reserved for this time period');
  }

  // Business rule: max 8 hours per reservation
  if (duration > 480) {
    throw new BadRequestException('Maximum reservation duration is 8 hours');
  }
}
```

### Testing Patterns
```typescript
// Integration test with MongoDB Memory Server
describe('LotService', () => {
  let service: LotService;
  let module: TestingModule;
  let mongoConnection: Connection;

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        MongooseModule.forRootAsync({
          useFactory: async () => ({
            uri: await MongoMemoryServer.create().then(server => server.getUri()),
          }),
        }),
        MongooseModule.forFeature([
          { name: ParkingLot.name, schema: ParkingLotSchema }
        ])
      ],
      providers: [LotService]
    }).compile();

    service = module.get<LotService>(LotService);
    mongoConnection = module.get<Connection>(getConnectionToken());
  });

  it('should find nearby lots within radius', async () => {
    // Create test lot at known coordinates
    const testLot = await service.create({
      name: 'Test Lot',
      location: { type: 'Point', coordinates: [106.7009, 10.7769] }, // HCMC center
      // ... other required fields
    });

    const nearbyLots = await service.findNearby(10.7769, 106.7009, 1000);
    
    expect(nearbyLots).toHaveLength(1);
    expect(nearbyLots[0].id).toBe(testLot.id);
    expect(nearbyLots[0].distance).toBeLessThan(1000);
  });
});
```

## Vietnam-Specific Implementation Notes

### SMS OTP Integration
```typescript
// SMS service with Vietnamese provider
@Injectable()
export class SmsService {
  async sendOTP(phoneNumber: string, otpCode: string): Promise<boolean> {
    // Use Vietnam SMS gateway (Viettel, VNPT, or Twilio)
    const message = `ParkingVN: Mã xác thực của bạn là ${otpCode}. Có hiệu lực trong 5 phút.`;
    
    try {
      const response = await this.httpService.post(process.env.SMS_GATEWAY_URL, {
        to: phoneNumber,
        message,
        sender: process.env.SMS_GATEWAY_SENDER_ID
      }, {
        headers: {
          'Authorization': `Bearer ${process.env.SMS_GATEWAY_API_KEY}`
        }
      }).toPromise();
      
      return response.status === 200;
    } catch (error) {
      this.logger.error(`SMS sending failed: ${error.message}`, error.stack);
      return false;
    }
  }
}
```

### Vietnamese Address Geocoding
```typescript
// Geocoding service for Vietnamese addresses
async geocodeVietnameseAddress(address: AddressDto): Promise<[number, number]> {
  const fullAddress = `${address.street}, ${address.district}, ${address.city}, Vietnam`;
  
  try {
    const response = await this.httpService.get('https://maps.googleapis.com/maps/api/geocode/json', {
      params: {
        address: fullAddress,
        region: 'vn', // Bias to Vietnam
        key: process.env.GOOGLE_MAPS_API_KEY
      }
    }).toPromise();

    const result = response.data.results[0];
    if (!result) throw new Error('Address not found');

    const { lat, lng } = result.geometry.location;
    
    // Validate coordinates are within Vietnam
    if (lat < 8.183 || lat > 23.393 || lng < 102.144 || lng > 109.469) {
      throw new BadRequestException('Address must be within Vietnam');
    }

    return [lng, lat]; // MongoDB expects [lng, lat] format
  } catch (error) {
    throw new BadRequestException(`Geocoding failed: ${error.message}`);
  }
}
```

## Performance and Scaling Considerations

### Database Optimization
```typescript
// Optimized queries with proper indexing
@Injectable()
export class LotRepository {
  // Use aggregation pipeline for complex queries
  async findNearbyWithFilters(filters: NearbyFiltersDto) {
    const pipeline = [
      {
        $geoNear: {
          near: { type: 'Point', coordinates: [filters.lng, filters.lat] },
          distanceField: 'distance',
          maxDistance: filters.radius,
          spherical: true
        }
      }
    ];

    // Add conditional filters
    if (filters.maxPrice) {
      pipeline.push({ $match: { 'pricing.hourlyRate': { $lte: filters.maxPrice } } });
    }

    if (filters.minAvailable) {
      pipeline.push({
        $lookup: {
          from: 'parkingspots',
          let: { lotId: '$_id' },
          pipeline: [
            { $match: { $expr: { $and: [{ $eq: ['$lotId', '$$lotId'] }, { $eq: ['$status', 'free'] }] } } },
            { $count: 'freeSpots' }
          ],
          as: 'availability'
        }
      });
      pipeline.push({
        $match: { 'availability.0.freeSpots': { $gte: filters.minAvailable } }
      });
    }

    return this.parkingLotModel.aggregate(pipeline);
  }
}
```

### Caching Strategy
```typescript
// Redis caching for frequent queries
@Injectable()
export class CacheService {
  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  // Cache geospatial queries with geohash keys
  async getCachedNearbyLots(lat: number, lng: number, radius: number) {
    const geohash = this.generateGeohash(lat, lng, 6); // 6-char precision ~1.2km
    const cacheKey = `nearby:${geohash}:${radius}`;
    
    let lots = await this.cacheManager.get(cacheKey);
    if (!lots) {
      lots = await this.lotService.findNearby(lat, lng, radius);
      await this.cacheManager.set(cacheKey, lots, 60); // 60 second TTL
    }
    
    return lots;
  }

  // Invalidate cache on spot status changes
  async invalidateLotCache(lotId: string) {
    const lot = await this.lotService.findOne(lotId);
    const geohash = this.generateGeohash(lot.location.coordinates[1], lot.location.coordinates[0], 6);
    
    // Clear all cached queries that might include this lot
    const keys = await this.cacheManager.store.keys(`nearby:${geohash}*`);
    await Promise.all(keys.map(key => this.cacheManager.del(key)));
  }
}
```

## When to Follow These Patterns

1. **Always use constitutional compliance checks** before implementing features
2. **Use geospatial queries** for location-based operations
3. **Implement atomic transactions** for reservation operations
4. **Apply proper guards** for role-based access control
5. **Cache frequently accessed data** with appropriate TTL
6. **Validate Vietnamese-specific data** (phone numbers, addresses)
7. **Use WebSocket events** for real-time updates
8. **Structure modules by feature** not by technical layer
9. **Write integration tests** for critical user flows
10. **Handle errors consistently** with custom exception filters

Remember: This system must comply with Vietnam's data protection laws and maintain provider autonomy while ensuring data accuracy. All location data must be ephemeral, and providers must retain full control over their lot configurations and pricing.
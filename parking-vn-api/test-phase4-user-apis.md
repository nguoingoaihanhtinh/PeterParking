# Phase 4: User-Facing APIs Testing Guide

## Overview
Phase 4 implements the core user-facing APIs for the ParkingVN mobile application. These APIs enable users to:
- Find nearby parking lots with real-time availability
- View detailed lot information with interactive spot grids
- Reserve specific parking spots
- Manage their reservations (cancel, extend, check-in/out)

## API Endpoints Tested

### 1. Find Nearby Parking Lots
**GET /lots/nearby?lat={lat}&lng={lng}&radius={radius}&maxPrice={price}&minAvailable={count}**

### 2. Get Lot Details with Grid
**GET /lots/{lotId}**

### 3. Get Lot Spots
**GET /lots/{lotId}/spots**

### 4. Get Specific Spot
**GET /lots/{lotId}/spots/{spotName}**

### 5. Create Reservation
**POST /reservations**

### 6. Get User Reservations
**GET /reservations**

### 7. Manage Reservations
- **PUT /reservations/{id}/cancel**
- **PUT /reservations/{id}/extend**
- **PUT /reservations/{id}/checkin**
- **PUT /reservations/{id}/checkout**

## Test Scenarios

### Scenario 1: User Searches for Nearby Parking (Ho Chi Minh City)
```bash
# Search near Ben Thanh Market, HCMC
curl -X GET "http://localhost:3000/lots/nearby?lat=10.7756&lng=106.7019&radius=2000&maxPrice=20000&minAvailable=2"
```

**Expected Response:**
- Array of nearby parking lots
- Each lot includes: name, distance, availability, pricing
- Only lots with at least 2 free spots and max 20,000 VND/hour
- Results sorted by distance

### Scenario 2: User Views Specific Lot Details
```bash
# Get details of a specific lot (replace with actual lot ID)
curl -X GET "http://localhost:3000/lots/{lotId}"
```

**Expected Response:**
- Complete lot information
- Interactive grid layout showing all spots
- Real-time availability count
- Pricing information
- Operating hours

### Scenario 3: User Reserves a Parking Spot
```bash
# First, user needs to login and get JWT token
curl -X POST "http://localhost:3000/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+84987654321",
    "role": "user"
  }'

# Then login with OTP (check server logs for OTP)
curl -X POST "http://localhost:3000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+84987654321",
    "otpCode": "123456"
  }'

# Use the JWT token to create reservation
curl -X POST "http://localhost:3000/reservations" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {jwt_token}" \
  -d '{
    "lotId": "{lotId}",
    "spotName": "A1",
    "startTime": "2024-01-15T15:00:00.000Z",
    "duration": 120,
    "notes": "Need spot close to entrance"
  }'
```

**Expected Response:**
- Reservation confirmation with unique ID
- Spot is marked as reserved
- Due time calculated
- Pricing details included

### Scenario 4: User Manages Reservation
```bash
# Check in to reservation (15 minutes before start time allowed)
curl -X PUT "http://localhost:3000/reservations/{reservationId}/checkin" \
  -H "Authorization: Bearer {jwt_token}"

# Extend reservation by 30 minutes
curl -X PUT "http://localhost:3000/reservations/{reservationId}/extend" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {jwt_token}" \
  -d '{"additionalMinutes": 30}'

# Check out and complete reservation
curl -X PUT "http://localhost:3000/reservations/{reservationId}/checkout" \
  -H "Authorization: Bearer {jwt_token}"
```

## Key Features Demonstrated

### 1. Real-time Availability
- Lot availability updates automatically when spots are reserved/released
- Grid view shows exact spot status (free/occupied/reserved)
- Constitutional compliance: no user personal data exposed

### 2. Geospatial Search
- MongoDB 2dsphere indexing for efficient proximity queries
- Vietnam bounds validation (lat: 8.183-23.393, lng: 102.144-109.469)
- Distance calculation and sorting

### 3. Atomic Reservations
- Transactional spot reservation prevents double-booking
- Spot status updates atomically with reservation creation
- Proper error handling for conflicts

### 4. User Experience
- Spot-level granularity (A1, B3, etc.)
- Visual grid representation support
- Real-time status updates
- Flexible reservation management

### 5. Constitutional Compliance
- User owns reservation history
- Provider autonomy over pricing and layout
- Location data used only for search (ephemeral)
- Transparent pricing and availability

## Testing Checklist

- [ ] Search finds lots within specified radius
- [ ] Results include accurate availability counts
- [ ] Price and availability filters work correctly
- [ ] Lot details show complete grid layout
- [ ] Individual spot status is accurate
- [ ] Reservation prevents double-booking
- [ ] Check-in/checkout workflow functions
- [ ] Extension recalculates pricing correctly
- [ ] Cancellation frees spot properly
- [ ] Error handling for invalid requests

## Performance Targets

- **Map load time**: ≤ 2 seconds (lots with pins visible)
- **Spot status update**: ≤ 3 seconds (provider → user visibility)
- **Concurrent users**: 10,000 supported
- **Database**: 1,000 lots with 10-100 spots each

## Next Steps

Phase 4 provides the complete user-facing API foundation. Next phases will add:
- WebSocket real-time updates
- Payment integration (VNPay/MoMo)
- Admin verification system
- Advanced analytics and reporting
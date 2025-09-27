# Manual API Testing Guide - ParkingVN

## 🔗 Server Info
- **Base URL**: `http://localhost:3000`
- **Documentation**: `http://localhost:3000/api` (Swagger UI)
- **Status**: ✅ Running

## 🧪 Test Scenarios

### 1. Basic Health Check
```http
GET http://localhost:3000/
```
**Expected**: `{ "message": "ParkingVN API is running!" }`

### 2. Find Nearby Lots (No Auth Required)

#### Vietnam Cities Test
```http
GET http://localhost:3000/lots/nearby?lat=10.7769&lng=106.7017&radius=2000
```
**Location**: Ho Chi Minh City (District 1)  
**Expected**: Array of nearby lots with availability info

```http
GET http://localhost:3000/lots/nearby?lat=21.0285&lng=105.8544&radius=2000
```
**Location**: Hanoi (Hoan Kiem Lake)  
**Expected**: Array of nearby lots

```http
GET http://localhost:3000/lots/nearby?lat=16.0544&lng=108.2492&radius=2000
```
**Location**: Da Nang (My Khe Beach)  
**Expected**: Array of nearby lots

#### Validation Tests
```http
GET http://localhost:3000/lots/nearby?lat=13.7563&lng=100.5018&radius=2000
```
**Location**: Bangkok (Outside Vietnam)  
**Expected**: `400 Bad Request` - coordinates outside Vietnam

```http
GET http://localhost:3000/lots/nearby?lat=10.7769&lng=106.7017&radius=10000
```
**Large Radius**: Over 5km limit  
**Expected**: `400 Bad Request` - radius too large

### 3. Authentication Flow

#### Step 1: Register Provider
```http
POST http://localhost:3000/auth/register
Content-Type: application/json

{
  "phoneNumber": "+84987654321",
  "role": "provider"
}
```
**Expected**: `{ "message": "OTP sent to +84987654321" }`  
**Note**: Check server console for OTP code

#### Step 2: Verify OTP (Get JWT Token)
```http
POST http://localhost:3000/auth/verify-otp
Content-Type: application/json

{
  "phoneNumber": "+84987654321",
  "otp": "123456"
}
```
**Expected**: `{ "access_token": "eyJ...", "user": {...} }`  
**Note**: Copy the `access_token` for authenticated requests

### 4. Create Parking Lot (Requires Auth)

#### Ho Chi Minh City Business Lot
```http
POST http://localhost:3000/lots
Authorization: Bearer YOUR_JWT_TOKEN_HERE
Content-Type: application/json

{
  "name": "District 1 Business Lot",
  "description": "Premium parking in downtown HCMC",
  "location": {
    "type": "Point",
    "coordinates": [106.7017, 10.7769]
  },
  "address": {
    "street": "123 Nguyen Hue",
    "district": "District 1", 
    "city": "Ho Chi Minh City"
  },
  "pricing": {
    "hourlyRate": 15000,
    "reservationFee": 5000,
    "currency": "VND"
  },
  "layout": {
    "rows": ["A", "B", "C"],
    "columns": 8
  },
  "operatingHours": {
    "open": "06:00",
    "close": "22:00",
    "timezone": "Asia/Ho_Chi_Minh"
  }
}
```
**Expected**: Created lot with auto-generated spots (A1-A8, B1-B8, C1-C8)

#### Hanoi Old Quarter Lot
```http
POST http://localhost:3000/lots
Authorization: Bearer YOUR_JWT_TOKEN_HERE
Content-Type: application/json

{
  "name": "Old Quarter Parking",
  "description": "Convenient parking near Hoan Kiem Lake",
  "location": {
    "type": "Point",
    "coordinates": [105.8544, 21.0285]
  },
  "address": {
    "street": "45 Hang Bai",
    "district": "Hoan Kiem",
    "city": "Hanoi"
  },
  "pricing": {
    "hourlyRate": 12000,
    "reservationFee": 3000,
    "currency": "VND"
  },
  "layout": {
    "rows": ["A", "B"],
    "columns": 10
  },
  "operatingHours": {
    "open": "05:30",
    "close": "23:00",
    "timezone": "Asia/Ho_Chi_Minh"
  }
}
```

### 5. Get Lot Details
```http
GET http://localhost:3000/lots/LOT_ID_HERE
```
**Replace LOT_ID_HERE** with actual lot ID from creation response

### 6. Get Lot Spots
```http
GET http://localhost:3000/lots/LOT_ID_HERE/spots
```
**Expected**: Array of all spots (A1, A2, ..., B1, B2, etc.) with status

### 7. Update Spot Status (Provider Only)
```http
PATCH http://localhost:3000/lots/LOT_ID_HERE/spots/A1
Authorization: Bearer YOUR_JWT_TOKEN_HERE
Content-Type: application/json

{
  "status": "occupied",
  "occupancy": {
    "isOccupied": true,
    "occupancyType": "walk-in",
    "dueTime": "2025-09-27T16:00:00.000Z"
  }
}
```

### 8. Get Provider's Lots
```http
GET http://localhost:3000/lots/provider/my-lots
Authorization: Bearer YOUR_JWT_TOKEN_HERE
```

## 🔧 Troubleshooting

### Common Issues

1. **401 Unauthorized**
   - Check JWT token in Authorization header
   - Format: `Bearer YOUR_TOKEN_HERE`
   - Token might be expired

2. **400 Bad Request - Location outside Vietnam**
   - Ensure coordinates are within Vietnam bounds
   - Lat: 8.183 to 23.393
   - Lng: 102.144 to 109.469

3. **400 Bad Request - Radius too large**
   - Maximum radius is 5000 meters (5km)

4. **OTP Not Working**
   - Check server console logs for actual OTP
   - In development, SMS is simulated via console

5. **403 Forbidden**
   - User role doesn't have permission
   - Providers can only modify their own lots

## 📊 Sample Response Formats

### Nearby Lots Response
```json
[
  {
    "id": "66f1a2b3c4d5e6f7g8h9i0j1",
    "name": "District 1 Business Lot",
    "distance": 450,
    "distanceKm": 0.45,
    "location": {
      "type": "Point",
      "coordinates": [106.7017, 10.7769]
    },
    "address": {
      "street": "123 Nguyen Hue",
      "district": "District 1",
      "city": "Ho Chi Minh City"
    },
    "pricing": {
      "hourlyRate": 15000,
      "reservationFee": 5000,
      "currency": "VND"
    },
    "availability": {
      "freeSpots": 18,
      "totalSpots": 24,
      "occupiedSpots": 4,
      "reservedSpots": 2,
      "occupancyRate": 25
    },
    "operatingHours": {
      "open": "06:00",
      "close": "22:00"
    },
    "status": "active",
    "isVerified": false
  }
]
```

### Parking Spots Response
```json
[
  {
    "id": "66f1a2b3c4d5e6f7g8h9i0j2",
    "spotName": "A1",
    "status": "free",
    "position": {
      "row": "A",
      "column": 1
    },
    "occupancy": {
      "isOccupied": false,
      "occupancyType": "walk-in"
    }
  },
  {
    "id": "66f1a2b3c4d5e6f7g8h9i0j3",
    "spotName": "A2",
    "status": "occupied",
    "position": {
      "row": "A", 
      "column": 2
    },
    "occupancy": {
      "isOccupied": true,
      "occupiedAt": "2025-09-27T13:30:00.000Z",
      "dueTime": "2025-09-27T15:30:00.000Z",
      "occupancyType": "walk-in"
    }
  }
]
```

## 🎯 Success Criteria
- ✅ All GET endpoints work without authentication
- ✅ POST/PUT/PATCH endpoints require proper JWT
- ✅ Vietnam coordinate validation working
- ✅ Geospatial queries return distance-sorted results
- ✅ Spot generation creates proper grid (A1, A2, B1, B2, etc.)
- ✅ Atomic spot updates prevent conflicts

## 🔗 Quick Links
- **Swagger UI**: http://localhost:3000/api
- **Health Check**: http://localhost:3000/
- **Sample HCMC Search**: http://localhost:3000/lots/nearby?lat=10.7769&lng=106.7017&radius=2000
# Phase 3 Manual Testing Guide

## Testing Phase 3: Parking Lot & Spot Data Modeling

### Step 1: Register Provider
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+84987654321",
    "role": "provider",
    "name": "Test Provider"
  }'
```

### Step 2: Login Provider (using test OTP)
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+84987654321",
    "otpCode": "123456"
  }'
```
**Note**: Save the `accessToken` from response

### Step 3: Create Parking Lot with Grid Layout
```bash
curl -X POST http://localhost:3000/lots \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_PROVIDER_TOKEN" \
  -d '{
    "name": "Test Parking Lot",
    "description": "A test parking lot in Ho Chi Minh City",
    "lat": 10.7769,
    "lng": 106.7009,
    "address": {
      "street": "123 Nguyen Hue",
      "district": "District 1",
      "city": "Ho Chi Minh City"
    },
    "pricing": {
      "hourlyRate": 15000,
      "reservationFee": 5000
    },
    "layout": {
      "rows": ["A", "B", "C"],
      "columns": 5
    },
    "operatingHours": {
      "open": "06:00",
      "close": "22:00"
    },
    "features": ["covered", "security"]
  }'
```
**Note**: Save the `id` from response as LOT_ID

### Step 4: Get Lot with Grid Details
```bash
curl -X GET http://localhost:3000/lots/YOUR_LOT_ID
```

### Step 5: Test Geospatial Query - Find Nearby Lots
```bash
curl -X GET "http://localhost:3000/lots/nearby?lat=10.7769&lng=106.7009&radius=5000"
```

### Step 6: Register User
```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+84123456789",
    "role": "user",
    "name": "Test User"
  }'
```

### Step 7: Login User
```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+84123456789",
    "otpCode": "123456"
  }'
```
**Note**: Save the `accessToken` from response as USER_TOKEN

### Step 8: Create Reservation
```bash
curl -X POST http://localhost:3000/reservations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_USER_TOKEN" \
  -d '{
    "lotId": "YOUR_LOT_ID",
    "spotName": "A1",
    "durationHours": 2
  }'
```

### Step 9: Verify Spot Status Update
```bash
curl -X GET http://localhost:3000/lots/YOUR_LOT_ID
```

### Step 10: Provider Lot Management
```bash
curl -X GET http://localhost:3000/lots/provider/my-lots \
  -H "Authorization: Bearer YOUR_PROVIDER_TOKEN"
```

## Expected Results

1. **Lot Creation**: Should create 15 spots (A1-A5, B1-B5, C1-C5)
2. **Nearby Query**: Should return lots within 5km with availability info
3. **Grid Display**: Should show organized grid with spot statuses
4. **Reservation**: Should atomically update spot status from 'free' to 'reserved'
5. **Real-time Updates**: Grid should reflect reservation immediately

## Key Features Tested

✅ Parking lot creation with grid layout  
✅ Automatic spot generation (A1-A5, B1-B5, C1-C5)  
✅ Geospatial queries for nearby lots  
✅ Grid visualization with real-time status  
✅ Atomic reservation with spot status updates  
✅ Provider ownership and autonomy controls  
✅ Constitutional compliance (privacy & accuracy)  
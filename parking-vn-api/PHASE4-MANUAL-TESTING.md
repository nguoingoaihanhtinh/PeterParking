# Phase 4: Manual Testing Guide

## Quick Test Commands

### 1. Find Nearby Parking Lots (Ben Thanh Market, HCMC)
```bash
curl -X GET "http://localhost:3000/lots/nearby?lat=10.7756&lng=106.7019&radius=2000&maxPrice=25000&minAvailable=1"
```

**Expected**: Array of nearby lots with distance, availability, and pricing

### 2. Get Lot Details with Grid
```bash
# Replace {lotId} with actual ID from step 1
curl -X GET "http://localhost:3000/lots/{lotId}"
```

**Expected**: Complete lot info with grid layout showing A1🟢, B3🟢, etc.

### 3. User Registration & Login
```bash
# Register new user
curl -X POST "http://localhost:3000/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+84123456789",
    "role": "user"
  }'

# Check server logs for OTP, then login
curl -X POST "http://localhost:3000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+84123456789",
    "otpCode": "YOUR_OTP_FROM_LOGS"
  }'
```

**Expected**: JWT token for authentication

### 4. Create Reservation
```bash
# Use JWT token from login
curl -X POST "http://localhost:3000/reservations" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "lotId": "LOT_ID_FROM_STEP_1",
    "spotName": "A1",
    "startTime": "2024-01-15T15:00:00.000Z",
    "duration": 120,
    "notes": "Testing reservation"
  }'
```

**Expected**: Reservation confirmation with ID and pricing

### 5. Manage Reservation
```bash
# Get user reservations
curl -X GET "http://localhost:3000/reservations" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Extend reservation
curl -X PUT "http://localhost:3000/reservations/RESERVATION_ID/extend" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"additionalMinutes": 30}'

# Cancel reservation
curl -X PUT "http://localhost:3000/reservations/RESERVATION_ID/cancel" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Testing Checklist

- [ ] Nearby search returns results within Vietnam bounds
- [ ] Distance calculation is accurate (in km)
- [ ] Availability counts match actual spot status
- [ ] Grid visualization shows proper layout
- [ ] Reservation prevents double-booking of same spot
- [ ] Extension recalculates pricing correctly
- [ ] Cancellation frees the spot immediately
- [ ] Only authenticated users can make reservations
- [ ] Users can only see their own reservations

## Troubleshooting

### Issue: No nearby lots found
**Solution**: Ensure you have test data created via provider APIs from Phase 3

### Issue: 401 Unauthorized on reservation
**Solution**: Check JWT token is valid and included in Authorization header

### Issue: OTP login fails
**Solution**: Check server logs for the actual OTP generated (SMS not implemented in demo)

### Issue: Double-booking error
**Solution**: Choose a different spot name (A2, B1, etc.) that is currently free

## API Documentation
Visit http://localhost:3000/api for interactive Swagger documentation
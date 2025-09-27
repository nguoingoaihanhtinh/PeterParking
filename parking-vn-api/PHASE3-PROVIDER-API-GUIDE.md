# Phase 3: Provider Parking Lot Management API Guide

## Overview
Phase 3 introduces comprehensive parking lot management APIs for providers, including lot creation, layout management, spot status updates, and analytics.

## 🎯 New Features Implemented

### 1. Provider Lot Management
- ✅ Create parking lots with grid layouts
- ✅ List all provider lots with availability stats
- ✅ Get detailed lot information with grid view
- ✅ Update lot layouts (destructive operation)
- ✅ Delete lots with reservation handling

### 2. Spot Management
- ✅ Individual spot status updates
- ✅ Bulk spot updates for efficiency
- ✅ Real-time availability tracking
- ✅ Ownership validation

### 3. Provider Analytics
- ✅ Basic occupancy statistics
- ✅ Revenue tracking (placeholder)
- ✅ Utilization metrics (placeholder)

## 🔧 API Endpoints

### Provider Authentication Required
All provider endpoints require:
- `Authorization: Bearer <JWT_TOKEN>`
- User role must be `provider`
- Provider can only access/modify their own lots

## 📝 Testing Guide

### Step 1: Create a Provider Account
```bash
POST /auth/register
{
  "phoneNumber": "+84987654321",
  "role": "provider",
  "name": "Parking Provider"
}
```

### Step 2: Login and Get JWT Token
```bash
POST /auth/login
{
  "phoneNumber": "+84987654321",
  "otpCode": "123456"  # Use the OTP from server logs
}
```

### Step 3: Create a Parking Lot
```bash
POST /provider/lots
Authorization: Bearer <your-jwt-token>

{
  "name": "Downtown Parking Center",
  "description": "Secure parking in city center",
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
    "columns": 10
  },
  "operatingHours": {
    "open": "06:00",
    "close": "22:00"
  },
  "features": ["covered", "security", "cctv"]
}
```

**Expected Result**: 
- Creates lot with 30 spots (A1-A10, B1-B10, C1-C10)
- All spots initially set to "free" status
- Returns lot details with generated spot grid

### Step 4: List Your Lots
```bash
GET /provider/lots
Authorization: Bearer <your-jwt-token>
```

**Expected Result**: Array of lots with availability statistics

### Step 5: Get Lot Grid View
```bash
GET /provider/lots/{lotId}/grid
Authorization: Bearer <your-jwt-token>
```

**Expected Result**: Complete grid layout with spot statuses

### Step 6: Update Individual Spot Status
```bash
PATCH /provider/lots/{lotId}/spots/A1
Authorization: Bearer <your-jwt-token>

{
  "status": "occupied",
  "dueTime": "2025-09-27T16:00:00.000Z",
  "occupancyType": "walk-in"
}
```

**Expected Result**: Spot A1 marked as occupied with due time

### Step 7: Bulk Update Spots
```bash
PATCH /provider/lots/{lotId}/spots/bulk
Authorization: Bearer <your-jwt-token>

{
  "spots": [
    {
      "spotName": "A2",
      "status": "occupied",
      "dueTime": "2025-09-27T17:00:00.000Z"
    },
    {
      "spotName": "A3",
      "status": "maintenance"
    },
    {
      "spotName": "B1",
      "status": "free"
    }
  ]
}
```

**Expected Result**: Multiple spots updated, with success/failure results

### Step 8: Update Lot Layout (Destructive)
```bash
PUT /provider/lots/{lotId}/layout
Authorization: Bearer <your-jwt-token>

{
  "rows": ["A", "B", "C", "D"],
  "columns": 12
}
```

**Expected Result**: 
- Old spots deleted
- New spots created (A1-A12, B1-B12, C1-C12, D1-D12)
- Total: 48 spots
- Any existing reservations cancelled

### Step 9: Get Analytics
```bash
GET /provider/lots/{lotId}/analytics?period=week
Authorization: Bearer <your-jwt-token>
```

**Expected Result**: Occupancy and revenue statistics

### Step 10: Verify with User API
```bash
GET /lots/nearby?lat=10.7769&lng=106.7009&radius=1000
```

**Expected Result**: Your lot appears in nearby results with updated availability

## 🔒 Security Features

### Ownership Validation
- ✅ OwnershipGuard ensures providers can only access their lots
- ✅ JWT validation on all protected endpoints
- ✅ Role-based access control

### Constitutional Compliance
- ✅ Provider autonomy: Full control over their lots
- ✅ Data accuracy: Atomic spot updates prevent conflicts
- ✅ Transparency: Real-time availability visible to users

## 🏗️ Grid Layout System

### Layout Rules
- **Rows**: A-Z (maximum 10 rows)
- **Columns**: 1-20 (maximum 20 columns per row)
- **Spot Names**: Row + Column (e.g., A1, B3, C12)
- **Auto-generation**: Spots created automatically from layout

### Layout Update Behavior
```
Before: A1-A5, B1-B5 (10 spots)
Update: rows: ["A", "B", "C"], columns: 8
After: A1-A8, B1-B8, C1-C8 (24 spots)
```

⚠️ **Warning**: Layout updates are destructive - all existing spots and reservations are removed!

## 🎨 Frontend Integration Points

### Provider Dashboard Features
1. **Lot Overview**: List with availability stats
2. **Grid Editor**: Visual grid with click-to-toggle spots
3. **Bulk Actions**: Select multiple spots for batch updates
4. **Layout Designer**: Drag-and-drop row/column configuration
5. **Analytics Charts**: Occupancy trends and revenue metrics

### Real-time Updates
- WebSocket integration (Phase 4)
- Instant spot status changes
- Live availability counters

## 🧪 Test Scenarios

### Scenario 1: Daily Operations
1. Provider logs in each morning
2. Marks spots as occupied for walk-in customers
3. Updates spot status as cars leave
4. Views daily occupancy statistics

### Scenario 2: Layout Changes
1. Provider wants to add new row
2. Updates layout from 3x10 to 4x10
3. System recreates 40 spots (was 30)
4. Provider configures new D-row spots

### Scenario 3: Bulk Management
1. Provider wants to mark entire Row A as maintenance
2. Uses bulk update: A1-A10 → "maintenance"
3. System prevents updates for spots with reservations
4. Provider gets detailed success/failure report

## 🐛 Known Limitations

1. **Analytics**: Currently placeholder data - will be enhanced with actual reservation data in Phase 4
2. **Real-time Updates**: Manual refresh required - WebSocket implementation in Phase 4
3. **Payment Integration**: Not yet implemented
4. **Image Upload**: Lot photos not yet supported

## 🚀 Next Phase Preview (Phase 4)

- Real-time WebSocket updates
- Advanced analytics with historical data
- Payment gateway integration
- Mobile app API enhancements
- Admin management features

## 📊 Database Schema

### ParkingLot Collection
```javascript
{
  _id: ObjectId,
  name: "Downtown Center",
  location: { type: "Point", coordinates: [lng, lat] },
  providerId: ObjectId,
  layout: { rows: ["A","B","C"], columns: 10, totalSpots: 30 },
  pricing: { hourlyRate: 15000, reservationFee: 5000 },
  status: "active",
  isVerified: false
}
```

### ParkingSpot Collection
```javascript
{
  _id: ObjectId,
  lotId: ObjectId,
  spotName: "A1",
  position: { row: "A", column: 1 },
  status: "free|occupied|reserved|maintenance",
  occupancy: {
    isOccupied: false,
    occupiedAt: Date,
    dueTime: Date,
    occupancyType: "walk-in|reservation"
  }
}
```

This completes Phase 3 implementation! The provider APIs are now fully functional with comprehensive lot and spot management capabilities.
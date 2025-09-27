// MongoDB initialization script for ParkingVN
// This script sets up indexes and initial data for development

db = db.getSiblingDB('parking-vn');

print('🚀 Initializing ParkingVN Database...');

// Create collections with indexes
print('📋 Creating collections and indexes...');

// Users collection indexes
db.users.createIndex({ "phoneNumber": 1 }, { unique: true, sparse: true });
db.users.createIndex({ "role": 1, "isVerified": 1 });
db.users.createIndex({ "createdAt": 1 });

// ParkingLots collection with geospatial index (CRITICAL for Vietnam deployment)
db.parkinglots.createIndex({ "location": "2dsphere" });
db.parkinglots.createIndex({ "providerId": 1, "status": 1 });
db.parkinglots.createIndex({ "isVerified": 1, "status": 1 });
db.parkinglots.createIndex({ "address.city": 1, "address.district": 1 });

// ParkingSpots collection with compound index for uniqueness
db.parkingspots.createIndex({ "lotId": 1, "spotName": 1 }, { unique: true });
db.parkingspots.createIndex({ "lotId": 1, "status": 1 });
db.parkingspots.createIndex({ "currentReservation.reservationId": 1 }, { sparse: true });
db.parkingspots.createIndex({ "occupancy.dueTime": 1 }, { sparse: true });

// Reservations collection indexes
db.reservations.createIndex({ "userId": 1, "status": 1, "createdAt": -1 });
db.reservations.createIndex({ "lotId": 1, "status": 1 });
db.reservations.createIndex({ "spotId": 1, "status": 1 });
db.reservations.createIndex({ "timing.dueTime": 1, "status": 1 });
db.reservations.createIndex({ "status": 1, "createdAt": -1 });

print('✅ Database indexes created successfully');

// Insert development admin user if in development mode
if (db.getCollectionNames().indexOf('users') === -1 || db.users.countDocuments() === 0) {
  print('👤 Creating development admin user...');
  
  db.users.insertOne({
    phoneNumber: "+84987654321",
    role: "admin",
    isVerified: true,
    profile: {
      name: "System Admin",
      preferredLanguage: "vi"
    },
    createdAt: new Date(),
    updatedAt: new Date()
  });
  
  print('✅ Development admin user created');
}

// Create sample parking lot for development (Ho Chi Minh City center)
if (db.parkinglots.countDocuments() === 0) {
  print('🏢 Creating sample parking lot for development...');
  
  const sampleProviderId = new ObjectId();
  
  // Create sample provider
  db.users.insertOne({
    _id: sampleProviderId,
    phoneNumber: "+84901234567",
    role: "provider",
    isVerified: true,
    profile: {
      name: "Sample Provider",
      preferredLanguage: "vi"
    },
    createdAt: new Date(),
    updatedAt: new Date()
  });
  
  // Create sample parking lot
  const sampleLotId = new ObjectId();
  db.parkinglots.insertOne({
    _id: sampleLotId,
    name: "Central Plaza Parking",
    description: "Sample parking lot in District 1, HCMC",
    location: {
      type: "Point",
      coordinates: [106.7009, 10.7769] // [lng, lat] for HCMC center
    },
    address: {
      street: "123 Nguyen Hue Street",
      district: "District 1",
      city: "Ho Chi Minh City",
      coordinates: [106.7009, 10.7769]
    },
    providerId: sampleProviderId,
    pricing: {
      hourlyRate: 15000, // 15,000 VND per hour
      reservationFee: 5000, // 5,000 VND reservation fee
      currency: "VND"
    },
    layout: {
      rows: ["A", "B", "C"],
      columns: 10,
      totalSpots: 30
    },
    status: "active",
    operatingHours: {
      open: "06:00",
      close: "22:00",
      timezone: "Asia/Ho_Chi_Minh"
    },
    isVerified: true,
    metadata: {
      features: ["covered", "security", "camera"],
      capacity: 30
    },
    createdAt: new Date(),
    updatedAt: new Date()
  });
  
  // Create sample parking spots
  const spots = [];
  const rows = ["A", "B", "C"];
  const columns = 10;
  
  for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
    const row = rows[rowIndex];
    for (let col = 1; col <= columns; col++) {
      spots.push({
        lotId: sampleLotId,
        spotName: `${row}${col}`,
        position: {
          row: row,
          column: col
        },
        status: "free",
        occupancy: {
          isOccupied: false,
          occupancyType: "walk-in"
        },
        metadata: {
          spotType: "standard"
        },
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
  }
  
  db.parkingspots.insertMany(spots);
  
  print('✅ Sample parking lot and spots created');
}

print('🎉 ParkingVN Database initialization completed successfully!');
print('📊 Database statistics:');
print(`   Users: ${db.users.countDocuments()}`);
print(`   Parking Lots: ${db.parkinglots.countDocuments()}`);
print(`   Parking Spots: ${db.parkingspots.countDocuments()}`);
print(`   Reservations: ${db.reservations.countDocuments()}`);
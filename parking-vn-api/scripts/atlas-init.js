// MongoDB Atlas initialization script for ParkingVN
// Run this script after connecting to your Atlas cluster to set up indexes and sample data

// Connect to the parking-vn database
use('parking-vn');

print('🚀 Initializing ParkingVN Database on MongoDB Atlas...');

// Create collections with indexes for optimal Atlas performance
print('📋 Creating collections and indexes optimized for Atlas...');

// Users collection indexes
db.users.createIndex({ "phoneNumber": 1 }, { 
  unique: true, 
  sparse: true,
  name: "phoneNumber_unique_idx"
});
db.users.createIndex({ "role": 1, "isVerified": 1 }, {
  name: "role_verified_idx"
});
db.users.createIndex({ "createdAt": 1 }, {
  name: "created_at_idx"
});

// ParkingLots collection with geospatial index (CRITICAL for Vietnam deployment)
db.parkinglots.createIndex({ "location": "2dsphere" }, {
  name: "location_2dsphere_idx"
});
db.parkinglots.createIndex({ "providerId": 1, "status": 1 }, {
  name: "provider_status_idx"
});
db.parkinglots.createIndex({ "isVerified": 1, "status": 1 }, {
  name: "verified_status_idx"
});
db.parkinglots.createIndex({ "address.city": 1, "address.district": 1 }, {
  name: "location_search_idx"
});

// ParkingSpots collection with compound index for uniqueness
db.parkingspots.createIndex({ "lotId": 1, "spotName": 1 }, { 
  unique: true,
  name: "lot_spot_unique_idx"
});
db.parkingspots.createIndex({ "lotId": 1, "status": 1 }, {
  name: "lot_status_idx"
});
db.parkingspots.createIndex({ "currentReservation.reservationId": 1 }, { 
  sparse: true,
  name: "current_reservation_idx"
});
db.parkingspots.createIndex({ "occupancy.dueTime": 1 }, { 
  sparse: true,
  name: "due_time_cleanup_idx"
});

// Reservations collection indexes optimized for Atlas
db.reservations.createIndex({ "userId": 1, "status": 1, "createdAt": -1 }, {
  name: "user_reservations_idx"
});
db.reservations.createIndex({ "lotId": 1, "status": 1 }, {
  name: "lot_reservations_idx"
});
db.reservations.createIndex({ "spotId": 1, "status": 1 }, {
  name: "spot_reservations_idx"
});
db.reservations.createIndex({ "timing.dueTime": 1, "status": 1 }, {
  name: "expiry_cleanup_idx"
});
db.reservations.createIndex({ "status": 1, "createdAt": -1 }, {
  name: "status_created_idx"
});

print('✅ Database indexes created successfully on Atlas');

// Insert development admin user if collection is empty
if (db.users.countDocuments() === 0) {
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
  print('🏢 Creating sample parking lot in HCMC for development...');
  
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
  
  // Create sample parking lot in District 1, HCMC
  const sampleLotId = new ObjectId();
  db.parkinglots.insertOne({
    _id: sampleLotId,
    name: "Central Plaza Parking",
    description: "Sample parking lot in District 1, HCMC - Atlas deployment",
    location: {
      type: "Point",
      coordinates: [106.7009, 10.7769] // Nguyen Hue Walking Street area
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
  
  print('✅ Sample parking lot and spots created for Atlas deployment');
}

print('🎉 ParkingVN Database initialization completed successfully on MongoDB Atlas!');
print('📊 Database statistics:');
print(`   Users: ${db.users.countDocuments()}`);
print(`   Parking Lots: ${db.parkinglots.countDocuments()}`);
print(`   Parking Spots: ${db.parkingspots.countDocuments()}`);
print(`   Reservations: ${db.reservations.countDocuments()}`);

print('🌐 Atlas Cluster: tuanK');
print('🇻🇳 Ready for Vietnam parking availability system deployment!');
// MongoDB Atlas Database Initialization Script (Node.js version)
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function initializeAtlasDatabase() {
  console.log('🚀 Initializing ParkingVN Database on MongoDB Atlas...');
  
  // Build connection URI
  const baseUri = process.env.MONGODB_URI || 'mongodb+srv://tuankhoaanh2104:<db_password>@tuank.7gvxp.mongodb.net/parking-vn?retryWrites=true&w=majority&appName=tuanK';
  const password = process.env.MONGODB_PASSWORD || '';
  const uri = baseUri.replace('<db_password>', encodeURIComponent(password));
  
  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
    ssl: true,
  });

  try {
    await client.connect();
    console.log('✅ Connected to Atlas cluster successfully!');
    
    const db = client.db('parking-vn');
    
    console.log('📋 Creating collections and indexes optimized for Atlas...');
    
    // Users collection indexes
    console.log('   Creating users collection indexes...');
    await db.collection('users').createIndex(
      { "phoneNumber": 1 }, 
      { unique: true, sparse: true, name: "phoneNumber_unique_idx" }
    );
    await db.collection('users').createIndex(
      { "role": 1, "isVerified": 1 }, 
      { name: "role_verified_idx" }
    );
    await db.collection('users').createIndex(
      { "createdAt": 1 }, 
      { name: "created_at_idx" }
    );
    
    // ParkingLots collection with geospatial index (CRITICAL for Vietnam deployment)
    console.log('   Creating parking lots collection with geospatial index...');
    await db.collection('parkinglots').createIndex(
      { "location": "2dsphere" }, 
      { name: "location_2dsphere_idx" }
    );
    await db.collection('parkinglots').createIndex(
      { "providerId": 1, "status": 1 }, 
      { name: "provider_status_idx" }
    );
    await db.collection('parkinglots').createIndex(
      { "isVerified": 1, "status": 1 }, 
      { name: "verified_status_idx" }
    );
    await db.collection('parkinglots').createIndex(
      { "address.city": 1, "address.district": 1 }, 
      { name: "location_search_idx" }
    );
    
    // ParkingSpots collection with compound index for uniqueness
    console.log('   Creating parking spots collection indexes...');
    await db.collection('parkingspots').createIndex(
      { "lotId": 1, "spotName": 1 }, 
      { unique: true, name: "lot_spot_unique_idx" }
    );
    await db.collection('parkingspots').createIndex(
      { "lotId": 1, "status": 1 }, 
      { name: "lot_status_idx" }
    );
    await db.collection('parkingspots').createIndex(
      { "currentReservation.reservationId": 1 }, 
      { sparse: true, name: "current_reservation_idx" }
    );
    await db.collection('parkingspots').createIndex(
      { "occupancy.dueTime": 1 }, 
      { sparse: true, name: "due_time_cleanup_idx" }
    );
    
    // Reservations collection indexes optimized for Atlas
    console.log('   Creating reservations collection indexes...');
    await db.collection('reservations').createIndex(
      { "userId": 1, "status": 1, "createdAt": -1 }, 
      { name: "user_reservations_idx" }
    );
    await db.collection('reservations').createIndex(
      { "lotId": 1, "status": 1 }, 
      { name: "lot_reservations_idx" }
    );
    await db.collection('reservations').createIndex(
      { "spotId": 1, "status": 1 }, 
      { name: "spot_reservations_idx" }
    );
    await db.collection('reservations').createIndex(
      { "timing.dueTime": 1, "status": 1 }, 
      { name: "expiry_cleanup_idx" }
    );
    await db.collection('reservations').createIndex(
      { "status": 1, "createdAt": -1 }, 
      { name: "status_created_idx" }
    );
    
    console.log('✅ Database indexes created successfully on Atlas');
    
    // Insert development admin user if collection is empty
    const userCount = await db.collection('users').countDocuments();
    if (userCount === 0) {
      console.log('👤 Creating development admin user...');
      
      await db.collection('users').insertOne({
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
      
      console.log('✅ Development admin user created');
    }
    
    // Create sample parking lot for development (Ho Chi Minh City center)
    const lotCount = await db.collection('parkinglots').countDocuments();
    if (lotCount === 0) {
      console.log('🏢 Creating sample parking lot in HCMC for development...');
      
      const { ObjectId } = require('mongodb');
      const sampleProviderId = new ObjectId();
      
      // Create sample provider
      await db.collection('users').insertOne({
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
      await db.collection('parkinglots').insertOne({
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
      
      await db.collection('parkingspots').insertMany(spots);
      
      console.log('✅ Sample parking lot and spots created for Atlas deployment');
    }
    
    // Final statistics
    const stats = {
      users: await db.collection('users').countDocuments(),
      parkinglots: await db.collection('parkinglots').countDocuments(),
      parkingspots: await db.collection('parkingspots').countDocuments(),
      reservations: await db.collection('reservations').countDocuments()
    };
    
    console.log('🎉 ParkingVN Database initialization completed successfully on MongoDB Atlas!');
    console.log('📊 Database statistics:');
    console.log(`   Users: ${stats.users}`);
    console.log(`   Parking Lots: ${stats.parkinglots}`);
    console.log(`   Parking Spots: ${stats.parkingspots}`);
    console.log(`   Reservations: ${stats.reservations}`);
    
    console.log('🌐 Atlas Cluster: tuanK');
    console.log('🇻🇳 Ready for Vietnam parking availability system deployment!');
    
    return stats;
    
  } catch (error) {
    console.error('❌ Atlas initialization failed:', error.message);
    throw error;
  } finally {
    await client.close();
  }
}

// Run initialization
if (require.main === module) {
  initializeAtlasDatabase()
    .then(() => {
      console.log('✅ Initialization completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Initialization failed:', error);
      process.exit(1);
    });
}

module.exports = { initializeAtlasDatabase };
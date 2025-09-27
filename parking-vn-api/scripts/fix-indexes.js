const { MongoClient } = require('mongodb');
require('dotenv').config();

async function fixDuplicateIndexes() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌ MONGODB_URI not found in environment variables');
    process.exit(1);
  }

  const client = new MongoClient(uri);

  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    await client.connect();
    console.log('✅ Connected to MongoDB Atlas');

    const db = client.db('parking-vn');
    const collection = db.collection('parkinglots');

    // List all indexes
    console.log('📋 Current indexes on parkinglots:');
    const indexes = await collection.listIndexes().toArray();
    
    let geoIndexes = [];
    for (const index of indexes) {
      console.log(`   - ${index.name}: ${JSON.stringify(index.key)}`);
      if (index.key && (index.key.location === '2dsphere' || index.key['location.coordinates'] === '2dsphere')) {
        geoIndexes.push(index);
      }
    }

    console.log(`🌍 Found ${geoIndexes.length} geospatial indexes`);

    if (geoIndexes.length > 1) {
      console.log('🧹 Dropping all geospatial indexes...');
      
      // Drop all geospatial indexes
      for (const index of geoIndexes) {
        if (index.name !== '_id_') {
          console.log(`   Dropping index: ${index.name}`);
          try {
            await collection.dropIndex(index.name);
          } catch (error) {
            console.log(`   Warning: Could not drop ${index.name}: ${error.message}`);
          }
        }
      }

      // Create the correct geospatial index
      console.log('📍 Creating proper 2dsphere index...');
      await collection.createIndex({ location: '2dsphere' }, { name: 'location_2dsphere' });
      
      console.log('✅ Fixed duplicate geospatial indexes');
    } else if (geoIndexes.length === 1) {
      console.log('✅ Only one geospatial index found, which is correct');
    } else {
      console.log('📍 No geospatial indexes found, creating one...');
      await collection.createIndex({ location: '2dsphere' }, { name: 'location_2dsphere' });
    }

    // Verify final state
    console.log('📋 Final indexes:');
    const finalIndexes = await collection.listIndexes().toArray();
    let finalGeoCount = 0;
    for (const index of finalIndexes) {
      console.log(`   - ${index.name}: ${JSON.stringify(index.key)}`);
      if (index.key && (index.key.location === '2dsphere' || index.key['location.coordinates'] === '2dsphere')) {
        finalGeoCount++;
      }
    }
    
    console.log(`🎯 Final geospatial index count: ${finalGeoCount}`);

  } catch (error) {
    console.error('❌ Error fixing indexes:', error.message);
  } finally {
    await client.close();
    console.log('🔌 Connection closed');
  }
}

fixDuplicateIndexes();
#!/usr/bin/env node

/**
 * Fix MongoDB Indexes - Remove duplicate 2dsphere indexes
 * Run: node scripts/fix-mongodb-indexes.js
 */

const { MongoClient } = require('mongodb');
require('dotenv').config();

async function fixIndexes() {
  console.log('🔧 Fixing MongoDB indexes...');
  
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('❌ MONGODB_URI not found in .env');
    process.exit(1);
  }

  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('✅ Connected to MongoDB');
    
    const db = client.db('parking-vn');
    const collection = db.collection('parkinglots');
    
    // List current indexes
    console.log('\n📋 Current indexes:');
    const indexes = await collection.listIndexes().toArray();
    indexes.forEach((index, i) => {
      console.log(`   ${i + 1}. ${index.name}: ${JSON.stringify(index.key)}`);
    });
    
    // Find and drop duplicate 2dsphere indexes
    const geoIndexes = indexes.filter(idx => 
      Object.values(idx.key).some(val => val === '2dsphere')
    );
    
    console.log(`\n🔍 Found ${geoIndexes.length} geospatial indexes`);
    
    if (geoIndexes.length > 1) {
      console.log('🗑️  Dropping all geospatial indexes...');
      
      for (const index of geoIndexes) {
        if (index.name !== '_id_') { // Never drop the _id index
          console.log(`   Dropping: ${index.name}`);
          await collection.dropIndex(index.name);
        }
      }
      
      console.log('✅ Duplicate indexes removed');
    }
    
    // Create the correct single 2dsphere index
    console.log('📍 Creating optimized geospatial index...');
    await collection.createIndex(
      { location: '2dsphere' },
      { 
        name: 'location_2dsphere',
        background: true
      }
    );
    
    // Create other necessary indexes
    console.log('📊 Creating additional indexes...');
    
    await collection.createIndex(
      { providerId: 1, status: 1 },
      { 
        name: 'provider_status_idx',
        background: true
      }
    );
    
    await collection.createIndex(
      { isVerified: 1, status: 1 },
      { 
        name: 'verified_status_idx',
        background: true
      }
    );
    
    // Verify final indexes
    console.log('\n✅ Final indexes:');
    const finalIndexes = await collection.listIndexes().toArray();
    finalIndexes.forEach((index, i) => {
      console.log(`   ${i + 1}. ${index.name}: ${JSON.stringify(index.key)}`);
    });
    
    console.log('\n🎉 Index optimization completed!');
    
  } catch (error) {
    console.error('❌ Error fixing indexes:', error.message);
    process.exit(1);
  } finally {
    await client.close();
    console.log('🔌 Database connection closed');
  }
}

// Run the fix
fixIndexes().catch(console.error);
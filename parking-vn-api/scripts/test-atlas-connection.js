// Test MongoDB Atlas connection script
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function testAtlasConnection() {
  console.log('🔗 Testing MongoDB Atlas connection...');
  
  // Build connection URI with proper URL encoding
  const baseUri = process.env.MONGODB_URI || 'mongodb+srv://tuankhoaanh2104:<db_password>@tuank.7gvxp.mongodb.net/parking-vn?retryWrites=true&w=majority&appName=tuanK';
  const password = process.env.MONGODB_PASSWORD || '';
  
  if (!password) {
    console.error('❌ MONGODB_PASSWORD not set in .env file');
    process.exit(1);
  }
  
  // URL encode the password to handle special characters
  const encodedPassword = encodeURIComponent(password);
  const uri = baseUri.replace('<db_password>', encodedPassword);
  
  console.log('🔍 Connection details:');
  console.log(`   Username: tuankhoaanh2104`);
  console.log(`   Cluster: tuank.7gvxp.mongodb.net`);
  console.log(`   Database: parking-vn`);
  console.log(`   Password length: ${password.length} characters`);
  console.log(`   URI (masked): ${uri.replace(encodedPassword, '****')}`);
  
  const client = new MongoClient(uri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000, // Increased timeout
    socketTimeoutMS: 45000,
    connectTimeoutMS: 10000,
    retryWrites: true,
    ssl: true,
  });

  try {
    console.log('⏳ Connecting to MongoDB Atlas...');
    
    // Connect to MongoDB Atlas
    await client.connect();
    console.log('✅ Connected to MongoDB Atlas successfully!');
    
    // Test database access
    const db = client.db('parking-vn');
    
    // Test admin command to verify connection
    const admin = db.admin();
    const result = await admin.ping();
    console.log('🏓 Ping successful:', result);
    
    // List collections
    const collections = await db.listCollections().toArray();
    console.log(`📊 Database: parking-vn`);
    console.log(`📋 Collections found: ${collections.length}`);
    
    if (collections.length > 0) {
      console.log('   Collections:', collections.map(c => c.name).join(', '));
    }
    
    // Test a simple operation on each collection
    const testCollections = ['users', 'parkinglots', 'parkingspots', 'reservations'];
    
    for (const collName of testCollections) {
      try {
        const collection = db.collection(collName);
        const count = await collection.countDocuments();
        console.log(`   📄 ${collName}: ${count} documents`);
        
        // Check indexes for critical collections
        if (collName === 'parkinglots') {
          const indexes = await collection.indexes();
          const hasGeoIndex = indexes.some(idx => 
            idx.name.includes('location') || 
            JSON.stringify(idx.key).includes('2dsphere')
          );
          console.log(`   🗺️  Geospatial index: ${hasGeoIndex ? '✅ Present' : '⚠️  Missing'}`);
        }
      } catch (collError) {
        console.log(`   📄 ${collName}: Error reading - ${collError.message}`);
      }
    }
    
    console.log('🎉 Atlas connection test completed successfully!');
    console.log('💡 Your MongoDB Atlas cluster is ready for ParkingVN!');
    
  } catch (error) {
    console.error('❌ Atlas connection failed:', error.message);
    console.error('🔍 Error code:', error.code);
    
    if (error.message.includes('authentication failed') || error.code === 8000) {
      console.error('💡 Authentication Solutions:');
      console.error('   1. Check your MONGODB_PASSWORD in .env file');
      console.error('   2. Verify username "tuankhoaanh2104" is correct');
      console.error('   3. Ensure the user has readWrite permissions');  
      console.error('   4. Check if the user is enabled in Atlas');
    } else if (error.message.includes('network') || error.code === 'ENOTFOUND') {
      console.error('💡 Network Solutions:');
      console.error('   1. Check your internet connection');
      console.error('   2. Verify Atlas network access settings (IP whitelist)');
      console.error('   3. Try adding 0.0.0.0/0 temporarily for testing');
    } else if (error.code === 'ETIMEDOUT') {
      console.error('💡 Timeout Solutions:');
      console.error('   1. Check your internet connection stability');
      console.error('   2. Try connecting from a different network');
      console.error('   3. Verify Atlas cluster is running');
    }
    
    console.error('🆘 Atlas Dashboard: https://cloud.mongodb.com/');
    process.exit(1);
  } finally {
    await client.close();
    console.log('🔌 Connection closed');
  }
}

// Run the test
testAtlasConnection().catch(console.error);
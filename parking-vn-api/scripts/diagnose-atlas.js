// MongoDB Atlas Diagnostic Script
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function diagnoseAtlasConnection() {
  console.log('🔍 MongoDB Atlas Connection Diagnostics');
  console.log('=====================================\n');
  
  // Check environment variables
  console.log('1️⃣ Environment Variables Check:');
  const mongoUri = process.env.MONGODB_URI;
  const mongoPassword = process.env.MONGODB_PASSWORD;
  
  console.log(`   MONGODB_URI exists: ${!!mongoUri}`);
  console.log(`   MONGODB_PASSWORD exists: ${!!mongoPassword}`);
  console.log(`   Password length: ${mongoPassword?.length || 0} characters`);
  
  if (!mongoUri || !mongoPassword) {
    console.error('❌ Missing required environment variables');
    return;
  }
  
  // Parse connection string
  console.log('\n2️⃣ Connection String Analysis:');
  try {
    const url = new URL(mongoUri.replace('<db_password>', 'PLACEHOLDER'));
    console.log(`   Protocol: ${url.protocol}`);
    console.log(`   Host: ${url.hostname}`);
    console.log(`   Database: ${url.pathname.slice(1) || 'Not specified'}`);
    console.log(`   App Name: ${url.searchParams.get('appName') || 'Not specified'}`);
  } catch (error) {
    console.error(`   ❌ Invalid URI format: ${error.message}`);
    return;
  }
  
  // Test different connection approaches
  console.log('\n3️⃣ Connection Tests:');
  
  // Test 1: Basic connection
  await testConnection('Basic Connection', {
    uri: mongoUri.replace('<db_password>', encodeURIComponent(mongoPassword)),
    options: {
      serverSelectionTimeoutMS: 5000,
    }
  });
  
  // Test 2: Connection with explicit auth
  await testConnection('Explicit Auth', {
    uri: mongoUri.replace('<db_password>', encodeURIComponent(mongoPassword)),
    options: {
      serverSelectionTimeoutMS: 5000,
      authSource: 'admin',
      ssl: true,
    }
  });
  
  // Test 3: Connection to admin database
  const adminUri = mongoUri.replace('parking-vn', 'admin').replace('<db_password>', encodeURIComponent(mongoPassword));
  await testConnection('Admin Database', {
    uri: adminUri,
    options: {
      serverSelectionTimeoutMS: 5000,
      authSource: 'admin',
    }
  });
  
  // Test 4: Alternative formats
  const altPassword = mongoPassword.replace(/[^a-zA-Z0-9]/g, ''); // Remove special chars
  if (altPassword !== mongoPassword) {
    console.log('\n4️⃣ Testing without special characters:');
    await testConnection('No Special Chars', {
      uri: mongoUri.replace('<db_password>', altPassword),
      options: {
        serverSelectionTimeoutMS: 5000,
      }
    });
  }
  
  console.log('\n📋 Troubleshooting Checklist:');
  console.log('   □ 1. Check Atlas Dashboard > Database Access > Database Users');
  console.log('   □ 2. Verify user "tuankhoaanh2104" exists and is enabled');
  console.log('   □ 3. Confirm user has "readWriteAnyDatabase" or specific database permissions');
  console.log('   □ 4. Check Network Access > IP Access List');
  console.log('   □ 5. Add 0.0.0.0/0 temporarily to allow all IPs');
  console.log('   □ 6. Ensure cluster is not paused');
  console.log('   □ 7. Try creating a new database user with a simple password');
  
  console.log('\n🌐 Atlas Dashboard: https://cloud.mongodb.com/');
  console.log('📖 Docs: https://docs.atlas.mongodb.com/tutorial/create-mongodb-user-for-cluster/');
}

async function testConnection(testName, { uri, options }) {
  console.log(`\n   Testing: ${testName}`);
  
  const client = new MongoClient(uri, {
    maxPoolSize: 1,
    ...options
  });
  
  try {
    await client.connect();
    const admin = client.db().admin();
    await admin.ping();
    console.log(`   ✅ ${testName}: SUCCESS`);
    
    // Try to list databases
    const dbs = await admin.listDatabases();
    console.log(`   📊 Databases accessible: ${dbs.databases.length}`);
    
    return true;
  } catch (error) {
    console.log(`   ❌ ${testName}: FAILED`);
    console.log(`      Error: ${error.message}`);
    console.log(`      Code: ${error.code || 'N/A'}`);
    return false;
  } finally {
    await client.close();
  }
}

// Run diagnostics
diagnoseAtlasConnection().catch(console.error);
const { MongoClient } = require('mongodb');
require('dotenv').config();

async function checkData() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db('parking-vn');
    
    console.log('📊 Checking parking lots...');
    const lots = await db.collection('parkinglots').find({}).toArray();
    console.log(`Found ${lots.length} lots`);
    lots.forEach(lot => {
      console.log(`  - ${lot.name}: verified=${lot.isVerified}, status=${lot.status}, totalSpots=${lot.layout?.totalSpots}`);
      console.log(`    Location: ${lot.location?.coordinates}`);
      console.log(`    ID: ${lot._id}`);
    });
    
    console.log('\n📊 Checking parking spots...');
    const spots = await db.collection('parkingspots').find({}).toArray();
    console.log(`Found ${spots.length} spots`);
    spots.slice(0, 10).forEach(spot => {  // Show first 10 spots
      console.log(`  - ${spot.spotName}: ${spot.status} (lotId: ${spot.lotId})`);
    });
    
    if (spots.length > 10) {
      console.log(`  ... and ${spots.length - 10} more spots`);
    }
    
    console.log('\n📊 Checking users...');
    const users = await db.collection('users').find({}).toArray();
    console.log(`Found ${users.length} users`);
    users.forEach(user => {
      console.log(`  - ${user.phoneNumber}: ${user.role}, verified=${user.isVerified}`);
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.close();
  }
}

checkData().catch(console.error);
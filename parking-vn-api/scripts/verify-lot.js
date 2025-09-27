const { MongoClient } = require('mongodb');
require('dotenv').config();

async function verifyLatestLot() {
  const client = new MongoClient(process.env.MONGODB_URI);
  
  try {
    await client.connect();
    const db = client.db('parking-vn');
    
    // Find the latest unverified lot
    const lot = await db.collection('parkinglots')
      .findOne(
        { isVerified: false },
        { sort: { createdAt: -1 } }
      );
    
    if (!lot) {
      console.log('❌ No unverified lots found');
      return;
    }
    
    console.log(`📍 Found lot: ${lot.name} (ID: ${lot._id})`);
    console.log(`📊 Status: verified=${lot.isVerified}, totalSpots=${lot.layout?.totalSpots}`);
    
    // Verify the lot
    const result = await db.collection('parkinglots').updateOne(
      { _id: lot._id },
      { 
        $set: { 
          isVerified: true, 
          verifiedAt: new Date(),
          verifiedBy: 'test-script'
        } 
      }
    );
    
    if (result.modifiedCount > 0) {
      console.log('✅ Lot verified successfully!');
      console.log('🔍 Now it should appear in nearby searches');
    } else {
      console.log('❌ Failed to verify lot');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.close();
  }
}

verifyLatestLot().catch(console.error);
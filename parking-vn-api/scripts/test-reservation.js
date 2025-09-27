const axios = require('axios');

async function testReservation() {
  try {
    console.log('🔐 Logging in as user...');
    // Login as user to get token
    const loginResult = await axios.post('http://localhost:3000/auth/login', {
      phoneNumber: '+84987654321',
      otpCode: '123456'
    });
    
    const token = loginResult.data.accessToken;
    console.log('✅ Got user token');
    
    console.log('🎫 Creating reservation...');
    // Create reservation with start time 1 minute in the future
    const startTime = new Date(Date.now() + 60 * 1000); // 1 minute from now
    const reservationResult = await axios.post('http://localhost:3000/reservations', {
      lotId: '68d78f6ce2ecd42a89309c85',
      spotName: 'B2', // Try a different spot
      duration: 120,
      startTime: startTime.toISOString()
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log('✅ Reservation successful!');
    console.log('📊 Full response:', JSON.stringify(reservationResult.data, null, 2));
    
    // Test getting reservations
    console.log('\n📋 Getting user reservations...');
    const reservationsResult = await axios.get('http://localhost:3000/reservations', {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    console.log(`✅ Found ${reservationsResult.data.reservations?.length || 0} reservations`);
    
  } catch (error) {
    console.log('❌ Error:', error.response?.data || error.message);
  }
}

testReservation();
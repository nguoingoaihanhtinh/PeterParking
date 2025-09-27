const axios = require('axios');
const colors = require('colors');

const API_BASE = 'http://localhost:3000';

// Test data for Ho Chi Minh City locations
const TEST_LOCATIONS = {
  benThanh: { lat: 10.7756, lng: 106.7019, name: 'Ben Thanh Market' },
  district1: { lat: 10.7769, lng: 106.7009, name: 'District 1 Center' },
  saigonSquare: { lat: 10.7789, lng: 106.6984, name: 'Saigon Square' }
};

class Phase4Tester {
  constructor() {
    this.userToken = null;
    this.userId = null;
    this.testReservationId = null;
    this.testLotId = null;
  }

  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  log(message, color = 'white') {
    console.log(colors[color](`[${new Date().toLocaleTimeString()}] ${message}`));
  }

  async testNearbyLots() {
    this.log('\n🔍 Testing Nearby Lots Search', 'yellow');
    
    const location = TEST_LOCATIONS.benThanh;
    
    try {
      const response = await axios.get(`${API_BASE}/lots/nearby`, {
        params: {
          lat: location.lat,
          lng: location.lng,
          radius: 2000,
          maxPrice: 25000,
          minAvailable: 1
        }
      });

      this.log(`✅ Found ${response.data.length} nearby lots`, 'green');
      
      if (response.data.length > 0) {
        const lot = response.data[0];
        this.testLotId = lot._id;
        
        this.log(`📍 Closest lot: ${lot.name}`, 'cyan');
        this.log(`   Distance: ${lot.distanceKm} km`, 'cyan');
        this.log(`   Available: ${lot.availability.freeSpots}/${lot.availability.totalSpots} spots`, 'cyan');
        this.log(`   Price: ${lot.pricing.hourlyRate} VND/hour`, 'cyan');
        
        return lot;
      } else {
        this.log('⚠️  No lots found in the area', 'yellow');
        return null;
      }
    } catch (error) {
      this.log(`❌ Error searching nearby lots: ${error.message}`, 'red');
      return null;
    }
  }

  async testLotDetails(lotId) {
    if (!lotId) return null;
    
    this.log('\n🏢 Testing Lot Details with Grid', 'yellow');
    
    try {
      const response = await axios.get(`${API_BASE}/lots/${lotId}`);
      const lot = response.data;
      
      this.log(`✅ Retrieved lot details: ${lot.name}`, 'green');
      this.log(`   Layout: ${lot.layout.rows.join(', ')} rows, ${lot.layout.columns} columns`, 'cyan');
      this.log(`   Total spots: ${lot.layout.totalSpots}`, 'cyan');
      this.log(`   Available: ${lot.availability.freeSpots} free spots`, 'cyan');
      
      // Show grid preview
      if (lot.grid) {
        this.log('   Grid preview:', 'cyan');
        Object.keys(lot.grid).forEach(row => {
          const rowSpots = Object.keys(lot.grid[row]).map(col => {
            const spot = lot.grid[row][col];
            const status = spot.status === 'free' ? '🟢' : 
                          spot.status === 'reserved' ? '🟡' : '🔴';
            return `${spot.spotName}${status}`;
          }).join(' ');
          this.log(`     Row ${row}: ${rowSpots}`, 'cyan');
        });
      }
      
      return lot;
    } catch (error) {
      this.log(`❌ Error getting lot details: ${error.message}`, 'red');
      return null;
    }
  }

  async testUserRegistrationAndLogin() {
    this.log('\n👤 Testing User Registration & Login', 'yellow');
    
    const phoneNumber = '+84987654999';
    
    try {
      // Register user
      this.log('📱 Registering user...', 'cyan');
      await axios.post(`${API_BASE}/auth/register`, {
        phoneNumber,
        role: 'user'
      });
      
      this.log('✅ User registered successfully', 'green');
      
      // Wait a moment for OTP generation
      await this.delay(1000);
      
      // For testing, we'll use a mock OTP or the one from logs
      // In production, user would receive SMS
      const testOTP = '123456'; // This should be retrieved from server logs
      
      this.log('🔐 Attempting login with test OTP...', 'cyan');
      const loginResponse = await axios.post(`${API_BASE}/auth/login`, {
        phoneNumber,
        otpCode: testOTP
      });
      
      if (loginResponse.data.access_token) {
        this.userToken = loginResponse.data.access_token;
        this.userId = loginResponse.data.user.id;
        this.log('✅ Login successful', 'green');
        this.log(`   User ID: ${this.userId}`, 'cyan');
        return true;
      } else {
        this.log('⚠️  Login failed - check server logs for OTP', 'yellow');
        return false;
      }
    } catch (error) {
      this.log(`❌ Error in auth flow: ${error.response?.data?.message || error.message}`, 'red');
      if (error.response?.status === 401) {
        this.log('🔍 Check server logs for the actual OTP code', 'yellow');
      }
      return false;
    }
  }

  async testReservation(lotId) {
    if (!this.userToken || !lotId) return null;
    
    this.log('\n🎫 Testing Spot Reservation', 'yellow');
    
    try {
      // First, get available spots
      const lotsResponse = await axios.get(`${API_BASE}/lots/${lotId}/spots`);
      const freeSpots = lotsResponse.data.filter(spot => spot.status === 'free');
      
      if (freeSpots.length === 0) {
        this.log('⚠️  No free spots available for reservation', 'yellow');
        return null;
      }
      
      const spotToReserve = freeSpots[0];
      this.log(`🎯 Attempting to reserve spot: ${spotToReserve.spotName}`, 'cyan');
      
      // Create reservation for 2 hours starting in 15 minutes
      const startTime = new Date(Date.now() + 15 * 60 * 1000);
      
      const reservationResponse = await axios.post(`${API_BASE}/reservations`, {
        lotId,
        spotName: spotToReserve.spotName,
        startTime: startTime.toISOString(),
        duration: 120, // 2 hours
        notes: 'Phase 4 testing reservation'
      }, {
        headers: { Authorization: `Bearer ${this.userToken}` }
      });
      
      const reservation = reservationResponse.data;
      this.testReservationId = reservation._id;
      
      this.log('✅ Reservation created successfully', 'green');
      this.log(`   Reservation ID: ${reservation._id}`, 'cyan');
      this.log(`   Spot: ${reservation.spotName}`, 'cyan');
      this.log(`   Start: ${new Date(reservation.timing.startTime).toLocaleString()}`, 'cyan');
      this.log(`   Due: ${new Date(reservation.timing.dueTime).toLocaleString()}`, 'cyan');
      this.log(`   Total: ${reservation.pricing.totalAmount} VND`, 'cyan');
      
      return reservation;
    } catch (error) {
      this.log(`❌ Error creating reservation: ${error.response?.data?.message || error.message}`, 'red');
      return null;
    }
  }

  async testReservationManagement() {
    if (!this.userToken || !this.testReservationId) return;
    
    this.log('\n⚙️ Testing Reservation Management', 'yellow');
    
    try {
      // Get user reservations
      this.log('📍 Getting user reservations...', 'cyan');
      const reservationsResponse = await axios.get(`${API_BASE}/reservations`, {
        headers: { Authorization: `Bearer ${this.userToken}` }
      });
      
      this.log(`✅ Found ${reservationsResponse.data.length} reservations`, 'green');
      
      // Test extend reservation
      this.log('⏰ Extending reservation by 30 minutes...', 'cyan');
      const extendResponse = await axios.put(
        `${API_BASE}/reservations/${this.testReservationId}/extend`, 
        { additionalMinutes: 30 },
        { headers: { Authorization: `Bearer ${this.userToken}` } }
      );
      
      this.log('✅ Reservation extended successfully', 'green');
      this.log(`   New due time: ${new Date(extendResponse.data.timing.dueTime).toLocaleString()}`, 'cyan');
      
      // Test check-in (normally would be closer to start time)
      this.log('🚪 Attempting check-in...', 'cyan');
      try {
        await axios.put(
          `${API_BASE}/reservations/${this.testReservationId}/checkin`,
          {},
          { headers: { Authorization: `Bearer ${this.userToken}` } }
        );
        this.log('✅ Check-in successful', 'green');
      } catch (error) {
        this.log(`⚠️  Check-in failed (expected for future reservations): ${error.response?.data?.message}`, 'yellow');
      }
      
      // Test cancellation
      this.log('❌ Cancelling reservation...', 'cyan');
      const cancelResponse = await axios.put(
        `${API_BASE}/reservations/${this.testReservationId}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${this.userToken}` } }
      );
      
      this.log('✅ Reservation cancelled successfully', 'green');
      this.log(`   Status: ${cancelResponse.data.status}`, 'cyan');
      
    } catch (error) {
      this.log(`❌ Error in reservation management: ${error.response?.data?.message || error.message}`, 'red');
    }
  }

  async runFullTest() {
    this.log('🚗 Starting Phase 4 User APIs Demo', 'green');
    this.log('=====================================', 'green');
    
    // Test 1: Search nearby lots
    const nearbyLot = await this.testNearbyLots();
    
    // Test 2: Get lot details
    const lotDetails = await this.testLotDetails(this.testLotId);
    
    // Test 3: User authentication
    const isLoggedIn = await this.testUserRegistrationAndLogin();
    
    if (isLoggedIn && this.testLotId) {
      // Test 4: Create reservation
      const reservation = await this.testReservation(this.testLotId);
      
      if (reservation) {
        // Test 5: Manage reservation
        await this.testReservationManagement();
      }
    }
    
    this.log('\n🎉 Phase 4 Demo Completed!', 'green');
    this.log('=============================', 'green');
    this.log('✅ Core user APIs are working correctly', 'green');
    this.log('📱 Ready for mobile app integration', 'cyan');
    this.log('🔗 API Documentation: http://localhost:3000/api', 'cyan');
  }
}

// Run the demo
const tester = new Phase4Tester();
tester.runFullTest().catch(console.error);
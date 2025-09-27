const axios = require('axios');
require('dotenv').config();

const API_BASE = 'http://localhost:3000';

// Colors for console output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  reset: '\x1b[0m',
};

class APITester {
  constructor() {
    this.tokens = {};
    this.createdData = {
      users: [],
      lots: [],
      reservations: []
    };
  }

  log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
  }

  async makeRequest(method, endpoint, data = null, token = null) {
    try {
      const config = {
        method,
        url: `${API_BASE}${endpoint}`,
        headers: {},
      };

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      if (data) {
        config.data = data;
        config.headers['Content-Type'] = 'application/json';
      }

      const response = await axios(config);
      return { success: true, data: response.data, status: response.status };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data || error.message,
        status: error.response?.status || 500,
      };
    }
  }

  async testHealthCheck() {
    this.log('\n🏥 Testing Health Check', 'cyan');
    const result = await this.makeRequest('GET', '/');
    
    if (result.success) {
      this.log('✅ Health check passed', 'green');
      return true;
    } else {
      this.log('❌ Health check failed', 'red');
      return false;
    }
  }

  async testUserRegistration() {
    this.log('\n👤 Testing User Registration & Authentication', 'cyan');
    
    const testUsers = [
      {
        phoneNumber: '+84987654321',
        role: 'user',
        name: 'Test User',
        preferredLanguage: 'vi'
      },
      {
        phoneNumber: '+84901234567', // Valid Vietnamese mobile number
        role: 'provider',
        name: 'Test Provider',
        preferredLanguage: 'en'
      }
    ];

    for (const userData of testUsers) {
      // Register user
      this.log(`📝 Registering ${userData.role}: ${userData.phoneNumber}`, 'yellow');
      const registerResult = await this.makeRequest('POST', '/auth/register', userData);
      
      if (registerResult.success) {
        this.log(`✅ Registration successful for ${userData.phoneNumber}`, 'green');
        
        // Login with OTP
        this.log(`🔐 Logging in with OTP...`, 'yellow');
        const loginResult = await this.makeRequest('POST', '/auth/login', {
          phoneNumber: userData.phoneNumber,
          otpCode: '123456' // Test OTP
        });
        
        if (loginResult.success) {
          this.log(`✅ Login successful for ${userData.phoneNumber}`, 'green');
          this.tokens[userData.role] = loginResult.data.accessToken;
          this.createdData.users.push(loginResult.data.user);
        } else {
          this.log(`❌ Login failed for ${userData.phoneNumber}: ${JSON.stringify(loginResult.error)}`, 'red');
        }
      } else {
        if (registerResult.error?.message?.includes('already registered')) {
          this.log(`⚠️ User already exists, trying login...`, 'yellow');
          const loginResult = await this.makeRequest('POST', '/auth/login', {
            phoneNumber: userData.phoneNumber,
            otpCode: '123456'
          });
          
          if (loginResult.success) {
            this.log(`✅ Login successful for existing user`, 'green');
            this.tokens[userData.role] = loginResult.data.accessToken;
          }
        } else {
          this.log(`❌ Registration failed: ${JSON.stringify(registerResult.error)}`, 'red');
        }
      }
    }
  }

  async testParkingLotCreation() {
    this.log('\n🏢 Testing Parking Lot Creation (Provider)', 'cyan');
    
    if (!this.tokens.provider) {
      this.log('❌ No provider token available', 'red');
      return;
    }

    const lotData = {
      name: 'Test Plaza Parking',
      description: 'Test parking lot for API validation',
      lat: 10.7756,
      lng: 106.7017,
      address: {
        street: '123 Test Street',
        district: 'District 1',
        city: 'Ho Chi Minh City'
      },
      pricing: {
        hourlyRate: 15000,
        reservationFee: 25000
      },
      layout: {
        rows: ['A', 'B', 'C'],
        columns: 5
      },
      operatingHours: {
        open: '06:00',
        close: '22:00'
      },
      features: ['covered', 'security']
    };

    this.log('🏗️ Creating parking lot...', 'yellow');
    const result = await this.makeRequest('POST', '/provider/lots', lotData, this.tokens.provider);
    
    if (result.success) {
      this.log('✅ Parking lot created successfully', 'green');
      // Remove debug logging for cleaner output
      const lotData = result.data.lot || result.data;
      const lotId = lotData._id || lotData.id;
      this.log(`📍 Lot ID: ${lotId}`, 'blue');
      this.createdData.lots.push({ ...lotData, _id: lotId });
      return lotId;
    } else {
      this.log(`❌ Lot creation failed: ${JSON.stringify(result.error)}`, 'red');
      return null;
    }
  }

  async testNearbyLotsSearch() {
    this.log('\n🔍 Testing Nearby Lots Search (User)', 'cyan');
    
    // Test coordinates near HCMC
    const testLocation = {
      lat: 10.7756,
      lng: 106.7017,
      radius: 5000 // 5km
    };

    this.log(`📍 Searching near coordinates: ${testLocation.lat}, ${testLocation.lng}`, 'yellow');
    const result = await this.makeRequest('GET', 
      `/lots/nearby?lat=${testLocation.lat}&lng=${testLocation.lng}&radius=${testLocation.radius}`
    );
    
    if (result.success) {
      // The API returns an array directly, not wrapped in a 'lots' property
      const lots = Array.isArray(result.data) ? result.data : result.data.lots || [];
      this.log(`✅ Found ${lots.length} nearby lots`, 'green');
      
      if (lots.length > 0) {
        lots.forEach((lot, index) => {
          this.log(`   ${index + 1}. ${lot.name} - ${lot.distanceKm}km - ${lot.availability?.freeSpots}/${lot.availability?.totalSpots} spots`, 'blue');
        });
      }
      
      return lots;
    } else {
      this.log(`❌ Nearby search failed: ${JSON.stringify(result.error)}`, 'red');
      return [];
    }
  }

  async testLotDetails() {
    this.log('\n🏢 Testing Lot Details & Grid View', 'cyan');
    
    if (this.createdData.lots.length === 0) {
      this.log('❌ No lots available for testing', 'red');
      return;
    }

    const lotId = this.createdData.lots[0]._id;
    this.log(`🔍 Getting details for lot: ${lotId}`, 'yellow');
    
    const result = await this.makeRequest('GET', `/lots/${lotId}`);
    
    if (result.success) {
      this.log('✅ Lot details retrieved successfully', 'green');
      this.log(`📊 Layout: ${result.data.layout?.rows?.join(', ')} with ${result.data.layout?.columns} columns`, 'blue');
      
      // Test spots endpoint
      this.log('🔍 Getting lot spots...', 'yellow');
      const spotsResult = await this.makeRequest('GET', `/lots/${lotId}/spots`);
      
      if (spotsResult.success) {
        // The API returns an array directly, not wrapped in a 'spots' property
        const spots = Array.isArray(spotsResult.data) ? spotsResult.data : spotsResult.data.spots || [];
        this.log(`✅ Found ${spots.length} parking spots`, 'green');
        
        // Show grid visualization
        if (spots.length > 0) {
          this.visualizeGrid(spots, result.data.layout);
        }
      }
      
      return result.data;
    } else {
      this.log(`❌ Lot details failed: ${JSON.stringify(result.error)}`, 'red');
      return null;
    }
  }

  visualizeGrid(spots, layout) {
    this.log('\n🎯 Parking Grid Visualization:', 'cyan');
    
    if (!layout?.rows || !layout?.columns) {
      this.log('❌ Invalid layout data', 'red');
      return;
    }

    // Group spots by row
    const spotsByRow = {};
    spots.forEach(spot => {
      const row = spot.spotName.charAt(0);
      if (!spotsByRow[row]) spotsByRow[row] = [];
      spotsByRow[row].push(spot);
    });

    // Display each row
    layout.rows.forEach(row => {
      const rowSpots = spotsByRow[row] || [];
      rowSpots.sort((a, b) => {
        const aNum = parseInt(a.spotName.slice(1));
        const bNum = parseInt(b.spotName.slice(1));
        return aNum - bNum;
      });

      let rowDisplay = `Row ${row}: `;
      for (let col = 1; col <= layout.columns; col++) {
        const spot = rowSpots.find(s => s.spotName === `${row}${col}`);
        if (spot) {
          const status = spot.status === 'free' ? '🟢' : spot.status === 'reserved' ? '🟡' : '🔴';
          rowDisplay += `${spot.spotName}${status} `;
        } else {
          rowDisplay += `${row}${col}❓ `;
        }
      }
      this.log(rowDisplay, 'blue');
    });
  }

  async testReservation() {
    this.log('\n🎫 Testing Parking Reservation', 'cyan');
    
    if (!this.tokens.user || this.createdData.lots.length === 0) {
      this.log('❌ Missing user token or lots for reservation test', 'red');
      return;
    }

    const lotId = this.createdData.lots[0]._id;
    const reservationData = {
      lotId: lotId,
      spotName: 'A1',
      duration: 120, // 2 hours
      startTime: new Date().toISOString()
    };

    this.log(`🎯 Reserving spot ${reservationData.spotName} for ${reservationData.duration} minutes`, 'yellow');
    
    const result = await this.makeRequest('POST', '/reservations', reservationData, this.tokens.user);
    
    if (result.success) {
      this.log('✅ Reservation created successfully', 'green');
      this.log(`📝 Reservation ID: ${result.data._id}`, 'blue');
      this.log(`⏰ Due time: ${result.data.dueTime}`, 'blue');
      this.createdData.reservations.push(result.data);
      
      return result.data._id;
    } else {
      this.log(`❌ Reservation failed: ${JSON.stringify(result.error)}`, 'red');
      return null;
    }
  }

  async testReservationManagement() {
    this.log('\n🎮 Testing Reservation Management', 'cyan');
    
    if (!this.tokens.user || this.createdData.reservations.length === 0) {
      this.log('❌ No reservations available for testing', 'red');
      return;
    }

    const reservationId = this.createdData.reservations[0]._id;

    // Test get reservations
    this.log('📋 Getting user reservations...', 'yellow');
    const listResult = await this.makeRequest('GET', '/reservations', null, this.tokens.user);
    
    if (listResult.success) {
      this.log(`✅ Found ${listResult.data.reservations?.length || 0} user reservations`, 'green');
    }

    // Test get specific reservation
    this.log(`🔍 Getting reservation details: ${reservationId}`, 'yellow');
    const detailResult = await this.makeRequest('GET', `/reservations/${reservationId}`, null, this.tokens.user);
    
    if (detailResult.success) {
      this.log('✅ Reservation details retrieved', 'green');
      this.log(`📊 Status: ${detailResult.data.status}`, 'blue');
    }

    // Test check-in
    this.log('🚗 Testing check-in...', 'yellow');
    const checkinResult = await this.makeRequest('PUT', `/reservations/${reservationId}/checkin`, null, this.tokens.user);
    
    if (checkinResult.success) {
      this.log('✅ Check-in successful', 'green');
    } else {
      this.log(`❌ Check-in failed: ${JSON.stringify(checkinResult.error)}`, 'red');
    }
  }

  async runAllTests() {
    console.log('\n🚀 Starting Comprehensive API Testing for ParkingVN\n');
    console.log('=' .repeat(60));

    try {
      // Test 1: Health Check
      const healthOk = await this.testHealthCheck();
      if (!healthOk) {
        this.log('❌ Health check failed - stopping tests', 'red');
        return;
      }

      // Test 2: User Registration & Auth
      await this.testUserRegistration();

      // Test 3: Parking Lot Creation
      await this.testParkingLotCreation();

      // Test 4: Nearby Search
      await this.testNearbyLotsSearch();

      // Test 5: Lot Details
      await this.testLotDetails();

      // Test 6: Reservation
      await this.testReservation();

      // Test 7: Reservation Management
      await this.testReservationManagement();

      console.log('\n' + '=' .repeat(60));
      this.log('🎉 API Testing Complete!', 'green');
      
      // Summary
      this.log('\n📊 Test Summary:', 'cyan');
      this.log(`👥 Users created/logged in: ${Object.keys(this.tokens).length}`, 'blue');
      this.log(`🏢 Lots created: ${this.createdData.lots.length}`, 'blue');
      this.log(`🎫 Reservations made: ${this.createdData.reservations.length}`, 'blue');

    } catch (error) {
      this.log(`💥 Unexpected error: ${error.message}`, 'red');
      console.error(error);
    }
  }
}

// Run the tests
const tester = new APITester();
tester.runAllTests().catch(console.error);
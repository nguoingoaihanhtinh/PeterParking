#!/usr/bin/env node

/**
 * Test Parking Lots Functionality
 * Tests Phase 3: Core parking lot creation, layout generation, and geospatial queries
 */

const axios = require('axios');
require('dotenv').config();

const API_BASE = 'http://localhost:3000';
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Test data for Vietnam locations
const TEST_LOCATIONS = {
  hochiminh: {
    name: 'District 1 Business Lot',
    description: 'Premium parking in downtown HCMC',
    location: {
      type: 'Point',
      coordinates: [106.7017, 10.7769] // [lng, lat] Nguyen Hue Walking Street
    },
    address: {
      street: '123 Nguyen Hue',
      district: 'District 1',
      city: 'Ho Chi Minh City'
    },
    pricing: {
      hourlyRate: 15000,
      reservationFee: 5000,
      currency: 'VND'
    },
    layout: {
      rows: ['A', 'B', 'C'],
      columns: 8
    },
    operatingHours: {
      open: '06:00',
      close: '22:00',
      timezone: 'Asia/Ho_Chi_Minh'
    }
  },
  hanoi: {
    name: 'Old Quarter Parking',
    description: 'Convenient parking near Hoan Kiem Lake',
    location: {
      type: 'Point',
      coordinates: [105.8544, 21.0285] // [lng, lat] Hoan Kiem Lake area
    },
    address: {
      street: '45 Hang Bai',
      district: 'Hoan Kiem',
      city: 'Hanoi'
    },
    pricing: {
      hourlyRate: 12000,
      reservationFee: 3000,
      currency: 'VND'
    },
    layout: {
      rows: ['A', 'B'],
      columns: 10
    },
    operatingHours: {
      open: '05:30',
      close: '23:00',
      timezone: 'Asia/Ho_Chi_Minh'
    }
  },
  danang: {
    name: 'Beach Side Parking',
    description: 'Parking near My Khe Beach',
    location: {
      type: 'Point',
      coordinates: [108.2492, 16.0542] // [lng, lat] My Khe Beach area
    },
    address: {
      street: '100 Vo Nguyen Giap',
      district: 'Ngu Hanh Son',
      city: 'Da Nang'
    },
    pricing: {
      hourlyRate: 10000,
      reservationFee: 2000,
      currency: 'VND'
    },
    layout: {
      rows: ['A', 'B', 'C', 'D'],
      columns: 6
    },
    operatingHours: {
      open: '07:00',
      close: '21:00',
      timezone: 'Asia/Ho_Chi_Minh'
    }
  }
};

class ParkingLotTester {
  constructor() {
    this.createdLots = [];
    this.authToken = null;
  }

  async login() {
    console.log('🔐 Getting authentication token...');
    
    try {
      // First register a provider
      const registerResponse = await axios.post(`${API_BASE}/auth/register`, {
        phoneNumber: '+84987654321',
        role: 'provider'
      });

      console.log('📱 Registration initiated, using test OTP...');
      
      // Get OTP from logs (in production this would come via SMS)
      const testOtp = '123456'; // You'll need to check server logs for actual OTP
      
      const loginResponse = await axios.post(`${API_BASE}/auth/verify-otp`, {
        phoneNumber: '+84987654321',
        otp: testOtp
      });

      this.authToken = loginResponse.data.access_token;
      console.log('✅ Authenticated as provider');
      
    } catch (error) {
      console.log('⚠️  Authentication failed, proceeding without token');
      console.log('💡 Note: Some tests may fail without proper authentication');
    }
  }

  getAuthHeaders() {
    return this.authToken ? {
      'Authorization': `Bearer ${this.authToken}`,
      'Content-Type': 'application/json'
    } : {
      'Content-Type': 'application/json'
    };
  }

  async testCreateParkingLot(locationKey) {
    console.log(`\n🏗️  Testing parking lot creation: ${locationKey}`);
    
    const lotData = TEST_LOCATIONS[locationKey];
    
    try {
      const response = await axios.post(
        `${API_BASE}/lots`,
        lotData,
        { headers: this.getAuthHeaders() }
      );

      const createdLot = response.data;
      this.createdLots.push(createdLot);
      
      console.log('✅ Lot created successfully:');
      console.log(`   📍 Name: ${createdLot.name}`);
      console.log(`   🌍 Location: ${createdLot.location.coordinates.join(', ')}`);
      console.log(`   💰 Hourly Rate: ${createdLot.pricing.hourlyRate} VND`);
      console.log(`   📊 Layout: ${createdLot.layout.rows.length} rows × ${createdLot.layout.columns} columns`);
      console.log(`   🔢 Total Spots: ${createdLot.layout.totalSpots}`);
      
      return createdLot;
      
    } catch (error) {
      console.error(`❌ Failed to create ${locationKey} lot:`, error.response?.data || error.message);
      return null;
    }
  }

  async testGetLotDetails(lotId) {
    console.log(`\n🔍 Testing lot details retrieval: ${lotId}`);
    
    try {
      const response = await axios.get(`${API_BASE}/lots/${lotId}`);
      const lot = response.data;
      
      console.log('✅ Lot details retrieved:');
      console.log(`   📍 ${lot.name} (${lot.address.city})`);
      console.log(`   ⏰ Hours: ${lot.operatingHours.open} - ${lot.operatingHours.close}`);
      console.log(`   📋 Status: ${lot.status}`);
      console.log(`   ✅ Verified: ${lot.isVerified}`);
      
      return lot;
      
    } catch (error) {
      console.error('❌ Failed to get lot details:', error.response?.data || error.message);
      return null;
    }
  }

  async testGeospatialQuery(centerLocation, radius = 50000) {
    console.log(`\n🗺️  Testing geospatial query:`);
    console.log(`   📍 Center: ${centerLocation.coordinates.join(', ')}`);
    console.log(`   📏 Radius: ${radius}m`);
    
    try {
      const [lng, lat] = centerLocation.coordinates;
      const response = await axios.get(`${API_BASE}/lots/nearby`, {
        params: { lat, lng, radius }
      });

      const nearbyLots = response.data;
      
      console.log(`✅ Found ${nearbyLots.length} nearby lots:`);
      nearbyLots.forEach((lot, index) => {
        console.log(`   ${index + 1}. ${lot.name}`);
        console.log(`      📏 Distance: ${Math.round(lot.distance)}m`);
        console.log(`      💰 Rate: ${lot.pricing.hourlyRate} VND/hour`);
        console.log(`      🅿️  Availability: ${lot.availability?.freeSpots || 'N/A'}/${lot.availability?.totalSpots || 'N/A'} spots`);
      });
      
      return nearbyLots;
      
    } catch (error) {
      console.error('❌ Geospatial query failed:', error.response?.data || error.message);
      return [];
    }
  }

  async testSpotGeneration(lotId) {
    console.log(`\n🎯 Testing parking spot generation for lot: ${lotId}`);
    
    try {
      const response = await axios.get(`${API_BASE}/lots/${lotId}/spots`);
      const spots = response.data;
      
      console.log(`✅ Generated ${spots.length} parking spots:`);
      
      // Group spots by row for display
      const spotsByRow = {};
      spots.forEach(spot => {
        const row = spot.position.row;
        if (!spotsByRow[row]) spotsByRow[row] = [];
        spotsByRow[row].push(spot);
      });
      
      Object.keys(spotsByRow).sort().forEach(row => {
        const rowSpots = spotsByRow[row].sort((a, b) => a.position.column - b.position.column);
        console.log(`   Row ${row}: ${rowSpots.map(s => s.spotName).join(', ')}`);
      });
      
      return spots;
      
    } catch (error) {
      console.error('❌ Failed to get parking spots:', error.response?.data || error.message);
      return [];
    }
  }

  async testSpotStatusUpdate(lotId, spotName, newStatus) {
    console.log(`\n🔄 Testing spot status update: ${spotName} → ${newStatus}`);
    
    try {
      // First find the spot
      const spotsResponse = await axios.get(`${API_BASE}/lots/${lotId}/spots`);
      const spot = spotsResponse.data.find(s => s.spotName === spotName);
      
      if (!spot) {
        console.error(`❌ Spot ${spotName} not found`);
        return null;
      }
      
      // Update spot status
      const updateData = {
        status: newStatus,
        occupancy: {
          isOccupied: newStatus !== 'free',
          occupancyType: 'walk-in'
        }
      };
      
      if (newStatus === 'occupied') {
        updateData.occupancy.dueTime = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours from now
      }
      
      const response = await axios.patch(
        `${API_BASE}/spots/${spot.id}`,
        updateData,
        { headers: this.getAuthHeaders() }
      );

      console.log(`✅ Spot ${spotName} updated to ${newStatus}`);
      console.log(`   🕐 Due time: ${response.data.occupancy.dueTime || 'N/A'}`);
      
      return response.data;
      
    } catch (error) {
      console.error(`❌ Failed to update spot ${spotName}:`, error.response?.data || error.message);
      return null;
    }
  }

  async testVietnamBounds() {
    console.log('\n🇻🇳 Testing Vietnam geographical bounds validation...');
    
    const testCases = [
      {
        name: 'Valid - Ho Chi Minh City',
        coordinates: [106.7017, 10.7769],
        expected: 'valid'
      },
      {
        name: 'Valid - Hanoi',
        coordinates: [105.8544, 21.0285],
        expected: 'valid'
      },
      {
        name: 'Invalid - Outside Vietnam (Bangkok)',
        coordinates: [100.5018, 13.7563],
        expected: 'invalid'
      },
      {
        name: 'Invalid - Outside Vietnam (Beijing)',
        coordinates: [116.4074, 39.9042],
        expected: 'invalid'
      }
    ];
    
    for (const testCase of testCases) {
      const [lng, lat] = testCase.coordinates;
      const lotData = {
        ...TEST_LOCATIONS.hochiminh,
        name: `Test Lot - ${testCase.name}`,
        location: {
          type: 'Point',
          coordinates: [lng, lat]
        }
      };
      
      try {
        await axios.post(`${API_BASE}/lots`, lotData, { headers: this.getAuthHeaders() });
        
        if (testCase.expected === 'invalid') {
          console.log(`⚠️  ${testCase.name}: Expected validation to fail, but it passed`);
        } else {
          console.log(`✅ ${testCase.name}: Validation passed correctly`);
        }
        
      } catch (error) {
        if (testCase.expected === 'invalid') {
          console.log(`✅ ${testCase.name}: Validation failed correctly`);
        } else {
          console.log(`❌ ${testCase.name}: Unexpected validation failure`);
        }
      }
    }
  }

  async runAllTests() {
    console.log('🚗 Starting ParkingVN Lot Management Tests\n');
    console.log('=' * 50);
    
    // Test 1: Authentication
    await this.login();
    await delay(1000);
    
    // Test 2: Create parking lots in major Vietnamese cities
    const hoChiMinhLot = await this.testCreateParkingLot('hochiminh');
    await delay(500);
    
    const hanoiLot = await this.testCreateParkingLot('hanoi');
    await delay(500);
    
    const daNangLot = await this.testCreateParkingLot('danang');
    await delay(500);
    
    // Test 3: Get lot details
    if (hoChiMinhLot) {
      await this.testGetLotDetails(hoChiMinhLot.id);
      await delay(500);
    }
    
    // Test 4: Test spot generation
    if (hoChiMinhLot) {
      await this.testSpotGeneration(hoChiMinhLot.id);
      await delay(500);
    }
    
    // Test 5: Update spot status
    if (hoChiMinhLot) {
      await this.testSpotStatusUpdate(hoChiMinhLot.id, 'A1', 'occupied');
      await delay(500);
      await this.testSpotStatusUpdate(hoChiMinhLot.id, 'B3', 'occupied');
      await delay(500);
    }
    
    // Test 6: Geospatial queries
    await this.testGeospatialQuery(TEST_LOCATIONS.hochiminh.location, 10000); // 10km radius
    await delay(500);
    
    await this.testGeospatialQuery(TEST_LOCATIONS.hanoi.location, 5000); // 5km radius
    await delay(500);
    
    // Test 7: Vietnam bounds validation
    await this.testVietnamBounds();
    
    console.log('\n' + '=' * 50);
    console.log('🎉 All tests completed!');
    console.log(`📊 Created ${this.createdLots.length} parking lots`);
    
    if (this.createdLots.length > 0) {
      console.log('\n💡 Test lots created:');
      this.createdLots.forEach((lot, index) => {
        console.log(`   ${index + 1}. ${lot.name} (ID: ${lot.id})`);
      });
      
      console.log('\n🧹 Cleanup: You can delete test lots via:');
      console.log('   DELETE /lots/{id} (requires authentication)');
    }
  }
}

// Check if server is running
async function checkServer() {
  try {
    await axios.get(`${API_BASE}/`);
    return true;
  } catch (error) {
    console.error('❌ Server is not running at http://localhost:3000');
    console.log('💡 Start the server with: npm run start:dev');
    return false;
  }
}

// Main execution
async function main() {
  const isServerRunning = await checkServer();
  if (!isServerRunning) {
    process.exit(1);
  }
  
  const tester = new ParkingLotTester();
  await tester.runAllTests();
}

// Run tests
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { ParkingLotTester, TEST_LOCATIONS };
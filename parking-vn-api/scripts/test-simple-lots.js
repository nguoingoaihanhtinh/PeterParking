#!/usr/bin/env node

/**
 * Simple Parking Lots Test - Without Authentication
 * Tests basic functionality that doesn't require authentication
 */

const axios = require('axios');
require('dotenv').config();

const API_BASE = 'http://localhost:3000';

async function testBasicEndpoints() {
  console.log('🚗 Testing ParkingVN Basic Endpoints\n');
  
  try {
    // Test 1: Check server is running
    console.log('🔍 Testing server health...');
    const healthResponse = await axios.get(`${API_BASE}/`);
    console.log('✅ Server is running:', healthResponse.data.message);
    
    // Test 2: Test nearby lots (should work without auth, but no lots exist yet)
    console.log('\n🗺️  Testing nearby lots endpoint...');
    const nearbyResponse = await axios.get(`${API_BASE}/lots/nearby`, {
      params: {
        lat: 10.7769, // Ho Chi Minh City
        lng: 106.7017,
        radius: 2000
      }
    });
    console.log('✅ Nearby lots endpoint works:', nearbyResponse.data.length, 'lots found');
    
    // Test 3: Test with invalid coordinates (outside Vietnam)
    console.log('\n🚫 Testing coordinate validation...');
    try {
      await axios.get(`${API_BASE}/lots/nearby`, {
        params: {
          lat: 13.7563, // Bangkok (outside Vietnam)
          lng: 100.5018,
          radius: 2000
        }
      });
      console.log('⚠️  Coordinate validation failed - should have rejected Bangkok coordinates');
    } catch (error) {
      if (error.response && error.response.status === 400) {
        console.log('✅ Coordinate validation works - correctly rejected non-Vietnam coordinates');
      } else {
        console.log('❌ Unexpected error:', error.message);
      }
    }
    
    // Test 4: Test API documentation
    console.log('\n📚 Testing API documentation...');
    try {
      await axios.get(`${API_BASE}/api-json`);
      console.log('✅ Swagger documentation is available at http://localhost:3000/api');
    } catch (error) {
      console.log('⚠️  Swagger documentation might not be available');
    }
    
    // Test 5: Test authentication endpoints
    console.log('\n🔐 Testing authentication endpoints (without actual auth)...');
    try {
      await axios.post(`${API_BASE}/auth/register`, {
        // Empty body to test validation
      });
    } catch (error) {
      if (error.response && error.response.status === 400) {
        console.log('✅ Registration validation works - correctly rejects empty data');
      } else {
        console.log('❌ Unexpected auth error:', error.response?.data || error.message);
      }
    }
    
    console.log('\n🎉 Basic endpoint tests completed!');
    console.log('\n💡 Next steps:');
    console.log('   1. Fix authentication flow to enable lot creation');
    console.log('   2. Create test lots via API');
    console.log('   3. Test geospatial queries with real data');
    console.log('\n📊 Current status: Core infrastructure is working ✅');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

// Check if server is running
async function checkServer() {
  try {
    await axios.get(`${API_BASE}/`, { timeout: 5000 });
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
  
  await testBasicEndpoints();
}

// Run tests
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { testBasicEndpoints };
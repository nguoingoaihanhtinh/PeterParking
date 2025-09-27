#!/usr/bin/env node

/**
 * Quick API Test Script for Postman Setup
 * Run: node test-postman.js
 */

const baseUrl = 'http://localhost:3000';

async function testEndpoints() {
  console.log('🧪 Testing ParkingVN API endpoints...\n');

  try {
    // Test 1: Health check
    const healthResponse = await fetch(baseUrl);
    const healthText = await healthResponse.text();
    console.log('✅ Health Check:', healthText);

    // Test 2: Register user
    const registerResponse = await fetch(`${baseUrl}/users/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phoneNumber: '+84987654321',
        role: 'user'
      })
    });
    const registerData = await registerResponse.json();
    console.log('📱 User Registration:', registerResponse.status, registerData);

    // Test 3: Login (will fail without real OTP, but should show structure)
    const loginResponse = await fetch(`${baseUrl}/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phoneNumber: '+84987654321',
        otpCode: '123456'
      })
    });
    const loginData = await loginResponse.json();
    console.log('🔐 User Login:', loginResponse.status, loginData);

    console.log('\n🎉 API is ready for Postman testing!');
    console.log('📍 Base URL:', baseUrl);
    console.log('📊 Use the examples above in Postman');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Run if this file is executed directly
if (require.main === module) {
  testEndpoints();
}
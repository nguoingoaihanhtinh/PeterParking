# 🚗 ParkingVN API - Mobile Parking System for Vietnam

[![API Status](https://img.shields.io/badge/API-Fully%20Functional-brightgreen)](http://localhost:3000)
[![Testing](https://img.shields.io/badge/Testing-Comprehensive-blue)](./API-TESTING-RESULTS.md)
[![Compliance](https://img.shields.io/badge/Constitutional-Compliant-gold)](./.specify/constitution.md)
[![Vietnam](https://img.shields.io/badge/Market-Vietnam%20Ready-red)](https://github.com/vietnam-flag)

## 🎯 Overview

ParkingVN is a **real-time mobile parking availability system** designed specifically for Vietnam's urban parking challenges. The system enables users to find, visualize, and reserve specific parking spots while ensuring constitutional compliance with Vietnamese data protection laws.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (already configured: tuanK cluster)
- Redis (for caching and rate limiting)

### Environment Setup
1. Copy .env.example to .env
2. Update your MongoDB Atlas password:
   MONGODB_PASSWORD=your_actual_mongodb_password

### Installation & Development
npm install              # Install dependencies
npm run start:dev        # Start development server
npm run build           # Build for production
docker-compose up -d    # Run with Docker (uses Atlas + local Redis)

## 🗄️ Database Configuration

### MongoDB Atlas Connection
- Cluster: tuanK (tuank.7gvxp.mongodb.net)
- Database: parking-vn
- User: tuankhoaanh2104
- Region: Optimized for Vietnam deployment

### Initialize Atlas Database
mongosh "mongodb+srv://tuank.7gvxp.mongodb.net/" --apiVersion 1 --username tuankhoaanh2104 < scripts/atlas-init.js

## 🇻🇳 Constitutional Compliance
This system adheres to Vietnam's data protection laws and maintains provider autonomy while ensuring data accuracy and equal access for all users.

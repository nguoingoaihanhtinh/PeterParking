# ParkingVN Mobile App

A React Native mobile application for finding and reserving parking spots in Vietnam.

## Features

- 🗺️ **Real-time Map**: Find nearby parking lots with live availability
- 📱 **Phone Authentication**: SMS OTP login for Vietnamese phone numbers
- 🚗 **Spot Reservation**: Reserve specific parking spots with visual grid selection
- 📊 **Provider Dashboard**: Manage parking lots and view analytics (for providers)
- 🔄 **Real-time Updates**: Live spot availability updates
- 🌍 **Vietnam-focused**: Optimized for Vietnamese addresses and phone numbers

## Architecture

- **Frontend**: React Native with Expo
- **Navigation**: React Navigation v6 with bottom tabs
- **Maps**: React Native Maps with location services
- **State Management**: Context API for authentication
- **Styling**: StyleSheet with responsive design
- **TypeScript**: Full type safety throughout the app

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── AuthModal.tsx    # Phone + OTP authentication
│   ├── LotDetailsModal.tsx  # Parking lot details with spot grid
│   ├── SpotGrid.tsx     # Visual parking spot grid
│   └── ...
├── screens/             # Main app screens
│   ├── MapScreen.tsx    # Map with nearby parking lots
│   ├── ReservationsScreen.tsx  # User's booking history
│   ├── ProfileScreen.tsx      # User profile and settings
│   └── ProviderDashboardScreen.tsx  # Provider management
├── services/            # API and business logic
│   ├── api.ts          # REST API client
│   └── AuthContext.tsx # Authentication state management
├── types/              # TypeScript type definitions
├── utils/              # Utility functions
└── constants/          # App configuration and constants
```

## Screen Flow

### User Flow
1. **Map Screen**: View nearby parking lots on map
2. **Lot Details**: Select parking lot, view spot grid
3. **Spot Selection**: Choose specific parking spot
4. **Reservation**: Confirm and pay for reservation
5. **My Reservations**: View active and past bookings

### Provider Flow
1. **Provider Dashboard**: Overview of lots and earnings
2. **Lot Management**: Create and edit parking lots
3. **Spot Management**: Update individual spot status
4. **Analytics**: View revenue and occupancy stats

## Key Components

### Authentication
- Phone number input with Vietnamese format validation
- SMS OTP verification with 6-digit codes
- JWT token storage with automatic refresh
- Role-based access (user/provider/admin)

### Map Integration
- Location permission handling
- Geospatial queries for nearby lots
- Custom markers with availability indicators
- Real-time location tracking

### Parking Grid
- Visual representation of parking lot layout
- Interactive spot selection
- Color-coded status (free/occupied/reserved)
- Responsive grid sizing

### Real-time Updates
- WebSocket connection for live updates
- Automatic spot status synchronization
- Push notifications for reservation changes

## Development Setup

### Prerequisites
- Node.js 18+
- Expo CLI
- Android Studio (for Android development)
- Xcode (for iOS development)

### Installation
```bash
cd parking-vn-mobile
npm install
```

### Running the App
```bash
# Start Expo development server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios

# Run on web
npm run web
```

### Environment Setup
Make sure your backend API is running on `http://localhost:3000` for development.

## API Integration

The mobile app connects to the ParkingVN NestJS backend API with the following endpoints:

- `POST /auth/register` - User registration with phone number
- `POST /auth/verify-otp` - OTP verification
- `GET /lots/nearby` - Find parking lots near location
- `GET /lots/:id` - Get parking lot details with spots
- `POST /reservations` - Create new reservation
- `GET /reservations/my` - Get user's reservations

## Configuration

Key configuration in `src/constants/index.ts`:

- API endpoints and timeouts
- Map default locations (HCMC, Hanoi)
- Phone number validation for Vietnam
- Color schemes and styling constants
- Search radius options

## Features Status

✅ **Completed**
- Phone authentication flow
- Map with nearby parking lots
- Parking lot details modal
- Spot grid visualization
- Basic provider dashboard
- Reservation history

🚧 **In Development**
- Real-time WebSocket updates
- Payment integration
- Push notifications
- Lot creation for providers
- Advanced search filters

🔮 **Planned**
- Offline mode support
- Multi-language support
- Dark mode theme
- Social login options
- Review and rating system

## Contributing

1. Follow the established code structure
2. Use TypeScript with proper type definitions
3. Follow the naming conventions for components and screens
4. Add proper error handling and loading states
5. Test on both iOS and Android platforms

## License

Private - ParkingVN Project
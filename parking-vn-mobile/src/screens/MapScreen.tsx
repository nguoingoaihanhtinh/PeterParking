import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  FlatList,
  TextInput,
  RefreshControl,
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../services/AuthContext';
import { apiService } from '../services/ApiService';

interface ParkingLot {
  _id: string;
  name: string;
  distance: number;
  availability: {
    freeSpots: number;
    totalSpots: number;
    occupancyRate: number;
  };
  pricing: {
    hourlyRate: number;
    reservedPrice: number;
  };
  address: {
    street: string;
    district: string;
    city: string;
  };
}

const MapScreen: React.FC = () => {
  const { isAuthenticated, user } = useAuth();

  // State
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [searchRadius, setSearchRadius] = useState('2000');

  // Request location permission and get current location
  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Location permission is required to find nearby parking');
        return;
      }

      setLoading(true);
      const currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation);
      
      // Fetch nearby lots
      await fetchNearbyLots(currentLocation.coords.latitude, currentLocation.coords.longitude);
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Failed to get your location');
    } finally {
      setLoading(false);
    }
  };

  // Fetch nearby parking lots from API
  const fetchNearbyLots = async (lat: number, lng: number) => {
    try {
      setLoading(true);
      const nearbyLots = await apiService.getNearbyLots(lat, lng, parseInt(searchRadius));
      setLots(nearbyLots);
    } catch (error) {
      console.error('Error fetching lots:', error);
      Alert.alert('Error', 'Failed to fetch nearby parking lots');
    } finally {
      setLoading(false);
    }
  };

  // Refresh lots
  const onRefresh = () => {
    if (location) {
      fetchNearbyLots(location.coords.latitude, location.coords.longitude);
    }
  };

  // Format distance
  const formatDistance = (meters: number) => {
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(1)}km`;
  };

  // Format price in VND
  const formatPrice = (price: number) => {
    return `${price.toLocaleString('vi-VN')} VNĐ`;
  };

  // Render parking lot item
  const renderLotItem = ({ item }: { item: ParkingLot }) => (
    <TouchableOpacity style={styles.lotCard}>
      <View style={styles.lotHeader}>
        <Text style={styles.lotName}>{item.name}</Text>
        <Text style={styles.distance}>{formatDistance(item.distance)}</Text>
      </View>
      
      <View style={styles.lotInfo}>
        <View style={styles.availabilityRow}>
          <Ionicons 
            name="car" 
            size={16} 
            color={item.availability.freeSpots > 0 ? '#4CAF50' : '#F44336'} 
          />
          <Text style={[
            styles.availability, 
            { color: item.availability.freeSpots > 0 ? '#4CAF50' : '#F44336' }
          ]}>
            {item.availability.freeSpots}/{item.availability.totalSpots} spots
          </Text>
        </View>
        
        <View style={styles.pricingRow}>
          <Text style={styles.pricing}>
            📍 {formatPrice(item.pricing.hourlyRate)}/h
          </Text>
          <Text style={styles.reservedPrice}>
            🎫 {formatPrice(item.pricing.reservedPrice)}
          </Text>
        </View>
      </View>

      <Text style={styles.address}>
        {item.address.street}, {item.address.district}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>🚗 Find Parking</Text>
        
        <View style={styles.searchControls}>
          <TextInput
            style={styles.radiusInput}
            value={searchRadius}
            onChangeText={setSearchRadius}
            placeholder="Radius (m)"
            keyboardType="numeric"
          />
          <TouchableOpacity 
            style={styles.locationButton}
            onPress={getCurrentLocation}
            disabled={loading}
          >
            <Ionicons name="location" size={20} color="white" />
            <Text style={styles.buttonText}>Find Near Me</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E8B57" />
          <Text>🔍 Searching for parking...</Text>
        </View>
      )}

      {location && !loading && (
        <Text style={styles.locationInfo}>
          📍 Current: {location.coords.latitude.toFixed(4)}, {location.coords.longitude.toFixed(4)}
        </Text>
      )}

      <FlatList
        data={lots}
        renderItem={renderLotItem}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>
                {location ? '🚫 No parking lots found nearby' : '📍 Tap "Find Near Me" to search for parking'}
              </Text>
            </View>
          ) : null
        }
        contentContainerStyle={styles.listContainer}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#2E8B57',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
  },
  searchControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  radiusInput: {
    flex: 1,
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    fontSize: 16,
  },
  locationButton: {
    backgroundColor: '#1976D2',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
  },
  locationInfo: {
    padding: 10,
    backgroundColor: '#e3f2fd',
    fontSize: 12,
    color: '#1976D2',
  },
  loadingContainer: {
    padding: 20,
    alignItems: 'center',
  },
  listContainer: {
    padding: 15,
  },
  lotCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  lotName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  distance: {
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
  },
  lotInfo: {
    marginBottom: 8,
  },
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  availability: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pricing: {
    fontSize: 14,
    color: '#2E8B57',
    fontWeight: '600',
  },
  reservedPrice: {
    fontSize: 14,
    color: '#FF9800',
    fontWeight: '600',
  },
  address: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});

export default MapScreen;
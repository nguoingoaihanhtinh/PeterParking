import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ParkingLot, ParkingSpot } from '../types';
import apiService from '../services/api';
import SpotGrid from './SpotGrid';

interface LotDetailsModalProps {
  lot: ParkingLot;
  visible: boolean;
  onClose: () => void;
  onReserve: () => void;
}

const { width, height } = Dimensions.get('window');

const LotDetailsModal: React.FC<LotDetailsModalProps> = ({
  lot,
  visible,
  onClose,
  onReserve,
}) => {
  const [spots, setSpots] = useState<ParkingSpot[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedSpot, setSelectedSpot] = useState<ParkingSpot | null>(null);

  useEffect(() => {
    if (visible && lot) {
      loadSpots();
    }
  }, [visible, lot]);

  const loadSpots = async () => {
    try {
      setIsLoading(true);
      const response = await apiService.getLotSpots(lot._id);
      setSpots(response.data);
    } catch (error) {
      console.error('Error loading spots:', error);
      Alert.alert('Loading Error', 'Unable to load parking spots. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSpotPress = (spot: ParkingSpot) => {
    if (spot.status === 'free') {
      setSelectedSpot(spot);
    } else {
      // Show spot details for occupied spots
      const dueTime = spot.dueTime ? new Date(spot.dueTime).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      }) : 'N/A';
      
      Alert.alert(
        `Spot ${spot.spotName}`,
        `Status: ${spot.status.charAt(0).toUpperCase() + spot.status.slice(1)}\n` +
        `${spot.status === 'reserved' ? `Available at: ${dueTime}` : ''}`,
        [{ text: 'OK' }]
      );
    }
  };

  const handleReserveSpot = () => {
    if (!selectedSpot) return;
    
    Alert.alert(
      'Reserve Spot',
      `Reserve parking spot ${selectedSpot.spotName} for ${formatPrice(lot.reservedPrice)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reserve',
          onPress: () => {
            onReserve();
            onClose();
          },
        },
      ]
    );
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const formatDistance = (distance?: number): string => {
    if (!distance) return '';
    if (distance < 1000) {
      return `${Math.round(distance)}m away`;
    }
    return `${(distance / 1000).toFixed(1)}km away`;
  };

  const getAvailabilityText = (): string => {
    if (!lot.availability) return 'Availability unknown';
    
    const { freeSpots, totalSpots } = lot.availability;
    if (freeSpots === 0) return 'No spots available';
    if (freeSpots === 1) return '1 spot available';
    return `${freeSpots} spots available`;
  };

  const getAvailabilityColor = (): string => {
    if (!lot.availability) return '#666';
    
    const occupancyRate = lot.availability.occupancyRate;
    if (occupancyRate < 0.5) return '#4CAF50';
    if (occupancyRate < 0.8) return '#FF9800';
    return '#F44336';
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {lot.name}
          </Text>
          <TouchableOpacity onPress={loadSpots} disabled={isLoading}>
            <Ionicons 
              name="refresh" 
              size={24} 
              color={isLoading ? "#ccc" : "#2E8B57"} 
            />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Lot Info */}
          <View style={styles.infoCard}>
            <View style={styles.locationInfo}>
              <Ionicons name="location" size={20} color="#2E8B57" />
              <View style={styles.locationText}>
                <Text style={styles.address}>{lot.address}</Text>
                <Text style={styles.distance}>{formatDistance(lot.distance)}</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Ionicons name="car" size={20} color={getAvailabilityColor()} />
                <Text style={[styles.statText, { color: getAvailabilityColor() }]}>
                  {getAvailabilityText()}
                </Text>
              </View>
            </View>

            <View style={styles.pricingInfo}>
              <View style={styles.priceItem}>
                <Text style={styles.priceLabel}>Hourly Rate</Text>
                <Text style={styles.priceValue}>{formatPrice(lot.pricePerHour)}</Text>
              </View>
              <View style={styles.priceItem}>
                <Text style={styles.priceLabel}>Reserved Price</Text>
                <Text style={styles.priceValue}>{formatPrice(lot.reservedPrice)}</Text>
              </View>
            </View>
          </View>

          {/* Spot Grid */}
          <View style={styles.gridCard}>
            <Text style={styles.gridTitle}>Select a Parking Spot</Text>
            
            {isLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#2E8B57" />
                <Text style={styles.loadingText}>Loading spots...</Text>
              </View>
            ) : (
              <>
                <SpotGrid
                  layout={lot.layout}
                  spots={spots}
                  selectedSpot={selectedSpot}
                  onSpotPress={handleSpotPress}
                />
                
                {/* Legend */}
                <View style={styles.legend}>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendSpot, styles.freeSpot]} />
                    <Text style={styles.legendText}>Available</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendSpot, styles.occupiedSpot]} />
                    <Text style={styles.legendText}>Occupied</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendSpot, styles.reservedSpot]} />
                    <Text style={styles.legendText}>Reserved</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendSpot, styles.selectedSpot]} />
                    <Text style={styles.legendText}>Selected</Text>
                  </View>
                </View>
              </>
            )}
          </View>
        </ScrollView>

        {/* Bottom Actions */}
        {selectedSpot && (
          <View style={styles.bottomActions}>
            <View style={styles.selectedSpotInfo}>
              <Text style={styles.selectedSpotText}>
                Selected: Spot {selectedSpot.spotName}
              </Text>
              <Text style={styles.selectedSpotPrice}>
                {formatPrice(lot.reservedPrice)}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.reserveButton}
              onPress={handleReserveSpot}
            >
              <Ionicons name="checkmark" size={20} color="white" />
              <Text style={styles.reserveButtonText}>Reserve Spot</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 60,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  closeButton: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 16,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  locationText: {
    marginLeft: 12,
    flex: 1,
  },
  address: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
    marginBottom: 4,
  },
  distance: {
    fontSize: 14,
    color: '#666',
  },
  statsRow: {
    marginBottom: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  pricingInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  priceItem: {
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E8B57',
  },
  gridCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  gridTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
    textAlign: 'center',
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#666',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  legendItem: {
    alignItems: 'center',
  },
  legendSpot: {
    width: 16,
    height: 16,
    borderRadius: 4,
    marginBottom: 4,
  },
  legendText: {
    fontSize: 12,
    color: '#666',
  },
  freeSpot: {
    backgroundColor: '#4CAF50',
  },
  occupiedSpot: {
    backgroundColor: '#F44336',
  },
  reservedSpot: {
    backgroundColor: '#FF9800',
  },
  selectedSpot: {
    backgroundColor: '#2196F3',
  },
  bottomActions: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  selectedSpotInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  selectedSpotText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  selectedSpotPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E8B57',
  },
  reserveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2E8B57',
    borderRadius: 12,
    paddingVertical: 14,
  },
  reserveButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default LotDetailsModal;
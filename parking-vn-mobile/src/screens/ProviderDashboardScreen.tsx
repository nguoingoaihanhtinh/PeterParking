import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { ParkingLot, ProviderStats } from '../types';
import { useAuth } from '../services/AuthContext';
import apiService from '../services/api';
import AuthModal from '../components/AuthModal';
import CreateLotModal from '../components/CreateLotModal';
import LotManagementModal from '../components/LotManagementModal';

const { width } = Dimensions.get('window');

const ProviderDashboardScreen: React.FC = () => {
  const { isAuthenticated, user } = useAuth();

  // State
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [stats, setStats] = useState<ProviderStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showCreateLotModal, setShowCreateLotModal] = useState(false);
  const [selectedLot, setSelectedLot] = useState<ParkingLot | null>(null);

  // Check if user is a provider
  const isProvider = user?.role === 'provider';

  // Load data when screen focuses
  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated && isProvider) {
        loadProviderData();
      } else if (isAuthenticated && !isProvider) {
        // Show message that this is for providers only
      } else {
        setShowAuthModal(true);
      }
    }, [isAuthenticated, isProvider])
  );

  const loadProviderData = async () => {
    try {
      setIsLoading(true);
      const [lotsResponse, statsResponse] = await Promise.all([
        apiService.getProviderLots(),
        apiService.getProviderStats(),
      ]);
      
      setLots(lotsResponse.data);
      setStats(statsResponse.data);
    } catch (error) {
      console.error('Error loading provider data:', error);
      Alert.alert('Loading Error', 'Unable to load your dashboard data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadProviderData();
    setIsRefreshing(false);
  };

  const handleCreateLot = () => {
    setShowCreateLotModal(true);
  };

  const handleLotCreated = () => {
    setShowCreateLotModal(false);
    loadProviderData(); // Refresh data
  };

  const handleLotPress = (lot: ParkingLot) => {
    setSelectedLot(lot);
  };

  const handleLotUpdated = () => {
    setSelectedLot(null);
    loadProviderData(); // Refresh data
  };

  const formatPrice = (price: number): string => {
    if (price >= 1000000) {
      return `${(price / 1000000).toFixed(1)}M đ`;
    }
    if (price >= 1000) {
      return `${(price / 1000).toFixed(0)}K đ`;
    }
    return `${price} đ`;
  };

  const getOccupancyColor = (rate: number): string => {
    if (rate < 0.5) return '#4CAF50';
    if (rate < 0.8) return '#FF9800';
    return '#F44336';
  };

  const renderStatsCard = () => {
    if (!stats) return null;

    return (
      <View style={styles.statsContainer}>
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, styles.statCardPrimary]}>
            <Ionicons name="business" size={24} color="white" />
            <Text style={styles.statNumber}>{stats.totalLots}</Text>
            <Text style={styles.statLabel}>Parking Lots</Text>
          </View>
          
          <View style={[styles.statCard, styles.statCardSecondary]}>
            <Ionicons name="car" size={24} color="white" />
            <Text style={styles.statNumber}>{stats.totalSpots}</Text>
            <Text style={styles.statLabel}>Total Spots</Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <View style={[styles.statCard, styles.statCardSuccess]}>
            <Ionicons name="cash" size={24} color="white" />
            <Text style={styles.statNumber}>{formatPrice(stats.todayRevenue)}</Text>
            <Text style={styles.statLabel}>Today's Revenue</Text>
          </View>
          
          <View style={[styles.statCard, styles.statCardWarning]}>
            <Ionicons name="time" size={24} color="white" />
            <Text style={styles.statNumber}>{stats.activeReservations}</Text>
            <Text style={styles.statLabel}>Active Bookings</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderLotItem = ({ item }: { item: ParkingLot }) => {
    const occupancyRate = item.availability?.occupancyRate || 0;
    const freeSpots = item.availability?.freeSpots || 0;
    const totalSpots = item.availability?.totalSpots || 0;

    return (
      <TouchableOpacity
        style={styles.lotCard}
        onPress={() => handleLotPress(item)}
      >
        <View style={styles.lotHeader}>
          <View style={styles.lotInfo}>
            <Text style={styles.lotName} numberOfLines={1}>
              {item.name}
            </Text>
            <View style={styles.lotAddress}>
              <Ionicons name="location-outline" size={14} color="#666" />
              <Text style={styles.addressText} numberOfLines={1}>
                {item.address}
              </Text>
            </View>
          </View>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: item.isActive ? '#4CAF50' : '#F44336' }
          ]}>
            <Text style={styles.statusText}>
              {item.isActive ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>

        <View style={styles.lotStats}>
          <View style={styles.lotStatItem}>
            <Ionicons name="car" size={16} color="#666" />
            <Text style={styles.lotStatText}>
              {freeSpots}/{totalSpots} free
            </Text>
          </View>
          
          <View style={styles.lotStatItem}>
            <View style={[
              styles.occupancyIndicator,
              { backgroundColor: getOccupancyColor(occupancyRate) }
            ]} />
            <Text style={styles.lotStatText}>
              {Math.round(occupancyRate * 100)}% occupied
            </Text>
          </View>
        </View>

        <View style={styles.lotPricing}>
          <View style={styles.priceItem}>
            <Text style={styles.priceLabel}>Hourly</Text>
            <Text style={styles.priceValue}>{formatPrice(item.pricePerHour)}</Text>
          </View>
          <View style={styles.priceItem}>
            <Text style={styles.priceLabel}>Reserved</Text>
            <Text style={styles.priceValue}>{formatPrice(item.reservedPrice)}</Text>
          </View>
        </View>

        <View style={styles.lotActions}>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="stats-chart" size={16} color="#2E8B57" />
            <Text style={styles.actionButtonText}>Analytics</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="settings" size={16} color="#2E8B57" />
            <Text style={styles.actionButtonText}>Manage</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="business-outline" size={64} color="#ccc" />
      <Text style={styles.emptyStateTitle}>No Parking Lots</Text>
      <Text style={styles.emptyStateText}>
        Create your first parking lot to start managing spots and earning revenue.
      </Text>
      <TouchableOpacity
        style={styles.createFirstLotButton}
        onPress={handleCreateLot}
      >
        <Ionicons name="add" size={20} color="white" />
        <Text style={styles.createFirstLotButtonText}>Create Your First Lot</Text>
      </TouchableOpacity>
    </View>
  );

  // Show auth modal if not authenticated
  if (!isAuthenticated) {
    return (
      <AuthModal
        visible={showAuthModal}
        onClose={() => setShowAuthModal(false)}
      />
    );
  }

  // Show message for non-providers
  if (!isProvider) {
    return (
      <View style={styles.nonProviderContainer}>
        <Ionicons name="business-outline" size={64} color="#ccc" />
        <Text style={styles.nonProviderTitle}>Provider Access Only</Text>
        <Text style={styles.nonProviderText}>
          This section is only available for parking lot providers. 
          If you own or manage parking lots, please contact support to upgrade your account.
        </Text>
        <TouchableOpacity style={styles.contactButton}>
          <Ionicons name="mail" size={20} color="white" />
          <Text style={styles.contactButtonText}>Contact Support</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Provider Dashboard</Text>
        <TouchableOpacity onPress={handleCreateLot}>
          <Ionicons name="add-circle" size={28} color="#2E8B57" />
        </TouchableOpacity>
      </View>

      {/* Content */}
      {isLoading && lots.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E8B57" />
          <Text style={styles.loadingText}>Loading dashboard...</Text>
        </View>
      ) : (
        <FlatList
          data={lots}
          renderItem={renderLotItem}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={renderStatsCard}
          ListEmptyComponent={renderEmptyState}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={['#2E8B57']}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Create Lot Modal */}
      <CreateLotModal
        visible={showCreateLotModal}
        onClose={() => setShowCreateLotModal(false)}
        onSuccess={handleLotCreated}
      />

      {/* Lot Management Modal */}
      {selectedLot && (
        <LotManagementModal
          lot={selectedLot}
          visible={!!selectedLot}
          onClose={() => setSelectedLot(null)}
          onUpdate={handleLotUpdated}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  listContainer: {
    padding: 20,
    flexGrow: 1,
  },
  statsContainer: {
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 6,
    alignItems: 'center',
  },
  statCardPrimary: {
    backgroundColor: '#2E8B57',
  },
  statCardSecondary: {
    backgroundColor: '#2196F3',
  },
  statCardSuccess: {
    backgroundColor: '#4CAF50',
  },
  statCardWarning: {
    backgroundColor: '#FF9800',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginVertical: 4,
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  lotCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  lotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  lotInfo: {
    flex: 1,
    marginRight: 12,
  },
  lotName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  lotAddress: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addressText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
    flex: 1,
  },
  statusIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  lotStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  lotStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lotStatText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 6,
  },
  occupancyIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  lotPricing: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  priceItem: {
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E8B57',
  },
  lotActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#E8F5E8',
    flex: 0.48,
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#2E8B57',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
    paddingHorizontal: 20,
  },
  createFirstLotButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2E8B57',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  createFirstLotButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  nonProviderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    backgroundColor: '#f5f5f5',
  },
  nonProviderTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
    marginBottom: 12,
  },
  nonProviderText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 30,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2E8B57',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  contactButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default ProviderDashboardScreen;
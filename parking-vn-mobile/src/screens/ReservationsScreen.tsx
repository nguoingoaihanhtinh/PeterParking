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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import { Reservation } from '../types';
import { useAuth } from '../services/AuthContext';
import apiService from '../services/api';
import AuthModal from '../components/AuthModal';

const ReservationsScreen: React.FC = () => {
  const { isAuthenticated, user } = useAuth();

  // State
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(!isAuthenticated);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('active');

  // Load reservations when screen focuses
  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) {
        loadReservations();
      }
    }, [isAuthenticated, filter])
  );

  // Show auth modal if not authenticated
  useEffect(() => {
    setShowAuthModal(!isAuthenticated);
  }, [isAuthenticated]);

  const loadReservations = async () => {
    try {
      setIsLoading(true);
      const statusFilter = filter === 'all' ? undefined : filter;
      const response = await apiService.getUserReservations(statusFilter);
      setReservations(response.data.sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ));
    } catch (error) {
      console.error('Error loading reservations:', error);
      Alert.alert('Loading Error', 'Unable to load your reservations. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadReservations();
    setIsRefreshing(false);
  };

  const handleCancelReservation = (reservation: Reservation) => {
    Alert.alert(
      'Cancel Reservation',
      `Are you sure you want to cancel your reservation for spot ${reservation.spotName}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: () => cancelReservation(reservation._id),
        },
      ]
    );
  };

  const cancelReservation = async (reservationId: string) => {
    try {
      await apiService.cancelReservation(reservationId);
      Alert.alert('Success', 'Reservation cancelled successfully');
      loadReservations(); // Refresh list
    } catch (error) {
      console.error('Error cancelling reservation:', error);
      Alert.alert('Error', 'Unable to cancel reservation. Please try again.');
    }
  };

  const handleExtendReservation = (reservation: Reservation) => {
    Alert.alert(
      'Extend Reservation',
      'How many additional hours would you like?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: '1 hour', onPress: () => extendReservation(reservation._id, 1) },
        { text: '2 hours', onPress: () => extendReservation(reservation._id, 2) },
        { text: '3 hours', onPress: () => extendReservation(reservation._id, 3) },
      ]
    );
  };

  const extendReservation = async (reservationId: string, hours: number) => {
    try {
      await apiService.extendReservation(reservationId, hours);
      Alert.alert('Success', `Reservation extended by ${hours} hour${hours > 1 ? 's' : ''}`);
      loadReservations(); // Refresh list
    } catch (error) {
      console.error('Error extending reservation:', error);
      Alert.alert('Error', 'Unable to extend reservation. Please try again.');
    }
  };

  const formatDateTime = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'active':
        return '#4CAF50';
      case 'completed':
        return '#2196F3';
      case 'expired':
        return '#FF9800';
      case 'cancelled':
        return '#F44336';
      default:
        return '#757575';
    }
  };

  const getStatusText = (status: string): string => {
    switch (status) {
      case 'active':
        return 'Active';
      case 'completed':
        return 'Completed';
      case 'expired':
        return 'Expired';
      case 'cancelled':
        return 'Cancelled';
      default:
        return status;
    }
  };

  const isReservationActive = (reservation: Reservation): boolean => {
    return reservation.status === 'active' && new Date(reservation.dueTime) > new Date();
  };

  const renderReservationItem = ({ item }: { item: Reservation }) => (
    <View style={styles.reservationCard}>
      <View style={styles.cardHeader}>
        <View style={styles.locationInfo}>
          <Ionicons name="location" size={16} color="#666" />
          <Text style={styles.lotName} numberOfLines={1}>
            {item.lot?.name || 'Parking Lot'}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
        </View>
      </View>

      <View style={styles.spotInfo}>
        <View style={styles.spotNameContainer}>
          <Ionicons name="car" size={20} color="#2E8B57" />
          <Text style={styles.spotName}>Spot {item.spotName}</Text>
        </View>
        <Text style={styles.price}>{formatPrice(item.totalPrice)}</Text>
      </View>

      <View style={styles.timeInfo}>
        <View style={styles.timeRow}>
          <Ionicons name="time" size={16} color="#666" />
          <Text style={styles.timeLabel}>Start:</Text>
          <Text style={styles.timeValue}>{formatDateTime(item.startTime)}</Text>
        </View>
        <View style={styles.timeRow}>
          <Ionicons name="time-outline" size={16} color="#666" />
          <Text style={styles.timeLabel}>End:</Text>
          <Text style={styles.timeValue}>{formatDateTime(item.dueTime)}</Text>
        </View>
      </View>

      {isReservationActive(item) && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionButton, styles.extendButton]}
            onPress={() => handleExtendReservation(item)}
          >
            <Ionicons name="time" size={16} color="white" />
            <Text style={styles.actionButtonText}>Extend</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.cancelButton]}
            onPress={() => handleCancelReservation(item)}
          >
            <Ionicons name="close" size={16} color="white" />
            <Text style={styles.actionButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="car-outline" size={64} color="#ccc" />
      <Text style={styles.emptyStateTitle}>No Reservations</Text>
      <Text style={styles.emptyStateText}>
        {filter === 'active'
          ? "You don't have any active reservations"
          : filter === 'completed'
          ? "You don't have any completed reservations"
          : "You haven't made any reservations yet"}
      </Text>
    </View>
  );

  if (!isAuthenticated) {
    return (
      <AuthModal
        visible={showAuthModal}
        onClose={() => setShowAuthModal(false)}
      />
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Reservations</Text>
        <TouchableOpacity onPress={loadReservations} disabled={isLoading}>
          <Ionicons 
            name="refresh" 
            size={24} 
            color={isLoading ? "#ccc" : "#2E8B57"} 
          />
        </TouchableOpacity>
      </View>

      {/* Filter tabs */}
      <View style={styles.filterTabs}>
        {(['active', 'completed', 'all'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.filterTab, filter === tab && styles.filterTabActive]}
            onPress={() => setFilter(tab)}
          >
            <Text
              style={[
                styles.filterTabText,
                filter === tab && styles.filterTabTextActive,
              ]}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Reservations list */}
      {isLoading && reservations.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E8B57" />
          <Text style={styles.loadingText}>Loading reservations...</Text>
        </View>
      ) : (
        <FlatList
          data={reservations}
          renderItem={renderReservationItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={renderEmptyState}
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
  filterTabs: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  filterTab: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    backgroundColor: '#f0f0f0',
  },
  filterTabActive: {
    backgroundColor: '#2E8B57',
  },
  filterTabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  filterTabTextActive: {
    color: 'white',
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
  reservationCard: {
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  lotName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  spotInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  spotNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spotName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginLeft: 8,
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E8B57',
  },
  timeInfo: {
    marginBottom: 16,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  timeLabel: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
    marginRight: 8,
    minWidth: 40,
  },
  timeValue: {
    fontSize: 14,
    color: '#333',
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    flex: 0.48,
    justifyContent: 'center',
  },
  extendButton: {
    backgroundColor: '#2196F3',
  },
  cancelButton: {
    backgroundColor: '#F44336',
  },
  actionButtonText: {
    color: 'white',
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
  },
});

export default ReservationsScreen;
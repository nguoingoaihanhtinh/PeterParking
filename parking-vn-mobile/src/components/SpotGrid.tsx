import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';

import { ParkingLayout, ParkingSpot } from '../types';

interface SpotGridProps {
  layout: ParkingLayout;
  spots: ParkingSpot[];
  selectedSpot?: ParkingSpot | null;
  onSpotPress: (spot: ParkingSpot) => void;
  isEditable?: boolean;
}

const { width } = Dimensions.get('window');
const GRID_PADDING = 40;
const SPOT_MARGIN = 4;

const SpotGrid: React.FC<SpotGridProps> = ({
  layout,
  spots,
  selectedSpot,
  onSpotPress,
  isEditable = false,
}) => {
  // Create a map for quick spot lookup
  const spotMap = spots.reduce((acc, spot) => {
    acc[spot.spotName] = spot;
    return acc;
  }, {} as Record<string, ParkingSpot>);

  // Calculate spot size based on available width and number of columns
  const availableWidth = width - GRID_PADDING;
  const totalMargin = (layout.columns - 1) * SPOT_MARGIN * 2;
  const spotWidth = Math.max(40, (availableWidth - totalMargin) / layout.columns);
  const spotHeight = 40;

  const getSpotStyle = (spot: ParkingSpot | undefined): any => {
    const baseStyle = [
      styles.spot,
      {
        width: spotWidth,
        height: spotHeight,
        marginHorizontal: SPOT_MARGIN,
      },
    ];

    if (!spot) {
      return [...baseStyle, styles.emptySpot];
    }

    // Check if this spot is selected
    if (selectedSpot && selectedSpot._id === spot._id) {
      return [...baseStyle, styles.selectedSpot];
    }

    // Apply status-based styling
    switch (spot.status) {
      case 'free':
        return [...baseStyle, styles.freeSpot];
      case 'occupied':
        return [...baseStyle, styles.occupiedSpot];
      case 'reserved':
        return [...baseStyle, styles.reservedSpot];
      case 'maintenance':
        return [...baseStyle, styles.maintenanceSpot];
      default:
        return [...baseStyle, styles.unknownSpot];
    }
  };

  const getSpotTextStyle = (spot: ParkingSpot | undefined): any => {
    if (!spot) return styles.emptySpotText;
    
    if (selectedSpot && selectedSpot._id === spot._id) {
      return styles.selectedSpotText;
    }

    switch (spot.status) {
      case 'free':
        return styles.freeSpotText;
      case 'occupied':
      case 'reserved':
      case 'maintenance':
        return styles.occupiedSpotText;
      default:
        return styles.unknownSpotText;
    }
  };

  const renderSpot = (rowLabel: string, columnIndex: number) => {
    const spotName = `${rowLabel}${columnIndex + 1}`;
    const spot = spotMap[spotName];

    return (
      <TouchableOpacity
        key={spotName}
        style={getSpotStyle(spot)}
        onPress={() => spot && onSpotPress(spot)}
        activeOpacity={spot ? 0.7 : 1}
        disabled={!spot || (!isEditable && spot.status !== 'free')}
      >
        <Text style={getSpotTextStyle(spot)} numberOfLines={1}>
          {spot ? spotName : ''}
        </Text>
        {spot && spot.status === 'reserved' && spot.dueTime && (
          <Text style={styles.dueTimeText} numberOfLines={1}>
            {new Date(spot.dueTime).toLocaleTimeString('vi-VN', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </Text>
        )}
      </TouchableOpacity>
    );
  };

  const renderRow = (rowLabel: string, rowIndex: number) => {
    return (
      <View key={rowLabel} style={styles.row}>
        <View style={styles.rowLabel}>
          <Text style={styles.rowLabelText}>{rowLabel}</Text>
        </View>
        <View style={styles.spotsContainer}>
          {Array.from({ length: layout.columns }, (_, columnIndex) =>
            renderSpot(rowLabel, columnIndex)
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.grid}>
        {layout.rows.map((rowLabel, rowIndex) => renderRow(rowLabel, rowIndex))}
      </View>
      
      {/* Column numbers */}
      <View style={styles.columnLabels}>
        <View style={styles.rowLabelPlaceholder} />
        {Array.from({ length: layout.columns }, (_, index) => (
          <View
            key={index}
            style={[
              styles.columnLabel,
              {
                width: spotWidth,
                marginHorizontal: SPOT_MARGIN,
              },
            ]}
          >
            <Text style={styles.columnLabelText}>{index + 1}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  grid: {
    alignItems: 'flex-start',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  rowLabel: {
    width: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowLabelText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  spotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spot: {
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  emptySpot: {
    backgroundColor: '#f5f5f5',
    borderStyle: 'dashed',
  },
  freeSpot: {
    backgroundColor: '#4CAF50',
    borderColor: '#4CAF50',
  },
  occupiedSpot: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  reservedSpot: {
    backgroundColor: '#FF9800',
    borderColor: '#FF9800',
  },
  maintenanceSpot: {
    backgroundColor: '#9E9E9E',
    borderColor: '#9E9E9E',
  },
  selectedSpot: {
    backgroundColor: '#2196F3',
    borderColor: '#2196F3',
    borderWidth: 2,
  },
  unknownSpot: {
    backgroundColor: '#E0E0E0',
    borderColor: '#E0E0E0',
  },
  emptySpotText: {
    fontSize: 10,
    color: '#999',
  },
  freeSpotText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: 'white',
  },
  occupiedSpotText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: 'white',
  },
  selectedSpotText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: 'white',
  },
  unknownSpotText: {
    fontSize: 10,
    color: '#666',
  },
  dueTimeText: {
    fontSize: 8,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
  },
  columnLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  rowLabelPlaceholder: {
    width: 30,
    marginRight: 12,
  },
  columnLabel: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 20,
  },
  columnLabelText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
});

export default SpotGrid;
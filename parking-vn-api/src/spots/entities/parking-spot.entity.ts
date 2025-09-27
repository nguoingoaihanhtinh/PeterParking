export interface ParkingSpotPosition {
  row: string; // 'A'
  column: number; // 1
}

export interface ParkingSpotOccupancy {
  isOccupied: boolean;
  occupiedAt?: Date;
  dueTime?: Date;
  occupancyType: 'reservation' | 'walk-in' | 'maintenance';
}

export interface ParkingSpotReservation {
  reservationId: string;
  userId: string;
  expiresAt: Date;
}

export interface ParkingSpotMetadata {
  spotType: 'standard' | 'compact' | 'disabled' | 'ev_charging';
  notes?: string;
}

export interface ParkingSpot {
  id: string;
  lotId: string;
  spotName: string; // 'A1', 'B3'
  position: ParkingSpotPosition;
  status: 'free' | 'occupied' | 'reserved' | 'maintenance';
  occupancy: ParkingSpotOccupancy;
  currentReservation?: ParkingSpotReservation;
  metadata?: ParkingSpotMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateParkingSpotDto {
  lotId: string;
  spotName: string;
  position: {
    row: string;
    column: number;
  };
  metadata?: {
    spotType?: 'standard' | 'compact' | 'disabled' | 'ev_charging';
    notes?: string;
  };
}

export interface UpdateParkingSpotDto {
  status?: 'free' | 'occupied' | 'reserved' | 'maintenance';
  occupancy?: {
    dueTime?: Date;
    occupancyType?: 'reservation' | 'walk-in' | 'maintenance';
  };
  metadata?: {
    spotType?: 'standard' | 'compact' | 'disabled' | 'ev_charging';
    notes?: string;
  };
}

export type SpotStatus = 'free' | 'occupied' | 'reserved' | 'maintenance';
export type SpotType = 'standard' | 'compact' | 'disabled' | 'ev_charging';
export type OccupancyType = 'reservation' | 'walk-in' | 'maintenance';

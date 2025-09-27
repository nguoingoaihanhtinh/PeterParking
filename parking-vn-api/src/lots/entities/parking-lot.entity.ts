export interface ParkingLotAddress {
  street: string;
  district: string;
  city: string;
  coordinates?: [number, number];
}

export interface ParkingLotPricing {
  hourlyRate: number; // VND
  reservationFee: number; // VND
  currency: 'VND';
}

export interface ParkingLotLayout {
  rows: string[];
  columns: number;
  totalSpots: number;
}

export interface ParkingLotOperatingHours {
  open: string;
  close: string;
  timezone: string;
}

export interface ParkingLotMetadata {
  features?: string[];
  capacity?: number;
  notes?: string;
}

export interface ParkingLot {
  id: string;
  name: string;
  description?: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  address: ParkingLotAddress;
  providerId: string;
  pricing: ParkingLotPricing;
  layout: ParkingLotLayout;
  status: 'active' | 'maintenance' | 'suspended';
  operatingHours: ParkingLotOperatingHours;
  isVerified: boolean;
  metadata?: ParkingLotMetadata;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateParkingLotDto {
  name: string;
  description?: string;
  address: {
    street: string;
    district: string;
    city: string;
    coordinates?: [number, number];
  };
  layout: {
    rows: string[];
    columns: number;
  };
  pricing: {
    hourlyRate: number;
    reservationFee: number;
  };
  operatingHours: {
    open: string;
    close: string;
  };
  features?: string[];
}

export interface UpdateParkingLotDto {
  name?: string;
  description?: string;
  pricing?: {
    hourlyRate?: number;
    reservationFee?: number;
  };
  operatingHours?: {
    open?: string;
    close?: string;
  };
  features?: string[];
  status?: 'active' | 'maintenance' | 'suspended';
}

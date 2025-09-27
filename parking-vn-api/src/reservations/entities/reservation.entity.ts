export interface ReservationTiming {
  reservedAt: Date;
  startTime: Date;
  dueTime: Date;
  duration: number; // Minutes
}

export interface ReservationPricing {
  reservationFee: number; // VND
  hourlyRate: number; // VND
  totalAmount: number; // VND
  currency: 'VND';
}

export interface ReservationPayment {
  method: string;
  transactionId?: string;
  paidAt?: Date;
  refundedAt?: Date;
}

export interface ReservationUsage {
  checkedInAt?: Date;
  checkedOutAt?: Date;
  actualDuration?: number; // Minutes
}

export interface ReservationExtension {
  extendedAt: Date;
  additionalTime: number; // Minutes
  additionalCost: number; // VND
  newDueTime: Date;
}

export interface Reservation {
  id: string;
  userId: string;
  lotId: string;
  spotId: string;
  spotName: string;
  timing: ReservationTiming;
  pricing: ReservationPricing;
  status: 'active' | 'completed' | 'expired' | 'cancelled' | 'extended';
  payment?: ReservationPayment;
  usage?: ReservationUsage;
  extensions: ReservationExtension[];
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateReservationDto {
  lotId: string;
  spotName: string;
  duration: number; // Minutes (15-480)
  startTime?: Date; // Default: now
}

export interface ExtendReservationDto {
  additionalMinutes: number; // 15-240 range
}

export interface UpdateReservationDto {
  status?: 'completed' | 'cancelled';
  usage?: {
    checkedInAt?: Date;
    checkedOutAt?: Date;
    actualDuration?: number;
  };
}

export type ReservationStatus = 'active' | 'completed' | 'expired' | 'cancelled' | 'extended';

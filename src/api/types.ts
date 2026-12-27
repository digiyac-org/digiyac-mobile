export const DEFAULT_UNIVERSITY_ID = '11111111-1111-1111-1111-111111111111';

export type UserRole = 'CUSTOMER' | 'RUNNER' | 'ADMIN' | 'SUPER_ADMIN';
export type PaymentMode = 'ESCROW' | 'PAY_ON_DELIVERY';
export type FulfillmentMode = 'ON_DEMAND' | 'CORRIDOR_TRIP';
export type ParcelSize = 'ENVELOPE' | 'SMALL_BOX' | 'MEDIUM_BAG';
export type OrderStatus =
  | 'AWAITING_PAYMENT'
  | 'CREATED'
  | 'SEARCHING_RUNNER'
  | 'ASSIGNED'
  | 'ARRIVED_PICKUP'
  | 'PICKED_UP'
  | 'IN_TRANSIT'
  | 'ARRIVED_DROPOFF'
  | 'ARRIVED_AT_DROPOFF'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'DISPUTED';

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T | null;
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  role: UserRole;
  universityId: string;
}

export interface AuthSession {
  accessToken: string;
  user: AuthUser;
}

export interface DeliveryOrderResponse {
  id: string;
  trackingCode: string;
  status: OrderStatus;
  paymentMode: PaymentMode;
  fulfillmentMode?: FulfillmentMode;
  parcelSize?: ParcelSize | null;
  pickupLabel: string;
  dropoffLabel: string;
  packageDescription: string;
  deliveryFeeMinor: number;
  currency: string;
  createdAt: string;
}

export interface TravelerTripResponse {
  id: string;
  travelerId: string;
  travelerName: string;
  originCity: string;
  originLabel: string;
  destinationCity: string;
  destinationLabel: string;
  departureTime: string;
  totalSlots: number;
  availableSlots: number;
  acceptedSize: ParcelSize;
  feeMinor: number;
  currency: string;
  status: 'OPEN' | 'IN_TRANSIT' | 'COMPLETED' | 'CANCELLED';
}

export interface WalletSummaryResponse {
  availableBalanceMinor: number;
  lockedBalanceMinor: number;
  debtLimitMinor: number;
  cashDeliveriesLocked: boolean;
  currency: string;
}

export interface RunnerKycResponse {
  id: string;
  userId: string;
  nationalIdNumber: string;
  transportMode: 'FOOT' | 'BICYCLE' | 'SCOOTER' | 'BIKE';
  kycStatus: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  trustTier: string;
  online: boolean;
}

export interface LandmarkPreset {
  id: string;
  name: string;
  zone: string;
  lat: number;
  lng: number;
}

export const TAKORADI_LANDMARKS: readonly LandmarkPreset[] = [
  { id: 'market-circle', name: 'Market Circle', zone: 'Takoradi Central', lat: 4.8974, lng: -1.7586 },
  { id: 'ttu-gate', name: 'TTU Main Gate', zone: 'Effia-Kuma', lat: 4.9091, lng: -1.7564 },
  { id: 'oduro-block', name: 'Oduro Block', zone: 'TTU', lat: 4.9097, lng: -1.7564 },
  { id: 'ahanta-hall', name: 'Ahanta Hall', zone: 'TTU', lat: 4.9070, lng: -1.7552 },
  { id: 'takoradi-mall', name: 'Takoradi Mall', zone: 'Airport Ridge', lat: 4.9168, lng: -1.7715 },
];

export function formatMinorCurrency(minor: number, currency = 'GHS'): string {
  const symbol = currency === 'GHS' ? 'GH₵' : `${currency} `;
  return `${symbol}${(minor / 100).toFixed(2)}`;
}

/**
 * Piecewise tapered metro pricing matching digiyac-backend CampusPricingAdapter:
 * 0-1 km: GH₵5 base + GH₵0.50/100m
 * 1-5 km: +GH₵2.50/km
 * 5-20 km: +GH₵1.50/km
 * >20 km: +GH₵1.00/km
 */
export function estimateDeliveryFeeMinor(distanceMeters: number, surgeMultiplier = 1): number {
  const meters = Math.max(0, Math.round(distanceMeters));
  let minor = 500;
  const band1 = Math.min(meters, 1000);
  minor += Math.ceil(band1 / 100) * 50;

  if (meters > 1000) {
    const band2 = Math.min(meters - 1000, 4000);
    minor += Math.ceil((band2 / 1000) * 250);
  }
  if (meters > 5000) {
    const band3 = Math.min(meters - 5000, 15000);
    minor += Math.ceil((band3 / 1000) * 150);
  }
  if (meters > 20000) {
    const band4 = meters - 20000;
    minor += Math.ceil((band4 / 1000) * 100);
  }
  return Math.round(minor * surgeMultiplier);
}

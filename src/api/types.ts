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

export type PaymentPurpose = 'WALLET_TOPUP' | 'ORDER_ESCROW';
export type PaymentChannel = 'MTN_MOMO' | 'TELECEL_CASH' | 'AT_MONEY' | 'CARD';
export type PaystackPaymentStatus =
  | 'INITIALIZED'
  | 'PENDING'
  | 'SUCCESS'
  | 'CREDITED_TO_WALLET'
  | 'FAILED'
  | 'ABANDONED';

export interface Coordinates {
  lat: number;
  lng: number;
}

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

export interface CreateDeliveryOrderRequest {
  universityId: string;
  pickupLandmarkId?: string | null;
  dropoffLandmarkId?: string | null;
  pickupLabel: string;
  pickupLat: number;
  pickupLng: number;
  dropoffLabel: string;
  dropoffLat: number;
  dropoffLng: number;
  receiverName: string;
  receiverPhone: string;
  packageDescription: string;
  paymentMode: PaymentMode;
  prohibitedItemsConfirmed: boolean;
}

export interface DeliveryOrderResponse {
  id: string;
  trackingCode: string;
  universityId?: string;
  requesterId?: string;
  runnerId?: string | null;
  status: OrderStatus;
  paymentMode: PaymentMode;
  fulfillmentMode?: FulfillmentMode;
  parcelSize?: ParcelSize | null;
  pickupLabel: string;
  dropoffLabel: string;
  pickupLat?: number;
  pickupLng?: number;
  dropoffLat?: number;
  dropoffLng?: number;
  receiverName?: string;
  packageDescription: string;
  deliveryFeeMinor: number;
  currency: string;
  pickupPhotoUrl?: string | null;
  arrivedDropoffAt?: string | null;
  deliveredAt?: string | null;
  prohibitedItemsConfirmed?: boolean;
  prohibitedItemsConfirmedAt?: string | null;
  createdAt: string;
}

export interface OrderCreatedResponse {
  order: DeliveryOrderResponse;
  pickupCode: string;
  deliveryOtp: string;
}

export interface PaymentTransactionResponse {
  id: string;
  reference: string;
  purpose: PaymentPurpose;
  channel: PaymentChannel;
  status: PaystackPaymentStatus;
  amountMinor: number;
  currency: string;
  deliveryOrderId: string | null;
  authorizationUrl: string | null;
  displayText: string | null;
  gatewayResponse: string | null;
  failureReason?: string | null;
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
  city: string;
  lat: number;
  lng: number;
}

export const GHANA_LANDMARKS: readonly LandmarkPreset[] = [
  { id: 'accra-makola', name: 'Makola Market', zone: 'Accra Central', city: 'Accra', lat: 5.5469, lng: -0.2078 },
  { id: 'accra-osu', name: 'Osu Oxford Street', zone: 'Osu', city: 'Accra', lat: 5.5582, lng: -0.1817 },
  { id: 'accra-east-legon', name: 'East Legon', zone: 'A&C Mall', city: 'Accra', lat: 5.635, lng: -0.1558 },
  { id: 'accra-circle', name: 'Kwame Nkrumah Circle', zone: 'Accra', city: 'Accra', lat: 5.5701, lng: -0.2145 },
  { id: 'accra-airport-city', name: 'Airport City', zone: 'Kotoka', city: 'Accra', lat: 5.6052, lng: -0.1668 },
  { id: 'kumasi-adum', name: 'Adum Central', zone: 'Kumasi', city: 'Kumasi', lat: 6.6918, lng: -1.6221 },
  { id: 'kumasi-kejetia', name: 'Kejetia Market', zone: 'Kumasi', city: 'Kumasi', lat: 6.6989, lng: -1.6238 },
  { id: 'kumasi-ahodwo', name: 'Ahodwo Roundabout', zone: 'Kumasi', city: 'Kumasi', lat: 6.6634, lng: -1.6151 },
  { id: 'kumasi-knust', name: 'KNUST Main Gate', zone: 'Kumasi', city: 'Kumasi', lat: 6.6745, lng: -1.5716 },
  { id: 'takoradi-market-circle', name: 'Market Circle', zone: 'Takoradi Central', city: 'Takoradi', lat: 4.8974, lng: -1.7586 },
  { id: 'takoradi-mall', name: 'Takoradi Mall', zone: 'Airport Ridge', city: 'Takoradi', lat: 4.9168, lng: -1.7715 },
  { id: 'takoradi-anaji', name: 'Anaji Choice Mart', zone: 'Takoradi', city: 'Takoradi', lat: 4.9225, lng: -1.7876 },
  { id: 'cape-coast-kotokuraba', name: 'Kotokuraba Market', zone: 'Cape Coast', city: 'Cape Coast', lat: 5.1072, lng: -1.2466 },
  { id: 'cape-coast-ucc', name: 'UCC Main Gate', zone: 'Cape Coast', city: 'Cape Coast', lat: 5.1036, lng: -1.2825 },
  { id: 'cape-coast-pedu', name: 'Pedu Junction', zone: 'Cape Coast', city: 'Cape Coast', lat: 5.1189, lng: -1.2614 },
];

export const TAKORADI_LANDMARKS: readonly LandmarkPreset[] = GHANA_LANDMARKS;

export function distanceMeters(a: Coordinates, b: Coordinates): number {
  const EARTH_RADIUS_METERS = 6_371_000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return EARTH_RADIUS_METERS * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

export function formatMinorCurrency(minor: number, currency = 'GHS'): string {
  const symbol = currency === 'GHS' ? 'GH₵' : `${currency} `;
  return `${symbol}${(minor / 100).toFixed(2)}`;
}

/**
 * Piecewise tapered metro pricing matching digiyac-backend CampusPricingAdapter:
 * 0-1 km: GH₵5 base + GH₵0.50 per started 100m
 * 1-5 km: +GH₵2.50 per started km
 * 5-20 km: +GH₵1.50 per started km
 * >20 km: +GH₵1.00 per started km
 */
export function estimateDeliveryFeeMinor(meters: number, surgeMultiplier = 1): number {
  const baseFeeMinor = 500;
  if (!Number.isFinite(meters) || meters <= 0) {
    return Math.round(baseFeeMinor * surgeMultiplier);
  }
  const tier1Meters = Math.min(meters, 1_000);
  const tier1Fee = Math.ceil(tier1Meters / 100) * 50;

  const tier2Meters = Math.max(0, Math.min(meters, 5_000) - 1_000);
  const tier2Fee = tier2Meters > 0 ? Math.ceil(tier2Meters / 1_000) * 250 : 0;

  const tier3Meters = Math.max(0, Math.min(meters, 20_000) - 5_000);
  const tier3Fee = tier3Meters > 0 ? Math.ceil(tier3Meters / 1_000) * 150 : 0;

  const tier4Meters = Math.max(0, meters - 20_000);
  const tier4Fee = tier4Meters > 0 ? Math.ceil(tier4Meters / 1_000) * 100 : 0;

  return Math.round((baseFeeMinor + tier1Fee + tier2Fee + tier3Fee + tier4Fee) * surgeMultiplier);
}

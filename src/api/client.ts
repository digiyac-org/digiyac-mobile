import * as SecureStore from 'expo-secure-store';
import type {
  ApiResponse,
  AuthSession,
  AuthUser,
  DeliveryOrderResponse,
  PaymentMode,
  RunnerKycResponse,
  TravelerTripResponse,
  WalletSummaryResponse,
} from './types';

const SESSION_KEY = 'digiyac.auth.session.v1';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:8080'
).replace(/\/$/, '');

let cachedSession: AuthSession | null = null;

export async function loadStoredSession(): Promise<AuthSession | null> {
  try {
    const raw = await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    cachedSession = parsed;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveStoredSession(session: AuthSession): Promise<void> {
  cachedSession = session;
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session), {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function clearStoredSession(): Promise<void> {
  cachedSession = null;
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

interface FetchApiOptions extends RequestInit {
  skipSessionClearOn401?: boolean;
}

async function fetchApi<T>(path: string, init: FetchApiOptions = {}): Promise<ApiResponse<T>> {
  if (!__DEV__ && !API_BASE_URL.startsWith('https://')) {
    throw new Error(
      'Insecure HTTP API_BASE_URL is blocked in production builds; configure an https:// EXPO_PUBLIC_API_BASE_URL.',
    );
  }

  const { skipSessionClearOn401, ...requestInit } = init;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(requestInit.headers as Record<string, string> | undefined),
  };

  if (cachedSession?.accessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${cachedSession.accessToken}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...requestInit, headers });
  const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;

  if (res.status === 401 && !skipSessionClearOn401) {
    await clearStoredSession().catch(() => undefined);
  }

  if (!res.ok) {
    throw new Error(json?.message || `Request failed (${res.status})`);
  }

  return json ?? { success: true, data: null };
}

export const api = {
  auth: {
    login: (body: { identifier: string; password: string }) =>
      fetchApi<AuthSession>('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify(body),
        skipSessionClearOn401: true,
      }),
    register: (body: {
      fullName: string;
      phone: string;
      email: string;
      password: string;
      universityId: string;
    }) =>
      fetchApi<AuthSession>('/api/v1/auth/register', {
        method: 'POST',
        body: JSON.stringify(body),
        skipSessionClearOn401: true,
      }),
    me: () => fetchApi<AuthUser>('/api/v1/auth/me'),
    refresh: () => fetchApi<AuthSession>('/api/v1/auth/refresh', { method: 'POST' }),
  },
  deliveries: {
    listMine: () => fetchApi<DeliveryOrderResponse[]>('/api/v1/deliveries/my'),
    create: (body: {
      universityId: string;
      pickupLabel: string;
      pickupLat: number;
      pickupLng: number;
      dropoffLabel: string;
      dropoffLat: number;
      dropoffLng: number;
      packageDescription: string;
      recipientPhone: string;
      paymentMode: PaymentMode;
    }) =>
      fetchApi<DeliveryOrderResponse>('/api/v1/deliveries', {
        method: 'POST',
        body: JSON.stringify(body),
      }),
  },
  corridor: {
    listTrips: (originCity?: string, destinationCity?: string) => {
      const params = new URLSearchParams();
      if (originCity) params.set('originCity', originCity);
      if (destinationCity) params.set('destinationCity', destinationCity);
      const q = params.toString();
      return fetchApi<TravelerTripResponse[]>(`/api/v1/corridor/trips${q ? `?${q}` : ''}`);
    },
  },
  runners: {
    me: () => fetchApi<RunnerKycResponse>('/api/v1/runners/kyc/me'),
  },
  wallets: {
    me: () => fetchApi<WalletSummaryResponse>('/api/v1/wallets/me'),
  },
};

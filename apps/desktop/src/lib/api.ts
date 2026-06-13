import type { AuthTokens, CreateOrderRequest, CreateOrderResponse, Entitlement, Product, SyncPullResponse, SyncSnapshot } from '@deskrobot/shared-types';
import { invoke } from '@tauri-apps/api/core';

const DEFAULT_BASE = 'http://localhost:3000/api/v1';

async function getBaseUrl(): Promise<string> {
  try {
    const data = await invoke<{ settings: { apiBaseUrl: string } }>('get_app_data');
    return data.settings.apiBaseUrl || DEFAULT_BASE;
  } catch {
    return DEFAULT_BASE;
  }
}

async function getAccessToken(): Promise<string | null> {
  const auth = await invoke<{ accessToken: string } | null>('get_auth_state');
  return auth?.accessToken ?? null;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const base = await getBaseUrl();
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${base}${path}`, { ...options, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const desktopApi = {
  smsLogin: async (phone: string, nickname?: string) => {
    const tokens = await request<AuthTokens>('/auth/sms/login', {
      method: 'POST',
      body: JSON.stringify({ phone, nickname }),
    });
    await invoke('save_auth_state', {
      auth: { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken },
    });
    return tokens;
  },

  refresh: async () => {
    const auth = await invoke<{ refreshToken: string } | null>('get_auth_state');
    if (!auth?.refreshToken) throw new Error('未登录');
    const tokens = await request<AuthTokens>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: auth.refreshToken }),
    });
    await invoke('save_auth_state', {
      auth: { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken },
    });
    return tokens;
  },

  logout: async () => {
    await invoke('clear_auth_state');
  },

  products: () => request<Product[]>('/catalog/products'),

  entitlements: () => request<Entitlement>('/entitlements/me'),

  createOrder: (productId: string) =>
    request<CreateOrderResponse>('/billing/orders', {
      method: 'POST',
      body: JSON.stringify({ productId } satisfies CreateOrderRequest),
    }),

  getOrder: (orderId: string) => request<Record<string, unknown>>(`/billing/orders/${orderId}`),

  mockPay: (orderId: string) =>
    request(`/billing/orders/${orderId}/mock-pay`, { method: 'POST' }),

  syncPush: (snapshot: SyncSnapshot) =>
    request('/sync/push', { method: 'POST', body: JSON.stringify({ snapshot }) }),

  syncPull: () => request<SyncPullResponse>('/sync/pull'),

  seasons: () => request<Array<Record<string, unknown>>>('/catalog/seasons'),
};

export type { Product, Entitlement, SyncSnapshot };

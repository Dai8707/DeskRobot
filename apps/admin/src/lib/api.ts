const API_BASE = '/api/v1';

export function getToken(): string | null {
  return localStorage.getItem('admin_token');
}

export function setToken(token: string) {
  localStorage.setItem('admin_token', token);
}

export function clearToken() {
  localStorage.removeItem('admin_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  login: (username: string, password: string) =>
    request<{ accessToken: string }>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  stats: () =>
    request<{ users: number; products: number; orders: number; paidOrders: number; revenueCents: number }>(
      '/admin/stats/overview',
    ),
  products: () => request<Array<Record<string, unknown>>>('/admin/products'),
  createProduct: (data: Record<string, unknown>) =>
    request('/admin/products', { method: 'POST', body: JSON.stringify(data) }),
  updateProduct: (id: string, data: Record<string, unknown>) =>
    request(`/admin/products/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  orders: () => request<Array<Record<string, unknown>>>('/admin/orders'),
  users: () => request<Array<Record<string, unknown>>>('/admin/users'),
  seasons: () => request<Array<Record<string, unknown>>>('/admin/seasons'),
  createSeason: (data: Record<string, unknown>) =>
    request('/admin/seasons', { method: 'POST', body: JSON.stringify(data) }),
  quotes: () => request<Array<Record<string, unknown>>>('/admin/quotes'),
  refundOrder: (id: string) => request(`/admin/orders/${id}/refund`, { method: 'POST' }),
};

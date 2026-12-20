/* Thin client for the E-Commerce API.
   Base URL comes from VITE_API_URL; nothing here falls back to mock data. */

export const API_BASE = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
export const isConfigured = API_BASE.length > 0;

export type Product = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  price: number;
  stockQuantity: number;
  categoryId: string;
};

export type Category = { id: string; name: string };

export type CartItem = {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
};

export type Cart = {
  id: string;
  userId: string;
  items: CartItem[];
  total: number;
};

export type OrderItem = {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
};

export type Order = {
  id: string;
  userId: string;
  items: OrderItem[];
  total: number;
  createdAt: string;
};

export type AuthResponse = {
  token: string;
  userId: string;
  expiresAt: string;
};

export type Paged<T> = {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
};

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type Envelope<T> = { data: T; message: string; status: boolean; statusCode: number };

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function messageFrom(payload: unknown, status: number): string {
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>;
    const candidates = [record.message, record.detail, record.title];
    for (const candidate of candidates) {
      if (typeof candidate === 'string' && candidate.trim()) return candidate;
    }
  }
  if (status === 401) return 'The API rejected those credentials.';
  if (status === 403) return 'The API refused that request for this account.';
  if (status === 404) return 'The API could not find that record.';
  return `The API answered with status ${status}.`;
}

type RequestOptions = { method?: string; body?: unknown; token?: string | null };

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!isConfigured) {
    throw new ApiError('VITE_API_URL is not set, so there is no API to call.', 0);
  }
  const { method = 'GET', body, token } = options;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'The API did not answer. Check that it is running, and that it allows this site to call it.',
      0,
    );
  }

  const text = await response.text();
  const payload = text ? parseJson(text) : null;

  if (!response.ok) {
    throw new ApiError(messageFrom(payload, response.status), response.status);
  }
  return payload as T;
}

/* Auth endpoints answer with the payload directly, not the response envelope. */
export function login(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/Api/V1/Auth/login', {
    method: 'POST',
    body: { email, password },
  });
}

export function register(name: string, email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>('/Api/V1/Auth/register', {
    method: 'POST',
    body: { name, email, password },
  });
}

export async function listProducts(params: {
  name?: string;
  categoryId?: string;
  pageNumber?: number;
  pageSize?: number;
}): Promise<Paged<Product>> {
  const query = new URLSearchParams();
  if (params.name) query.set('name', params.name);
  if (params.categoryId) query.set('categoryId', params.categoryId);
  query.set('pageNumber', String(params.pageNumber ?? 1));
  query.set('pageSize', String(params.pageSize ?? 60));
  const envelope = await request<Envelope<Paged<Product>>>(`/Api/V1/Products?${query.toString()}`);
  return envelope.data;
}

export async function getProduct(id: string): Promise<Product> {
  const envelope = await request<Envelope<Product>>(`/Api/V1/Products/${id}`);
  return envelope.data;
}

export async function listCategories(): Promise<Category[]> {
  const envelope = await request<Envelope<Paged<Category>>>('/Api/V1/Categories?pageNumber=1&pageSize=60');
  return envelope.data.items;
}

export async function createCart(token: string): Promise<string> {
  const envelope = await request<Envelope<string>>('/Api/V1/Carts', { method: 'POST', token });
  return envelope.data;
}

export async function listCarts(token: string): Promise<Cart[]> {
  const envelope = await request<Envelope<Paged<Cart>>>('/Api/V1/Carts?pageNumber=1&pageSize=20', { token });
  return envelope.data.items;
}

export async function getCart(token: string, cartId: string): Promise<Cart> {
  const envelope = await request<Envelope<Cart>>(`/Api/V1/Carts/${cartId}`, { token });
  return envelope.data;
}

export async function addCartItem(
  token: string,
  cartId: string,
  productId: string,
  quantity: number,
): Promise<string> {
  const envelope = await request<Envelope<string>>('/Api/V1/CartItems', {
    method: 'POST',
    token,
    body: { cartId, productId, quantity },
  });
  return envelope.data;
}

export async function updateCartItem(token: string, itemId: string, quantity: number): Promise<string> {
  const envelope = await request<Envelope<string>>(`/Api/V1/CartItems/${itemId}`, {
    method: 'PUT',
    token,
    body: { quantity },
  });
  return envelope.data;
}

export async function placeOrder(token: string, cartId: string): Promise<Order> {
  const envelope = await request<Envelope<Order>>('/Api/V1/Orders', {
    method: 'POST',
    token,
    body: { cartId },
  });
  return envelope.data;
}

export async function getOrder(token: string, orderId: string): Promise<Order> {
  const envelope = await request<Envelope<Order>>(`/Api/V1/Orders/${orderId}`, { token });
  return envelope.data;
}

export async function deleteCartItem(token: string, itemId: string): Promise<string> {
  const envelope = await request<Envelope<string>>(`/Api/V1/CartItems/${itemId}`, {
    method: 'DELETE',
    token,
  });
  return envelope.data;
}

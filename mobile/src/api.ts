import { API_URL } from './config';
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from './storage/tokens';
import {
  ApiError,
  type ApiErrorData,
  type CarBrand,
  type CarModel,
  type Category,
  type CreateOrderPayload,
  type GarageCar,
  type Order,
  type PaginatedResponse,
  type Product,
  type RegisterPayload,
  type Review,
  type TokenPair,
  type User,
} from './types/api';

const TIMEOUT_MS = 10_000;
const UNAVAILABLE_MESSAGE =
  `Сервер ${API_URL} недоступен. Проверьте, что Django запущен командой ` +
  '"python manage.py runserver 0.0.0.0:8000" и устройство в той же сети Wi-Fi.';

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler = () => {};

export function setUnauthorizedHandler(handler: UnauthorizedHandler): void {
  onUnauthorized = handler;
}

export function mediaUrl(path: string | null | undefined): string | null {
  if (!path) {
    return null;
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_URL}${normalized}`;
}

interface SendOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
}

async function send(path: string, { method = 'GET', body, auth = true }: SendOptions = {}): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Client-Type': 'mobile',
  };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAccessToken();
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(UNAVAILABLE_MESSAGE, 0);
  } finally {
    clearTimeout(timer);
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  const refresh = getRefreshToken();
  if (!refresh) {
    return false;
  }
  if (refreshPromise) {
    return refreshPromise;
  }
  refreshPromise = (async () => {
    try {
      const response = await send('/api/auth/token/refresh/', {
        method: 'POST',
        body: { refresh },
        auth: false,
      });
      if (!response.ok) {
        return false;
      }
      const data = (await response.json()) as TokenPair;
      await saveTokens(data);
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

function formatErrorData(data: unknown): string {
  if (!data || typeof data !== 'object') {
    return '';
  }
  const record = data as Record<string, unknown>;
  if (typeof record.detail === 'string') {
    return record.detail;
  }
  return Object.entries(record)
    .filter(([field]) => field !== 'incompatible_product_ids')
    .map(([field, messages]) => {
      const text = Array.isArray(messages) ? messages.join(' ') : String(messages);
      return field === 'non_field_errors' ? text : `${field}: ${text}`;
    })
    .filter(Boolean)
    .join('\n');
}

async function request<T>(path: string, options: SendOptions = {}): Promise<T> {
  let response = await send(path, options);

  if (response.status === 401 && options.auth !== false && getRefreshToken()) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      response = await send(path, options);
    } else {
      await clearTokens();
      onUnauthorized();
    }
  }

  if (!response.ok) {
    let message = `Сервер ответил ошибкой ${response.status}`;
    let parsedData: ApiErrorData | undefined;
    try {
      const json = (await response.json()) as ApiErrorData;
      parsedData = json;
      const formatted = formatErrorData(json);
      if (formatted) {
        message = formatted;
      }
    } catch {
      // Ответ не JSON (например, HTML-ошибка) — оставляем базовое сообщение
    }
    throw new ApiError(message, response.status, parsedData);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

// --- Аутентификация и профиль ---

export function login(username: string, password: string): Promise<TokenPair> {
  return request<TokenPair>('/api/auth/token/', {
    method: 'POST',
    body: { username, password },
    auth: false,
  });
}

export function register(payload: RegisterPayload): Promise<User> {
  return request<User>('/api/auth/register/', {
    method: 'POST',
    body: payload,
    auth: false,
  });
}

export function fetchMe(): Promise<User> {
  return request<User>('/api/auth/me/');
}

// --- Каталог (Д11) ---

export function fetchCategories(): Promise<Category[]> {
  return request<Category[]>('/api/catalog/categories/', { auth: false });
}

export interface ProductQueryParams {
  page?: number;
  search?: string;
  category?: string;
  garage?: boolean;
  inStock?: boolean;
}

export function fetchProducts(params: ProductQueryParams = {}): Promise<PaginatedResponse<Product>> {
  const query = new URLSearchParams();
  if (params.page && params.page > 1) {
    query.set('page', String(params.page));
  }
  if (params.search?.trim()) {
    query.set('search', params.search.trim());
  }
  if (params.category) {
    query.set('category', params.category);
  }
  if (params.garage) {
    query.set('garage', '1');
  }
  if (params.inStock) {
    query.set('in_stock', '1');
  }
  const suffix = query.toString() ? `?${query.toString()}` : '';
  return request<PaginatedResponse<Product>>(`/api/catalog/products/${suffix}`, {
    auth: Boolean(params.garage),
  });
}

export function fetchProduct(id: number): Promise<Product> {
  return request<Product>(`/api/catalog/products/${id}/`, {
    auth: Boolean(getAccessToken()),
  });
}

// --- Отзывы (М1) ---

export function fetchProductReviews(
  productId: number,
  page = 1,
): Promise<PaginatedResponse<Review>> {
  const suffix = page > 1 ? `?page=${page}` : '';
  return request<PaginatedResponse<Review>>(`/api/catalog/products/${productId}/reviews/${suffix}`, {
    auth: false,
  });
}

export function createProductReview(
  productId: number,
  payload: { rating: number; text: string },
): Promise<Review> {
  return request<Review>(`/api/catalog/products/${productId}/reviews/`, {
    method: 'POST',
    body: payload,
  });
}

// --- Гараж (Д11) ---

export function fetchCarBrands(): Promise<CarBrand[]> {
  return request<CarBrand[]>('/api/catalog/car-brands/', { auth: false });
}

export function fetchCarModels(brandName?: string): Promise<CarModel[]> {
  const suffix = brandName ? `?brand=${encodeURIComponent(brandName)}` : '';
  return request<CarModel[]>(`/api/catalog/car-models/${suffix}`, { auth: false });
}

export function fetchGarage(): Promise<GarageCar[]> {
  return request<GarageCar[]>('/api/garage/');
}

export function addGarageCar(payload: { car_model_id: number; year: number }): Promise<GarageCar> {
  return request<GarageCar>('/api/garage/', {
    method: 'POST',
    body: payload,
  });
}

export function deleteGarageCar(id: number): Promise<void> {
  return request<void>(`/api/garage/${id}/`, {
    method: 'DELETE',
  });
}

// --- Заказы ---

export function fetchOrders(): Promise<Order[]> {
  return request<Order[]>('/api/orders/');
}

export function fetchOrder(id: number): Promise<Order> {
  return request<Order>(`/api/orders/${id}/`);
}

export function createOrder(payload: CreateOrderPayload): Promise<Order> {
  return request<Order>('/api/orders/', {
    method: 'POST',
    body: payload,
  });
}

export function cancelOrder(id: number): Promise<Order> {
  return request<Order>(`/api/orders/${id}/cancel/`, {
    method: 'POST',
  });
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  is_manager: boolean;
  role: 'manager' | 'customer';
}

export interface TokenPair {
  access: string;
  refresh?: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  first_name: string;
  last_name?: string;
  phone?: string;
  password: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  accent: string;
  accent_rgb: string;
}

export interface CarBrand {
  id: number;
  name: string;
}

export interface CarModel {
  id: number;
  brand: number;
  brand_name: string;
  name: string;
  year_from: number;
  year_to: number;
  car_key: string;
}

export interface GarageCar {
  id: number;
  car_model_id: number;
  brand: string;
  model: string;
  year: number;
  year_from: number;
  year_to: number;
  car_key: string;
  created_at: string;
}

export interface Product {
  id: number;
  title: string;
  slug: string;
  sku: string;
  oem_number: string;
  category: string;
  category_slug: string;
  category_id: number;
  manufacturer: string;
  manufacturer_id: number;
  description: string;
  price: number;
  stock: number;
  image: string | null;
  is_active: boolean;
  avg_rating: number | null;
  reviews_count: number;
  can_review: boolean;
  compat: string[];
  compatible_model_ids: number[];
}

export interface Review {
  id: number;
  author_username: string;
  rating: number;
  text: string;
  created_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface OrderItem {
  product_id: number;
  title: string;
  sku: string;
  price: number;
  quantity: number;
}

export type OrderStatus = 'new' | 'confirmed' | 'shipped' | 'done' | 'cancelled';

export interface Order {
  id: number;
  username: string;
  status: OrderStatus;
  status_display: string;
  allowed_transitions: OrderStatus[];
  can_be_cancelled: boolean;
  full_name: string;
  phone: string;
  address: string;
  comment: string;
  created_at: string;
  items: OrderItem[];
  total_price: number;
}

export interface CreateOrderPayload {
  full_name: string;
  phone: string;
  address: string;
  comment: string;
  confirm_incompatible: boolean;
  items: { product_id: number; quantity: number }[];
}

export interface CartStoredItem {
  productId: number;
  quantity: number;
  product: Product;
}

export interface ApiErrorData {
  detail?: string;
  incompatible_product_ids?: number[];
  [key: string]: unknown;
}

export class ApiError extends Error {
  status: number;
  data?: ApiErrorData;

  constructor(message: string, status: number, data?: ApiErrorData) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

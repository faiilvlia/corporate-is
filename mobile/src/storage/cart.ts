import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartStoredItem } from '../types/api';

const CART_KEY = 'veloce.cart';

export async function loadCart(): Promise<CartStoredItem[]> {
  try {
    const raw = await AsyncStorage.getItem(CART_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item): item is CartStoredItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as CartStoredItem).productId === 'number' &&
        typeof (item as CartStoredItem).quantity === 'number' &&
        (item as CartStoredItem).quantity > 0 &&
        Boolean((item as CartStoredItem).product),
    );
  } catch {
    return [];
  }
}

export async function saveCart(items: CartStoredItem[]): Promise<void> {
  try {
    await AsyncStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch {
    // Игнорируем сбой записи в хранилище — корзина останется в памяти на время сессии
  }
}

import React, { createContext, useContext, useEffect, useState } from 'react';
import { loadCart, saveCart } from '../storage/cart';
import type { CartStoredItem, Product } from '../types/api';

interface CartContextValue {
  items: CartStoredItem[];
  loaded: boolean;
  totalCount: number;
  totalPrice: number;
  getQuantity: (productId: number) => number;
  addToCart: (product: Product) => void;
  changeQuantity: (productId: number, delta: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart должен использоваться внутри CartProvider');
  }
  return ctx;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartStoredItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let ignore = false;
    loadCart().then((saved) => {
      if (!ignore) {
        setItems(saved);
        setLoaded(true);
      }
    });
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (loaded) {
      saveCart(items);
    }
  }, [items, loaded]);

  function getQuantity(productId: number): number {
    return items.find((item) => item.productId === productId)?.quantity ?? 0;
  }

  function addToCart(product: Product): void {
    setItems((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        const nextQty = Math.min(existing.quantity + 1, product.stock);
        return prev.map((item) =>
          item.productId === product.id ? { ...item, quantity: nextQty, product } : item,
        );
      }
      if (product.stock <= 0) {
        return prev;
      }
      return [...prev, { productId: product.id, quantity: 1, product }];
    });
  }

  function changeQuantity(productId: number, delta: number): void {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) {
            return item;
          }
          const nextQty = Math.min(item.quantity + delta, item.product.stock);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0),
    );
  }

  function removeFromCart(productId: number): void {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }

  function clearCart(): void {
    setItems([]);
  }

  const totalCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        loaded,
        totalCount,
        totalPrice,
        getQuantity,
        addToCart,
        changeQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

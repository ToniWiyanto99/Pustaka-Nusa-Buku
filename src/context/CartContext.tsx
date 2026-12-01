import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { CartItem, Product, Coupon } from '../types';
import { BookStoreService } from '../services/store';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';

interface CartContextType {
  items: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  finalTotal: number;
  appliedCoupon: Coupon | null;
  applyCoupon: (code: string) => boolean;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const { isAdmin, user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const hydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    hydratedRef.current = false;
    fetch('/api/v1/cart', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data) {
          setItems(Array.isArray(data.items) ? data.items : []);
          setAppliedCoupon(data.appliedCoupon || null);
        }
        hydratedRef.current = true;
      })
      .catch(() => {
        hydratedRef.current = true;
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    fetch('/api/v1/cart', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, appliedCoupon })
    }).catch(() => {});
  }, [items, appliedCoupon]);

  const addToCart = (product: Product, quantity: number = 1) => {
    if (isAdmin) {
      showToast(
        'Mode Administrator Aktif',
        'Akun Administrator hanya untuk mengelola toko, stok, akun, dan keuangan—tidak diperbolehkan melakukan pembelian.',
        'error'
      );
      return;
    }

    if (product.stock <= 0) {
      showToast('Stok Habis', `Mohon maaf, buku "${product.title}" sedang habis.`, 'error');
      return;
    }

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx >= 0) {
        const currentQty = prev[idx].quantity;
        const newQty = Math.min(currentQty + quantity, product.stock);
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: newQty };
        return updated;
      }
      return [...prev, { product, quantity: Math.min(quantity, product.stock) }];
    });

    showToast('Ditambahkan ke Keranjang', `"${product.title}" berhasil masuk ke keranjang belanja.`, 'success');
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
    showToast('Dihapus dari Keranjang', 'Item telah dihapus dari keranjang belanja.', 'info');
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems((prev) =>
      prev.map((item) => {
        if (item.product.id === productId) {
          const validQty = Math.min(quantity, item.product.stock);
          return { ...item, quantity: validQty };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
  };

  const totalItems = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items]
  );

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (subtotal < appliedCoupon.minSpend) return 0;
    const raw = (subtotal * appliedCoupon.discountPercent) / 100;
    return Math.min(raw, appliedCoupon.maxDiscount);
  }, [subtotal, appliedCoupon]);

  const shippingFee = useMemo(() => {
    if (items.length === 0) return 0;
    if (subtotal >= 250000) return 0;
    return 15000;
  }, [items.length, subtotal]);

  const finalTotal = useMemo(() => {
    return Math.max(0, subtotal - discountAmount + shippingFee);
  }, [subtotal, discountAmount, shippingFee]);

  const applyCoupon = (code: string): boolean => {
    const res = BookStoreService.validateCoupon(code, subtotal);
    if (!res.valid || !res.coupon) {
      showToast('Kupon Tidak Valid', res.message, 'error');
      return false;
    }
    setAppliedCoupon(res.coupon);
    showToast('Kupon Berhasil Diterapkan', res.message, 'success');
    return true;
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    showToast('Kupon Dihapus', 'Kupon promo telah dilepas.', 'info');
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
        discountAmount,
        shippingFee,
        finalTotal,
        appliedCoupon,
        applyCoupon,
        removeCoupon
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within CartProvider');
  }
  return context;
};

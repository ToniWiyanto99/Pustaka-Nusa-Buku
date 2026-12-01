import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Product } from '../types';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';
import { BookStoreService } from '../services/store';

interface WishlistContextType {
  wishlistIds: string[];
  wishlistProducts: Product[];
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;
  removeFromWishlist: (productId: string) => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const { isAdmin, user } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const hydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    hydratedRef.current = false;
    fetch('/api/v1/wishlist', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        if (data && Array.isArray(data.productIds)) {
          setWishlistIds(data.productIds);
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
    fetch('/api/v1/wishlist', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productIds: wishlistIds })
    }).catch(() => {});
  }, [wishlistIds]);

  const allProducts = BookStoreService.getProducts();
  const wishlistProducts = allProducts.filter((p) => wishlistIds.includes(p.id));

  const toggleWishlist = (product: Product) => {
    if (isAdmin) {
      showToast(
        'Mode Administrator Aktif',
        'Fitur Wishlist hanya tersedia untuk akun Pembeli/User.',
        'info'
      );
      return;
    }

    const exists = wishlistIds.includes(product.id);
    if (exists) {
      setWishlistIds((prev) => prev.filter((id) => id !== product.id));
      showToast('Dihapus dari Wishlist', `"${product.title}" dihapus dari daftar impian.`, 'info');
    } else {
      setWishlistIds((prev) => [...prev, product.id]);
      showToast('Ditambahkan ke Wishlist', `"${product.title}" disimpan ke daftar impian Anda.`, 'success');
    }
  };

  const removeFromWishlist = (productId: string) => {
    setWishlistIds((prev) => prev.filter((id) => id !== productId));
  };

  const isInWishlist = (productId: string) => wishlistIds.includes(productId);

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistProducts,
        toggleWishlist,
        isInWishlist,
        removeFromWishlist
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within WishlistProvider');
  }
  return context;
};

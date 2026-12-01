import React from 'react';
import { X, Heart, Trash2, ShoppingBag, Shield } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatRupiah } from '../../services/store';
import { Product } from '../../types';
import { ResilientCover } from '../reactbits/ReactBitsUI';

interface WishlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct: (p: Product) => void;
  onNavigateCatalog: () => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  isOpen,
  onClose,
  onSelectProduct,
  onNavigateCatalog
}) => {
  const { isAdmin } = useAuth();
  const { wishlistProducts, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-stone-950/60 backdrop-blur-sm">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
        <div className="w-screen sm:max-w-md bg-white dark:bg-stone-900 shadow-2xl border-l border-stone-200 dark:border-stone-800 flex flex-col">
          {/* Top Bar */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-stone-100 dark:border-stone-800">
            <div className="flex items-center gap-2 min-w-0">
              {isAdmin ? (
                <Shield className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              ) : (
                <Heart className="w-5 h-5 text-rose-500 fill-rose-500 shrink-0" />
              )}
              <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 truncate">
                {isAdmin ? 'Fitur Khusus Pembeli' : `Daftar Impian (${wishlistProducts.length})`}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              aria-label="Tutup Wishlist"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5">
            {isAdmin ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
                <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-800">
                  <Shield className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                    Pemisahan Peran RBAC
                  </span>
                  <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                    Akun Administrator Tidak Memiliki Wishlist
                  </h3>
                  <p className="text-xs text-stone-500 max-w-[270px] leading-relaxed">
                    Wishlist hanya tersedia untuk akun Pembeli. Sebagai Administrator, fokus utama Anda adalah mengelola stok, katalog, pembayaran, pengguna, dan laporan keuangan.
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Tutup Panel
                </button>
              </div>
            ) : wishlistProducts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-500 flex items-center justify-center">
                  <Heart className="w-8 h-8" />
                </div>
                <h3 className="text-sm font-bold text-stone-800 dark:text-stone-200">
                  Wishlist Masih Kosong
                </h3>
                <p className="text-xs text-stone-500 max-w-[240px] leading-relaxed">
                  Belum ada buku impian yang Anda simpan. Klik ikon hati pada sampul buku untuk menyimpannya di sini.
                </p>
                <button
                  onClick={() => {
                    onClose();
                    onNavigateCatalog();
                  }}
                  className="mt-2 text-xs font-semibold px-4 py-2.5 bg-stone-900 dark:bg-amber-600 text-white rounded-xl hover:bg-stone-800 cursor-pointer"
                >
                  Jelajahi Buku Sekarang
                </button>
              </div>
            ) : (
              wishlistProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="flex gap-3 p-3 rounded-xl border border-stone-100 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-800/40"
                >
                  <div
                    onClick={() => {
                      onClose();
                      onSelectProduct(prod);
                    }}
                    className="w-16 h-22 shrink-0 cursor-pointer overflow-hidden rounded shadow-sm bg-stone-200 dark:bg-stone-700"
                  >
                    <ResilientCover
                      src={prod.coverImage}
                      alt={prod.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-400">
                          {prod.categoryName}
                        </span>
                        <button
                          onClick={() => removeFromWishlist(prod.id)}
                          className="text-stone-400 hover:text-rose-500 p-1 cursor-pointer"
                          title="Hapus dari wishlist"
                          aria-label="Hapus dari wishlist"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <h4
                        onClick={() => {
                          onClose();
                          onSelectProduct(prod);
                        }}
                        className="text-xs font-bold text-stone-900 dark:text-stone-100 line-clamp-1 cursor-pointer hover:underline"
                      >
                        {prod.title}
                      </h4>
                      <p className="text-[11px] text-stone-500 truncate">{prod.author}</p>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-stone-200/50 dark:border-stone-700/50">
                      <span className="text-xs font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                        {formatRupiah(prod.price)}
                      </span>

                      <button
                        onClick={() => {
                          addToCart(prod, 1);
                          removeFromWishlist(prod.id);
                        }}
                        className="py-1.5 px-3 rounded-lg bg-stone-900 hover:bg-stone-800 dark:bg-amber-600 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>Ke Keranjang</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

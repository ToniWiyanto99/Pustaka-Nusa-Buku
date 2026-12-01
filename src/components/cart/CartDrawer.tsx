import React, { useState } from 'react';
import { X, Trash2, ArrowRight, Tag, ShoppingBag, ShieldCheck, Lock, Shield } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatRupiah } from '../../services/store';
import { ResilientCover } from '../reactbits/ReactBitsUI';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose, onOpenCheckout }) => {
  const { isAuthenticated, isAdmin } = useAuth();
  const {
    items,
    updateQuantity,
    removeFromCart,
    subtotal,
    discountAmount,
    shippingFee,
    finalTotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon
  } = useCart();

  const [couponCode, setCouponCode] = useState('');

  if (!isOpen) return null;

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    const ok = applyCoupon(couponCode);
    if (ok) {
      setCouponCode('');
    }
  };

  const handleCheckoutClick = () => {
    onClose();
    onOpenCheckout();
  };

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
                <ShoppingBag className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
              )}
              <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 truncate">
                {isAdmin
                  ? 'Akses Keranjang Dibatasi'
                  : `Keranjang Belanja (${items.reduce((s, i) => s + i.quantity, 0)})`}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              aria-label="Tutup Keranjang"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Items List or Admin Guard */}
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
                    Akun Administrator Tidak Dapat Berbelanja
                  </h3>
                  <p className="text-xs text-stone-500 max-w-[280px] leading-relaxed">
                    Role Administrator dikhususkan untuk mengontrol stok buku, manajemen akun pengguna, verifikasi data pembayaran, dan memantau grafik keuangan toko.
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Kembali ke Kontrol Admin
                </button>
              </div>
            ) : items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-16 h-16 rounded-full bg-stone-100 dark:bg-stone-800 flex items-center justify-center text-stone-400">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="text-sm font-bold text-stone-800 dark:text-stone-200">
                  Keranjang Masih Kosong
                </h3>
                <p className="text-xs text-stone-500 max-w-[220px]">
                  Temukan buku, komik, atau novel favorit Anda sekarang dan nikmati promo menarik.
                </p>
                <button
                  onClick={onClose}
                  className="mt-2 text-xs font-semibold px-4 py-2.5 bg-stone-900 dark:bg-amber-600 text-white rounded-xl hover:bg-stone-800 cursor-pointer"
                >
                  Mulai Belanja
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.product.id}
                  className="flex gap-3 p-3 rounded-xl border border-stone-100 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-800/40"
                >
                  <ResilientCover
                    src={item.product.coverImage}
                    alt={item.product.title}
                    className="w-16 h-20 object-cover rounded shadow-sm shrink-0 bg-stone-200 dark:bg-stone-700"
                  />
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 line-clamp-1">
                          {item.product.title}
                        </h4>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="text-stone-400 hover:text-rose-500 p-1 cursor-pointer shrink-0"
                          aria-label="Hapus item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[11px] text-stone-500 truncate">
                        {item.product.categoryName} · {item.product.author}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="text-xs font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                        {formatRupiah(item.product.price)}
                      </span>

                      <div className="flex items-center border border-stone-200 dark:border-stone-700 rounded-lg overflow-hidden bg-white dark:bg-stone-900 text-xs">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="px-2.5 py-1 font-semibold tabular-nums text-stone-800 dark:text-stone-200">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          disabled={item.quantity >= item.product.stock}
                          className="w-8 h-8 flex items-center justify-center text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Bottom Footer: Coupon & Summary */}
          {!isAdmin && items.length > 0 && (
            <div className="p-4 sm:p-6 border-t border-stone-100 dark:border-stone-800 space-y-4 bg-stone-50/50 dark:bg-stone-900/50">
              <div className="space-y-1.5">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs">
                    <div className="flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300">
                      <Tag className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Kupon: <strong>{appliedCoupon.code}</strong> (-{appliedCoupon.discountPercent}%)
                      </span>
                    </div>
                    <button
                      onClick={removeCoupon}
                      className="text-stone-400 hover:text-stone-600 text-[11px] underline cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="Kode Kupon (cth: PUSTAKAHEMAT10)"
                      className="flex-1 min-w-0 text-xs px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2.5 bg-stone-800 text-white dark:bg-stone-700 hover:bg-stone-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer shrink-0"
                    >
                      Terapkan
                    </button>
                  </form>
                )}

                <div className="text-[11px] text-stone-500">
                  {subtotal >= 250000 ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" /> Selamat! Anda berhak Gratis Ongkir seluruh Jawa.
                    </span>
                  ) : (
                    <span>
                      Belanja <strong className="tabular-nums">{formatRupiah(250000 - subtotal)}</strong> lagi untuk Gratis Ongkir!
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-stone-600 dark:text-stone-400">
                  <span>Subtotal Produk</span>
                  <span className="tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                    {formatRupiah(subtotal)}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Diskon Kupon</span>
                    <span className="tabular-nums font-semibold">-{formatRupiah(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-stone-600 dark:text-stone-400">
                  <span>Estimasi Ongkir</span>
                  <span className="tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                    {shippingFee === 0 ? 'GRATIS' : formatRupiah(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-stone-900 dark:text-stone-100 pt-2 border-t border-stone-200 dark:border-stone-800">
                  <span>Total Pembayaran</span>
                  <span className="tabular-nums text-amber-700 dark:text-amber-400">
                    {formatRupiah(finalTotal)}
                  </span>
                </div>
              </div>

              {!isAuthenticated && (
                <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl text-[11px] text-amber-900 dark:text-amber-200 flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                  <span>Anda harus masuk/login terlebih dahulu sebelum melakukan checkout.</span>
                </div>
              )}

              <button
                onClick={handleCheckoutClick}
                className="rb-glare-sweep w-full py-3.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
              >
                {isAuthenticated ? (
                  <>
                    <span>Lanjut ke Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Masuk untuk Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

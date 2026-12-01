import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Package,
  Heart,
  Sparkles,
  MapPin,
  Truck,
  CheckCircle2,
  Clock,
  ShoppingBag,
  ArrowRight,
  X,
  Printer,
  Ban,
  Shield,
  Check,
  RotateCcw,
  Search
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { BookStoreService, formatRupiah, formatIndoDate } from '../../services/store';
import { Order, Product } from '../../types';
import { SpotlightCard, CountUp, ResilientCover } from '../reactbits/ReactBitsUI';

interface UserDashboardProps {
  initialTab?: 'orders' | 'profile' | 'wishlist' | 'recommended';
  onSelectProduct: (p: Product) => void;
  onOpenCart: () => void;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
  onNavigateCatalog?: () => void;
  onOpenAdminDashboard?: () => void;
}

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1535713875002?w=150&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150&auto=format&fit=crop&q=80'
];

export const UserDashboard: React.FC<UserDashboardProps> = ({
  initialTab,
  onSelectProduct,
  onOpenCart,
  onOpenAuth,
  onNavigateCatalog,
  onOpenAdminDashboard
}) => {
  const { user, updateProfile, isAuthenticated, isAdmin, loginAsDemoUser } = useAuth();
  const { wishlistProducts, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'orders' | 'profile' | 'wishlist' | 'recommended'>(
    initialTab || 'orders'
  );

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const [selectedOrderTracking, setSelectedOrderTracking] = useState<Order | null>(null);
  const [selectedOrderInvoice, setSelectedOrderInvoice] = useState<Order | null>(null);
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<string | null>(null);

  // Orders Filter & Search state
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderSearch, setOrderSearch] = useState<string>('');

  // Profile edit states
  const [name, setName] = useState(user?.name || 'Budi Santoso');
  const [phone, setPhone] = useState(user?.phone || '085712345678');
  const [addressLine, setAddressLine] = useState(
    user?.address?.address || 'Komplek Permata Hijau Blok C No. 14, Kebayoran Lama'
  );
  const [city, setCity] = useState(user?.address?.city || 'Jakarta Selatan');
  const [postalCode, setPostalCode] = useState(user?.address?.postalCode || '12210');
  const [selectedAvatar, setSelectedAvatar] = useState(user?.avatar || PRESET_AVATARS[0]);

  // Guard: Admin accounts use the Admin Control Center instead of the buyer dashboard
  if (isAdmin && user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="p-8 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-md space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto border border-amber-200 dark:border-amber-800">
            <Shield className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
              Mode Pengelola Aplikasi
            </span>
            <h2 className="text-xl font-bold font-serif text-stone-900 dark:text-stone-100">
              Akses Dialihkan ke Panel Administrator
            </h2>
            <p className="text-xs text-stone-500 max-w-md mx-auto leading-relaxed">
              Akun <strong>{user.name}</strong> memiliki peran Administrator sehingga tidak menggunakan keranjang belanja, wishlist, atau riwayat pembelian pelanggan. Gunakan Pusat Kontrol Administrator untuk mengelola stok buku, pengguna, data pembayaran, dan grafik keuangan.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            {onOpenAdminDashboard && (
              <button
                onClick={onOpenAdminDashboard}
                className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                Buka Pusat Kontrol Administrator
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {onNavigateCatalog && (
              <button
                onClick={onNavigateCatalog}
                className="px-5 py-3 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Lihat Etalase Katalog
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // If user is not authenticated, show a friendly prompt with 1-click demo access to order history
  if (!user || !isAuthenticated) {
    // Check if there are any guest orders made in this session
    const guestOrders = BookStoreService.getOrders().filter(
      (o) => o.userId === 'guest-user' || o.userEmail === 'pembeli@pustakanusa.com'
    );

    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="p-8 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-md space-y-4">
          <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center mx-auto">
            <Package className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold font-serif text-stone-900 dark:text-stone-100">
            Riwayat Pemesanan & Status Pengiriman
          </h2>
          <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
            Akses riwayat pesanan, status pembayaran, nomor resi ekspedisi, dan faktur invoice resmi Anda di PustakaNusa.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-3">
            <button
              onClick={() => {
                loginAsDemoUser();
                showToast('Masuk Berhasil', 'Masuk sebagai akun demo Budi Santoso.', 'success');
              }}
              className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
            >
              <UserIcon className="w-4 h-4" />
              Masuk Akun Demo (Budi Santoso)
            </button>

            {onOpenAuth && (
              <button
                onClick={() => onOpenAuth('login')}
                className="px-5 py-2.5 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Masuk Akun Sendiri
              </button>
            )}
          </div>

          {guestOrders.length > 0 && (
            <div className="pt-4 border-t border-stone-100 dark:border-stone-800 text-left">
              <span className="text-[11px] font-bold text-stone-500 uppercase">
                Pesanan Tamu Sesi Ini ({guestOrders.length} Pesanan):
              </span>
              <div className="mt-2 space-y-2">
                {guestOrders.slice(0, 2).map((go) => (
                  <div
                    key={go.id}
                    className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700 text-xs flex justify-between items-center"
                  >
                    <div>
                      <strong className="font-mono text-stone-900 dark:text-stone-100">
                        {go.orderNumber}
                      </strong>
                      <p className="text-[11px] text-stone-400">
                        Resi: {go.trackingNumber} ({go.courier})
                      </p>
                    </div>
                    <span className="font-bold text-amber-700 dark:text-amber-400">
                      {formatRupiah(go.finalAmount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Get orders for this user (including guest orders if demo user)
  const allOrders = BookStoreService.getOrders();
  const orders = allOrders.filter(
    (o) =>
      o.userId === user.id ||
      o.userEmail === user.email ||
      (user.id === 'usr-1' && o.userId === 'guest-user')
  );

  const filteredOrders = orders.filter((o) => {
    const matchStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    const q = orderSearch.toLowerCase().trim();
    if (!q) return matchStatus;
    const matchSearch =
      o.orderNumber.toLowerCase().includes(q) ||
      (o.trackingNumber && o.trackingNumber.toLowerCase().includes(q)) ||
      o.courier.toLowerCase().includes(q) ||
      o.items.some((it) => it.productTitle.toLowerCase().includes(q));
    return matchStatus && matchSearch;
  });

  const allProducts = BookStoreService.getProducts();
  const recommendations = allProducts.filter((p) => p.featured || p.isBestseller).slice(0, 4);

  const handleReorder = (order: Order) => {
    let count = 0;
    for (const item of order.items) {
      const prod = allProducts.find((p) => p.id === item.productId);
      if (prod) {
        addToCart(prod, item.quantity);
        count += item.quantity;
      }
    }
    showToast(
      'Buku Dimasukkan ke Keranjang',
      `${count} buku dari pesanan ${order.orderNumber} berhasil ditambahkan ke keranjang belanja.`,
      'success'
    );
    onOpenCart();
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name,
      phone,
      avatar: selectedAvatar,
      address: {
        fullName: name,
        phone,
        address: addressLine,
        city,
        postalCode,
        province: user.address?.province || 'DKI Jakarta'
      }
    });
    showToast('Profil Disimpan', 'Data informasi akun dan alamat pengiriman Anda berhasil diperbarui.', 'success');
  };

  const handleCancelOrder = (orderId: string) => {
    BookStoreService.updateOrderStatus(orderId, 'cancelled');
    setConfirmCancelOrderId(null);
    showToast('Pesanan Dibatalkan', `Pesanan ${orderId} telah dibatalkan.`, 'info');
    if (selectedOrderInvoice?.id === orderId) {
      setSelectedOrderInvoice(null);
    }
  };

  const handleMoveAllWishlistToCart = () => {
    if (wishlistProducts.length === 0) return;
    for (const prod of wishlistProducts) {
      addToCart(prod, 1);
      removeFromWishlist(prod.id);
    }
    showToast('Berhasil Dipindahkan', `${wishlistProducts.length} buku dipindahkan ke keranjang belanja.`, 'success');
    onOpenCart();
  };

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return (
          <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1">
            <Clock className="w-3 h-3" /> Menunggu Pembayaran
          </span>
        );
      case 'processing':
        return (
          <span className="bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1">
            <Package className="w-3 h-3" /> Diproses Gudang
          </span>
        );
      case 'shipped':
        return (
          <span className="bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1">
            <Truck className="w-3 h-3" /> Sedang Dikirim
          </span>
        );
      case 'delivered':
        return (
          <span className="bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Pesanan Selesai
          </span>
        );
      case 'cancelled':
        return (
          <span className="bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 px-2.5 py-0.5 rounded-full text-xs font-semibold">
            Dibatalkan
          </span>
        );
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
      {/* Dashboard Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 sm:p-6 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm mb-6 sm:mb-8">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          <img
            src={user.avatar || PRESET_AVATARS[0]}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-amber-600/40 shadow-sm shrink-0"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold font-serif text-stone-900 dark:text-stone-100 truncate">
                {user.name}
              </h1>
              <span className="bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0">
                Member Pembaca Aktif
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5 truncate">
              @{user.username} · {user.email} · {user.phone || '085712345678'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-2.5 sm:gap-3 text-xs shrink-0">
          <div className="p-2.5 sm:p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-100 dark:border-stone-800 text-center sm:min-w-[90px]">
            <span className="block text-stone-400 text-[10px] uppercase font-semibold">Pesanan</span>
            <strong className="text-base text-stone-900 dark:text-stone-100 tabular-nums">
              <CountUp value={orders.length} />
            </strong>
          </div>
          <div className="p-2.5 sm:p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-100 dark:border-stone-800 text-center sm:min-w-[90px]">
            <span className="block text-stone-400 text-[10px] uppercase font-semibold">Wishlist</span>
            <strong className="text-base text-stone-900 dark:text-stone-100 tabular-nums">
              <CountUp value={wishlistProducts.length} />
            </strong>
          </div>
          <button
            onClick={onOpenCart}
            className="rb-glare-sweep p-2.5 sm:p-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-center sm:min-w-[90px] transition-colors cursor-pointer"
          >
            <span className="block text-white/80 text-[10px] uppercase font-semibold">Keranjang</span>
            <strong className="text-sm sm:text-base flex items-center justify-center gap-1">
              <ShoppingBag className="w-4 h-4" /> Buka
            </strong>
          </button>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 mb-6 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'orders'
              ? 'bg-stone-900 text-white dark:bg-amber-600 dark:text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <Package className="w-4 h-4" />
          Riwayat & Lacak Pesanan ({orders.length})
        </button>

        <button
          onClick={() => setActiveTab('wishlist')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'wishlist'
              ? 'bg-stone-900 text-white dark:bg-amber-600 dark:text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <Heart className="w-4 h-4" />
          Daftar Impian / Wishlist ({wishlistProducts.length})
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-stone-900 text-white dark:bg-amber-600 dark:text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <UserIcon className="w-4 h-4" />
          Profil & Alamat Pengiriman
        </button>

        <button
          onClick={() => setActiveTab('recommended')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'recommended'
              ? 'bg-stone-900 text-white dark:bg-amber-600 dark:text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Rekomendasi Untuk Kamu
        </button>
      </div>

      {/* Tab 1: Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {/* Orders Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Cari nomor pesanan, judul buku, kurir, atau resi..."
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            {/* Status Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none text-xs">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'pending', label: 'Menunggu Bayar' },
                { id: 'processing', label: 'Diproses' },
                { id: 'shipped', label: 'Dikirim' },
                { id: 'delivered', label: 'Selesai' },
                { id: 'cancelled', label: 'Dibatalkan' }
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setOrderStatusFilter(st.id)}
                  className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    orderStatusFilter === st.id
                      ? 'bg-amber-600 text-white font-bold shadow-sm'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
              <Package className="w-12 h-12 text-stone-300 dark:text-stone-700 mx-auto" />
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {orders.length === 0 ? 'Belum Ada Riwayat Pesanan' : 'Tidak Ada Pesanan yang Sesuai Filter'}
              </h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                {orders.length === 0
                  ? 'Anda belum pernah melakukan pemesanan buku di PustakaNusa. Mulai jelajahi katalog kami dan temukan buku favorit Anda sekarang!'
                  : 'Coba ubah kata kunci pencarian atau reset filter status pesanan Anda.'}
              </p>
              {orders.length > 0 ? (
                <button
                  onClick={() => {
                    setOrderStatusFilter('all');
                    setOrderSearch('');
                  }}
                  className="px-4 py-2 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Reset Filter Pencarian
                </button>
              ) : onNavigateCatalog ? (
                <button
                  onClick={onNavigateCatalog}
                  className="px-4 py-2 bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer mt-2"
                >
                  Mulai Belanja Buku
                </button>
              ) : null}
            </div>
          ) : (
            filteredOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 sm:p-5 shadow-sm space-y-4"
              >
                {/* Order Top Bar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 pb-3 border-b border-stone-100 dark:border-stone-800 text-xs">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-bold text-stone-900 dark:text-stone-100 font-mono text-sm">
                      {order.orderNumber}
                    </span>
                    <span className="text-stone-400">·</span>
                    <span className="text-stone-500">{formatIndoDate(order.createdAt)}</span>
                    <span className="text-stone-400">·</span>
                    <span className="bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 px-2 py-0.5 rounded text-[11px] font-medium">
                      {order.paymentMethod}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {getStatusBadge(order.status)}
                    <button
                      onClick={() => setSelectedOrderTracking(order)}
                      className="px-3 py-1.5 min-h-[34px] bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 rounded-lg text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1 transition-colors cursor-pointer"
                      title="Lacak rute pengiriman paket"
                    >
                      <Truck className="w-3.5 h-3.5 text-amber-600" />
                      Lacak Resi
                    </button>
                    <button
                      onClick={() => setSelectedOrderInvoice(order)}
                      className="px-3 py-1.5 min-h-[34px] bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      title="Lihat / Cetak Invoice Pembelian"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      Invoice
                    </button>
                    <button
                      onClick={() => handleReorder(order)}
                      className="px-3 py-1.5 min-h-[34px] bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-white text-white dark:text-stone-900 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                      title="Pesan ulang buku dalam transaksi ini"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Beli Lagi
                    </button>
                  </div>
                </div>

                {/* Items List */}
                <div className="space-y-3">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <ResilientCover
                        src={item.coverImage}
                        alt={item.productTitle}
                        className="w-12 h-16 rounded shadow-sm shrink-0"
                        iconClassName="w-5 h-5"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                          {item.productTitle}
                        </h4>
                        <div className="text-[11px] text-stone-500 mt-0.5">
                          {item.quantity} x {formatRupiah(item.price)}
                        </div>
                      </div>
                      <div className="text-xs font-bold text-stone-900 dark:text-stone-100 tabular-nums shrink-0">
                        {formatRupiah(item.subtotal)}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Shipping & Payment Summary */}
                <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1 text-stone-500 min-w-0">
                    <div>
                      Ekspedisi:{' '}
                      <strong className="text-stone-800 dark:text-stone-200">
                        {order.courier}
                      </strong>{' '}
                      ({order.courierService}) · Ongkir:{' '}
                      <span className="font-semibold text-stone-800 dark:text-stone-200">
                        {order.shippingFee === 0 ? 'Gratis Ongkir' : formatRupiah(order.shippingFee)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>No. Resi:</span>
                      <strong className="font-mono text-amber-700 dark:text-amber-400 font-bold bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                        {order.trackingNumber || 'Segera Diterbitkan'}
                      </strong>
                      <span className="text-stone-400 hidden sm:inline">·</span>
                      <span className="truncate max-w-[240px]">
                        Tujuan: {order.shippingAddress.city}, {order.shippingAddress.province || ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 justify-between sm:justify-end">
                    {order.status === 'pending' || order.status === 'processing' ? (
                      confirmCancelOrderId === order.id ? (
                        <div className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2.5 py-1 rounded-lg">
                          <span className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                            Batalkan pesanan?
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCancelOrder(order.id)}
                            className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                          >
                            Ya
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelOrderId(null)}
                            className="px-2 py-0.5 bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 rounded text-[10px] cursor-pointer"
                          >
                            Tidak
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelOrderId(order.id)}
                          className="text-stone-400 hover:text-rose-600 text-[11px] flex items-center gap-1 transition-colors cursor-pointer py-1"
                        >
                          <Ban className="w-3 h-3" />
                          Batalkan
                        </button>
                      )
                    ) : null}
                    <div className="flex items-center gap-2">
                      <span className="text-stone-500">Total Belanja:</span>
                      <strong className="text-base text-amber-700 dark:text-amber-400 tabular-nums font-bold">
                        {formatRupiah(order.finalAmount)}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Wishlist */}
      {activeTab === 'wishlist' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-stone-500">
              Koleksi buku impian Anda yang disimpan untuk dibeli di kemudian hari.
            </p>
            {wishlistProducts.length > 0 && (
              <button
                onClick={handleMoveAllWishlistToCart}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Pindah Semua ke Keranjang
              </button>
            )}
          </div>

          {wishlistProducts.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3">
              <Heart className="w-12 h-12 text-stone-300 dark:text-stone-700 mx-auto" />
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                Wishlist Anda Masih Kosong
              </h3>
              <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
                Simpan buku-buku incaran Anda dengan mengklik ikon hati pada katalog produk.
              </p>
              {onNavigateCatalog && (
                <button
                  onClick={onNavigateCatalog}
                  className="px-4 py-2 bg-stone-900 dark:bg-amber-600 text-white rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Jelajahi Buku Sekarang
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {wishlistProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-4 flex gap-3 shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(prod)}
                    className="w-16 h-24 shrink-0 cursor-pointer text-left"
                  >
                    <ResilientCover
                      src={prod.coverImage}
                      alt={prod.title}
                      className="w-16 h-24 rounded shadow-sm"
                      iconClassName="w-6 h-6"
                    />
                  </button>
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-400">
                        {prod.categoryName}
                      </span>
                      <h4
                        onClick={() => onSelectProduct(prod)}
                        className="text-xs font-bold text-stone-900 dark:text-stone-100 truncate cursor-pointer hover:underline"
                      >
                        {prod.title}
                      </h4>
                      <p className="text-[11px] text-stone-500 truncate">{prod.author}</p>
                      <p className="text-xs font-bold text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
                        {formatRupiah(prod.price)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        onClick={() => {
                          addToCart(prod, 1);
                          removeFromWishlist(prod.id);
                        }}
                        className="flex-1 py-1.5 px-2 bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Ke Keranjang
                      </button>
                      <button
                        onClick={() => removeFromWishlist(prod.id)}
                        className="p-1.5 text-stone-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="Hapus dari wishlist"
                      >
                        <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Profile */}
      {activeTab === 'profile' && (
        <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-4 sm:p-6 max-w-2xl shadow-sm">
          <h2 className="text-base font-bold text-stone-900 dark:text-stone-100 mb-4">
            Pengaturan Informasi Profil & Alamat
          </h2>

          {/* Avatar selection */}
          <div className="mb-6 pb-6 border-b border-stone-100 dark:border-stone-800">
            <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 block mb-2">
              Pilih Foto Profil Avatar
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {PRESET_AVATARS.map((av, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setSelectedAvatar(av)}
                  className={`w-12 h-12 rounded-full overflow-hidden border-2 transition-all cursor-pointer ${
                    selectedAvatar === av ? 'border-amber-600 ring-2 ring-amber-600/30 scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={av} alt="Avatar" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
            <div>
              <label className="text-stone-600 dark:text-stone-400 block mb-1">Nama Lengkap</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="text-stone-600 dark:text-stone-400 block mb-1">
                Alamat Email (Akun)
              </label>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 text-stone-500 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="text-stone-600 dark:text-stone-400 block mb-1">
                Nomor WhatsApp / Handphone
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-3">
              <h3 className="font-bold text-stone-800 dark:text-stone-200 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-600" />
                Alamat Pengiriman Utama
              </h3>
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">Alamat Lengkap (Jalan, RT/RW, No. Rumah)</label>
                <textarea
                  rows={2}
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">Kota / Kabupaten</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">Kode Pos</label>
                  <input
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="rb-glare-sweep w-full sm:w-auto py-3 px-6 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs transition-colors mt-2 cursor-pointer shadow-sm"
            >
              Simpan Perubahan Data
            </button>
          </form>
        </div>
      )}

      {/* Tab 4: Recommended */}
      {activeTab === 'recommended' && (
        <div className="space-y-4">
          <div className="p-4 bg-amber-50/60 dark:bg-amber-950/20 rounded-xl border border-amber-200/60 dark:border-amber-900/30 text-xs text-amber-800 dark:text-amber-300">
            Koleksi buku ini dikurasi khusus berdasarkan riwayat minat baca Anda di PustakaNusa.
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            {recommendations.map((book) => (
              <SpotlightCard
                key={book.id}
                onClick={() => onSelectProduct(book)}
                className="bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 p-2.5 sm:p-3 hover:-translate-y-1 transition-transform cursor-pointer shadow-sm"
              >
                <ResilientCover
                  src={book.coverImage}
                  alt={book.title}
                  className="w-full aspect-[3/4] rounded-md mb-2 shadow-sm"
                />
                <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-400">
                  {book.categoryName}
                </span>
                <h4 className="text-xs font-bold text-stone-900 dark:text-stone-100 line-clamp-1">
                  {book.title}
                </h4>
                <p className="text-[11px] text-stone-500 truncate">{book.author}</p>
                <p className="text-xs font-bold text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
                  {formatRupiah(book.price)}
                </p>
              </SpotlightCard>
            ))}
          </div>
        </div>
      )}

      {/* Modal Lacak Resi Pengiriman */}
      {selectedOrderTracking && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 max-w-lg w-full p-5 sm:p-6 space-y-5 shadow-2xl max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="truncate">Status Pengiriman Real-Time</span>
                </h3>
                <p className="text-xs text-stone-500 font-mono truncate">
                  {selectedOrderTracking.orderNumber}
                </p>
              </div>
              <button
                onClick={() => setSelectedOrderTracking(null)}
                aria-label="Tutup Pelacakan"
                className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Stepper tracking */}
            <div className="space-y-4 py-1">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                  <Check className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                    1. Pesanan Diterima & Terverifikasi
                  </div>
                  <div className="text-[11px] text-stone-400">Pembayaran berhasil dikonfirmasi sistem</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    ['processing', 'shipped', 'delivered'].includes(selectedOrderTracking.status)
                      ? 'bg-emerald-500 text-white'
                      : 'bg-stone-200 dark:bg-stone-800 text-stone-400'
                  }`}
                >
                  <Check className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                    2. Sedang Dikemas Gudang PustakaNusa
                  </div>
                  <div className="text-[11px] text-stone-400">Buku dipasangi bubble wrap tebal dan segel resmi</div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    ['shipped', 'delivered'].includes(selectedOrderTracking.status)
                      ? 'bg-emerald-500 text-white'
                      : 'bg-stone-200 dark:bg-stone-800 text-stone-400'
                  }`}
                >
                  <Check className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                    3. Dalam Pengiriman Ekspedisi ({selectedOrderTracking.courier})
                  </div>
                  <div className="text-[11px] text-stone-400">
                    Nomor Resi: <strong className="text-amber-700 dark:text-amber-400 font-mono">{selectedOrderTracking.trackingNumber || 'Segera Terbit'}</strong>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    selectedOrderTracking.status === 'delivered'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-stone-200 dark:bg-stone-800 text-stone-400'
                  }`}
                >
                  <Check className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-stone-900 dark:text-stone-100">
                    4. Pesanan Tiba di Alamat Pembeli
                  </div>
                  <div className="text-[11px] text-stone-400">Penerima: {selectedOrderTracking.userName}</div>
                </div>
              </div>
            </div>

            <div className="p-3 bg-stone-50 dark:bg-stone-800/50 rounded-xl text-xs space-y-1 text-stone-600 dark:text-stone-300">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1">
                <span className="shrink-0">Alamat Tujuan:</span>
                <span className="font-semibold sm:text-right break-words">
                  {selectedOrderTracking.shippingAddress.address}, {selectedOrderTracking.shippingAddress.city}
                </span>
              </div>
            </div>

            <button
              onClick={() => setSelectedOrderTracking(null)}
              className="w-full py-3 bg-stone-900 dark:bg-amber-600 text-white text-xs font-semibold rounded-xl hover:bg-stone-800 cursor-pointer"
            >
              Tutup Pelacakan
            </button>
          </div>
        </div>
      )}

      {/* Modal Cetak Invoice / Bukti Pembelian */}
      {selectedOrderInvoice && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 max-w-xl w-full p-5 sm:p-6 space-y-5 shadow-2xl max-h-[92dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded bg-amber-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                  PN
                </span>
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">
                  Invoice Resmi PustakaNusa
                </h3>
              </div>
              <button
                onClick={() => setSelectedOrderInvoice(null)}
                aria-label="Tutup Invoice"
                className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 bg-stone-50 dark:bg-stone-800/50 rounded-xl">
                <div>
                  <span className="text-stone-400 block">Nomor Invoice</span>
                  <strong className="font-mono text-stone-900 dark:text-stone-100">{selectedOrderInvoice.orderNumber}</strong>
                </div>
                <div>
                  <span className="text-stone-400 block">Tanggal Pemesanan</span>
                  <span className="text-stone-800 dark:text-stone-200">{formatIndoDate(selectedOrderInvoice.createdAt)}</span>
                </div>
                <div>
                  <span className="text-stone-400 block">Metode Pembayaran</span>
                  <span className="text-stone-800 dark:text-stone-200">{selectedOrderInvoice.paymentMethod} ({selectedOrderInvoice.paymentStatus.toUpperCase()})</span>
                </div>
                <div>
                  <span className="text-stone-400 block">Ekspedisi & Resi</span>
                  <span className="text-stone-800 dark:text-stone-200 font-mono break-all">{selectedOrderInvoice.courier} · {selectedOrderInvoice.trackingNumber || 'Diproses'}</span>
                </div>
              </div>

              <div>
                <span className="font-bold text-stone-800 dark:text-stone-200 block mb-2">Item Buku yang Dipesan:</span>
                <div className="space-y-2 border border-stone-100 dark:border-stone-800 rounded-xl p-3">
                  {selectedOrderInvoice.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between items-center gap-3 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-stone-900 dark:text-stone-100 truncate">{it.productTitle}</div>
                        <div className="text-[11px] text-stone-500">{it.quantity} x {formatRupiah(it.price)}</div>
                      </div>
                      <div className="font-bold text-stone-900 dark:text-stone-100 tabular-nums shrink-0">{formatRupiah(it.subtotal)}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1 pt-2 border-t border-stone-100 dark:border-stone-800 text-xs">
                <div className="flex justify-between text-stone-500">
                  <span>Subtotal Produk:</span>
                  <span className="tabular-nums font-semibold text-stone-800 dark:text-stone-200">{formatRupiah(selectedOrderInvoice.totalAmount)}</span>
                </div>
                {selectedOrderInvoice.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Diskon Kupon Promo:</span>
                    <span className="tabular-nums font-semibold">-{formatRupiah(selectedOrderInvoice.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-stone-500">
                  <span>Ongkos Kirim ({selectedOrderInvoice.courier}):</span>
                  <span className="tabular-nums font-semibold text-stone-800 dark:text-stone-200">
                    {selectedOrderInvoice.shippingFee === 0 ? 'GRATIS' : formatRupiah(selectedOrderInvoice.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-stone-900 dark:text-stone-100 pt-2 border-t border-stone-200 dark:border-stone-800">
                  <span>Total Tagihan:</span>
                  <span className="text-amber-700 dark:text-amber-400 tabular-nums">{formatRupiah(selectedOrderInvoice.finalAmount)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 py-2.5 min-h-[42px] bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-800 dark:text-stone-200 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Cetak Dokumen Invoice
              </button>
              <button
                onClick={() => setSelectedOrderInvoice(null)}
                className="px-5 py-2.5 min-h-[42px] bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 text-white font-semibold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

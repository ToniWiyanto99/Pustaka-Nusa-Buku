import React, { useState, useEffect } from 'react';
import {
  X,
  MapPin,
  Truck,
  CreditCard,
  CheckCircle2,
  QrCode,
  Building,
  Banknote,
  ArrowRight,
  ShieldCheck,
  Copy,
  Check,
  Scale,
  Clock,
  Sparkles,
  Receipt,
  Lock,
  LogIn,
  UserPlus,
  Shield,
  Lightbulb
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatRupiah, BookStoreService } from '../../services/store';
import { ShippingAddress, Order } from '../../types';
import {
  PROVINCES_DATA,
  calculateShippingOptions,
  ShippingMethodOption
} from '../../services/shipping';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderSuccess: (order: Order) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onViewOrderHistory?: () => void;
}

const PAYMENT_CATEGORIES = [
  {
    id: 'qris',
    name: 'QRIS Instan (GoPay, OVO, Dana, ShopeePay, BCA Mobile)',
    category: 'Instant E-Wallet & QRIS',
    icon: QrCode,
    fee: 0,
    desc: 'Bisa scan dari aplikasi e-wallet apa saja secara instan tanpa biaya admin'
  },
  {
    id: 'va_bca',
    name: 'BCA Virtual Account',
    category: 'Transfer Virtual Account (Otomatis Verifikasi)',
    icon: Building,
    fee: 0,
    desc: 'Bayar via BCA Mobile, KlikBCA, atau ATM BCA 24 jam'
  },
  {
    id: 'va_mandiri',
    name: 'Mandiri Virtual Account (Livin)',
    category: 'Transfer Virtual Account',
    icon: Building,
    fee: 0,
    desc: 'Verifikasi instan via aplikasi Livin by Mandiri'
  },
  {
    id: 'va_bri',
    name: 'BRI Virtual Account (BRIMO)',
    category: 'Transfer Virtual Account',
    icon: Building,
    fee: 0,
    desc: 'Pembayaran praktis dari aplikasi BRImo atau ATM BRI'
  },
  {
    id: 'cod',
    name: 'Bayar di Tempat (COD / Cash on Delivery)',
    category: 'Cash on Delivery',
    icon: Banknote,
    fee: 2500,
    desc: 'Bayar tunai ke kurir ekspedisi saat buku tiba di rumah Anda'
  },
  {
    id: 'cc',
    name: 'Kartu Kredit / Debit Visa & Mastercard',
    category: 'Kartu Kredit / Debit',
    icon: CreditCard,
    fee: 0,
    desc: 'Mendukung 3D-Secure dengan enkripsi SSL 256-bit standar perbankan'
  }
];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  onOrderSuccess,
  onOpenAuth,
  onViewOrderHistory
}) => {
  const { items, subtotal, discountAmount, clearCart } = useCart();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState<1 | 2>(1); // 1: Checkout Form, 2: Order Placed
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);

  // Address and Destination selection
  const [selectedProvinceId, setSelectedProvinceId] = useState<string>('dki_jakarta');
  const [selectedCity, setSelectedCity] = useState<string>('Jakarta Selatan');
  const [fullName, setFullName] = useState(user?.name || 'Budi Santoso');
  const [phone, setPhone] = useState(user?.phone || '085712345678');
  const [streetAddress, setStreetAddress] = useState(
    user?.address?.address || 'Komplek Permata Hijau Blok C No. 14, Kebayoran Lama'
  );
  const [postalCode, setPostalCode] = useState(user?.address?.postalCode || '12210');

  // Calculate total package weight in grams
  const totalWeightGrams = items.reduce(
    (sum, item) => sum + (item.product.weightGrams || 320) * item.quantity,
    0
  );
  const totalWeightKg = Math.max(1, Math.ceil(totalWeightGrams / 1000));

  // Available shipping options calculated dynamically
  const availableShippingOptions = calculateShippingOptions(
    selectedProvinceId,
    selectedCity,
    totalWeightGrams,
    subtotal
  );

  const [selectedShipping, setSelectedShipping] = useState<ShippingMethodOption>(
    availableShippingOptions[0]
  );
  const [selectedPayment, setSelectedPayment] = useState(PAYMENT_CATEGORIES[0]);
  const [notes, setNotes] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedVa, setCopiedVa] = useState(false);

  // Update selected city if province changes
  const currentProvince = PROVINCES_DATA.find((p) => p.id === selectedProvinceId) || PROVINCES_DATA[0];

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setCreatedOrder(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (user) {
      setFullName(user.name || '');
      if (user.phone) setPhone(user.phone);
      if (user.address?.address) setStreetAddress(user.address.address);
      if (user.address?.city) setSelectedCity(user.address.city);
      if (user.address?.postalCode) setPostalCode(user.address.postalCode);
    }
  }, [user]);

  useEffect(() => {
    if (currentProvince && !currentProvince.cities.includes(selectedCity)) {
      setSelectedCity(currentProvince.cities[0]);
    }
  }, [selectedProvinceId]);

  // Ensure selected shipping exists in new list
  useEffect(() => {
    const exists = availableShippingOptions.find((opt) => opt.id === selectedShipping.id);
    if (!exists && availableShippingOptions.length > 0) {
      setSelectedShipping(availableShippingOptions[0]);
    }
  }, [selectedProvinceId, selectedCity, totalWeightGrams]);

  if (!isOpen) return null;

  // Pricing calculations
  const shippingFee = selectedShipping ? selectedShipping.totalFee : 12000;
  const paymentFee = selectedPayment.fee;
  const finalTotal = Math.max(0, subtotal - discountAmount + shippingFee + paymentFee);

  // Simulated Virtual Account Number
  const generatedVaNumber = `8808${phone.replace(/[^0-9]/g, '').slice(-8) || '12345678'}${Math.floor(1000 + Math.random() * 9000)}`;

  const handleCopyVa = () => {
    navigator.clipboard.writeText(generatedVaNumber);
    setCopiedVa(true);
    showToast('Nomor VA Disalin', 'Nomor Virtual Account berhasil disalin ke clipboard.', 'success');
    setTimeout(() => setCopiedVa(false), 2500);
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthenticated || !user) {
      showToast(
        'Login Diperlukan',
        'Anda harus masuk atau daftar akun terlebih dahulu sebelum melakukan checkout.',
        'error'
      );
      onOpenAuth('login');
      return;
    }

    if (isAdmin) {
      showToast(
        'Akses Dibatasi untuk Administrator',
        'Akun Administrator tidak diperbolehkan melakukan transaksi pembelian.',
        'error'
      );
      return;
    }

    if (!fullName.trim() || !phone.trim() || !streetAddress.trim() || !selectedCity.trim()) {
      showToast('Data Belum Lengkap', 'Mohon lengkapi alamat dan nomor telepon pengiriman.', 'error');
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      const generatedTrackingNumber = `${selectedShipping.courierId.toUpperCase()}${Date.now().toString().slice(-6)}${Math.floor(1000 + Math.random() * 9000)}`;

      const orderData = {
        userId: user.id,
        userName: fullName.trim(),
        userEmail: user.email,
        items: items.map((i) => ({
          productId: i.product.id,
          productTitle: i.product.title,
          coverImage: i.product.coverImage,
          price: i.product.price,
          quantity: i.quantity,
          subtotal: i.product.price * i.quantity
        })),
        totalAmount: subtotal,
        discountAmount,
        shippingFee,
        finalAmount: finalTotal,
        status: 'processing' as const,
        shippingAddress: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          address: streetAddress.trim(),
          city: selectedCity,
          province: currentProvince.name,
          postalCode: postalCode.trim()
        },
        courier: selectedShipping.courierName,
        courierService: selectedShipping.serviceName,
        paymentMethod: selectedPayment.name,
        paymentStatus: (selectedPayment.id === 'cod' ? 'unpaid' : 'paid') as 'unpaid' | 'paid',
        trackingNumber: generatedTrackingNumber,
        notes: notes.trim()
      };

      const newOrder = BookStoreService.createOrder(orderData);
      setCreatedOrder(newOrder);
      clearCart();
      setIsProcessing(false);
      setStep(2);
      onOrderSuccess(newOrder);
      showToast('Pesanan Berhasil Dibuat!', `Nomor Transaksi: ${newOrder.orderNumber}`, 'success');
    }, 700);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="relative w-full max-w-3xl bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col max-h-[95dvh] sm:max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-stone-100 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-800/40 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-amber-600/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              {step === 1 ? <Truck className="w-4 h-4" /> : <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 truncate">
                {step === 1 ? 'Metode Pemesanan & Sistem Ongkir' : 'Pemesanan Berhasil Dikonfirmasi'}
              </h2>
              <p className="text-[11px] text-stone-500 line-clamp-1">
                {step === 1
                  ? 'Kalkulasi ongkir dinamis berdasarkan berat buku & lokasi tujuan di seluruh Indonesia'
                  : 'Pesanan Anda telah dicatat dalam sistem dan siap diproses gudang'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup Checkout"
            className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-4 sm:p-6 flex-1 space-y-5 sm:space-y-6">
          {isAdmin ? (
            <div className="py-10 px-4 text-center space-y-5 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto border border-amber-200 dark:border-amber-800/80 shadow-sm">
                <Shield className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                  Kontrol Akses Role (RBAC)
                </span>
                <h3 className="text-xl font-bold font-serif text-stone-900 dark:text-stone-100">
                  Administrator Tidak Dapat Melakukan Checkout
                </h3>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Akun dengan peran <strong>Administrator</strong> hanya bertugas mengontrol manajemen toko (stok buku, akun pengguna, data pembayaran, dan grafik keuangan). Untuk berbelanja buku, gunakan akun Pembeli biasa.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-sm"
              >
                Tutup & Kembali ke Panel Admin
              </button>
            </div>
          ) : !isAuthenticated || !user ? (
            <div className="py-8 px-4 text-center space-y-5 max-w-md mx-auto">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto border border-amber-200 dark:border-amber-800/80 shadow-sm">
                <Lock className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                  Autentikasi Diperlukan
                </span>
                <h3 className="text-xl font-bold font-serif text-stone-900 dark:text-stone-100">
                  Masuk Terlebih Dahulu untuk Checkout
                </h3>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Untuk keamanan transaksi, pelacakan resi pengiriman, dan penyimpanan riwayat pesanan Anda, silakan masuk ke akun PustakaNusa atau daftar akun baru terlebih dahulu.
                </p>
              </div>

              {items.length > 0 && (
                <div className="p-3.5 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700 text-xs flex items-center justify-between text-left">
                  <div>
                    <span className="text-stone-500 block text-[11px]">Isi Keranjang Tersimpan:</span>
                    <strong className="text-stone-900 dark:text-stone-100">
                      {items.reduce((s, i) => s + i.quantity, 0)} buku ({items.length} judul)
                    </strong>
                  </div>
                  <div className="text-right">
                    <span className="text-stone-500 block text-[11px]">Subtotal:</span>
                    <strong className="text-amber-700 dark:text-amber-400 tabular-nums">
                      {formatRupiah(subtotal)}
                    </strong>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="flex-1 py-3 px-4 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Masuk / Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="flex-1 py-3 px-4 bg-stone-900 hover:bg-stone-800 dark:bg-stone-800 dark:hover:bg-stone-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Daftar Akun Baru
                </button>
              </div>
            </div>
          ) : step === 1 ? (
            <form onSubmit={handlePlaceOrder} className="space-y-6">

              {/* SECTION 1: Alamat & Wilayah Tujuan */}
              <div className="space-y-3.5 bg-stone-50/70 dark:bg-stone-800/30 p-3.5 sm:p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-100">
                    <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
                    <h3>1. Lokasi & Alamat Penerima</h3>
                  </div>
                  <span className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                    Kirim dari: Jakarta Pusat (Warehouse Pusat)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Nama */}
                  <div>
                    <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                      Nama Lengkap Penerima *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Budi Santoso"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  {/* Telepon */}
                  <div>
                    <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                      Nomor WhatsApp / HP Aktif *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  {/* Provinsi Tujuan */}
                  <div>
                    <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                      Provinsi Tujuan *
                    </label>
                    <select
                      value={selectedProvinceId}
                      onChange={(e) => setSelectedProvinceId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer font-medium"
                    >
                      {PROVINCES_DATA.map((prov) => (
                        <option key={prov.id} value={prov.id}>
                          {prov.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Kota Tujuan */}
                  <div>
                    <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                      Kota / Kabupaten Tujuan *
                    </label>
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer font-medium"
                    >
                      {currentProvince.cities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Alamat Lengkap */}
                  <div className="sm:col-span-2">
                    <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                      Alamat Lengkap (Jalan, Nomor Rumah, RT/RW, Kecamatan, Patokan) *
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      placeholder="Contoh: Jl. Merdeka No. 45, RT 02/05, Kebayoran Baru (Depan Masjid Al-Ikhlas)"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>

                  {/* Kode Pos */}
                  <div className="sm:col-span-1">
                    <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                      Kode Pos *
                    </label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="12210"
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 2: Sistem Ongkir & Pilihan Ekspedisi */}
              <div className="space-y-3.5 bg-stone-50/70 dark:bg-stone-800/30 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-100">
                    <Truck className="w-4 h-4 text-amber-600" />
                    <h3>2. Sistem Ekspedisi & Ongkir Dinamis</h3>
                  </div>

                  {/* Weight Badge */}
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 rounded-full text-xs font-semibold">
                    <Scale className="w-3.5 h-3.5" />
                    <span>
                      Berat Total: <strong>{totalWeightGrams} gram</strong> ({totalWeightKg} kg)
                    </span>
                  </div>
                </div>

                {/* Free shipping banner if applicable */}
                {subtotal >= 200000 ? (
                  <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2 font-medium">
                    <Sparkles className="w-4 h-4 shrink-0 text-emerald-600" />
                    <span>
                      <strong>Selamat!</strong> Anda berhak mendapatkan <strong>Subsidi Bebas Ongkir s.d Rp 20.000</strong> karena belanja di atas Rp 200.000!
                    </span>
                  </div>
                ) : (
                  <div className="p-2.5 bg-stone-100 dark:bg-stone-800/60 rounded-xl text-[11px] text-stone-600 dark:text-stone-300 flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>Tips Hemat: Belanja {formatRupiah(200000 - subtotal)} lagi untuk gratis ongkir potongan Rp 20.000</span>
                  </div>
                )}

                {/* Courier Selection List */}
                <div className="space-y-2 text-xs">
                  {availableShippingOptions.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                        selectedShipping.id === opt.id
                          ? 'border-amber-600 bg-amber-50/70 dark:bg-amber-950/30 text-stone-900 dark:text-stone-100 shadow-sm'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-850 hover:bg-stone-50 dark:hover:bg-stone-800/50 text-stone-600 dark:text-stone-300'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="shipping_method"
                          checked={selectedShipping.id === opt.id}
                          onChange={() => setSelectedShipping(opt)}
                          className="mt-1 text-amber-600 focus:ring-amber-500 cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="font-bold text-stone-900 dark:text-stone-100 text-xs">
                              {opt.courierName}
                            </span>
                            <span className="text-stone-400">·</span>
                            <span className="font-medium text-stone-700 dark:text-stone-300">
                              {opt.serviceName}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${opt.badgeColor}`}>
                              {opt.badge}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-stone-500 mt-1">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" /> Estimasi: {opt.etd}
                            </span>
                            {opt.notes && (
                              <span className="hidden sm:inline text-stone-400">
                                ({opt.notes})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right mt-2 sm:mt-0 pl-6 sm:pl-0 tabular-nums">
                        {opt.totalFee === 0 ? (
                          <div className="text-emerald-600 dark:text-emerald-400 font-bold text-sm">
                            GRATIS ONGKIR
                          </div>
                        ) : (
                          <div>
                            <span className="font-bold text-stone-900 dark:text-stone-100 text-sm">
                              {formatRupiah(opt.totalFee)}
                            </span>
                            {opt.isPromoDiscounted && (
                              <div className="text-[10px] text-emerald-600 font-semibold line-through">
                                {formatRupiah(opt.baseRatePerKg * totalWeightKg)}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* SECTION 3: Metode Pembayaran */}
              <div className="space-y-3.5 bg-stone-50/70 dark:bg-stone-800/30 p-4 rounded-2xl border border-stone-200/80 dark:border-stone-800">
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-100">
                  <CreditCard className="w-4 h-4 text-amber-600" />
                  <h3>3. Metode Pembayaran Resmi</h3>
                </div>

                <div className="space-y-2 text-xs">
                  {PAYMENT_CATEGORIES.map((pay) => {
                    const IconComp = pay.icon;
                    return (
                      <label
                        key={pay.id}
                        className={`flex items-start justify-between p-3.5 rounded-xl border cursor-pointer transition-all ${
                          selectedPayment.id === pay.id
                            ? 'border-amber-600 bg-amber-50/70 dark:bg-amber-950/30 text-stone-900 dark:text-stone-100 shadow-sm'
                            : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-850 hover:bg-stone-50 dark:hover:bg-stone-800/50 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="payment_category"
                            checked={selectedPayment.id === pay.id}
                            onChange={() => setSelectedPayment(pay)}
                            className="mt-1 text-amber-600 focus:ring-amber-500 cursor-pointer"
                          />
                          <div className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-stone-800 flex items-center justify-center shrink-0 text-stone-700 dark:text-stone-300">
                            <IconComp className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-stone-900 dark:text-stone-100">
                              {pay.name}
                            </div>
                            <div className="text-[11px] text-stone-500 mt-0.5 leading-relaxed">
                              {pay.desc}
                            </div>
                          </div>
                        </div>

                        {pay.fee > 0 && (
                          <span className="text-[11px] font-semibold text-stone-500 tabular-nums shrink-0 ml-2">
                            +{formatRupiah(pay.fee)}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Catatan Pembeli */}
              <div>
                <label className="text-xs text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                  Catatan untuk Penjual / Kurir Pengantar (Opsional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Contoh: Mohon packing lapis kardus tebal atau titip satpam perumahan"
                  className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none"
                />
              </div>

              {/* Ringkasan Rincian Biaya */}
              <div className="p-4 bg-stone-100/80 dark:bg-stone-800/60 rounded-2xl border border-stone-200 dark:border-stone-700/80 space-y-2.5 text-xs">
                <div className="flex justify-between text-stone-600 dark:text-stone-400">
                  <span>Subtotal Produk ({items.length} judul buku, total {items.reduce((s, i) => s + i.quantity, 0)} pcs)</span>
                  <span className="tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                    {formatRupiah(subtotal)}
                  </span>
                </div>

                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>Diskon Kupon Promo Buku</span>
                    <span className="tabular-nums font-bold">-{formatRupiah(discountAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-stone-600 dark:text-stone-400">
                  <span className="flex items-center gap-1">
                    Ongkos Kirim ({selectedShipping.courierName} - {selectedShipping.serviceName})
                  </span>
                  <span className="tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                    {shippingFee === 0 ? (
                      <span className="text-emerald-600 font-bold">GRATIS</span>
                    ) : (
                      formatRupiah(shippingFee)
                    )}
                  </span>
                </div>

                {paymentFee > 0 && (
                  <div className="flex justify-between text-stone-600 dark:text-stone-400">
                    <span>Biaya Penanganan COD</span>
                    <span className="tabular-nums font-semibold text-stone-900 dark:text-stone-100">
                      {formatRupiah(paymentFee)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-center text-sm font-bold text-stone-900 dark:text-stone-100 pt-3 border-t border-stone-200 dark:border-stone-700">
                  <div>
                    <span>Total Pembayaran Akhir</span>
                    <span className="block text-[10px] text-stone-400 font-normal">Sudah termasuk PPN & asuransi ekspedisi</span>
                  </div>
                  <span className="text-lg text-amber-700 dark:text-amber-400 tabular-nums">
                    {formatRupiah(finalTotal)}
                  </span>
                </div>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isProcessing}
                className="rb-glare-sweep w-full py-3.5 sm:py-4 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer min-h-[48px]"
              >
                {isProcessing ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Menerbitkan Pesanan & Resi Pengiriman...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span className="truncate">Konfirmasi Pemesanan & Bayar ({formatRupiah(finalTotal)})</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </>
                )}
              </button>
            </form>
          ) : (
            /* STEP 2: ORDER SUCCESS VIEW */
            createdOrder && (
              <div className="text-center py-4 space-y-6 animate-in zoom-in-95">
                <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
                  <CheckCircle2 className="w-9 h-9" />
                </div>

                <div>
                  <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-200 dark:border-emerald-800">
                    Transaksi Sukses
                  </span>
                  <h3 className="text-xl font-bold font-serif text-stone-900 dark:text-stone-100 mt-2">
                    Pesanan Anda Berhasil Diterbitkan!
                  </h3>
                  <p className="text-xs text-stone-500 max-w-md mx-auto mt-1">
                    Terima kasih atas pesanan Anda di PustakaNusa. Paket buku Anda sedang disiapkan di gudang untuk diserahkan ke ekspedisi.
                  </p>
                </div>

                {/* Simulated Payment Instructions for VA / QRIS */}
                {selectedPayment.id.startsWith('va_') ? (
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800 text-left text-xs space-y-2 max-w-lg mx-auto">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-amber-900 dark:text-amber-200">
                        {selectedPayment.name}
                      </span>
                      <span className="text-[11px] text-amber-700 dark:text-amber-400">Verifikasi Otomatis</span>
                    </div>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-white dark:bg-stone-900 rounded-lg border border-amber-300 dark:border-amber-700">
                      <div className="min-w-0">
                        <span className="text-[10px] text-stone-400 block">Nomor Virtual Account:</span>
                        <strong className="text-sm sm:text-base font-mono text-stone-900 dark:text-stone-100 tracking-wider break-all">
                          {generatedVaNumber}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyVa}
                        className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0 min-h-[38px]"
                      >
                        {copiedVa ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedVa ? 'Tersalin' : 'Salin VA'}
                      </button>
                    </div>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                      Batas waktu pembayaran 24 jam. Pesanan otomatis dibatalkan jika belum diselesaikan.
                    </p>
                  </div>
                ) : selectedPayment.id === 'qris' ? (
                  <div className="p-4 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700 text-center text-xs space-y-2 max-w-sm mx-auto">
                    <p className="font-bold text-stone-800 dark:text-stone-200">
                      Scan QRIS Menggunakan Aplikasi Mobile Banking / E-Wallet Anda
                    </p>
                    <div className="w-40 h-40 bg-white p-2 rounded-xl mx-auto shadow-sm border border-stone-200 flex items-center justify-center">
                      <img
                        src="https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=PUSTAKANUSA-PAYMENT"
                        alt="QRIS PustakaNusa"
                        referrerPolicy="no-referrer"
                        className="w-36 h-36"
                      />
                    </div>
                    <span className="text-[10px] text-stone-400 block">
                      Mendukung GoPay, OVO, Dana, ShopeePay, BCA Mobile, Livin, BRImo
                    </span>
                  </div>
                ) : null}

                {/* Order Summary Details Card */}
                <div className="max-w-lg mx-auto p-4 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700 text-left text-xs space-y-3">
                  <div className="flex justify-between items-center gap-3 pb-2 border-b border-stone-200 dark:border-stone-700">
                    <span className="text-stone-500 shrink-0">Nomor Transaksi:</span>
                    <strong className="text-stone-900 dark:text-stone-100 font-mono text-xs sm:text-sm truncate">
                      {createdOrder.orderNumber}
                    </strong>
                  </div>

                  <div className="flex justify-between items-center gap-3">
                    <span className="text-stone-500 shrink-0">Nomor Resi:</span>
                    <strong className="text-emerald-700 dark:text-emerald-400 font-mono text-xs bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800 truncate">
                      {createdOrder.trackingNumber}
                    </strong>
                  </div>

                  <div className="flex justify-between items-center gap-3">
                    <span className="text-stone-500 shrink-0">Ekspedisi:</span>
                    <span className="text-stone-800 dark:text-stone-200 font-semibold text-right truncate">
                      {createdOrder.courier} ({createdOrder.courierService})
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-3">
                    <span className="text-stone-500 shrink-0">Tujuan:</span>
                    <span className="text-stone-800 dark:text-stone-200 text-right truncate">
                      {createdOrder.shippingAddress.city}, {createdOrder.shippingAddress.province}
                    </span>
                  </div>

                  <div className="flex justify-between items-center gap-3 pt-1 border-t border-stone-200/60 dark:border-stone-700/60">
                    <span className="text-stone-500 shrink-0">Total Pembayaran:</span>
                    <strong className="text-base text-amber-700 dark:text-amber-400 tabular-nums">
                      {formatRupiah(createdOrder.finalAmount)}
                    </strong>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                  {onViewOrderHistory && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onViewOrderHistory();
                      }}
                      className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer"
                    >
                      <Receipt className="w-4 h-4" />
                      <span>Lihat di Riwayat Pemesanan</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-3 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Lanjut Belanja Buku
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

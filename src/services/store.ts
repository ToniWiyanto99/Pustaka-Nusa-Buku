import {
  Product,
  Order,
  User,
  Review,
  Coupon,
  PromoBanner,
  CategoryInfo,
  OrderStatus,
  RestockLog,
  AdminActivityLog,
  StoreSettings
} from '../types';

const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'PustakaNusa',
  warehouseOrigin: 'Jakarta Pusat (Warehouse Pusat)',
  freeShippingThreshold: 250000,
  codFee: 2500,
  supportEmail: 'cs@pustakanusa.com',
  supportPhone: '021-555-8899'
};

// Clear any legacy local browser storage keys so data lives strictly in Neon PostgreSQL
const LEGACY_LOCAL_KEYS = [
  'pustakanusa_data_version',
  'pustakanusa_products',
  'pustakanusa_orders',
  'pustakanusa_users',
  'pustakanusa_reviews',
  'pustakanusa_coupons',
  'pustakanusa_banners',
  'pustakanusa_categories',
  'pustakanusa_restock_logs',
  'pustakanusa_admin_activity_logs',
  'pustakanusa_store_settings',
  'pustakanusa_auth_user',
  'pustakanusa_jwt_token',
  'pustakanusa_cart',
  'pustakanusa_applied_coupon',
  'pustakanusa_wishlist',
  'pustakanusa_theme'
];

if (typeof window !== 'undefined') {
  try {
    for (const key of LEGACY_LOCAL_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted frames
  }
}

interface LiveStoreState {
  connected: boolean;
  error: string | null;
  products: Product[];
  categories: CategoryInfo[];
  orders: Order[];
  users: User[];
  reviews: Review[];
  coupons: Coupon[];
  banners: PromoBanner[];
  restockLogs: RestockLog[];
  activityLogs: AdminActivityLog[];
  storeSettings: StoreSettings;
}

const memoryStore: LiveStoreState = {
  connected: false,
  error: null,
  products: [],
  categories: [],
  orders: [],
  users: [],
  reviews: [],
  coupons: [],
  banners: [],
  restockLogs: [],
  activityLogs: [],
  storeSettings: { ...DEFAULT_STORE_SETTINGS }
};

export const formatRupiah = (val: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(val);
};

export const formatIndoDate = (dateStr: string): string => {
  try {
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch {
    return dateStr;
  }
};

let inMemoryAuthToken: string | null = null;

function buildAuthHeaders(withJsonBody = false): Record<string, string> | undefined {
  const headers: Record<string, string> = {};
  if (withJsonBody) {
    headers['Content-Type'] = 'application/json';
  }
  if (inMemoryAuthToken) {
    headers['Authorization'] = `Bearer ${inMemoryAuthToken}`;
  }
  return Object.keys(headers).length > 0 ? headers : undefined;
}

function syncToApi(url: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): void {
  if (typeof window === 'undefined') return;
  fetch(url, {
    method,
    credentials: 'include',
    headers: buildAuthHeaders(body !== undefined),
    body: body !== undefined ? JSON.stringify(body) : undefined
  }).catch((err) => {
    console.error(`Gagal sinkronisasi live service (${method} ${url}):`, err);
  });
}

export class BookStoreService {
  private static syncPromise: Promise<boolean> | null = null;

  static setAuthToken(token: string | null): void {
    inMemoryAuthToken = token;
  }

  static isDatabaseConnected(): boolean {
    return memoryStore.connected;
  }

  static getDatabaseError(): string | null {
    return memoryStore.error;
  }

  static async syncWithNeonDatabase(force = false): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    if (this.syncPromise && !force) return this.syncPromise;

    this.syncPromise = (async () => {
      try {
        const res = await fetch('/api/v1/bootstrap', {
          credentials: 'include',
          headers: buildAuthHeaders(false)
        });
        if (!res.ok) {
          memoryStore.connected = false;
          memoryStore.error = `HTTP ${res.status} saat menghubungi server database`;
          return false;
        }
        const data = await res.json();
        if (!data?.connected) {
          memoryStore.connected = false;
          memoryStore.error = data?.error || 'Database Neon (DATABASE_URL) belum terhubung.';
          return false;
        }

        memoryStore.connected = true;
        memoryStore.error = null;
        memoryStore.products = Array.isArray(data.products) ? data.products : [];
        memoryStore.categories = Array.isArray(data.categories) ? data.categories : [];
        memoryStore.users = Array.isArray(data.users) ? data.users : [];
        memoryStore.orders = Array.isArray(data.orders) ? data.orders : [];
        memoryStore.reviews = Array.isArray(data.reviews) ? data.reviews : [];
        memoryStore.coupons = Array.isArray(data.coupons) ? data.coupons : [];
        memoryStore.banners = Array.isArray(data.banners) ? data.banners : [];
        memoryStore.restockLogs = Array.isArray(data.restockLogs) ? data.restockLogs : [];
        memoryStore.activityLogs = Array.isArray(data.activityLogs) ? data.activityLogs : [];
        memoryStore.storeSettings = data.storeSettings || { ...DEFAULT_STORE_SETTINGS };
        return true;
      } catch (err) {
        memoryStore.connected = false;
        memoryStore.error = err instanceof Error ? err.message : 'Gagal terhubung ke live service';
        return false;
      }
    })();

    return this.syncPromise;
  }

  // Admin Activity Logs
  static getActivityLogs(): AdminActivityLog[] {
    return [...memoryStore.activityLogs];
  }

  static logAdminActivity(entry: Omit<AdminActivityLog, 'id' | 'createdAt'>): AdminActivityLog {
    const newEntry: AdminActivityLog = {
      ...entry,
      id: `act-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      createdAt: new Date().toISOString()
    };
    memoryStore.activityLogs = [newEntry, ...memoryStore.activityLogs].slice(0, 100);
    syncToApi('/api/v1/activity-logs', 'POST', newEntry);
    return newEntry;
  }

  // Store Settings
  static getStoreSettings(): StoreSettings {
    return { ...memoryStore.storeSettings };
  }

  static saveStoreSettings(settings: StoreSettings, adminName: string = 'Administrator'): StoreSettings {
    memoryStore.storeSettings = { ...settings };
    syncToApi('/api/v1/settings', 'PUT', settings);
    this.logAdminActivity({
      adminName,
      category: 'sistem',
      action: 'Perbarui Pengaturan Toko',
      target: settings.storeName,
      details: `Gratis ongkir min. ${formatRupiah(settings.freeShippingThreshold)} · Biaya COD ${formatRupiah(settings.codFee)}.`
    });
    return settings;
  }

  // Products
  static getProducts(): Product[] {
    return [...memoryStore.products];
  }

  static getProductById(id: string): Product | undefined {
    return memoryStore.products.find((p) => p.id === id);
  }

  static saveProduct(product: Product, adminName?: string): Product {
    const index = memoryStore.products.findIndex((p) => p.id === product.id);
    const isEdit = index >= 0;
    if (isEdit) {
      memoryStore.products[index] = product;
    } else {
      memoryStore.products = [product, ...memoryStore.products];
    }
    syncToApi('/api/v1/products', 'POST', product);
    if (adminName) {
      this.logAdminActivity({
        adminName,
        category: 'produk',
        action: isEdit ? 'Edit Data Buku' : 'Tambah Buku Baru',
        target: product.title,
        details: `Kategori ${product.categoryName} · Harga ${formatRupiah(product.price)} · Stok ${product.stock} eks.`
      });
    }
    return product;
  }

  static deleteProduct(id: string, adminName: string = 'Administrator'): boolean {
    const target = memoryStore.products.find((p) => p.id === id);
    memoryStore.products = memoryStore.products.filter((p) => p.id !== id);
    syncToApi(`/api/v1/products/${encodeURIComponent(id)}`, 'DELETE');
    if (target) {
      this.logAdminActivity({
        adminName,
        category: 'produk',
        action: 'Hapus Judul Buku',
        target: target.title,
        details: `Buku dengan ISBN ${target.isbn} dihapus dari katalog toko.`
      });
    }
    return true;
  }

  // Categories
  static getCategories(): CategoryInfo[] {
    return [...memoryStore.categories];
  }

  static saveCategory(category: CategoryInfo, adminName: string = 'Administrator'): void {
    const idx = memoryStore.categories.findIndex((c) => c.id === category.id);
    if (idx >= 0) {
      memoryStore.categories[idx] = category;
    } else {
      memoryStore.categories = [...memoryStore.categories, category];
    }
    syncToApi('/api/v1/categories', 'POST', category);
    this.logAdminActivity({
      adminName,
      category: 'produk',
      action: idx >= 0 ? 'Perbarui Kategori' : 'Tambah Kategori Baru',
      target: category.name,
      details: category.description
    });
  }

  // Orders & Payments
  static getOrders(): Order[] {
    return [...memoryStore.orders];
  }

  static getOrdersByUser(userId: string): Order[] {
    return memoryStore.orders.filter((o) => o.userId === userId);
  }

  static createOrder(order: Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'updatedAt'>): Order {
    const newId = `ord-${Date.now()}`;
    const orderNumber = `PN-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();
    const fullOrder: Order = {
      ...order,
      id: newId,
      orderNumber,
      paidAt: order.paymentStatus === 'paid' ? now : undefined,
      createdAt: now,
      updatedAt: now
    };
    memoryStore.orders = [fullOrder, ...memoryStore.orders];

    for (const item of order.items) {
      const p = memoryStore.products.find((prod) => prod.id === item.productId);
      if (p) {
        p.stock = Math.max(0, p.stock - item.quantity);
      }
    }
    syncToApi('/api/v1/orders', 'POST', fullOrder);

    return fullOrder;
  }

  static updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    trackingNumber?: string,
    adminName?: string
  ): Order | null {
    const order = memoryStore.orders.find((o) => o.id === orderId);
    if (!order) return null;

    order.status = status;
    if (trackingNumber !== undefined) {
      order.trackingNumber = trackingNumber;
    }
    if (status === 'delivered' && order.paymentStatus === 'unpaid') {
      order.paymentStatus = 'paid';
      order.paidAt = new Date().toISOString();
    }
    order.updatedAt = new Date().toISOString();
    syncToApi(`/api/v1/orders/${encodeURIComponent(orderId)}/status`, 'PATCH', {
      status,
      trackingNumber
    });

    if (adminName) {
      this.logAdminActivity({
        adminName,
        category: 'pesanan',
        action: `Ubah Status Pesanan (${status.toUpperCase()})`,
        target: order.orderNumber,
        details: trackingNumber ? `Resi diperbarui: ${trackingNumber}` : `Pembeli: ${order.userName}`
      });
    }

    return order;
  }

  static updateOrderPaymentStatus(
    orderId: string,
    paymentStatus: 'unpaid' | 'paid' | 'refunded',
    adminName: string = 'Administrator'
  ): Order | null {
    const order = memoryStore.orders.find((o) => o.id === orderId);
    if (!order) return null;

    order.paymentStatus = paymentStatus;
    if (paymentStatus === 'paid') {
      order.paidAt = new Date().toISOString();
      if (order.status === 'pending') {
        order.status = 'processing';
      }
    } else if (paymentStatus === 'refunded') {
      order.status = 'cancelled';
    }
    order.updatedAt = new Date().toISOString();
    syncToApi(`/api/v1/orders/${encodeURIComponent(orderId)}/payment`, 'PATCH', {
      paymentStatus
    });

    this.logAdminActivity({
      adminName,
      category: 'pembayaran',
      action:
        paymentStatus === 'paid'
          ? 'Konfirmasi Pembayaran Lunas'
          : paymentStatus === 'refunded'
          ? 'Proses Refund Pembayaran'
          : 'Tandai Belum Dibayar',
      target: order.orderNumber,
      details: `${order.paymentMethod} · ${formatRupiah(order.finalAmount)} (${order.userName})`
    });

    return order;
  }

  // Reviews
  static getReviews(productId?: string): Review[] {
    if (productId) {
      return memoryStore.reviews.filter((r) => r.productId === productId);
    }
    return [...memoryStore.reviews];
  }

  static addReview(review: Omit<Review, 'id' | 'createdAt' | 'status'>): Review {
    const newRev: Review = {
      ...review,
      id: `rev-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: 'approved'
    };
    memoryStore.reviews = [newRev, ...memoryStore.reviews];

    const prodReviews = memoryStore.reviews.filter((r) => r.productId === review.productId);
    const avgRating = prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length;
    const prod = memoryStore.products.find((p) => p.id === review.productId);
    if (prod) {
      prod.rating = Number(avgRating.toFixed(2));
      prod.reviewCount = prodReviews.length;
    }

    syncToApi('/api/v1/reviews', 'POST', {
      review: newRev,
      rating: prod?.rating,
      reviewCount: prod?.reviewCount
    });

    return newRev;
  }

  static updateReviewStatus(reviewId: string, status: 'approved' | 'pending', adminName?: string): void {
    const rev = memoryStore.reviews.find((r) => r.id === reviewId);
    if (rev) {
      rev.status = status;
      syncToApi(`/api/v1/reviews/${encodeURIComponent(reviewId)}`, 'PATCH', { status });
      if (adminName) {
        this.logAdminActivity({
          adminName,
          category: 'sistem',
          action: status === 'approved' ? 'Setujui Ulasan' : 'Tahan Ulasan',
          target: rev.userName,
          details: rev.comment.slice(0, 60)
        });
      }
    }
  }

  static deleteReview(reviewId: string, adminName?: string): void {
    const target = memoryStore.reviews.find((r) => r.id === reviewId);
    memoryStore.reviews = memoryStore.reviews.filter((r) => r.id !== reviewId);
    syncToApi(`/api/v1/reviews/${encodeURIComponent(reviewId)}`, 'DELETE');
    if (adminName && target) {
      this.logAdminActivity({
        adminName,
        category: 'sistem',
        action: 'Hapus Ulasan Pembeli',
        target: target.userName,
        details: target.comment.slice(0, 60)
      });
    }
  }

  // Users & Account Management
  static getUsers(): User[] {
    return memoryStore.users.map((u) => ({
      ...u,
      status: u.status || 'active'
    }));
  }

  static updateUser(user: User, adminName?: string): User {
    const idx = memoryStore.users.findIndex((u) => u.id === user.id);
    const savedUser: User = { ...user, status: user.status || 'active' };
    if (idx >= 0) {
      memoryStore.users[idx] = savedUser;
    } else {
      memoryStore.users = [savedUser, ...memoryStore.users];
    }
    syncToApi('/api/v1/users', 'POST', savedUser);
    if (adminName) {
      this.logAdminActivity({
        adminName,
        category: 'akun',
        action: idx >= 0 ? 'Perbarui Data Akun' : 'Buat Akun Baru',
        target: `${user.name} (@${user.username})`,
        details: `Role: ${user.role.toUpperCase()} · Status: ${(user.status || 'active').toUpperCase()}`
      });
    }
    return savedUser;
  }

  static createUser(
    data: {
      name: string;
      username: string;
      email: string;
      role: 'admin' | 'user';
      phone?: string;
      status?: 'active' | 'suspended';
    },
    adminName: string = 'Administrator'
  ): { success: boolean; user?: User; message: string } {
    if (memoryStore.users.some((u) => u.email.toLowerCase() === data.email.trim().toLowerCase())) {
      return { success: false, message: 'Email sudah digunakan oleh akun lain.' };
    }
    if (memoryStore.users.some((u) => u.username.toLowerCase() === data.username.trim().toLowerCase())) {
      return { success: false, message: 'Username sudah digunakan oleh akun lain.' };
    }

    const newUser: User = {
      id: `usr-${Date.now()}`,
      name: data.name.trim(),
      username: data.username.trim().toLowerCase(),
      email: data.email.trim().toLowerCase(),
      role: data.role,
      status: data.status || 'active',
      phone: data.phone?.trim() || '',
      avatar:
        data.role === 'admin'
          ? 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
          : 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
      createdAt: new Date().toISOString()
    };
    memoryStore.users = [newUser, ...memoryStore.users];
    syncToApi('/api/v1/users', 'POST', newUser);

    this.logAdminActivity({
      adminName,
      category: 'akun',
      action: `Tambah Akun ${data.role === 'admin' ? 'Administrator' : 'Pembeli'}`,
      target: `${newUser.name} (${newUser.email})`,
      details: `Username: @${newUser.username} · Status: ${newUser.status}`
    });

    return { success: true, user: newUser, message: 'Akun berhasil dibuat.' };
  }

  static toggleUserStatus(userId: string, adminName: string = 'Administrator'): User | null {
    const target = memoryStore.users.find((u) => u.id === userId);
    if (!target) return null;

    target.status = target.status === 'suspended' ? 'active' : 'suspended';
    syncToApi(`/api/v1/users/${encodeURIComponent(userId)}/status`, 'PATCH', {
      status: target.status
    });

    this.logAdminActivity({
      adminName,
      category: 'akun',
      action: target.status === 'suspended' ? 'Tangguhkan Akun (Suspend)' : 'Aktifkan Kembali Akun',
      target: `${target.name} (${target.email})`,
      details: `Status akun diubah menjadi ${target.status.toUpperCase()}`
    });

    return target;
  }

  static deleteUser(userId: string, adminName: string = 'Administrator'): boolean {
    const target = memoryStore.users.find((u) => u.id === userId);
    memoryStore.users = memoryStore.users.filter((u) => u.id !== userId);
    syncToApi(`/api/v1/users/${encodeURIComponent(userId)}`, 'DELETE');

    if (target) {
      this.logAdminActivity({
        adminName,
        category: 'akun',
        action: 'Hapus Akun Pengguna',
        target: `${target.name} (${target.email})`,
        details: `Akun dengan role ${target.role.toUpperCase()} telah dihapus.`
      });
    }
    return true;
  }

  // Coupons
  static getCoupons(): Coupon[] {
    return [...memoryStore.coupons];
  }

  static saveCoupon(coupon: Coupon, adminName: string = 'Administrator'): Coupon[] {
    const idx = memoryStore.coupons.findIndex((c) => c.code.toUpperCase() === coupon.code.toUpperCase());
    if (idx >= 0) {
      memoryStore.coupons[idx] = coupon;
    } else {
      memoryStore.coupons = [coupon, ...memoryStore.coupons];
    }
    syncToApi('/api/v1/coupons', 'POST', coupon);
    this.logAdminActivity({
      adminName,
      category: 'promo',
      action: idx >= 0 ? 'Edit Kupon Promo' : 'Terbitkan Kupon Promo',
      target: coupon.code,
      details: `Diskon ${coupon.discountPercent}% · Maks ${formatRupiah(coupon.maxDiscount)}`
    });
    return [...memoryStore.coupons];
  }

  static toggleCouponStatus(code: string, adminName: string = 'Administrator'): Coupon[] {
    memoryStore.coupons = memoryStore.coupons.map((c) =>
      c.code === code ? { ...c, active: !c.active } : c
    );
    syncToApi(`/api/v1/coupons/${encodeURIComponent(code)}/toggle`, 'PATCH');
    const updated = memoryStore.coupons.find((c) => c.code === code);
    if (updated) {
      this.logAdminActivity({
        adminName,
        category: 'promo',
        action: updated.active ? 'Aktifkan Kupon' : 'Nonaktifkan Kupon',
        target: code,
        details: `Status kupon diubah menjadi ${updated.active ? 'AKTIF' : 'NONAKTIF'}`
      });
    }
    return [...memoryStore.coupons];
  }

  static deleteCoupon(code: string, adminName: string = 'Administrator'): Coupon[] {
    memoryStore.coupons = memoryStore.coupons.filter((c) => c.code !== code);
    syncToApi(`/api/v1/coupons/${encodeURIComponent(code)}`, 'DELETE');
    this.logAdminActivity({
      adminName,
      category: 'promo',
      action: 'Hapus Kupon Promo',
      target: code,
      details: `Kupon ${code} dihapus oleh Administrator.`
    });
    return [...memoryStore.coupons];
  }

  static validateCoupon(
    code: string,
    currentTotal: number
  ): { valid: boolean; discount: number; message: string; coupon?: Coupon } {
    const found = memoryStore.coupons.find(
      (c) => c.code.toUpperCase() === code.trim().toUpperCase() && c.active
    );
    if (!found) {
      return { valid: false, discount: 0, message: 'Kode kupon promo tidak ditemukan atau sudah tidak aktif.' };
    }
    if (currentTotal < found.minSpend) {
      return {
        valid: false,
        discount: 0,
        message: `Minimal belanja untuk kupon ini adalah ${formatRupiah(found.minSpend)}`
      };
    }
    const rawDiscount = (currentTotal * found.discountPercent) / 100;
    const discount = Math.min(rawDiscount, found.maxDiscount);
    return {
      valid: true,
      discount,
      message: `Kupon ${found.code} berhasil diterapkan! Hemat ${formatRupiah(discount)}`,
      coupon: found
    };
  }

  // Banners
  static getBanners(): PromoBanner[] {
    return [...memoryStore.banners];
  }

  static saveBanner(banner: PromoBanner, adminName: string = 'Administrator'): PromoBanner[] {
    const idx = memoryStore.banners.findIndex((b) => b.id === banner.id);
    if (idx >= 0) {
      memoryStore.banners[idx] = banner;
    } else {
      memoryStore.banners = [banner, ...memoryStore.banners];
    }
    syncToApi('/api/v1/banners', 'POST', banner);
    this.logAdminActivity({
      adminName,
      category: 'promo',
      action: idx >= 0 ? 'Edit Banner Promo' : 'Tambah Banner Promo',
      target: banner.title,
      details: banner.tag
    });
    return [...memoryStore.banners];
  }

  static toggleBannerStatus(bannerId: string, adminName: string = 'Administrator'): PromoBanner[] {
    memoryStore.banners = memoryStore.banners.map((b) =>
      b.id === bannerId ? { ...b, active: !b.active } : b
    );
    syncToApi(`/api/v1/banners/${encodeURIComponent(bannerId)}/toggle`, 'PATCH');
    const updated = memoryStore.banners.find((b) => b.id === bannerId);
    if (updated) {
      this.logAdminActivity({
        adminName,
        category: 'promo',
        action: updated.active ? 'Aktifkan Banner Hero' : 'Nonaktifkan Banner Hero',
        target: updated.title,
        details: `Banner beranda kini ${updated.active ? 'TAMPIL' : 'DISEMBUNYIKAN'}`
      });
    }
    return [...memoryStore.banners];
  }

  static deleteBanner(bannerId: string, adminName: string = 'Administrator'): PromoBanner[] {
    const target = memoryStore.banners.find((b) => b.id === bannerId);
    memoryStore.banners = memoryStore.banners.filter((b) => b.id !== bannerId);
    syncToApi(`/api/v1/banners/${encodeURIComponent(bannerId)}`, 'DELETE');
    if (target) {
      this.logAdminActivity({
        adminName,
        category: 'promo',
        action: 'Hapus Banner Hero',
        target: target.title,
        details: 'Banner dihapus dari daftar promosi.'
      });
    }
    return [...memoryStore.banners];
  }

  // Restock & Stock Management
  static getRestockLogs(): RestockLog[] {
    return [...memoryStore.restockLogs];
  }

  static restockProduct(
    productId: string,
    quantity: number,
    details: {
      supplier?: string;
      poNumber?: string;
      costPerUnit?: number;
      notes?: string;
      adminName: string;
    }
  ): { product: Product; log: RestockLog } | null {
    const product = memoryStore.products.find((p) => p.id === productId);
    if (!product) return null;

    const previousStock = product.stock;
    const newStock = previousStock + quantity;
    product.stock = newStock;

    const log: RestockLog = {
      id: `rst-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      productId: product.id,
      productTitle: product.title,
      coverImage: product.coverImage,
      quantityAdded: quantity,
      previousStock,
      newStock,
      supplier: details.supplier?.trim() || 'Distributor Resmi',
      poNumber: details.poNumber?.trim() || `PO-PN-${Date.now().toString().slice(-6)}`,
      costPerUnit: details.costPerUnit ?? Math.round(product.price * 0.62),
      notes: details.notes?.trim() || 'Penambahan stok inventaris gudang PustakaNusa',
      adminName: details.adminName || 'Administrator PustakaNusa',
      createdAt: new Date().toISOString()
    };

    memoryStore.restockLogs = [log, ...memoryStore.restockLogs];
    syncToApi('/api/v1/restock', 'POST', {
      productId: product.id,
      newStock,
      log
    });

    this.logAdminActivity({
      adminName: log.adminName,
      category: 'stok',
      action: `Restock +${quantity} Eksemplar`,
      target: product.title,
      details: `Stok ${previousStock} → ${newStock} (${log.poNumber})`
    });

    return { product, log };
  }

  static batchRestock(
    items: { productId: string; quantity: number }[],
    details: { supplier?: string; adminName: string; notes?: string }
  ): Product[] {
    const batchUpdates: { productId: string; newStock: number }[] = [];
    const batchLogs: RestockLog[] = [];

    for (const item of items) {
      const product = memoryStore.products.find((p) => p.id === item.productId);
      if (product && item.quantity > 0) {
        const previousStock = product.stock;
        product.stock += item.quantity;

        const entry: RestockLog = {
          id: `rst-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          productId: product.id,
          productTitle: product.title,
          coverImage: product.coverImage,
          quantityAdded: item.quantity,
          previousStock,
          newStock: product.stock,
          supplier: details.supplier || 'Penerbit Mitra PustakaNusa',
          poNumber: `PO-BATCH-${Date.now().toString().slice(-6)}`,
          costPerUnit: Math.round(product.price * 0.62),
          notes: details.notes || 'Restock Massal (Batch Inventory)',
          adminName: details.adminName || 'Administrator PustakaNusa',
          createdAt: new Date().toISOString()
        };
        memoryStore.restockLogs = [entry, ...memoryStore.restockLogs];
        batchLogs.push(entry);
        batchUpdates.push({ productId: product.id, newStock: product.stock });
      }
    }

    syncToApi('/api/v1/restock/batch', 'POST', { updates: batchUpdates, logs: batchLogs });

    this.logAdminActivity({
      adminName: details.adminName || 'Administrator PustakaNusa',
      category: 'stok',
      action: `Restock Massal (${items.length} Judul)`,
      target: 'Inventaris Stok Menipis',
      details: details.notes || 'Penambahan stok massal berhasil dieksekusi.'
    });

    return [...memoryStore.products];
  }

  static async uploadCoverImage(file: File): Promise<string> {
    if (typeof window === 'undefined') {
      throw new Error('Upload hanya tersedia di browser.');
    }
    const dataUrl: string = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Berkas bukan gambar yang valid.'));
        img.onload = () => {
          const maxW = 900;
          const maxH = 1200;
          let { width, height } = img;
          const scale = Math.min(1, maxW / width, maxH / height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(String(reader.result));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });

    const res = await fetch('/api/v1/covers/upload', {
      method: 'POST',
      credentials: 'include',
      headers: buildAuthHeaders(true),
      body: JSON.stringify({
        filename: file.name,
        dataUrl
      })
    });
    const payload = await res.json();
    if (!res.ok || !payload?.url) {
      throw new Error(payload?.message || payload?.error || 'Gagal mengunggah gambar ke Neon DB.');
    }
    return String(payload.url);
  }

  // Reset database to default seed
  static async resetAllData(): Promise<void> {
    if (typeof window === 'undefined') return;
    await fetch('/api/v1/reset-default', {
      method: 'POST',
      credentials: 'include',
      headers: buildAuthHeaders(false)
    });
    await this.syncWithNeonDatabase(true);
  }
}

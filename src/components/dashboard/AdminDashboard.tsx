import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  Package,
  ShoppingCart,
  Users,
  AlertTriangle,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Eye,
  Layers,
  MessageSquare,
  Sparkles,
  Search,
  RotateCcw,
  Shield,
  Tag,
  CreditCard,
  X,
  Download,
  UserPlus,
  Ban,
  CheckCircle2,
  Settings,
  Activity,
  FileSpreadsheet,
  Star,
  Upload
} from 'lucide-react';
import {
  Product,
  Order,
  User,
  Review,
  PromoBanner,
  ProductCategory,
  CategoryInfo,
  Coupon,
  RestockLog,
  AdminActivityLog,
  StoreSettings
} from '../../types';
import { BookStoreService, formatRupiah, formatIndoDate } from '../../services/store';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AdminFinanceCharts } from './AdminFinanceCharts';
import { AdminPaymentTab } from './AdminPaymentTab';
import { SpotlightCard, CountUp, ResilientCover } from '../reactbits/ReactBitsUI';

export type AdminTab =
  | 'stats'
  | 'payments'
  | 'products'
  | 'restock'
  | 'orders'
  | 'users'
  | 'categories'
  | 'reviews'
  | 'promos'
  | 'settings';

interface AdminDashboardProps {
  initialTab?: AdminTab;
  focusedProductId?: string | null;
  onTabChange?: (tab: AdminTab) => void;
  onOpenAuth?: (mode?: 'login' | 'register') => void;
  onNavigateHome?: () => void;
  onStoreChanged?: () => void;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  initialTab,
  focusedProductId,
  onTabChange,
  onOpenAuth,
  onNavigateHome,
  onStoreChanged
}) => {
  const { user, isAdmin, updateProfile } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab || 'stats');

  const handleTabSelect = (tab: AdminTab) => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  // Core Store States
  const [products, setProducts] = useState<Product[]>(() => BookStoreService.getProducts());
  const [orders, setOrders] = useState<Order[]>(() => BookStoreService.getOrders());
  const [users, setUsers] = useState<User[]>(() => BookStoreService.getUsers());
  const [reviews, setReviews] = useState<Review[]>(() => BookStoreService.getReviews());
  const [categories, setCategories] = useState<CategoryInfo[]>(() => BookStoreService.getCategories());
  const [banners, setBanners] = useState<PromoBanner[]>(() => BookStoreService.getBanners());
  const [coupons, setCoupons] = useState<Coupon[]>(() => BookStoreService.getCoupons());
  const [restockLogs, setRestockLogs] = useState<RestockLog[]>(() => BookStoreService.getRestockLogs());
  const [activityLogs, setActivityLogs] = useState<AdminActivityLog[]>(() =>
    BookStoreService.getActivityLogs()
  );
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() =>
    BookStoreService.getStoreSettings()
  );

  // Products state
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState<string>('all');
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);

  // Restock Inventory state
  const [selectedBookForRestock, setSelectedBookForRestock] = useState<Product | null>(null);
  const [isRestockModalOpen, setIsRestockModalOpen] = useState(false);
  const [restockQty, setRestockQty] = useState(25);
  const [restockSupplier, setRestockSupplier] = useState('Penerbit Gramedia Pustaka Utama');
  const [restockPoNumber, setRestockPoNumber] = useState('');
  const [restockCostPerUnit, setRestockCostPerUnit] = useState(55000);
  const [restockNotes, setRestockNotes] = useState('Penerimaan stok berkala dari distributor penerbit');
  const [restockFilter, setRestockFilter] = useState<'all' | 'critical' | 'empty' | 'safe'>('all');
  const [restockSearchQuery, setRestockSearchQuery] = useState('');
  const [confirmBulkRestock, setConfirmBulkRestock] = useState(false);

  // Orders state
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [editingTrackingNumber, setEditingTrackingNumber] = useState('');

  // Categories state
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatId, setNewCatId] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Users CRUD state
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'admin' | 'user'>('all');
  const [userStatusFilter, setUserStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUserTarget, setEditingUserTarget] = useState<User | null>(null);
  const [userFormName, setUserFormName] = useState('');
  const [userFormUsername, setUserFormUsername] = useState('');
  const [userFormEmail, setUserFormEmail] = useState('');
  const [userFormPhone, setUserFormPhone] = useState('');
  const [userFormRole, setUserFormRole] = useState<'admin' | 'user'>('user');
  const [userFormStatus, setUserFormStatus] = useState<'active' | 'suspended'>('active');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  // Promos: Coupon & Banner modals
  const [isAddCouponOpen, setIsAddCouponOpen] = useState(false);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponDesc, setNewCouponDesc] = useState('');
  const [newCouponPercent, setNewCouponPercent] = useState(15);
  const [newCouponMax, setNewCouponMax] = useState(30000);
  const [newCouponMin, setNewCouponMin] = useState(100000);

  const [isAddBannerOpen, setIsAddBannerOpen] = useState(false);
  const [newBannerTitle, setNewBannerTitle] = useState('');
  const [newBannerSubtitle, setNewBannerSubtitle] = useState('');
  const [newBannerTag, setNewBannerTag] = useState('PROMO SPESIAL');
  const [newBannerBadge, setNewBannerBadge] = useState('Diskon s.d 30%');
  const [newBannerImage, setNewBannerImage] = useState(
    () => BookStoreService.getProducts()[0]?.coverImage || ''
  );
  const [newBannerButtonText, setNewBannerButtonText] = useState('Lihat Koleksi');

  // Audit log & settings state
  const [activityFilter, setActivityFilter] = useState<string>('all');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // New product form states
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('novel');
  const [newPrice, setNewPrice] = useState(95000);
  const [newOriginalPrice, setNewOriginalPrice] = useState(110000);
  const [newStock, setNewStock] = useState(25);
  const [newAuthor, setNewAuthor] = useState('');
  const [newPublisher, setNewPublisher] = useState('');
  const [newYear, setNewYear] = useState(2024);
  const [newIsbn, setNewIsbn] = useState('978-602-000-000-0');
  const [newPages, setNewPages] = useState(320);
  const [newDesc, setNewDesc] = useState('');
  const [newCover, setNewCover] = useState(products[0]?.coverImage || '');
  const [uploadingCover, setUploadingCover] = useState(false);

  const adminName = user?.name || 'Administrator PustakaNusa';

  const syncAllFromStore = () => {
    setProducts(BookStoreService.getProducts());
    setOrders(BookStoreService.getOrders());
    setUsers(BookStoreService.getUsers());
    setReviews(BookStoreService.getReviews());
    setCategories(BookStoreService.getCategories());
    setBanners(BookStoreService.getBanners());
    setCoupons(BookStoreService.getCoupons());
    setRestockLogs(BookStoreService.getRestockLogs());
    setActivityLogs(BookStoreService.getActivityLogs());
    setStoreSettings(BookStoreService.getStoreSettings());
    onStoreChanged?.();
  };

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (focusedProductId) {
      const target = BookStoreService.getProductById(focusedProductId);
      if (target) {
        setProductSearch(target.title);
        setRestockSearchQuery(target.title);
      }
    }
  }, [focusedProductId]);

  // Order stats per user for Account Management table
  const userOrderStats = useMemo(() => {
    const map = new Map<string, { count: number; totalSpent: number }>();
    for (const o of orders) {
      if (o.status === 'cancelled') continue;
      const key = o.userId;
      const prev = map.get(key) || { count: 0, totalSpent: 0 };
      map.set(key, { count: prev.count + 1, totalSpent: prev.totalSpent + o.finalAmount });
    }
    return map;
  }, [orders]);

  // Guard: If not admin, require explicit login
  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="p-8 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-md space-y-4">
          <div className="w-16 h-16 rounded-full bg-rose-500/10 text-rose-600 flex items-center justify-center mx-auto">
            <Shield className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold font-serif text-stone-900 dark:text-stone-100">
            Akses Dibatasi - Khusus Administrator
          </h2>
          <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
            {user
              ? 'Akun Anda saat ini tidak memiliki hak akses Administrator (Role: User). Silakan masuk menggunakan akun Administrator terverifikasi.'
              : 'Halaman ini dilindungi oleh Role-Based Access Control (RBAC). Silakan masuk menggunakan akun Administrator terverifikasi untuk melanjutkan.'}
          </p>

          <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
            {onOpenAuth && (
              <button
                onClick={() => onOpenAuth('login')}
                className="px-5 py-2.5 bg-stone-900 hover:bg-stone-800 dark:bg-amber-600 dark:hover:bg-amber-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                <Shield className="w-4 h-4 text-amber-400" />
                Masuk sebagai Administrator
              </button>
            )}
            {onNavigateHome && (
              <button
                onClick={onNavigateHome}
                className="px-5 py-2.5 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Kembali ke Beranda
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Statistics calculation
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.finalAmount, 0);
  const totalBooksSold = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0);
  const lowStockBooks = products.filter((p) => p.stock < 10);
  const unpaidPaymentsCount = orders.filter(
    (o) => o.status !== 'cancelled' && o.paymentStatus === 'unpaid'
  ).length;

  // CSV Export Actions
  const handleExportPaymentsCsv = () => {
    downloadCsv(
      `pustakanusa-data-pembayaran-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'No Transaksi',
        'Tanggal',
        'Nama Pembeli',
        'Email',
        'Metode Pembayaran',
        'Status Pembayaran',
        'Subtotal Buku',
        'Diskon Kupon',
        'Ongkos Kirim',
        'Total Dibayar',
        'Status Pesanan'
      ],
      orders.map((o) => [
        o.orderNumber,
        o.createdAt.slice(0, 10),
        o.userName,
        o.userEmail,
        o.paymentMethod,
        o.paymentStatus.toUpperCase(),
        o.totalAmount,
        o.discountAmount,
        o.shippingFee,
        o.finalAmount,
        o.status.toUpperCase()
      ])
    );
    showToast('Ekspor Berhasil', 'Laporan CSV Data Pembayaran berhasil diunduh.', 'success');
  };

  const handleExportInventoryCsv = () => {
    downloadCsv(
      `pustakanusa-inventaris-buku-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Judul Buku', 'Kategori', 'Penulis', 'Penerbit', 'ISBN', 'Harga Jual', 'Stok Fisik'],
      products.map((p) => [
        p.id,
        p.title,
        p.categoryName,
        p.author,
        p.publisher,
        p.isbn,
        p.price,
        p.stock
      ])
    );
    showToast('Ekspor Berhasil', 'Laporan CSV Inventaris & Stok Buku berhasil diunduh.', 'success');
  };

  const handleExportOrdersCsv = () => {
    downloadCsv(
      `pustakanusa-laporan-pesanan-${new Date().toISOString().slice(0, 10)}.csv`,
      ['No Pesanan', 'Tanggal', 'Pembeli', 'Kota Tujuan', 'Kurir', 'Resi', 'Total Tagihan', 'Status'],
      orders.map((o) => [
        o.orderNumber,
        o.createdAt.slice(0, 10),
        o.userName,
        o.shippingAddress.city,
        `${o.courier} (${o.courierService})`,
        o.trackingNumber || '-',
        o.finalAmount,
        o.status.toUpperCase()
      ])
    );
    showToast('Ekspor Berhasil', 'Laporan CSV Pesanan berhasil diunduh.', 'success');
  };

  const handleExportUsersCsv = () => {
    downloadCsv(
      `pustakanusa-daftar-akun-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Nama Lengkap', 'Username', 'Email', 'Role', 'Status Akun', 'No HP', 'Terdaftar Sejak'],
      users.map((u) => [
        u.id,
        u.name,
        u.username,
        u.email,
        u.role.toUpperCase(),
        (u.status || 'active').toUpperCase(),
        u.phone || '-',
        u.createdAt.slice(0, 10)
      ])
    );
    showToast('Ekspor Berhasil', 'Laporan CSV Akun Pengguna berhasil diunduh.', 'success');
  };

  // Handlers for products
  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const prod: Product = {
      id: editingProduct ? editingProduct.id : `prod-${newCategory}-${Date.now()}`,
      title: newTitle.trim(),
      slug: newTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      category: newCategory,
      categoryName: newCategory.charAt(0).toUpperCase() + newCategory.slice(1),
      price: Number(newPrice),
      originalPrice: Number(newOriginalPrice),
      discountPercent:
        newOriginalPrice > newPrice
          ? Math.round(((newOriginalPrice - newPrice) / newOriginalPrice) * 100)
          : 0,
      stock: Number(newStock),
      coverImage: newCover || products[0]?.coverImage || '',
      author: newAuthor.trim(),
      publisher: newPublisher.trim(),
      publicationYear: Number(newYear),
      isbn: newIsbn.trim(),
      pages: Number(newPages),
      language: 'Indonesia',
      description: newDesc.trim() || 'Sinopsis buku terlengkap dari PustakaNusa.',
      rating: editingProduct ? editingProduct.rating : 5.0,
      reviewCount: editingProduct ? editingProduct.reviewCount : 0,
      isBestseller: editingProduct ? editingProduct.isBestseller : true,
      featured: true
    };

    BookStoreService.saveProduct(prod, adminName);
    syncAllFromStore();
    setIsAddProductOpen(false);
    setEditingProduct(null);
    showToast('Produk Disimpan', `Buku "${prod.title}" berhasil disimpan di katalog.`, 'success');
  };

  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setNewTitle(p.title);
    setNewCategory(p.category);
    setNewPrice(p.price);
    setNewOriginalPrice(p.originalPrice || p.price);
    setNewStock(p.stock);
    setNewAuthor(p.author);
    setNewPublisher(p.publisher);
    setNewYear(p.publicationYear);
    setNewIsbn(p.isbn);
    setNewPages(p.pages);
    setNewDesc(p.description);
    setNewCover(p.coverImage);
    setIsAddProductOpen(true);
  };

  const handleDeleteProduct = (id: string, title: string) => {
    BookStoreService.deleteProduct(id, adminName);
    syncAllFromStore();
    setConfirmDeleteProdId(null);
    showToast('Produk Dihapus', `"${title}" telah dihapus dari katalog.`, 'info');
  };

  const handleQuickStockChange = (p: Product, delta: number) => {
    const updated = { ...p, stock: Math.max(0, p.stock + delta) };
    BookStoreService.saveProduct(updated, delta >= 5 ? adminName : undefined);
    syncAllFromStore();
  };

  // Handlers for book restocking
  const handleOpenRestockModal = (p: Product) => {
    setSelectedBookForRestock(p);
    setRestockQty(25);
    setRestockSupplier(p.publisher || 'Penerbit Mitra PustakaNusa');
    setRestockPoNumber(`PO-${p.category.toUpperCase()}-${Date.now().toString().slice(-6)}`);
    setRestockCostPerUnit(Math.round(p.price * 0.65));
    setRestockNotes(`Restock penerimaan gudang berkala untuk buku "${p.title}"`);
    setIsRestockModalOpen(true);
  };

  const handleRestockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookForRestock || Number(restockQty) <= 0) return;

    const res = BookStoreService.restockProduct(selectedBookForRestock.id, Number(restockQty), {
      supplier: restockSupplier,
      poNumber: restockPoNumber,
      costPerUnit: Number(restockCostPerUnit),
      notes: restockNotes,
      adminName
    });

    if (res) {
      syncAllFromStore();
      setIsRestockModalOpen(false);
      setSelectedBookForRestock(null);
      showToast(
        'Restock Berhasil Disimpan',
        `+${restockQty} eksemplar ditambahkan ke "${res.product.title}". Stok baru: ${res.product.stock} eks.`,
        'success'
      );
    }
  };

  const handleQuickRestockAdd = (p: Product, qty: number) => {
    const res = BookStoreService.restockProduct(p.id, qty, {
      supplier: p.publisher || 'Distributor Resmi',
      notes: `Restock Cepat (+${qty} eksemplar)`,
      adminName
    });
    if (res) {
      syncAllFromStore();
      showToast(
        'Stok Berhasil Ditambahkan',
        `+${qty} eksemplar ditambahkan ke "${p.title}". Total stok saat ini: ${res.product.stock}`,
        'success'
      );
    }
  };

  const executeBulkRestockLowStock = () => {
    const lowStockItems = products.filter((p) => p.stock < 10);
    if (lowStockItems.length === 0) {
      setConfirmBulkRestock(false);
      showToast('Stok Buku Aman', 'Semua judul buku memiliki stok aman >= 10 eksemplar.', 'info');
      return;
    }
    const itemsToRestock = lowStockItems.map((p) => ({ productId: p.id, quantity: 20 }));
    BookStoreService.batchRestock(itemsToRestock, {
      supplier: 'Gudang Konsolidasi Penerbit',
      adminName,
      notes: `Restock Massal Otomatis (${lowStockItems.length} Judul Kritis)`
    });
    syncAllFromStore();
    setConfirmBulkRestock(false);
    showToast(
      'Restock Massal Berhasil!',
      `Berhasil menambah +20 eksemplar untuk ${lowStockItems.length} judul buku yang menipis.`,
      'success'
    );
  };

  // Handlers for orders & payments
  const handleUpdateOrderStatus = (orderId: string, status: Order['status']) => {
    const updated = BookStoreService.updateOrderStatus(orderId, status, undefined, adminName);
    syncAllFromStore();
    if (selectedOrder && selectedOrder.id === orderId && updated) {
      setSelectedOrder(updated);
    }
    showToast('Status Diperbarui', `Status pesanan diubah menjadi ${status.toUpperCase()}.`, 'success');
  };

  const handleSaveOrderTracking = () => {
    if (!selectedOrder) return;
    const updated = BookStoreService.updateOrderStatus(
      selectedOrder.id,
      selectedOrder.status,
      editingTrackingNumber.trim(),
      adminName
    );
    syncAllFromStore();
    if (updated) setSelectedOrder(updated);
    showToast('Nomor Resi Disimpan', `Resi ${editingTrackingNumber} berhasil ditautkan.`, 'success');
  };

  const handleVerifyPayment = (orderId: string, status: 'paid' | 'unpaid' | 'refunded') => {
    const updated = BookStoreService.updateOrderPaymentStatus(orderId, status, adminName);
    syncAllFromStore();
    if (selectedOrder && selectedOrder.id === orderId && updated) {
      setSelectedOrder(updated);
    }
    const label =
      status === 'paid'
        ? 'Pembayaran Dikonfirmasi Lunas'
        : status === 'refunded'
        ? 'Dana Pesanan Di-Refund'
        : 'Status Pembayaran Diubah';
    showToast(label, `Transaksi ${updated?.orderNumber || orderId} telah diperbarui.`, 'success');
  };

  // Handlers for Users & RBAC CRUD
  const openCreateUserModal = () => {
    setEditingUserTarget(null);
    setUserFormName('');
    setUserFormUsername('');
    setUserFormEmail('');
    setUserFormPhone('');
    setUserFormRole('user');
    setUserFormStatus('active');
    setIsUserModalOpen(true);
  };

  const openEditUserModal = (target: User) => {
    setEditingUserTarget(target);
    setUserFormName(target.name);
    setUserFormUsername(target.username);
    setUserFormEmail(target.email);
    setUserFormPhone(target.phone || '');
    setUserFormRole(target.role);
    setUserFormStatus(target.status || 'active');
    setIsUserModalOpen(true);
  };

  const handleSaveUserModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userFormName.trim() || !userFormUsername.trim() || !userFormEmail.trim()) return;

    if (editingUserTarget) {
      const isSelf = editingUserTarget.id === user?.id;
      const updatedUser: User = {
        ...editingUserTarget,
        name: userFormName.trim(),
        username: userFormUsername.trim().toLowerCase(),
        email: userFormEmail.trim().toLowerCase(),
        phone: userFormPhone.trim(),
        role: isSelf ? editingUserTarget.role : userFormRole,
        status: isSelf ? 'active' : userFormStatus
      };
      BookStoreService.updateUser(updatedUser, adminName);
      if (isSelf) {
        updateProfile({ name: updatedUser.name, phone: updatedUser.phone });
      }
      syncAllFromStore();
      setIsUserModalOpen(false);
      showToast('Akun Diperbarui', `Data akun ${updatedUser.name} berhasil disimpan.`, 'success');
    } else {
      const res = BookStoreService.createUser(
        {
          name: userFormName,
          username: userFormUsername,
          email: userFormEmail,
          phone: userFormPhone,
          role: userFormRole,
          status: userFormStatus
        },
        adminName
      );
      if (!res.success) {
        showToast('Gagal Membuat Akun', res.message, 'error');
        return;
      }
      syncAllFromStore();
      setIsUserModalOpen(false);
      showToast(
        'Akun Baru Dibuat',
        `Akun ${res.user?.name} (${userFormRole.toUpperCase()}) berhasil ditambahkan.`,
        'success'
      );
    }
  };

  const handleUpdateRole = (u: User) => {
    if (u.id === user?.id) {
      showToast('Dilindungi Sistem', 'Anda tidak dapat menurunkan role akun Administrator yang sedang aktif.', 'info');
      return;
    }
    const newRole = u.role === 'admin' ? 'user' : 'admin';
    const updated: User = { ...u, role: newRole };
    BookStoreService.updateUser(updated, adminName);
    syncAllFromStore();
    showToast('Hak Akses Diperbarui', `Role ${u.name} diubah menjadi ${newRole.toUpperCase()}.`, 'success');
  };

  const handleToggleUserStatus = (u: User) => {
    if (u.id === user?.id) {
      showToast('Dilindungi Sistem', 'Anda tidak dapat menangguhkan akun Anda sendiri.', 'info');
      return;
    }
    const updated = BookStoreService.toggleUserStatus(u.id, adminName);
    syncAllFromStore();
    if (updated) {
      showToast(
        updated.status === 'suspended' ? 'Akun Ditangguhkan' : 'Akun Diaktifkan',
        `Akun ${updated.name} kini berstatus ${updated.status === 'suspended' ? 'DITANGGUHKAN' : 'AKTIF'}.`,
        'info'
      );
    }
  };

  const handleDeleteUser = (u: User) => {
    if (u.id === user?.id) {
      showToast('Dilindungi Sistem', 'Anda tidak dapat menghapus akun Administrator yang sedang dipakai.', 'error');
      return;
    }
    BookStoreService.deleteUser(u.id, adminName);
    syncAllFromStore();
    setConfirmDeleteUserId(null);
    showToast('Akun Dihapus', `Akun ${u.name} telah dihapus permanen dari sistem.`, 'info');
  };

  // Handlers for reviews
  const handleReviewStatus = (reviewId: string, status: 'approved' | 'pending') => {
    BookStoreService.updateReviewStatus(reviewId, status, adminName);
    syncAllFromStore();
    showToast('Ulasan Dimoderasi', `Ulasan telah ${status === 'approved' ? 'disetujui' : 'ditahan'}.`, 'success');
  };

  const handleDeleteReview = (reviewId: string) => {
    BookStoreService.deleteReview(reviewId, adminName);
    syncAllFromStore();
    showToast('Ulasan Dihapus', 'Ulasan pembeli telah dihapus dari sistem.', 'info');
  };

  // Handlers for categories
  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim() || !newCatId.trim()) return;
    const cat: CategoryInfo = {
      id: newCatId.trim().toLowerCase() as ProductCategory,
      name: newCatName.trim(),
      description: newCatDesc.trim() || `Koleksi buku kategori ${newCatName}.`,
      count: 0,
      color: 'from-amber-500/10 to-amber-500/5'
    };
    BookStoreService.saveCategory(cat, adminName);
    syncAllFromStore();
    setIsAddCategoryOpen(false);
    setNewCatName('');
    setNewCatId('');
    setNewCatDesc('');
    showToast('Kategori Baru Ditambahkan', `Kategori ${cat.name} berhasil dibuat.`, 'success');
  };

  // Handlers for coupons & banners
  const handleAddCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim()) return;
    const newC: Coupon = {
      code: newCouponCode.trim().toUpperCase(),
      description: newCouponDesc.trim() || `Diskon ${newCouponPercent}% spesial PustakaNusa`,
      discountPercent: Number(newCouponPercent),
      maxDiscount: Number(newCouponMax),
      minSpend: Number(newCouponMin),
      active: true
    };
    BookStoreService.saveCoupon(newC, adminName);
    syncAllFromStore();
    setIsAddCouponOpen(false);
    setNewCouponCode('');
    setNewCouponDesc('');
    showToast('Kupon Promo Dibuat', `Kode kupon ${newC.code} siap digunakan pembeli.`, 'success');
  };

  const handleToggleCoupon = (code: string) => {
    BookStoreService.toggleCouponStatus(code, adminName);
    syncAllFromStore();
    showToast('Status Kupon Diperbarui', `Kupon ${code} telah diperbarui.`, 'info');
  };

  const handleDeleteCoupon = (code: string) => {
    BookStoreService.deleteCoupon(code, adminName);
    syncAllFromStore();
    showToast('Kupon Dihapus', `Kupon ${code} dihapus dari sistem.`, 'info');
  };

  const handleAddBanner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBannerTitle.trim()) return;
    const banner: PromoBanner = {
      id: `banner-${Date.now()}`,
      title: newBannerTitle.trim(),
      subtitle: newBannerSubtitle.trim() || 'Nikmati promo pilihan buku terbaik hanya di PustakaNusa.',
      tag: newBannerTag.trim() || 'PROMO SPESIAL',
      badge: newBannerBadge.trim() || 'Terbatas',
      image: newBannerImage.trim() || products[0]?.coverImage || '',
      buttonText: newBannerButtonText.trim() || 'Belanja Sekarang',
      active: true
    };
    BookStoreService.saveBanner(banner, adminName);
    syncAllFromStore();
    setIsAddBannerOpen(false);
    setNewBannerTitle('');
    setNewBannerSubtitle('');
    showToast('Banner Ditambahkan', `Banner "${banner.title}" kini aktif di beranda.`, 'success');
  };

  const handleToggleBanner = (bannerId: string) => {
    BookStoreService.toggleBannerStatus(bannerId, adminName);
    syncAllFromStore();
    showToast('Status Banner Diperbarui', 'Visibilitas banner beranda telah diperbarui.', 'info');
  };

  const handleDeleteBanner = (bannerId: string) => {
    BookStoreService.deleteBanner(bannerId, adminName);
    syncAllFromStore();
    showToast('Banner Dihapus', 'Banner promosi telah dihapus.', 'info');
  };

  // Handlers for store settings & reset
  const handleSaveStoreSettings = (e: React.FormEvent) => {
    e.preventDefault();
    BookStoreService.saveStoreSettings(storeSettings, adminName);
    syncAllFromStore();
    showToast('Pengaturan Tersimpan', 'Konfigurasi operasional toko berhasil diperbarui.', 'success');
  };

  const executeResetDemoData = async () => {
    await BookStoreService.resetAllData();
    syncAllFromStore();
    setConfirmResetOpen(false);
    showToast('Data Direset', 'Seluruh data database Neon telah dipulihkan ke kondisi awal.', 'success');
  };

  // Filtered lists
  const filteredProducts = products.filter((p) => {
    const matchCat = productCategoryFilter === 'all' || p.category === productCategoryFilter;
    const q = productSearch.toLowerCase().trim();
    const matchSearch =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.author.toLowerCase().includes(q) ||
      p.isbn.includes(q);
    return matchCat && matchSearch;
  });

  const filteredOrders = orders.filter((o) => {
    const matchStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
    const q = orderSearchQuery.toLowerCase().trim();
    const matchSearch =
      !q ||
      o.orderNumber.toLowerCase().includes(q) ||
      o.userName.toLowerCase().includes(q) ||
      o.shippingAddress.city.toLowerCase().includes(q) ||
      (o.trackingNumber || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const filteredUsers = users.filter((u) => {
    const matchRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    const status = u.status || 'active';
    const matchStatus = userStatusFilter === 'all' || status === userStatusFilter;
    const q = userSearchQuery.toLowerCase().trim();
    const matchQuery =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q);
    return matchRole && matchStatus && matchQuery;
  });

  const filteredActivityLogs = activityLogs.filter(
    (log) => activityFilter === 'all' || log.category === activityFilter
  );

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
      {/* Top Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 sm:p-6 bg-stone-900 text-white rounded-2xl shadow-md mb-6 sm:mb-8 border border-stone-800">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-bold tracking-widest uppercase text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded border border-amber-400/20">
              Pusat Kontrol Administrator · {adminName}
            </span>
            <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded border border-emerald-500/20">
              Mode Pengelola Aplikasi (Non-Pembeli)
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold font-serif mt-2">
            Manajemen Stok, Akun, Pembayaran & Grafik Keuangan
          </h1>
          <p className="text-xs text-stone-400 mt-1">
            Kendalikan inventaris buku, restock gudang, manajemen akun pengguna, verifikasi pembayaran, dan pantau grafik laba rugi secara terpusat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={() => handleTabSelect('payments')}
            className="px-3.5 py-2.5 min-h-[42px] bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-stone-700"
          >
            <CreditCard className="w-3.5 h-3.5 text-amber-400" />
            Data Pembayaran
            {unpaidPaymentsCount > 0 && (
              <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                {unpaidPaymentsCount}
              </span>
            )}
          </button>

          <button
            onClick={() => {
              setEditingProduct(null);
              setNewTitle('');
              setNewAuthor('');
              setNewPublisher('Gramedia Pustaka Utama');
              setNewPrice(85000);
              setNewOriginalPrice(100000);
              setNewStock(20);
              setIsAddProductOpen(true);
            }}
            className="rb-glare-sweep px-4 py-2.5 min-h-[42px] bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tambah Judul Buku Baru
          </button>
        </div>
      </div>

      {/* Admin Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-stone-200 dark:border-stone-800 mb-6 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => handleTabSelect('stats')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'stats'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          Ringkasan & Grafik Keuangan
        </button>

        <button
          onClick={() => handleTabSelect('payments')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'payments'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          Data Pembayaran
          {unpaidPaymentsCount > 0 && (
            <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
              {unpaidPaymentsCount}
            </span>
          )}
        </button>

        <button
          onClick={() => handleTabSelect('products')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'products'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <Package className="w-4 h-4" />
          Kelola Buku ({products.length})
        </button>

        <button
          onClick={() => handleTabSelect('restock')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'restock'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <RotateCcw className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
          <span>Restock Stok</span>
          {lowStockBooks.length > 0 && (
            <span className="bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              {lowStockBooks.length} Kritis
            </span>
          )}
        </button>

        <button
          onClick={() => handleTabSelect('orders')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'orders'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          Pesanan & Resi ({orders.length})
        </button>

        <button
          onClick={() => handleTabSelect('users')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'users'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <Users className="w-4 h-4" />
          Kelola Akun ({users.length})
        </button>

        <button
          onClick={() => handleTabSelect('categories')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'categories'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          Kategori ({categories.length})
        </button>

        <button
          onClick={() => handleTabSelect('reviews')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'reviews'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          Ulasan ({reviews.length})
        </button>

        <button
          onClick={() => handleTabSelect('promos')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'promos'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Banner & Kupon ({coupons.length})
        </button>

        <button
          onClick={() => handleTabSelect('settings')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-amber-600 text-white shadow-sm'
              : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
          }`}
        >
          <Settings className="w-4 h-4" />
          Log & Pengaturan
        </button>
      </div>

      {/* Tab 1: Ringkasan & Grafik Keuangan */}
      {activeTab === 'stats' && (
        <div className="space-y-6">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <SpotlightCard className="p-4 sm:p-5 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
              <span className="text-xs text-stone-500 font-semibold block mb-1">
                Total Omzet Transaksi Aktif
              </span>
              <div className="text-xl sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100 tabular-nums">
                <CountUp value={totalRevenue} formatter={formatRupiah} />
              </div>
              <span className="text-[11px] text-emerald-600 font-semibold mt-2 block">
                Akumulasi seluruh order non-batal
              </span>
            </SpotlightCard>

            <SpotlightCard className="p-4 sm:p-5 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
              <span className="text-xs text-stone-500 font-semibold block mb-1">
                Total Transaksi Pesanan
              </span>
              <div className="text-xl sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100 tabular-nums">
                <CountUp value={orders.length} /> Transaksi
              </div>
              <span className="text-[11px] text-stone-400 mt-2 block">
                {orders.filter((o) => o.status === 'delivered').length} selesai ·{' '}
                {orders.filter((o) => o.status === 'processing' || o.status === 'shipped').length} aktif
              </span>
            </SpotlightCard>

            <SpotlightCard
              spotlightColor="rgba(16, 185, 129, 0.14)"
              className="p-4 sm:p-5 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
            >
              <span className="text-xs text-stone-500 font-semibold block mb-1">
                Total Eksemplar Terjual
              </span>
              <div className="text-xl sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100 tabular-nums">
                <CountUp value={totalBooksSold} /> Buku
              </div>
              <span className="text-[11px] text-emerald-600 font-semibold mt-2 block">
                Total {products.length} judul aktif di katalog
              </span>
            </SpotlightCard>

            <SpotlightCard
              spotlightColor="rgba(245, 158, 11, 0.16)"
              className="p-4 sm:p-5 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
            >
              <span className="text-xs text-stone-500 font-semibold block mb-1">
                Peringatan Stok Rendah
              </span>
              <div className="text-xl sm:text-2xl font-bold font-serif text-amber-600 dark:text-amber-400 tabular-nums">
                <CountUp value={lowStockBooks.length} /> Judul
              </div>
              <span className="text-[11px] text-amber-600 font-semibold mt-2 block">
                Perlu restock segera (&lt; 10 eks)
              </span>
            </SpotlightCard>
          </div>

          {/* Interactive Financial Charts */}
          <AdminFinanceCharts orders={orders} products={products} restockLogs={restockLogs} />

          {/* Inventory & Low Stock Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="p-4 sm:p-6 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 mb-4">
                Distribusi Judul Buku per Kategori
              </h3>
              <div className="space-y-3">
                {categories.map((c) => {
                  const count = products.filter((p) => p.category === c.id).length;
                  const pct = Math.round((count / (products.length || 1)) * 100);
                  return (
                    <div key={c.id}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-stone-800 dark:text-stone-200">
                          {c.name}
                        </span>
                        <span className="text-stone-400 tabular-nums">
                          {count} judul ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-stone-100 dark:bg-stone-800 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-amber-600 h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 sm:p-6 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  Daftar Buku Stok Menipis (&lt; 10 Eks)
                </h3>
                <button
                  onClick={() => handleTabSelect('restock')}
                  className="text-[11px] font-semibold text-amber-600 hover:underline cursor-pointer"
                >
                  Buka Tab Restock →
                </button>
              </div>
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {lowStockBooks.length === 0 ? (
                  <p className="text-xs text-stone-400">
                    Seluruh stok buku dalam batas aman (&gt;= 10 eks).
                  </p>
                ) : (
                  lowStockBooks.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-amber-200/50 dark:border-amber-900/30 bg-amber-50/30 dark:bg-amber-950/20 text-xs"
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <div className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                          {b.title}
                        </div>
                        <div className="text-[11px] text-stone-500">{b.author}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="bg-amber-600 text-white font-bold px-2 py-0.5 rounded text-[11px] tabular-nums">
                          Sisa: {b.stock}
                        </span>
                        <button
                          onClick={() => handleQuickRestockAdd(b, 10)}
                          className="px-2 py-0.5 bg-stone-900 dark:bg-stone-800 hover:bg-stone-800 text-white rounded text-[10px] font-semibold cursor-pointer"
                        >
                          +10 Restock
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Data Pembayaran */}
      {activeTab === 'payments' && (
        <AdminPaymentTab
          orders={orders}
          onVerifyPayment={handleVerifyPayment}
          onInspectOrder={(ord) => {
            setSelectedOrder(ord);
            setEditingTrackingNumber(ord.trackingNumber || '');
          }}
          onExportCsv={handleExportPaymentsCsv}
        />
      )}

      {/* Tab 3: Manage Products */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Cari judul, penulis, atau ISBN..."
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={productCategoryFilter}
                onChange={(e) => setProductCategoryFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none cursor-pointer"
              >
                <option value="all">Semua Kategori</option>
                <option value="novel">Novel</option>
                <option value="komik">Komik</option>
                <option value="buku">Buku Non-Fiksi</option>
                <option value="majalah">Majalah</option>
              </select>

              <button
                onClick={handleExportInventoryCsv}
                className="px-3.5 py-2 bg-stone-900 dark:bg-stone-800 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV Katalog
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-sm">
            {/* Mobile Products Cards (< md) */}
            <div className="md:hidden divide-y divide-stone-100 dark:divide-stone-800">
              {filteredProducts.map((p) => (
                <div
                  key={p.id}
                  className={`p-4 space-y-3 text-xs ${
                    focusedProductId === p.id ? 'bg-amber-50/60 dark:bg-amber-950/20' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <ResilientCover
                      src={p.coverImage}
                      alt={p.title}
                      className="w-14 h-20 rounded-md shadow-sm shrink-0"
                      iconClassName="w-5 h-5"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-amber-700 dark:text-amber-400 uppercase text-[10px]">
                          {p.categoryName}
                        </span>
                        <span className="text-[10px] text-stone-400 font-mono truncate">{p.isbn}</span>
                      </div>
                      <h4 className="font-bold text-stone-900 dark:text-stone-100 text-sm line-clamp-1 mt-0.5">
                        {p.title}
                      </h4>
                      <p className="text-[11px] text-stone-500 truncate">
                        {p.author} · {p.publisher}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="font-bold text-stone-900 dark:text-stone-100 text-sm tabular-nums">
                          {formatRupiah(p.price)}
                        </span>
                        {p.discountPercent && p.discountPercent > 0 ? (
                          <span className="text-[10px] bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 px-1.5 py-0.5 rounded font-semibold">
                            -{p.discountPercent}%
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-stone-500 mr-1">Stok:</span>
                      <button
                        onClick={() => handleQuickStockChange(p, -1)}
                        className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 font-bold flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <span
                        className={`font-bold tabular-nums px-2.5 py-1 rounded-lg text-xs min-w-[38px] text-center ${
                          p.stock < 10
                            ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                            : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                        }`}
                      >
                        {p.stock}
                      </span>
                      <button
                        onClick={() => handleQuickStockChange(p, 1)}
                        className="w-8 h-8 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 font-bold flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenRestockModal(p)}
                        className="px-2.5 min-h-[34px] bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restock
                      </button>
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="w-9 h-9 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:text-amber-600 bg-stone-100 dark:bg-stone-800 rounded-lg cursor-pointer"
                        title="Edit data buku"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      {confirmDeleteProdId === p.id ? (
                        <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-1 rounded-lg">
                          <button
                            onClick={() => handleDeleteProduct(p.id, p.title)}
                            className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                          >
                            Hapus
                          </button>
                          <button
                            onClick={() => setConfirmDeleteProdId(null)}
                            className="px-1.5 py-0.5 bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 rounded text-[10px] cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteProdId(p.id)}
                          className="w-9 h-9 flex items-center justify-center text-stone-400 hover:text-rose-600 bg-stone-100 dark:bg-stone-800 rounded-lg cursor-pointer"
                          title="Hapus buku"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Products Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 text-stone-500 font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-4">Cover & Judul Buku</th>
                    <th className="p-4">Kategori</th>
                    <th className="p-4">Penulis & Penerbit</th>
                    <th className="p-4">Harga & Diskon</th>
                    <th className="p-4">Stok Cepat</th>
                    <th className="p-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {filteredProducts.map((p) => (
                    <tr
                      key={p.id}
                      className={`hover:bg-stone-50/50 dark:hover:bg-stone-800/30 ${
                        focusedProductId === p.id ? 'bg-amber-50/60 dark:bg-amber-950/20' : ''
                      }`}
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <ResilientCover
                            src={p.coverImage}
                            alt={p.title}
                            className="w-10 h-14 rounded shadow-sm shrink-0"
                            iconClassName="w-4 h-4"
                          />
                          <div className="min-w-0">
                            <span className="font-bold text-stone-900 dark:text-stone-100 block truncate max-w-[220px]">
                              {p.title}
                            </span>
                            <span className="text-[11px] text-stone-400 font-mono">{p.isbn}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="font-semibold text-amber-700 dark:text-amber-400 uppercase text-[10px]">
                          {p.categoryName}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="text-stone-800 dark:text-stone-200 font-medium">{p.author}</div>
                        <div className="text-[11px] text-stone-400">
                          {p.publisher} ({p.publicationYear})
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                          {formatRupiah(p.price)}
                        </div>
                        {p.discountPercent && p.discountPercent > 0 ? (
                          <span className="text-[10px] bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 px-1.5 py-0.5 rounded font-semibold">
                            Diskon {p.discountPercent}%
                          </span>
                        ) : null}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleQuickStockChange(p, -1)}
                            className="w-6 h-6 rounded bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-600 dark:text-stone-300 font-bold flex items-center justify-center cursor-pointer"
                          >
                            -
                          </button>
                          <span
                            className={`font-bold tabular-nums px-2 py-0.5 rounded text-xs min-w-[36px] text-center ${
                              p.stock < 10
                                ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200'
                            }`}
                          >
                            {p.stock}
                          </span>
                          <button
                            onClick={() => handleQuickStockChange(p, 1)}
                            className="w-6 h-6 rounded bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-600 dark:text-stone-300 font-bold flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenRestockModal(p)}
                            className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                            title="Buka Form Restock PO"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Restock
                          </button>
                          <button
                            onClick={() => handleOpenEdit(p)}
                            className="p-1.5 text-stone-600 dark:text-stone-300 hover:text-amber-600 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors cursor-pointer"
                            title="Edit data buku"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          {confirmDeleteProdId === p.id ? (
                            <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-1 rounded-lg">
                              <button
                                onClick={() => handleDeleteProduct(p.id, p.title)}
                                className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                              >
                                Hapus
                              </button>
                              <button
                                onClick={() => setConfirmDeleteProdId(null)}
                                className="px-1.5 py-0.5 bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 rounded text-[10px] cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteProdId(p.id)}
                              className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                              title="Hapus buku dari katalog"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Restock & Inventaris Buku */}
      {activeTab === 'restock' && (() => {
        const restockProducts = products.filter((p) => {
          const q = restockSearchQuery.toLowerCase().trim();
          const matchSearch =
            !q ||
            p.title.toLowerCase().includes(q) ||
            p.author.toLowerCase().includes(q) ||
            p.isbn.includes(q) ||
            p.publisher.toLowerCase().includes(q);

          let matchFilter = true;
          if (restockFilter === 'critical') {
            matchFilter = p.stock > 0 && p.stock < 10;
          } else if (restockFilter === 'empty') {
            matchFilter = p.stock === 0;
          } else if (restockFilter === 'safe') {
            matchFilter = p.stock >= 10;
          }

          return matchSearch && matchFilter;
        });

        return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <SpotlightCard className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-stone-400">Total Judul Buku</span>
              <div className="text-2xl font-bold font-serif text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
                <CountUp value={products.length} /> Judul
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5">Tercatat di katalog PustakaNusa</p>
            </SpotlightCard>

            <SpotlightCard
              spotlightColor="rgba(16, 185, 129, 0.14)"
              className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
            >
              <span className="text-[10px] uppercase font-bold text-stone-400">Total Unit Stok Fisik</span>
              <div className="text-2xl font-bold font-serif text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                <CountUp value={products.reduce((sum, p) => sum + p.stock, 0)} /> Eksemplar
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5">Tersedia di gudang pusat</p>
            </SpotlightCard>

            <SpotlightCard className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400">
                Stok Menipis / Kritis (&lt; 10)
              </span>
              <div className="text-2xl font-bold font-serif text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
                <CountUp value={products.filter((p) => p.stock < 10).length} /> Judul
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5">Perlu segera dilakukan restock</p>
            </SpotlightCard>

            <SpotlightCard
              spotlightColor="rgba(244, 63, 94, 0.12)"
              className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
            >
              <span className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400">
                Stok Habis (0 Unit)
              </span>
              <div className="text-2xl font-bold font-serif text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
                <CountUp value={products.filter((p) => p.stock === 0).length} /> Judul
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5">Perlu PO darurat ke penerbit</p>
            </SpotlightCard>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
            <div className="relative flex-1 min-w-0 sm:min-w-[220px]">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              <input
                type="text"
                value={restockSearchQuery}
                onChange={(e) => setRestockSearchQuery(e.target.value)}
                placeholder="Cari buku untuk di-restock (judul, penerbit, ISBN)..."
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1 bg-stone-100 dark:bg-stone-800 p-1 rounded-xl">
                <button
                  onClick={() => setRestockFilter('all')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    restockFilter === 'all'
                      ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-stone-100 font-bold shadow-sm'
                      : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  Semua ({products.length})
                </button>
                <button
                  onClick={() => setRestockFilter('critical')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    restockFilter === 'critical'
                      ? 'bg-amber-600 text-white font-bold shadow-sm'
                      : 'text-amber-700 dark:text-amber-400'
                  }`}
                >
                  Perlu Restock (&lt;10)
                </button>
                <button
                  onClick={() => setRestockFilter('empty')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    restockFilter === 'empty'
                      ? 'bg-rose-600 text-white font-bold shadow-sm'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  Habis (0)
                </button>
                <button
                  onClick={() => setRestockFilter('safe')}
                  className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    restockFilter === 'safe'
                      ? 'bg-emerald-600 text-white font-bold shadow-sm'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  Aman (≥10)
                </button>
              </div>

              {confirmBulkRestock ? (
                <div className="flex flex-wrap items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl">
                  <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                    Tambah +20 stok ke {lowStockBooks.length} judul kritis?
                  </span>
                  <button
                    onClick={executeBulkRestockLowStock}
                    className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                  >
                    Ya, Jalankan
                  </button>
                  <button
                    onClick={() => setConfirmBulkRestock(false)}
                    className="px-2 py-1 bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 rounded-lg text-[11px] cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    if (lowStockBooks.length === 0) {
                      showToast(
                        'Stok Buku Aman',
                        'Semua judul buku saat ini memiliki stok aman >= 10 eksemplar.',
                        'info'
                      );
                      return;
                    }
                    setConfirmBulkRestock(true);
                  }}
                  className="w-full sm:w-auto justify-center px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restock Massal (+20 Unit)</span>
                </button>
              )}
            </div>
          </div>

          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-sm">
            <div className="px-4 sm:px-5 py-3 border-b border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-xs text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-600 shrink-0" />
                Daftar Inventaris & Aksi Penambahan Stok ({restockProducts.length})
              </h3>
              <span className="text-[11px] text-stone-500">
                Ketuk tombol tambah cepat (+5 s.d +50) atau buka form PO detail
              </span>
            </div>

            {/* Mobile Restock Cards (< md) */}
            <div className="md:hidden divide-y divide-stone-100 dark:divide-stone-800">
              {restockProducts.map((p) => {
                const isOutOfStock = p.stock === 0;
                const isLowStock = p.stock > 0 && p.stock < 10;

                return (
                  <div
                    key={p.id}
                    className={`p-4 space-y-3 text-xs ${
                      isOutOfStock
                        ? 'bg-rose-50/30 dark:bg-rose-950/20'
                        : isLowStock
                        ? 'bg-amber-50/20 dark:bg-amber-950/10'
                        : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <ResilientCover
                        src={p.coverImage}
                        alt={p.title}
                        className="w-12 h-16 rounded shadow-sm shrink-0"
                        iconClassName="w-4 h-4"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="capitalize text-[10px] font-bold text-amber-700 dark:text-amber-400">
                            {p.categoryName}
                          </span>
                          {isOutOfStock ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                              <XCircle className="w-3 h-3" /> HABIS (0)
                            </span>
                          ) : isLowStock ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                              <AlertTriangle className="w-3 h-3" /> MENIPIS ({p.stock})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" /> AMAN ({p.stock})
                            </span>
                          )}
                        </div>
                        <h4 className="font-bold text-stone-900 dark:text-stone-100 truncate mt-0.5">
                          {p.title}
                        </h4>
                        <p className="text-[11px] text-stone-500 truncate">
                          {p.publisher} · {formatRupiah(p.price)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {[
                          { label: '+5', qty: 5 },
                          { label: '+10', qty: 10 },
                          { label: '+25', qty: 25 },
                          { label: '+50', qty: 50 }
                        ].map((btn) => (
                          <button
                            key={btn.label}
                            onClick={() => handleQuickRestockAdd(p, btn.qty)}
                            className="px-2.5 min-h-[34px] bg-stone-100 hover:bg-amber-600 hover:text-white dark:bg-stone-800 dark:hover:bg-amber-600 rounded-lg text-xs font-semibold text-stone-700 dark:text-stone-300 transition-colors cursor-pointer"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => handleOpenRestockModal(p)}
                        className="px-3 min-h-[36px] bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Form PO
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Restock Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 text-stone-500 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-4">Buku & ISBN</th>
                    <th className="p-4">Kategori & Penerbit</th>
                    <th className="p-4">Sisa Stok Fisik</th>
                    <th className="p-4">Tambah Cepat (1-Klik)</th>
                    <th className="p-4 text-right">Form Restock PO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {restockProducts.map((p) => {
                      const isOutOfStock = p.stock === 0;
                      const isLowStock = p.stock > 0 && p.stock < 10;

                      return (
                        <tr
                          key={p.id}
                          className={`hover:bg-stone-50/60 dark:hover:bg-stone-800/40 transition-colors ${
                            isOutOfStock
                              ? 'bg-rose-50/30 dark:bg-rose-950/20'
                              : isLowStock
                              ? 'bg-amber-50/20 dark:bg-amber-950/10'
                              : ''
                          }`}
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <ResilientCover
                                src={p.coverImage}
                                alt={p.title}
                                className="w-10 h-14 rounded shadow-sm shrink-0"
                                iconClassName="w-4 h-4"
                              />
                              <div className="min-w-0">
                                <span className="font-bold text-stone-900 dark:text-stone-100 block truncate max-w-[240px]">
                                  {p.title}
                                </span>
                                <span className="text-[11px] text-stone-400 font-mono block">
                                  {p.isbn}
                                </span>
                                <span className="text-[11px] text-stone-500">Oleh: {p.author}</span>
                              </div>
                            </div>
                          </td>

                          <td className="p-4">
                            <span className="capitalize text-[11px] font-bold text-amber-700 dark:text-amber-400 block">
                              {p.categoryName}
                            </span>
                            <span className="text-stone-600 dark:text-stone-400 text-[11px] truncate max-w-[150px] block">
                              {p.publisher}
                            </span>
                            <span className="text-[11px] text-stone-400">
                              Harga: {formatRupiah(p.price)}
                            </span>
                          </td>

                          <td className="p-4">
                            <div className="space-y-1">
                              {isOutOfStock ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                                  <XCircle className="w-3 h-3" /> STOK HABIS (0 Unit)
                                </span>
                              ) : isLowStock ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                  <AlertTriangle className="w-3 h-3" /> MENIPIS ({p.stock} Unit)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                                  <CheckCircle2 className="w-3 h-3" /> AMAN ({p.stock} Unit)
                                </span>
                              )}
                              <div className="w-24 h-1.5 bg-stone-100 dark:bg-stone-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    isOutOfStock
                                      ? 'bg-rose-500 w-0'
                                      : isLowStock
                                      ? 'bg-amber-500'
                                      : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${Math.min(100, (p.stock / 50) * 100)}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          <td className="p-4">
                            <div className="flex items-center gap-1.5">
                              {[
                                { label: '+5', qty: 5 },
                                { label: '+10', qty: 10 },
                                { label: '+25', qty: 25 },
                                { label: '+50', qty: 50 }
                              ].map((btn) => (
                                <button
                                  key={btn.label}
                                  onClick={() => handleQuickRestockAdd(p, btn.qty)}
                                  className="px-2 py-1 bg-stone-100 hover:bg-amber-600 hover:text-white dark:bg-stone-800 dark:hover:bg-amber-600 rounded-lg text-xs font-semibold text-stone-700 dark:text-stone-300 transition-colors cursor-pointer"
                                >
                                  {btn.label}
                                </button>
                              ))}
                            </div>
                          </td>

                          <td className="p-4 text-right">
                            <button
                              onClick={() => handleOpenRestockModal(p)}
                              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Restock Detail
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Audit Logs Table for Restock History */}
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-sm">
            <div className="px-4 sm:px-5 py-4 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-xs text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-emerald-600 shrink-0" />
                  Riwayat Transaksi Restock & Stok Masuk Gudang ({restockLogs.length} Catatan)
                </h3>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Audit log transparan penerimaan buku dari penerbit mitra resmi
                </p>
              </div>
            </div>

            {/* Mobile Restock Logs (< md) */}
            <div className="md:hidden divide-y divide-stone-100 dark:divide-stone-800">
              {restockLogs.slice(0, 15).map((log) => (
                <div key={log.id} className="p-4 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <strong className="text-stone-900 dark:text-stone-100 block truncate">
                        {log.productTitle}
                      </strong>
                      <span className="text-[11px] text-stone-400">
                        {formatIndoDate(log.createdAt)} · {log.adminName}
                      </span>
                    </div>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded text-xs tabular-nums shrink-0">
                      +{log.quantityAdded} Unit
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-stone-500">
                    <span className="truncate">{log.supplier || '-'}</span>
                    <span className="font-mono shrink-0">
                      {log.previousStock} → <strong className="text-stone-900 dark:text-stone-100">{log.newStock}</strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Restock Logs Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 text-stone-500 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-3.5">Waktu Penerimaan</th>
                    <th className="p-3.5">Judul Buku</th>
                    <th className="p-3.5">Jumlah Masuk</th>
                    <th className="p-3.5">Perubahan Stok</th>
                    <th className="p-3.5">Supplier / No. PO</th>
                    <th className="p-3.5">Petugas Admin</th>
                    <th className="p-3.5">Catatan Gudang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {restockLogs.slice(0, 15).map((log) => (
                    <tr key={log.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                      <td className="p-3.5 text-stone-500 whitespace-nowrap">
                        {formatIndoDate(log.createdAt)}
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          {log.coverImage && (
                            <ResilientCover
                              src={log.coverImage}
                              alt={log.productTitle}
                              className="w-7 h-10 rounded shadow-xs shrink-0"
                              iconClassName="w-3 h-3"
                            />
                          )}
                          <strong className="text-stone-900 dark:text-stone-100 truncate max-w-[200px] block">
                            {log.productTitle}
                          </strong>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded text-xs tabular-nums">
                          +{log.quantityAdded} Unit
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-stone-600 dark:text-stone-300 tabular-nums">
                        {log.previousStock} →{' '}
                        <strong className="text-stone-900 dark:text-stone-100">{log.newStock}</strong>
                      </td>
                      <td className="p-3.5">
                        <div className="text-stone-800 dark:text-stone-200 font-medium">
                          {log.supplier || '-'}
                        </div>
                        <div className="text-[10px] text-stone-400 font-mono">
                          {log.poNumber || '-'}
                        </div>
                      </td>
                      <td className="p-3.5 text-stone-600 dark:text-stone-300">{log.adminName}</td>
                      <td className="p-3.5 text-stone-500 max-w-[220px] truncate" title={log.notes}>
                        {log.notes || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        );
      })()}

      {/* Tab 5: Manage Orders */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                placeholder="Cari no. pesanan, pembeli, kota tujuan, atau nomor resi..."
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 cursor-pointer"
              >
                <option value="all">Semua Status ({orders.length})</option>
                <option value="pending">Menunggu Pembayaran</option>
                <option value="processing">Diproses Gudang</option>
                <option value="shipped">Sedang Dikirim</option>
                <option value="delivered">Pesanan Selesai</option>
                <option value="cancelled">Dibatalkan</option>
              </select>

              <button
                onClick={handleExportOrdersCsv}
                className="px-3.5 py-2 bg-stone-900 dark:bg-stone-800 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV Pesanan
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-sm">
            {/* Mobile Orders Cards (< md) */}
            <div className="md:hidden divide-y divide-stone-100 dark:divide-stone-800">
              {filteredOrders.map((ord) => (
                <div key={ord.id} className="p-4 space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono font-bold text-stone-900 dark:text-stone-100 block">
                        {ord.orderNumber}
                      </span>
                      <span className="text-[11px] text-stone-400">{formatIndoDate(ord.createdAt)}</span>
                    </div>
                    <strong className="font-bold text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                      {formatRupiah(ord.finalAmount)}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-stone-50 dark:bg-stone-800/50 p-2.5 rounded-xl">
                    <div className="min-w-0">
                      <div className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                        {ord.userName} · {ord.shippingAddress.city}
                      </div>
                      <div className="text-[11px] text-stone-500 truncate">
                        {ord.items.length} judul ({ord.items.reduce((s, i) => s + i.quantity, 0)} eks) · {ord.courier}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase shrink-0 ${
                        ord.paymentStatus === 'paid'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : ord.paymentStatus === 'refunded'
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {ord.paymentStatus}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={ord.status}
                      onChange={(e) =>
                        handleUpdateOrderStatus(ord.id, e.target.value as Order['status'])
                      }
                      className="flex-1 text-xs px-2.5 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 font-semibold text-stone-800 dark:text-stone-200 cursor-pointer"
                    >
                      <option value="pending">Menunggu Bayar</option>
                      <option value="processing">Diproses Gudang</option>
                      <option value="shipped">Sedang Dikirim</option>
                      <option value="delivered">Pesanan Selesai</option>
                      <option value="cancelled">Dibatalkan</option>
                    </select>
                    <button
                      onClick={() => {
                        setSelectedOrder(ord);
                        setEditingTrackingNumber(ord.trackingNumber || '');
                      }}
                      className="px-3 py-2 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5 text-amber-600" />
                      Detail
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Orders Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 text-stone-500 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-4">No. Pesanan & Waktu</th>
                    <th className="p-4">Pembeli</th>
                    <th className="p-4">Buku & Item</th>
                    <th className="p-4">Total & Pembayaran</th>
                    <th className="p-4">Kurir & Resi</th>
                    <th className="p-4">Status Transaksi</th>
                    <th className="p-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                      <td className="p-4">
                        <span className="font-mono font-bold text-stone-900 dark:text-stone-100 block">
                          {ord.orderNumber}
                        </span>
                        <span className="text-[11px] text-stone-400">{formatIndoDate(ord.createdAt)}</span>
                      </td>
                      <td className="p-4">
                        <div className="font-semibold text-stone-900 dark:text-stone-100">{ord.userName}</div>
                        <div className="text-[11px] text-stone-400">{ord.userEmail}</div>
                        <div className="text-[11px] text-stone-500 mt-0.5 truncate max-w-[160px]">
                          {ord.shippingAddress.city}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="font-semibold text-stone-800 dark:text-stone-200">
                          {ord.items.length} judul ({ord.items.reduce((s, i) => s + i.quantity, 0)} eks)
                        </span>
                        <span className="text-[11px] text-stone-400 block truncate max-w-[180px]">
                          {ord.items[0]?.productTitle}
                        </span>
                      </td>
                      <td className="p-4">
                        <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums block">
                          {formatRupiah(ord.finalAmount)}
                        </span>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                              ord.paymentStatus === 'paid'
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : ord.paymentStatus === 'refunded'
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {ord.paymentStatus}
                          </span>
                          <span className="text-[10px] text-stone-400 truncate max-w-[110px]">
                            {ord.paymentMethod}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="font-medium text-stone-800 dark:text-stone-200">{ord.courier}</div>
                        <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          {ord.trackingNumber || 'Belum Ada Resi'}
                        </div>
                      </td>
                      <td className="p-4">
                        <select
                          value={ord.status}
                          onChange={(e) =>
                            handleUpdateOrderStatus(ord.id, e.target.value as Order['status'])
                          }
                          className="text-xs px-2.5 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 font-semibold text-stone-800 dark:text-stone-200 cursor-pointer"
                        >
                          <option value="pending">Menunggu Bayar</option>
                          <option value="processing">Diproses Gudang</option>
                          <option value="shipped">Sedang Dikirim</option>
                          <option value="delivered">Pesanan Selesai</option>
                          <option value="cancelled">Dibatalkan</option>
                        </select>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedOrder(ord);
                            setEditingTrackingNumber(ord.trackingNumber || '');
                          }}
                          className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 rounded-lg text-xs font-semibold text-stone-700 dark:text-stone-300 flex items-center gap-1.5 transition-colors cursor-pointer ml-auto"
                        >
                          <Eye className="w-3.5 h-3.5 text-amber-600" />
                          Detail & Resi
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: Kelola Akun & RBAC */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          {/* 4 Account Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            <SpotlightCard className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-stone-400">Total Akun Terdaftar</span>
              <div className="text-2xl font-bold font-serif text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
                <CountUp value={users.length} /> Akun
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5">Terdaftar di basis data toko</p>
            </SpotlightCard>
            <SpotlightCard className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
              <span className="text-[10px] uppercase font-bold text-amber-600">Akun Administrator</span>
              <div className="text-2xl font-bold font-serif text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
                <CountUp value={users.filter((u) => u.role === 'admin').length} /> Admin
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5">Pengelola sistem & kontrol penuh</p>
            </SpotlightCard>
            <SpotlightCard
              spotlightColor="rgba(16, 185, 129, 0.14)"
              className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
            >
              <span className="text-[10px] uppercase font-bold text-emerald-600">Member Pembeli Aktif</span>
              <div className="text-2xl font-bold font-serif text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
                <CountUp value={users.filter((u) => u.role === 'user' && (u.status || 'active') === 'active').length} /> Pembeli
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5">Dapat berbelanja & melakukan checkout</p>
            </SpotlightCard>
            <SpotlightCard
              spotlightColor="rgba(244, 63, 94, 0.12)"
              className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
            >
              <span className="text-[10px] uppercase font-bold text-rose-600">Akun Ditangguhkan</span>
              <div className="text-2xl font-bold font-serif text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
                <CountUp value={users.filter((u) => u.status === 'suspended').length} /> Akun
              </div>
              <p className="text-[11px] text-stone-500 mt-0.5">Login diblokir sementara oleh Admin</p>
            </SpotlightCard>
          </div>

          {/* Search & Actions Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                placeholder="Cari nama pengguna, @username, atau email..."
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value as 'all' | 'admin' | 'user')}
                className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 cursor-pointer"
              >
                <option value="all">Semua Role</option>
                <option value="admin">Administrator</option>
                <option value="user">Pembeli (User)</option>
              </select>

              <select
                value={userStatusFilter}
                onChange={(e) =>
                  setUserStatusFilter(e.target.value as 'all' | 'active' | 'suspended')
                }
                className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 cursor-pointer"
              >
                <option value="all">Semua Status</option>
                <option value="active">Aktif</option>
                <option value="suspended">Ditangguhkan</option>
              </select>

              <button
                onClick={handleExportUsersCsv}
                className="px-3 py-2 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 rounded-xl font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>

              <button
                onClick={openCreateUserModal}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Tambah Akun Baru
              </button>
            </div>
          </div>

          {/* Accounts Table & Mobile Cards */}
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-sm">
            {/* Mobile Users Cards (< md) */}
            <div className="md:hidden divide-y divide-stone-100 dark:divide-stone-800">
              {filteredUsers.map((u) => {
                const isSelf = u.id === user?.id;
                const isSuspended = u.status === 'suspended';
                const stats = userOrderStats.get(u.id) || { count: 0, totalSpent: 0 };

                return (
                  <div
                    key={u.id}
                    className={`p-4 space-y-3 text-xs ${
                      isSuspended ? 'bg-rose-50/20 dark:bg-rose-950/10' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={
                            u.avatar ||
                            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'
                          }
                          alt={u.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-stone-200 dark:border-stone-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5 truncate">
                            <span className="truncate">{u.name}</span>
                            {isSelf && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold shrink-0">
                                Anda
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-stone-400 truncate">
                            @{u.username} · {u.email}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0 ${
                          u.role === 'admin'
                            ? 'bg-amber-600 text-white'
                            : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        {u.role === 'admin' ? 'Admin' : 'Pembeli'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-stone-50 dark:bg-stone-800/50 p-2.5 rounded-xl">
                      <div>
                        {u.role === 'admin' ? (
                          <span className="text-[11px] text-stone-400 italic">Pengelola Sistem</span>
                        ) : (
                          <span className="text-[11px] font-semibold text-stone-700 dark:text-stone-300 tabular-nums">
                            {stats.count} pesanan · {formatRupiah(stats.totalSpent)}
                          </span>
                        )}
                      </div>
                      {isSuspended ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                          <Ban className="w-3 h-3" /> Ditangguhkan
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" /> Aktif
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => openEditUserModal(u)}
                        className="px-2.5 min-h-[34px] bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-200 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit className="w-3 h-3" />
                        Edit
                      </button>
                      <button
                        disabled={isSelf}
                        onClick={() => handleUpdateRole(u)}
                        className="px-2.5 min-h-[34px] bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-200 rounded-lg text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                      >
                        Jadikan {u.role === 'admin' ? 'Pembeli' : 'Admin'}
                      </button>
                      <button
                        disabled={isSelf}
                        onClick={() => handleToggleUserStatus(u)}
                        className={`px-2.5 min-h-[34px] rounded-lg text-[11px] font-semibold cursor-pointer disabled:opacity-40 ${
                          isSuspended
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                        }`}
                      >
                        {isSuspended ? 'Aktifkan' : 'Tangguhkan'}
                      </button>
                      {!isSelf &&
                        (confirmDeleteUserId === u.id ? (
                          <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-1 rounded-lg ml-auto">
                            <button
                              onClick={() => handleDeleteUser(u)}
                              className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                            >
                              Hapus
                            </button>
                            <button
                              onClick={() => setConfirmDeleteUserId(null)}
                              className="px-1.5 py-0.5 bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 rounded text-[10px] cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteUserId(u.id)}
                            className="w-8 h-8 flex items-center justify-center text-stone-400 hover:text-rose-600 bg-stone-100 dark:bg-stone-800 rounded-lg ml-auto cursor-pointer"
                            title="Hapus akun"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Users Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 text-stone-500 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-4">Pengguna</th>
                    <th className="p-4">Username & Email</th>
                    <th className="p-4">Aktivitas Belanja</th>
                    <th className="p-4">Peran (RBAC)</th>
                    <th className="p-4">Status Akun</th>
                    <th className="p-4 text-right">Aksi Pengelolaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === user?.id;
                    const isSuspended = u.status === 'suspended';
                    const stats = userOrderStats.get(u.id) || { count: 0, totalSpent: 0 };

                    return (
                      <tr
                        key={u.id}
                        className={`hover:bg-stone-50/50 dark:hover:bg-stone-800/30 ${
                          isSuspended ? 'bg-rose-50/20 dark:bg-rose-950/10' : ''
                        }`}
                      >
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <img
                              src={
                                u.avatar ||
                                'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'
                              }
                              alt={u.name}
                              className="w-9 h-9 rounded-full object-cover border border-stone-200 dark:border-stone-700"
                            />
                            <div>
                              <div className="font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                                <span>{u.name}</span>
                                {isSelf && (
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 font-bold">
                                    Akun Anda
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-stone-400">{u.phone || 'Belum ada no. HP'}</div>
                            </div>
                          </div>
                        </td>

                        <td className="p-4">
                          <div className="font-medium text-stone-800 dark:text-stone-200">
                            @{u.username}
                          </div>
                          <div className="text-[11px] text-stone-400">{u.email}</div>
                        </td>

                        <td className="p-4">
                          {u.role === 'admin' ? (
                            <span className="text-[11px] text-stone-400 italic">
                              Akses Pengelola (Non-Pembeli)
                            </span>
                          ) : (
                            <div className="tabular-nums">
                              <div className="font-semibold text-stone-800 dark:text-stone-200">
                                {stats.count} pesanan
                              </div>
                              <div className="text-[11px] text-amber-700 dark:text-amber-400">
                                {formatRupiah(stats.totalSpent)}
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="p-4">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                              u.role === 'admin'
                                ? 'bg-amber-600 text-white'
                                : 'bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                            }`}
                          >
                            {u.role === 'admin' ? 'Administrator' : 'Pembeli'}
                          </span>
                        </td>

                        <td className="p-4">
                          {isSuspended ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                              <Ban className="w-3 h-3" /> Ditangguhkan
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" /> Aktif
                            </span>
                          )}
                        </td>

                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              onClick={() => openEditUserModal(u)}
                              className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit className="w-3 h-3" />
                              Edit
                            </button>

                            <button
                              disabled={isSelf}
                              onClick={() => handleUpdateRole(u)}
                              className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 rounded-lg text-[11px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              Jadikan {u.role === 'admin' ? 'Pembeli' : 'Admin'}
                            </button>

                            <button
                              disabled={isSelf}
                              onClick={() => handleToggleUserStatus(u)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                isSuspended
                                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                              }`}
                            >
                              {isSuspended ? 'Aktifkan' : 'Tangguhkan'}
                            </button>

                            {!isSelf &&
                              (confirmDeleteUserId === u.id ? (
                                <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-0.5 rounded-lg">
                                  <button
                                    onClick={() => handleDeleteUser(u)}
                                    className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                                  >
                                    Hapus
                                  </button>
                                  <button
                                    onClick={() => setConfirmDeleteUserId(null)}
                                    className="px-1.5 py-0.5 bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 rounded text-[10px] cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setConfirmDeleteUserId(u.id)}
                                  className="p-1.5 text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                                  title="Hapus akun pengguna"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 7: Categories */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-stone-500">
              Kategori aktif untuk mengelompokkan buku, komik, novel, dan majalah.
            </p>
            <button
              onClick={() => setIsAddCategoryOpen(true)}
              className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Kategori Baru
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categories.map((c) => {
              const count = products.filter((p) => p.category === c.id).length;
              return (
                <div
                  key={c.id}
                  className="p-5 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold font-serif text-stone-900 dark:text-stone-100">
                      {c.name}
                    </h3>
                    <span className="text-xs bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-bold px-2 py-0.5 rounded-md">
                      {count} Judul Tersedia
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 leading-relaxed">{c.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 8: Reviews Moderation */}
      {activeTab === 'reviews' && (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="p-4 bg-white dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 text-xs shadow-sm"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-stone-900 dark:text-stone-100">{r.userName}</strong>
                  <span className="text-stone-400">·</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold tabular-nums">
                    {r.rating} <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  </span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.2 rounded uppercase ${
                      r.status === 'approved'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">{r.comment}</p>
                <span className="text-[10px] text-stone-400 block">{formatIndoDate(r.createdAt)}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {r.status === 'pending' ? (
                  <button
                    onClick={() => handleReviewStatus(r.id, 'approved')}
                    className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                    title="Setujui ulasan"
                  >
                    <CheckCircle className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => handleReviewStatus(r.id, 'pending')}
                    className="p-1.5 text-stone-400 hover:bg-stone-100 rounded cursor-pointer"
                    title="Tahan ulasan"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => handleDeleteReview(r.id)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                  title="Hapus ulasan"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 9: Promos & Coupons */}
      {activeTab === 'promos' && (
        <div className="space-y-8">
          {/* Coupons section */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-bold font-serif text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-amber-600" />
                  Daftar Voucher & Kupon Promo Toko
                </h3>
                <p className="text-xs text-stone-500">
                  Kupon yang dapat digunakan pelanggan saat proses keranjang atau checkout.
                </p>
              </div>
              <button
                onClick={() => setIsAddCouponOpen(true)}
                className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Kode Kupon
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {coupons.map((c) => (
                <div
                  key={c.code}
                  className={`p-4 bg-white dark:bg-stone-900 rounded-xl border space-y-3 shadow-sm text-xs ${
                    c.active
                      ? 'border-stone-200 dark:border-stone-800'
                      : 'border-stone-200/60 dark:border-stone-800/60 opacity-65'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400 text-sm bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded">
                      {c.code}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                      Diskon {c.discountPercent}%
                    </span>
                  </div>
                  <p className="text-stone-600 dark:text-stone-300 leading-snug">{c.description}</p>
                  <div className="text-[11px] text-stone-400 pt-2 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2">
                    <span>
                      Maks: {formatRupiah(c.maxDiscount)} · Min: {formatRupiah(c.minSpend)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => handleToggleCoupon(c.code)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        c.active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300'
                      }`}
                    >
                      {c.active ? 'Status: Aktif' : 'Status: Nonaktif'}
                    </button>
                    <button
                      onClick={() => handleDeleteCoupon(c.code)}
                      className="p-1 text-stone-400 hover:text-rose-600 rounded cursor-pointer"
                      title="Hapus kupon"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hero Banners section */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <h3 className="text-base font-bold font-serif text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-600" />
                Banner Hero Promosi Beranda
              </h3>
              <button
                onClick={() => setIsAddBannerOpen(true)}
                className="px-3.5 py-2 bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Banner Baru
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {banners.map((b) => (
                <div
                  key={b.id}
                  className={`p-4 sm:p-5 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 space-y-3 shadow-sm ${
                    !b.active ? 'opacity-65' : ''
                  }`}
                >
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-stone-100 dark:bg-stone-800">
                    <ResilientCover src={b.image} alt={b.title} className="w-full h-full" />
                    <span className="absolute top-2 left-2 bg-stone-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                      {b.tag}
                    </span>
                    <span
                      className={`absolute top-2 right-2 text-[10px] font-bold px-2 py-0.5 rounded ${
                        b.active ? 'bg-emerald-600 text-white' : 'bg-stone-600 text-white'
                      }`}
                    >
                      {b.active ? 'AKTIF' : 'NONAKTIF'}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">{b.title}</h4>
                  <p className="text-xs text-stone-500">{b.subtitle}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-stone-100 dark:border-stone-800">
                    <button
                      onClick={() => handleToggleBanner(b.id)}
                      className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 rounded-lg text-xs font-semibold text-stone-700 dark:text-stone-200 cursor-pointer"
                    >
                      {b.active ? 'Sembunyikan Banner' : 'Tampilkan di Beranda'}
                    </button>
                    <button
                      onClick={() => handleDeleteBanner(b.id)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg cursor-pointer"
                      title="Hapus banner"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 10: Log Aktivitas & Pengaturan Toko */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Store Settings Form */}
            <form
              onSubmit={handleSaveStoreSettings}
              className="lg:col-span-2 p-4 sm:p-6 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-4 text-xs"
            >
              <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                    <Settings className="w-4 h-4 text-amber-600 shrink-0" />
                    Konfigurasi Operasional & Keuangan Toko
                  </h3>
                  <p className="text-[11px] text-stone-500 mt-0.5">
                    Atur parameter gudang asal, ambang batas gratis ongkir, biaya COD, dan kontak resmi
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                    Nama Toko Resmi
                  </label>
                  <input
                    type="text"
                    required
                    value={storeSettings.storeName}
                    onChange={(e) =>
                      setStoreSettings({ ...storeSettings, storeName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                    Lokasi Gudang Pengirim
                  </label>
                  <input
                    type="text"
                    required
                    value={storeSettings.warehouseOrigin}
                    onChange={(e) =>
                      setStoreSettings({ ...storeSettings, warehouseOrigin: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                    Min. Belanja Gratis Ongkir (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={storeSettings.freeShippingThreshold}
                    onChange={(e) =>
                      setStoreSettings({
                        ...storeSettings,
                        freeShippingThreshold: Number(e.target.value)
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                    Biaya Penanganan COD (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={storeSettings.codFee}
                    onChange={(e) =>
                      setStoreSettings({ ...storeSettings, codFee: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                    Email Layanan Pelanggan
                  </label>
                  <input
                    type="email"
                    value={storeSettings.supportEmail}
                    onChange={(e) =>
                      setStoreSettings({ ...storeSettings, supportEmail: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                    Telepon / WhatsApp CS
                  </label>
                  <input
                    type="text"
                    value={storeSettings.supportPhone}
                    onChange={(e) =>
                      setStoreSettings({ ...storeSettings, supportPhone: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl transition-colors cursor-pointer shadow-sm"
                >
                  Simpan Pengaturan Toko
                </button>
              </div>
            </form>

            {/* Export Center & Database Reset */}
            <div className="p-4 sm:p-6 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-4 text-xs">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                Pusat Ekspor Laporan (CSV)
              </h3>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                Unduh laporan pembukuan, stok gudang, pesanan, dan data akun pengguna dalam format CSV siap buka di Excel.
              </p>
              <div className="space-y-2">
                <button
                  onClick={handleExportPaymentsCsv}
                  className="w-full py-2.5 px-3 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 rounded-xl font-semibold text-stone-800 dark:text-stone-200 flex items-center justify-between cursor-pointer"
                >
                  <span>Laporan Data Pembayaran</span>
                  <Download className="w-3.5 h-3.5 text-amber-600" />
                </button>
                <button
                  onClick={handleExportInventoryCsv}
                  className="w-full py-2.5 px-3 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 rounded-xl font-semibold text-stone-800 dark:text-stone-200 flex items-center justify-between cursor-pointer"
                >
                  <span>Laporan Stok & Katalog Buku</span>
                  <Download className="w-3.5 h-3.5 text-amber-600" />
                </button>
                <button
                  onClick={handleExportOrdersCsv}
                  className="w-full py-2.5 px-3 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 rounded-xl font-semibold text-stone-800 dark:text-stone-200 flex items-center justify-between cursor-pointer"
                >
                  <span>Laporan Transaksi Pesanan</span>
                  <Download className="w-3.5 h-3.5 text-amber-600" />
                </button>
                <button
                  onClick={handleExportUsersCsv}
                  className="w-full py-2.5 px-3 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 rounded-xl font-semibold text-stone-800 dark:text-stone-200 flex items-center justify-between cursor-pointer"
                >
                  <span>Daftar Akun & RBAC</span>
                  <Download className="w-3.5 h-3.5 text-amber-600" />
                </button>
              </div>

              <div className="pt-4 border-t border-stone-100 dark:border-stone-800">
                {confirmResetOpen ? (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl space-y-2">
                    <p className="text-[11px] font-semibold text-rose-800 dark:text-rose-200">
                      Pulihkan seluruh katalog, pesanan, akun, dan kupon ke data awal?
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={executeResetDemoData}
                        className="flex-1 py-1.5 bg-rose-600 text-white rounded-lg font-bold cursor-pointer"
                      >
                        Ya, Reset Data
                      </button>
                      <button
                        onClick={() => setConfirmResetOpen(false)}
                        className="flex-1 py-1.5 bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 rounded-lg cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmResetOpen(true)}
                    className="w-full py-2.5 px-3 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300 rounded-xl font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Database Demo Awal
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Admin Activity Audit Log Table & Mobile Cards */}
          <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-sm">
            <div className="px-4 sm:px-5 py-4 border-b border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-amber-600 shrink-0" />
                  Audit Log Aktivitas Administrator ({filteredActivityLogs.length} Catatan)
                </h3>
                <p className="text-[11px] text-stone-500 mt-0.5">
                  Rekam jejak otomatis setiap perubahan stok, akun, pembayaran, pesanan, dan pengaturan toko
                </p>
              </div>
              <select
                value={activityFilter}
                onChange={(e) => setActivityFilter(e.target.value)}
                className="w-full sm:w-auto text-xs px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 cursor-pointer"
              >
                <option value="all">Semua Kategori Log</option>
                <option value="pembayaran">Pembayaran</option>
                <option value="stok">Stok & Restock</option>
                <option value="produk">Produk</option>
                <option value="pesanan">Pesanan</option>
                <option value="akun">Manajemen Akun</option>
                <option value="promo">Promo & Kupon</option>
                <option value="sistem">Sistem</option>
              </select>
            </div>

            {/* Mobile Audit Logs (< md) */}
            <div className="md:hidden divide-y divide-stone-100 dark:divide-stone-800">
              {filteredActivityLogs.slice(0, 25).map((log) => (
                <div key={log.id} className="p-4 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-[10px] font-bold uppercase text-stone-700 dark:text-stone-300">
                      {log.category}
                    </span>
                    <span className="text-[11px] text-stone-400">{formatIndoDate(log.createdAt)}</span>
                  </div>
                  <div className="font-semibold text-stone-900 dark:text-stone-100">{log.action}</div>
                  <div className="font-mono text-[11px] text-amber-700 dark:text-amber-400 truncate">
                    {log.target}
                  </div>
                  <p className="text-[11px] text-stone-500">{log.details}</p>
                  <div className="text-[10px] text-stone-400">Oleh: {log.adminName}</div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 text-stone-500 font-semibold uppercase text-[10px]">
                  <tr>
                    <th className="p-3.5">Waktu</th>
                    <th className="p-3.5">Kategori</th>
                    <th className="p-3.5">Aksi Administrator</th>
                    <th className="p-3.5">Target Objek</th>
                    <th className="p-3.5">Detail</th>
                    <th className="p-3.5">Pelaksana</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                  {filteredActivityLogs.slice(0, 25).map((log) => (
                    <tr key={log.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                      <td className="p-3.5 text-stone-500 whitespace-nowrap">
                        {formatIndoDate(log.createdAt)}
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 text-[10px] font-bold uppercase text-stone-700 dark:text-stone-300">
                          {log.category}
                        </span>
                      </td>
                      <td className="p-3.5 font-semibold text-stone-900 dark:text-stone-100">
                        {log.action}
                      </td>
                      <td className="p-3.5 font-mono text-amber-700 dark:text-amber-400">
                        {log.target}
                      </td>
                      <td className="p-3.5 text-stone-500">{log.details}</td>
                      <td className="p-3.5 text-stone-700 dark:text-stone-300 font-medium">
                        {log.adminName}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal Detail & Resi Pesanan (Admin) */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 max-w-xl w-full p-5 sm:p-6 space-y-5 shadow-2xl max-h-[94dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2 truncate">
                  <Package className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="truncate">Detail Pesanan #{selectedOrder.orderNumber}</span>
                </h3>
                <span className="text-[11px] text-stone-400">{formatIndoDate(selectedOrder.createdAt)}</span>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                aria-label="Tutup Detail Pesanan"
                className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs space-y-4">
              <div className="p-3 bg-stone-50 dark:bg-stone-800/50 rounded-xl space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-stone-400">Pembeli:</span>
                  <strong className="text-stone-900 dark:text-stone-100">
                    {selectedOrder.userName} ({selectedOrder.userEmail})
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">No. HP Penerima:</span>
                  <span className="text-stone-800 dark:text-stone-200">{selectedOrder.shippingAddress.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Alamat Kirim:</span>
                  <span className="text-stone-800 dark:text-stone-200 text-right max-w-[280px]">
                    {selectedOrder.shippingAddress.address}, {selectedOrder.shippingAddress.city}{' '}
                    {selectedOrder.shippingAddress.postalCode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-stone-400">Metode & Status Bayar:</span>
                  <span className="font-semibold text-stone-900 dark:text-stone-100">
                    {selectedOrder.paymentMethod} ({selectedOrder.paymentStatus.toUpperCase()})
                  </span>
                </div>
                {selectedOrder.notes && (
                  <div className="flex justify-between text-amber-700 dark:text-amber-400">
                    <span>Catatan Pembeli:</span>
                    <span className="italic">"{selectedOrder.notes}"</span>
                  </div>
                )}
              </div>

              <div>
                <span className="font-bold text-stone-800 dark:text-stone-200 block mb-2">
                  Item Buku ({selectedOrder.items.length}):
                </span>
                <div className="space-y-2 border border-stone-100 dark:border-stone-800 rounded-xl p-3 max-h-40 overflow-y-auto">
                  {selectedOrder.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between items-center text-xs">
                      <div>
                        <div className="font-semibold text-stone-900 dark:text-stone-100">
                          {it.productTitle}
                        </div>
                        <div className="text-[11px] text-stone-500">
                          {it.quantity} x {formatRupiah(it.price)}
                        </div>
                      </div>
                      <div className="font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                        {formatRupiah(it.subtotal)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl border border-amber-200/80 dark:border-amber-900/40 space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-stone-800 dark:text-stone-200 block mb-1">
                    Input / Perbarui Nomor Resi Pengiriman ({selectedOrder.courier})
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editingTrackingNumber}
                      onChange={(e) => setEditingTrackingNumber(e.target.value)}
                      placeholder="Contoh: SICEPAT88291044"
                      className="flex-1 px-3 py-1.5 bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-lg text-xs font-mono font-bold text-stone-900 dark:text-stone-100"
                    />
                    <button
                      onClick={handleSaveOrderTracking}
                      className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold cursor-pointer shadow-sm"
                    >
                      Simpan Resi
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="font-semibold text-stone-800 dark:text-stone-200">
                    Status Pesanan:
                  </span>
                  <select
                    value={selectedOrder.status}
                    onChange={(e) =>
                      handleUpdateOrderStatus(selectedOrder.id, e.target.value as Order['status'])
                    }
                    className="px-3 py-1.5 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-semibold text-stone-900 dark:text-stone-100 cursor-pointer"
                  >
                    <option value="pending">Menunggu Bayar</option>
                    <option value="processing">Diproses Gudang</option>
                    <option value="shipped">Sedang Dikirim</option>
                    <option value="delivered">Pesanan Selesai</option>
                    <option value="cancelled">Dibatalkan</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-amber-200/60 dark:border-amber-900/40">
                  <span className="font-semibold text-stone-800 dark:text-stone-200">
                    Verifikasi Pembayaran:
                  </span>
                  <div className="flex items-center gap-1.5">
                    {selectedOrder.paymentStatus !== 'paid' && (
                      <button
                        onClick={() => handleVerifyPayment(selectedOrder.id, 'paid')}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Konfirmasi Lunas
                      </button>
                    )}
                    {selectedOrder.paymentStatus !== 'refunded' && (
                      <button
                        onClick={() => handleVerifyPayment(selectedOrder.id, 'refunded')}
                        className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Proses Refund
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center text-sm font-bold text-stone-900 dark:text-stone-100 pt-2 border-t border-stone-100 dark:border-stone-800">
                <span>Total Pembayaran:</span>
                <span className="text-amber-700 dark:text-amber-400 tabular-nums">
                  {formatRupiah(selectedOrder.finalAmount)}
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex justify-end">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2.5 bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 text-white font-semibold rounded-xl text-xs cursor-pointer"
              >
                Tutup Detail
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit Akun Pengguna */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[94dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
              <h3 className="text-base font-bold font-serif text-stone-900 dark:text-stone-100 truncate">
                {editingUserTarget ? 'Edit Data Akun Pengguna' : 'Buat Akun Pengguna / Admin Baru'}
              </h3>
              <button
                onClick={() => setIsUserModalOpen(false)}
                aria-label="Tutup Modal Akun"
                className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUserModal} className="space-y-3 text-xs">
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  required
                  value={userFormName}
                  onChange={(e) => setUserFormName(e.target.value)}
                  placeholder="Contoh: Rina Kartika"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                    Username *
                  </label>
                  <input
                    type="text"
                    required
                    value={userFormUsername}
                    onChange={(e) => setUserFormUsername(e.target.value)}
                    placeholder="rinakartika"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                    No. Handphone
                  </label>
                  <input
                    type="text"
                    value={userFormPhone}
                    onChange={(e) => setUserFormPhone(e.target.value)}
                    placeholder="0812xxxxxxxx"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                  Alamat Email *
                </label>
                <input
                  type="email"
                  required
                  value={userFormEmail}
                  onChange={(e) => setUserFormEmail(e.target.value)}
                  placeholder="rina@pustakanusa.com"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                    Peran (Role RBAC)
                  </label>
                  <select
                    disabled={editingUserTarget?.id === user?.id}
                    value={userFormRole}
                    onChange={(e) => setUserFormRole(e.target.value as 'admin' | 'user')}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 cursor-pointer disabled:opacity-50"
                  >
                    <option value="user">Pembeli (User Biasa)</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1 font-semibold">
                    Status Akun
                  </label>
                  <select
                    disabled={editingUserTarget?.id === user?.id}
                    value={userFormStatus}
                    onChange={(e) => setUserFormStatus(e.target.value as 'active' | 'suspended')}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 cursor-pointer disabled:opacity-50"
                  >
                    <option value="active">Aktif</option>
                    <option value="suspended">Ditangguhkan (Suspend)</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2 bg-stone-100 dark:bg-stone-800 rounded-lg text-stone-600 dark:text-stone-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold cursor-pointer"
                >
                  {editingUserTarget ? 'Simpan Perubahan' : 'Buat Akun'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Kategori Baru */}
      {isAddCategoryOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto">
            <h3 className="text-base font-bold font-serif text-stone-900 dark:text-stone-100">
              Tambah Kategori Buku Baru
            </h3>
            <form onSubmit={handleAddCategory} className="space-y-3 text-xs">
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">Nama Kategori *</label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => {
                    setNewCatName(e.target.value);
                    setNewCatId(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }}
                  placeholder="Contoh: Ensiklopedia & Sains"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">Slug / ID Kategori *</label>
                <input
                  type="text"
                  required
                  value={newCatId}
                  onChange={(e) => setNewCatId(e.target.value)}
                  placeholder="ensiklopedia"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">Deskripsi Kategori</label>
                <textarea
                  rows={2}
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="Koleksi buku pengetahuan ilmiah dan ensiklopedia..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setIsAddCategoryOpen(false)}
                  className="px-4 py-2 bg-stone-100 dark:bg-stone-800 rounded-lg text-stone-600 dark:text-stone-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold cursor-pointer"
                >
                  Simpan Kategori
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Kupon Diskon Baru */}
      {isAddCouponOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto">
            <h3 className="text-base font-bold font-serif text-stone-900 dark:text-stone-100">
              Buat Kode Kupon Diskon Baru
            </h3>
            <form onSubmit={handleAddCoupon} className="space-y-3 text-xs">
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">
                  Kode Kupon (Uppercase) *
                </label>
                <input
                  type="text"
                  required
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  placeholder="DISKONHEMAT20"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none font-mono font-bold"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">Diskon (%) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={newCouponPercent}
                    onChange={(e) => setNewCouponPercent(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">
                    Maks. Potongan (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={newCouponMax}
                    onChange={(e) => setNewCouponMax(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">
                  Min. Belanja (Rp) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={newCouponMin}
                  onChange={(e) => setNewCouponMin(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">Deskripsi Kupon</label>
                <input
                  type="text"
                  value={newCouponDesc}
                  onChange={(e) => setNewCouponDesc(e.target.value)}
                  placeholder="Diskon 20% spesial promo akhir pekan..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setIsAddCouponOpen(false)}
                  className="px-4 py-2 bg-stone-100 dark:bg-stone-800 rounded-lg text-stone-600 dark:text-stone-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold cursor-pointer"
                >
                  Terbitkan Kupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah Banner Baru */}
      {isAddBannerOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 max-w-md w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto">
            <h3 className="text-base font-bold font-serif text-stone-900 dark:text-stone-100">
              Tambah Banner Hero Beranda
            </h3>
            <form onSubmit={handleAddBanner} className="space-y-3 text-xs">
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">Judul Banner *</label>
                <input
                  type="text"
                  required
                  value={newBannerTitle}
                  onChange={(e) => setNewBannerTitle(e.target.value)}
                  placeholder="Pesta Buku Akhir Tahun PustakaNusa"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">Subjudul / Deskripsi</label>
                <textarea
                  rows={2}
                  value={newBannerSubtitle}
                  onChange={(e) => setNewBannerSubtitle(e.target.value)}
                  placeholder="Nikmati diskon hingga 30% untuk novel pilihan..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">Tag Label</label>
                  <input
                    type="text"
                    value={newBannerTag}
                    onChange={(e) => setNewBannerTag(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">Badge Promo</label>
                  <input
                    type="text"
                    value={newBannerBadge}
                    onChange={(e) => setNewBannerBadge(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">Teks Tombol CTA</label>
                <input
                  type="text"
                  value={newBannerButtonText}
                  onChange={(e) => setNewBannerButtonText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">
                  Gambar Banner (Neon DB / URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newBannerImage}
                    onChange={(e) => setNewBannerImage(e.target.value)}
                    placeholder="/api/v1/covers/..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                  <label className="px-3 py-2 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingCover ? 'Mengunggah...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingCover}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setUploadingCover(true);
                        try {
                          const url = await BookStoreService.uploadCoverImage(file);
                          setNewBannerImage(url);
                          showToast('Gambar Disimpan di Neon DB', 'Banner berhasil diunggah ke database.', 'success');
                        } catch (err) {
                          showToast(
                            'Gagal Upload Gambar',
                            err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah.',
                            'error'
                          );
                        } finally {
                          setUploadingCover(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setIsAddBannerOpen(false)}
                  className="px-4 py-2 bg-stone-100 dark:bg-stone-800 rounded-lg text-stone-600 dark:text-stone-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold cursor-pointer"
                >
                  Simpan Banner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Add / Edit Product */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5 animate-in fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 max-w-xl w-full p-5 sm:p-6 space-y-4 max-h-[94dvh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-bold font-serif text-stone-900 dark:text-stone-100 truncate">
                {editingProduct ? 'Edit Data Judul Buku' : 'Tambah Judul Buku Baru ke Katalog'}
              </h3>
              <button
                type="button"
                onClick={() => setIsAddProductOpen(false)}
                aria-label="Tutup Modal Buku"
                className="w-9 h-9 shrink-0 flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3 text-xs">
              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">Judul Buku *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Cantik Itu Luka"
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">Kategori *</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ProductCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 cursor-pointer"
                  >
                    <option value="novel">Novel</option>
                    <option value="komik">Komik</option>
                    <option value="buku">Buku (Non-fiksi)</option>
                    <option value="majalah">Majalah</option>
                  </select>
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">
                    Jumlah Stok (Eks) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={newStock}
                    onChange={(e) => setNewStock(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">
                    Harga Jual (Rp) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">
                    Harga Coret / Asli (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newOriginalPrice}
                    onChange={(e) => setNewOriginalPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">Penulis *</label>
                  <input
                    type="text"
                    required
                    value={newAuthor}
                    onChange={(e) => setNewAuthor(e.target.value)}
                    placeholder="Eka Kurniawan"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">Penerbit *</label>
                  <input
                    type="text"
                    required
                    value={newPublisher}
                    onChange={(e) => setNewPublisher(e.target.value)}
                    placeholder="Gramedia Pustaka Utama"
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">Tahun Terbit</label>
                  <input
                    type="number"
                    value={newYear}
                    onChange={(e) => setNewYear(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">Halaman</label>
                  <input
                    type="number"
                    value={newPages}
                    onChange={(e) => setNewPages(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label className="text-stone-600 dark:text-stone-400 block mb-1">ISBN</label>
                  <input
                    type="text"
                    value={newIsbn}
                    onChange={(e) => setNewIsbn(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>

              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">
                  Sampul Cover Buku (Neon DB / URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCover}
                    onChange={(e) => setNewCover(e.target.value)}
                    placeholder="/api/v1/covers/..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                  />
                  <label className="px-3 py-2 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingCover ? 'Mengunggah...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploadingCover}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        setUploadingCover(true);
                        try {
                          const url = await BookStoreService.uploadCoverImage(file);
                          setNewCover(url);
                          showToast('Cover Disimpan di Neon DB', 'Sampul buku berhasil diunggah ke database.', 'success');
                        } catch (err) {
                          showToast(
                            'Gagal Upload Cover',
                            err instanceof Error ? err.message : 'Terjadi kesalahan saat mengunggah.',
                            'error'
                          );
                        } finally {
                          setUploadingCover(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="text-stone-600 dark:text-stone-400 block mb-1">
                  Sinopsis & Deskripsi
                </label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Tuliskan alur cerita atau ringkasan buku..."
                  className="w-full px-3 py-2 rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setIsAddProductOpen(false)}
                  className="px-4 py-2 bg-stone-100 dark:bg-stone-800 rounded-lg text-stone-600 dark:text-stone-300 font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold cursor-pointer"
                >
                  Simpan Buku
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Restock Buku Form */}
      {isRestockModalOpen && selectedBookForRestock && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5 animate-in fade-in">
          <div className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 max-w-lg w-full p-5 sm:p-6 space-y-5 shadow-2xl max-h-[94dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 truncate">
                    Form Restock & Stok Masuk
                  </h3>
                  <p className="text-[11px] text-stone-500 truncate">
                    Penerimaan buku fisik untuk dicatat ke inventaris gudang
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsRestockModalOpen(false);
                  setSelectedBookForRestock(null);
                }}
                aria-label="Tutup Form Restock"
                className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200/80 dark:border-stone-700/80 flex items-center gap-3">
              <ResilientCover
                src={selectedBookForRestock.coverImage}
                alt={selectedBookForRestock.title}
                className="w-12 h-16 rounded shadow-xs shrink-0"
                iconClassName="w-4 h-4"
              />
              <div className="flex-1 min-w-0 text-xs">
                <span className="font-bold text-stone-900 dark:text-stone-100 block truncate">
                  {selectedBookForRestock.title}
                </span>
                <span className="text-[11px] text-stone-500 block">
                  Penerbit: {selectedBookForRestock.publisher} · ISBN: {selectedBookForRestock.isbn}
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <span className="text-stone-500">Sisa Stok Sekarang:</span>
                  <strong
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      selectedBookForRestock.stock === 0
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : selectedBookForRestock.stock < 10
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {selectedBookForRestock.stock} Unit
                  </strong>
                </div>
              </div>
            </div>

            <form onSubmit={handleRestockSubmit} className="space-y-4 text-xs">
              <div>
                <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                  Jumlah Tambahan Stok (Eksemplar) *
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <input
                    type="number"
                    required
                    min={1}
                    max={1000}
                    value={restockQty}
                    onChange={(e) => setRestockQty(Math.max(1, Number(e.target.value)))}
                    className="flex-1 px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 font-bold text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
                  />
                  <div className="flex items-center gap-1.5">
                    {[10, 25, 50, 100].map((preset) => (
                      <button
                        type="button"
                        key={preset}
                        onClick={() => setRestockQty(preset)}
                        className={`flex-1 sm:flex-none px-2.5 py-2.5 rounded-xl font-bold transition-colors cursor-pointer text-xs ${
                          restockQty === preset
                            ? 'bg-amber-600 text-white'
                            : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        +{preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-2 p-2 bg-emerald-50 dark:bg-emerald-950/30 rounded-lg text-emerald-800 dark:text-emerald-300 text-[11px] flex justify-between font-medium">
                  <span>Simulasi Stok Setelah Restock:</span>
                  <strong>
                    {selectedBookForRestock.stock} + {restockQty} ={' '}
                    {selectedBookForRestock.stock + Number(restockQty)} Eksemplar
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                    Nama Distributor / Penerbit *
                  </label>
                  <input
                    type="text"
                    required
                    value={restockSupplier}
                    onChange={(e) => setRestockSupplier(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                    Nomor PO / Surat Jalan Faktur
                  </label>
                  <input
                    type="text"
                    value={restockPoNumber}
                    onChange={(e) => setRestockPoNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                    Harga Beli HPP Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={restockCostPerUnit}
                    onChange={(e) => setRestockCostPerUnit(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                    Petugas Penerima Gudang
                  </label>
                  <input
                    type="text"
                    disabled
                    value={adminName}
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-900 text-stone-500 cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="text-stone-700 dark:text-stone-300 block mb-1 font-semibold">
                  Catatan Penerimaan Barang Fisik
                </label>
                <textarea
                  rows={2}
                  value={restockNotes}
                  onChange={(e) => setRestockNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => {
                    setIsRestockModalOpen(false);
                    setSelectedBookForRestock(null);
                  }}
                  className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 font-semibold rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                >
                  <CheckCircle className="w-4 h-4" />
                  Konfirmasi & Tambah Stok
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

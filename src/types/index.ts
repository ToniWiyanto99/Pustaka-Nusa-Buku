export type ProductCategory = 'buku' | 'komik' | 'majalah' | 'novel';

export interface Product {
  id: string;
  title: string;
  slug: string;
  category: ProductCategory;
  categoryName: string;
  price: number;
  originalPrice?: number;
  discountPercent?: number;
  stock: number;
  coverImage: string;
  author: string;
  publisher: string;
  publicationYear: number;
  isbn: string;
  pages: number;
  language: string;
  description: string;
  rating: number;
  reviewCount: number;
  isBestseller?: boolean;
  isNew?: boolean;
  isPromo?: boolean;
  featured?: boolean;
  weightGrams?: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  productId: string;
  productTitle: string;
  coverImage: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  province?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  userName: string;
  userEmail: string;
  items: OrderItem[];
  totalAmount: number;
  discountAmount: number;
  shippingFee: number;
  finalAmount: number;
  status: OrderStatus;
  shippingAddress: ShippingAddress;
  courier: string;
  courierService: string;
  paymentMethod: string;
  paymentStatus: 'unpaid' | 'paid' | 'refunded';
  paidAt?: string;
  trackingNumber?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment: string;
  createdAt: string;
  status: 'approved' | 'pending';
}

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: 'admin' | 'user';
  status?: 'active' | 'suspended';
  avatar?: string;
  phone?: string;
  address?: ShippingAddress;
  createdAt: string;
  lastLogin?: string;
}

export interface Coupon {
  code: string;
  description: string;
  discountPercent: number;
  maxDiscount: number;
  minSpend: number;
  active: boolean;
}

export interface PromoBanner {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  badge: string;
  image: string;
  buttonText: string;
  categoryFilter?: ProductCategory;
  active: boolean;
}

export interface CategoryInfo {
  id: ProductCategory;
  name: string;
  description: string;
  count: number;
  color: string;
  thumbnail?: string;
}

export interface RestockLog {
  id: string;
  productId: string;
  productTitle: string;
  coverImage: string;
  quantityAdded: number;
  previousStock: number;
  newStock: number;
  supplier?: string;
  poNumber?: string;
  costPerUnit?: number;
  notes?: string;
  adminName: string;
  createdAt: string;
}

export interface ShippingRateCalculation {
  courierId: string;
  courierName: string;
  serviceName: string;
  description: string;
  estimatedDays: string;
  baseRatePerKg: number;
  totalFee: number;
  insuranceFee?: number;
}

export interface AdminActivityLog {
  id: string;
  adminName: string;
  category: 'produk' | 'stok' | 'pesanan' | 'pembayaran' | 'akun' | 'promo' | 'sistem';
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  warehouseOrigin: string;
  freeShippingThreshold: number;
  codFee: number;
  supportEmail: string;
  supportPhone: string;
}



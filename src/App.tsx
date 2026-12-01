/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider, useToast } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { BookStoreService } from './services/store';
import { Product, ProductCategory, Order } from './types';

// Components
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HeroBanner } from './components/home/HeroBanner';
import { CategoryStrip } from './components/home/CategoryStrip';
import { HomeSections } from './components/home/HomeSections';
import { CatalogView } from './components/catalog/CatalogView';
import { ProductDetailModal } from './components/product/ProductDetailModal';
import { CartDrawer } from './components/cart/CartDrawer';
import { WishlistDrawer } from './components/wishlist/WishlistDrawer';
import { CheckoutModal } from './components/checkout/CheckoutModal';
import { AuthModal } from './components/auth/AuthModal';
import { UserDashboard } from './components/dashboard/UserDashboard';
import { AdminDashboard, AdminTab } from './components/dashboard/AdminDashboard';
import { ApiDocsModal } from './components/docs/ApiDocsModal';
import { InfoModal, InfoModalType } from './components/common/InfoModal';

type MainView = 'home' | 'catalog' | 'user-dashboard' | 'admin-dashboard';

function MainAppContent() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  // Navigation State
  const [currentView, setCurrentView] = useState<MainView>(() =>
    isAdmin ? 'admin-dashboard' : 'home'
  );
  const [catalogCategory, setCatalogCategory] = useState<ProductCategory | 'all' | 'promo'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [userDashboardTab, setUserDashboardTab] = useState<'orders' | 'profile' | 'wishlist' | 'recommended'>('orders');
  const [adminTab, setAdminTab] = useState<AdminTab>('stats');
  const [adminFocusProductId, setAdminFocusProductId] = useState<string | null>(null);
  const [storeTick, setStoreTick] = useState(0);

  // Modals & Drawers State
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register'>('login');
  const [isApiDocsOpen, setIsApiDocsOpen] = useState(false);
  const [infoModalType, setInfoModalType] = useState<InfoModalType | null>(null);

  const triggerStoreRefresh = () => setStoreTick((t) => t + 1);

  // Keep Admin locked inside Admin Panel, and return to Home upon logout
  useEffect(() => {
    if (isAdmin) {
      setIsCartOpen(false);
      setIsWishlistOpen(false);
      setIsCheckoutOpen(false);
      setSelectedProduct(null);
      setPendingCheckoutAfterAuth(false);
      setCurrentView('admin-dashboard');
    } else if (currentView === 'admin-dashboard') {
      setCurrentView('home');
    }
  }, [isAdmin]);

  // Products and Data from Live Neon DB Service (re-read when storeTick changes)
  const products = useMemo(() => BookStoreService.getProducts(), [storeTick]);
  const categories = useMemo(() => BookStoreService.getCategories(), [storeTick]);
  const banners = useMemo(() => BookStoreService.getBanners(), [storeTick]);

  // Navigation Handlers
  const handleNavigateHome = () => {
    if (isAdmin) {
      handleOpenAdminDashboard('stats');
      return;
    }
    setCurrentView('home');
    setSearchQuery('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateCatalog = (cat: ProductCategory | 'all' | 'promo' = 'all') => {
    if (isAdmin) {
      handleOpenAdminDashboard('products');
      return;
    }
    setCatalogCategory(cat);
    setCurrentView('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = (q: string) => {
    if (isAdmin) {
      handleOpenAdminDashboard('products');
      return;
    }
    setSearchQuery(q);
    setCatalogCategory('all');
    setCurrentView('catalog');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenUserDashboard = () => {
    if (isAdmin) {
      handleOpenAdminDashboard();
      return;
    }
    setUserDashboardTab('profile');
    setCurrentView('user-dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOrders = () => {
    if (isAdmin) {
      handleOpenAdminDashboard();
      return;
    }
    setUserDashboardTab('orders');
    setCurrentView('user-dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAdminDashboard = (targetTab: AdminTab = 'stats') => {
    setAdminTab(targetTab);
    setCurrentView('admin-dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleStartCheckout = () => {
    if (isAdmin) {
      showToast(
        'Akses Pembelian Dibatasi',
        'Akun Administrator adalah pengelola sistem dan tidak dapat melakukan transaksi checkout.',
        'error'
      );
      return;
    }
    if (!isAuthenticated || !user) {
      setPendingCheckoutAfterAuth(true);
      showToast(
        'Login Diperlukan untuk Checkout',
        'Silakan masuk atau daftar akun terlebih dahulu sebelum melakukan checkout.',
        'info'
      );
      handleOpenAuth('login');
      return;
    }
    setIsCheckoutOpen(true);
  };

  const handleOrderSuccess = (_order: Order) => {
    triggerStoreRefresh();
  };

  const handleOpenAdminManageProduct = (product: Product) => {
    setSelectedProduct(null);
    setAdminFocusProductId(product.id);
    setAdminTab('products');
    setCurrentView('admin-dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100 transition-colors duration-200">
      {/* Top Navbar */}
      <Navbar
        currentView={currentView}
        currentCategory={catalogCategory}
        activeAdminTab={adminTab}
        onSelectAdminTab={(tab) => handleOpenAdminDashboard(tab)}
        onNavigateHome={handleNavigateHome}
        onNavigateCatalog={handleNavigateCatalog}
        onOpenUserDashboard={handleOpenUserDashboard}
        onOpenAdminDashboard={() => handleOpenAdminDashboard('stats')}
        onOpenOrders={handleOpenOrders}
        onOpenAuth={handleOpenAuth}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenApiDocs={() => setIsApiDocsOpen(true)}
        onSearchSubmit={handleSearchSubmit}
      />

      {/* Main Body View */}
      <main className="flex-1">
        {!BookStoreService.isDatabaseConnected() && products.length === 0 ? (
          <div className="max-w-xl mx-auto px-4 py-16 sm:py-24 text-center">
            <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 shadow-sm space-y-4">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center font-serif font-bold text-lg">
                PN
              </div>
              <h1 className="text-xl font-bold font-serif text-stone-900 dark:text-stone-100">
                Hubungkan Database Neon PostgreSQL
              </h1>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Aplikasi berjalan sebagai layanan live tanpa data lokal browser. Pasang environment variable{' '}
                <code className="px-1.5 py-0.5 rounded bg-stone-100 dark:bg-stone-800 font-mono text-xs">
                  DATABASE_URL
                </code>{' '}
                dari Neon DB di pengaturan Secrets / Vercel Environment Variables lalu Redeploy agar seluruh tabel dan koleksi buku otomatis dimuat.
              </p>
              {BookStoreService.getDatabaseError() && (
                <div className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl px-3.5 py-2.5 font-mono break-words">
                  {BookStoreService.getDatabaseError()}
                </div>
              )}
              <button
                onClick={async () => {
                  const ok = await BookStoreService.syncWithNeonDatabase(true);
                  if (ok) {
                    triggerStoreRefresh();
                  } else {
                    showToast(
                      'Belum Terhubung ke Neon DB',
                      BookStoreService.getDatabaseError() || 'Pastikan environment variable DATABASE_URL sudah terpasang.',
                      'error'
                    );
                  }
                }}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Coba Hubungkan Ulang
              </button>
            </div>
          </div>
        ) : isAdmin ? (
          <AdminDashboard
            initialTab={adminTab}
            focusedProductId={adminFocusProductId}
            onTabChange={setAdminTab}
            onOpenAuth={() => handleOpenAuth('login')}
            onNavigateHome={handleNavigateHome}
            onStoreChanged={triggerStoreRefresh}
          />
        ) : (
          <>
            {currentView === 'home' && (
              <div className="max-w-7xl mx-auto px-4 sm:px-6">
                <HeroBanner
                  banners={banners}
                  onExploreClick={() => handleNavigateCatalog('all')}
                  onCategoryClick={(cat) => handleNavigateCatalog(cat)}
                />

                <CategoryStrip
                  categories={categories}
                  onSelectCategory={(cat) => handleNavigateCatalog(cat)}
                />

                <HomeSections
                  products={products}
                  onSelectProduct={(p) => setSelectedProduct(p)}
                  onNavigateCatalog={handleNavigateCatalog}
                />
              </div>
            )}

            {currentView === 'catalog' && (
              <CatalogView
                products={products}
                initialCategory={catalogCategory}
                searchQuery={searchQuery}
                onSelectProduct={(p) => setSelectedProduct(p)}
              />
            )}

            {currentView === 'user-dashboard' && (
              <UserDashboard
                initialTab={userDashboardTab}
                onSelectProduct={(p) => setSelectedProduct(p)}
                onOpenCart={() => setIsCartOpen(true)}
                onOpenAuth={handleOpenAuth}
                onNavigateCatalog={() => handleNavigateCatalog('all')}
                onOpenAdminDashboard={() => handleOpenAdminDashboard('stats')}
              />
            )}

            {currentView === 'admin-dashboard' && (
              <AdminDashboard
                initialTab={adminTab}
                focusedProductId={adminFocusProductId}
                onTabChange={setAdminTab}
                onOpenAuth={() => handleOpenAuth('login')}
                onNavigateHome={handleNavigateHome}
                onStoreChanged={triggerStoreRefresh}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <Footer
        onNavigateCatalog={handleNavigateCatalog}
        onOpenApiDocs={() => setIsApiDocsOpen(true)}
        onOpenInfoModal={(type) => setInfoModalType(type)}
      />

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onOpenCheckoutDirect={handleStartCheckout}
        onOpenAdminManage={handleOpenAdminManageProduct}
        onStoreChanged={triggerStoreRefresh}
      />

      {/* Cart Drawer */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onOpenCheckout={handleStartCheckout}
      />

      {/* Wishlist Drawer */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        onSelectProduct={(p) => setSelectedProduct(p)}
        onNavigateCatalog={() => {
          setIsWishlistOpen(false);
          handleNavigateCatalog('all');
        }}
      />

      {/* Checkout Modal */}
      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOrderSuccess={handleOrderSuccess}
        onViewOrderHistory={handleOpenOrders}
        onOpenAuth={(mode = 'login') => {
          setIsCheckoutOpen(false);
          setPendingCheckoutAfterAuth(true);
          handleOpenAuth(mode);
        }}
      />

      {/* Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => {
          setIsAuthModalOpen(false);
          setPendingCheckoutAfterAuth(false);
        }}
        initialMode={authModalMode}
        onLoginSuccess={(role) => {
          triggerStoreRefresh();
          if (role === 'admin') {
            setIsCartOpen(false);
            setIsWishlistOpen(false);
            setIsCheckoutOpen(false);
            setSelectedProduct(null);
            setPendingCheckoutAfterAuth(false);
            setAdminTab('stats');
            setCurrentView('admin-dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
          }
          if (pendingCheckoutAfterAuth) {
            setPendingCheckoutAfterAuth(false);
            setIsCheckoutOpen(true);
          }
        }}
      />

      {/* API & Docker Architecture Documentation Modal */}
      <ApiDocsModal
        isOpen={isApiDocsOpen}
        onClose={() => setIsApiDocsOpen(false)}
      />

      {/* Informative Footer Links Modal */}
      <InfoModal
        type={infoModalType}
        onClose={() => setInfoModalType(null)}
      />
    </div>
  );
}

export default function App() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    BookStoreService.syncWithNeonDatabase().finally(() => {
      setIsReady(true);
    });
  }, []);

  if (!isReady) {
    return (
      <ThemeProvider>
        <div className="min-h-screen flex items-center justify-center bg-stone-50 dark:bg-stone-950 text-stone-700 dark:text-stone-300">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white font-serif font-bold flex items-center justify-center animate-pulse">
              PN
            </div>
            <p className="text-sm font-medium">Memuat PustakaNusa dari database...</p>
          </div>
        </div>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <MainAppContent />
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

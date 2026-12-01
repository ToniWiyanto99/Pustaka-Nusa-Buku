import React, { useState } from 'react';
import {
  Search,
  ShoppingBag,
  Heart,
  Sun,
  Moon,
  User as UserIcon,
  Shield,
  Code2,
  Menu,
  X,
  LogOut,
  Tag,
  Package,
  TrendingUp,
  CreditCard,
  Users,
  RotateCcw,
  Settings,
  LogIn
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useTheme } from '../../context/ThemeContext';
import { ProductCategory } from '../../types';
import { AdminTab } from '../dashboard/AdminDashboard';

interface NavbarProps {
  currentView: string;
  currentCategory: ProductCategory | 'all' | 'promo';
  activeAdminTab?: AdminTab;
  onSelectAdminTab?: (tab: AdminTab) => void;
  onNavigateHome: () => void;
  onNavigateCatalog: (category?: ProductCategory | 'all' | 'promo') => void;
  onOpenUserDashboard: () => void;
  onOpenAdminDashboard: () => void;
  onOpenOrders?: () => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenCart: () => void;
  onOpenWishlist: () => void;
  onOpenApiDocs: () => void;
  onSearchSubmit: (q: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  currentCategory,
  activeAdminTab = 'stats',
  onSelectAdminTab,
  onNavigateHome,
  onNavigateCatalog,
  onOpenUserDashboard,
  onOpenAdminDashboard,
  onOpenOrders,
  onOpenAuth,
  onOpenCart,
  onOpenWishlist,
  onOpenApiDocs,
  onSearchSubmit
}) => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const { wishlistIds } = useWishlist();
  const { theme, toggleTheme } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      onSearchSubmit(searchQuery.trim());
      setIsSearchOpen(false);
    }
  };

  const isNavActive = (cat: ProductCategory | 'all' | 'promo') => {
    return currentView === 'catalog' && currentCategory === cat;
  };

  const handleAdminTabClick = (tab: AdminTab) => {
    if (onSelectAdminTab) {
      onSelectAdminTab(tab);
    } else {
      onOpenAdminDashboard();
    }
  };

  const adminNavItems: { id: AdminTab; label: string; mobileLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'stats', label: 'Keuangan', mobileLabel: 'Ringkasan & Grafik Keuangan', icon: TrendingUp },
    { id: 'payments', label: 'Pembayaran', mobileLabel: 'Data Pembayaran', icon: CreditCard },
    { id: 'products', label: 'Buku', mobileLabel: 'Kelola Buku', icon: Package },
    { id: 'restock', label: 'Restock', mobileLabel: 'Restock Stok Buku', icon: RotateCcw },
    { id: 'orders', label: 'Pesanan', mobileLabel: 'Pesanan & Resi', icon: ShoppingBag },
    { id: 'users', label: 'Akun', mobileLabel: 'Kelola Akun & RBAC', icon: Users },
    { id: 'settings', label: 'Pengaturan', mobileLabel: 'Log Aktivitas & Pengaturan', icon: Settings }
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-stone-900/95 backdrop-blur-md border-b border-stone-200/80 dark:border-stone-800 transition-colors">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Brand Zone */}
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0 min-w-0">
          <button
            onClick={() => {
              setIsMobileMenuOpen(!isMobileMenuOpen);
              setIsProfileDropdownOpen(false);
            }}
            className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer transition-colors"
            aria-label="Toggle Menu"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <button
            onClick={isAdmin ? onOpenAdminDashboard : onNavigateHome}
            className="text-lg sm:text-xl font-bold font-serif tracking-tight text-stone-950 dark:text-stone-50 flex items-center gap-2 group cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="w-7 h-7 rounded-lg bg-amber-600 flex items-center justify-center text-white text-xs font-bold font-sans shadow-sm group-hover:scale-105 transition-transform shrink-0">
              PN
            </span>
            <span>PustakaNusa</span>
            {isAdmin && (
              <span className="hidden xl:inline-flex items-center gap-1 text-[10px] font-sans font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                <Shield className="w-3 h-3" /> Admin
              </span>
            )}
          </button>
        </div>

        {/* Zone 2: Navigation Links (Desktop lg+) */}
        {isAdmin ? (
          <nav className="hidden lg:flex items-center gap-3 xl:gap-5 text-xs font-semibold text-stone-600 dark:text-stone-300">
            {adminNavItems.map((item) => {
              const IconComp = item.icon;
              const isActive = activeAdminTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleAdminTabClick(item.id)}
                  className={`relative py-1 cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-amber-700 dark:text-amber-400 font-bold'
                      : 'hover:text-amber-600 dark:hover:text-amber-400'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-amber-600 dark:bg-amber-400" />
                  )}
                </button>
              );
            })}
          </nav>
        ) : (
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-xs font-semibold text-stone-600 dark:text-stone-300">
            {[
              { key: 'home', label: 'Beranda', action: onNavigateHome, active: currentView === 'home' },
              { key: 'all', label: 'Katalog', action: () => onNavigateCatalog('all'), active: isNavActive('all') },
              { key: 'novel', label: 'Novel', action: () => onNavigateCatalog('novel'), active: isNavActive('novel') },
              { key: 'komik', label: 'Komik', action: () => onNavigateCatalog('komik'), active: isNavActive('komik') },
              { key: 'buku', label: 'Non-Fiksi', action: () => onNavigateCatalog('buku'), active: isNavActive('buku') },
              { key: 'majalah', label: 'Majalah', action: () => onNavigateCatalog('majalah'), active: isNavActive('majalah') }
            ].map((nav) => (
              <button
                key={nav.key}
                onClick={nav.action}
                className={`relative py-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  nav.active
                    ? 'text-amber-700 dark:text-amber-400 font-bold'
                    : 'hover:text-amber-600 dark:hover:text-amber-400'
                }`}
              >
                {nav.label}
                {nav.active && (
                  <span className="absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-amber-600 dark:bg-amber-400" />
                )}
              </button>
            ))}

            <button
              onClick={() => onNavigateCatalog('promo')}
              className={`cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 py-1 transition-colors ${
                isNavActive('promo')
                  ? 'text-rose-600 dark:text-rose-400 font-bold underline underline-offset-4'
                  : 'text-rose-600 dark:text-rose-400 hover:underline underline-offset-4'
              }`}
            >
              <Tag className="w-3 h-3 shrink-0" />
              <span>Promo</span>
            </button>
          </nav>
        )}

        {/* Zone 3: Primary Actions & Utility Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Search Input Trigger */}
          {!isAdmin && (
            <div className="relative flex items-center">
              {isSearchOpen && (
                <form onSubmit={handleSearch} className="hidden md:flex items-center">
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari buku, komik, ISBN..."
                    className="w-48 xl:w-56 text-xs px-3 py-1.5 rounded-lg border border-amber-500 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setIsSearchOpen(false)}
                    className="p-1.5 text-stone-400 hover:text-stone-600 cursor-pointer"
                    aria-label="Tutup Pencarian"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>
              )}
              {(!isSearchOpen || true) && (
                <button
                  onClick={() => setIsSearchOpen((prev) => !prev)}
                  className={`${
                    isSearchOpen ? 'md:hidden' : ''
                  } min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer`}
                  aria-label="Cari Buku"
                  title="Cari Buku"
                >
                  <Search className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {/* Golang API & Docker Docs Button (Desktop sm+) */}
          <button
            onClick={onOpenApiDocs}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-[11px] font-semibold text-stone-700 dark:text-stone-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Dokumentasi REST API & Docker"
          >
            <Code2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="hidden xl:inline">API & Docker</span>
          </button>

          {/* Dark / Light Mode Toggle */}
          <button
            onClick={toggleTheme}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
            title={theme === 'dark' ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
            aria-label="Toggle Dark Mode"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-stone-700" />
            )}
          </button>

          {/* Buyer-only Utility Icons */}
          {!isAdmin && (
            <>
              <button
                onClick={onOpenWishlist}
                className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                aria-label="Wishlist"
                title="Daftar Impian"
              >
                <Heart className={`w-4 h-4 ${wishlistIds.length > 0 ? 'text-rose-500 fill-rose-500' : ''}`} />
                {wishlistIds.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                    {wishlistIds.length}
                  </span>
                )}
              </button>

              <button
                onClick={onOpenCart}
                className="relative min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                aria-label="Keranjang Belanja"
                title="Keranjang Belanja"
              >
                <ShoppingBag className="w-4 h-4" />
                {totalItems > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-amber-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                    {totalItems}
                  </span>
                )}
              </button>

              <button
                onClick={onOpenOrders || onOpenUserDashboard}
                className="hidden sm:flex min-w-[40px] min-h-[40px] items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
                aria-label="Riwayat Pemesanan"
                title="Riwayat Pemesanan & Lacak Resi"
              >
                <Package className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              </button>
            </>
          )}

          {/* User Profile / Auth Action */}
          {isAuthenticated && user ? (
            <div className="relative">
              <button
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer min-h-[40px]"
                aria-label="Menu Akun"
              >
                <img
                  src={user.avatar || 'https://images.unsplash.com/photo-1535713875002?w=150'}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className={`w-7 h-7 rounded-full object-cover border shrink-0 ${
                    isAdmin ? 'border-amber-500 ring-2 ring-amber-500/30' : 'border-amber-500/40'
                  }`}
                />
                <div className="hidden xl:flex flex-col items-start leading-tight">
                  <span className="text-xs font-semibold text-stone-800 dark:text-stone-200 max-w-[90px] truncate">
                    {user.name.split(' ')[0]}
                  </span>
                  {isAdmin && (
                    <span className="text-[9px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      Admin
                    </span>
                  )}
                </div>
              </button>

              {/* Profile Dropdown */}
              {isProfileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-stone-900 rounded-xl shadow-xl border border-stone-200 dark:border-stone-800 py-1.5 z-50 text-xs">
                  <div className="px-3 py-2 border-b border-stone-100 dark:border-stone-800">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-stone-900 dark:text-stone-100 truncate">{user.name}</p>
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0 ${
                          isAdmin
                            ? 'bg-amber-600 text-white'
                            : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300'
                        }`}
                      >
                        {user.role}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-400 truncate mt-0.5">{user.email}</p>
                  </div>

                  {isAdmin ? (
                    <button
                      onClick={() => {
                        setIsProfileDropdownOpen(false);
                        handleAdminTabClick('stats');
                      }}
                      className="w-full text-left px-3 py-2.5 text-amber-700 dark:text-amber-400 font-bold hover:bg-amber-50/70 dark:hover:bg-amber-950/30 flex items-center gap-2 cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5 shrink-0" />
                      Pusat Kontrol Administrator
                    </button>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setIsProfileDropdownOpen(false);
                          if (onOpenOrders) onOpenOrders();
                          else onOpenUserDashboard();
                        }}
                        className="w-full text-left px-3 py-2.5 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-2 cursor-pointer font-semibold"
                      >
                        <Package className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        Riwayat Pemesanan & Resi
                      </button>

                      <button
                        onClick={() => {
                          setIsProfileDropdownOpen(false);
                          onOpenUserDashboard();
                        }}
                        className="w-full text-left px-3 py-2.5 text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center gap-2 cursor-pointer"
                      >
                        <UserIcon className="w-3.5 h-3.5 shrink-0" />
                        Profil & Alamat Saya
                      </button>
                    </>
                  )}

                  <div className="border-t border-stone-100 dark:border-stone-800 my-1" />

                  <button
                    onClick={() => {
                      setIsProfileDropdownOpen(false);
                      logout();
                    }}
                    className="w-full text-left px-3 py-2.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer font-medium"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    Keluar Akun
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => onOpenAuth('login')}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5 sm:hidden" />
                <span>Masuk</span>
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="hidden sm:inline-flex px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-amber-600 dark:hover:bg-amber-500 text-white text-xs font-semibold transition-colors shadow-sm cursor-pointer whitespace-nowrap"
              >
                Daftar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Mobile/Tablet Search Bar Row */}
      {!isAdmin && isSearchOpen && (
        <div className="md:hidden border-t border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900 px-3 py-2.5">
          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul buku, penulis, komik, ISBN..."
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-amber-500 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              Cari
            </button>
            <button
              type="button"
              onClick={() => setIsSearchOpen(false)}
              className="p-2 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 cursor-pointer"
              aria-label="Tutup Pencarian"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile & Tablet Drawer Navigation */}
      {isMobileMenuOpen && (
        <div className="lg:hidden border-t border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 px-4 py-3 space-y-1 text-xs font-semibold max-h-[80dvh] overflow-y-auto">
          {isAdmin ? (
            <>
              <div className="px-2 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5" />
                Navigasi Panel Administrator
              </div>
              {adminNavItems.map((item) => {
                const IconComp = item.icon;
                const isActive = activeAdminTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      handleAdminTabClick(item.id);
                    }}
                    className={`flex items-center gap-2.5 w-full text-left px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 font-bold'
                        : 'text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800'
                    }`}
                  >
                    <IconComp className="w-4 h-4 shrink-0" />
                    <span>{item.mobileLabel}</span>
                  </button>
                );
              })}
            </>
          ) : (
            <>
              {[
                { label: 'Beranda', action: onNavigateHome },
                { label: 'Katalog Lengkap', action: () => onNavigateCatalog('all') },
                { label: 'Novel Sastra', action: () => onNavigateCatalog('novel') },
                { label: 'Komik & Manga', action: () => onNavigateCatalog('komik') },
                { label: 'Buku Non-Fiksi', action: () => onNavigateCatalog('buku') },
                { label: 'Majalah Berkala', action: () => onNavigateCatalog('majalah') }
              ].map((link) => (
                <button
                  key={link.label}
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    link.action();
                  }}
                  className="block w-full text-left px-3 py-2.5 rounded-xl text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                >
                  {link.label}
                </button>
              ))}

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onNavigateCatalog('promo');
                }}
                className="flex items-center gap-2 w-full text-left px-3 py-2.5 rounded-xl text-rose-600 dark:text-rose-400 font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <Tag className="w-4 h-4" />
                Promo Diskon Spesial
              </button>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (onOpenOrders) onOpenOrders();
                  else onOpenUserDashboard();
                }}
                className="flex items-center gap-2 w-full text-left px-3 py-2.5 rounded-xl text-amber-700 dark:text-amber-400 font-bold hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
              >
                <Package className="w-4 h-4" />
                Riwayat Pemesanan & Lacak Resi
              </button>

              {!isAuthenticated && (
                <div className="pt-2 flex gap-2">
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onOpenAuth('login');
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200 font-semibold cursor-pointer"
                  >
                    Masuk
                  </button>
                  <button
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onOpenAuth('register');
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-amber-600 text-white font-semibold cursor-pointer"
                  >
                    Daftar Akun
                  </button>
                </div>
              )}
            </>
          )}

          <div className="pt-2 mt-2 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between px-2">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                onOpenApiDocs();
              }}
              className="py-2 text-amber-700 dark:text-amber-400 font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Code2 className="w-4 h-4" />
              <span>Dokumentasi API & Docker</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

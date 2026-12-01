import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  SlidersHorizontal,
  BookOpen,
  RotateCcw,
  Tag,
  Star,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { Product, ProductCategory } from '../../types';
import { ProductCard } from '../common/ProductCard';
import { formatRupiah } from '../../services/store';

interface CatalogViewProps {
  products: Product[];
  initialCategory?: ProductCategory | 'all' | 'promo';
  searchQuery?: string;
  onSelectProduct: (p: Product) => void;
}

export const CatalogView: React.FC<CatalogViewProps> = ({
  products,
  initialCategory = 'all',
  searchQuery: externalSearch = '',
  onSelectProduct
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all' | 'promo'>(initialCategory);
  const [search, setSearch] = useState(externalSearch);
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'rating' | 'bestseller'>('newest');
  const [maxPrice, setMaxPrice] = useState<number>(150000);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState<boolean>(false);
  const itemsPerPage = 8;

  useEffect(() => {
    setSelectedCategory(initialCategory);
    setCurrentPage(1);
  }, [initialCategory]);

  useEffect(() => {
    setSearch(externalSearch);
    setCurrentPage(1);
  }, [externalSearch]);

  const categories = [
    { id: 'all', label: 'Semua Koleksi' },
    { id: 'novel', label: 'Novel' },
    { id: 'komik', label: 'Komik & Manga' },
    { id: 'buku', label: 'Buku Non-Fiksi' },
    { id: 'majalah', label: 'Majalah' },
    { id: 'promo', label: 'Promo Diskon' }
  ];

  const activeFilterCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (maxPrice < 150000 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedCategory === 'promo') {
          if (!p.discountPercent || p.discountPercent <= 0) return false;
        } else if (selectedCategory !== 'all' && p.category !== selectedCategory) {
          return false;
        }

        if (search.trim()) {
          const q = search.toLowerCase();
          const matchTitle = p.title.toLowerCase().includes(q);
          const matchAuthor = p.author.toLowerCase().includes(q);
          const matchPublisher = p.publisher.toLowerCase().includes(q);
          const matchIsbn = p.isbn.toLowerCase().includes(q);
          const matchCategory = p.categoryName.toLowerCase().includes(q);
          if (!matchTitle && !matchAuthor && !matchPublisher && !matchIsbn && !matchCategory) {
            return false;
          }
        }

        if (p.price > maxPrice) return false;
        if (p.rating < minRating) return false;
        if (inStockOnly && p.stock <= 0) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') return a.price - b.price;
        if (sortBy === 'price_desc') return b.price - a.price;
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'bestseller') return (b.reviewCount || 0) - (a.reviewCount || 0);
        return b.publicationYear - a.publicationYear;
      });
  }, [products, selectedCategory, search, maxPrice, minRating, inStockOnly, sortBy]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage) || 1;
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleResetFilters = () => {
    setSelectedCategory('all');
    setSearch('');
    setMaxPrice(150000);
    setMinRating(0);
    setInStockOnly(false);
    setSortBy('newest');
    setCurrentPage(1);
  };

  const getCategoryTitle = () => {
    switch (selectedCategory) {
      case 'buku':
        return 'Koleksi Buku Non-Fiksi & Pengembangan Diri';
      case 'komik':
        return 'Koleksi Komik & Manga Populer';
      case 'majalah':
        return 'Koleksi Majalah & Jurnal Berkala';
      case 'novel':
        return 'Koleksi Novel & Mahakarya Sastra';
      case 'promo':
        return 'Koleksi Buku Promo & Diskon Spesial';
      default:
        return 'Katalog Lengkap PustakaNusa';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-5 sm:py-8">
      {/* Top Header & Fast Category Tabs */}
      <div className="mb-5 sm:mb-6 space-y-3 sm:space-y-4">
        <div>
          <h1 className="text-xl sm:text-3xl font-bold font-serif text-stone-900 dark:text-stone-100 text-balance">
            {getCategoryTitle()}
          </h1>
          <p className="text-xs text-stone-500 mt-1 tabular-nums">
            Menampilkan {filteredProducts.length} judul terverifikasi siap kirim dengan garansi 100% original.
          </p>
        </div>

        {/* Quick Horizontal Category Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setSelectedCategory(c.id as ProductCategory | 'all' | 'promo');
                setCurrentPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all flex items-center gap-1.5 cursor-pointer ${
                selectedCategory === c.id
                  ? 'bg-stone-900 text-white dark:bg-amber-600 dark:text-white shadow-sm'
                  : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-800 hover:border-amber-600/50'
              }`}
            >
              {c.id === 'promo' && <Tag className="w-3.5 h-3.5 text-rose-500" />}
              <span>{c.label}</span>
              <span className="text-[10px] opacity-70 tabular-nums">
                (
                {c.id === 'all'
                  ? products.length
                  : c.id === 'promo'
                  ? products.filter((p) => p.discountPercent && p.discountPercent > 0).length
                  : products.filter((p) => p.category === c.id).length}
                )
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Mobile Collapsible Filter Toggle */}
      <div className="lg:hidden mb-4">
        <button
          type="button"
          onClick={() => setIsMobileFilterOpen((prev) => !prev)}
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 text-xs font-bold text-stone-800 dark:text-stone-100 shadow-xs cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-amber-600" />
            <span>Filter Harga, Rating & Kategori</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-bold tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </span>
          {isMobileFilterOpen ? (
            <ChevronUp className="w-4 h-4 text-stone-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-stone-500" />
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 lg:gap-8 items-start">
        {/* Left Sidebar: Filters (Collapsible on mobile, sticky on lg+) */}
        <aside
          className={`${
            isMobileFilterOpen ? 'block' : 'hidden'
          } lg:block lg:col-span-1 lg:sticky lg:top-20 space-y-6`}
        >
          <div className="p-4 sm:p-5 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />
                Filter Pencarian
              </span>
              <button
                onClick={handleResetFilters}
                className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            {/* Category Filter in Sidebar */}
            <div>
              <label className="text-xs font-semibold text-stone-800 dark:text-stone-200 block mb-2">
                Pilih Kategori
              </label>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-1 text-xs">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setSelectedCategory(c.id as ProductCategory | 'all' | 'promo');
                      setCurrentPage(1);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg font-medium transition-colors flex items-center justify-between cursor-pointer ${
                      selectedCategory === c.id
                        ? 'bg-amber-600 text-white font-semibold'
                        : 'text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800'
                    }`}
                  >
                    <span className="truncate">{c.label}</span>
                    <span className="text-[11px] opacity-75 tabular-nums ml-1 shrink-0">
                      {c.id === 'all'
                        ? products.length
                        : c.id === 'promo'
                        ? products.filter((p) => p.discountPercent && p.discountPercent > 0).length
                        : products.filter((p) => p.category === c.id).length}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range Slider */}
            <div>
              <div className="flex justify-between items-center text-xs font-semibold text-stone-800 dark:text-stone-200 mb-2">
                <span>Harga Maksimum</span>
                <span className="text-amber-700 dark:text-amber-400 tabular-nums font-bold">
                  {formatRupiah(maxPrice)}
                </span>
              </div>
              <input
                type="range"
                min={40000}
                max={150000}
                step={5000}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="w-full accent-amber-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-stone-400 mt-1 tabular-nums">
                <span>Rp 40.000</span>
                <span>Rp 150.000</span>
              </div>
            </div>

            {/* Minimum Rating */}
            <div>
              <label className="text-xs font-semibold text-stone-800 dark:text-stone-200 block mb-2">
                Rating Pembaca
              </label>
              <div className="space-y-2 text-xs">
                {[0, 4.5, 4.8].map((rt) => (
                  <label key={rt} className="flex items-center gap-2 cursor-pointer text-stone-600 dark:text-stone-400">
                    <input
                      type="radio"
                      name="rating"
                      checked={minRating === rt}
                      onChange={() => {
                        setMinRating(rt);
                        setCurrentPage(1);
                      }}
                      className="text-amber-600 focus:ring-amber-500 cursor-pointer"
                    />
                    {rt === 0 ? (
                      <span>Semua Rating</span>
                    ) : (
                      <span className="inline-flex items-center gap-1">
                        <span className="tabular-nums font-medium">{rt}</span>
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>ke atas</span>
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            {/* In Stock Only Checkbox */}
            <div className="pt-3 border-t border-stone-100 dark:border-stone-800">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-stone-700 dark:text-stone-300">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => {
                    setInStockOnly(e.target.checked);
                    setCurrentPage(1);
                  }}
                  className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                />
                <span>Hanya Tampilkan Stok Tersedia</span>
              </label>
            </div>
          </div>
        </aside>

        {/* Right Section: Product Grid */}
        <section className="lg:col-span-3 space-y-5">
          {/* Top Controls: Search Bar & Sorting */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 sm:p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari judul buku, penulis, ISBN..."
                className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center gap-2 justify-between sm:justify-end text-xs">
              <span className="text-stone-500 whitespace-nowrap">Urutan:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'newest' | 'price_asc' | 'price_desc' | 'rating' | 'bestseller')}
                className="flex-1 sm:flex-initial px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none font-medium cursor-pointer"
              >
                <option value="newest">Terbaru Rilis (2024)</option>
                <option value="bestseller">Paling Laris (Terpopuler)</option>
                <option value="rating">Rating Tertinggi</option>
                <option value="price_asc">Harga Terendah</option>
                <option value="price_desc">Harga Tertinggi</option>
              </select>
            </div>
          </div>

          {/* Product Grid or Rich Empty State */}
          {paginatedProducts.length === 0 ? (
            <div className="p-8 sm:p-14 text-center bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-4">
              <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                <BookOpen className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-bold text-stone-900 dark:text-stone-100">
                  Tidak Ada Buku yang Cocok
                </h3>
                <p className="text-xs text-stone-500 max-w-md mx-auto leading-relaxed">
                  {search
                    ? `Tidak ditemukan buku dengan kata kunci "${search}". Coba periksa ejaan atau cari judul lain.`
                    : 'Tidak ada buku yang sesuai dengan filter harga atau ketersediaan stok yang Anda pilih.'}
                </p>
              </div>

              <div className="pt-2">
                <span className="text-[11px] text-stone-400 block mb-2 font-medium">
                  Coba telusuri kata kunci populer:
                </span>
                <div className="flex flex-wrap justify-center gap-2">
                  {['Laut Bercerita', 'Jujutsu Kaisen', 'Filosofi Teras', 'Atomic Habits', 'One Piece'].map(
                    (kw) => (
                      <button
                        key={kw}
                        onClick={() => {
                          setSearch(kw);
                          setSelectedCategory('all');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-amber-100 dark:hover:bg-amber-950/50 text-[11px] text-stone-700 dark:text-stone-300 font-medium transition-colors cursor-pointer"
                      >
                        {kw}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="pt-4">
                <button
                  onClick={handleResetFilters}
                  className="px-5 py-2.5 bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors cursor-pointer"
                >
                  Tampilkan Semua Buku
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
              {paginatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} onSelect={onSelectProduct} />
              ))}
            </div>
          )}

          {/* Responsive Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 pt-4">
              <button
                onClick={() => {
                  setCurrentPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 100, behavior: 'smooth' });
                }}
                disabled={currentPage === 1}
                className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs font-semibold text-stone-700 dark:text-stone-300 disabled:opacity-30 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sebelumnya</span>
              </button>

              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setCurrentPage(i + 1);
                    window.scrollTo({ top: 100, behavior: 'smooth' });
                  }}
                  className={`min-w-[36px] h-9 px-2 rounded-xl text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                    currentPage === i + 1
                      ? 'bg-amber-600 text-white font-bold shadow-sm'
                      : 'border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800'
                  }`}
                >
                  {i + 1}
                </button>
              ))}

              <button
                onClick={() => {
                  setCurrentPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 100, behavior: 'smooth' });
                }}
                disabled={currentPage === totalPages}
                className="px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-xs font-semibold text-stone-700 dark:text-stone-300 disabled:opacity-30 hover:bg-stone-50 dark:hover:bg-stone-800 flex items-center gap-1 cursor-pointer"
              >
                <span className="hidden sm:inline">Selanjutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

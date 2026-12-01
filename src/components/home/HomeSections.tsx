import React from 'react';
import { ArrowRight, Flame, Sparkles, Tag, Award } from 'lucide-react';
import { Product, ProductCategory } from '../../types';
import { ProductCard } from '../common/ProductCard';
import { AnimatedContent } from '../reactbits/ReactBitsUI';

interface HomeSectionsProps {
  products: Product[];
  onSelectProduct: (p: Product) => void;
  onNavigateCatalog: (cat?: ProductCategory | 'all' | 'promo') => void;
}

export const HomeSections: React.FC<HomeSectionsProps> = ({
  products,
  onSelectProduct,
  onNavigateCatalog
}) => {
  const bestsellers = products.filter((p) => p.isBestseller).slice(0, 4);
  const promoProducts = products.filter((p) => p.discountPercent && p.discountPercent > 0).slice(0, 4);
  const newArrivals = products.filter((p) => p.isNew || p.publicationYear >= 2024).slice(0, 4);
  const recommended = products.filter((p) => p.featured).slice(0, 4);

  return (
    <div className="space-y-10 sm:space-y-14 lg:space-y-16">
      {/* 1. Produk Terlaris */}
      <AnimatedContent>
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2 mb-4 sm:mb-6">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider mb-1">
                <Flame className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 fill-amber-600" />
                <span>Paling Banyak Dibaca</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100">
                Produk Terlaris Minggu Ini
              </h2>
            </div>
            <button
              onClick={() => onNavigateCatalog('all')}
              className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap py-1"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {bestsellers.map((p) => (
              <ProductCard key={p.id} product={p} onSelect={onSelectProduct} />
            ))}
          </div>
        </section>
      </AnimatedContent>

      {/* 2. Promo & Diskon Spesial */}
      <AnimatedContent delay={0.05}>
        <section className="p-4 sm:p-6 lg:p-8 bg-amber-500/5 dark:bg-amber-950/20 border border-amber-500/20 rounded-2xl sm:rounded-3xl">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-4 sm:mb-6">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider mb-1">
                <Tag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-rose-600 fill-rose-600" />
                <span>Penawaran Terbatas</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100">
                Promo & Diskon Spesial
              </h2>
            </div>
            <button
              onClick={() => onNavigateCatalog('promo')}
              className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap py-1"
            >
              <span>Jelajahi Promo</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {promoProducts.map((p) => (
              <ProductCard key={p.id} product={p} onSelect={onSelectProduct} />
            ))}
          </div>
        </section>
      </AnimatedContent>

      {/* 3. Produk Terbaru Rilis */}
      <AnimatedContent delay={0.05}>
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2 mb-4 sm:mb-6">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wider mb-1">
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-600" />
                <span>Baru Terbit</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100">
                Koleksi Terbaru di Indonesia
              </h2>
            </div>
            <button
              onClick={() => onNavigateCatalog('all')}
              className="text-xs font-semibold text-stone-600 dark:text-stone-300 hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap py-1"
            >
              <span>Lihat Rilis Baru</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {newArrivals.map((p) => (
              <ProductCard key={p.id} product={p} onSelect={onSelectProduct} />
            ))}
          </div>
        </section>
      </AnimatedContent>

      {/* 4. Rekomendasi Pilihan Editor */}
      <AnimatedContent delay={0.05}>
        <section>
          <div className="flex flex-wrap items-end justify-between gap-2 mb-4 sm:mb-6">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider mb-1">
                <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600" />
                <span>Kurasi Tim Kurator</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100">
                Rekomendasi Pilihan Editor
              </h2>
            </div>
            <button
              onClick={() => onNavigateCatalog('all')}
              className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap py-1"
            >
              <span>Koleksi Terpilih</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5 lg:gap-6">
            {recommended.map((p) => (
              <ProductCard key={p.id} product={p} onSelect={onSelectProduct} />
            ))}
          </div>
        </section>
      </AnimatedContent>
    </div>
  );
};

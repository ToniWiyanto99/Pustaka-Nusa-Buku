import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  BookCheck,
  Sparkles,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { PromoBanner, ProductCategory } from '../../types';
import { BlurText, AnimatedContent } from '../reactbits/ReactBitsUI';

interface HeroBannerProps {
  banners: PromoBanner[];
  onExploreClick: () => void;
  onCategoryClick: (cat: ProductCategory) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  banners,
  onExploreClick,
  onCategoryClick
}) => {
  const visibleBanners = banners.filter((b) => b.active !== false);
  const effectiveBanners = visibleBanners.length > 0 ? visibleBanners : banners;
  const [currentIdx, setCurrentIdx] = useState(0);

  useEffect(() => {
    if (effectiveBanners.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % effectiveBanners.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [effectiveBanners.length]);

  const safeIdx = currentIdx % Math.max(1, effectiveBanners.length);
  const activeBanner = effectiveBanners[safeIdx] || effectiveBanners[0];
  if (!activeBanner) return null;

  const handlePrev = () => {
    setCurrentIdx((prev) => (prev - 1 + effectiveBanners.length) % effectiveBanners.length);
  };

  const handleNext = () => {
    setCurrentIdx((prev) => (prev + 1) % effectiveBanners.length);
  };

  return (
    <div className="relative w-full overflow-hidden bg-stone-900 text-white rounded-2xl sm:rounded-3xl shadow-xl my-3 sm:my-6">
      {/* Background Hero Image with Measured Gradient Scrim */}
      <div className="absolute inset-0">
        <img
          src={activeBanner.image}
          alt={activeBanner.title}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-35 transform scale-105 transition-transform duration-1000"
        />
        <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-stone-950 via-stone-950/85 to-stone-950/35 sm:to-transparent" />
      </div>

      {/* Hero Content */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-8 sm:py-16 lg:py-20 flex flex-col justify-between min-h-[340px] sm:min-h-[420px] lg:min-h-[460px]">
        <div className="max-w-2xl space-y-3 sm:space-y-4">
          {/* Quiet Eyebrow */}
          <div className="inline-flex items-center gap-2 text-amber-400 text-[11px] sm:text-xs font-semibold tracking-wide uppercase">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{activeBanner.tag}</span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span className="text-stone-200">{activeBanner.badge}</span>
          </div>

          {/* ReactBits BlurText Headline */}
          <h1 className="text-2xl sm:text-4xl lg:text-5xl xl:text-6xl font-bold font-serif leading-[1.15] tracking-tight text-white text-balance">
            <BlurText key={activeBanner.id} text={activeBanner.title} />
          </h1>

          {/* Subtitle */}
          <AnimatedContent delay={0.08} yOffset={8}>
            <p className="text-xs sm:text-sm lg:text-base text-stone-300 leading-relaxed max-w-xl">
              {activeBanner.subtitle}
            </p>
          </AnimatedContent>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3.5 pt-2 sm:pt-3">
            <button
              onClick={() => {
                if (activeBanner.categoryFilter) {
                  onCategoryClick(activeBanner.categoryFilter);
                } else {
                  onExploreClick();
                }
              }}
              className="rb-glare-sweep px-5 sm:px-6 py-3 sm:py-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-amber-600/30 cursor-pointer"
            >
              <span>{activeBanner.buttonText}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              onClick={onExploreClick}
              className="px-5 sm:px-6 py-3 sm:py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-xs sm:text-sm backdrop-blur-md transition-colors text-center cursor-pointer"
            >
              Lihat Promo & Diskon
            </button>
          </div>
        </div>

        {/* Non-overlapping Carousel Controls */}
        {effectiveBanners.length > 1 && (
          <div className="flex items-center justify-between pt-6 sm:pt-8">
            <div className="flex items-center gap-2">
              {effectiveBanners.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentIdx(i)}
                  aria-label={`Slide ${i + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    safeIdx === i
                      ? 'w-8 bg-amber-500'
                      : 'w-2.5 bg-white/30 hover:bg-white/60'
                  }`}
                />
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <button
                onClick={handlePrev}
                aria-label="Banner Sebelumnya"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={handleNext}
                aria-label="Banner Berikutnya"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Trust Markers Bar */}
      <div className="relative border-t border-white/10 bg-stone-950/65 backdrop-blur-md px-4 sm:px-8 lg:px-12 py-3.5 sm:py-4">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-[11px] sm:text-xs text-stone-300">
          <div className="flex items-center gap-2.5">
            <BookCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <span className="font-semibold block text-white truncate">100% Buku Asli</span>
              <span className="text-[10px] sm:text-[11px] text-stone-400 block truncate">Garansi uang kembali</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Truck className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <span className="font-semibold block text-white truncate">Gratis Ongkir</span>
              <span className="text-[10px] sm:text-[11px] text-stone-400 block truncate">Min. belanja Rp 250.000</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <span className="font-semibold block text-white truncate">Ekstra Bubble Wrap</span>
              <span className="text-[10px] sm:text-[11px] text-stone-400 block truncate">Aman sampai tujuan</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <span className="font-semibold block text-white truncate">Bonus Bookmark</span>
              <span className="text-[10px] sm:text-[11px] text-stone-400 block truncate">Setiap paket pembelian</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

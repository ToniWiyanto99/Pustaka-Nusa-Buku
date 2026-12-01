import React from 'react';
import { Heart, ShoppingBag, Star, AlertCircle, Settings2 } from 'lucide-react';
import { Product } from '../../types';
import { formatRupiah } from '../../services/store';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { SpotlightCard, ResilientCover } from '../reactbits/ReactBitsUI';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onSelect }) => {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isAdmin } = useAuth();
  const isWishlisted = isInWishlist(product.id);

  const handleCartClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1);
  };

  const handleWishlistClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product);
  };

  return (
    <SpotlightCard
      onClick={() => onSelect(product)}
      className="group flex flex-col h-full bg-white dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800 rounded-xl sm:rounded-2xl cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:hover:shadow-stone-950/50 active:scale-[0.99]"
    >
      {/* Cover Image Slot */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-100 dark:bg-stone-800 flex items-center justify-center p-2 sm:p-3">
        <ResilientCover
          src={product.coverImage}
          alt={product.title}
          fallbackLabel={product.title}
          className="h-full w-full object-cover rounded-md shadow-sm transition-transform duration-300 group-hover:scale-105"
        />

        {/* Promo discount tag */}
        {product.discountPercent && product.discountPercent > 0 ? (
          <span className="absolute top-2 left-2 sm:top-3 sm:left-3 bg-rose-600 text-white text-[10px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded shadow-sm">
            -{product.discountPercent}%
          </span>
        ) : null}

        {/* Top-right: Stock indicator for Admin OR Wishlist toggle for User */}
        {isAdmin ? (
          <span
            className={`absolute top-2 right-2 sm:top-3 sm:right-3 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-sm ${
              product.stock === 0
                ? 'bg-rose-600 text-white'
                : product.stock < 10
                ? 'bg-amber-500 text-white'
                : 'bg-emerald-600 text-white'
            }`}
          >
            Stok: {product.stock}
          </span>
        ) : (
          <button
            onClick={handleWishlistClick}
            aria-label={isWishlisted ? 'Hapus dari Wishlist' : 'Tambah ke Wishlist'}
            className={`absolute top-2 right-2 sm:top-3 sm:right-3 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-full backdrop-blur-md transition-colors cursor-pointer ${
              isWishlisted
                ? 'bg-rose-50/95 text-rose-600 dark:bg-rose-950/85 dark:text-rose-400'
                : 'bg-white/85 text-stone-600 dark:bg-stone-900/85 dark:text-stone-300 hover:text-rose-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`} />
          </button>
        )}

        {/* Out of stock overlay */}
        {product.stock <= 0 && (
          <div className="absolute inset-0 bg-stone-950/60 backdrop-blur-[2px] flex items-center justify-center p-2">
            <span className="bg-stone-900 text-stone-200 text-[11px] font-semibold px-2.5 py-1 rounded-md border border-stone-700 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              Stok Habis
            </span>
          </div>
        )}
      </div>

      {/* Book Metadata */}
      <div className="flex flex-col flex-1 p-2.5 sm:p-4">
        {/* Category & Author (Clean unboxed metadata) */}
        <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-stone-400 mb-1 min-w-0">
          <span className="uppercase tracking-wider font-semibold text-[10px] text-amber-700 dark:text-amber-400 shrink-0">
            {product.categoryName}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{product.author}</span>
        </div>

        {/* Product Title */}
        <h3 className="text-xs sm:text-sm font-semibold text-stone-900 dark:text-stone-100 line-clamp-2 leading-snug mb-1.5 sm:mb-2 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
          {product.title}
        </h3>

        {/* Rating and Reviews */}
        <div className="flex items-center gap-1 text-[11px] sm:text-xs text-stone-600 dark:text-stone-400 mb-2 sm:mb-3">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
          <span className="font-semibold text-stone-800 dark:text-stone-200 tabular-nums">
            {product.rating.toFixed(1)}
          </span>
          <span className="text-stone-400 dark:text-stone-500 tabular-nums">
            ({product.reviewCount})
          </span>
        </div>

        {/* Pricing & Action button */}
        <div className="mt-auto pt-2 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold text-stone-900 dark:text-stone-100 tabular-nums truncate">
              {formatRupiah(product.price)}
            </div>
            {product.originalPrice && product.originalPrice > product.price ? (
              <div className="text-[10px] sm:text-xs text-stone-400 line-through tabular-nums truncate">
                {formatRupiah(product.originalPrice)}
              </div>
            ) : null}
          </div>

          {isAdmin ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSelect(product);
              }}
              title="Kelola Stok & Detail Buku (Admin)"
              className="px-2.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>Kelola</span>
            </button>
          ) : (
            <button
              onClick={handleCartClick}
              disabled={product.stock <= 0}
              aria-label="Tambah ke keranjang"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-stone-900 text-white hover:bg-stone-800 dark:bg-amber-600 dark:hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
};

import React, { useState, useEffect } from 'react';
import {
  X,
  Star,
  ShoppingBag,
  Heart,
  BookOpen,
  Calendar,
  Layers,
  Globe2,
  CheckCircle2,
  Send,
  ArrowRight,
  Shield,
  RotateCcw,
  Settings2
} from 'lucide-react';
import { Product, Review } from '../../types';
import { formatRupiah, formatIndoDate, BookStoreService } from '../../services/store';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ResilientCover } from '../reactbits/ReactBitsUI';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onSelectProduct: (p: Product) => void;
  onOpenCheckoutDirect?: () => void;
  onOpenAdminManage?: (product: Product) => void;
  onStoreChanged?: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  onSelectProduct,
  onOpenCheckoutDirect,
  onOpenAdminManage,
  onStoreChanged
}) => {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { showToast } = useToast();

  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'desc' | 'specs' | 'reviews'>('desc');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [localStock, setLocalStock] = useState<number>(product?.stock || 0);

  useEffect(() => {
    if (product) {
      setQuantity(1);
      setActiveTab('desc');
      setLocalStock(product.stock);
      const revs = BookStoreService.getReviews(product.id);
      setReviews(revs);
    }
  }, [product]);

  if (!product) return null;

  const isWishlisted = isInWishlist(product.id);
  const allProducts = BookStoreService.getProducts();
  const relatedProducts = allProducts
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 3);

  const handleAddToCart = () => {
    addToCart(product, quantity);
  };

  const handleBuyNow = () => {
    addToCart(product, quantity);
    onClose();
    if (onOpenCheckoutDirect) {
      onOpenCheckoutDirect();
    }
  };

  const handleQuickAdminRestock = (qty: number) => {
    const res = BookStoreService.restockProduct(product.id, qty, {
      supplier: product.publisher,
      notes: `Restock cepat dari pratinjau buku (+${qty} eks)`,
      adminName: user?.name || 'Administrator'
    });
    if (res) {
      setLocalStock(res.product.stock);
      onStoreChanged?.();
      showToast(
        'Stok Berhasil Ditambahkan',
        `+${qty} eks ditambahkan ke "${product.title}". Stok terbaru: ${res.product.stock} eks.`,
        'success'
      );
    }
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !user) {
      showToast('Perlu Masuk Akun', 'Silakan masuk terlebih dahulu untuk menulis ulasan.', 'info');
      return;
    }
    if (isAdmin) {
      showToast('Mode Administrator', 'Akun Administrator hanya untuk memoderasi ulasan, bukan menulis ulasan pembeli.', 'info');
      return;
    }
    if (!newComment.trim()) {
      showToast('Ulasan Kosong', 'Tuliskan komentar atau ulasan Anda.', 'error');
      return;
    }

    setIsSubmittingReview(true);
    const added = BookStoreService.addReview({
      productId: product.id,
      userId: user.id,
      userName: user.name,
      userAvatar: user.avatar,
      rating: newRating,
      comment: newComment.trim()
    });

    setReviews((prev) => [added, ...prev]);
    setNewComment('');
    setIsSubmittingReview(false);
    showToast('Ulasan Diterbitkan', 'Terima kasih atas ulasan jujur Anda untuk buku ini!', 'success');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5">
      <div className="relative w-full max-w-4xl bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col max-h-[94dvh] sm:max-h-[92vh]">
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-stone-100 dark:border-stone-800 shrink-0">
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400 min-w-0">
            <span className="uppercase tracking-wider font-semibold text-amber-700 dark:text-amber-400 shrink-0">
              {product.categoryName}
            </span>
            <span aria-hidden="true">/</span>
            <span className="truncate">{product.title}</span>
          </div>
          <button
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors shrink-0 cursor-pointer"
            aria-label="Tutup Detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-6 space-y-6 sm:space-y-8">
          {/* Main Grid: Gallery & Purchase / Admin Module */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8">
            {/* Left Column: Cover Image & Quick Specs */}
            <div className="md:col-span-5 flex flex-col items-center">
              <div className="relative w-full max-w-[210px] sm:max-w-[260px] md:max-w-[280px] aspect-[3/4] rounded-xl overflow-hidden shadow-lg border border-stone-200 dark:border-stone-800 bg-stone-100 dark:bg-stone-800">
                <ResilientCover
                  src={product.coverImage}
                  alt={product.title}
                  fallbackLabel={product.title}
                  className="w-full h-full object-cover"
                />
                {product.discountPercent && product.discountPercent > 0 ? (
                  <span className="absolute top-3 left-3 bg-rose-600 text-white text-xs font-bold px-2.5 py-1 rounded shadow-md">
                    Hemat {product.discountPercent}%
                  </span>
                ) : null}
              </div>

              {/* Verified Trust Markers */}
              <div className="w-full max-w-[280px] mt-4 p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200/60 dark:border-stone-800 space-y-1.5 text-xs text-stone-600 dark:text-stone-300">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>100% Original & Bersegel Resmi</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Packing Bubble Wrap Tebal & Aman</span>
                </div>
              </div>
            </div>

            {/* Right Column: Purchase Module (Buyer) OR Control Module (Admin) */}
            <div className="md:col-span-7 flex flex-col min-w-0">
              <div className="text-xs font-medium text-amber-700 dark:text-amber-400 uppercase tracking-wider mb-1">
                Karya {product.author}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold font-serif text-stone-900 dark:text-stone-100 leading-tight mb-2 text-balance">
                {product.title}
              </h1>

              {/* Rating and Stock info */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs mb-4">
                <div className="flex items-center gap-1 text-amber-800 dark:text-amber-300 font-semibold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span className="tabular-nums">{product.rating.toFixed(1)}</span>
                  <span className="opacity-70 tabular-nums">({reviews.length} ulasan)</span>
                </div>
                <span className="text-stone-300 dark:text-stone-700" aria-hidden="true">·</span>
                <span className="text-stone-600 dark:text-stone-300">
                  Penerbit:{' '}
                  <strong className="text-stone-900 dark:text-stone-100">{product.publisher}</strong>
                </span>
                <span className="text-stone-300 dark:text-stone-700" aria-hidden="true">·</span>
                <span
                  className={
                    localStock > 0
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium tabular-nums'
                      : 'text-rose-600 font-medium'
                  }
                >
                  {localStock > 0 ? `Stok: ${localStock} eks` : 'Stok Habis'}
                </span>
              </div>

              {/* Price Banner */}
              <div className="p-3.5 sm:p-4 bg-stone-50 dark:bg-stone-800/50 rounded-xl border border-stone-200/80 dark:border-stone-800 mb-5 flex flex-wrap items-baseline gap-2.5 sm:gap-3">
                <span className="text-2xl sm:text-3xl font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                  {formatRupiah(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm text-stone-400 line-through tabular-nums">
                    {formatRupiah(product.originalPrice)}
                  </span>
                )}
              </div>

              {/* Role-Specific Actions */}
              {isAdmin ? (
                <div className="space-y-3 mb-6 p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
                      <Shield className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Mode Kontrol Administrator</span>
                    </div>
                    <span className="text-[10px] font-mono text-stone-500">ID: {product.id}</span>
                  </div>
                  <p className="text-[11px] text-amber-800 dark:text-amber-200/90 leading-relaxed">
                    Akun Administrator tidak dapat membeli buku. Gunakan kontrol di bawah ini untuk menambah stok gudang atau mengedit metadata buku.
                  </p>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleQuickAdminRestock(10)}
                      className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Restock Cepat (+10 Eks)
                    </button>
                    {onOpenAdminManage && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenAdminManage(product);
                        }}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-amber-600 dark:hover:bg-amber-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                      >
                        <Settings2 className="w-3.5 h-3.5" />
                        Kelola & Edit di Panel Admin
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 mb-6">
                  <div className="flex flex-wrap items-center justify-between sm:justify-start gap-3 sm:gap-4">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold text-stone-700 dark:text-stone-300">Jumlah:</span>
                      <div className="flex items-center border border-stone-200 dark:border-stone-700 rounded-xl overflow-hidden bg-white dark:bg-stone-800">
                        <button
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          disabled={quantity <= 1}
                          className="w-10 h-10 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700 disabled:opacity-30 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="px-3.5 py-2 text-sm font-semibold text-stone-900 dark:text-stone-100 tabular-nums">
                          {quantity}
                        </span>
                        <button
                          onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                          disabled={quantity >= product.stock}
                          className="w-10 h-10 flex items-center justify-center text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-700 disabled:opacity-30 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <span className="text-xs text-stone-500 tabular-nums">
                      Subtotal: <strong className="text-stone-900 dark:text-stone-100">{formatRupiah(product.price * quantity)}</strong>
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
                    <button
                      onClick={handleAddToCart}
                      disabled={product.stock <= 0}
                      className="flex-1 py-3 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 dark:bg-amber-600 dark:hover:bg-amber-500 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4 shrink-0" />
                      <span>Tambah ke Keranjang</span>
                    </button>

                    <div className="flex items-center gap-2.5 flex-1">
                      <button
                        onClick={handleBuyNow}
                        disabled={product.stock <= 0}
                        className="rb-glare-sweep flex-1 py-3 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-40 cursor-pointer"
                      >
                        <span>Beli Sekarang</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                      <button
                        onClick={() => toggleWishlist(product)}
                        className={`w-11 h-11 flex items-center justify-center rounded-xl border transition-colors shrink-0 cursor-pointer ${
                          isWishlisted
                            ? 'border-rose-300 bg-rose-50 text-rose-600 dark:border-rose-800 dark:bg-rose-950/60'
                            : 'border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-rose-300 hover:text-rose-500'
                        }`}
                        aria-label="Wishlist"
                      >
                        <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`} />
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Quick Info Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs pt-4 border-t border-stone-100 dark:border-stone-800">
                <div className="flex items-center gap-2 text-stone-600 dark:text-stone-300">
                  <BookOpen className="w-4 h-4 text-stone-400 shrink-0" />
                  <span className="truncate">
                    Halaman: <strong className="text-stone-900 dark:text-stone-100 tabular-nums">{product.pages} hlm</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-stone-600 dark:text-stone-300">
                  <Calendar className="w-4 h-4 text-stone-400 shrink-0" />
                  <span className="truncate">
                    Tahun: <strong className="text-stone-900 dark:text-stone-100 tabular-nums">{product.publicationYear}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-stone-600 dark:text-stone-300">
                  <Globe2 className="w-4 h-4 text-stone-400 shrink-0" />
                  <span className="truncate">
                    Bahasa: <strong className="text-stone-900 dark:text-stone-100">{product.language}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2 text-stone-600 dark:text-stone-300">
                  <Layers className="w-4 h-4 text-stone-400 shrink-0" />
                  <span className="truncate">
                    ISBN: <strong className="text-stone-900 dark:text-stone-100 font-mono text-[11px]">{product.isbn}</strong>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Tab Navigation (Horizontally scrollable on narrow phones) */}
          <div className="border-b border-stone-200 dark:border-stone-800 flex gap-5 sm:gap-6 overflow-x-auto scrollbar-none">
            <button
              onClick={() => setActiveTab('desc')}
              className={`pb-3 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'desc'
                  ? 'border-amber-600 text-amber-600 dark:text-amber-400'
                  : 'border-transparent text-stone-500 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              Sinopsis & Deskripsi
            </button>
            <button
              onClick={() => setActiveTab('specs')}
              className={`pb-3 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'specs'
                  ? 'border-amber-600 text-amber-600 dark:text-amber-400'
                  : 'border-transparent text-stone-500 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              Spesifikasi Lengkap
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`pb-3 text-xs sm:text-sm font-semibold border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'reviews'
                  ? 'border-amber-600 text-amber-600 dark:text-amber-400'
                  : 'border-transparent text-stone-500 hover:text-stone-900 dark:hover:text-stone-100'
              }`}
            >
              Ulasan Pembaca ({reviews.length})
            </button>
          </div>

          {/* Tab Content */}
          <div className="pt-1">
            {activeTab === 'desc' && (
              <div className="text-xs sm:text-sm leading-relaxed text-stone-700 dark:text-stone-300 space-y-4">
                <p>{product.description}</p>
              </div>
            )}

            {activeTab === 'specs' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs">
                <div className="p-3 bg-stone-50 dark:bg-stone-800/50 rounded-lg border border-stone-100 dark:border-stone-800">
                  <span className="text-stone-400 block mb-1">Judul Buku</span>
                  <span className="font-semibold text-stone-800 dark:text-stone-100">{product.title}</span>
                </div>
                <div className="p-3 bg-stone-50 dark:bg-stone-800/50 rounded-lg border border-stone-100 dark:border-stone-800">
                  <span className="text-stone-400 block mb-1">Penulis / Author</span>
                  <span className="font-semibold text-stone-800 dark:text-stone-100">{product.author}</span>
                </div>
                <div className="p-3 bg-stone-50 dark:bg-stone-800/50 rounded-lg border border-stone-100 dark:border-stone-800">
                  <span className="text-stone-400 block mb-1">Penerbit</span>
                  <span className="font-semibold text-stone-800 dark:text-stone-100">{product.publisher}</span>
                </div>
                <div className="p-3 bg-stone-50 dark:bg-stone-800/50 rounded-lg border border-stone-100 dark:border-stone-800">
                  <span className="text-stone-400 block mb-1">Nomor ISBN / ISSN</span>
                  <span className="font-mono font-semibold text-stone-800 dark:text-stone-100">{product.isbn}</span>
                </div>
                <div className="p-3 bg-stone-50 dark:bg-stone-800/50 rounded-lg border border-stone-100 dark:border-stone-800">
                  <span className="text-stone-400 block mb-1">Jumlah Halaman</span>
                  <span className="font-semibold text-stone-800 dark:text-stone-100 tabular-nums">{product.pages} halaman</span>
                </div>
                <div className="p-3 bg-stone-50 dark:bg-stone-800/50 rounded-lg border border-stone-100 dark:border-stone-800">
                  <span className="text-stone-400 block mb-1">Perkiraan Berat</span>
                  <span className="font-semibold text-stone-800 dark:text-stone-100 tabular-nums">{product.weightGrams || 350} gram</span>
                </div>
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="space-y-6">
                {isAdmin ? (
                  <div className="p-4 bg-amber-50/70 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2.5">
                    <Shield className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Anda sedang login sebagai <strong>Administrator</strong>. Gunakan tab <strong>Moderasi Ulasan</strong> di Panel Admin untuk menyetujui atau menghapus ulasan pembeli.
                    </span>
                  </div>
                ) : (
                  <div className="p-4 bg-stone-50 dark:bg-stone-800/50 rounded-xl border border-stone-200/80 dark:border-stone-800">
                    <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mb-3">
                      Tulis Ulasan untuk Buku Ini
                    </h4>
                    <form onSubmit={handleSubmitReview} className="space-y-3">
                      <div>
                        <label className="text-xs text-stone-500 dark:text-stone-400 block mb-1">
                          Beri Nilai Bintang:
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              type="button"
                              key={star}
                              onClick={() => setNewRating(star)}
                              className="p-1.5 text-amber-400 hover:scale-110 transition-transform cursor-pointer"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  star <= newRating ? 'fill-amber-400 text-amber-400' : 'text-stone-300 dark:text-stone-600'
                                }`}
                              />
                            </button>
                          ))}
                          <span className="text-xs font-semibold text-stone-700 dark:text-stone-300 ml-1 tabular-nums">
                            {newRating} dari 5 Bintang
                          </span>
                        </div>
                      </div>

                      <div>
                        <textarea
                          rows={3}
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder={
                            isAuthenticated
                              ? 'Bagikan kesan Anda tentang alur cerita, kertas, atau wawasan buku ini...'
                              : 'Silakan masuk akun terlebih dahulu untuk menulis ulasan.'
                          }
                          disabled={!isAuthenticated}
                          className="w-full text-xs p-3 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        />
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={isSubmittingReview || !isAuthenticated}
                          className="px-4 py-2.5 bg-stone-900 text-white dark:bg-amber-600 dark:hover:bg-amber-500 text-xs font-semibold rounded-xl flex items-center gap-1.5 hover:bg-stone-800 transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Kirim Ulasan
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                <div className="space-y-4">
                  {reviews.length === 0 ? (
                    <div className="text-center py-8 text-stone-400 text-xs">
                      Belum ada ulasan untuk judul ini. Jadilah yang pertama memberikan ulasan!
                    </div>
                  ) : (
                    reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="p-4 rounded-xl border border-stone-100 dark:border-stone-800/80 bg-white dark:bg-stone-900/60 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-full bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 font-bold text-xs flex items-center justify-center shrink-0">
                              {rev.userName.charAt(0)}
                            </div>
                            <span className="text-xs font-semibold text-stone-800 dark:text-stone-200 truncate">
                              {rev.userName}
                            </span>
                          </div>
                          <span className="text-[11px] text-stone-400 shrink-0">
                            {formatIndoDate(rev.createdAt)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-stone-300 dark:text-stone-700'
                              }`}
                            />
                          ))}
                        </div>

                        <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
                          {rev.comment}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Related Recommendations */}
          {relatedProducts.length > 0 && (
            <div className="pt-6 border-t border-stone-200 dark:border-stone-800">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 mb-4">
                Koleksi Terkait di Kategori {product.categoryName}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                {relatedProducts.map((rel) => (
                  <div
                    key={rel.id}
                    onClick={() => onSelectProduct(rel)}
                    className="flex gap-3 p-2.5 rounded-xl border border-stone-100 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/50 cursor-pointer transition-colors"
                  >
                    <ResilientCover
                      src={rel.coverImage}
                      alt={rel.title}
                      className="w-12 h-16 object-cover rounded shadow-sm shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-semibold text-stone-900 dark:text-stone-100 truncate">
                        {rel.title}
                      </h4>
                      <p className="text-[11px] text-stone-500 truncate">{rel.author}</p>
                      <p className="text-xs font-bold text-amber-700 dark:text-amber-400 mt-1 tabular-nums">
                        {formatRupiah(rel.price)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

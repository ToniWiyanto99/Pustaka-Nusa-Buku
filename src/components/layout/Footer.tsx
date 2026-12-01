import React from 'react';
import { Shield, Mail, MapPin, ExternalLink } from 'lucide-react';
import { ProductCategory } from '../../types';
import { InfoModalType } from '../common/InfoModal';
import { useAuth } from '../../context/AuthContext';

interface FooterProps {
  onNavigateCatalog: (cat?: ProductCategory | 'all' | 'promo') => void;
  onOpenApiDocs: () => void;
  onOpenInfoModal: (type: InfoModalType) => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateCatalog,
  onOpenApiDocs,
  onOpenInfoModal
}) => {
  const { isAdmin } = useAuth();

  if (isAdmin) {
    return (
      <footer className="mt-16 border-t border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900/60 text-stone-500 dark:text-stone-400 text-xs transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="font-semibold text-stone-800 dark:text-stone-200">
              PustakaNusa Admin Control Console
            </span>
            <span className="hidden sm:inline text-stone-400">· Mode Terisolasi Khusus Pengelola</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <button
              onClick={onOpenApiDocs}
              className="text-amber-700 dark:text-amber-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span>API & Docker Docs</span>
              <ExternalLink className="w-3 h-3" />
            </button>
            <span>© 2026 PustakaNusa</span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-20 border-t border-stone-200/80 dark:border-stone-800 bg-white dark:bg-stone-900/60 text-stone-600 dark:text-stone-400 text-xs transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Col 1: Brand & Philosophy */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg bg-amber-600 flex items-center justify-center text-white text-xs font-bold font-sans">
                PN
              </span>
              <span className="text-lg font-bold font-serif tracking-tight text-stone-900 dark:text-stone-100">
                PustakaNusa
              </span>
            </div>
            <p className="leading-relaxed text-stone-500 max-w-sm">
              Toko online buku, komik, majalah, dan novel terpercaya di Indonesia. Kami mendedikasikan platform ini untuk menyebarkan kecintaan membaca dengan koleksi 100% original, pengemasan ekstra aman, dan kurasi bermutu tinggi.
            </p>
            <div className="pt-2 text-[11px] text-stone-400 space-y-1">
              <p className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                Jl. Palmerah Barat No. 29, Gelora, Tanah Abang, Jakarta Pusat 10270
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                halo@pustakanusa.com / support@pustakanusa.com
              </p>
            </div>
          </div>

          {/* Col 2: Kategori Koleksi */}
          <div className="space-y-3">
            <h4 className="font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider text-[11px]">
              Koleksi Utama
            </h4>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => onNavigateCatalog('novel')}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                >
                  Novel Sastra & Fiksi
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateCatalog('komik')}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                >
                  Komik & Manga Terjemahan
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateCatalog('buku')}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                >
                  Buku Pengembangan Diri
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateCatalog('majalah')}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                >
                  Majalah & Jurnal Berkala
                </button>
              </li>
              <li>
                <button
                  onClick={() => onNavigateCatalog('promo')}
                  className="text-amber-700 dark:text-amber-400 font-semibold hover:underline"
                >
                  Buku Promo & Diskon Spesial →
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Layanan & Informasi */}
          <div className="space-y-3">
            <h4 className="font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider text-[11px]">
              Bantuan & Layanan
            </h4>
            <ul className="space-y-2">
              <li>
                <button
                  onClick={() => onOpenInfoModal('cara-pesan')}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left"
                >
                  Cara Pemesanan & Pembayaran
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenInfoModal('garansi')}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left"
                >
                  Kebijakan Garansi 100% Original
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenInfoModal('pengiriman')}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left"
                >
                  Pengiriman & Ekspedisi Cepat
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenInfoModal('terms')}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left"
                >
                  Syarat & Ketentuan Layanan
                </button>
              </li>
              <li>
                <button
                  onClick={onOpenApiDocs}
                  className="text-amber-700 dark:text-amber-400 hover:underline font-semibold flex items-center gap-1"
                >
                  <span>Swagger API & Docker Docs</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Metode Pembayaran & Kurir */}
          <div className="space-y-4">
            <div>
              <h4 className="font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider text-[11px] mb-2">
                Mitra Pembayaran
              </h4>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-stone-600 dark:text-stone-300">
                <span className="px-2 py-1 rounded bg-stone-100 dark:bg-stone-800">QRIS</span>
                <span className="px-2 py-1 rounded bg-stone-100 dark:bg-stone-800">BCA VA</span>
                <span className="px-2 py-1 rounded bg-stone-100 dark:bg-stone-800">Mandiri</span>
                <span className="px-2 py-1 rounded bg-stone-100 dark:bg-stone-800">GoPay</span>
                <span className="px-2 py-1 rounded bg-stone-100 dark:bg-stone-800">COD</span>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-stone-900 dark:text-stone-100 uppercase tracking-wider text-[11px] mb-2">
                Jasa Ekspedisi
              </h4>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold text-stone-600 dark:text-stone-300">
                <span className="px-2 py-1 rounded bg-stone-100 dark:bg-stone-800">SiCepat</span>
                <span className="px-2 py-1 rounded bg-stone-100 dark:bg-stone-800">JNE</span>
                <span className="px-2 py-1 rounded bg-stone-100 dark:bg-stone-800">J&T</span>
                <span className="px-2 py-1 rounded bg-stone-100 dark:bg-stone-800">Pos ID</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="mt-12 pt-6 border-t border-stone-200/60 dark:border-stone-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-stone-400">
          <p>© 2026 PustakaNusa Indonesia. Seluruh hak cipta dilindungi undang-undang.</p>
          <p className="flex items-center gap-1">
            Dibangun dengan Golang, PostgreSQL, Docker & React TypeScript
          </p>
        </div>
      </div>
    </footer>
  );
};

import React from 'react';
import { X, CheckCircle2, ShieldCheck, Truck, HelpCircle, FileText } from 'lucide-react';

export type InfoModalType = 'cara-pesan' | 'garansi' | 'pengiriman' | 'terms';

interface InfoModalProps {
  type: InfoModalType | null;
  onClose: () => void;
}

export const InfoModal: React.FC<InfoModalProps> = ({ type, onClose }) => {
  if (!type) return null;

  const getContent = () => {
    switch (type) {
      case 'cara-pesan':
        return {
          title: 'Panduan Cara Pemesanan & Pembayaran',
          icon: HelpCircle,
          content: (
            <div className="space-y-4 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700">
                <strong className="text-stone-900 dark:text-stone-100 block mb-1">
                  1. Pilih Buku Pilihan Anda
                </strong>
                Telusuri katalog novel, komik, buku non-fiksi, atau majalah. Klik tombol "Tambah ke Keranjang" atau "Beli Sekarang".
              </div>
              <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700">
                <strong className="text-stone-900 dark:text-stone-100 block mb-1">
                  2. Masukkan Alamat & Pilih Kurir
                </strong>
                Lengkapi alamat pengiriman dan pilih ekspedisi favorit Anda (JNE, SiCepat, J&T, atau Pos Indonesia).
              </div>
              <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700">
                <strong className="text-stone-900 dark:text-stone-100 block mb-1">
                  3. Bayar dengan Instan atau COD
                </strong>
                Gunakan QRIS (GoPay, OVO, Dana, ShopeePay), Transfer Virtual Account BCA/Mandiri, atau Bayar di Tempat (COD).
              </div>
              <div className="p-3 bg-stone-50 dark:bg-stone-800/60 rounded-xl border border-stone-200 dark:border-stone-700">
                <strong className="text-stone-900 dark:text-stone-100 block mb-1">
                  4. Lacak Pengiriman Secara Real-Time
                </strong>
                Nomor resi otomatis diterbitkan dan status pesanan dapat dilacak langsung melalui menu Dashboard Anda.
              </div>
            </div>
          )
        };
      case 'garansi':
        return {
          title: 'Kebijakan Garansi 100% Buku Asli & Baru',
          icon: ShieldCheck,
          content: (
            <div className="space-y-4 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              <p>
                PustakaNusa berkomitmen mendukung para penulis, penerbit, dan industri literasi Indonesia. Semua buku, komik, majalah, dan novel yang kami jual adalah <strong>100% Original, Bersegel Resmi, dan Berizin Penerbit</strong>.
              </p>
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Garansi uang kembali 100% jika ditemukan buku bajakan atau fotokopi ilegal.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Penggantian buku gratis apabila terdapat cacat cetak mayor (halaman hilang atau terbalik).</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Setiap paket dipasangi segel hologram resmi PustakaNusa.</span>
                </div>
              </div>
            </div>
          )
        };
      case 'pengiriman':
        return {
          title: 'Informasi Pengiriman & Ekspedisi',
          icon: Truck,
          content: (
            <div className="space-y-4 text-xs text-stone-600 dark:text-stone-300 leading-relaxed">
              <p>
                Kami bermitra dengan ekspedisi logistik terpercaya di seluruh Indonesia untuk memastikan buku sampai tepat waktu dengan kondisi fisik sempurna.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700">
                  <strong className="block text-stone-900 dark:text-stone-100">SiCepat Ekspres</strong>
                  <span className="text-[11px] text-stone-500">Estimasi 1-2 Hari (Jabodetabek)</span>
                </div>
                <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700">
                  <strong className="block text-stone-900 dark:text-stone-100">JNE Reguler / YES</strong>
                  <span className="text-[11px] text-stone-500">Menjangkau pelosok nusantara</span>
                </div>
                <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700">
                  <strong className="block text-stone-900 dark:text-stone-100">J&T Express</strong>
                  <span className="text-[11px] text-stone-500">Pelayanan 365 hari tanpa libur</span>
                </div>
                <div className="p-3 bg-stone-50 dark:bg-stone-800 rounded-xl border border-stone-200 dark:border-stone-700">
                  <strong className="block text-stone-900 dark:text-stone-100">Pos Indonesia</strong>
                  <span className="text-[11px] text-stone-500">Tarif ekonomis kirim luar pulau</span>
                </div>
              </div>
              <p className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                * Promo Gratis Ongkir otomatis aktif untuk pesanan minimal Rp 250.000 ke seluruh Pulau Jawa!
              </p>
            </div>
          )
        };
      case 'terms':
        return {
          title: 'Syarat & Ketentuan Layanan PustakaNusa',
          icon: FileText,
          content: (
            <div className="space-y-3 text-xs text-stone-600 dark:text-stone-300 leading-relaxed max-h-60 overflow-y-auto pr-1">
              <p>
                Dengan mengakses dan bertransaksi di PustakaNusa, Anda menyetujui seluruh ketentuan layanan berikut:
              </p>
              <p>
                1. <strong>Akun Pengguna:</strong> Anda bertanggung jawab menjaga kerahasiaan kata sandi dan keamanan akun Anda.
              </p>
              <p>
                2. <strong>Harga & Ketersediaan:</strong> Seluruh harga tercantum dalam Rupiah (IDR). Kami berhak memperbarui harga dan stok sewaktu-waktu sesuai ketentuan penerbit.
              </p>
              <p>
                3. <strong>Pembatalan Pesanan:</strong> Pesanan yang telah diserahkan ke pihak ekspedisi tidak dapat dibatalkan secara sepihak.
              </p>
              <p>
                4. <strong>Privasi Data:</strong> Data alamat dan nomor telepon Anda hanya digunakan untuk keperluan pemrosesan dan pengiriman buku.
              </p>
            </div>
          )
        };
    }
  };

  const { title, icon: IconComp, content } = getContent();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-stone-900 rounded-t-2xl sm:rounded-2xl border border-stone-200 dark:border-stone-800 max-w-lg w-full p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 dark:border-stone-800 pb-3">
          <div className="flex items-center gap-2 min-w-0">
            <IconComp className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 truncate">{title}</h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup Informasi"
            className="w-10 h-10 shrink-0 flex items-center justify-center rounded-xl text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {content}

        <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex justify-end">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 min-h-[42px] bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 text-white rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

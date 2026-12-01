import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  CheckCircle2,
  Clock,
  RotateCcw,
  Search,
  Download,
  Eye,
  Tag,
  Check,
  AlertCircle
} from 'lucide-react';
import { Order } from '../../types';
import { formatRupiah, formatIndoDate } from '../../services/store';
import { SpotlightCard, CountUp } from '../reactbits/ReactBitsUI';

interface AdminPaymentTabProps {
  orders: Order[];
  onVerifyPayment: (orderId: string, status: 'paid' | 'unpaid' | 'refunded') => void;
  onInspectOrder: (order: Order) => void;
  onExportCsv: () => void;
}

export const AdminPaymentTab: React.FC<AdminPaymentTabProps> = ({
  orders,
  onVerifyPayment,
  onInspectOrder,
  onExportCsv
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid' | 'refunded'>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [confirmRefundOrderId, setConfirmRefundOrderId] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const paid = orders.filter((o) => o.paymentStatus === 'paid');
    const unpaid = orders.filter((o) => o.paymentStatus === 'unpaid');
    const refunded = orders.filter((o) => o.paymentStatus === 'refunded');
    const totalShipping = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + o.shippingFee, 0);
    const totalDiscount = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + o.discountAmount, 0);

    return {
      paidCount: paid.length,
      paidSum: paid.reduce((s, o) => s + o.finalAmount, 0),
      unpaidCount: unpaid.length,
      unpaidSum: unpaid.reduce((s, o) => s + o.finalAmount, 0),
      refundedCount: refunded.length,
      refundedSum: refunded.reduce((s, o) => s + o.finalAmount, 0),
      totalShipping,
      totalDiscount
    };
  }, [orders]);

  const filteredPayments = useMemo(() => {
    return orders.filter((ord) => {
      const matchStatus = statusFilter === 'all' || ord.paymentStatus === statusFilter;

      const m = ord.paymentMethod.toLowerCase();
      let matchMethod = true;
      if (methodFilter === 'qris') matchMethod = m.includes('qris');
      else if (methodFilter === 'va') matchMethod = m.includes('virtual') || m.includes('va');
      else if (methodFilter === 'cod') matchMethod = m.includes('cod') || m.includes('tempat');
      else if (methodFilter === 'cc') matchMethod = m.includes('kartu') || m.includes('visa');

      const q = searchQuery.toLowerCase().trim();
      const matchQuery =
        !q ||
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.userName.toLowerCase().includes(q) ||
        ord.userEmail.toLowerCase().includes(q) ||
        ord.paymentMethod.toLowerCase().includes(q);

      return matchStatus && matchMethod && matchQuery;
    });
  }, [orders, statusFilter, methodFilter, searchQuery]);

  const getPaymentBadge = (status: Order['paymentStatus']) => {
    if (status === 'paid') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
          <CheckCircle2 className="w-3 h-3" /> Lunas Terverifikasi
        </span>
      );
    }
    if (status === 'refunded') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300">
          <RotateCcw className="w-3 h-3" /> Dana Dikembalikan (Refund)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
        <Clock className="w-3 h-3" /> Menunggu Pelunasan
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* 4 Payment KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <SpotlightCard
          spotlightColor="rgba(16, 185, 129, 0.14)"
          className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
        >
          <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400">
            Pembayaran Lunas
          </span>
          <div className="text-xl font-bold font-serif text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
            <CountUp value={metrics.paidSum} formatter={formatRupiah} />
          </div>
          <p className="text-[11px] text-stone-500 mt-0.5">{metrics.paidCount} transaksi selesai dibayar</p>
        </SpotlightCard>

        <SpotlightCard className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400">
            Belum Lunas / Tagihan COD
          </span>
          <div className="text-xl font-bold font-serif text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            <CountUp value={metrics.unpaidSum} formatter={formatRupiah} />
          </div>
          <p className="text-[11px] text-stone-500 mt-0.5">{metrics.unpaidCount} transaksi perlu verifikasi</p>
        </SpotlightCard>

        <SpotlightCard
          spotlightColor="rgba(244, 63, 94, 0.12)"
          className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
        >
          <span className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400">
            Total Refund / Dibatalkan
          </span>
          <div className="text-xl font-bold font-serif text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
            <CountUp value={metrics.refundedSum} formatter={formatRupiah} />
          </div>
          <p className="text-[11px] text-stone-500 mt-0.5">{metrics.refundedCount} pengembalian dana</p>
        </SpotlightCard>

        <SpotlightCard className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
          <span className="text-[10px] uppercase font-bold text-stone-400">
            Total Ongkir & Diskon Kupon
          </span>
          <div className="text-sm font-bold text-stone-900 dark:text-stone-100 mt-1.5 tabular-nums">
            Ongkir: {formatRupiah(metrics.totalShipping)}
          </div>
          <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 tabular-nums flex items-center gap-1">
            <Tag className="w-3 h-3" /> Subsidi Kupon: -{formatRupiah(metrics.totalDiscount)}
          </div>
        </SpotlightCard>
      </div>

      {/* Filters & Export Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
        <div className="relative flex-1 min-w-0 sm:min-w-[220px]">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari no. transaksi, nama pembeli, email, atau kanal bayar..."
            className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 text-xs">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'paid' | 'unpaid' | 'refunded')
            }
            className="w-full sm:w-auto px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 cursor-pointer font-medium"
          >
            <option value="all">Semua Status Bayar</option>
            <option value="paid">Lunas ({metrics.paidCount})</option>
            <option value="unpaid">Belum Lunas / COD ({metrics.unpaidCount})</option>
            <option value="refunded">Refund ({metrics.refundedCount})</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-stone-900 dark:text-stone-100 cursor-pointer font-medium"
          >
            <option value="all">Semua Metode Bayar</option>
            <option value="qris">QRIS Instan</option>
            <option value="va">Virtual Account (BCA/Mandiri/BRI)</option>
            <option value="cod">COD (Bayar di Tempat)</option>
            <option value="cc">Kartu Kredit / Debit</option>
          </select>

          <button
            type="button"
            onClick={onExportCsv}
            className="w-full sm:w-auto justify-center px-3.5 py-2.5 bg-stone-900 dark:bg-amber-600 hover:bg-stone-800 dark:hover:bg-amber-500 text-white rounded-xl font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV Pembayaran
          </button>
        </div>
      </div>

      {/* Payment Ledger Table & Mobile Cards */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden shadow-sm">
        <div className="px-4 sm:px-5 py-3.5 border-b border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-amber-600 shrink-0" />
            Buku Besar Data Pembayaran ({filteredPayments.length} Transaksi)
          </h3>
          {metrics.unpaidCount > 0 && (
            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {metrics.unpaidCount} transaksi menunggu konfirmasi pelunasan
            </span>
          )}
        </div>

        {/* Mobile Cards View (< md) */}
        <div className="md:hidden divide-y divide-stone-100 dark:divide-stone-800">
          {filteredPayments.length === 0 ? (
            <div className="p-8 text-center text-xs text-stone-400">
              Tidak ada transaksi pembayaran yang sesuai dengan filter saat ini.
            </div>
          ) : (
            filteredPayments.map((ord) => (
              <div key={ord.id} className="p-4 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-stone-900 dark:text-stone-100 block">
                      {ord.orderNumber}
                    </span>
                    <span className="text-[11px] text-stone-400 block">
                      {formatIndoDate(ord.createdAt)}
                    </span>
                  </div>
                  {getPaymentBadge(ord.paymentStatus)}
                </div>

                <div className="flex items-center justify-between gap-2 bg-stone-50 dark:bg-stone-800/50 p-2.5 rounded-xl">
                  <div className="min-w-0">
                    <div className="font-semibold text-stone-900 dark:text-stone-100 truncate">
                      {ord.userName}
                    </div>
                    <div className="text-[11px] text-stone-400 truncate">{ord.paymentMethod}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-stone-400 block">Total</span>
                    <strong className="text-sm font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                      {formatRupiah(ord.finalAmount)}
                    </strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {ord.paymentStatus === 'unpaid' && (
                    <button
                      type="button"
                      onClick={() => onVerifyPayment(ord.id, 'paid')}
                      className="flex-1 min-h-[38px] px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Konfirmasi Lunas
                    </button>
                  )}

                  {ord.paymentStatus !== 'refunded' &&
                    (confirmRefundOrderId === ord.id ? (
                      <div className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2.5 py-1.5 rounded-xl">
                        <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                          Refund?
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onVerifyPayment(ord.id, 'refunded');
                            setConfirmRefundOrderId(null);
                          }}
                          className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRefundOrderId(null)}
                          className="px-2 py-0.5 bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 rounded text-[10px] cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRefundOrderId(ord.id)}
                        className="min-h-[38px] px-3 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        Refund
                      </button>
                    ))}

                  <button
                    type="button"
                    onClick={() => onInspectOrder(ord)}
                    className="min-h-[38px] px-3 py-1.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ml-auto"
                  >
                    <Eye className="w-3.5 h-3.5 text-amber-600" />
                    Detail
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-stone-50 dark:bg-stone-800/60 border-b border-stone-200 dark:border-stone-800 text-stone-500 font-semibold uppercase text-[10px]">
              <tr>
                <th className="p-4">No. Transaksi & Waktu</th>
                <th className="p-4">Pelanggan</th>
                <th className="p-4">Metode Pembayaran</th>
                <th className="p-4">Rincian Nominal</th>
                <th className="p-4">Total Dibayar</th>
                <th className="p-4">Status Pembayaran</th>
                <th className="p-4 text-right">Aksi Verifikasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-stone-400">
                    Tidak ada transaksi pembayaran yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((ord) => (
                  <tr key={ord.id} className="hover:bg-stone-50/50 dark:hover:bg-stone-800/30">
                    <td className="p-4">
                      <span className="font-mono font-bold text-stone-900 dark:text-stone-100 block">
                        {ord.orderNumber}
                      </span>
                      <span className="text-[11px] text-stone-400 block">
                        {formatIndoDate(ord.createdAt)}
                      </span>
                      {ord.paidAt && ord.paymentStatus === 'paid' && (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block">
                          Lunas: {formatIndoDate(ord.paidAt)}
                        </span>
                      )}
                    </td>

                    <td className="p-4">
                      <div className="font-semibold text-stone-900 dark:text-stone-100">
                        {ord.userName}
                      </div>
                      <div className="text-[11px] text-stone-400">{ord.userEmail}</div>
                    </td>

                    <td className="p-4">
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 font-semibold text-stone-800 dark:text-stone-200 text-[11px]">
                        {ord.paymentMethod}
                      </span>
                    </td>

                    <td className="p-4 tabular-nums text-[11px] text-stone-500 space-y-0.5">
                      <div>Produk: {formatRupiah(ord.totalAmount)}</div>
                      <div>Ongkir: {ord.shippingFee === 0 ? 'Gratis' : formatRupiah(ord.shippingFee)}</div>
                      {ord.discountAmount > 0 && (
                        <div className="text-emerald-600">Diskon: -{formatRupiah(ord.discountAmount)}</div>
                      )}
                    </td>

                    <td className="p-4">
                      <strong className="text-sm font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                        {formatRupiah(ord.finalAmount)}
                      </strong>
                    </td>

                    <td className="p-4">{getPaymentBadge(ord.paymentStatus)}</td>

                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {ord.paymentStatus === 'unpaid' && (
                          <button
                            type="button"
                            onClick={() => onVerifyPayment(ord.id, 'paid')}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Konfirmasi Lunas
                          </button>
                        )}

                        {ord.paymentStatus !== 'refunded' && (
                          confirmRefundOrderId === ord.id ? (
                            <div className="inline-flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2 py-1 rounded-lg">
                              <span className="text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                                Yakin Refund?
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  onVerifyPayment(ord.id, 'refunded');
                                  setConfirmRefundOrderId(null);
                                }}
                                className="px-2 py-0.5 bg-rose-600 text-white rounded text-[10px] font-bold cursor-pointer"
                              >
                                Ya
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRefundOrderId(null)}
                                className="px-1.5 py-0.5 bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-200 rounded text-[10px] cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmRefundOrderId(ord.id)}
                              className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Refund
                            </button>
                          )
                        )}

                        <button
                          type="button"
                          onClick={() => onInspectOrder(ord)}
                          className="px-2.5 py-1.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-amber-600" />
                          Detail
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

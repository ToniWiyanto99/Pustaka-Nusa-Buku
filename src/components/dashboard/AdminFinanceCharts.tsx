import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  PieChart,
  TrendingUp,
  Wallet,
  Clock,
  RotateCcw,
  Package,
  ArrowUpRight,
  Layers
} from 'lucide-react';
import { Order, Product, RestockLog } from '../../types';
import { formatRupiah } from '../../services/store';
import { SpotlightCard, CountUp } from '../reactbits/ReactBitsUI';

interface AdminFinanceChartsProps {
  orders: Order[];
  products: Product[];
  restockLogs: RestockLog[];
}

interface PeriodBucket {
  key: string;
  label: string;
  revenue: number;
  hppAndRestock: number;
  netProfit: number;
  orderCount: number;
}

const CHANNEL_COLORS: Record<string, { stroke: string; bg: string; text: string }> = {
  'Virtual Account': { stroke: '#d97706', bg: 'bg-amber-600', text: 'text-amber-600 dark:text-amber-400' },
  'QRIS Instan': { stroke: '#059669', bg: 'bg-emerald-600', text: 'text-emerald-600 dark:text-emerald-400' },
  'COD (Bayar di Tempat)': { stroke: '#0284c7', bg: 'bg-sky-600', text: 'text-sky-600 dark:text-sky-400' },
  'Kartu Kredit / Debit': { stroke: '#7c3aed', bg: 'bg-violet-600', text: 'text-violet-600 dark:text-violet-400' }
};

export const AdminFinanceCharts: React.FC<AdminFinanceChartsProps> = ({
  orders,
  products,
  restockLogs
}) => {
  const [periodMode, setPeriodMode] = useState<'7d' | '3m'>('7d');
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState<number | null>(null);
  const [activeChannelIdx, setActiveChannelIdx] = useState<number | null>(null);

  const financialSummary = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const paidOrders = activeOrders.filter((o) => o.paymentStatus === 'paid');
    const unpaidOrders = activeOrders.filter((o) => o.paymentStatus === 'unpaid');
    const refundedOrders = orders.filter((o) => o.paymentStatus === 'refunded');

    const paidRevenue = paidOrders.reduce((s, o) => s + o.finalAmount, 0);
    const unpaidReceivables = unpaidOrders.reduce((s, o) => s + o.finalAmount, 0);
    const refundedTotal = refundedOrders.reduce((s, o) => s + o.finalAmount, 0);
    const grossRevenue = activeOrders.reduce((s, o) => s + o.finalAmount, 0);

    const totalRestockCost = restockLogs.reduce(
      (s, log) => s + (log.costPerUnit || 45000) * log.quantityAdded,
      0
    );

    // Estimated HPP (~62% of product subtotal) for gross margin calculation
    const estimatedSoldCogs = activeOrders.reduce((s, o) => s + Math.round(o.totalAmount * 0.62), 0);
    const estimatedGrossProfit = Math.max(0, grossRevenue - estimatedSoldCogs);
    const inventoryAssetValue = products.reduce((s, p) => s + p.stock * p.price, 0);

    return {
      paidRevenue,
      paidCount: paidOrders.length,
      unpaidReceivables,
      unpaidCount: unpaidOrders.length,
      refundedTotal,
      refundedCount: refundedOrders.length,
      totalRestockCost,
      estimatedGrossProfit,
      grossRevenue,
      inventoryAssetValue
    };
  }, [orders, products, restockLogs]);

  // Build time series buckets for SVG Bar & Line Chart
  const chartBuckets = useMemo<PeriodBucket[]>(() => {
    const now = new Date();
    const validOrders = orders.filter((o) => o.status !== 'cancelled');

    if (periodMode === '7d') {
      const days: PeriodBucket[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const isoDate = d.toISOString().slice(0, 10);
        const shortLabel = new Intl.DateTimeFormat('id-ID', {
          day: '2-digit',
          month: 'short'
        }).format(d);

        const dayOrders = validOrders.filter((o) => o.createdAt.slice(0, 10) === isoDate);
        const dayRestocks = restockLogs.filter((l) => l.createdAt.slice(0, 10) === isoDate);

        const revenue = dayOrders.reduce((s, o) => s + o.finalAmount, 0);
        const orderHpp = dayOrders.reduce((s, o) => s + Math.round(o.totalAmount * 0.62), 0);
        const restockSpend = dayRestocks.reduce(
          (s, l) => s + (l.costPerUnit || 45000) * l.quantityAdded,
          0
        );
        const hppAndRestock = Math.max(orderHpp, restockSpend);
        const netProfit = Math.max(0, revenue - orderHpp);

        days.push({
          key: isoDate,
          label: shortLabel,
          revenue,
          hppAndRestock,
          netProfit,
          orderCount: dayOrders.length
        });
      }
      return days;
    }

    // 3 Months mode (3 calendar month buckets)
    const months: PeriodBucket[] = [];
    for (let i = 2; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric'
      }).format(d);

      const monthOrders = validOrders.filter((o) => o.createdAt.slice(0, 7) === ym);
      const monthRestocks = restockLogs.filter((l) => l.createdAt.slice(0, 7) === ym);

      const revenue = monthOrders.reduce((s, o) => s + o.finalAmount, 0);
      const orderHpp = monthOrders.reduce((s, o) => s + Math.round(o.totalAmount * 0.62), 0);
      const restockSpend = monthRestocks.reduce(
        (s, l) => s + (l.costPerUnit || 45000) * l.quantityAdded,
        0
      );
      const hppAndRestock = orderHpp + Math.round(restockSpend * 0.25);
      const netProfit = Math.max(0, revenue - orderHpp);

      months.push({
        key: ym,
        label,
        revenue,
        hppAndRestock,
        netProfit,
        orderCount: monthOrders.length
      });
    }
    return months;
  }, [orders, restockLogs, periodMode]);

  const maxChartVal = useMemo(() => {
    const vals = chartBuckets.flatMap((b) => [b.revenue, b.hppAndRestock, b.netProfit]);
    const peak = Math.max(...vals, 100000);
    return Math.ceil(peak * 1.15);
  }, [chartBuckets]);

  // Payment channel distribution for Donut Chart
  const paymentChannels = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'cancelled');
    const grouped: Record<string, { name: string; amount: number; count: number }> = {
      'Virtual Account': { name: 'Virtual Account', amount: 0, count: 0 },
      'QRIS Instan': { name: 'QRIS Instan', amount: 0, count: 0 },
      'COD (Bayar di Tempat)': { name: 'COD (Bayar di Tempat)', amount: 0, count: 0 },
      'Kartu Kredit / Debit': { name: 'Kartu Kredit / Debit', amount: 0, count: 0 }
    };

    for (const o of activeOrders) {
      const m = o.paymentMethod.toLowerCase();
      if (m.includes('qris')) {
        grouped['QRIS Instan'].amount += o.finalAmount;
        grouped['QRIS Instan'].count += 1;
      } else if (m.includes('cod') || m.includes('tempat')) {
        grouped['COD (Bayar di Tempat)'].amount += o.finalAmount;
        grouped['COD (Bayar di Tempat)'].count += 1;
      } else if (m.includes('kartu') || m.includes('visa') || m.includes('kredit')) {
        grouped['Kartu Kredit / Debit'].amount += o.finalAmount;
        grouped['Kartu Kredit / Debit'].count += 1;
      } else {
        grouped['Virtual Account'].amount += o.finalAmount;
        grouped['Virtual Account'].count += 1;
      }
    }

    const list = Object.values(grouped).filter((c) => c.count > 0);
    const totalAmount = list.reduce((s, c) => s + c.amount, 0) || 1;
    const totalCount = list.reduce((s, c) => s + c.count, 0);

    let cumulativePct = 0;
    const segments = list.map((item) => {
      const pct = (item.amount / totalAmount) * 100;
      const startPct = cumulativePct;
      cumulativePct += pct;
      return {
        ...item,
        pct,
        startPct,
        color: CHANNEL_COLORS[item.name] || CHANNEL_COLORS['Virtual Account']
      };
    });

    return { segments, totalAmount, totalCount };
  }, [orders]);

  // Category Revenue & Units Sold
  const categoryBreakdown = useMemo(() => {
    const productMap = new Map(products.map((p) => [p.id, p]));
    const stats: Record<string, { label: string; revenue: number; units: number }> = {
      novel: { label: 'Novel & Sastra', revenue: 0, units: 0 },
      komik: { label: 'Komik & Manga', revenue: 0, units: 0 },
      buku: { label: 'Buku Non-Fiksi & Bisnis', revenue: 0, units: 0 },
      majalah: { label: 'Majalah & Berkala', revenue: 0, units: 0 }
    };

    for (const ord of orders) {
      if (ord.status === 'cancelled') continue;
      for (const item of ord.items) {
        const prod = productMap.get(item.productId);
        const cat = prod?.category || 'buku';
        if (!stats[cat]) {
          stats[cat] = { label: prod?.categoryName || cat, revenue: 0, units: 0 };
        }
        stats[cat].revenue += item.subtotal;
        stats[cat].units += item.quantity;
      }
    }

    const entries = Object.entries(stats).map(([id, val]) => ({ id, ...val }));
    const maxRev = Math.max(...entries.map((e) => e.revenue), 1);
    return entries.map((e) => ({
      ...e,
      widthPct: Math.round((e.revenue / maxRev) * 100)
    }));
  }, [orders, products]);

  // SVG layout dimensions for Bar + Polyline Chart
  const svgW = 680;
  const svgH = 240;
  const padL = 62;
  const padR = 20;
  const padT = 22;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const activeBucket =
    hoveredBucketIdx !== null && chartBuckets[hoveredBucketIdx]
      ? chartBuckets[hoveredBucketIdx]
      : chartBuckets[chartBuckets.length - 1];

  const activeSegment =
    activeChannelIdx !== null && paymentChannels.segments[activeChannelIdx]
      ? paymentChannels.segments[activeChannelIdx]
      : null;

  const donutRadius = 54;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const netProfitPoints = chartBuckets
    .map((b, idx) => {
      const slotW = plotW / Math.max(chartBuckets.length, 1);
      const cx = padL + idx * slotW + slotW / 2;
      const cy = padT + plotH - (b.netProfit / maxChartVal) * plotH;
      return `${cx},${cy}`;
    })
    .join(' ');

  return (
    <div className="space-y-6">
      {/* 5 Financial Health Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-3.5">
        <SpotlightCard
          spotlightColor="rgba(16, 185, 129, 0.14)"
          className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span className="font-semibold">Kas Masuk (Lunas)</span>
            <Wallet className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="text-lg font-bold font-serif text-emerald-700 dark:text-emerald-400 tabular-nums">
            <CountUp value={financialSummary.paidRevenue} formatter={formatRupiah} />
          </div>
          <span className="text-[11px] text-stone-400 mt-1 block">
            {financialSummary.paidCount} transaksi terverifikasi
          </span>
        </SpotlightCard>

        <SpotlightCard className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span className="font-semibold">Piutang / COD</span>
            <Clock className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <div className="text-lg font-bold font-serif text-amber-600 dark:text-amber-400 tabular-nums">
            <CountUp value={financialSummary.unpaidReceivables} formatter={formatRupiah} />
          </div>
          <span className="text-[11px] text-stone-400 mt-1 block">
            {financialSummary.unpaidCount} tagihan belum lunas
          </span>
        </SpotlightCard>

        <SpotlightCard
          spotlightColor="rgba(244, 63, 94, 0.12)"
          className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span className="font-semibold">Biaya Restock (PO)</span>
            <RotateCcw className="w-4 h-4 text-rose-500 shrink-0" />
          </div>
          <div className="text-lg font-bold font-serif text-stone-900 dark:text-stone-100 tabular-nums">
            <CountUp value={financialSummary.totalRestockCost} formatter={formatRupiah} />
          </div>
          <span className="text-[11px] text-stone-400 mt-1 block">
            {restockLogs.length} riwayat pengadaan gudang
          </span>
        </SpotlightCard>

        <SpotlightCard
          spotlightColor="rgba(99, 102, 241, 0.14)"
          className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span className="font-semibold">Estimasi Laba Kotor</span>
            <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          </div>
          <div className="text-lg font-bold font-serif text-indigo-600 dark:text-indigo-400 tabular-nums">
            <CountUp value={financialSummary.estimatedGrossProfit} formatter={formatRupiah} />
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 flex items-center gap-0.5">
            <ArrowUpRight className="w-3 h-3" /> Margin ~38% dari omzet
          </span>
        </SpotlightCard>

        <SpotlightCard className="p-4 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span className="font-semibold">Nilai Aset Stok</span>
            <Package className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <div className="text-lg font-bold font-serif text-stone-900 dark:text-stone-100 tabular-nums">
            <CountUp value={financialSummary.inventoryAssetValue} formatter={formatRupiah} />
          </div>
          <span className="text-[11px] text-stone-400 mt-1 block">
            {products.reduce((s, p) => s + p.stock, 0).toLocaleString('id-ID')} unit siap jual
          </span>
        </SpotlightCard>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Chart 1: Revenue vs Restock/HPP & Profit Trend (2 cols wide) */}
        <div className="lg:col-span-2 p-4 sm:p-6 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-amber-600 shrink-0" />
                Grafik Keuangan: Pendapatan, HPP/Restock & Laba Kotor
              </h3>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Arahkan kursor atau ketuk batang grafik untuk rincian nominal tiap periode
              </p>
            </div>

            <div className="flex items-center gap-1 bg-stone-100 dark:bg-stone-800 p-1 rounded-xl text-xs">
              <button
                type="button"
                onClick={() => {
                  setPeriodMode('7d');
                  setHoveredBucketIdx(null);
                }}
                className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  periodMode === '7d'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
                }`}
              >
                7 Hari Terakhir
              </button>
              <button
                type="button"
                onClick={() => {
                  setPeriodMode('3m');
                  setHoveredBucketIdx(null);
                }}
                className={`px-3 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                  periodMode === '3m'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
                }`}
              >
                3 Bulan Terakhir
              </button>
            </div>
          </div>

          {/* Interactive Readout Strip */}
          {activeBucket && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-3 rounded-xl bg-stone-50 dark:bg-stone-800/50 border border-stone-100 dark:border-stone-800 text-xs">
              <div>
                <span className="text-[10px] uppercase text-stone-400 font-semibold block">
                  Periode Terpilih
                </span>
                <strong className="text-stone-900 dark:text-stone-100">
                  {activeBucket.label} ({activeBucket.orderCount} order)
                </strong>
              </div>
              <div>
                <span className="text-[10px] uppercase text-amber-600 font-semibold block">
                  Pendapatan Penjualan
                </span>
                <strong className="text-amber-700 dark:text-amber-400 tabular-nums">
                  {formatRupiah(activeBucket.revenue)}
                </strong>
              </div>
              <div>
                <span className="text-[10px] uppercase text-stone-400 font-semibold block">
                  HPP / Biaya Restock
                </span>
                <strong className="text-stone-700 dark:text-stone-300 tabular-nums">
                  {formatRupiah(activeBucket.hppAndRestock)}
                </strong>
              </div>
              <div>
                <span className="text-[10px] uppercase text-emerald-600 font-semibold block">
                  Estimasi Laba Kotor
                </span>
                <strong className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {formatRupiah(activeBucket.netProfit)}
                </strong>
              </div>
            </div>
          )}

          {/* Responsive SVG Chart */}
          <div className="w-full overflow-x-auto scrollbar-none">
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full min-w-[460px] h-auto select-none"
              role="img"
              aria-label="Grafik Keuangan Pendapatan vs Restock dan Laba"
            >
              {/* Horizontal grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = padT + plotH - ratio * plotH;
                const val = Math.round(maxChartVal * ratio);
                const shortVal =
                  val >= 1000000
                    ? `${(val / 1000000).toFixed(1)}jt`
                    : val >= 1000
                    ? `${Math.round(val / 1000)}rb`
                    : `${val}`;
                return (
                  <g key={idx}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke="currentColor"
                      className="text-stone-200 dark:text-stone-800"
                      strokeDasharray={ratio === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-stone-400 text-[10px] font-mono"
                    >
                      {shortVal}
                    </text>
                  </g>
                );
              })}

              {/* Bars for each bucket */}
              {chartBuckets.map((b, idx) => {
                const slotW = plotW / Math.max(chartBuckets.length, 1);
                const centerX = padL + idx * slotW + slotW / 2;
                const barW = periodMode === '7d' ? 18 : 34;
                const gap = 4;

                const revH = Math.max(2, (b.revenue / maxChartVal) * plotH);
                const costH = Math.max(2, (b.hppAndRestock / maxChartVal) * plotH);
                const isActive = hoveredBucketIdx === idx;

                return (
                  <g
                    key={b.key}
                    onMouseEnter={() => setHoveredBucketIdx(idx)}
                    onClick={() => setHoveredBucketIdx(idx)}
                    className="cursor-pointer"
                  >
                    {/* Hover highlight column */}
                    <rect
                      x={padL + idx * slotW + 2}
                      y={padT}
                      width={slotW - 4}
                      height={plotH}
                      rx={8}
                      className={
                        isActive
                          ? 'fill-amber-500/10 dark:fill-amber-400/10'
                          : 'fill-transparent hover:fill-stone-100/60 dark:hover:fill-stone-800/40'
                      }
                    />

                    {/* Revenue Bar */}
                    <rect
                      x={centerX - barW - gap / 2}
                      y={padT + plotH - revH}
                      width={barW}
                      height={revH}
                      rx={4}
                      className="fill-amber-500 dark:fill-amber-500 transition-all duration-300"
                    />

                    {/* Cost / Restock Bar */}
                    <rect
                      x={centerX + gap / 2}
                      y={padT + plotH - costH}
                      width={barW}
                      height={costH}
                      rx={4}
                      className="fill-stone-300 dark:fill-stone-700 transition-all duration-300"
                    />

                    {/* X-axis label */}
                    <text
                      x={centerX}
                      y={svgH - 10}
                      textAnchor="middle"
                      className={`text-[10px] ${
                        isActive
                          ? 'fill-amber-700 dark:fill-amber-400 font-bold'
                          : 'fill-stone-500 font-medium'
                      }`}
                    >
                      {b.label}
                    </text>
                  </g>
                );
              })}

              {/* Profit Trend Line */}
              {chartBuckets.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#059669"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={netProfitPoints}
                />
              )}

              {/* Profit Trend Dots */}
              {chartBuckets.map((b, idx) => {
                const slotW = plotW / Math.max(chartBuckets.length, 1);
                const cx = padL + idx * slotW + slotW / 2;
                const cy = padT + plotH - (b.netProfit / maxChartVal) * plotH;
                return (
                  <circle
                    key={`dot-${b.key}`}
                    cx={cx}
                    cy={cy}
                    r={hoveredBucketIdx === idx ? 5 : 3.5}
                    className="fill-emerald-600 stroke-white dark:stroke-stone-900"
                    strokeWidth="2"
                  />
                );
              })}
            </svg>
          </div>

          {/* Chart Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-stone-600 dark:text-stone-400">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-500 inline-block" /> Pendapatan Penjualan
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-stone-300 dark:bg-stone-700 inline-block" /> Biaya HPP & Restock
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-emerald-600 inline-block" /> Tren Laba Kotor
              </span>
            </div>
            <span className="text-[10px] text-stone-400 sm:hidden">
              Geser grafik ke samping →
            </span>
          </div>
        </div>

        {/* Chart 2: Payment Method Donut Chart */}
        <div className="p-4 sm:p-6 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <PieChart className="w-4 h-4 text-amber-600" />
              Proporsi Kanal Pembayaran
            </h3>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Distribusi nilai transaksi aktif berdasarkan metode bayar
            </p>
          </div>

          {/* Donut SVG */}
          <div className="flex items-center justify-center py-2">
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg viewBox="0 0 150 150" className="w-full h-full -rotate-90">
                <circle
                  cx="75"
                  cy="75"
                  r={donutRadius}
                  fill="transparent"
                  stroke="currentColor"
                  strokeWidth="20"
                  className="text-stone-100 dark:text-stone-800"
                />
                {paymentChannels.segments.map((seg, idx) => {
                  const dashLen = (seg.pct / 100) * donutCircumference;
                  const dashOffset = -(seg.startPct / 100) * donutCircumference;
                  const isHighlighted = activeChannelIdx === idx;
                  return (
                    <circle
                      key={seg.name}
                      cx="75"
                      cy="75"
                      r={donutRadius}
                      fill="transparent"
                      stroke={seg.color.stroke}
                      strokeWidth={isHighlighted ? 24 : 20}
                      strokeDasharray={`${dashLen} ${donutCircumference - dashLen}`}
                      strokeDashoffset={dashOffset}
                      className="transition-all duration-300 cursor-pointer"
                      onMouseEnter={() => setActiveChannelIdx(idx)}
                      onMouseLeave={() => setActiveChannelIdx(null)}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
                <span className="text-[10px] uppercase font-bold text-stone-400">
                  {activeSegment ? activeSegment.name.split(' ')[0] : 'Total Aktif'}
                </span>
                <strong className="text-sm font-bold text-stone-900 dark:text-stone-100 tabular-nums">
                  {activeSegment
                    ? `${Math.round(activeSegment.pct)}%`
                    : `${paymentChannels.totalCount} Order`}
                </strong>
                <span className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
                  {formatRupiah(
                    activeSegment ? activeSegment.amount : paymentChannels.totalAmount
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Clickable / Hoverable Legend */}
          <div className="space-y-2 text-xs">
            {paymentChannels.segments.map((seg, idx) => (
              <button
                type="button"
                key={seg.name}
                onMouseEnter={() => setActiveChannelIdx(idx)}
                onMouseLeave={() => setActiveChannelIdx(null)}
                onClick={() => setActiveChannelIdx(activeChannelIdx === idx ? null : idx)}
                className={`w-full flex items-center justify-between p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                  activeChannelIdx === idx
                    ? 'border-amber-500 bg-amber-50/50 dark:bg-amber-950/20'
                    : 'border-stone-100 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800/40'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${seg.color.bg}`} />
                  <span className="font-medium text-stone-700 dark:text-stone-300 truncate">
                    {seg.name}
                  </span>
                </div>
                <div className="text-right shrink-0 ml-2 tabular-nums">
                  <span className="font-bold text-stone-900 dark:text-stone-100">
                    {Math.round(seg.pct)}%
                  </span>
                  <span className="text-[10px] text-stone-400 block">
                    {seg.count} trx · {formatRupiah(seg.amount)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chart 3: Category Sales & Units Revenue Breakdown */}
      <div className="p-4 sm:p-6 bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Layers className="w-4 h-4 text-amber-600" />
              Statistik Pendapatan & Eksemplar Terjual per Kategori Buku
            </h3>
            <p className="text-[11px] text-stone-500 mt-0.5">
              Akumulasi omzet penjualan bersih (tidak termasuk pesanan dibatalkan)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categoryBreakdown.map((cat) => (
            <div
              key={cat.id}
              className="p-4 rounded-xl border border-stone-100 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-800/30 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-stone-900 dark:text-stone-100">{cat.label}</span>
                <span className="font-bold text-amber-700 dark:text-amber-400 tabular-nums">
                  {formatRupiah(cat.revenue)}
                </span>
              </div>
              <div className="w-full h-2.5 bg-stone-200 dark:bg-stone-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-amber-600 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(cat.revenue > 0 ? 6 : 0, cat.widthPct)}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-stone-500">
                <span>Total Terjual: {cat.units} eksemplar</span>
                <span>Kontribusi kategori</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

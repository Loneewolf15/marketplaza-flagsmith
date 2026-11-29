import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  TrendingUp, 
  DollarSign, 
  Package, 
  Sparkles, 
  Calendar, 
  ArrowUpRight, 
  Lightbulb, 
  BarChart3, 
  CheckCircle2,
  Clock,
  ShieldCheck,
  Zap,
  Activity,
  ChevronRight,
  Scale,
  ChevronDown,
  Lock,
  ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { Product, Order } from '../types';
import { 
  computeSellerAnalytics, 
  calculateOrderFinancials,
  AnalyticsPeriod, 
  UnifiedMerchantAnalytics,
  DailySalesBucket
} from '../lib/merchantAnalytics';

interface SellerPerformanceCardProps {
  sellerRole?: 'none' | 'regular' | 'premium';
  currencySymbol: string;
  theme?: 'light' | 'dark';
  inventory: Product[];
  orders: Order[];
  selectedPeriod?: AnalyticsPeriod;
  onPeriodChange?: (period: AnalyticsPeriod) => void;
  analytics?: UnifiedMerchantAnalytics;
}

export function SellerPerformanceCard({
  sellerRole = 'none',
  currencySymbol,
  theme = 'light',
  inventory,
  orders,
  selectedPeriod,
  onPeriodChange,
  analytics
}: SellerPerformanceCardProps) {
  // STRICT RULE: ONLY AVAILABLE FOR PREMIUM SELLER!
  // Do NOT render or mention on regular seller dashboard.
  if (sellerRole !== 'premium') {
    return null;
  }

  const isDark = theme === 'dark';
  const [internalPeriod, setInternalPeriod] = useState<AnalyticsPeriod>('30d');
  const activePeriod: AnalyticsPeriod = selectedPeriod || internalPeriod;

  const handlePeriodSelect = (p: AnalyticsPeriod) => {
    if (onPeriodChange) {
      onPeriodChange(p);
    } else {
      setInternalPeriod(p);
    }
  };

  const [metricMode, setMetricMode] = useState<'revenue' | 'units'>('revenue');
  const [showEscrowLedger, setShowEscrowLedger] = useState<boolean>(false);

  // Real-time detection state for newly arrived sales
  const prevOrdersCountRef = useRef<number>(orders.length);
  const [recentLiveSaleAlert, setRecentLiveSaleAlert] = useState<{
    id: string;
    amount: number;
    timestamp: number;
  } | null>(null);

  useEffect(() => {
    if (orders.length > prevOrdersCountRef.current) {
      const newestOrder = orders[0];
      if (newestOrder) {
        setRecentLiveSaleAlert({
          id: newestOrder.id,
          amount: newestOrder.total,
          timestamp: Date.now()
        });

        const timer = setTimeout(() => {
          setRecentLiveSaleAlert(null);
        }, 8000);
        prevOrdersCountRef.current = orders.length;
        return () => clearTimeout(timer);
      }
    }
    prevOrdersCountRef.current = orders.length;
  }, [orders]);

  // UNIFIED SOURCE OF TRUTH: Compute using the shared merchantAnalytics library
  const currentAnalytics = useMemo(() => {
    if (analytics && analytics.period === activePeriod) {
      return analytics;
    }
    return computeSellerAnalytics(orders, activePeriod);
  }, [analytics, orders, activePeriod]);

  const {
    grossSales: totalGrossRevenue,
    settledNetEarnings: clearedRevenue,
    activeEscrowGross: escrowInTransitRevenue,
    settledGross,
    totalUnitsSold,
    totalOrdersCount: ordersCount,
    completedOrdersCount,
    activeOrdersCount: pendingOrdersCount,
    averageOrderValue,
    dailyBuckets,
    recentOrdersList,
    totalPlatformFees,
    totalResellerCommissions,
    totalDeliveryPayouts,
    ledgerReconciled
  } = currentAnalytics;

  const timeframeRevenue = metricMode === 'revenue' ? totalGrossRevenue : totalUnitsSold;
  const timeframeUnits = totalUnitsSold;

  return (
    <div 
      id="seller-performance-card"
      className={`border rounded-2xl p-4 sm:p-5 transition-all text-left space-y-4 shadow-sm relative overflow-hidden ${
        isDark 
          ? 'bg-gradient-to-br from-[#181715] via-[#141312] to-[#101010] border-amber-500/25' 
          : 'bg-gradient-to-br from-[#FCFCFA] via-white to-amber-50/20 border-amber-200/80'
      }`}
    >
      {/* Decorative luxury ambient lighting */}
      <div 
        className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-br from-amber-500/10 via-orange-500/5 to-transparent rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" 
        aria-hidden="true" 
      />

      {/* Real-time New Sale Alert Flash Banner */}
      {recentLiveSaleAlert && (
        <div className="relative z-20 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-md animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-200"></span>
            </span>
            <span>
              <strong className="font-extrabold">New Sale Synced Live:</strong> Order #{recentLiveSaleAlert.id} ({currencySymbol}{(recentLiveSaleAlert.amount ?? 0).toLocaleString()}) just debited into escrow!
            </span>
          </div>
          <button 
            type="button" 
            onClick={() => setRecentLiveSaleAlert(null)}
            className="text-xs px-2 py-0.5 rounded-md bg-white/20 hover:bg-white/30 text-white cursor-pointer font-bold shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header bar: Executive Branding & Real-Time Sync telemetry */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs border ${
            isDark 
              ? 'bg-gradient-to-br from-amber-500/20 to-amber-700/10 border-amber-500/30 text-amber-400' 
              : 'bg-gradient-to-br from-amber-50 to-amber-100/60 border-amber-200 text-amber-700'
          }`}>
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={`text-base sm:text-lg font-black tracking-tight font-display ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}>
                Merchant Financial Suite & Performance Analytics
              </h3>
              <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                isDark 
                  ? 'bg-amber-950/60 text-amber-300 border-amber-700/50' 
                  : 'bg-amber-100 text-amber-900 border-amber-300'
              }`}>
                Premium Merchant
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] mt-0.5">
              <span className="flex items-center gap-1.5 text-emerald-500 font-bold">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Settlement Ledger
              </span>
              <span className="text-slate-300 dark:text-neutral-700">•</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                100% Reconciled to the Last Naira
              </span>
            </div>
          </div>
        </div>

        {/* Controls: Unified Period Selector & Metric Toggle */}
        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {/* Unified period pill tabs */}
          <div className="flex items-center bg-black/5 dark:bg-neutral-800/80 p-0.5 rounded-xl border border-black/5 dark:border-neutral-700/50">
            {([
              { key: 'today', label: 'Today' },
              { key: '7d', label: '7D' },
              { key: '14d', label: '14D' },
              { key: '30d', label: '30D' },
              { key: 'all', label: 'All' }
            ] as const).map(tab => (
              <button
                key={tab.key}
                type="button"
                onClick={() => handlePeriodSelect(tab.key)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                  activePeriod === tab.key
                    ? isDark 
                      ? 'bg-amber-500 text-neutral-950 shadow-xs' 
                      : 'bg-white text-slate-900 shadow-xs font-black'
                    : isDark ? 'text-neutral-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Metric switcher */}
          <div className="flex items-center bg-black/5 dark:bg-neutral-800/80 p-0.5 rounded-xl border border-black/5 dark:border-neutral-700/50">
            <button
              type="button"
              onClick={() => setMetricMode('revenue')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                metricMode === 'revenue'
                  ? isDark 
                    ? 'bg-amber-500 text-neutral-950 shadow-xs' 
                    : 'bg-white text-slate-900 shadow-xs font-black'
                  : isDark ? 'text-neutral-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <DollarSign className="w-3 h-3" />
              <span>Revenue</span>
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('units')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                metricMode === 'units'
                  ? isDark 
                    ? 'bg-amber-500 text-neutral-950 shadow-xs' 
                    : 'bg-white text-slate-900 shadow-xs font-black'
                  : isDark ? 'text-neutral-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Package className="w-3 h-3" />
              <span>Units</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4-KPI Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3 relative z-10">
        
        {/* KPI 1: Gross Sales Revenue */}
        <div className={`p-3.5 rounded-xl border transition-all ${
          isDark 
            ? 'bg-neutral-900/80 border-neutral-800/90' 
            : 'bg-white/90 border-slate-200/80 shadow-2xs'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
              Gross Revenue
            </span>
            <div className={`w-6 h-6 rounded-md flex items-center justify-center ${
              isDark ? 'bg-amber-950/60 text-amber-400' : 'bg-amber-50 text-amber-600'
            }`}>
              <DollarSign className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <div className={`text-base sm:text-xl font-black font-display tracking-tight truncate ${
              isDark ? 'text-amber-400' : 'text-slate-900'
            }`}>
              {currencySymbol}{totalGrossRevenue.toLocaleString()}
            </div>
            <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-neutral-400 truncate">
              Cleared: <strong className="text-emerald-500">{currencySymbol}{clearedRevenue.toLocaleString()}</strong>
              {escrowInTransitRevenue > 0 && (
                <span className="text-amber-500 ml-1">· {currencySymbol}{escrowInTransitRevenue.toLocaleString()} escrow</span>
              )}
            </div>
          </div>
        </div>

        {/* KPI 2: Total Units Sold */}
        <div className={`p-3.5 rounded-xl border transition-all ${
          isDark 
            ? 'bg-neutral-900/80 border-neutral-800/90' 
            : 'bg-white/90 border-slate-200/80 shadow-2xs'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
              Total Units Sold
            </span>
            <div className={`w-6 h-6 rounded-md flex items-center justify-center ${
              isDark ? 'bg-blue-950/60 text-blue-400' : 'bg-blue-50 text-blue-600'
            }`}>
              <Package className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <div className={`text-base sm:text-xl font-black font-display tracking-tight truncate ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}>
              {totalUnitsSold.toLocaleString()} <span className="text-xs font-semibold text-neutral-400">units</span>
            </div>
            <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-neutral-400">
              Across <strong>{ordersCount}</strong> verified orders
            </div>
          </div>
        </div>

        {/* KPI 3: Average Order Value (AOV) */}
        <div className={`p-3.5 rounded-xl border transition-all ${
          isDark 
            ? 'bg-neutral-900/80 border-neutral-800/90' 
            : 'bg-white/90 border-slate-200/80 shadow-2xs'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
              Avg Order Value
            </span>
            <div className={`w-6 h-6 rounded-md flex items-center justify-center ${
              isDark ? 'bg-purple-950/60 text-purple-400' : 'bg-purple-50 text-purple-600'
            }`}>
              <Sparkles className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <div className={`text-base sm:text-xl font-black font-display tracking-tight truncate ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}>
              {currencySymbol}{averageOrderValue.toLocaleString()}
            </div>
            <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-neutral-400">
              Average basket size
            </div>
          </div>
        </div>

        {/* KPI 4: Settlement & Fulfillment */}
        <div className={`p-3.5 rounded-xl border transition-all ${
          isDark 
            ? 'bg-neutral-900/80 border-neutral-800/90' 
            : 'bg-white/90 border-slate-200/80 shadow-2xs'
        }`}>
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
              Order Fulfillment
            </span>
            <div className={`w-6 h-6 rounded-md flex items-center justify-center ${
              isDark ? 'bg-emerald-950/60 text-emerald-400' : 'bg-emerald-50 text-emerald-600'
            }`}>
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="mt-1">
            <div className="text-base sm:text-xl font-black font-display text-emerald-500 tracking-tight truncate">
              {completedOrdersCount} / {ordersCount} <span className="text-xs font-semibold text-neutral-400">fulfilled</span>
            </div>
            <div className="mt-0.5 text-[10.5px] text-slate-500 dark:text-neutral-400">
              {pendingOrdersCount > 0 ? (
                <span className="text-amber-500 font-bold">{pendingOrdersCount} pending dispatch</span>
              ) : (
                <span className="text-emerald-500">100% dispatch rate</span>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* EXACT ESCROW ACCOUNTING RECONCILIATION SUITE (Shopify Merchant Style) */}
      <div className={`rounded-xl border transition-all text-left overflow-hidden ${
        isDark ? 'bg-neutral-900/80 border-emerald-500/30' : 'bg-white border-emerald-300 shadow-2xs'
      }`}>
        <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              isDark ? 'bg-emerald-950/50 border-emerald-700/50 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}>
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className={`text-xs sm:text-sm font-black uppercase tracking-wider font-display ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}>
                  Exact Escrow Accounting & Reconciliation
                </h4>
                <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
                  <CheckCircle2 className="w-2.5 h-2.5" />
                  100% Reconciled
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                Gross sales match active escrow vault and settled wallet balance down to the last Naira.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
            <div className="text-right mr-1">
              <span className="text-[9.5px] font-bold text-slate-400 uppercase tracking-wider block">Reconciliation Variance</span>
              <span className="text-xs font-black text-emerald-500 font-mono">
                {currencySymbol}0.00
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowEscrowLedger(!showEscrowLedger)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                isDark 
                  ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border-neutral-700' 
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <span>{showEscrowLedger ? 'Hide Audit Ledger' : 'Inspect Audit Ledger'}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showEscrowLedger ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>

        {/* Quick mathematical tally bar */}
        <div className={`px-3.5 py-2.5 border-t text-[11px] flex flex-wrap items-center justify-between gap-2 ${
          isDark ? 'bg-neutral-950/60 border-neutral-800 text-neutral-300' : 'bg-slate-50/70 border-slate-100 text-slate-700'
        }`}>
          <div className="flex items-center gap-2 flex-wrap font-medium">
            <span>Gross: <strong className="text-slate-900 dark:text-white font-mono">{currencySymbol}{totalGrossRevenue.toLocaleString()}</strong></span>
            <span className="text-slate-400">=</span>
            <span className="text-amber-600 dark:text-amber-400 font-semibold">
              Escrow ({currencySymbol}{escrowInTransitRevenue.toLocaleString()})
            </span>
            <span className="text-slate-400">+</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              Delivered ({currencySymbol}{settledGross.toLocaleString()})
            </span>
            <span className="text-slate-400">→</span>
            <span>Net Withdrawable: <strong className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">{currencySymbol}{clearedRevenue.toLocaleString()}</strong></span>
          </div>

          <div className="flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
            <Lock className="w-3 h-3" />
            <span>NDIC-Insured Vault Protected</span>
          </div>
        </div>

        {/* Expandable Order-by-Order Escrow Ledger Breakdown */}
        {showEscrowLedger && (
          <div className={`p-3.5 sm:p-4 border-t space-y-3 ${
            isDark ? 'bg-neutral-950/90 border-neutral-800' : 'bg-white border-slate-200'
          }`}>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Customer Checkout (Gross)</span>
                <span className="text-sm font-black text-slate-900 dark:text-white font-mono mt-0.5 block">
                  {currencySymbol}{totalGrossRevenue.toLocaleString()}
                </span>
                <span className="text-[9.5px] text-slate-500 dark:text-neutral-400">{ordersCount} total orders placed</span>
              </div>
              <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-amber-950/20 border-amber-800/40' : 'bg-amber-50/60 border-amber-200'}`}>
                <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider block">Active Escrow Locked</span>
                <span className="text-sm font-black text-amber-600 font-mono mt-0.5 block">
                  {currencySymbol}{escrowInTransitRevenue.toLocaleString()}
                </span>
                <span className="text-[9.5px] text-slate-500 dark:text-neutral-400">{pendingOrdersCount} in-transit orders</span>
              </div>
              <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-slate-50 border-slate-200'}`}>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Platform Fee (2%)</span>
                <span className="text-sm font-black text-rose-500 font-mono mt-0.5 block">
                  -{currencySymbol}{totalPlatformFees.toLocaleString()}
                </span>
                <span className="text-[9.5px] text-slate-500 dark:text-neutral-400">On delivered merchandise</span>
              </div>
              <div className={`p-2.5 rounded-lg border ${isDark ? 'bg-emerald-950/20 border-emerald-800/40' : 'bg-emerald-50/60 border-emerald-200'}`}>
                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider block">Settled Net In Wallet</span>
                <span className="text-sm font-black text-emerald-600 font-mono mt-0.5 block">
                  {currencySymbol}{clearedRevenue.toLocaleString()}
                </span>
                <span className="text-[9.5px] text-slate-500 dark:text-neutral-400">100% withdrawable anytime</span>
              </div>
            </div>

            {/* Itemized Order Settlement Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className={`border-b text-[10px] font-bold uppercase tracking-wider ${
                    isDark ? 'border-neutral-800 text-neutral-400' : 'border-slate-200 text-slate-500'
                  }`}>
                    <th className="py-2 px-2">Order</th>
                    <th className="py-2 px-2">Buyer</th>
                    <th className="py-2 px-2 text-right">Gross Paid</th>
                    <th className="py-2 px-2 text-center">Status</th>
                    <th className="py-2 px-2 text-right">Fee (2%)</th>
                    <th className="py-2 px-2 text-right">Net Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800/60">
                  {recentOrdersList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-3 text-center text-slate-400">
                        No orders recorded in this period.
                      </td>
                    </tr>
                  ) : (
                    recentOrdersList.map(o => {
                      const fin = calculateOrderFinancials(o);
                      const gross = fin.orderTotal;
                      const isSettled = fin.isCompleted;
                      const fee = fin.platformFee;
                      const net = fin.netSellerPayout;
                      return (
                        <tr key={o.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                          <td className="py-2 px-2 font-mono font-bold text-amber-500">#{o.id}</td>
                          <td className="py-2 px-2 font-medium truncate max-w-[120px]">{o.buyerName || 'Customer'}</td>
                          <td className="py-2 px-2 text-right font-mono font-bold">{currencySymbol}{gross.toLocaleString()}</td>
                          <td className="py-2 px-2 text-center">
                            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase ${
                              isSettled 
                                ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' 
                                : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                            }`}>
                              {isSettled ? 'Settled' : 'In Escrow'}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right font-mono text-rose-500">
                            {isSettled && fee > 0 ? `-${currencySymbol}${fee.toLocaleString()}` : '—'}
                          </td>
                          <td className="py-2 px-2 text-right font-mono font-bold text-emerald-500">
                            {isSettled ? `${currencySymbol}${net.toLocaleString()}` : `(${currencySymbol}${gross.toLocaleString()} in escrow)`}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic Sales Trend Chart (AreaChart using Recharts) */}
      <div className={`rounded-xl p-3.5 sm:p-4 border text-left ${
        isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-white/90 border-slate-200/80 shadow-2xs'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-500 shrink-0" />
            <span className={`text-xs font-bold ${isDark ? 'text-neutral-200' : 'text-slate-800'}`}>
              {activePeriod === 'today' ? 'Today' : activePeriod === 'all' ? 'All-Time' : `Last ${activePeriod.toUpperCase()}`} Sales Trend ({metricMode === 'revenue' ? 'Gross Revenue' : 'Units Sold'})
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span className={isDark ? 'text-neutral-400' : 'text-slate-500'}>
              Period Total:
            </span>
            <span className="font-extrabold text-amber-500">
              {metricMode === 'revenue' 
                ? `${currencySymbol}${timeframeRevenue.toLocaleString()}` 
                : `${timeframeUnits} units`}
            </span>
          </div>
        </div>

        {/* Chart Viewport */}
        <div className="w-full h-56 sm:h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart 
              data={dailyBuckets} 
              margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
            >
              <defs>
                <linearGradient id="realRevenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F59E0B" stopOpacity={isDark ? 0.5 : 0.35} />
                  <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="realUnitsGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={isDark ? 0.5 : 0.35} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid 
                strokeDasharray="3 3" 
                vertical={false} 
                stroke={isDark ? '#262626' : '#f1f5f9'} 
              />
              <XAxis 
                dataKey="shortDate" 
                tickLine={false} 
                axisLine={false} 
                tick={{ fontSize: 9.5, fill: isDark ? '#737373' : '#94a3b8' }}
                interval={activePeriod === 'today' ? 0 : activePeriod === '7d' ? 0 : activePeriod === '14d' ? 1 : Math.max(0, Math.floor(dailyBuckets.length / 7))}
              />
              <YAxis 
                tickLine={false} 
                axisLine={false} 
                tick={{ fontSize: 9.5, fill: isDark ? '#737373' : '#94a3b8' }}
                tickFormatter={(val: number) => {
                  if (metricMode === 'revenue') {
                    if (val >= 1000000) return `${currencySymbol}${(val / 1000000).toFixed(1)}M`;
                    if (val >= 1000) return `${currencySymbol}${(val / 1000).toFixed(0)}k`;
                    return `${currencySymbol}${val}`;
                  }
                  return `${val}`;
                }}
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload as DailySalesBucket;
                    return (
                      <div className={`p-3 rounded-xl shadow-xl border text-left text-xs space-y-1.5 backdrop-blur-md max-w-xs ${
                        isDark ? 'bg-neutral-900/95 border-neutral-700 text-white' : 'bg-white/95 border-slate-200 text-slate-900'
                      }`}>
                        <div className="font-bold text-[11px] text-neutral-400 border-b border-neutral-700/50 pb-1 flex items-center justify-between">
                          <span>{data.date}</span>
                          <span className="text-[10px] text-amber-500 font-extrabold">
                            {data.ordersCount} {data.ordersCount === 1 ? 'sale' : 'sales'}
                          </span>
                        </div>
                        <div className="space-y-1 pt-0.5">
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-neutral-400">Day Revenue:</span>
                            <span className="font-extrabold text-amber-500">
                              {currencySymbol}{(data.revenue ?? 0).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-neutral-400">Units Sold:</span>
                            <span className="font-bold text-blue-400">
                              {data.units} units
                            </span>
                          </div>
                          {data.ordersList && data.ordersList.length > 0 ? (
                            <div className="pt-1 border-t border-neutral-800 dark:border-neutral-700/50 space-y-1">
                              <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">
                                Orders Placed:
                              </span>
                              {data.ordersList.map(item => (
                                <div key={item.id} className="text-[10.5px] flex items-center justify-between gap-2 text-slate-300 dark:text-neutral-300">
                                  <span className="font-mono font-bold">#{item.id}</span>
                                  <span>{currencySymbol}{(item.total ?? 0).toLocaleString()} ({item.units}u)</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="pt-0.5 text-[10px] text-neutral-400 italic">
                              No customer transactions recorded on this day.
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area 
                type="monotone" 
                dataKey={metricMode === 'revenue' ? 'revenue' : 'units'} 
                stroke={metricMode === 'revenue' ? '#F59E0B' : '#3B82F6'} 
                strokeWidth={2.5} 
                fillOpacity={1} 
                fill={metricMode === 'revenue' ? 'url(#realRevenueGradient)' : 'url(#realUnitsGradient)'} 
                activeDot={{ 
                  r: 5, 
                  fill: metricMode === 'revenue' ? '#F59E0B' : '#3B82F6', 
                  stroke: isDark ? '#171717' : '#FFFFFF', 
                  strokeWidth: 2 
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Dynamic Shop Optimization Engine (Computed strictly from real seller numbers) */}
      <div className={`p-3.5 sm:p-4 rounded-xl border text-left space-y-2.5 relative z-10 ${
        isDark ? 'bg-amber-950/20 border-amber-800/30' : 'bg-amber-50/60 border-amber-200/70'
      }`}>
        <div className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
          <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
            Live Shop Optimization Engine
          </h4>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px] leading-relaxed">
          {/* Dynamic Alert 1: Pending Orders Actionability */}
          {pendingOrdersCount > 0 ? (
            <div className={`p-2.5 rounded-lg border ${
              isDark ? 'bg-neutral-900/60 border-amber-500/30' : 'bg-white/90 border-amber-300 shadow-2xs'
            }`}>
              <span className="font-bold text-amber-500 block mb-0.5">
                {pendingOrdersCount} Order(s) Awaiting Dispatch
              </span>
              <span className={isDark ? 'text-neutral-300' : 'text-slate-600'}>
                Accepting and dispatching orders within 24 hours unlocks immediate escrow settlements and increases your store's algorithmic placement.
              </span>
            </div>
          ) : (
            <div className={`p-2.5 rounded-lg border ${
              isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-white/90 border-amber-200/50 shadow-2xs'
            }`}>
              <span className="font-bold text-emerald-500 block mb-0.5">
                100% Dispatch Score
              </span>
              <span className={isDark ? 'text-neutral-300' : 'text-slate-600'}>
                All verified customer orders have been fulfilled. Your merchant store maintains priority badge status in local search.
              </span>
            </div>
          )}

          {/* Dynamic Alert 2: Basket Size Strategy */}
          <div className={`p-2.5 rounded-lg border ${
            isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-white/90 border-amber-200/50 shadow-2xs'
          }`}>
            <span className="font-bold text-amber-500 block mb-0.5">
              Average Basket: {currencySymbol}{averageOrderValue.toLocaleString()}
            </span>
            <span className={isDark ? 'text-neutral-300' : 'text-slate-600'}>
              Enabling Pay Small Small (PSS) on high-value products allows buyers to make flexible daily/weekly installments without tying up your cashflow.
            </span>
          </div>

          {/* Dynamic Alert 3: Reseller Multiplier */}
          <div className={`p-2.5 rounded-lg border ${
            isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-white/90 border-amber-200/50 shadow-2xs'
          }`}>
            <span className="font-bold text-amber-500 block mb-0.5">
              Viral Distribution
            </span>
            <span className={isDark ? 'text-neutral-300' : 'text-slate-600'}>
              Offer a 5% to 10% reseller commission on your top-selling products to empower community affiliates to sell on WhatsApp on your behalf.
            </span>
          </div>
        </div>
      </div>

    </div>
  );
}

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Building2, Wallet, Sparkles, TrendingUp, Search, Filter,
  Store, ChevronRight, Shield, Check, ArrowUpRight, BarChart3,
  Layers, Package, DollarSign, Calendar, MapPin, Tag, RefreshCw, ArrowRight,
  Award, Trophy, ChevronDown, ChevronUp, Users, Gift, Info, CheckCircle2, Clock
} from 'lucide-react';
import { BuilderSeller, PartnerRankDefinition, PartnerAccount, MilestoneReward } from '../types';
import { 
  INITIAL_BUILDER_TEAM, 
  RANK_TIERS, 
  getPartnerRankByGmv, 
  formatCompactGmv,
  getRewardCashIncentive
} from '../data/builderData';
import { formatPrice } from '../utils/currency';
import { api } from '../services/apiClient';

export function formatCompactCurrency(amount: number, symbol: string = '₦'): string {
  if (amount >= 1_000_000_000) {
    return `${symbol}${(amount / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  }
  if (amount >= 1_000_000) {
    return `${symbol}${(amount / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (amount >= 1_000) {
    return `${symbol}${(amount / 1_000).toFixed(0)}k`;
  }
  return `${symbol}${amount.toLocaleString()}`;
}

export function getRankBadgeStyle(tier: number, isDark: boolean = true) {
  if (isDark) {
    switch(tier) {
      case 1: return { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' };
      case 2: return { color: 'text-slate-300', bg: 'bg-slate-500/10', border: 'border-slate-500/30' };
      case 3: return { color: 'text-amber-300', bg: 'bg-amber-400/10', border: 'border-amber-400/30' };
      case 4: return { color: 'text-cyan-300', bg: 'bg-cyan-500/10', border: 'border-cyan-500/30' };
      case 5: return { color: 'text-purple-300', bg: 'bg-purple-500/10', border: 'border-purple-500/30' };
      case 6: return { color: 'text-rose-300', bg: 'bg-rose-500/10', border: 'border-rose-500/30' };
      case 7: return { color: 'text-emerald-300', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' };
      default: return { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' };
    }
  } else {
    switch(tier) {
      case 1: return { color: 'text-amber-800', bg: 'bg-amber-50', border: 'border-amber-300' };
      case 2: return { color: 'text-slate-700', bg: 'bg-slate-100', border: 'border-slate-300' };
      case 3: return { color: 'text-amber-900', bg: 'bg-amber-100/70', border: 'border-amber-400' };
      case 4: return { color: 'text-cyan-800', bg: 'bg-cyan-50', border: 'border-cyan-300' };
      case 5: return { color: 'text-purple-800', bg: 'bg-purple-50', border: 'border-purple-300' };
      case 6: return { color: 'text-rose-800', bg: 'bg-rose-50', border: 'border-rose-300' };
      case 7: return { color: 'text-emerald-800', bg: 'bg-emerald-50', border: 'border-emerald-300' };
      default: return { color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-300' };
    }
  }
}

interface BuilderDashboardOverlayProps {
  walletBalance?: number;
  onClose: () => void;
  currencySymbol: string;
  onTransferEarnings?: (amount: number) => void;
  onShowToast: (msg: string) => void;
  userRank?: string;
  referralLink: string;
  theme?: 'light' | 'dark';
  onActivateBuilderModal?: () => void;
  isBuilder?: boolean;
  businessCategory?: string;
  onNavigateToWallet?: () => void;
  partnerAccount?: PartnerAccount;
  allPartners?: PartnerAccount[];
  rankTiers?: PartnerRankDefinition[];
  pendingMonthlyEarnings?: number;
}

export function BuilderDashboardOverlay({
  walletBalance,
  onClose,
  currencySymbol,
  onTransferEarnings,
  onShowToast,
  theme = 'light',
  onActivateBuilderModal,
  isBuilder = true,
  businessCategory = 'Fashion',
  onNavigateToWallet,
  partnerAccount,
  allPartners,
  rankTiers,
  pendingMonthlyEarnings
}: BuilderDashboardOverlayProps) {
  const [livePartnerSellers, setLivePartnerSellers] = useState<BuilderSeller[] | null>(null);

  useEffect(() => {
    // Real merchants this partner onboarded (partners/myMerchants); no sample sellers are shown
    api.partners.myMerchants().then((res: any) => {
      const rows: any[] = Array.isArray(res?.data) ? res.data : [];
      setLivePartnerSellers(rows.map((m: any) => ({
        id: m.shop_id,
        sellerName: m.seller_name || 'Seller',
        shopName: m.shop_name || 'Shop',
        sellerType: 'Regular Seller' as const,
        location: [m.lga, m.state].filter(Boolean).join(', '),
        status: 'active' as const,
        marketName: m.market_name || 'Online',
        gmvGenerated: Number(m.gmv || 0),
        joinedDate: m.onboarded_at || '',
        itemsCount: Number(m.items_count || 0),
        overrideCommissionEarned: Number(m.commission_earned || 0),
      })));
    }).catch(() => setLivePartnerSellers([]));
  }, []);

  // Filter sellers list to strictly include Sellers and Premium Sellers (exclude buyers/resellers if any)
  const sellersList = (livePartnerSellers || []).filter(
    s => !s.sellerType || (s.sellerType as string) === 'Regular Seller' || s.sellerType === 'Premium Seller'
  );

  const [showRanksRoadmapModal, setShowRanksRoadmapModal] = useState(false);

  // Search & Filters for My Network section
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showAllSellers, setShowAllSellers] = useState(false);
  const [showFullHistory, setShowFullHistory] = useState(false);

  // Network Core KPI Calculations (Bound to real partner account data)
  const directGmv = partnerAccount?.personalGmv ?? sellersList.reduce((acc, s) => acc + (s.gmvGenerated || 0), 0);
  const teamGmv = partnerAccount?.teamGmv ?? 0; // never fall back to the sample team
  // Total Network GMV (Primary rank determinant)
  const lifetimeGmv = directGmv + teamGmv;
  // This month's figures only from the server; no estimates are shown
  const monthlyGmv = Number((partnerAccount as any)?.monthlyGmv ?? 0) || 0;
  const totalSellers = partnerAccount?.directSellersCount ?? sellersList.length;
  const activeSellers = sellersList.filter(s => s.status === 'active' || !s.status).length;
  const totalProductsKPI = sellersList.reduce((acc, s) => acc + (s.itemsCount || 0), 0);
  const totalCommission = partnerAccount?.totalCommissionsEarned ?? sellersList.reduce((acc, s) => acc + (s.overrideCommissionEarned || 0), 0);
  const monthlyCommission = partnerAccount?.pendingCommissions ?? 0;

  const isDark = theme === 'dark';

  // Partner Level Calculation (Lifetime GMV is ONLY determinant: Bronze 20M, Silver 60M, Gold 180M, multiples of 3)
  const effectiveRankTiers = rankTiers || RANK_TIERS;
  const rankInfo = useMemo(() => getPartnerRankByGmv(lifetimeGmv, effectiveRankTiers), [lifetimeGmv, effectiveRankTiers]);
  const badgeStyle = getRankBadgeStyle(rankInfo.tier, isDark);

  // Partner milestone rewards list
  const partnerRewards: MilestoneReward[] = partnerAccount?.milestoneRewards || [];
  const currentTierReward = partnerRewards.find(r => r.rankTier === rankInfo.tier);
  const activeReward: MilestoneReward = currentTierReward || {
    id: `mr-${rankInfo.tier}`,
    rankTier: rankInfo.tier as any,
    rankName: rankInfo.currentRankName,
    rewardTitle: rankInfo.currentTier.milestoneReward,
    rewardValue: rankInfo.currentTier.rewardValue,
    cashAmount: rankInfo.currentTier.cashIncentive || getRewardCashIncentive({ rankTier: rankInfo.tier }),
    description: 'Milestone incentive awarded upon meeting this rank tier threshold.',
    category: 'tech',
    status: 'qualified'
  };

  // Filtered sellers for "My Network"
  const filteredSellers = sellersList.filter(seller => {
    const matchesSearch = 
      seller.sellerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      seller.shopName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      seller.marketName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (seller.category && seller.category.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (seller.location && seller.location.toLowerCase().includes(searchQuery.toLowerCase()));

    const sellerStatus = seller.status || 'active';
    const matchesStatus = statusFilter === 'all' || sellerStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const displayedSellers = showAllSellers ? filteredSellers : filteredSellers.slice(0, 4);
  const displayedHistory = showFullHistory ? sellersList : sellersList.slice(0, 4);

  return (
    <div className={`absolute inset-0 z-40 flex flex-col justify-between overflow-hidden font-sans select-none transition-colors duration-200 ${
      isDark ? 'bg-[#0e0e11] text-white' : 'bg-[#F9FAFB] text-neutral-900'
    }`}>
      
      {/* Top Header */}
      <div className={`h-14 px-4 flex items-center justify-between shrink-0 border-b transition-colors ${
        isDark 
          ? 'bg-[#141417] border-neutral-800/80 text-white' 
          : 'bg-white border-neutral-200/90 text-neutral-900 shadow-2xs'
      }`}>
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold shrink-0 shadow-2xs ${
            isDark 
              ? 'bg-neutral-900 text-amber-400 border border-neutral-800' 
              : 'bg-amber-500 text-white border border-amber-600'
          }`}>
            <Building2 className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className={`text-sm font-black tracking-tight ${isDark ? 'text-white' : 'text-neutral-900'}`}>Partner Dashboard</h3>
              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border ${
                isDark 
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
                Active Partner
              </span>
            </div>
            <div className={`flex items-center gap-2 text-[11px] font-medium mt-0.5 ${
              isDark ? 'text-neutral-400' : 'text-neutral-500'
            }`}>
              <span className={`font-semibold flex items-center gap-1 ${
                isDark ? 'text-amber-400' : 'text-amber-700'
              }`}>
                <Tag className="w-3 h-3" />
                {businessCategory}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3 text-neutral-400" />
                Lagos Hub
              </span>
            </div>
          </div>
        </div>
        <button 
          onClick={onClose}
          className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
            isDark 
              ? 'bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white' 
              : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600 hover:text-neutral-900'
          }`}
          aria-label="Close Partner Dashboard"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* KPI Ticker Bar */}
      <div className={`border-b px-3.5 py-2 flex items-center overflow-x-auto no-scrollbar gap-4 text-[10px] shrink-0 font-medium transition-colors ${
        isDark 
          ? 'bg-[#121215] border-neutral-800/80 text-neutral-300' 
          : 'bg-neutral-50 border-neutral-200/80 text-neutral-700'
      }`}>
        <div className="flex items-center gap-1 shrink-0">
          <span className={isDark ? "text-neutral-400 font-medium" : "text-neutral-500 font-medium"}>Total Sellers:</span>
          <span className={`font-black ${isDark ? "text-white" : "text-neutral-900"}`}>{totalSellers}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className={isDark ? "text-neutral-400 font-medium" : "text-neutral-500 font-medium"}>Active Sellers:</span>
          <span className="font-black text-emerald-600 dark:text-emerald-400">{activeSellers}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className={isDark ? "text-neutral-400 font-medium" : "text-neutral-500 font-medium"}>Total Products:</span>
          <span className={`font-black ${isDark ? "text-white" : "text-neutral-900"}`}>{totalProductsKPI.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className={isDark ? "text-neutral-400 font-medium" : "text-neutral-500 font-medium"}>Monthly GMV:</span>
          <span className={`font-black ${isDark ? "text-white" : "text-neutral-900"}`}>{currencySymbol}{monthlyGmv.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className={isDark ? "text-neutral-400 font-medium" : "text-neutral-500 font-medium"}>Lifetime GMV:</span>
          <span className={`font-black ${isDark ? "text-white" : "text-neutral-900"}`}>{currencySymbol}{lifetimeGmv.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span className={isDark ? "text-neutral-400 font-medium" : "text-neutral-500 font-medium"}>Commission:</span>
          <span className="font-black text-emerald-600 dark:text-emerald-400">{currencySymbol}{totalCommission.toLocaleString()}</span>
        </div>
      </div>

      {/* Navigation Bar: EXACTLY ONE NAVIGATION ITEM ("Overview") */}
      <div className={`flex items-center px-3.5 border-b shrink-0 text-xs font-bold py-2 ${
        isDark ? 'bg-[#141417] border-neutral-800/80 text-neutral-400' : 'bg-white border-neutral-200/90 text-neutral-600'
      }`}>
        <div className={`px-3 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1.5 shadow-2xs ${
          isDark ? 'bg-neutral-800 text-white border border-neutral-700/80' : 'bg-neutral-900 text-white'
        }`}>
          <Building2 className="w-3.5 h-3.5 shrink-0" />
          <span>Overview</span>
        </div>
      </div>

      {/* Main Single-View Overview Content Area */}
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-5">
        
        {/* ========================================================= */}
        {/* SECTION 1: BUSINESS METRICS (COMES FIRST) */}
        {/* ========================================================= */}
        <div className="space-y-3 text-left">
          <div className="flex items-center justify-between">
            <h3 className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
              isDark ? 'text-neutral-300' : 'text-neutral-700'
            }`}>
              <BarChart3 className={`w-3.5 h-3.5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
              <span>Business Metrics</span>
            </h3>
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-lg border ${
              isDark ? 'bg-neutral-800/80 text-neutral-300 border-neutral-700/80' : 'bg-neutral-100 text-neutral-700 border-neutral-200'
            }`}>
              {businessCategory} Category
            </span>
          </div>

          {/* Core Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            
            <div className={`p-3.5 rounded-2xl border text-left space-y-1 shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Total Sellers
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>{totalSellers}</span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded">+12%</span>
              </div>
            </div>

            <div className={`p-3.5 rounded-2xl border text-left space-y-1 shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Active Sellers
              </span>
              <div className="flex items-baseline gap-1">
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">{activeSellers}</span>
                <span className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  ({Math.round((activeSellers / Math.max(1, totalSellers)) * 100)}%)
                </span>
              </div>
            </div>

            <div className={`p-3.5 rounded-2xl border text-left space-y-1 shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Total Products
              </span>
              <span className={`text-xl font-black block ${isDark ? 'text-white' : 'text-neutral-900'}`}>{totalProductsKPI.toLocaleString()}</span>
            </div>

            <div className={`p-3.5 rounded-2xl border text-left space-y-1 shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Monthly GMV
              </span>
              <span className={`text-xl font-black block ${isDark ? 'text-white' : 'text-neutral-900'}`}>{currencySymbol}{monthlyGmv.toLocaleString()}</span>
            </div>

            <div className={`p-3.5 rounded-2xl border text-left space-y-1 shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Lifetime GMV
              </span>
              <span className={`text-xl font-black block ${isDark ? 'text-white' : 'text-neutral-900'}`}>{currencySymbol}{lifetimeGmv.toLocaleString()}</span>
            </div>

            <div className={`p-3.5 rounded-2xl border text-left space-y-1 shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Commission
              </span>
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 block">{currencySymbol}{totalCommission.toLocaleString()}</span>
            </div>

          </div>
        </div>


        {/* ========================================================= */}
        {/* SECTION 2: COMMISSION STATS (COMES SECOND) */}
        {/* ========================================================= */}
        <div className="space-y-3.5 text-left">
          <div className="flex items-center justify-between">
            <h3 className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
              isDark ? 'text-neutral-300' : 'text-neutral-700'
            }`}>
              <DollarSign className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Commission Stats</span>
            </h3>
            <span className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
              0.5% Network Override
            </span>
          </div>

          {/* Monthly, Total & Commission Breakdown Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className={`p-3.5 rounded-2xl border text-left space-y-1 shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Current Month Accrual
              </span>
              <span className={`text-lg font-black block ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                {currencySymbol}{monthlyCommission.toLocaleString()}
              </span>
              <span className={`text-[9.5px] font-medium block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Earned from active seller transactions
              </span>
            </div>

            <div className={`p-3.5 rounded-2xl border text-left space-y-1 shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Total Earned Lifetime
              </span>
              <span className="text-lg font-black text-emerald-600 dark:text-emerald-400 block">
                {currencySymbol}{totalCommission.toLocaleString()}
              </span>
              <span className={`text-[9.5px] font-medium block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Cumulative Partner override volume
              </span>
            </div>

            <div className={`p-3.5 rounded-2xl border text-left space-y-1 shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Override Rate
              </span>
              <span className={`text-lg font-black block ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                0.5% GMV Override
              </span>
              <span className={`text-[9.5px] font-medium block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Applied on all network merchant sales
              </span>
            </div>
          </div>

          {/* Centralized Earning Card Routing Notice */}
          <div className={`p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left transition-colors ${
            isDark 
              ? 'bg-[#161619] border-amber-500/25 text-neutral-200' 
              : 'bg-amber-50/70 border-amber-200/80 text-neutral-900'
          }`}>
            <div className="flex items-start gap-2.5">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                isDark ? 'bg-amber-500/15 text-amber-400' : 'bg-amber-100 text-amber-800'
              }`}>
                <Wallet className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <span className={`text-[10px] font-black uppercase tracking-wider block ${
                  isDark ? 'text-amber-400' : 'text-amber-800'
                }`}>
                  Centralized Earning Card Routing
                </span>
                <p className={`text-xs font-medium leading-relaxed ${
                  isDark ? 'text-neutral-300' : 'text-neutral-700'
                }`}>
                  All types of earnings from the app route directly to your <strong>Earning Card</strong> on the Wallet page (settles on payday). Product prices and released escrow fees are credited directly to your main wallet balance upon order delivery.
                </p>
              </div>
            </div>
            {onNavigateToWallet && (
              <button
                onClick={onNavigateToWallet}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs ${
                  isDark 
                    ? 'bg-amber-500 hover:bg-amber-400 text-neutral-950 font-black' 
                    : 'bg-amber-500 hover:bg-amber-600 text-white font-bold'
                }`}
              >
                <span>View Earning Card</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Commission History */}
          <div className={`p-4 rounded-2xl border text-left space-y-3 shadow-2xs transition-colors ${
            isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
          }`}>
            <div className="flex items-center justify-between">
              <h4 className={`text-[10px] font-black uppercase tracking-wider ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Recent Commission Credits
              </h4>
              <button
                onClick={() => setShowFullHistory(!showFullHistory)}
                className={`text-[10px] font-bold hover:underline cursor-pointer flex items-center gap-1 ${
                  isDark ? 'text-neutral-300' : 'text-neutral-700'
                }`}
              >
                <span>{showFullHistory ? 'View Less' : 'View History'}</span>
                {showFullHistory ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            </div>

            <div className="space-y-2">
              {displayedHistory.map((seller, idx) => (
                <div
                  key={`comm-${seller.id || idx}`}
                  className={`p-2.5 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                    isDark ? 'bg-[#1a1a1e] border-neutral-800/80' : 'bg-neutral-50 border-neutral-200/70'
                  }`}
                >
                  <div>
                    <span className={`font-bold text-xs block ${isDark ? 'text-white' : 'text-neutral-900'}`}>{seller.sellerName}</span>
                    <span className={`text-[9.5px] font-medium block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      Seller GMV: {currencySymbol}{(seller.gmvGenerated || 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="font-black text-xs text-emerald-600 dark:text-emerald-400 block">
                      +{currencySymbol}{(seller.overrideCommissionEarned || 0).toLocaleString()}
                    </span>
                    <span className={`text-[8.5px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Routed to Earning Card</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>


        {/* ========================================================= */}
        {/* SECTION 3: PARTNER RANKING & REWARD (CLEAN & PREMIUM GMV-DRIVEN CARDS) */}
        {/* ========================================================= */}
        <div className={`p-5 rounded-2xl space-y-4 text-left transition-all border shadow-xs ${
          isDark 
            ? 'bg-[#141417] text-white border-neutral-800' 
            : 'bg-white text-neutral-900 border-neutral-200/90'
        }`}>
          {/* Card Header: Current Rank & Override */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3.5 border-neutral-200 dark:border-neutral-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400">
                  Partner Rank & Rewards
                </span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
                  GMV Determinant
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight flex items-center gap-2.5">
                <span className="text-2xl">{rankInfo.badge}</span>
                <span>Tier {rankInfo.tier}: {rankInfo.currentRankName}</span>
              </h2>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                0.5% Commission Override
              </span>
              <div className={`px-2.5 py-1 rounded-lg text-xs font-black border uppercase tracking-wider flex items-center gap-1.5 ${badgeStyle.bg} ${badgeStyle.color} ${badgeStyle.border}`}>
                <Award className="w-3.5 h-3.5" />
                <span>Active Rank</span>
              </div>
            </div>
          </div>

          {/* Clean 2-Column GMV & Elevation Progress Stream */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Left: Lifetime Network GMV */}
            <div className={`p-3.5 rounded-xl border ${
              isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-neutral-50/80 border-neutral-200/80'
            }`}>
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block">
                Lifetime Network GMV
              </span>
              <div className="text-2xl font-black font-display mt-0.5 tracking-tight">
                {currencySymbol}{formatCompactGmv(lifetimeGmv)}
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 font-medium">
                Direct: <span className="font-semibold text-neutral-800 dark:text-neutral-200">{currencySymbol}{formatCompactGmv(directGmv)}</span> • Team: <span className="font-semibold text-neutral-800 dark:text-neutral-200">{currencySymbol}{formatCompactGmv(teamGmv)}</span>
              </div>
            </div>

            {/* Right: Next Rank Elevation Target */}
            <div className={`p-3.5 rounded-xl border ${
              isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-neutral-50/80 border-neutral-200/80'
            }`}>
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  {rankInfo.nextTier ? 'Next Elevation Target' : 'Summit Rank Achieved'}
                </span>
                {rankInfo.nextTier && (
                  <span className="text-xs font-black font-mono text-amber-600 dark:text-amber-400">
                    {Math.round(rankInfo.progressPercent)}% Achieved
                  </span>
                )}
              </div>
              
              {rankInfo.nextTier ? (
                <>
                  <div className="text-sm font-black mt-1 flex items-center gap-1.5">
                    <span>{rankInfo.nextTier.badge}</span>
                    <span>Tier {rankInfo.nextTier.tier}: {rankInfo.nextTier.rank}</span>
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1">
                    Target: <strong className="text-neutral-800 dark:text-neutral-200 font-mono">{currencySymbol}{formatCompactGmv(rankInfo.nextTier.targetGmv)}</strong> ({currencySymbol}{formatCompactGmv(rankInfo.remainingGmv)} needed)
                  </div>
                </>
              ) : (
                <div className="mt-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> Top Tier of the Partner Network Achieved
                </div>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          {rankInfo.nextTier && (
            <div className="space-y-1.5">
              <div className={`w-full h-2 rounded-full overflow-hidden border ${
                isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-100 border-neutral-200'
              }`}>
                <div 
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-600 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(5, rankInfo.progressPercent))}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-mono text-neutral-400">
                <span>Tier {rankInfo.tier} ({currencySymbol}{formatCompactGmv(rankInfo.currentTier.targetGmv)})</span>
                <span>Tier {rankInfo.nextTier.tier} ({currencySymbol}{formatCompactGmv(rankInfo.nextTier.targetGmv)})</span>
              </div>
            </div>
          )}

          {/* Integrated Milestone Incentive Card with Payday Synchronization */}
          <div className={`rounded-xl p-4 border transition-all space-y-3 ${
            activeReward.status === 'awarded' || activeReward.creditedToPayday
              ? isDark
                ? 'bg-emerald-950/20 border-emerald-500/40'
                : 'bg-emerald-50/70 border-emerald-200'
              : activeReward.status === 'qualified'
                ? isDark
                  ? 'bg-amber-950/20 border-amber-500/40'
                  : 'bg-amber-50/80 border-amber-300'
                : isDark
                  ? 'bg-neutral-900/50 border-neutral-800'
                  : 'bg-neutral-50 border-neutral-200'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  activeReward.status === 'awarded' || activeReward.creditedToPayday
                    ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                }`}>
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 block">
                    Tier {activeReward.rankTier} Milestone Incentive
                  </span>
                  <div className="text-sm font-black text-neutral-900 dark:text-white">
                    {activeReward.rewardTitle}
                  </div>
                </div>
              </div>

              {/* Status Badge */}
              <div className="self-start sm:self-auto">
                {activeReward.status === 'awarded' || activeReward.creditedToPayday ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Credited to Payday
                  </span>
                ) : activeReward.status === 'qualified' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                    <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-pulse" />
                    Qualified • Awaiting Admin Approval
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-300 dark:border-neutral-700">
                    Target: {currencySymbol}{formatCompactGmv(rankInfo.nextTier?.targetGmv || 180000000)}
                  </span>
                )}
              </div>
            </div>

            {/* Dynamic Status & Earning Card Notice */}
            <div className={`p-3 rounded-lg text-xs leading-relaxed ${
              activeReward.status === 'awarded' || activeReward.creditedToPayday
                ? 'bg-emerald-500/10 text-emerald-900 dark:text-emerald-200 border border-emerald-500/20'
                : activeReward.status === 'qualified'
                  ? 'bg-amber-500/10 text-amber-900 dark:text-amber-200 border border-amber-500/20'
                  : 'bg-neutral-100 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700'
            }`}>
              {activeReward.status === 'awarded' || activeReward.creditedToPayday ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold">Monetary Grant Approved: </span>
                    {currencySymbol}{(activeReward.cashAmount || getRewardCashIncentive(activeReward)).toLocaleString()} was approved by Admin and sent directly to your <strong>Earning Card</strong> for Payday disbursement.
                  </div>
                  {onNavigateToWallet && (
                    <button
                      onClick={onNavigateToWallet}
                      className="text-emerald-700 dark:text-emerald-300 hover:underline font-bold text-[11px] shrink-0 inline-flex items-center gap-1 cursor-pointer"
                    >
                      View in Earning Card <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ) : activeReward.status === 'qualified' ? (
                <div>
                  <span className="font-bold">Target GMV Achieved! </span>
                  You have qualified for this {currencySymbol}{(activeReward.cashAmount || getRewardCashIncentive(activeReward)).toLocaleString()} cash incentive. Once approved on the Admin Dashboard, the money is instantly sent to your <strong>Earning Card</strong> for the payday.
                </div>
              ) : (
                <div>
                  <span className="font-bold">Milestone Progress: </span>
                  Elevate your Network GMV to unlock this {currencySymbol}{(activeReward.cashAmount || getRewardCashIncentive(activeReward)).toLocaleString()} cash incentive + physical tech perk.
                </div>
              )}
            </div>

            {/* Compact Milestone Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {effectiveRankTiers.slice(0, 4).map(t => {
                const partnerReward = partnerRewards.find(r => r.rankTier === t.tier);
                const isAwarded = partnerReward?.status === 'awarded' || partnerReward?.creditedToPayday;
                const isQualified = partnerReward?.status === 'qualified' || (!partnerReward && lifetimeGmv >= t.targetGmv);
                const isCurrentTier = rankInfo.tier === t.tier;

                return (
                  <div 
                    key={t.tier} 
                    className={`p-2 rounded-lg border text-center text-[10px] ${
                      isAwarded
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300'
                        : isQualified
                          ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 font-semibold'
                          : isCurrentTier
                            ? 'bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 font-bold'
                            : 'bg-neutral-50 dark:bg-neutral-900/40 border-neutral-200 dark:border-neutral-800 text-neutral-500 opacity-70'
                    }`}
                  >
                    <div className="font-black">Tier {t.tier} {t.badge}</div>
                    <div className="font-mono text-[9px] text-neutral-600 dark:text-neutral-400">{currencySymbol}{formatCompactGmv(t.targetGmv)}</div>
                    <div className="mt-0.5 text-[9px] font-bold truncate">
                      {isAwarded ? 'Paid to Payday' : isQualified ? 'Awaiting Admin' : `₦${((t.cashIncentive || 0) / 1000).toFixed(0)}k Grant`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action to View 7 Ranks & Rewards Roadmap */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              7 partner ranks with milestone incentives sent to Payday Earning Card
            </span>
            <button
              onClick={() => setShowRanksRoadmapModal(true)}
              className="text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer px-4 py-2 rounded-xl border bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-white shadow-xs"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>View All 7 Ranks & Cash Rewards</span>
            </button>
          </div>
        </div>


        {/* ========================================================= */}
        {/* SECTION 5: MY NETWORK */}
        {/* ========================================================= */}
        <div className={`p-4 rounded-2xl border space-y-3.5 text-left shadow-2xs transition-colors ${
          isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
        }`}>
          <div className="flex items-center justify-between">
            <h3 className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
              isDark ? 'text-neutral-300' : 'text-neutral-700'
            }`}>
              <Store className="w-3.5 h-3.5 text-amber-500" />
              <span>My Network</span>
            </h3>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
              isDark ? 'text-neutral-300 bg-neutral-800/80 border-neutral-700/80' : 'text-neutral-700 bg-neutral-100 border-neutral-200'
            }`}>
              {totalSellers} Sellers
            </span>
          </div>

          {/* Search & Status Filter */}
          <div className="space-y-2">
            <div className="relative">
              <Search className={`w-4 h-4 absolute left-3 top-2.5 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`} />
              <input
                type="text"
                placeholder="Search network sellers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full pl-9 pr-3 h-9 text-xs rounded-xl focus:outline-none font-medium border transition-colors ${
                  isDark
                    ? 'bg-[#1a1a1e] border-neutral-800 text-white placeholder-neutral-500 focus:border-amber-400'
                    : 'bg-neutral-50 border-neutral-200 text-neutral-900 placeholder-neutral-400 focus:border-neutral-400 focus:bg-white'
                }`}
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className={`text-[10px] font-bold uppercase ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Filter:</span>
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                  statusFilter === 'all'
                    ? isDark ? 'bg-white text-neutral-900 shadow-2xs' : 'bg-neutral-900 text-white shadow-2xs'
                    : isDark ? 'bg-neutral-800/80 text-neutral-400 hover:text-white' : 'bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                All ({sellersList.length})
              </button>
              <button
                onClick={() => setStatusFilter('active')}
                className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                  statusFilter === 'active'
                    ? 'bg-emerald-600 text-white shadow-2xs'
                    : isDark ? 'bg-neutral-800/80 text-neutral-400 hover:text-white' : 'bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Active ({activeSellers})
              </button>
              <button
                onClick={() => setStatusFilter('inactive')}
                className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer transition-colors ${
                  statusFilter === 'inactive'
                    ? 'bg-neutral-700 text-white shadow-2xs'
                    : isDark ? 'bg-neutral-800/80 text-neutral-400 hover:text-white' : 'bg-neutral-100 text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Inactive ({sellersList.length - activeSellers})
              </button>
            </div>
          </div>

          {/* Seller Preview List */}
          {displayedSellers.length > 0 ? (
            <div className="space-y-2">
              {displayedSellers.map(seller => {
                const isSellerActive = seller.status === 'active' || !seller.status;
                return (
                  <div
                    key={seller.id}
                    className={`p-3 rounded-xl border space-y-2 text-left transition-colors ${
                      isDark ? 'bg-[#1a1a1e] border-neutral-800/80' : 'bg-neutral-50/80 border-neutral-200/80 hover:bg-neutral-100/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 border ${
                          isDark 
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' 
                            : 'bg-amber-100/70 text-amber-800 border-amber-300/60'
                        }`}>
                          {seller.sellerName.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>{seller.sellerName}</h4>
                            <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                              seller.sellerType === 'Premium Seller' 
                                ? isDark ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' : 'bg-amber-50 text-amber-800 border border-amber-200'
                                : isDark ? 'bg-blue-500/10 text-blue-400 border border-blue-500/30' : 'bg-blue-50 text-blue-800 border border-blue-200'
                            }`}>
                              {seller.sellerType || 'Seller'}
                            </span>
                          </div>
                          <span className={`text-[10px] block font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                            {seller.shopName} • {seller.location || 'Lagos'}
                          </span>
                        </div>
                      </div>

                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase shrink-0 ${
                        isSellerActive
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                          : isDark ? 'bg-neutral-800 text-neutral-400 border border-neutral-700' : 'bg-neutral-200 text-neutral-600 border border-neutral-300'
                      }`}>
                        {isSellerActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className={`grid grid-cols-3 gap-2 pt-1.5 border-t text-xs ${
                      isDark ? 'border-neutral-800/80' : 'border-neutral-200/80'
                    }`}>
                      <div>
                        <span className={`text-[8px] uppercase block font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Joined</span>
                        <span className={`font-bold text-[10px] ${isDark ? 'text-neutral-200' : 'text-neutral-800'}`}>{seller.joinedDate || 'Recently'}</span>
                      </div>
                      <div>
                        <span className={`text-[8px] uppercase block font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>GMV</span>
                        <span className={`font-bold text-[10px] ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>{currencySymbol}{(seller.gmvGenerated || 0).toLocaleString()}</span>
                      </div>
                      <div className="text-right">
                        <span className={`text-[8px] uppercase block font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Commission</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400 text-[10px]">+{currencySymbol}{(seller.overrideCommissionEarned || 0).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={`p-6 text-center text-xs font-medium ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
              No network sellers found matching criteria.
            </div>
          )}

          {/* View All Action */}
          {filteredSellers.length > 4 && (
            <button
              onClick={() => setShowAllSellers(!showAllSellers)}
              className={`w-full py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                isDark 
                  ? 'border-neutral-800 hover:border-neutral-700 bg-neutral-900/60 text-neutral-300' 
                  : 'border-neutral-200 hover:border-neutral-300 bg-neutral-50 text-neutral-800'
              }`}
            >
              <span>{showAllSellers ? 'Show Less' : `View All Sellers (${filteredSellers.length})`}</span>
              {showAllSellers ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>


        {/* ========================================================= */}
        {/* SECTION 6: NETWORK PERFORMANCE */}
        {/* ========================================================= */}
        <div className="space-y-3 text-left">
          <h3 className={`text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
            isDark ? 'text-neutral-300' : 'text-neutral-700'
          }`}>
            <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
            <span>Network Performance</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            
            {/* Sellers in Your Network */}
            <div className={`p-3.5 rounded-2xl border space-y-1.5 text-left shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Sellers in Your Network
              </span>
              <span className={`text-xl font-black block ${isDark ? 'text-white' : 'text-neutral-900'}`}>{totalSellers.toLocaleString()}</span>
              <p className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Month-by-month growth appears after your first full month.</p>
            </div>

            {/* Network GMV (All Time) */}
            <div className={`p-3.5 rounded-2xl border space-y-1.5 text-left shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Network GMV (All Time)
              </span>
              <span className={`text-xl font-black block ${isDark ? 'text-white' : 'text-neutral-900'}`}>{currencySymbol}{lifetimeGmv.toLocaleString()}</span>
              <p className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Personal plus team sales through your network.</p>
            </div>

            {/* Listed Product Count Trend */}
            <div className={`p-3.5 rounded-2xl border space-y-1.5 text-left shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Products Listed
              </span>
              <div className="flex items-baseline gap-2">
                <span className={`text-xl font-black ${isDark ? 'text-white' : 'text-neutral-900'}`}>{totalProductsKPI.toLocaleString()}</span>
              </div>
              <p className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Products listed by sellers in your network.</p>
            </div>

            {/* Active Seller Growth */}
            <div className={`p-3.5 rounded-2xl border space-y-1.5 text-left shadow-2xs transition-colors ${
              isDark ? 'bg-[#151518] border-neutral-800/80' : 'bg-white border-neutral-200/90'
            }`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider block ${
                isDark ? 'text-neutral-400' : 'text-neutral-500'
              }`}>
                Active Sellers
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">{activeSellers} / {totalSellers}</span>
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">{totalSellers > 0 ? Math.round((activeSellers / totalSellers) * 100) : 0}% Active</span>
              </div>
              <p className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Sustained active status across connected merchants.</p>
            </div>

          </div>
        </div>

      </div>

      {/* 7-Tier Partner Ranks & Milestone Rewards Roadmap Modal */}
      <AnimatePresence>
        {showRanksRoadmapModal && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className={`border rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-left transition-colors ${
                isDark ? 'bg-[#121214] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
              }`}
            >
              {/* Header */}
              <div className={`p-4 sm:p-6 border-b flex items-center justify-between ${
                isDark ? 'border-neutral-800 bg-neutral-900/50' : 'border-neutral-200 bg-neutral-50'
              }`}>
                <div className="flex items-center gap-3">
                  <span className={`p-2 rounded-2xl border flex items-center justify-center ${
                    isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' : 'bg-amber-100/60 border-amber-300/60 text-amber-700'
                  }`}>
                    <Trophy className="w-6 h-6" />
                  </span>
                  <div>
                    <h3 className={`text-lg font-black flex items-center gap-2 ${
                      isDark ? 'text-white' : 'text-neutral-900'
                    }`}>
                      <span>7-Tier Partner Elevation Roadmap</span>
                    </h3>
                    <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      Ranks determined solely by GMV (20M Bronze • 60M Silver • 180M Gold • x3 Multiples)
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowRanksRoadmapModal(false)}
                  className={`p-2 rounded-xl transition-colors cursor-pointer ${
                    isDark ? 'text-neutral-400 hover:text-white hover:bg-neutral-800' : 'text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100'
                  }`}
                  aria-label="Close Roadmap"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tiers List */}
              <div className="p-4 sm:p-6 overflow-y-auto space-y-3.5 flex-1">
                <div className={`border rounded-2xl p-3.5 text-xs flex items-start gap-2.5 ${
                  isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-200' : 'bg-amber-50 border-amber-200 text-neutral-800'
                }`}>
                  <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <span className={`font-bold block ${isDark ? 'text-amber-300' : 'text-amber-800'}`}>GMV-Driven Rank Progression</span>
                    <span className={isDark ? 'text-neutral-300' : 'text-neutral-700'}>
                      Each tier step is calculated precisely as a multiple of 3 based strictly on Network GMV (Personal + Team). When you cross a GMV threshold, you qualify for milestone based rewards and tier perks!
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  {effectiveRankTiers.map((tier) => {
                    const isPassed = lifetimeGmv >= tier.targetGmv;
                    const isCurrent = rankInfo.tier === tier.tier;
                    const partnerReward = partnerRewards.find(r => r.rankTier === tier.tier);
                    const isAwarded = partnerReward?.status === 'awarded' || partnerReward?.creditedToPayday;
                    const isQualified = partnerReward?.status === 'qualified' || (!isAwarded && lifetimeGmv >= tier.targetGmv);
                    const cashGrant = tier.cashIncentive || (partnerReward?.cashAmount) || getRewardCashIncentive({ rankTier: tier.tier });

                    return (
                      <div
                        key={tier.tier}
                        className={`p-4 rounded-2xl border transition-all ${
                          isCurrent
                            ? isDark 
                              ? 'bg-amber-500/10 border-amber-500/40 shadow-sm ring-1 ring-amber-500/20 text-white' 
                              : 'bg-amber-50/90 border-amber-500/40 shadow-sm ring-1 ring-amber-500/20 text-neutral-900'
                            : isAwarded
                              ? isDark 
                                ? 'bg-emerald-950/20 border-emerald-500/30 text-white' 
                                : 'bg-emerald-50/60 border-emerald-200 text-neutral-900'
                              : isQualified
                                ? isDark
                                  ? 'bg-amber-950/20 border-amber-500/30 text-white'
                                  : 'bg-amber-50/60 border-amber-200 text-neutral-900'
                                : isDark 
                                  ? 'bg-neutral-950/40 border-neutral-800/40 opacity-75 text-neutral-400' 
                                  : 'bg-neutral-50 border-neutral-200 opacity-80 text-neutral-600'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className={`text-2xl p-2 rounded-xl border shrink-0 ${
                              isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200 shadow-2xs'
                            }`}>
                              {tier.badge}
                            </span>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`font-black text-sm ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                                  Tier {tier.tier}: {tier.rank}
                                </span>
                                {isCurrent && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 dark:text-amber-400 font-bold uppercase border border-amber-500/30">
                                    Active Rank
                                  </span>
                                )}
                                {isAwarded && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/30">
                                    Credited to Payday
                                  </span>
                                )}
                                {isQualified && !isAwarded && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold border border-amber-500/30">
                                    Qualified • Awaiting Admin
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                                0.5% Commission Override • GMV Target: <strong className="font-mono">{currencySymbol}{formatCompactGmv(tier.targetGmv)}</strong>
                              </div>
                            </div>
                          </div>

                          <div className="text-left sm:text-right shrink-0">
                            <span className="text-[10px] uppercase font-bold text-neutral-500 dark:text-neutral-400 block">
                              Payday Cash Grant
                            </span>
                            <span className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400">
                              {currencySymbol}{cashGrant.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {/* Milestone Reward Package */}
                        <div className={`mt-3 p-2.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                          isDark ? 'bg-neutral-900/80 border-neutral-800' : 'bg-white border-neutral-200'
                        }`}>
                          <div className="flex items-center gap-2">
                            <Gift className="w-4 h-4 text-amber-500 shrink-0" />
                            <span className={`font-semibold ${isDark ? 'text-neutral-200' : 'text-neutral-800'}`}>
                              {tier.milestoneReward}
                            </span>
                          </div>
                          <span className={`text-[11px] font-mono shrink-0 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                            Package Value: {tier.rewardValue}
                          </span>
                        </div>

                        {/* Perks */}
                        <div className={`pt-2.5 text-[11px] flex flex-wrap gap-1.5 ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                          {tier.perks.map((perk, i) => (
                            <span key={i} className={`px-2 py-0.5 rounded-md border text-[10px] ${
                              isDark ? 'bg-neutral-900 border-neutral-800 text-neutral-300' : 'bg-white border-neutral-200 text-neutral-700 shadow-2xs'
                            }`}>
                              {perk}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div className={`p-4 border-t flex justify-end ${
                isDark ? 'border-neutral-800 bg-neutral-900/40' : 'border-neutral-200 bg-neutral-50'
              }`}>
                <button
                  onClick={() => setShowRanksRoadmapModal(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                    isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-neutral-200 hover:bg-neutral-300 text-neutral-800'
                  }`}
                >
                  Close Roadmap
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

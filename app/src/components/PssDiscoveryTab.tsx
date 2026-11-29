import React, { useState } from 'react';
import { 
  Sparkles, Users, Layers, ShieldCheck, Clock, ArrowRight, 
  Flame, Filter, ChevronRight, CheckCircle2, User, Wallet, Info,
  ShoppingBag, Zap, Award, Lock, PackageOpen
} from 'lucide-react';
import { Product, CommunityPssGroup, UserPssPlan } from '../types';
import { PssProductCard } from './PssProductCard';

interface PssDiscoveryTabProps {
  products?: Product[];
  communityGroups?: CommunityPssGroup[];
  communityPssGroups?: CommunityPssGroup[];
  userPlans?: UserPssPlan[];
  userPssPlans?: UserPssPlan[];
  currencySymbol: string;
  theme?: 'light' | 'dark';
  onSelectProduct: (product: Product) => void;
  onTriggerPss: (product: Product) => void;
  onOpenCommunityGroup: (group: CommunityPssGroup) => void;
  onOpenMyPlans?: () => void;
  onOpenPlansDashboard?: () => void;
  isSaved?: (id: string) => boolean;
  onToggleSave?: (id: string) => void;
}

export function PssDiscoveryTab({
  products = [],
  communityGroups = [],
  communityPssGroups,
  userPlans,
  userPssPlans,
  currencySymbol,
  theme = 'light',
  onSelectProduct,
  onTriggerPss,
  onOpenCommunityGroup,
  onOpenMyPlans,
  onOpenPlansDashboard,
  isSaved,
  onToggleSave
}: PssDiscoveryTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const resolvedCommunityGroups = communityPssGroups || communityGroups || [];
  const resolvedUserPlans = userPssPlans || userPlans || [];
  const handleOpenPlans = onOpenMyPlans || onOpenPlansDashboard || (() => {});

  // Filter only PSS products safely
  const pssProducts = (products || []).filter(p => p && (p.productType === 'pss' || p.isPss));

  const trendingFoodItems = pssProducts.filter(p => p.category === 'Food & Household' || p.category === 'Groceries' || p.categoryTag === 'FOOD' || p.isBundle);
  const techItems = pssProducts.filter(p => p.category === 'Electronics' || p.categoryTag === 'PHONES & TABLETS');

  const categories = [
    { id: 'all', label: 'All PSS' },
    { id: 'food', label: 'Groceries & Bundles' },
    { id: 'electronics', label: 'Solar & Electronics' },
    { id: 'business', label: 'Business Packs' },
    { id: 'home', label: 'Home & Appliances' },
    { id: 'community', label: 'Live Co-Buying' }
  ];

  const filteredProducts = pssProducts.filter(p => {
    if (selectedCategory === 'all') return true;
    if (selectedCategory === 'food') return p.category === 'Food & Household' || p.category === 'Groceries';
    if (selectedCategory === 'electronics') return p.category === 'Electronics';
    if (selectedCategory === 'business') return p.category === 'Business Bundles';
    if (selectedCategory === 'home') return p.category === 'Home & Living';
    return true;
  });

  const featuredGroup = resolvedCommunityGroups.length > 0 ? resolvedCommunityGroups[0] : null;
  const activePlansCount = resolvedUserPlans.filter(p => p && (p.status === 'active' || (p as any).status === 'active')).length;

  const isDark = theme === 'dark';

  return (
    <div className="w-full space-y-4 pb-24 text-left max-w-7xl mx-auto px-4 sm:px-6 pt-1">
      
      {/* 1. COMPACT PAY SMALL SMALL BRANDED HEADER CARD */}
      <div 
        id="pss-hero-card"
        className={`relative overflow-hidden rounded-xl border transition-all ${
          isDark 
            ? 'bg-[#181818] border-neutral-800 text-white shadow-2xs' 
            : 'bg-white border-neutral-200 text-neutral-900 shadow-2xs'
        }`}
      >
        {/* Subtle Brand Accent Bar */}
        <div className="h-0.5 w-full bg-gradient-to-r from-[#FF6B00] via-[#FF8533] to-[#FFA066]" />

        <div className="px-3.5 py-2.5 sm:px-4 sm:py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
          {/* Left Content Area: Concise Details */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#FF6B00]/10 text-[#FF6B00] flex items-center justify-center shrink-0">
              <Sparkles className="w-3.5 h-3.5 fill-[#FF6B00]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-extrabold text-xs sm:text-sm tracking-tight text-[#FF6B00] whitespace-nowrap">
                  Pay Small Small
                </span>
                <span className={`text-[11px] font-medium hidden sm:inline ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>•</span>
                <p className={`text-[11px] sm:text-xs font-medium truncate ${isDark ? 'text-neutral-300' : 'text-neutral-600'}`}>
                  Lock today's market price from 10% deposit • 0% interest installments
                </p>
              </div>
            </div>
          </div>

          {/* Right Action: My Plans Button */}
          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <button
              id="btn-view-pss-plans"
              type="button"
              onClick={handleOpenPlans}
              className="h-8 px-3 rounded-lg bg-[#FF6B00] hover:bg-[#E56000] text-white font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5 shadow-2xs active:scale-98 transition-all cursor-pointer whitespace-nowrap ml-auto sm:ml-0"
            >
              <Wallet className="w-3.5 h-3.5 fill-white text-white" />
              <span>My Plans</span>
              {activePlansCount > 0 ? (
                <span className="bg-white text-[#FF6B00] text-[9px] font-black px-1.5 py-0.2 rounded-full shadow-2xs">
                  {activePlansCount}
                </span>
              ) : (
                <ChevronRight className="w-3 h-3 text-white/80" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. REFINED CATEGORY CHIPS */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        {categories.map(cat => {
          const isActive = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`h-9 px-4 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 flex items-center gap-1.5 border ${
                isActive
                  ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-xs'
                  : isDark
                    ? 'bg-[#181818] border-neutral-800 text-neutral-300 hover:text-white hover:border-neutral-700'
                    : 'bg-white border-neutral-200 text-neutral-700 hover:text-neutral-900 hover:border-neutral-300'
              }`}
            >
              {cat.id === 'community' && <Users className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-[#FF6B00]'}`} />}
              {cat.id === 'all' && <Sparkles className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-[#FF6B00]'}`} />}
              <span>{cat.label}</span>
            </button>
          );
        })}
      </div>

      {/* TRENDING BULK FOODS CAROUSEL (Exact match to screenshot) */}
      {selectedCategory === 'all' && trendingFoodItems.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <div>
              <h3 className={`font-display font-black text-sm sm:text-base flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                Trending Bulk Foods
              </h3>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Trending bulk food items that customers are getting
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCategory('food')}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-xs ${
                isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800'
              }`}
              title="View all food items"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-1.5 -mx-4 px-4 sm:mx-0 sm:px-0">
            {trendingFoodItems.map(product => (
              <PssProductCard
                key={product.id}
                product={product}
                currencySymbol={currencySymbol}
                theme={theme}
                onSelectProduct={onSelectProduct}
                onTriggerPss={onTriggerPss}
                isSaved={isSaved ? isSaved(product.id) : false}
                onToggleSave={onToggleSave}
                className="w-[165px] sm:w-[185px] shrink-0"
              />
            ))}
          </div>
        </div>
      )}

      {/* TECH YOU WANT CAROUSEL (Exact match to screenshot) */}
      {selectedCategory === 'all' && techItems.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <div>
              <h3 className={`font-display font-black text-sm sm:text-base flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                Tech You Want
              </h3>
              <p className="text-[11px] text-neutral-400 mt-0.5">
                Phones & gadget you need
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCategory('electronics')}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all active:scale-95 cursor-pointer shadow-xs ${
                isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800'
              }`}
              title="View all tech items"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar pb-1.5 -mx-4 px-4 sm:mx-0 sm:px-0">
            {techItems.map(product => (
              <PssProductCard
                key={product.id}
                product={product}
                currencySymbol={currencySymbol}
                theme={theme}
                onSelectProduct={onSelectProduct}
                onTriggerPss={onTriggerPss}
                isSaved={isSaved ? isSaved(product.id) : false}
                onToggleSave={onToggleSave}
                className="w-[165px] sm:w-[185px] shrink-0"
              />
            ))}
          </div>
        </div>
      )}

      {/* 3. FEATURED LIVE CO-BUYING HIGHLIGHT (Clean & Premium) */}
      {(selectedCategory === 'all' || selectedCategory === 'community') && featuredGroup && (() => {
        const featuredProd = featuredGroup.product || {
          id: featuredGroup.productId,
          name: featuredGroup.productName || 'PSS Food & Household Bundle',
          image: featuredGroup.productImage || '',
          price: featuredGroup.totalPrice || 0,
          pssPrice: featuredGroup.totalPrice || 0,
          pssDepositPercent: featuredGroup.depositPercent || 10,
          pssPaymentPeriodDays: featuredGroup.paymentPeriodDays || 30,
          description: featuredGroup.description || 'Lock in bulk wholesale pricing by co-buying with verified community members.',
          isBundle: false
        };
        const pssPrice = featuredProd.pssPrice || featuredProd.price || featuredGroup.totalPrice || 0;
        const depositPct = featuredProd.pssDepositPercent || featuredGroup.depositPercent || 10;
        const depositAmt = Math.round((pssPrice * depositPct) / 100);

        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="font-display font-extrabold text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
                  Featured Community Co-Buy
                </h3>
              </div>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                isDark 
                  ? 'text-emerald-400 bg-emerald-950/40 border-emerald-800/40' 
                  : 'text-emerald-700 bg-emerald-50 border-emerald-200'
              }`}>
                {(featuredGroup.participantsCount || 0).toLocaleString()} Co-Buyers Joined
              </span>
            </div>

            <div 
              onClick={() => onOpenCommunityGroup(featuredGroup)}
              className={`p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer group relative overflow-hidden ${
                isDark
                  ? 'bg-[#181818] border-neutral-800 hover:border-[#FF6B00]/70 text-white shadow-xs'
                  : 'bg-white border-neutral-200/90 hover:border-[#FF6B00]/70 text-neutral-900 shadow-2xs hover:shadow-xs'
              }`}
            >
              <div className="flex flex-col sm:flex-row gap-3.5 items-center">
                <div className="relative w-full sm:w-36 h-28 sm:h-28 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 shrink-0">
                  <img
                    src={featuredProd.image || featuredGroup.productImage}
                    alt={featuredProd.name || featuredGroup.productName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 left-2 bg-black/80 px-2 py-0.5 rounded-full text-[8.5px] font-bold text-white border border-white/10">
                    {featuredProd.isBundle ? 'Community Bundle' : 'Co-Buying'}
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-2 text-left w-full">
                  <div>
                    <h4 className="font-display font-extrabold text-sm sm:text-base leading-snug group-hover:text-[#FF6B00] transition-colors">
                      {featuredProd.name || featuredGroup.productName}
                    </h4>
                    <p className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-0.5">
                      {featuredProd.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between pt-1.5 border-t border-neutral-100 dark:border-neutral-800 gap-2.5">
                    <div>
                      <span className="text-[8px] uppercase tracking-wider text-neutral-400 font-bold block">
                        Locked Price
                      </span>
                      <span className="text-sm sm:text-[15px] font-extrabold font-display">
                        {currencySymbol}{pssPrice.toLocaleString()}
                      </span>
                    </div>

                    <div>
                      <span className="text-[8px] uppercase tracking-wider text-[#FF6B00] font-bold block">
                        Deposit ({depositPct}%)
                      </span>
                      <span className="text-xs sm:text-[13px] font-extrabold font-mono text-[#FF6B00]">
                        {currencySymbol}{depositAmt.toLocaleString()}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCommunityGroup(featuredGroup);
                      }}
                      className="h-8.5 px-3.5 rounded-lg bg-[#FF6B00] hover:bg-[#E56000] text-white font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer ml-auto"
                    >
                      <Users className="w-3.5 h-3.5 fill-white" />
                      Join Co-Buy
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 4. ACTIVE COMMUNITY GROUPS SECTION */}
      {(selectedCategory === 'all' || selectedCategory === 'community') && resolvedCommunityGroups.length > 1 && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-display font-extrabold text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
              Active Community Groups
            </h3>
            <span className="text-xs text-neutral-400 font-medium">
              {resolvedCommunityGroups.length} Groups Open
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {resolvedCommunityGroups.map(group => {
              const prod = group.product || {
                name: group.productName,
                image: group.productImage,
                price: group.totalPrice,
                pssPrice: group.totalPrice,
                pssDepositPercent: group.depositPercent,
                pssPaymentPeriodDays: group.paymentPeriodDays
              };
              const pPrice = prod.pssPrice || prod.price || group.totalPrice || 0;
              const dPct = prod.pssDepositPercent || group.depositPercent || 10;
              const dAmt = Math.round((pPrice * dPct) / 100);

              return (
                <div
                  key={group.id}
                  onClick={() => onOpenCommunityGroup(group)}
                  className={`p-2.5 sm:p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                    isDark
                      ? 'bg-[#181818] border-neutral-800 hover:border-[#FF6B00]/70 text-white'
                      : 'bg-white border-neutral-200/90 hover:border-[#FF6B00]/70 text-neutral-900 shadow-2xs hover:shadow-xs'
                  }`}
                >
                  <img
                    src={prod.image || group.productImage}
                    alt={prod.name || group.productName}
                    className="w-12 h-12 rounded-lg object-cover shrink-0 bg-neutral-100 dark:bg-neutral-800"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {(group.participantsCount || 0).toLocaleString()} Co-Buyers
                      </span>
                      <span className="text-[9px] font-mono text-neutral-400">
                        {prod.pssPaymentPeriodDays || group.paymentPeriodDays || 30}d
                      </span>
                    </div>
                    <h5 className="text-[11.5px] font-bold truncate mt-0.5">{prod.name || group.productName}</h5>
                    <div className="flex items-center justify-between mt-0.5 text-[11px]">
                      <span className="font-extrabold font-display">
                        {currencySymbol}{pPrice.toLocaleString()}
                      </span>
                      <span className={`text-[9.5px] font-bold px-1.5 py-0.2 rounded ${
                        isDark 
                          ? 'bg-orange-950/40 text-[#FF6B00] border border-orange-900/30' 
                          : 'bg-[#FFF0E6] text-[#FF6B00] border border-orange-200/60'
                      }`}>
                        Dep: {currencySymbol}{dAmt.toLocaleString()}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. PSS PRODUCTS & BUNDLES CATALOGUE GRID */}
      {selectedCategory !== 'community' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-display font-extrabold text-xs uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
              {selectedCategory === 'all' ? 'All Verified PSS Listings' : `${categories.find(c => c.id === selectedCategory)?.label}`}
            </h3>
            <span className="text-xs text-neutral-400 font-medium">
              {filteredProducts.length} Items Available
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-2.5">
            {filteredProducts.map(product => (
              <PssProductCard
                key={product.id}
                product={product}
                currencySymbol={currencySymbol}
                theme={theme}
                onSelectProduct={onSelectProduct}
                onTriggerPss={onTriggerPss}
                isSaved={isSaved ? isSaved(product.id) : false}
                onToggleSave={onToggleSave}
              />
            ))}
          </div>
        </div>
      )}

    </div>
  );
}

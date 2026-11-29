import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Repeat, Wallet, PlusCircle, CheckCircle, Sparkles, 
  TrendingUp, Share2, Copy, ArrowUpRight, DollarSign, Award, BookOpen
} from 'lucide-react';
import { Product, Order } from '../types';
import { ProcessingOverlay } from './ProcessingOverlay';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { copyToClipboard } from '../utils/clipboard';
import { api } from '../services/apiClient';

interface ResellerDashboardOverlayProps {
  products: Product[];
  walletBalance: number;
  onClose: () => void;
  currencySymbol: string;
  onTransferEarnings: (amount: number) => void;
  onShowToast: (msg: string) => void;
  resellerEarnings: number;
  onRegisterReferral?: (productId: string) => void;
  pendingCommissions?: number;
  orders?: Order[];
  theme?: 'light' | 'dark';
  currentUser?: {
    id?: string;
    marketplazaId?: string;
    name?: string;
  } | null;
}

export function ResellerDashboardOverlay({
  products,
  walletBalance,
  onClose,
  currencySymbol,
  onTransferEarnings,
  onShowToast,
  resellerEarnings,
  onRegisterReferral,
  pendingCommissions = 0,
  orders = [],
  theme = 'light',
  currentUser
}: ResellerDashboardOverlayProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'listings' | 'withdrawable'>('overview');
  const [withdrawalPending, setWithdrawalPending] = useState(false);
  const [analyticsRows, setAnalyticsRows] = useState<any[]>([]);

  useEffect(() => {
    api.resellers?.analytics?.()
      .then((res: any) => {
        const rows = res?.data?.analytics?.per_listing || res?.data?.analytics?.listings || [];
        if (Array.isArray(rows)) setAnalyticsRows(rows);
      })
      .catch(() => {});
  }, []);

  const sharedListings = useMemo(() => {
    if (analyticsRows.length > 0) {
      return analyticsRows.map((row: any) => ({
        ...(products.find(p => p.id === row.listing_id) || products[0] || { id: row.listing_id, name: row.title || 'Resellable Item', price: Number(row.price || 0), image: '' }),
        clicks: Number(row.clicks || 0),
        sales: Number(row.conversions || 0),
        commissionEarned: Number(row.earnings || 0),
      }));
    }
    return products
      .filter(p => p.allowResellers)
      .slice(0, 3)
      .map(p => ({ ...p, clicks: 0, sales: 0, commissionEarned: 0 }));
  }, [analyticsRows, products]);

  const [isProcessing, setIsProcessing] = useState(false);

  const handleWithdrawAll = () => {
    if (resellerEarnings <= 0) return;
    const amount = resellerEarnings;
    setIsProcessing(true);

    setTimeout(() => {
      onTransferEarnings(amount);
      setIsProcessing(false);
      onShowToast("Reseller commissions claimed & transferred to your Escrow Wallet!");
    }, 1500);
  };

  const copyRefLink = (pId: string) => {
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://marketplaza.ng';
    const resellerUserId = currentUser?.marketplazaId || currentUser?.id || 'usr-3';
    const resellLink = `${currentOrigin}/r/${resellerUserId}/${pId}`;
    copyToClipboard(resellLink);
    onShowToast("Unique Resell & Earn link copied to clipboard!");
    if (onRegisterReferral) {
      onRegisterReferral(pId);
    }
  };

  return (
    <div className={`absolute inset-0 z-40 flex flex-col justify-between overflow-hidden font-sans select-none ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-white text-black'}`}>
      
      {/* Header */}
      <div className="h-14 px-4 bg-neutral-900 text-white flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <Repeat className="w-5 h-5 text-[#FF6B00]" />
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider block">Reseller Hub</h3>
            <span className="text-[9px] text-green-400 font-extrabold uppercase block leading-none">Affiliate Active</span>
          </div>
        </div>
        <button 
          onClick={onClose}
          className="w-8 h-8 bg-neutral-800 hover:bg-neutral-700 rounded-full flex items-center justify-center font-bold text-xs text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className={`flex-1 overflow-y-auto p-4 space-y-4 ${theme === 'dark' ? 'bg-[#111111]' : 'bg-neutral-50'}`}>

        {/* Custom Tab Selector */}
        <div className="flex bg-neutral-200/60 rounded-xl p-1 shrink-0">
          {[
            { id: 'overview', n: 'Hot Products' },
            { id: 'listings', n: 'Shared Products' },
            { id: 'withdrawable', n: 'Faq' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 py-2 text-center rounded-lg text-[10px] font-bold cursor-pointer transition-all ${
                activeTab === tab.id 
                  ? 'bg-white text-black shadow-sm' 
                  : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              {tab.n}
            </button>
          ))}
        </div>

        {/* Tab content conditional panels */}
        {activeTab === 'overview' && (
          <div className="space-y-3.5 text-left animate-fadeIn">
            <div className="grid grid-cols-3 gap-2">
              <div className={`rounded-xl p-3 border ${theme === 'dark' ? 'bg-neutral-900/80 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 block">Pending Payout</span>
                <span className="text-sm font-black text-emerald-400 font-mono">{currencySymbol}{resellerEarnings.toLocaleString()}</span>
              </div>
              <div className={`rounded-xl p-3 border ${theme === 'dark' ? 'bg-neutral-900/80 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 block">Shared Links</span>
                <span className="text-sm font-black font-mono">{sharedListings.length}</span>
              </div>
              <div className={`rounded-xl p-3 border ${theme === 'dark' ? 'bg-neutral-900/80 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 block">Total Clicks</span>
                <span className="text-sm font-black text-[#FF6B00] font-mono">{sharedListings.reduce((sum, s) => sum + (s.clicks || 0), 0)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Hot Products Available to Resell</h4>
              <span className="text-[9px] bg-[#FF6B00]/15 text-[#FF6B00] border border-[#FF6B00]/30 font-black px-2 py-0.5 rounded-full uppercase">Escrow Secured</span>
            </div>
            
            {(() => {
              const resellerProducts = products.filter(p => p.allowResellers === true);
              if (resellerProducts.length === 0) {
                return (
                  <div className={`rounded-2xl p-6 border text-center space-y-2 ${
                    theme === 'dark' ? 'bg-neutral-900/70 border-neutral-800 text-neutral-300' : 'bg-neutral-50 border-neutral-200 text-neutral-600'
                  }`}>
                    <Repeat className="w-7 h-7 text-emerald-500 mx-auto opacity-80" />
                    <p className="text-xs font-bold">No resellable products available right now</p>
                    <p className="text-[11px] text-neutral-400 leading-relaxed">
                      Products with reseller commissions enabled by Pro &amp; Premium sellers will appear here automatically.
                    </p>
                  </div>
                );
              }

              return resellerProducts.map((p) => {
                const commissionPercent = p.resellerCommission ?? 10;
                const expectedEarnings = p.price * (commissionPercent / 100);

                return (
                  <div key={p.id} className={`rounded-2xl p-4 border shadow-xs space-y-3 ${
                    theme === 'dark' ? 'bg-neutral-900/80 border-neutral-800' : 'bg-white border-neutral-200/80'
                  }`}>
                    {/* Header: Image, name, seller */}
                    <div className="flex gap-3 min-w-0">
                      <img src={p.image} alt={p.name} className="w-12 h-12 object-cover rounded-xl shrink-0 border border-neutral-700/40" />
                      <div className="min-w-0 flex-1">
                        <h5 className={`text-xs font-bold truncate ${theme === 'dark' ? 'text-white' : 'text-black'}`}>{p.name}</h5>
                        <p className="text-[10px] text-neutral-400 font-medium truncate mt-0.5 flex items-center gap-1">
                          <span>Seller/Shop: <span className={`font-semibold ${theme === 'dark' ? 'text-neutral-200' : 'text-neutral-700'}`}>{p.sellerName || p.marketName}</span></span>
                          <GenesisShieldBadge sellerId={p.sellerId} sellerName={p.sellerName} isGenesisMember={p.isGenesisMember} size="xs" />
                        </p>
                        <p className={`text-xs font-black mt-0.5 ${theme === 'dark' ? 'text-neutral-200' : 'text-black'}`}>
                          Product Price: <span className="font-mono text-[#FF6B00]">{currencySymbol}{(p.price ?? 0).toLocaleString()}</span>
                        </p>
                      </div>
                    </div>

                    {/* Reseller Opportunity Box */}
                    <div className={`rounded-xl p-3 border flex items-center justify-between text-xs text-left ${
                      theme === 'dark' ? 'bg-neutral-950/70 border-neutral-800' : 'bg-neutral-50 border-neutral-100'
                    }`}>
                      <div>
                        <span className="text-[8.5px] text-neutral-400 font-bold uppercase block tracking-wider">Commission</span>
                        <span className={`font-extrabold text-sm ${theme === 'dark' ? 'text-white' : 'text-neutral-800'}`}>{commissionPercent}%</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[8.5px] text-neutral-400 font-bold uppercase block tracking-wider">You Earn Per Sale</span>
                        <span className="font-black text-emerald-500 text-sm font-mono">
                          +{currencySymbol}{expectedEarnings.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* Copy Promo Link Button */}
                    <button
                      onClick={() => copyRefLink(p.id)}
                      className="w-full h-9 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl text-[11px] font-black flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Generate &amp; Copy Promo Link
                    </button>
                  </div>
                );
              });
            })()}
          </div>
        )}

        {activeTab === 'listings' && (
          <div className="space-y-2.5 text-left">
            <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Shared Analytics Log</h4>
            
            {sharedListings.length === 0 ? (
              <div className={`rounded-2xl p-6 border text-center text-xs ${
                theme === 'dark' ? 'bg-neutral-900/70 border-neutral-800 text-neutral-400' : 'bg-neutral-50 border-neutral-200 text-neutral-500'
              }`}>
                No shared reseller links tracked yet. Copy a promo link from Hot Products to start earning.
              </div>
            ) : sharedListings.map((sl) => (
              <div key={sl.id} className={`rounded-2xl p-3 border shadow-sm space-y-2.5 ${
                theme === 'dark' ? 'bg-neutral-900/80 border-neutral-800' : 'bg-white border-neutral-200/80'
              }`}>
                <div className="flex gap-2.5 items-center">
                  {sl.image ? (
                    <img src={sl.image} alt={sl.name} className="w-8 h-8 object-cover rounded-md shrink-0" />
                  ) : (
                    <div className="w-8 h-8 rounded-md bg-neutral-800 flex items-center justify-center shrink-0">
                      <Repeat className="w-4 h-4 text-emerald-400" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h5 className={`text-[11px] font-bold truncate ${theme === 'dark' ? 'text-white' : 'text-black'}`}>{sl.name}</h5>
                    <span className="text-[9px] text-neutral-400 block font-mono">ID: {sl.id}</span>
                  </div>
                </div>

                <div className={`grid grid-cols-3 gap-2 rounded-xl p-2 text-[10px] ${
                  theme === 'dark' ? 'bg-neutral-950/70' : 'bg-neutral-50'
                }`}>
                  <div>
                    <span className="text-neutral-400 block font-medium">Clicks</span>
                    <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-black'}`}>{sl.clicks} clicks</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block font-medium">Sales</span>
                    <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-black'}`}>{sl.sales} sales</span>
                  </div>
                  <div>
                    <span className="text-[#FF6B00] block font-medium">Earned</span>
                    <span className="font-black text-[#FF6B00]">{currencySymbol}{(sl.commissionEarned ?? 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'withdrawable' && (
          <div className={`rounded-2xl p-4 border shadow-sm space-y-3 text-left ${
            theme === 'dark' ? 'bg-neutral-900/80 border-neutral-800 text-neutral-300' : 'bg-white border-neutral-200/80 text-neutral-600'
          }`}>
            <h4 className={`text-xs font-bold flex items-center gap-1.5 ${theme === 'dark' ? 'text-white' : 'text-black'}`}>
              <BookOpen className="w-4 h-4 text-[#FF6B00]" />
              Reseller Program Rules
            </h4>
            <div className="space-y-2.5 text-[11px] leading-relaxed">
              <p>
                <strong>1. How is commission calculated?</strong><br />
                You receive the custom commission percentage decided by the seller during the product listing (ranging from 5% up to 50% of the sale price).
              </p>
              <p>
                <strong>2. Where do my earnings go and when can I claim?</strong><br />
                Reseller commissions are eligible earnings that go directly to your <strong>Earning Card</strong> (Pending Monthly Earnings) and settle on payday each month into your Escrow Wallet!
              </p>
              <p>
                <strong>3. How can I boost click rates?</strong><br />
                Sellers recommend sharing links directly to WhatsApp statuses, Facebook buy/sell groups, and writing helpful descriptions on local street forums.
              </p>
            </div>
          </div>
        )}

      </div>

      {/* Footer close button */}
      <div className={`h-14 px-4 border-t flex items-center shrink-0 ${
        theme === 'dark' ? 'bg-[#121215] border-neutral-800' : 'bg-white border-neutral-100'
      }`}>
        <button 
          onClick={onClose}
          className={`w-full h-10 rounded-xl text-xs font-bold cursor-pointer ${
            theme === 'dark' ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-black hover:bg-neutral-800 text-white'
          }`}
        >
          Return to Profile
        </button>
      </div>

      <ProcessingOverlay 
        isOpen={isProcessing}
        title="Processing Withdrawal"
        subtitle="Claiming reseller commissions and transferring to your Escrow Wallet..."
        status="processing"
        theme={theme}
      />

    </div>
  );
}

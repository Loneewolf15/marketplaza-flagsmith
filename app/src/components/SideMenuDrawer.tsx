import React, { useEffect } from 'react';
import { 
  X, HelpCircle, Package, MessageSquare, ShoppingBag, 
  Clock, Award, Heart, Wallet, Store, Wrench, PlusCircle, 
  ShieldCheck, User, LogOut, ChevronRight, Bell, Sparkles
} from 'lucide-react';
import { hasSellerAccess } from '../utils/marketplaceBugRules';
// @ts-ignore
import shieldLogoImg from '../assets/images/marketplaza_shield_logo_1784906190524.jpg';

export interface SideMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab: string;
  onNavigateTab: (tab: 'home' | 'markets' | 'services' | 'sell' | 'wallet' | 'profile' | 'requests' | 'orders') => void;
  authState: {
    isAuthenticated: boolean;
    user?: any;
    token?: string | null;
  };
  onRequireAuth: () => void;
  onLogout: () => void;
  theme?: 'light' | 'dark';
  cartCount?: number;
  onOpenCart?: () => void;
  onOpenMessages?: () => void;
  unreadMessagesCount?: number;
  unreadNotificationsCount?: number;
  onOpenNotifications?: () => void;
  savedCount?: number;
  onSelectFeedMode?: (mode: 'grid' | 'pss' | 'top_earners' | 'tinder') => void;
  activeOrdersCount?: number;
  walletBalance?: number;
  currencySymbol?: string;
  onShowToast?: (msg: string) => void;
  onUpgradeAccount?: () => void;
}

export const SideMenuDrawer: React.FC<SideMenuDrawerProps> = ({
  isOpen,
  onClose,
  currentTab,
  onNavigateTab,
  authState,
  onRequireAuth,
  onLogout,
  theme = 'light',
  cartCount = 0,
  onOpenCart,
  onOpenMessages,
  unreadMessagesCount = 0,
  unreadNotificationsCount = 0,
  onOpenNotifications,
  savedCount = 0,
  onSelectFeedMode,
  activeOrdersCount = 0,
  walletBalance,
  currencySymbol = '₦',
  onShowToast,
  onUpgradeAccount
}) => {
  // Lock body scroll and handle Escape key when open
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';
  const isSeller = hasSellerAccess(authState?.user, Boolean(authState?.isAuthenticated));

  const handleAction = (callback: () => void) => {
    callback();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
      />

      {/* Drawer Container */}
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div 
          className={`w-[340px] max-w-[88vw] h-full flex flex-col shadow-2xl relative transition-transform animate-in slide-in-from-right duration-250 ease-out ${
            isDark ? 'bg-[#141414] text-white border-l border-neutral-800' : 'bg-white text-neutral-900 border-l border-neutral-200'
          }`}
        >
          {/* 1. Header */}
          <div className={`p-4 border-b flex items-center justify-between shrink-0 ${
            isDark ? 'border-neutral-800 bg-[#181818]' : 'border-neutral-100 bg-neutral-50/70'
          }`}>
            <div className="flex items-center gap-2.5">
              <img 
                src={shieldLogoImg} 
                alt="Marketplaza" 
                className="w-7 h-7 rounded-lg object-contain shadow-xs" 
              />
              <div className="flex flex-col">
                <span className="font-display font-black text-base tracking-tight leading-none">
                  Market<span className="text-[#FF6B00]">plaza</span>
                </span>
                <span className="text-[10px] text-neutral-400 font-medium tracking-tight mt-0.5">
                  Navigation & Services
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className={`p-2 rounded-xl transition-all active:scale-95 cursor-pointer ${
                isDark ? 'hover:bg-neutral-800 text-neutral-400 hover:text-white' : 'hover:bg-neutral-200/80 text-neutral-500 hover:text-black'
              }`}
              title="Close Menu"
              aria-label="Close Menu"
            >
              <X className="w-5 h-5 stroke-[2]" />
            </button>
          </div>

          {/* 2. User Profile Strip */}
          <div className={`p-3.5 mx-3 mt-3 rounded-2xl border transition-all ${
            isDark ? 'bg-neutral-900/80 border-neutral-800' : 'bg-neutral-50 border-neutral-200/70 shadow-2xs'
          }`}>
            {authState.isAuthenticated && authState.user ? (
              <div className="flex items-center justify-between gap-3">
                <div 
                  onClick={() => handleAction(() => onNavigateTab('profile'))}
                  className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
                >
                  <img
                    src={authState.user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                    alt={authState.user.name || 'Member'}
                    className="w-10 h-10 rounded-full object-cover border-2 border-[#FF6B00]/40 group-hover:border-[#FF6B00] transition-colors shrink-0"
                  />
                  <div className="flex flex-col min-w-0 text-left">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold truncate group-hover:text-[#FF6B00] transition-colors">
                        {authState.user.name || 'Marketplaza Member'}
                      </span>
                      {authState.user.isVerified && (
                        <span className="w-3.5 h-3.5 bg-blue-500 text-white rounded-full flex items-center justify-center text-[8px] font-black shrink-0">
                          ✓
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-neutral-400 truncate font-mono">
                      {authState.user.marketplazaId || authState.user.id || 'Member'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigateTab('profile'))}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-[#FF6B00] hover:bg-neutral-200/50 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                  title="View Profile"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-col text-left">
                  <span className="text-xs font-bold">Welcome to Marketplaza</span>
                  <span className="text-[10px] text-neutral-400 leading-tight">
                    Sign in to track orders, chats & wallet
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleAction(onRequireAuth)}
                  className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-[#FF6B00] hover:bg-[#E56000] text-white shadow-xs active:scale-95 transition-all cursor-pointer shrink-0"
                >
                  Sign In
                </button>
              </div>
            )}
          </div>

          {/* 3. Scrollable Navigation List */}
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 text-left">
            {!authState.isAuthenticated ? (
              /* Unauthenticated View: Exclusively Demands & Bids and Skill Systems */
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400 px-2 mb-1.5 block">
                  Quick Access
                </span>
                <div className="space-y-1">
                  {/* Demands & Bids */}
                  <button
                    type="button"
                    onClick={() => handleAction(() => onNavigateTab('requests'))}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                      currentTab === 'requests'
                        ? 'bg-[#FF6B00]/15 text-[#FF6B00] font-bold'
                        : isDark
                          ? 'hover:bg-neutral-800/80 text-neutral-200'
                          : 'hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-[#FF6B00] flex items-center justify-center shrink-0">
                        <HelpCircle className="w-4.5 h-4.5 stroke-[2]" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold leading-tight">Demands & Bids</span>
                        <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                          Crowdsourced buyer requests & RFQs
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  </button>

                  {/* Skilled Artisans */}
                  <button
                    type="button"
                    onClick={() => handleAction(() => onNavigateTab('services'))}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                      currentTab === 'services'
                        ? 'bg-[#FF6B00]/15 text-[#FF6B00] font-bold'
                        : isDark
                          ? 'hover:bg-neutral-800/80 text-neutral-200'
                          : 'hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                        <Wrench className="w-4.5 h-4.5 stroke-[2]" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold leading-tight">Skilled Artisans</span>
                        <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                          Carpentry, electrical, plumbing & repair
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  </button>
                </div>
              </div>
            ) : (
              /* Authenticated Member View: Full Navigation Suite */
              <>
            {/* Section A: Priority Auxiliary Actions */}
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400 px-2 mb-1.5 block">
                Direct Services
              </span>
              <div className="space-y-1">
                {/* Demands / Requests */}
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigateTab('requests'))}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                    currentTab === 'requests'
                      ? 'bg-[#FF6B00]/15 text-[#FF6B00] font-bold'
                      : isDark
                        ? 'hover:bg-neutral-800/80 text-neutral-200'
                        : 'hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-[#FF6B00] flex items-center justify-center shrink-0">
                      <HelpCircle className="w-4.5 h-4.5 stroke-[2]" />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-bold leading-tight">Demands & Bids</span>
                      <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                        Crowdsourced buyer requests & RFQs
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                </button>

                {/* Orders & Escrow */}
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigateTab('orders'))}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                    currentTab === 'orders'
                      ? 'bg-[#FF6B00]/15 text-[#FF6B00] font-bold'
                      : isDark
                        ? 'hover:bg-neutral-800/80 text-neutral-200'
                        : 'hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                      <Package className="w-4.5 h-4.5 stroke-[2]" />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-bold leading-tight">Orders & Escrow</span>
                      <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                        Track delivery, inspection & releases
                      </span>
                    </div>
                  </div>
                  {activeOrdersCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500 text-white shrink-0">
                      {activeOrdersCount}
                    </span>
                  ) : (
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  )}
                </button>

                {/* Direct Messages */}
                {onOpenMessages && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenMessages)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                      isDark ? 'hover:bg-neutral-800/80 text-neutral-200' : 'hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                        <MessageSquare className="w-4.5 h-4.5 stroke-[2]" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold leading-tight">Direct Messages</span>
                        <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                          Chat with merchants & buyers
                        </span>
                      </div>
                    </div>
                    {unreadMessagesCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#FF6B00] text-white shrink-0 animate-pulse">
                        {unreadMessagesCount}
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                    )}
                  </button>
                )}

                {/* Shopping Bag */}
                {onOpenCart && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenCart)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                      isDark ? 'hover:bg-neutral-800/80 text-neutral-200' : 'hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-4.5 h-4.5 stroke-[2]" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold leading-tight">Shopping Bag</span>
                        <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                          Review pending checkout items
                        </span>
                      </div>
                    </div>
                    {cartCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#FF6B00] text-white shrink-0">
                        {cartCount}
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                    )}
                  </button>
                )}

                {/* Notifications Drawer */}
                {onOpenNotifications && (
                  <button
                    type="button"
                    onClick={() => handleAction(onOpenNotifications)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                      isDark ? 'hover:bg-neutral-800/80 text-neutral-200' : 'hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                        <Bell className="w-4.5 h-4.5 stroke-[2]" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold leading-tight">Activity Alerts</span>
                        <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                          Order, price & platform notifications
                        </span>
                      </div>
                    </div>
                    {unreadNotificationsCount > 0 ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#FF6B00] text-white shrink-0 animate-pulse">
                        {unreadNotificationsCount}
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Section B: Financial & Discovery Options */}
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400 px-2 mb-1.5 block">
                Fintech & Discovery
              </span>
              <div className="space-y-1">
                {/* Pay Small Small (PSS) */}
                {onSelectFeedMode && (
                  <button
                    type="button"
                    onClick={() => handleAction(() => {
                      onNavigateTab('home');
                      onSelectFeedMode('pss');
                    })}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                      isDark ? 'hover:bg-neutral-800/80 text-neutral-200' : 'hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
                        <Clock className="w-4.5 h-4.5 stroke-[2]" />
                      </div>
                      <div className="flex flex-col text-left">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold leading-tight">Pay Small Small</span>
                          <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-400">
                            PSS
                          </span>
                        </div>
                        <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                          Zero-interest installment plans
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  </button>
                )}

                {/* Top Earners Leaderboard */}
                {onSelectFeedMode && (
                  <button
                    type="button"
                    onClick={() => handleAction(() => {
                      onNavigateTab('home');
                      onSelectFeedMode('top_earners');
                    })}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                      isDark ? 'hover:bg-neutral-800/80 text-neutral-200' : 'hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-yellow-500/10 text-yellow-500 flex items-center justify-center shrink-0">
                        <Award className="w-4.5 h-4.5 stroke-[2]" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold leading-tight">Top Earners & Resell</span>
                        <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                          Weekly payout ranks & affiliate bonuses
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  </button>
                )}

                {/* Escrow Wallet */}
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigateTab('wallet'))}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                    currentTab === 'wallet'
                      ? 'bg-[#FF6B00]/15 text-[#FF6B00] font-bold'
                      : isDark
                        ? 'hover:bg-neutral-800/80 text-neutral-200'
                        : 'hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-500 flex items-center justify-center shrink-0">
                      <Wallet className="w-4.5 h-4.5 stroke-[2]" />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-bold leading-tight">Escrow Wallet</span>
                      <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                        {walletBalance !== undefined 
                          ? `Balance: ${currencySymbol}${walletBalance.toLocaleString('en-NG')}` 
                          : 'Ledger, top-ups & withdrawals'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                </button>
              </div>
            </div>

            {/* Section C: Markets & Services Quick Links */}
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-neutral-400 px-2 mb-1.5 block">
                Plaza Ecosystem
              </span>
              <div className="space-y-1">
                {/* Physical Markets */}
                <button
                  type="button"
                  onClick={() => handleAction(() => onNavigateTab('markets'))}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                    currentTab === 'markets'
                      ? 'bg-[#FF6B00]/15 text-[#FF6B00] font-bold'
                      : isDark
                        ? 'hover:bg-neutral-800/80 text-neutral-200'
                        : 'hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-500 flex items-center justify-center shrink-0">
                      <Store className="w-4.5 h-4.5 stroke-[2]" />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-bold leading-tight">Physical Markets</span>
                      <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                        Balogun, Alaba, Wuse & Onitsha shops
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                </button>

                {/* Artisan Services */}
                <button
                  type="button"
                  onClick={() => {
                    if (!authState.isAuthenticated) {
                      handleAction(onRequireAuth);
                      return;
                    }
                    handleAction(() => onNavigateTab('services'));
                  }}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                    currentTab === 'services'
                      ? 'bg-[#FF6B00]/15 text-[#FF6B00] font-bold'
                      : isDark
                        ? 'hover:bg-neutral-800/80 text-neutral-200'
                        : 'hover:bg-neutral-100 text-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                      <Wrench className="w-4.5 h-4.5 stroke-[2]" />
                    </div>
                    <div className="flex flex-col text-left">
                      <span className="text-xs font-bold leading-tight">Skilled Artisans</span>
                      <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                        Carpentry, electrical, plumbing & repair
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                </button>

                {/* Sell / Merchant Studio (Only visible if authenticated and confirmed seller) */}
                {isSeller && (
                  <button
                    type="button"
                    onClick={() => handleAction(() => onNavigateTab('sell'))}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                      currentTab === 'sell'
                        ? 'bg-[#FF6B00]/15 text-[#FF6B00] font-bold'
                        : isDark
                          ? 'hover:bg-neutral-800/80 text-neutral-200'
                          : 'hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-orange-600/15 text-[#FF6B00] flex items-center justify-center shrink-0">
                        <PlusCircle className="w-4.5 h-4.5 stroke-[2]" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold leading-tight">Seller Studio</span>
                        <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                          Post new product or manage shop
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  </button>
                )}

                {isSeller && authState.user?.sellerRole !== 'premium' && (
                  <button
                    type="button"
                    onClick={() => handleAction(() => (onUpgradeAccount ? onUpgradeAccount() : onNavigateTab('sell')))}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all cursor-pointer ${
                      isDark ? 'hover:bg-neutral-800/80 text-neutral-200' : 'hover:bg-neutral-100 text-neutral-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4.5 h-4.5 stroke-[2]" />
                      </div>
                      <div className="flex flex-col text-left">
                        <span className="text-xs font-bold leading-tight">Upgrade Account</span>
                        <span className="text-[10px] text-neutral-400 leading-tight mt-0.5">
                          Upgrade shop plan &amp; unlock higher limits
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                  </button>
                )}
              </div>
            </div>
            </>
            )}

            {/* Escrow Trust Banner */}
            <div className={`p-3 rounded-xl border flex items-start gap-2.5 ${
              isDark ? 'bg-emerald-950/20 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}>
              <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5 text-emerald-500" />
              <div className="flex flex-col text-left text-[11px] leading-snug">
                <span className="font-bold">Genesis Shield Escrow</span>
                <span className="text-[10px] opacity-80 mt-0.5">
                  Payment is safely held in escrow until you inspect and approve your delivery.
                </span>
              </div>
            </div>

          </div>

          {/* 4. Footer */}
          <div className={`p-3.5 border-t flex items-center justify-between shrink-0 ${
            isDark ? 'border-neutral-800 bg-[#161616]' : 'border-neutral-100 bg-neutral-50'
          }`}>
            <div className="flex flex-col text-left">
              <span className="text-[11px] font-bold text-neutral-400">
                Marketplaza v1.2
              </span>
              <span className="text-[9px] text-neutral-500">
                Africa's Digital Street Economy
              </span>
            </div>

            {authState.isAuthenticated ? (
              <button
                type="button"
                onClick={() => handleAction(onLogout)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isDark ? 'hover:bg-neutral-800 text-neutral-400 hover:text-rose-400' : 'hover:bg-neutral-200/60 text-neutral-600 hover:text-rose-600'
                }`}
                title="Log Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleAction(onRequireAuth)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#FF6B00] text-white hover:bg-[#E56000] shadow-xs cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

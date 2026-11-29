import { useState, useEffect, useMemo, useRef } from 'react';
import {
  User, Shield, ShieldCheck, ChevronRight, ChevronDown, ShoppingBag, Heart,
  Store, Settings, HelpCircle, LogOut, CheckCircle, Clock, MapPin, X,
  Moon, Sun, Laptop, Repeat, Truck, Users, Share2, Copy, Check, Sparkles, Building2, Trash2,
  Globe, Fingerprint, AlertCircle, Mail, Phone, UserCheck, Bell, Eye, Package, Crown, Star,
  MessageSquare, Wrench, Loader2, Coins, ArrowLeft, Camera, Edit2, Upload
} from 'lucide-react';
import api from '../services/apiClient';
import { Product, Order, ProductReview, BusinessVerificationRequest } from '../types';
import { getProductLocationDisplay } from '../data/locations';
import { formatPrice } from '../utils/currency';
import { ProcessingOverlay } from './ProcessingOverlay';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { VariantBadges } from './VariantBadges';
import { FollowListModal, FollowUserData } from './FollowListModal';
import { getUserStats, getUserFollowersList, getUserFollowingList } from '../utils/userStats';
import { EscrowDispatchTimer } from './EscrowDispatchTimer';
import { copyToClipboard } from '../utils/clipboard';
import { EditProfilePage } from './EditProfilePage';
import { OrdersTab } from './OrdersTab';
import { isDeliveryAgentOnboardingEnabled } from '../services/flagsmithService';

interface ProfileTabProps {
  user: {
    id?: string;
    name: string;
    email: string;
    marketplazaId: string;
    avatar: string;
    isVerified: boolean;
    isBusinessVerified?: boolean;
    sellerRole?: 'none' | 'regular' | 'premium';
    role?: string;
    isReseller?: boolean;
    resellerExpiresAt?: string | null;
    isBuilder?: boolean;
    isBusinessPartner?: boolean;
    businessCategory?: string;
    businessLocation?: string;
    builderRank?: string;
    deliveryRole?: 'none' | 'pending' | 'approved' | 'rejected';
    artisanRole?: 'none' | 'pending' | 'approved' | 'rejected';
    totalReferredCount?: number;
    referredBy?: string;
  } | null;
  onLogout: () => void;
  onSwitchTab: (tab: 'home' | 'markets' | 'sell' | 'wallet' | 'profile' | 'orders' | 'requests' | 'services') => void;
  savedProducts: Product[];
  onToggleSaveProduct?: (productId: string) => void;
  onSelectProduct: (p: Product) => void;
  orders: Order[];
  currencySymbol: string;
  onSelectCurrency: (symbol: string) => void;
  theme?: 'light' | 'dark';
  themeMode?: 'light' | 'dark' | 'system';
  onChangeThemeMode?: (mode: 'light' | 'dark' | 'system') => void;
  onToggleTheme?: () => void;
  onOpenResellerDashboard?: () => void;
  onOpenDeliveryDashboard?: () => void;
  activeWorkspace?: 'seller' | 'reseller' | 'delivery';
  /** Re-fetch the signed-in user's profile from the server (after a renewal) */
  onRefreshProfile?: () => void;
  onSelectWorkspace?: (ws: 'seller' | 'reseller' | 'delivery') => void;
  onOpenBecomeSeller?: () => void;
  onOpenBuilderHub?: () => void;
  onOpenBecomeArtisan?: () => void;
  onOpenAdminDashboard?: () => void;
  autoOpenOrderId?: string | null;
  onClearAutoOpenOrder?: () => void;
  onUpdateOrderStatus?: (orderId: string, status: Order['status'], details?: { disputeReason?: string; disputeDescription?: string; disputeImage?: string; disputeResolution?: 'keep_product' | 'refund'; cancelReason?: string;[key: string]: any }) => void;
  reviews?: ProductReview[];
  reviewedOrderIds?: string[];
  onAddReview?: (productId: string, rating: number, text: string, orderId: string, vendorRating?: number) => void;
  onSimulateReferredSignup?: (referrerId: string) => void;
  allProducts?: Product[];
  followingNames?: string[];
  onToggleFollow?: (targetName: string, targetId?: string) => void;
  onOpenPublicProfile?: (user: any) => void;
  followedAlertsEnabled?: boolean;
  onToggleFollowedAlerts?: (enabled: boolean) => void;
  businessVerifications?: BusinessVerificationRequest[];
  feedMode?: 'grid' | 'tiktok' | 'tinder' | 'top_earners' | 'pss';
  onSetFeedMode?: (mode: 'grid' | 'tiktok' | 'tinder' | 'top_earners' | 'pss') => void;
  onOpenMessages?: () => void;
  onUpdateUser?: (updated: { name?: string; avatar?: string; phone?: string; location?: string }) => void;
  onShowToast?: (message: string) => void;
}

export function ProfileTab({
  user,
  onLogout,
  onSwitchTab,
  savedProducts,
  onToggleSaveProduct,
  onSelectProduct,
  orders,
  currencySymbol,
  onSelectCurrency,
  theme = 'light',
  themeMode = 'system',
  onChangeThemeMode,
  onToggleTheme,
  onOpenResellerDashboard,
  onOpenDeliveryDashboard,
  activeWorkspace = 'seller',
  onSelectWorkspace,
  onRefreshProfile,
  onOpenBecomeSeller,
  onOpenBuilderHub,
  onOpenBecomeArtisan,
  onOpenAdminDashboard,
  autoOpenOrderId,
  onClearAutoOpenOrder,
  onUpdateOrderStatus,
  reviews = [],
  reviewedOrderIds = [],
  onAddReview,
  onSimulateReferredSignup,
  allProducts = [],
  followingNames = [],
  onToggleFollow,
  onOpenPublicProfile,
  followedAlertsEnabled = true,
  onToggleFollowedAlerts,
  businessVerifications = [],
  feedMode = 'grid',
  onSetFeedMode,
  onOpenMessages,
  onUpdateUser,
  onShowToast
}: ProfileTabProps) {
  const [workspacePlan, setWorkspacePlan] = useState<WorkspacePlan | null>(null);
  // Profile layout: 'b' (redesign) for everyone since 29 Nov 2026. The previous layout is kept as a backup
  // and opens with ?profile=a in the address.
  const profileVariant: 'a' | 'b' = (() => {
    try { return new URLSearchParams(window.location.search).get('profile') === 'a' ? 'a' : 'b'; } catch { return 'b'; }
  })();
  const [showOrdersModal, setShowOrdersModal] = useState(false);
  const [showSavedModal, setShowSavedModal] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showMarketsPlazaModal, setShowMarketsPlazaModal] = useState(false);
  const [showFollowModal, setShowFollowModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [followModalInitialTab, setFollowModalInitialTab] = useState<'followers' | 'following'>('followers');
  const [followedAlertsLocal, setFollowedAlertsLocal] = useState(followedAlertsEnabled);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState<'Nigeria' | 'Ghana' | 'Kenya'>('Nigeria');
  const [biometricEnabled, setBiometricEnabled] = useState(true);

  // Dedicated Profile Page Router: 'hub' or 'edit'
  const [profileView, setProfileView] = useState<'hub' | 'edit'>(() => {
    if (typeof window !== 'undefined') {
      const p = window.location.pathname.toLowerCase();
      const h = window.location.hash.toLowerCase();
      if (p === '/profile/edit' || p === '/edit-profile' || h === '#edit' || h === '#edit-profile') {
        return 'edit';
      }
    }
    return 'hub';
  });

  useEffect(() => {
    const handleUrlChange = () => {
      if (typeof window !== 'undefined') {
        const p = window.location.pathname.toLowerCase();
        const h = window.location.hash.toLowerCase();
        if (p === '/profile/edit' || p === '/edit-profile' || h === '#edit' || h === '#edit-profile') {
          setProfileView('edit');
        } else if (p === '/profile' || p === '/account') {
          setProfileView('hub');
        }
      }
    };
    window.addEventListener('popstate', handleUrlChange);
    return () => window.removeEventListener('popstate', handleUrlChange);
  }, []);

  const handleOpenEditPage = () => {
    setProfileView('edit');
    if (typeof window !== 'undefined' && window.location.pathname.toLowerCase() !== '/profile/edit') {
      window.history.pushState({ subView: 'edit' }, '', '/profile/edit');
    }
  };

  const handleBackToHub = () => {
    setProfileView('hub');
    if (typeof window !== 'undefined' && window.location.pathname.toLowerCase() !== '/profile') {
      window.history.pushState({ subView: 'hub' }, '', '/profile');
    }
  };

  // In-app Feedback states
  const [feedbackCategory, setFeedbackCategory] = useState<'general' | 'bug' | 'feature'>('general');
  const [feedbackText, setFeedbackText] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const handleSubmitFeedback = async () => {
    if (!feedbackText.trim()) return;
    setIsSubmittingFeedback(true);
    try {
      const res = await api.telemetry.submitFeedback({
        category: feedbackCategory,
        message: feedbackText.trim(),
        comment: feedbackText.trim(),
        rating: 5,
        contact_email: user?.email || undefined
      });
      if (res.status) {
        setFeedbackText('');
        setFeedbackSubmitted(true);
        setTimeout(() => setFeedbackSubmitted(false), 3000);
      }
    } catch { }
    setIsSubmittingFeedback(false);
  };

  // Business verification status for current user
  const isApprovedBusinessVerified = useMemo(() => {
    if (!user || user.sellerRole !== 'premium') return false;
    const cleanName = (user.name || '').toLowerCase().trim();
    const req = businessVerifications?.find(bv => {
      const matchName = bv.sellerName && bv.sellerName.toLowerCase().trim() === cleanName;
      const matchId = bv.sellerId && (user as any).id && bv.sellerId === (user as any).id;
      const matchCurrent = bv.sellerId === 'current_user';
      return matchName || matchId || matchCurrent;
    });
    if (req) {
      return req.status === 'approved';
    }
    return Boolean(user.isBusinessVerified);
  }, [user, businessVerifications]);

  // Filter products listed by this user
  const myListedProducts = useMemo(() => {
    if (!user) return [];
    return allProducts.filter(p => {
      if (p.isPaused) return false;
      const matchName = p.sellerName && user.name && p.sellerName.toLowerCase().trim() === user.name.toLowerCase().trim();
      const matchId = p.sellerId && (user as any).id && p.sellerId.trim() === (user as any).id.trim();
      return matchName || matchId;
    });
  }, [allProducts, user]);

  const [realFollowers, setRealFollowers] = useState<FollowUserData[]>([]);
  const [realFollowing, setRealFollowing] = useState<FollowUserData[]>([]);
  const [liveFollowersCount, setLiveFollowersCount] = useState<number>((user as any)?.followersCount ?? 0);
  const [followersLoaded, setFollowersLoaded] = useState(false);
  const [followingLoaded, setFollowingLoaded] = useState(false);

  const currentProfileUserId = (user as any)?.user_id || (user as any)?.id || user?.marketplazaId;

  useEffect(() => {
    setRealFollowers([]);
    setRealFollowing([]);
    setLiveFollowersCount(0);
    setFollowersLoaded(false);
    setFollowingLoaded(false);
    if (!currentProfileUserId) return;
    let isMounted = true;

    // Fetch live profile stats
    api.social.getUserProfile(currentProfileUserId).then((res: any) => {
      if (isMounted && res && res.status && res.data) {
        if (typeof res.data.followers_count === 'number') {
          setLiveFollowersCount(res.data.followers_count);
        }
      }
    }).catch(() => {});

    // Fetch live followers
    api.social.getFollowers(currentProfileUserId).then((res: any) => {
      if (isMounted && res && res.status && Array.isArray(res.data)) {
        const mapped: FollowUserData[] = res.data.map((item: any) => ({
          id: item.user_id || item.id,
          name: item.name || 'User',
          avatar: item.profile_picture || item.profile_pic_url || '',
          marketplazaId: item.user_id,
          isVerified: Boolean(item.is_verified),
          location: item.location || item.state,
          followersCount: item.followers_count || 0
        }));
        setRealFollowers(mapped);
        setFollowersLoaded(true);
      }
    }).catch(() => {});

    // Fetch live following
    api.social.getFollowing(currentProfileUserId).then((res: any) => {
      if (isMounted && res && res.status && Array.isArray(res.data)) {
        const mapped: FollowUserData[] = res.data.map((item: any) => ({
          id: item.user_id || item.id,
          name: item.name || 'Merchant',
          avatar: item.profile_picture || item.profile_pic_url || '',
          marketplazaId: item.user_id,
          isVerified: Boolean(item.is_verified),
          location: item.location || item.state,
          followersCount: item.followers_count || 0
        }));
        setRealFollowing(mapped);
        setFollowingLoaded(true);
      }
    }).catch(() => {});

    return () => { isMounted = false; };
  }, [currentProfileUserId]);

  // Followers list for current user
  const ownFollowersList: FollowUserData[] = useMemo(() => {
    if (followersLoaded) return realFollowers;
    return currentProfileUserId ? [] : getUserFollowersList(user?.name || 'Current User');
  }, [currentProfileUserId, followersLoaded, realFollowers, user?.name]);

  // Following list for current user, dynamic from followingNames
  const ownFollowingList: FollowUserData[] = useMemo(() => {
    if (followingLoaded) return realFollowing;
    return currentProfileUserId ? [] : getUserFollowingList(user?.name || 'Current User', followingNames);
  }, [currentProfileUserId, followingLoaded, followingNames, realFollowing, user?.name]);

  const userStats = useMemo(() => {
    return getUserStats(user?.name || 'Current User', (user as any)?.id);
  }, [user?.name, (user as any)?.id]);

  const followersCount = liveFollowersCount;
  const followingCount = followingLoaded ? realFollowing.length : (currentProfileUserId ? 0 : followingNames.length);


  const handleSaveSettings = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setShowSettingsModal(false);
    }, 1500);
  };
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderTab, setOrderTab] = useState<'active' | 'history'>('active');

  const [copiedReferral, setCopiedReferral] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [monetizationStatus, setMonetizationStatus] = useState<any>(null);
  const [isChecklistExpanded, setIsChecklistExpanded] = useState(false);
  const [quickDob, setQuickDob] = useState('');
  const [isSavingQuickDob, setIsSavingQuickDob] = useState(false);

  useEffect(() => {
    if (!user?.id && !user?.marketplazaId) return;
    let active = true;
    api.auth.getReferralMonetizationStatus().then((res) => {
      if (active && res?.status && res?.data) {
        setMonetizationStatus(res.data);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [user?.id, user?.marketplazaId]);

  // Dynamically fetch current domain/URL (e.g. marketplaza.ng, marketplaza.app, or local dev) and append user ID
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://marketplaza.ng';
  const referralUserId = user?.marketplazaId || (user as any)?.id || 'MPZ-USER';
  const referralLink = `${currentOrigin}/ref/${referralUserId}`;

  const handleCopyReferral = () => {
    copyToClipboard(referralLink);
    setCopiedReferral(true);
    setTimeout(() => setCopiedReferral(false), 2500);
  };

  const [showConfirmComplete, setShowConfirmComplete] = useState(false);
  const [confirmReceived, setConfirmReceived] = useState(false);
  const [confirmIrreversible, setConfirmIrreversible] = useState(false);
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [disputeReason, setDisputeReason] = useState('Order not delivered');
  const [disputeDescription, setDisputeDescription] = useState('');
  const [disputeImage, setDisputeImage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);

  useEffect(() => {
    setShowConfirmComplete(false);
    setConfirmReceived(false);
    setConfirmIrreversible(false);
    setShowDisputeForm(false);
    setDisputeReason('Order not delivered');
    setDisputeDescription('');
    setDisputeImage(null);
  }, [selectedOrder]);

  useEffect(() => {
    if (autoOpenOrderId) {
      if (onSwitchTab) {
        onSwitchTab('orders');
      } else {
        const order = orders.find(o => o.id === autoOpenOrderId);
        if (order) {
          setSelectedOrder(order);
          setShowOrdersModal(true);
        }
      }
      if (onClearAutoOpenOrder) {
        onClearAutoOpenOrder();
      }
    }
  }, [autoOpenOrderId, orders, onSwitchTab, onClearAutoOpenOrder]);

  const [activeFaqIndex, setActiveFaqIndex] = useState<number | null>(null);

  const activeSelectedOrder = selectedOrder ? (orders.find(o => o.id === selectedOrder.id) || selectedOrder) : null;

  const buyingSteps = [
    {
      step: '1',
      title: 'Find an item',
      desc: 'Use Search or Browse Markets on the Explore tab to find what you need and compare prices.',
      icon: ShoppingBag,
    },
    {
      step: '2',
      title: 'Check shop & delivery details',
      desc: 'Open the product to check photos, price, seller location, and delivery options before adding to your bag.',
      icon: Store,
    },
    {
      step: '3',
      title: 'Pay safely with Escrow',
      desc: 'Place your order at checkout. Marketplaza holds your money safely so the seller does not get paid until you receive your item.',
      icon: ShieldCheck,
    },
    {
      step: '4',
      title: 'Track your delivery',
      desc: 'Go to Orders in the bottom menu to follow your delivery status or message the seller directly in-app.',
      icon: Truck,
    },
    {
      step: '5',
      title: 'Inspect, confirm, or report an issue',
      desc: 'Check your item when it arrives. Tap Confirm Delivery if it matches, or tap Report a Problem / contact support if anything is wrong.',
      icon: CheckCircle,
    },
  ];

  const faqs = [
    { q: 'How does Marketplaza Escrow protect my money?', a: 'When you pay for an order, Marketplaza holds your payment safely until your item arrives and you confirm it matches what you ordered. Only after your confirmation is the money released to the seller.' },
    { q: 'How do I find an item and place an order?', a: 'Type what you want in the search bar on Explore or browse by market and category. Tap any product, choose your quantity or option, tap Add to Bag, and complete checkout using your wallet or card/transfer.' },
    { q: 'How do I track my delivery?', a: 'Open Orders from the navigation bar and tap your order to see live status updates (Pending, Processing, In Transit, Delivered). You can also message the seller directly from the order screen.' },
    { q: 'What if my order is wrong, damaged, or never arrives?', a: 'Do not confirm delivery. Open your order in Orders and tap Report a Problem to pause payout and open a review, or email Help@marketplaza.app or call +234 803 123 4567 for immediate help.' },
    { q: 'What are the delivery timescales?', a: 'Standard street courier delivery takes between 6 to 24 hours within the same city, while inter-state deliveries depend on the seller and courier schedule shown at checkout.' },
    { q: 'How do I earn as a product reseller?', a: 'Tap Resell on any eligible product to copy your personal referral link. Share it on WhatsApp or social media—when someone buys through your link, you earn a cash commission in your wallet.' }
  ];

  if (profileView === 'edit') {
    return (
      <div className="flex-1 h-full w-full overflow-hidden flex flex-col">
        <EditProfilePage
          user={user}
          onBack={handleBackToHub}
          onUpdateUser={onUpdateUser}
          onShowToast={onShowToast}
          theme={theme}
        />
      </div>
    );
  }


  // Shared pieces used by both profile layouts (A = current, B = redesign under review)
  const workspacePlanPanel = (
    <>
          {/* Plan for the selected workspace, always as reported by the server */}
          {workspacePlan && workspacePlan.workspace === activeWorkspace && (
            <div className={`p-3 rounded-xl border text-xs space-y-1.5 ${theme === 'dark' ? 'bg-neutral-900/60 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
              {workspacePlan.loading ? (
                <span className="text-neutral-400">Loading your plan...</span>
              ) : workspacePlan.error ? (
                <span className="text-rose-500">{workspacePlan.error}</span>
              ) : workspacePlan.workspace === 'seller' ? (
                <>
                  <div className="flex items-center justify-between font-bold">
                    <span>{workspacePlan.planName} plan</span>
                    <span className="text-neutral-400 font-medium">{workspacePlan.listingsUsed} / {workspacePlan.listingsLimit} products</span>
                  </div>
                  {workspacePlan.expiresAt && (
                    <span className="block text-neutral-400">{workspacePlan.autoRenew ? 'Renews on' : 'Ends on'} {new Date(workspacePlan.expiresAt).toLocaleDateString()}</span>
                  )}
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between font-bold">
                    <span>Reseller membership</span>
                    {/* Three real states: never activated, active, lapsed. It used to say "Expired" and "Not activated yet" at once. */}
                    <span className={workspacePlan.active ? 'text-emerald-500' : workspacePlan.expiresAt ? 'text-rose-500' : 'text-neutral-400'}>
                      {workspacePlan.active ? 'Active' : workspacePlan.expiresAt ? 'Expired' : 'Not active'}
                    </span>
                  </div>
                  <span className="block text-neutral-400">
                    {workspacePlan.active && workspacePlan.expiresAt
                      ? `Active until ${new Date(workspacePlan.expiresAt).toLocaleDateString()}.`
                      : workspacePlan.expiresAt
                        ? `Expired on ${new Date(workspacePlan.expiresAt).toLocaleDateString()}.`
                        : 'Activate to resell products and earn commission on every sale.'}
                    {' '}
                    {Number(workspacePlan.fee || 0) > 0
                      ? `\u20A6${Number(workspacePlan.fee).toLocaleString()} per ${workspacePlan.termMonths === 1 ? 'month' : `${workspacePlan.termMonths || 3} months`}.`
                      : 'Free.'}
                  </span>
                  {workspacePlan.renewable && (
                    <button
                      type="button"
                      disabled={workspacePlan.renewing}
                      onClick={async () => {
                        setWorkspacePlan(prev => prev ? { ...prev, renewing: true } : prev);
                        const res: any = await api.resellers.activate().catch(() => null);
                        if (res?.status) {
                          setWorkspacePlan(prev => prev ? { ...prev, renewing: false, active: true, expiresAt: res.data?.expires_at || prev.expiresAt, renewable: false } : prev);
                          onRefreshProfile?.();
                        } else {
                          setWorkspacePlan(prev => prev ? { ...prev, renewing: false, error: res?.message || 'Renewal failed. Check your wallet balance.' } : prev);
                        }
                      }}
                      className="mt-1 w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-60 cursor-pointer"
                    >
                      {workspacePlan.renewing ? 'Processing...' : workspacePlan.active ? 'Renew for another term' : workspacePlan.expiresAt ? 'Renew membership' : 'Activate membership'}
                    </button>
                  )}
                </>
              )}
            </div>
          )}
    </>
  );
  const referralSection = (
    <>
        {/* REFERRAL SYSTEM SECTION */}
        <div className={`p-4 rounded-2xl border transition-colors shadow-sm space-y-3 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-100 text-black'
          }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center text-[#FF6B00] shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider">Referral</h4>
                <p className="text-[10px] text-neutral-500">Earn from trades & subscriptions</p>
              </div>
            </div>
            <div className="text-right">
              <span className="inline-block text-xs font-black text-[#FF6B00] font-mono">
                Total users referred: {user?.totalReferredCount ?? 0}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Your Unique Referral Link</label>
            <div className={`flex items-center gap-2 p-2 rounded-xl border ${theme === 'dark' ? 'bg-neutral-900/90 border-neutral-800' : 'bg-neutral-50 border-neutral-200/80'
              }`}>
              <span className="text-xs font-mono font-medium truncate flex-1 pl-1 text-neutral-700 dark:text-neutral-300">
                {referralLink}
              </span>
              <button
                onClick={handleCopyReferral}
                className="px-3 py-1.5 bg-black text-white dark:bg-white dark:text-black rounded-lg text-xs font-bold flex items-center gap-1 hover:opacity-90 transition-all cursor-pointer shrink-0"
              >
                {copiedReferral ? <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedReferral ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                onClick={() => setShowShareModal(true)}
                className="px-3 py-1.5 bg-[#FF6B00] text-white rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-orange-600 transition-all cursor-pointer shrink-0 shadow-sm"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share</span>
              </button>
            </div>
          </div>

          {monetizationStatus && (
            <div className={`mt-3 pt-3 border-t ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-200/80'}`}>
              <button
                type="button"
                onClick={() => setIsChecklistExpanded(prev => !prev)}
                className="w-full flex items-center justify-between gap-2 text-left cursor-pointer py-0.5"
              >
                <div className="flex items-center gap-1.5">
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 ${
                      isChecklistExpanded ? 'rotate-180' : ''
                    }`}
                  />
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Monetization Checklist
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono font-semibold text-neutral-400">
                    {[
                      monetizationStatus.checklist?.transactions?.passed,
                      monetizationStatus.checklist?.onboarded?.passed,
                      monetizationStatus.checklist?.converted_buyers?.passed,
                      monetizationStatus.checklist?.age?.passed,
                    ].filter(Boolean).length}
                    /4
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    monetizationStatus.status === 'active'
                      ? (monetizationStatus.at_risk ? 'bg-amber-500/15 text-amber-500' : 'bg-emerald-500/15 text-emerald-500')
                      : monetizationStatus.status === 'paused' || monetizationStatus.status === 'suspended'
                      ? 'bg-rose-500/15 text-rose-500'
                      : 'bg-neutral-500/15 text-neutral-400'
                  }`}>
                    {monetizationStatus.status === 'active'
                      ? (monetizationStatus.at_risk ? 'At Risk (Transact Soon)' : 'Monetized & Active')
                      : monetizationStatus.status === 'paused'
                      ? 'Paused (60d Inactivity)'
                      : monetizationStatus.status === 'suspended'
                      ? 'Suspended (6m Inactivity)'
                      : 'Locked'}
                  </span>
                </div>
              </button>

              {isChecklistExpanded && (
                <div className="mt-2.5 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-500/5">
                      <span>Platform Transactions</span>
                      <span className={`font-mono font-bold ${monetizationStatus.checklist?.transactions?.passed ? 'text-emerald-500' : 'text-neutral-400'}`}>
                        {monetizationStatus.checklist?.transactions?.current ?? 0} / {monetizationStatus.checklist?.transactions?.required ?? 3}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-500/5">
                      <span>Onboarded Referrals</span>
                      <span className={`font-mono font-bold ${monetizationStatus.checklist?.onboarded?.passed ? 'text-emerald-500' : 'text-neutral-400'}`}>
                        {monetizationStatus.checklist?.onboarded?.current ?? 0} / {monetizationStatus.checklist?.onboarded?.required ?? 5}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-500/5">
                      <span>Referral Purchases ({monetizationStatus.checklist?.converted_buyers?.percent_of_min ?? 50}% min)</span>
                      <span className={`font-mono font-bold ${monetizationStatus.checklist?.converted_buyers?.passed ? 'text-emerald-500' : 'text-neutral-400'}`}>
                        {monetizationStatus.checklist?.converted_buyers?.current ?? 0} / {monetizationStatus.checklist?.converted_buyers?.required ?? 3}
                      </span>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-500/5">
                      <span>Age ({monetizationStatus.checklist?.age?.required_min_age ?? 18}+ Years)</span>
                      <span className={`font-mono font-bold ${monetizationStatus.checklist?.age?.passed ? 'text-emerald-500' : 'text-amber-500'}`}>
                        {monetizationStatus.checklist?.age?.passed
                          ? `${monetizationStatus.checklist?.age?.age_years} yrs`
                          : 'Required'}
                      </span>
                    </div>
                  </div>

                  {!monetizationStatus.checklist?.age?.passed && (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="date"
                        value={quickDob}
                        onChange={(e) => setQuickDob(e.target.value)}
                        max={new Date().toISOString().split('T')[0]}
                        className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs border outline-none ${
                          theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-black'
                        }`}
                      />
                      <button
                        type="button"
                        disabled={isSavingQuickDob || !quickDob}
                        onClick={async () => {
                          setIsSavingQuickDob(true);
                          try {
                            const res = await api.auth.updateDateOfBirth(quickDob);
                            if (res?.status && res?.data?.monetization) {
                              setMonetizationStatus(res.data.monetization);
                              onShowToast?.('Date of birth verified.');
                            } else {
                              onShowToast?.(res?.message || 'Could not save date of birth.');
                            }
                          } catch (e: any) {
                            onShowToast?.(e?.message || 'Could not save date of birth.');
                          } finally {
                            setIsSavingQuickDob(false);
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FF6B00] text-white cursor-pointer disabled:opacity-50"
                      >
                        {isSavingQuickDob ? 'Saving...' : 'Verify Age'}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-neutral-400">
                    <span>
                      Direct (Tier 1): {monetizationStatus.rates?.tier1_percent ?? 1}%
                      {monetizationStatus.rates?.tier2_enabled
                        ? ` | Parent (Tier 2): ${monetizationStatus.rates?.tier2_percent ?? 0.5}%`
                        : ''}
                    </span>
                    {monetizationStatus.monetized && (
                      <span>
                        {monetizationStatus.days_remaining_in_window !== null
                          ? `Transact within ${monetizationStatus.days_remaining_in_window} days to keep earning`
                          : `Transact within ${monetizationStatus.rates?.retention_window_days ?? 60} days to keep earning`}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

    </>
  );
  const feedModeControl = (
    <>
          {/* Browsing Feed Mode Preference Selector */}
          <div className={`w-full px-4 py-3.5 border-b flex flex-col gap-2.5 text-left transition-colors ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-100'
            }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-[#FF6B00]" />
                <div>
                  <span className="text-xs font-bold block">Browsing Experience</span>
                  <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    Choose your preferred home feed display mode
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {[
                { id: 'grid' as const, label: 'Explore Grid', desc: 'Catalog · Clean Grid' },
                { id: 'tinder' as const, label: 'Swipe Deck', desc: 'Interactive · Swipe Cards' },
              ].map((m) => {
                const isActive = (feedMode || 'grid') === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSetFeedMode?.(m.id)}
                    className={`py-2.5 px-3 rounded-xl text-center border transition-all cursor-pointer ${isActive
                      ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-xs font-bold'
                      : theme === 'dark'
                        ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-white/20'
                        : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:border-neutral-300'
                      }`}
                  >
                    <span className="text-xs font-bold block truncate">{m.label}</span>
                    <span className={`text-[10px] block truncate mt-0.5 ${isActive ? 'text-white/80' : 'text-neutral-500'}`}>{m.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

    </>
  );
  const themeControl = (
    <>
          {/* Theme Appearance Mode Preference Selector (Light / Dark / System Preferred) */}
          <div className={`w-full px-4 py-3.5 flex flex-col gap-3 text-left transition-colors border-t ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-100'
            }`}>
            <div className="flex items-center gap-3">
              {themeMode === 'system' ? (
                <Laptop className="w-5 h-5 text-[#FF6B00]" />
              ) : themeMode === 'dark' ? (
                <Moon className="w-5 h-5 text-orange-400" />
              ) : (
                <Sun className="w-5 h-5 text-[#FF6B00]" />
              )}
              <div>
                <span className="text-xs font-bold block">Theme Appearance</span>
                <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  Choose light, dark, or system preferred
                </span>
              </div>
            </div>

            {/* 3-Way Segmented Control */}
            <div className={`grid grid-cols-3 p-1 rounded-xl border ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-100 border-neutral-200'
              }`}>
              <button
                type="button"
                onClick={() => onChangeThemeMode ? onChangeThemeMode('light') : onToggleTheme?.()}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${themeMode === 'light'
                  ? 'bg-white text-neutral-900 shadow-sm border border-neutral-200'
                  : theme === 'dark'
                    ? 'text-neutral-400 hover:text-white'
                    : 'text-neutral-600 hover:text-black'
                  }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light Mode</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeThemeMode ? onChangeThemeMode('dark') : onToggleTheme?.()}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${themeMode === 'dark'
                  ? 'bg-[#18181F] text-white shadow-sm border border-neutral-700'
                  : theme === 'dark'
                    ? 'text-neutral-400 hover:text-white'
                    : 'text-neutral-600 hover:text-black'
                  }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark Mode</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeThemeMode ? onChangeThemeMode('system') : onToggleTheme?.()}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${themeMode === 'system'
                  ? theme === 'dark'
                    ? 'bg-[#18181F] text-white shadow-sm border border-neutral-700'
                    : 'bg-white text-neutral-900 shadow-sm border border-neutral-200'
                  : theme === 'dark'
                    ? 'text-neutral-400 hover:text-white'
                    : 'text-neutral-600 hover:text-black'
                  }`}
              >
                <Laptop className="w-3.5 h-3.5" />
                <span>System</span>
              </button>
            </div>
          </div>

    </>
  );

  const hasSellerWorkspace = Boolean(user?.sellerRole === 'regular' || user?.sellerRole === 'premium' || user?.role === 'seller');
  const hasResellerWorkspace = Boolean(user?.isReseller || user?.resellerExpiresAt);
  const hasDeliveryWorkspace = Boolean(isDeliveryAgentOnboardingEnabled() && user?.deliveryRole && user.deliveryRole !== 'none');
  const cardClass = `rounded-3xl p-4 ${theme === 'dark' ? 'bg-[#16161b] text-white' : 'bg-white text-neutral-900 border border-neutral-100'}`;
  const rowClass = `w-full px-1 py-3 flex items-center justify-between text-left cursor-pointer transition-colors ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`;
  const iconBox = (tone: string) => `w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${tone}`;

  return (
    <div id="profile-tab-container" className={`flex-1 flex flex-col overflow-hidden w-full max-w-full relative select-none transition-colors duration-300 ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-neutral-50 text-black'
      }`}>

      {/* Header bar (current layout only; the redesign opens with the profile card) */}
      {profileVariant === 'a' && (
      <div className={`h-12 border-b px-4 flex items-center justify-between shrink-0 w-full transition-colors duration-300 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-100'
        }`}>
        <span className={`font-display font-extrabold text-base ${theme === 'dark' ? 'text-white' : 'text-black'}`}>My Profile Hub</span>
      </div>
      )}

      {/* Main Profile Body */}
      {profileVariant === 'b' ? (
      <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 pt-4 space-y-4 pb-32 max-w-2xl mx-auto w-full min-w-0">

        {/* Hero */}
        <div className={cardClass}>
          <div className="flex items-start gap-3.5">
            <div className="relative shrink-0">
              <button type="button" onClick={handleOpenEditPage} aria-label="Edit profile photo"
                className="w-[72px] h-[72px] rounded-full overflow-hidden p-[3px] bg-gradient-to-br from-[#FF6B00] to-amber-400 cursor-pointer">
                <img src={user?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'}
                  alt="avatar" className={`w-full h-full object-cover rounded-full border-2 ${theme === 'dark' ? 'border-[#16161b]' : 'border-white'}`} />
              </button>
              <span className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-[#FF6B00] text-white flex items-center justify-center border-2 border-white dark:border-[#16161b] pointer-events-none">
                <Camera className="w-3 h-3" />
              </span>
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <h3 className="font-display font-black text-lg leading-tight truncate">{user?.name || 'Your profile'}</h3>
              <span className={`text-xs block truncate ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>{user?.email || ''}</span>
              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                {user?.sellerRole === 'premium' && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
                    <Crown className="w-3 h-3" />Paid seller
                  </span>
                )}
                {isApprovedBusinessVerified && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                    <Check className="w-3 h-3 stroke-[3]" />Trusted
                  </span>
                )}
                {(user?.marketplazaId || user?.id) && (
                  <span className={`text-[10px] font-mono ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`}>ID {user?.marketplazaId || user?.id}</span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            <button type="button" onClick={handleOpenEditPage}
              className={`py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${theme === 'dark' ? 'bg-white text-black' : 'bg-neutral-900 text-white'}`}>
              <Edit2 className="w-3.5 h-3.5" />Edit profile
            </button>
            {onOpenPublicProfile && (
              <button type="button" onClick={() => onOpenPublicProfile(user)}
                className={`py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${theme === 'dark' ? 'bg-neutral-800 text-white' : 'bg-neutral-100 text-neutral-900'}`}>
                <Eye className="w-3.5 h-3.5 text-[#FF6B00]" />Public profile
              </button>
            )}
          </div>

          <div className={`grid ${myListedProducts.length > 0 ? 'grid-cols-3' : 'grid-cols-2'} mt-4 pt-3 border-t ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-100'}`}>
            <button type="button" onClick={() => { setFollowModalInitialTab('followers'); setShowFollowModal(true); }} className="text-center cursor-pointer">
              <span className="font-display font-black text-base block">{followersCount.toLocaleString()}</span>
              <span className="text-[11px] text-neutral-500">Followers</span>
            </button>
            <button type="button" onClick={() => { setFollowModalInitialTab('following'); setShowFollowModal(true); }} className="text-center cursor-pointer">
              <span className="font-display font-black text-base block">{followingCount.toLocaleString()}</span>
              <span className="text-[11px] text-neutral-500">Following</span>
            </button>
            {myListedProducts.length > 0 && (
              <button type="button" onClick={() => onSwitchTab('sell')} className="text-center cursor-pointer">
                <span className="font-display font-black text-base block text-[#FF6B00]">{myListedProducts.length}</span>
                <span className="text-[11px] text-neutral-500">Products</span>
              </button>
            )}
          </div>
        </div>

        {/* Shortcuts */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: 'Orders', icon: <ShoppingBag className="w-5 h-5" />, count: orders.length, onClick: () => { if (onSwitchTab) onSwitchTab('orders'); else { setSelectedOrder(null); setShowOrdersModal(true); } } },
            { label: 'Messages', icon: <MessageSquare className="w-5 h-5" />, count: 0, onClick: () => { if (onOpenMessages) onOpenMessages(); } },
            { label: 'Favourites', icon: <Heart className="w-5 h-5" />, count: savedProducts.length, onClick: () => setShowSavedModal(true) },
            { label: 'Settings', icon: <Settings className="w-5 h-5" />, count: 0, onClick: () => setShowSettingsModal(true) },
          ].map(t => (
            <button key={t.label} type="button" onClick={t.onClick}
              className={`relative rounded-3xl py-3.5 flex flex-col items-center gap-1.5 cursor-pointer ${theme === 'dark' ? 'bg-[#16161b] text-neutral-200' : 'bg-white text-neutral-800 border border-neutral-100'}`}>
              <span className="text-[#FF6B00]">{t.icon}</span>
              <span className="text-[11px] font-semibold">{t.label}</span>
              {t.count > 0 && (
                <span className="absolute top-2 right-2.5 min-w-4 h-4 px-1 rounded-full bg-[#FF6B00] text-white text-[9px] font-black flex items-center justify-center">{t.count}</span>
              )}
            </button>
          ))}
        </div>

        {/* Workspaces */}
        {(hasSellerWorkspace || hasResellerWorkspace || hasDeliveryWorkspace) && (
          <div className={cardClass}>
            <div className="flex items-center justify-between mb-3">
              <span className="font-display font-black text-sm">Your workspaces</span>
              <span className="text-[11px] text-neutral-500">Tap to open</span>
            </div>
            <div className={`grid gap-1 p-1 rounded-2xl ${theme === 'dark' ? 'bg-neutral-900' : 'bg-neutral-100'}`}
              style={{ gridTemplateColumns: `repeat(${[hasSellerWorkspace, hasResellerWorkspace, hasDeliveryWorkspace].filter(Boolean).length}, minmax(0, 1fr))` }}>
              {hasSellerWorkspace && (
                <button type="button" onClick={() => { onSelectWorkspace?.('seller'); onSwitchTab('sell'); }}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${activeWorkspace === 'seller' ? 'bg-[#FF6B00] text-white' : 'text-neutral-500'}`}>
                  <Store className="w-3.5 h-3.5" />Seller
                </button>
              )}
              {hasResellerWorkspace && (
                <button type="button" onClick={() => { onSelectWorkspace?.('reseller'); if (user?.isReseller) onOpenResellerDashboard?.(); }}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${activeWorkspace === 'reseller' ? 'bg-emerald-600 text-white' : 'text-neutral-500'}`}>
                  <Repeat className="w-3.5 h-3.5" />Reseller
                </button>
              )}
              {hasDeliveryWorkspace && (
                <button type="button" onClick={() => { onSelectWorkspace?.('delivery'); onOpenDeliveryDashboard?.(); }}
                  className={`py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${activeWorkspace === 'delivery' ? 'bg-blue-600 text-white' : 'text-neutral-500'}`}>
                  <Truck className="w-3.5 h-3.5" />Delivery
                </button>
              )}
            </div>
            <WorkspacePlanLoader activeWorkspace={activeWorkspace} hasSeller={hasSellerWorkspace}
              hasReseller={hasResellerWorkspace} onLoaded={setWorkspacePlan} />
            <div className="mt-3">{workspacePlanPanel}</div>
          </div>
        )}

        {referralSection}

        {/* Earn */}
        <div className={cardClass}>
          <span className="font-display font-black text-sm block mb-1">Earn</span>
          <div className={`divide-y ${theme === 'dark' ? 'divide-neutral-800' : 'divide-neutral-100'}`}>
            {(user?.sellerRole === 'regular' || user?.sellerRole === 'premium') && (
              <button type="button" onClick={() => onSwitchTab('sell')} className={rowClass}>
                <span className="flex items-center gap-3"><span className={iconBox('bg-[#FF6B00]/12 text-[#FF6B00]')}><Store className="w-4.5 h-4.5" /></span>
                  <span><span className="text-xs font-bold block">Seller Studio</span><span className="text-[11px] text-neutral-500">Products, orders and your shop</span></span></span>
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </button>
            )}
            {user?.isReseller && (
              <button type="button" onClick={onOpenResellerDashboard} className={rowClass}>
                <span className="flex items-center gap-3"><span className={iconBox('bg-emerald-500/12 text-emerald-500')}><Repeat className="w-4.5 h-4.5" /></span>
                  <span><span className="text-xs font-bold block">Reseller Studio</span><span className="text-[11px] text-neutral-500">Shared products and commissions</span></span></span>
                <ChevronRight className="w-4 h-4 text-neutral-400" />
              </button>
            )}
            <button type="button" onClick={() => setShowMarketsPlazaModal(true)} className={rowClass}>
              <span className="flex items-center gap-3"><span className={iconBox('bg-amber-500/12 text-amber-500')}><Coins className="w-4.5 h-4.5" /></span>
                <span><span className="text-xs font-bold block">Earn with Marketplaza</span><span className="text-[11px] text-neutral-500">Sell, resell, partner and more</span></span></span>
              <ChevronRight className="w-4 h-4 text-neutral-400" />
            </button>
          </div>
        </div>

        {/* Preferences */}
        <div className={`${cardClass} !p-0 overflow-hidden`}>
          <span className="font-display font-black text-sm block px-4 pt-4">Preferences</span>
          {feedModeControl}
          {themeControl}
          <div className={`px-4 divide-y ${theme === 'dark' ? 'divide-neutral-800' : 'divide-neutral-100'}`}>
            <button type="button" onClick={() => setShowHelpModal(true)} className={rowClass}>
              <span className="flex items-center gap-3"><span className={iconBox(theme === 'dark' ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-100 text-neutral-600')}><HelpCircle className="w-4.5 h-4.5" /></span>
                <span><span className="text-xs font-bold block">Help and support</span><span className="text-[11px] text-neutral-500">Guides and buyer protection</span></span></span>
              <ChevronRight className="w-4 h-4 text-neutral-400" />
            </button>
          </div>
        </div>

        <button type="button" onClick={() => setShowLogoutConfirm(true)}
          className="w-full py-3 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 text-rose-500 cursor-pointer">
          <LogOut className="w-4 h-4" />Sign out
        </button>
      </div>
      ) : (
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4 pb-28 max-w-4xl mx-auto w-full min-w-0">

        {/* User Card */}
        <div className={`border rounded-2xl p-4 shadow-sm space-y-3.5 transition-colors duration-300 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-100 text-black'
          }`}>
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="relative shrink-0">
                <div 
                  onClick={handleOpenEditPage}
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden bg-neutral-200 shrink-0 border-2 border-[#FF6B00]/40 p-0.5 cursor-pointer relative hover:opacity-90 transition-all shadow-xs group"
                  title="Click to edit profile and photo"
                >
                  <img
                    src={user?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'}
                    alt="avatar"
                    className="w-full h-full object-cover rounded-full"
                  />
                  <div className="absolute inset-0 bg-black/30 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <Camera className="w-5 h-5 text-white" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleOpenEditPage}
                  className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#FF6B00] hover:bg-orange-600 text-white flex items-center justify-center shadow-md cursor-pointer border border-white dark:border-neutral-900 transition-transform hover:scale-110 active:scale-95 z-10"
                  title="Edit profile photo"
                  aria-label="Edit profile photo"
                >
                  <Camera className="w-3 h-3" />
                </button>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className={`font-display font-bold text-sm sm:text-base truncate max-w-[140px] sm:max-w-xs ${theme === 'dark' ? 'text-white' : 'text-black'}`}>{user?.name || 'User Profile'}</h3>
                  <button
                    type="button"
                    onClick={handleOpenEditPage}
                    className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-[#FF6B00] rounded-lg transition-colors cursor-pointer"
                    title="Edit profile & username"
                    aria-label="Edit profile & username"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  {user?.sellerRole === 'premium' && (
                    <span
                      title="On a paid seller plan (Plus, Pro or Premium)"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/15 via-yellow-500/20 to-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-400/40 text-[10px] font-black tracking-tight shrink-0 shadow-2xs"
                    >
                      <Crown className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" />
                      <span>Premium</span>
                    </span>
                  )}
                  {isApprovedBusinessVerified && (
                    <span
                      title="Trusted Seller: Business Verification Approved"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-[10px] font-black tracking-tight shrink-0 shadow-2xs"
                    >
                      <Check className="w-3 h-3 text-emerald-500 stroke-[3]" />
                      <span>Trusted</span>
                    </span>
                  )}
                  <GenesisShieldBadge sellerName={user?.name || 'User'} />
                </div>
                <span className={`text-xs block truncate max-w-[160px] sm:max-w-xs ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>{user?.email || ''}</span>
                <span className={`text-[10px] font-mono mt-0.5 block truncate max-w-[160px] sm:max-w-xs ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`}>{user?.marketplazaId || user?.id ? `ID: ${user?.marketplazaId || user?.id}` : ''}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* View Public Profile Button */}
              {onOpenPublicProfile && (
                <button
                  type="button"
                  onClick={() => onOpenPublicProfile(user)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs ${theme === 'dark'
                    ? 'bg-neutral-850 hover:bg-neutral-800 border-neutral-700 text-neutral-200'
                    : 'bg-neutral-50 hover:bg-neutral-100 border-neutral-200 text-neutral-700'
                    }`}
                  title="View your public profile as others see it"
                >
                  <Eye className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span className="hidden sm:inline">Public</span> Profile
                </button>
              )}
            </div>
          </div>

          {/* Followers & Following Counters */}
          <div className={`pt-3 border-t grid ${myListedProducts.length > 0 ? 'grid-cols-3' : 'grid-cols-2'} gap-2 text-center divide-x ${theme === 'dark' ? 'border-neutral-800 divide-neutral-800' : 'border-neutral-100 divide-neutral-200'
            }`}>
            <button
              type="button"
              onClick={() => {
                setFollowModalInitialTab('followers');
                setShowFollowModal(true);
              }}
              className="p-1 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer group"
            >
              <span className="text-xs font-black font-display block group-hover:text-[#FF6B00] transition-colors">
                {followersCount.toLocaleString()}
              </span>
              <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider block mt-0.5">
                Followers
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFollowModalInitialTab('following');
                setShowFollowModal(true);
              }}
              className="p-1 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer group"
            >
              <span className="text-xs font-black font-display block group-hover:text-[#FF6B00] transition-colors">
                {followingCount.toLocaleString()}
              </span>
              <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider block mt-0.5">
                Following
              </span>
            </button>

            {myListedProducts.length > 0 && (
              <button
                type="button"
                onClick={() => onSwitchTab('sell')}
                className="p-1 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer group"
              >
                <span className="text-xs font-black font-display block text-[#FF6B00]">
                  {myListedProducts.length}
                </span>
                <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider block mt-0.5">
                  Products
                </span>
              </button>
            )}
          </div>
        </div>

        {/* My Listed Products Preview (if merchant has products) */}
        {myListedProducts.length > 0 && (
          <div className={`p-4 rounded-2xl border transition-colors shadow-sm space-y-3 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-100 text-black'
            }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#FF6B00]" />
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  My Active Catalogue ({myListedProducts.length})
                </h4>
              </div>
              <button
                onClick={() => onSwitchTab('sell')}
                className="text-[10px] font-bold text-[#FF6B00] hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <span>Manage in Sell Hub</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {myListedProducts.slice(0, 3).map((prod) => (
                <div
                  key={prod.id}
                  onClick={() => onSelectProduct(prod)}
                  className={`rounded-xl border p-1.5 cursor-pointer transition-all hover:scale-[1.02] ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
                    }`}
                >
                  <div className="aspect-square rounded-lg overflow-hidden bg-neutral-200 mb-1.5">
                    <img src={prod.imageUrl} alt={prod.name} className="w-full h-full object-cover" />
                  </div>
                  <h5 className="text-[10px] font-bold truncate leading-tight">{prod.name}</h5>
                  <span className="text-[10px] font-black text-[#FF6B00] block mt-0.5 font-display">
                    {formatPrice(prod.price, currencySymbol)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {referralSection}

        {/* Role & Dashboard Mode Switcher */}
        <WorkspacePlanLoader activeWorkspace={activeWorkspace} hasSeller={Boolean(user?.sellerRole === 'regular' || user?.sellerRole === 'premium' || user?.role === 'seller')}
          hasReseller={Boolean(user?.isReseller || user?.resellerExpiresAt)} onLoaded={setWorkspacePlan} />
        {/* Switch Workspace Mode: Only visible if user has Seller, Reseller, or Delivery role */}
        {(user?.sellerRole === 'regular' || user?.sellerRole === 'premium' || user?.role === 'seller' || user?.isReseller || user?.resellerExpiresAt || (user?.deliveryRole && user.deliveryRole !== 'none')) && (
        <div className={`p-4 rounded-2xl border transition-colors shadow-sm space-y-3 ${
          theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-100 text-black'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#FF6B00]" />
              <h4 className="text-xs font-bold uppercase tracking-wider">
                Switch Workspace
              </h4>
            </div>
            <span className="text-[10px] text-neutral-400 font-bold">
              Updates Center Orb
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(user?.sellerRole === 'regular' || user?.sellerRole === 'premium' || user?.role === 'seller') && (
              <button
                type="button"
                onClick={() => {
                  onSelectWorkspace?.('seller');
                  onSwitchTab('sell');
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  activeWorkspace === 'seller'
                    ? (theme === 'dark' ? 'bg-[#FF6B00]/15 border-[#FF6B00] text-white' : 'bg-orange-50 border-orange-400 text-orange-950')
                    : (theme === 'dark' ? 'bg-neutral-900/50 border-neutral-800 text-neutral-300 hover:bg-neutral-800' : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100')
                }`}
              >
                <Store className="w-4 h-4 text-[#FF6B00] mb-1.5" />
                <span className="text-xs font-bold block leading-tight">Seller Studio</span>
                <span className="text-[9px] text-neutral-400 block mt-0.5">Manage Shop</span>
              </button>
            )}

            {(user?.isReseller || user?.resellerExpiresAt) && (
              <button
                type="button"
                onClick={() => {
                  onSelectWorkspace?.('reseller');
                  // An expired membership stays on the profile so the renew panel below can be used
                  if (user?.isReseller) onOpenResellerDashboard?.();
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  activeWorkspace === 'reseller'
                    ? (theme === 'dark' ? 'bg-emerald-500/15 border-emerald-500 text-white' : 'bg-emerald-50 border-emerald-400 text-emerald-950')
                    : (theme === 'dark' ? 'bg-neutral-900/50 border-neutral-800 text-neutral-300 hover:bg-neutral-800' : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100')
                }`}
              >
                <Repeat className="w-4 h-4 text-emerald-500 mb-1.5" />
                <span className="text-xs font-bold block leading-tight">Reseller Hub</span>
                <span className="text-[9px] text-neutral-400 block mt-0.5">Earn Commissions</span>
              </button>
            )}

            {isDeliveryAgentOnboardingEnabled() && user?.deliveryRole && user.deliveryRole !== 'none' && (
              <button
                type="button"
                onClick={() => {
                  onSelectWorkspace?.('delivery');
                  onOpenDeliveryDashboard?.();
                }}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  activeWorkspace === 'delivery'
                    ? (theme === 'dark' ? 'bg-blue-500/15 border-blue-500 text-white' : 'bg-blue-50 border-blue-400 text-blue-950')
                    : (theme === 'dark' ? 'bg-neutral-900/50 border-neutral-800 text-neutral-300 hover:bg-neutral-800' : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100')
                }`}
              >
                <Truck className="w-4 h-4 text-blue-500 mb-1.5" />
                <span className="text-xs font-bold block leading-tight">Delivery Hub</span>
                <span className="text-[9px] text-neutral-400 block mt-0.5">Dispatch Orders</span>
              </button>
            )}
          </div>

        {workspacePlanPanel}

        </div>
        )}

        {/* Menu Navigation items */}
        <div className={`border rounded-2xl overflow-hidden shadow-sm divide-y transition-colors duration-300 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 divide-neutral-800' : 'bg-white border-neutral-100 divide-neutral-100'
          }`}>

          <button
            onClick={() => {
              if (onOpenMessages) onOpenMessages();
            }}
            className={`w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer transition-colors ${theme === 'dark' ? 'hover:bg-neutral-800/50 text-white' : 'hover:bg-neutral-50 text-black'
              }`}
          >
            <div className="flex items-center gap-3">
              <MessageSquare className="w-5 h-5 text-[#FF6B00]" />
              <div>
                <span className="text-xs font-bold block">Messages & Inquiries</span>
                <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>Direct messages with buyers, sellers, and support</span>
              </div>
            </div>
            <ChevronRight className={`w-4 h-4 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`} />
          </button>

          <button
            onClick={() => {
              if (onSwitchTab) {
                onSwitchTab('orders');
              } else {
                setSelectedOrder(null);
                setShowOrdersModal(true);
              }
            }}
            className={`w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer transition-colors ${theme === 'dark' ? 'hover:bg-neutral-800/50 text-white' : 'hover:bg-neutral-50 text-black'
              }`}
          >
            <div className="flex items-center gap-3">
              <ShoppingBag className={`w-5 h-5 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`} />
              <div>
                <span className="text-xs font-bold block">My Orders</span>
                <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>View and track your purchases ({orders.length})</span>
              </div>
            </div>
            <ChevronRight className={`w-4 h-4 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`} />
          </button>

          <button
            onClick={() => setShowSavedModal(true)}
            className={`w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer transition-colors ${theme === 'dark' ? 'hover:bg-neutral-800/50 text-white' : 'hover:bg-neutral-50 text-black'
              }`}
          >
            <div className="flex items-center gap-3">
              <Heart className={`w-5 h-5 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`} />
              <div>
                <span className="text-xs font-bold block">Saved Favorites</span>
                <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>View items you pinned for later ({savedProducts.length})</span>
              </div>
            </div>
            <ChevronRight className={`w-4 h-4 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`} />
          </button>

          {/* Active Seller Studio (Shown outside if user is an active merchant) */}
          {(user?.sellerRole === 'regular' || user?.sellerRole === 'premium') && (
            <button
              onClick={() => onSwitchTab('sell')}
              className={`w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer transition-colors ${theme === 'dark' ? 'hover:bg-neutral-800/50 text-white' : 'hover:bg-neutral-50 text-black'
                }`}
            >
              <div className="flex items-center gap-3">
                <Store className="w-5 h-5 text-[#FF6B00]" />
                <div>
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    Seller Studio
                    <span className="bg-[#FF6B00]/15 text-[#FF6B00] text-[8.5px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                      {user?.sellerRole === 'premium' ? 'Subscribed Seller' : 'Active Store'}
                    </span>
                  </span>
                  <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    Manage shop inventory, live orders & market storefront
                  </span>
                </div>
              </div>
              <ChevronRight className={`w-4 h-4 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`} />
            </button>
          )}

          {/* Active Reseller Studio (Shown outside if user is an active reseller) */}
          {user?.isReseller && (
            <button
              onClick={onOpenResellerDashboard}
              className={`w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer transition-colors ${theme === 'dark' ? 'hover:bg-neutral-800/50 text-white' : 'hover:bg-neutral-50 text-black'
                }`}
            >
              <div className="flex items-center gap-3">
                <Repeat className="w-5 h-5 text-emerald-500" />
                <div>
                  <span className="text-xs font-bold flex items-center gap-1.5">
                    Reseller Studio
                    <span className="bg-emerald-100 text-emerald-800 text-[8px] px-1.5 py-0.5 rounded-full font-extrabold uppercase">Active</span>
                  </span>
                  <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    Manage shared products, referrals & commissions
                  </span>
                </div>
              </div>
              <ChevronRight className={`w-4 h-4 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`} />
            </button>
          )}

          {/* Earn with Marketplaza Entry (Contains Partner, Reseller, Seller, Delivery & Artisans) */}
          <button
            onClick={() => setShowMarketsPlazaModal(true)}
            className={`w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer transition-colors ${theme === 'dark' ? 'hover:bg-neutral-800/50 text-white' : 'hover:bg-neutral-50 text-black'
              }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#FF6B00]/10 border border-[#FF6B00]/30 text-[#FF6B00] flex items-center justify-center shrink-0 shadow-xs">
                <Coins className="w-4.5 h-4.5" />
              </div>
              <div>
                <span className="text-xs font-black flex items-center gap-1.5 text-black dark:text-white">
                  Earn with Marketplaza
                  <span className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[8.5px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider">
                    Opportunities
                  </span>
                </span>
                <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  {isDeliveryAgentOnboardingEnabled() ? 'Partner, Reseller, Seller, Delivery & Artisan Hubs' : 'Partner, Reseller, Seller & Artisan Hubs'}
                </span>
              </div>
            </div>
            <ChevronRight className={`w-4 h-4 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`} />
          </button>


        {feedModeControl}

          <button
            onClick={() => setShowSettingsModal(true)}
            className={`w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer transition-colors ${theme === 'dark' ? 'hover:bg-neutral-800/50 text-white' : 'hover:bg-neutral-50 text-black'
              }`}
          >
            <div className="flex items-center gap-3">
              <Settings className={`w-5 h-5 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`} />
              <div>
                <span className="text-xs font-bold block">Platform Settings</span>
                <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>App region and biometric security settings</span>
              </div>
            </div>
            <ChevronRight className={`w-4 h-4 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`} />
          </button>

          <button
            onClick={() => setShowHelpModal(true)}
            className={`w-full px-4 py-3.5 flex items-center justify-between text-left cursor-pointer transition-colors ${theme === 'dark' ? 'hover:bg-neutral-800/50 text-white' : 'hover:bg-neutral-50 text-black'
              }`}
          >
            <div className="flex items-center gap-3">
              <HelpCircle className={`w-5 h-5 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`} />
              <div>
                <span className="text-xs font-bold block">Help & Support</span>
                <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>Faq and secure transaction guides</span>
              </div>
            </div>
            <ChevronRight className={`w-4 h-4 ${theme === 'dark' ? 'text-neutral-500' : 'text-neutral-400'}`} />
          </button>

        {themeControl}


        </div>

        {/* Logout button */}
        <button
          onClick={() => setShowLogoutConfirm(true)}
          className={`logout-button w-full border h-12 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${theme === 'dark'
            ? 'bg-red-950/20 hover:bg-red-950/40 border-red-900/50 text-red-400'
            : 'bg-red-50 hover:bg-red-100/80 border-red-200/50 text-red-600'
            }`}
        >
          <LogOut className="w-4 h-4" />
          Logout Profile
        </button>

      </div>
      )}


      {/* Orders history Modal */}
      {showOrdersModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className={`rounded-t-[28px] sm:rounded-3xl w-full sm:max-w-3xl h-[92vh] sm:h-auto sm:max-h-[90vh] overflow-hidden flex flex-col justify-between transition-colors duration-300 shadow-2xl ${
            theme === "dark" ? "bg-[#181818] text-white" : "bg-white text-black"
          }`}>
            <div className={`h-14 px-4 border-b flex items-center justify-between rounded-t-[28px] shrink-0 ${
              theme === "dark" ? "bg-[#141414] border-neutral-800" : "bg-neutral-50 border-neutral-100"
            }`}>
              <span className="text-xs font-bold uppercase tracking-wider">
                My Shopping Orders ({orders.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedOrder(null)
                  setShowOrdersModal(false);
                }}
                className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs cursor-pointer ${
                  theme === "dark" ? "bg-neutral-800 text-neutral-300" : "bg-neutral-200 text-neutral-700"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
              <OrdersTab
                orders={orders}
                user={user}
                theme={theme}
                currencySymbol={currencySymbol}
                onUpdateOrderStatus={onUpdateOrderStatus}
                onSelectProduct={onSelectProduct}
                onSwitchTab={(t) => { setShowOrdersModal(false); onSwitchTab(t); }}
                onShowToast={onShowToast}
                onAddReview={onAddReview}
                reviewedOrderIds={reviewedOrderIds}
                autoOpenOrderId={autoOpenOrderId}
                onClearAutoOpenOrder={onClearAutoOpenOrder}
              />
            </div>
          </div>
        </div>
      )}

{/* Saved favorites modal */ }
{
  showSavedModal && (
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end">
      <div className={`rounded-t-[28px] w-full max-h-[85%] overflow-hidden flex flex-col justify-between transition-colors duration-300 ${theme === 'dark' ? 'bg-[#181818] text-white' : 'bg-white text-black'
        }`}>
        <div className={`h-14 px-4 border-b flex items-center justify-between rounded-t-[28px] shrink-0 ${theme === 'dark' ? 'bg-[#141414] border-neutral-800' : 'bg-neutral-50 border-neutral-100'
          }`}>
          <span className="text-xs font-bold uppercase tracking-wider">Saved Favorites ({savedProducts.length})</span>
          <button onClick={() => setShowSavedModal(false)} className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${theme === 'dark' ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-200 text-neutral-700'
            }`}><X className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {savedProducts.length === 0 ? (
            <div className="text-center py-12">
              <Heart className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
              <h5 className="font-bold text-xs">Your favorites shelf is empty</h5>
              <p className="text-[10px] text-neutral-500 mt-1">Tap the heart icon on any street item to save it.</p>
            </div>
          ) : (
            savedProducts.map((p) => (
              <div
                key={p.id}
                onClick={() => { onSelectProduct(p); setShowSavedModal(false); }}
                className={`border rounded-xl p-2.5 flex items-center justify-between gap-3 cursor-pointer transition-all ${theme === 'dark'
                  ? 'bg-[#121212] border-neutral-800/80 hover:bg-neutral-800/60'
                  : 'bg-neutral-50 border-neutral-200/50 hover:bg-neutral-100'
                  }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img src={p.image} alt={p.name} className="w-12 h-12 object-cover rounded-lg shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h5 className="text-xs font-bold truncate">{p.name}</h5>
                    <span className={`text-[10px] block ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      {getProductLocationDisplay(p).text}
                    </span>
                    <span className="text-xs font-bold text-[#FF6B00] block mt-1">{formatPrice(p.price, currencySymbol)}</span>
                  </div>
                </div>
                {onToggleSaveProduct && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSaveProduct(p.id);
                    }}
                    title="Remove from favorites"
                    className={`p-2 rounded-lg shrink-0 transition-colors ${theme === 'dark'
                      ? 'text-neutral-400 hover:text-rose-400 hover:bg-rose-950/40'
                      : 'text-neutral-400 hover:text-rose-600 hover:bg-rose-50'
                      }`}
                  >
                    <Trash2 className="w-4 h-4 text-rose-500" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

      {/* Earn with Marketplaza Modal (Monetization Hub) */}
      {showMarketsPlazaModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className={`rounded-t-[28px] sm:rounded-3xl w-full sm:max-w-lg max-h-[90vh] overflow-hidden flex flex-col transition-colors duration-300 shadow-2xl border animate-in fade-in slide-in-from-bottom-5 ${
            theme === 'dark' ? 'bg-[#121212] border-neutral-800/80 text-white' : 'bg-white border-neutral-200 text-neutral-900'
          }`}>
            {/* Mobile Sheet Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <div className={`w-10 h-1 rounded-full ${theme === 'dark' ? 'bg-neutral-700' : 'bg-neutral-300'}`} />
            </div>

            {/* Clean Header */}
            <div className={`px-5 pt-3 pb-3.5 border-b flex items-center justify-between shrink-0 ${
              theme === 'dark' ? 'border-neutral-800/80' : 'border-neutral-100'
            }`}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-[#FF6B00]/15 border border-[#FF6B00]/30 text-[#FF6B00] flex items-center justify-center shrink-0">
                  <Coins className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="text-sm font-black tracking-tight">Earn with Marketplaza</h4>
                  <p className={`text-[11px] ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    Activate your shop, network, or service income stream
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMarketsPlazaModal(false)}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  theme === 'dark' ? 'bg-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-700' : 'bg-neutral-100 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-200'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
              {/* Featured Hero Card: Open a Shop / Seller Studio */}
              <button
                type="button"
                onClick={() => {
                  setShowMarketsPlazaModal(false);
                  if (onOpenBecomeSeller) {
                    onOpenBecomeSeller();
                  } else {
                    onSwitchTab('sell');
                  }
                }}
                className={`w-full p-4 rounded-2xl border text-left transition-all cursor-pointer group ${
                  theme === 'dark'
                    ? 'bg-gradient-to-br from-[#FF6B00]/15 via-[#FF6B00]/5 to-neutral-900 border-[#FF6B00]/35 hover:border-[#FF6B00]/70'
                    : 'bg-gradient-to-br from-orange-50 via-amber-50/40 to-white border-orange-200 hover:border-[#FF6B00]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center shrink-0 shadow-md shadow-orange-500/20">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black tracking-tight">
                          {user?.sellerRole === 'regular' || user?.sellerRole === 'premium'
                            ? 'Seller Studio'
                            : 'Open a Shop'}
                        </span>
                        <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${
                          user?.sellerRole === 'regular' || user?.sellerRole === 'premium'
                            ? 'bg-[#FF6B00]/20 text-[#FF6B00]'
                            : 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/25'
                        }`}>
                          {user?.sellerRole === 'premium'
                            ? 'Active Plan'
                            : user?.sellerRole === 'regular'
                              ? 'Active Shop'
                              : 'Free Setup'}
                        </span>
                      </div>
                      <p className={`text-[11px] mt-1 leading-relaxed ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-600'}`}>
                        {user?.sellerRole === 'regular' || user?.sellerRole === 'premium'
                          ? 'Manage your shop inventory, customer orders & storefront analytics.'
                          : 'Launch a physical market shop or online storefront with instant escrow protection.'}
                      </p>
                    </div>
                  </div>
                  <div className="w-7 h-7 rounded-full bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              </button>

              {/* Other Monetization Programs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* 1. Resell & Earn */}
                <button
                  type="button"
                  onClick={() => {
                    setShowMarketsPlazaModal(false);
                    onOpenResellerDashboard();
                  }}
                  className={`p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5 text-left transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-neutral-900/70 border-neutral-800 hover:border-emerald-500/40 hover:bg-neutral-900'
                      : 'bg-neutral-50 border-neutral-200/80 hover:border-emerald-400 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 flex items-center justify-center">
                      <Repeat className="w-4.5 h-4.5" />
                    </div>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      user?.isReseller
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                        : 'bg-neutral-800/80 text-emerald-400'
                    }`}>
                      {user?.isReseller ? 'Active' : 'Zero Capital'}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-bold">Resell &amp; Earn</div>
                    <p className={`text-[10.5px] mt-0.5 leading-snug ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      {user?.isReseller
                        ? 'Manage shared products, links & payouts.'
                        : 'Share verified shop products and earn commissions.'}
                    </p>
                  </div>
                </button>

                {/* 2. Partner Program */}
                <button
                  type="button"
                  onClick={() => {
                    setShowMarketsPlazaModal(false);
                    onOpenBuilderHub();
                  }}
                  className={`p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5 text-left transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-neutral-900/70 border-neutral-800 hover:border-purple-500/40 hover:bg-neutral-900'
                      : 'bg-neutral-50 border-neutral-200/80 hover:border-purple-400 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/25 text-purple-400 flex items-center justify-center">
                      <Building2 className="w-4.5 h-4.5" />
                    </div>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      user?.isBuilder || user?.isBusinessPartner
                        ? 'bg-purple-500/15 text-purple-300 border border-purple-500/25'
                        : 'bg-purple-500/15 text-purple-300'
                    }`}>
                      {user?.isBuilder || user?.isBusinessPartner ? 'Active' : '50% Bonus'}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-bold">Partner Program</div>
                    <p className={`text-[10.5px] mt-0.5 leading-snug ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      {user?.isBuilder || user?.isBusinessPartner
                        ? 'Track onboarded shops & recurring yields.'
                        : 'Onboard physical market shops & earn referral bonuses.'}
                    </p>
                  </div>
                </button>

                {/* 3. Delivery Hub */}
                {isDeliveryAgentOnboardingEnabled() && (
                <button
                  type="button"
                  onClick={() => {
                    setShowMarketsPlazaModal(false);
                    onOpenDeliveryDashboard();
                  }}
                  className={`p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5 text-left transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-neutral-900/70 border-neutral-800 hover:border-blue-500/40 hover:bg-neutral-900'
                      : 'bg-neutral-50 border-neutral-200/80 hover:border-blue-400 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/25 text-blue-400 flex items-center justify-center">
                      <Truck className="w-4.5 h-4.5" />
                    </div>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      user?.deliveryRole === 'approved'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : user?.deliveryRole === 'pending'
                          ? 'bg-orange-500/15 text-orange-400'
                          : user?.deliveryRole === 'rejected'
                            ? 'bg-red-500/15 text-red-400'
                            : 'bg-blue-500/15 text-blue-400'
                    }`}>
                      {user?.deliveryRole === 'approved'
                        ? 'Approved'
                        : user?.deliveryRole === 'pending'
                          ? 'Pending'
                          : user?.deliveryRole === 'rejected'
                            ? 'Declined'
                            : 'Per Trip'}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-bold">Delivery Hub</div>
                    <p className={`text-[10.5px] mt-0.5 leading-snug ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      {user?.deliveryRole === 'approved'
                        ? 'Active dispatcher in your local market hub.'
                        : user?.deliveryRole === 'pending'
                          ? 'Application under administrative review.'
                          : 'Deliver local market packages & earn per trip.'}
                    </p>
                  </div>
                </button>
                )}

                {/* 4. Artisan & Services Hub */}
                <button
                  type="button"
                  onClick={() => {
                    setShowMarketsPlazaModal(false);
                    onOpenBecomeArtisan();
                  }}
                  className={`p-3.5 rounded-2xl border flex flex-col justify-between gap-2.5 text-left transition-all cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-neutral-900/70 border-neutral-800 hover:border-amber-500/40 hover:bg-neutral-900'
                      : 'bg-neutral-50 border-neutral-200/80 hover:border-amber-400 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-400 flex items-center justify-center">
                      <Wrench className="w-4.5 h-4.5" />
                    </div>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                      user?.artisanRole === 'approved'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : user?.artisanRole === 'pending'
                          ? 'bg-orange-500/15 text-orange-400'
                          : user?.artisanRole === 'rejected'
                            ? 'bg-red-500/15 text-red-400'
                            : 'bg-amber-500/15 text-amber-400'
                    }`}>
                      {user?.artisanRole === 'approved'
                        ? 'Approved'
                        : user?.artisanRole === 'pending'
                          ? 'Pending'
                          : user?.artisanRole === 'rejected'
                            ? 'Declined'
                            : 'Apply'}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-bold">Artisan &amp; Services</div>
                    <p className={`text-[10.5px] mt-0.5 leading-snug ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      {user?.artisanRole === 'approved'
                        ? 'Manage your skilled services & booking rates.'
                        : user?.artisanRole === 'pending'
                          ? 'Application under administrative review.'
                          : 'Offer skilled services to customers across Nigeria.'}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Subtle Trust Footer */}
            <div className={`px-5 py-2.5 border-t text-[10px] flex items-center justify-center gap-1.5 shrink-0 ${
              theme === 'dark' ? 'border-neutral-800/80 text-neutral-500 bg-[#101010]' : 'border-neutral-100 text-neutral-500 bg-neutral-50'
            }`}>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Protected by Marketplaza Escrow &amp; Instant Wallet Payouts</span>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */ }
{
  showSettingsModal && (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className={`rounded-t-[28px] sm:rounded-2xl w-full max-w-md p-5 space-y-4 shadow-2xl transition-colors duration-300 animate-in fade-in slide-in-from-bottom-5 ${theme === 'dark' ? 'bg-[#181818] text-white' : 'bg-white text-black'
        }`}>
        <div className={`flex justify-between items-center border-b pb-3 ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-100'
          }`}>
          <h4 className="text-xs font-bold uppercase tracking-wider">Platform Settings</h4>
          <button onClick={() => setShowSettingsModal(false)} className="text-neutral-500 hover:text-white p-1 rounded-full"><X className="w-4 h-4" /></button>
        </div>

        {/* App Operating Region */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-[#FF6B00]" />
              <label className="block text-xs font-bold text-neutral-400 uppercase tracking-wider">App Operating Region</label>
            </div>
            <span className="text-[10px] font-bold text-[#FF6B00] bg-orange-100 dark:bg-orange-950/60 px-2 py-0.5 rounded-full">MVP: Nigeria Only</span>
          </div>
          <div className="space-y-2">
            {[
              { id: 'Nigeria', name: 'Nigeria (West Africa)', flag: 'NG', symbol: '₦', desc: 'Active MVP Market • NGN (₦)', available: true },
              { id: 'Ghana', name: 'Ghana (West Africa)', flag: 'GH', symbol: 'GH₵', desc: 'v2 Expansion • GHS (GH₵)', available: false },
              { id: 'Kenya', name: 'Kenya (East Africa)', flag: 'KE', symbol: 'KSh', desc: 'v2 Expansion • KES (KSh)', available: false },
            ].map((reg) => {
              const isSel = selectedRegion === reg.id;
              return (
                <button
                  key={reg.id}
                  type="button"
                  disabled={!reg.available}
                  onClick={() => {
                    if (!reg.available) return;
                    setSelectedRegion(reg.id as 'Nigeria' | 'Ghana' | 'Kenya');
                    onSelectCurrency(reg.symbol);
                  }}
                  className={`w-full p-3 rounded-xl border flex items-center justify-between transition-all ${!reg.available
                    ? 'opacity-50 cursor-not-allowed border-neutral-200 dark:border-neutral-800 text-neutral-400 bg-neutral-100/50 dark:bg-neutral-900/30'
                    : isSel
                      ? 'border-[#FF6B00] bg-orange-50/70 text-[#FF6B00] dark:bg-orange-950/30 cursor-pointer'
                      : theme === 'dark'
                        ? 'border-neutral-800 text-neutral-300 bg-neutral-900/50 hover:border-neutral-700 cursor-pointer'
                        : 'border-neutral-200 text-neutral-700 bg-white hover:border-neutral-300 cursor-pointer'
                    }`}
                >
                  <div className="flex items-center gap-3 text-left">
                    <span className="text-xl leading-none">{reg.flag}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold block">{reg.name}</span>
                        {!reg.available && (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.2 bg-neutral-200 dark:bg-neutral-800 text-neutral-500 rounded uppercase">v2 Soon</span>
                        )}
                      </div>
                      <span className="text-[10px] text-neutral-400">{reg.desc}</span>
                    </div>
                  </div>
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${isSel ? 'border-[#FF6B00] bg-[#FF6B00]' : 'border-neutral-400'
                    }`}>
                    {isSel && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Biometric Lock Settings */}
        <div className={`p-3.5 rounded-xl border transition-colors ${theme === 'dark' ? 'bg-[#121212] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
          }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-950/60 flex items-center justify-center shrink-0">
                <Fingerprint className="w-5 h-5 text-[#FF6B00]" />
              </div>
              <div>
                <h5 className="text-xs font-bold">Biometric Security Lock</h5>
                <p className="text-[10px] text-neutral-400 mt-0.5">Face ID / Fingerprint auth for withdrawals & escrows</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBiometricEnabled(!biometricEnabled)}
              className={`w-11 h-6 rounded-full transition-colors relative p-0.5 cursor-pointer ${biometricEnabled ? 'bg-[#FF6B00]' : theme === 'dark' ? 'bg-neutral-700' : 'bg-neutral-300'
                }`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${biometricEnabled ? 'translate-x-5' : 'translate-x-0'
                }`} />
            </button>
          </div>
        </div>

        {/* Followed Sellers & Restock Alerts Settings */}
        <div className={`p-3.5 rounded-xl border transition-colors ${theme === 'dark' ? 'bg-[#121212] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
          }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-950/60 flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5 text-[#FF6B00]" />
              </div>
              <div>
                <h5 className="text-xs font-bold">Followed Seller & Restock Alerts</h5>
                <p className="text-[10px] text-neutral-400 mt-0.5">Notify when followed merchants drop new items or restock inventory</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const nextVal = !followedAlertsLocal;
                setFollowedAlertsLocal(nextVal);
                onToggleFollowedAlerts?.(nextVal);
              }}
              className={`w-11 h-6 rounded-full transition-colors relative p-0.5 cursor-pointer ${followedAlertsLocal ? 'bg-[#FF6B00]' : theme === 'dark' ? 'bg-neutral-700' : 'bg-neutral-300'
                }`}
            >
              <div className={`w-5 h-5 rounded-full bg-white shadow-md transition-transform ${followedAlertsLocal ? 'translate-x-5' : 'translate-x-0'
                }`} />
            </button>
          </div>
        </div>

        <button
          onClick={handleSaveSettings}
          disabled={isProcessing}
          className={`w-full h-11 rounded-xl font-bold text-xs cursor-pointer transition-all disabled:opacity-50 ${theme === 'dark' ? 'bg-[#FF6B00] text-white hover:bg-orange-600' : 'bg-black text-white hover:bg-neutral-800'
            }`}
        >
          {isProcessing ? 'Processing Profile Update...' : 'Save Configuration'}
        </button>
      </div>
    </div>
  )
}

{/* Followers / Following List Modal */ }
<FollowListModal
  isOpen={showFollowModal}
  onClose={() => setShowFollowModal(false)}
  initialTab={followModalInitialTab}
  userName={user?.name || 'My Profile'}
  followers={ownFollowersList}
  following={ownFollowingList}
  followersCount={followersCount}
  followingCount={followingCount}
  followingNames={followingNames}
  onToggleFollow={onToggleFollow || (() => { })}
  onSelectUser={(targetUser) => {
    setShowFollowModal(false);
    onOpenPublicProfile?.(targetUser);
  }}
  currentLoggedInUserName={user?.name}
  theme={theme}
/>

{/* Help Modal */ }
{
  showHelpModal && (
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end">
      <div className={`rounded-t-[28px] w-full max-h-[85%] overflow-hidden flex flex-col justify-between transition-colors duration-300 ${theme === 'dark' ? 'bg-[#181818] text-white' : 'bg-white text-black'
        }`}>
        <div className={`h-14 px-4 border-b flex items-center justify-between rounded-t-[28px] shrink-0 ${theme === 'dark' ? 'bg-[#141414] border-neutral-800' : 'bg-neutral-50 border-neutral-100'
          }`}>
          <span className="text-xs font-bold uppercase tracking-wider">Help & FAQ Desk</span>
          <button onClick={() => setShowHelpModal(false)} className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${theme === 'dark' ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-200 text-neutral-700'
            }`}><X className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {/* Official Support Email & Phone Contact Box */}
          <div className={`p-4 rounded-2xl border flex flex-col gap-3 shadow-xs ${theme === 'dark'
            ? 'bg-gradient-to-br from-[#1c1a17] to-[#141414] border-[#FF6B00]/30 text-white'
            : 'bg-gradient-to-br from-orange-50/80 to-white border-orange-200/80 text-black'
            }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FF6B00]/15 flex items-center justify-center shrink-0">
                <HelpCircle className="w-5 h-5 text-[#FF6B00]" />
              </div>
              <div>
                <h4 className="font-extrabold text-xs">Need help with anything?</h4>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Reach out via email or direct phone support.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <a
                href="mailto:Help@marketplaza.app"
                className="w-full py-2.5 px-3 bg-[#FF6B00] hover:bg-[#e05e00] text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] shadow-xs"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span className="truncate">Help@marketplaza.app</span>
              </a>
              <a
                href="tel:+2348031234567"
                className={`w-full py-2.5 px-3 font-extrabold text-xs rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.98] shadow-xs border ${theme === 'dark'
                  ? 'bg-neutral-800/90 hover:bg-neutral-800 text-white border-neutral-700'
                  : 'bg-white hover:bg-neutral-50 text-neutral-900 border-neutral-200'
                  }`}
              >
                <Phone className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <span>+234 803 123 4567</span>
              </a>
            </div>
          </div>

          {/* In-App Feedback & Inquiry Box */}
          <div className={`p-4 rounded-2xl border space-y-3 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
            }`}>
            <h4 className="font-bold text-xs flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#FF6B00]" />
              <span>Send In-App Feedback</span>
            </h4>
            {feedbackSubmitted ? (
              <p className="text-xs text-emerald-500 font-bold">Feedback submitted successfully. Thank you for helping improve Marketplaza!</p>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-3 gap-1.5">
                  {(['general', 'bug', 'feature'] as const).map(cat => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFeedbackCategory(cat)}
                      className={`py-1.5 text-[10px] font-bold rounded-lg border uppercase transition-all cursor-pointer ${feedbackCategory === cat
                        ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                        : theme === 'dark' ? 'bg-neutral-800 text-neutral-400 border-neutral-700' : 'bg-white text-neutral-600 border-neutral-200'
                        }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share feedback, feature requests, or report an issue..."
                  rows={2}
                  className={`w-full p-2.5 text-xs rounded-xl border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white placeholder-neutral-500' : 'bg-white border-neutral-200 text-black placeholder-neutral-400'
                    }`}
                />
                <button
                  type="button"
                  disabled={isSubmittingFeedback || !feedbackText.trim()}
                  onClick={handleSubmitFeedback}
                  className="w-full py-2 bg-[#FF6B00] hover:bg-[#e05e00] disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-xs"
                >
                  {isSubmittingFeedback ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </div>
            )}
          </div>

          {/* Beginner-Friendly Buying Guide */}
          <div className={`p-4 rounded-2xl border space-y-3 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200'}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B00]">Step-by-Step Guide</p>
                <h4 className="font-extrabold text-xs">How Buying Works on Marketplaza</h4>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${theme === 'dark' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-700'}`}>
                5 Easy Steps
              </span>
            </div>
            <div className="space-y-2">
              {buyingSteps.map((item) => {
                const StepIcon = item.icon;
                return (
                  <div
                    key={item.step}
                    className={`p-2.5 rounded-xl border flex items-start gap-2.5 ${theme === 'dark' ? 'bg-[#121212] border-neutral-800/80' : 'bg-neutral-50 border-neutral-200/70'}`}
                  >
                    <div className="w-6 h-6 rounded-lg bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center shrink-0 mt-0.5">
                      <StepIcon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold leading-snug">
                        {item.step}. {item.title}
                      </p>
                      <p className={`text-[11px] leading-relaxed mt-0.5 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`}>
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 px-1 mb-2">Frequently Asked Questions</p>
            <div className="space-y-2.5">
              {faqs.map((f, i) => {
                const isOpen = activeFaqIndex === i;
                return (
                  <div key={i} className={`border rounded-xl overflow-hidden transition-colors ${theme === 'dark' ? 'bg-[#121212] border-neutral-800/80' : 'bg-neutral-50 border-neutral-200/60'
                    }`}>
                    <button
                      onClick={() => setActiveFaqIndex(isOpen ? null : i)}
                      className="w-full p-3 text-left font-bold text-xs flex justify-between items-center cursor-pointer"
                    >
                      <span>{f.q}</span>
                      <span>{isOpen ? '▲' : '▼'}</span>
                    </button>
                    {isOpen && (
                      <p className={`p-3 pt-0 text-[11px] leading-relaxed border-t transition-colors ${theme === 'dark'
                        ? 'text-neutral-400 bg-[#151515] border-neutral-800'
                        : 'text-neutral-600 bg-white border-neutral-100'
                        }`}>
                        {f.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

{/* Referral Share Modal */ }
{
  showShareModal && (
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className={`w-full max-w-sm rounded-3xl p-5 border shadow-2xl space-y-4 animate-in fade-in zoom-in-95 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-100 text-black'
        }`}>
        <div className="flex justify-between items-center pb-2 border-b border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-[#FF6B00]" />
            <h3 className="font-display font-bold text-base">Share Referral Link</h3>
          </div>
          <button
            onClick={() => setShowShareModal(false)}
            className="p-1 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 hover:text-neutral-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-neutral-500">
          Invite buyers, sellers, and resellers to Marketplaza using your permanent referral link:
        </p>

        <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-mono text-center font-bold text-[#FF6B00] select-all truncate">
          {referralLink}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={() => {
              window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent('Join me on Marketplaza! ' + referralLink)}`, '_blank');
            }}
            className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center justify-center gap-2 hover:bg-emerald-100 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 fill-[#25D366] shrink-0" viewBox="0 0 24 24">
              <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
            </svg>
            <span>WhatsApp</span>
          </button>

          <button
            onClick={() => {
              window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralLink)}`, '_blank');
            }}
            className="p-3 rounded-xl border border-blue-200 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400 text-xs font-bold flex items-center justify-center gap-2 hover:bg-blue-100 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 fill-[#1877F2] shrink-0" viewBox="0 0 24 24">
              <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
            </svg>
            <span>Facebook</span>
          </button>

          <button
            onClick={() => {
              window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent('Join me on Marketplaza!')}&url=${encodeURIComponent(referralLink)}`, '_blank');
            }}
            className="p-3 rounded-xl border border-sky-200 bg-sky-50 dark:bg-sky-950/30 text-sky-700 dark:text-sky-400 text-xs font-bold flex items-center justify-center gap-2 hover:bg-sky-100 transition-colors cursor-pointer"
          >
            <svg className="w-3.5 h-3.5 fill-current shrink-0 text-black dark:text-white" viewBox="0 0 24 24">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <span>X / Twitter</span>
          </button>

          <button
            onClick={() => {
              window.open(`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent('Join me on Marketplaza!')}`, '_blank');
            }}
            className="p-3 rounded-xl border border-cyan-200 bg-cyan-50 dark:bg-cyan-950/30 text-cyan-700 dark:text-cyan-400 text-xs font-bold flex items-center justify-center gap-2 hover:bg-cyan-100 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 fill-[#229ED9] shrink-0" viewBox="0 0 24 24">
              <path d="M12 0c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.14.18-.357.295-.6.295-.002 0-.003 0-.005 0l.213-3.054 5.56-5.022c.24-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.197 1.006.128.832.942z" />
            </svg>
            <span>Telegram</span>
          </button>
        </div>

        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex flex-col gap-2">
          <button
            onClick={handleCopyReferral}
            className="w-full py-2.5 bg-black text-white dark:bg-white dark:text-black rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 transition-opacity"
          >
            {copiedReferral ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copiedReferral ? 'Link Copied!' : 'Copy Referral Link'}
          </button>
        </div>
      </div>
    </div>
  )
}

{/* Logout Confirmation Modal */ }
{
  showLogoutConfirm && (
    <div
      id="logout-confirmation-backdrop"
      className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={() => setShowLogoutConfirm(false)}
    >
      <div
        id="logout-confirmation-modal"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-sm rounded-2xl p-5 shadow-2xl border transition-all duration-200 ${theme === 'dark'
          ? 'bg-[#181818] border-neutral-800 text-white'
          : 'bg-white border-neutral-200 text-neutral-900'
          }`}
      >
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-black tracking-tight">Confirm Sign Out</h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
              Are you sure you want to sign out from <span className="font-semibold text-neutral-800 dark:text-neutral-200">{user?.name || 'your profile'}</span>? You will need to log back in to access your orders, saved items, and wallet.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 mt-5 pt-3 border-t border-neutral-100 dark:border-neutral-800">
          <button
            type="button"
            id="cancel-logout-button"
            onClick={() => setShowLogoutConfirm(false)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${theme === 'dark'
              ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300'
              : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
              }`}
          >
            Cancel
          </button>
          <button
            type="button"
            id="confirm-logout-button"
            onClick={() => {
              setShowLogoutConfirm(false);
              onLogout();
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Yes, Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  )
}

<ProcessingOverlay
  isOpen={isProcessing}
  title="Processing Profile Settings"
  subtitle="Updating your Marketplaza account preferences and security configuration..."
  status="processing"
  theme={theme}
/>

    </div >
  );
}

interface ReviewFormProps {
  selectedOrder: Order;
  onAddReview?: (productId: string, rating: number, text: string, orderId: string, vendorRating?: number) => void;
  theme?: 'light' | 'dark';
}

function ReviewForm({ selectedOrder, onAddReview, theme }: ReviewFormProps) {
  const [productRating, setProductRating] = useState(5);
  const [vendorRating, setVendorRating] = useState(5);
  const [hoverProductRating, setHoverProductRating] = useState<number | null>(null);
  const [hoverVendorRating, setHoverVendorRating] = useState<number | null>(null);
  const [text, setText] = useState('');

  const mainProduct = selectedOrder.products[0]?.product;

  const handleSubmit = () => {
    if (!mainProduct) return;
    if (!text.trim()) return;
    if (onAddReview) {
      onAddReview(mainProduct.id, productRating, text, selectedOrder.id, vendorRating);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-neutral-500 leading-relaxed">
        Your transaction was secured by Escrow. Share your authentic experience with <span className="font-extrabold text-neutral-800 dark:text-neutral-200">{mainProduct?.name}</span> and the vendor to help other marketplace members:
      </p>

      {/* Product Star Selector */}
      <div className="flex items-center justify-between py-1 border-b border-white/[0.06]">
        <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Product Quality:</span>
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => {
            const starValue = i + 1;
            const isFilled = hoverProductRating !== null ? starValue <= hoverProductRating : starValue <= productRating;
            return (
              <button
                key={i}
                type="button"
                onMouseEnter={() => setHoverProductRating(starValue)}
                onMouseLeave={() => setHoverProductRating(null)}
                onClick={() => setProductRating(starValue)}
                className="p-1 transition-colors cursor-pointer text-amber-500 hover:scale-110 active:scale-95"
              >
                <Star className={`w-4 h-4 ${isFilled ? 'fill-amber-400 text-amber-400' : 'text-neutral-500'}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Vendor Star Selector */}
      <div className="flex items-center justify-between py-1 border-b border-white/[0.06]">
        <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Vendor Service:</span>
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => {
            const starValue = i + 1;
            const isFilled = hoverVendorRating !== null ? starValue <= hoverVendorRating : starValue <= vendorRating;
            return (
              <button
                key={i}
                type="button"
                onMouseEnter={() => setHoverVendorRating(starValue)}
                onMouseLeave={() => setHoverVendorRating(null)}
                onClick={() => setVendorRating(starValue)}
                className="p-1 transition-colors cursor-pointer text-[#FF6B00] hover:scale-110 active:scale-95"
              >
                <Star className={`w-4 h-4 ${isFilled ? 'fill-[#FF6B00] text-[#FF6B00]' : 'text-neutral-500'}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Review input */}
      <textarea
        placeholder="Type your authentic review here (packaging, delivery speed, item condition)..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={`w-full p-2.5 rounded-xl text-xs font-sans min-h-16 outline-none transition-all resize-none border ${theme === 'dark'
          ? 'bg-[#181818] border-neutral-800 text-white focus:border-orange-500'
          : 'bg-white border-neutral-200 text-neutral-800 focus:border-[#FF6B00]'
          }`}
      />

      <button
        onClick={handleSubmit}
        disabled={!text.trim()}
        className={`w-full h-9 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 ${text.trim()
          ? 'bg-[#FF6B00] hover:bg-[#E05E00] text-white shadow-sm'
          : 'bg-neutral-200 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-600 cursor-not-allowed'
          }`}
      >
        Submit Review & Rating
      </button>
    </div>
  );
}



type WorkspacePlan = {
  workspace: 'seller' | 'reseller' | 'delivery';
  loading?: boolean;
  error?: string;
  planName?: string;
  listingsUsed?: number;
  listingsLimit?: number;
  expiresAt?: string | null;
  autoRenew?: boolean;
  active?: boolean;
  fee?: number;
  termMonths?: number;
  renewable?: boolean;
  renewing?: boolean;
};

/**
 * Loads the plan for the selected workspace from the server whenever the workspace changes:
 * seller -> subscriptions/mySubscription, reseller -> resellers/analytics (membership block).
 */
function WorkspacePlanLoader({ activeWorkspace, hasSeller, hasReseller, onLoaded }: {
  activeWorkspace: 'seller' | 'reseller' | 'delivery';
  hasSeller: boolean;
  hasReseller: boolean;
  onLoaded: (plan: WorkspacePlan | null) => void;
}) {
  useEffect(() => {
    let cancelled = false;
    if ((activeWorkspace === 'seller' && !hasSeller) || (activeWorkspace === 'reseller' && !hasReseller) || activeWorkspace === 'delivery') {
      onLoaded(null);
      return;
    }
    onLoaded({ workspace: activeWorkspace, loading: true });
    const load = async () => {
      try {
        if (activeWorkspace === 'seller') {
          const res: any = await api.subscriptions.mySubscription();
          if (cancelled) return;
          if (!res?.status) throw new Error(res?.message || 'Could not load your seller plan.');
          const sub = res.data?.subscription || {};
          const limits = res.data?.listing_limits || {};
          onLoaded({
            workspace: 'seller',
            planName: sub.plan_name || 'Regular',
            listingsUsed: Number(limits.current_count ?? limits.used ?? limits.active_listings ?? 0),
            listingsLimit: Number(limits.max_listings ?? limits.limit ?? sub.max_listings ?? 0),
            expiresAt: sub.plan_id && sub.plan_id !== 'plan_free' ? (sub.expires_at || null) : null,
            autoRenew: Boolean(Number(sub.auto_renew ?? 0)),
          });
        } else {
          const res: any = await api.resellers.analytics();
          if (cancelled) return;
          if (!res?.status) throw new Error(res?.message || 'Could not load your reseller membership.');
          const m = res.data?.membership || {};
          onLoaded({
            workspace: 'reseller',
            active: Boolean(m.active),
            expiresAt: m.expires_at || null,
            fee: Number(m.fee || 0),
            termMonths: Number(m.term_months || 3),
            renewable: Boolean(m.renewable),
          });
        }
      } catch (err: any) {
        if (!cancelled) onLoaded({ workspace: activeWorkspace, error: err?.message || 'Could not load plan.' });
      }
    };
    load();
    return () => { cancelled = true; };
  }, [activeWorkspace, hasSeller, hasReseller]);
  return null;
}

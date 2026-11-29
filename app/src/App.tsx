import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, Star, ShieldCheck, CheckCircle, MapPin, Sparkles, 
  Repeat, ArrowRight, X, Heart, Bell, Trash2, HelpCircle, Phone, Award, PlusCircle, User,
  Home, Store, Plus, Wallet, ShoppingCart, CheckCheck, Check, Filter, Wrench, Package,
  ExternalLink, Share2, Copy, Menu, Truck
} from 'lucide-react';

import { PhoneFrame } from './components/PhoneFrame';
// @ts-ignore
import shieldLogoImg from './assets/images/marketplaza_shield_logo_1784906190524.jpg';
import { AuthScreens } from './components/AuthScreens';
import { VerifyAccountPage } from './components/VerifyAccountPage';
import { hasSellerAccess, normalizeCategoryLabel } from './utils/marketplaceBugRules';
import { Homepage } from './components/Homepage';
import { ProductDetails } from './components/ProductDetails';
import { SellTab } from './components/SellTab';
import { WalletTab } from './components/WalletTab';
import { ProfileTab } from './components/ProfileTab';
import { CartTab } from './components/CartTab';
import { CheckoutOverlay } from './components/CheckoutOverlay';
import { OrderGrabPosterModal, OrderGrabPosterData } from './components/OrderGrabPosterModal';
import { BuyNowBottomSheet } from './components/BuyNowBottomSheet';
import { ShareBottomSheet } from './components/ShareBottomSheet';
import { MarketsTab } from './components/MarketsTab';
import { RequestsTab } from './components/RequestsTab';
import { ArtisansDiscoveryTab } from './components/ArtisansDiscoveryTab';
import { OrdersTab } from './components/OrdersTab';
import { BecomeArtisanOverlay } from './components/BecomeArtisanOverlay';
import { SandboxEnvironmentModal } from './components/SandboxEnvironmentModal';
import { SideMenuDrawer } from './components/SideMenuDrawer';
import { PullToRefresh } from './components/PullToRefresh';
import { DataDeletionPage } from './components/DataDeletionPage';
import { EmailUnsubscribePage } from './components/EmailUnsubscribePage';
import { getProductLocationDisplay, StateLgaOption, NIGERIAN_STATES_AND_LGAS } from './data/locations';

import { MARKETS, CATEGORIES } from './data';
import { shareProductPosterToWhatsApp } from './utils/productPoster';
import { Product, Market, CartItem, Transaction, Order, AuthState, ProductReview, DeliveryAgentAccount, BusinessVerificationRequest, ProductShareRecord, UserProfileInfo, NotificationItem, PartnerAccount } from './types';
import { RANK_TIERS, getRewardCashIncentive } from './data/builderData';
import { NotificationProvider, useNotifications } from './context/NotificationContext';
import { signOutGoogle } from './lib/firebaseAuth';

import { BecomeResellerOverlay } from './components/BecomeResellerOverlay';
import { BecomeDeliveryOverlay } from './components/BecomeDeliveryOverlay';
import { ResellerDashboardOverlay } from './components/ResellerDashboardOverlay';
import { BecomeSellerModal } from './components/BecomeSellerModal';
import { OrderTrackingPage } from './components/OrderTrackingPage';
import { BecomeBuilderOverlay } from './components/BecomeBuilderOverlay';
import { BuilderDashboardOverlay } from './components/BuilderDashboardOverlay';
import { UserAccount } from './types';
import { WireframeModal } from './components/WireframeModal';
import { api } from './services/apiClient';
import { initFlagsmithExperiment, isShowDemoButtonEnabled, isDeliveryAgentOnboardingEnabled, isVoiceCallsEnabled, isGatewayRequiredForWalletFunding } from './services/flagsmithService';
import { fetchAllListings, fetchListingById, fetchMyListings, checkListingStock, transformListingToProduct } from './services/listingService';
import { getProductSlug, matchProductBySlugOrId, slugify } from './utils/slug';
import { CreateBillboardModal } from './components/CreateBillboardModal';
import { MarketplazaAdsModal } from './components/MarketplazaAdsModal';
import { PublicProfileModal } from './components/PublicProfileModal';
import { PssChoiceModal } from './components/PssChoiceModal';
import { CommunityPssViewModal } from './components/CommunityPssViewModal';
import { PssPlansDashboardModal } from './components/PssPlansDashboardModal';
import { copyToClipboard } from './utils/clipboard';
import { getUserStats, KNOWN_USER_STATS } from './utils/userStats';
import { DEFAULT_BILLBOARD_CONFIG } from './data/billboardData';
import { 
  DEFAULT_SPONSORED_CONFIG,
  DEFAULT_OFFSITE_CONFIG 
} from './data/adsData';
import { DEFAULT_SUBSCRIPTION_PRICING_CONFIG } from './data/subscriptionPricingData';
import { 
  BillboardCampaign, BillboardPricingConfig, BillboardAdType, BillboardAdDuration,
  SponsoredProductCampaign, SponsoredProductPricingConfig,
  OffSiteAdRequest, OffSitePricingConfig, OffSiteAdType,
  CommunityPssGroup, UserPssPlan, SubscriptionPricingConfig,
  DeliveryPricingConfig, PlatformFeeConfig, DEFAULT_DELIVERY_PRICING_CONFIG, DEFAULT_PLATFORM_FEE_CONFIG
} from './types';
import { validateCartState, createSingleSellerOrder, createMasterOrderWithSubOrders, validateSingleSellerCheckout, getProductState, normalizeStateName } from './utils/deliveryAndEscrow';
import { recordProductInteraction } from './utils/personalization';
import { WalletService } from './services/walletService';
import { WalletActivationModal } from './components/WalletActivationModal';
import { MarketplazaWallet, WalletStatus } from './types/wallet';
import { CommunicationDrawer } from './components/CommunicationDrawer';
import { ConversationsModal } from './components/ConversationsModal';
import { getProductFallbackImage, resolveProductImageUrl } from './utils/imageUrl';

function formatRelativeTime(timestamp?: number | string): string {
  if (!timestamp) return 'Just now';
  const timeMs = typeof timestamp === 'number' 
    ? timestamp 
    : (typeof timestamp === 'string' && !isNaN(Number(timestamp)) ? Number(timestamp) : new Date(timestamp).getTime());
  if (!timeMs || isNaN(timeMs)) return typeof timestamp === 'string' ? timestamp : 'Just now';
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timeMs) / 1000));
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes} ${diffMinutes === 1 ? 'min' : 'mins'} ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 4) return `${diffWeeks} ${diffWeeks === 1 ? 'week' : 'weeks'} ago`;
  return new Date(timeMs).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function MarketplazaApp() {
  const { 
    notifications, 
    unreadCount, 
    addNotification, 
    markAsRead, 
    markAllAsRead, 
    removeNotification,
    clearAll,
    setStorageScope
  } = useNotifications();

  const [notificationTab, setNotificationTab] = useState<'all' | 'unread' | 'ads' | 'orders' | 'activity'>('all');
  
  // Custom elegant toast notification system
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => prev === msg ? null : prev);
    }, 4000);
  };

  // Admin URL/hash route listener - redirect to unified standalone admin app (xadmin.marketplaza.ng)
  useEffect(() => {
    const checkAdminRoute = () => {
      if (typeof window !== 'undefined' && (window.location.pathname === '/admin' || window.location.hash === '#admin')) {
        const isProdHost = window.location.hostname.toLowerCase().endsWith('marketplaza.ng');
        window.location.href = isProdHost ? 'https://xadmin.marketplaza.ng' : '/admin/';
      }
    };
    checkAdminRoute();
    window.addEventListener('hashchange', checkAdminRoute);
    return () => window.removeEventListener('hashchange', checkAdminRoute);
  }, []);
  
  // 0. App Startup Splash Screen state - killed by default, only shown if network is slow
  const [isListingsLoading, setIsListingsLoading] = useState(true);

  // 1. Core authentication states - Default to unauthenticated generic visitor / buyer view
  const [authState, setAuthState] = useState<AuthState>(() => {
    try {
      const savedAuth = localStorage.getItem('marketplaza_auth_state');
      const token = localStorage.getItem('marketplaza_auth_token');
      if (token && savedAuth) {
        const parsed = JSON.parse(savedAuth);
        if (parsed && typeof parsed === 'object' && parsed.isAuthenticated && parsed.user && parsed.user.email !== 'chioma@marketplaza.ng') {
          const canonicalUid = parsed.user.marketplazaId || parsed.user.id || parsed.user.userId || '';
          if (canonicalUid) {
            parsed.user.id = canonicalUid;
            parsed.user.userId = canonicalUid;
            parsed.user.marketplazaId = canonicalUid;
          }
          return parsed;
        }
      }
    } catch {}
    return {
      isAuthenticated: false,
      user: null,
      step: 'welcome'
    };
  });
  const activeAccountId = authState.isAuthenticated
    ? String(authState.user?.marketplazaId || authState.user?.id || authState.user?.userId || '')
    : '';
  const previousAccountId = useRef(activeAccountId);
  const activeAccountIdRef = useRef(activeAccountId);
  activeAccountIdRef.current = activeAccountId;

  useEffect(() => {
    setStorageScope(activeAccountId || 'guest');
  }, [activeAccountId, setStorageScope]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('marketplaza_auth_state');
      if (saved && saved.includes('chioma@marketplaza.ng')) {
        localStorage.removeItem('marketplaza_auth_state');
      }
      if (authState.isAuthenticated) {
        localStorage.setItem('marketplaza_auth_state', JSON.stringify(authState));
      } else {
        localStorage.removeItem('marketplaza_auth_state');
      }
    } catch {}
  }, [authState]);

  // Seller status: strictly requires an authenticated user with a confirmed seller tag/role/shop
  const isSeller = hasSellerAccess(authState.user as any, authState.isAuthenticated);

  const [pendingAction, setPendingAction] = useState<{
    type: 'checkout' | 'sell' | 'resell' | 'delivery' | 'share';
    product?: Product;
  } | null>(null);

  // Unified Universal Communication Screen (Reused existing chat seller screen with Voice & Video Call controls)
  const [activeCommunication, setActiveCommunication] = useState<{
    user: any;
    product?: Product | null;
  } | null>(null);
  const [showConversationsModal, setShowConversationsModal] = useState<boolean>(false);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(0);

  const handleOpenCommunication = (commUser: any, commProduct?: Product | null) => {
    setActiveCommunication({ user: commUser, product: commProduct });
  };

  // Sync unread chat count from backend conversations
  useEffect(() => {
    if (!authState.isAuthenticated || authState.user?.isGuest) {
      setUnreadMessagesCount(0);
      return;
    }
    let isMounted = true;
    const fetchUnreadChats = async () => {
      try {
        const res = await api.chats.myConversations();
        if (isMounted && res.status && res.data) {
          const list = Array.isArray(res.data.conversations) ? res.data.conversations : (Array.isArray(res.data) ? res.data : []);
          const totalUnread = list.reduce((acc: number, c: any) => acc + (Number(c.unread_count) || 0), 0);
          setUnreadMessagesCount(totalUnread);
        }
      } catch {}
    };
    fetchUnreadChats();
    const interval = setInterval(fetchUnreadChats, 15000);
    const ordersInterval = setInterval(() => {
      if (authState.isAuthenticated && !authState.user?.isGuest) {
        refreshOrders();
      }
    }, 25000);
    return () => {
      isMounted = false;
      clearInterval(interval);
      clearInterval(ordersInterval);
    };
  }, [authState.isAuthenticated, authState.user]);

  useEffect(() => {
    if (authState.isAuthenticated && !authState.user?.isGuest && pendingAction) {
      if (pendingAction.type === 'checkout') {
        if (pendingAction.product) {
          if (pendingAction.product.stock === 1) {
            const success = handleAddToCart(pendingAction.product, true, 1);
            if (success) {
              setCheckoutActive(true);
            }
          } else {
            setBuyNowProduct(pendingAction.product);
          }
        } else {
          setCheckoutActive(true);
        }
      } else if (pendingAction.type === 'sell') {
        setCurrentTab('sell');
      } else if (pendingAction.type === 'resell' && pendingAction.product) {
        if (authState.user?.isReseller) {
          setResellProductModal(pendingAction.product);
        } else {
          setBecomeResellerProduct(pendingAction.product);
        }
      }
      setPendingAction(null);
    }
  }, [authState.isAuthenticated, authState.user, pendingAction]);

  // 2. Active Tab Router - Persisted so browser close/reopen does not reset screen
  const [currentTab, setCurrentTab] = useState<'home' | 'markets' | 'sell' | 'wallet' | 'profile' | 'requests' | 'services' | 'orders'>(() => {
    try {
      if (typeof window !== 'undefined') {
        const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
        const rawHash = window.location.hash.toLowerCase().replace(/\/+$/, '');
        if (rawPath === '/sell' || rawPath === '/store' || rawHash === '#sell') {
          return 'sell';
        }
        if (rawPath === '/markets' || rawPath === '/market' || rawHash === '#markets') {
          return 'markets';
        }
        if (rawPath === '/services' || rawPath === '/artisans' || rawHash === '#services') {
          return 'services';
        }
        if (rawPath === '/orders' || rawPath === '/order' || rawHash === '#orders' || rawHash === '#order') {
          return 'orders';
        }
        if (rawPath === '/requests' || rawPath === '/demands' || rawHash === '#requests' || rawHash === '#demands') {
          return 'requests';
        }
        if (rawPath === '/wallet' || rawHash === '#wallet') {
          return 'wallet';
        }
        if (rawPath === '/profile' || rawPath === '/profile/edit' || rawPath === '/edit-profile' || rawPath === '/account' || rawHash === '#profile' || rawHash === '#edit-profile') {
          return 'profile';
        }
        if (rawPath === '/' || rawPath === '/home' || rawPath === '/explore' || rawHash === '#home') {
          return 'home';
        }
      }
      const savedTab = localStorage.getItem('marketplaza_active_tab');
      if (savedTab && ['home', 'markets', 'sell', 'wallet', 'profile', 'requests', 'services', 'orders'].includes(savedTab)) {
        return savedTab as any;
      }
    } catch {}
    return 'home';
  });

  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem('marketplaza_active_tab', currentTab);
    } catch {}
  }, [currentTab]);
  const [homeClickTimestamp, setHomeClickTimestamp] = useState<number>(0);
  const [viewMode, setViewMode] = useState<'web' | 'mobile'>('web');

  // 3. Central Application Data States
  const [products, setProducts] = useState<Product[]>([]);
  const [savedProductIds, setSavedProductIds] = useState<string[]>([]);
  // Full product details of the user's saved products, straight from their wishlist. Favourites used to be
  // looked up only in the products currently loaded in the feed, so a saved product vanished from Favourites
  // whenever the feed reloaded without it.
  const [savedProductDetails, setSavedProductDetails] = useState<Record<string, Product>>({});
  const [sharingProduct, setSharingProduct] = useState<Product | null>(null);
  const [shareHistory, setShareHistory] = useState<ProductShareRecord[]>([]);

  // State-based Cart Conflict Modal State
  const [stateConflictModal, setStateConflictModal] = useState<{
    cartState: string;
    productState: string;
    product: Product;
    qty: number;
    options?: { selectedSize?: string; selectedColor?: string; selectedVariants?: Record<string, string> };
  } | null>(null);

  const handleSwitchCartToNewState = () => {
    if (!stateConflictModal) return;
    const { product, qty, options, productState } = stateConflictModal;
    setCart([{
      product,
      quantity: qty,
      selectedSize: options?.selectedSize,
      selectedColor: options?.selectedColor,
      selectedVariants: options?.selectedVariants
    }]);
    setStateConflictModal(null);
    showToast(`Switched cart to ${productState}! Added "${product.name}".`);
  };

  const handleRecordShare = (record: ProductShareRecord) => {
    setShareHistory(prev => [record, ...prev]);
  };
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const savedCart = localStorage.getItem(`marketplaza_cart:${activeAccountId || 'guest'}`) || (!activeAccountId ? localStorage.getItem('marketplaza_cart') : null);
      if (savedCart) {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const cartStorageScope = `marketplaza_cart:${activeAccountId || 'guest'}`;
  const loadedCartScope = useRef(cartStorageScope);

  useEffect(() => {
    if (loadedCartScope.current !== cartStorageScope) return;
    try {
      localStorage.setItem(cartStorageScope, JSON.stringify(cart));
    } catch {}
    if (activeAccountId && api.getAuthToken()) {
      api.cart.syncCart(
        cart.map(c => ({
          listing_id: c.product.id,
          quantity: c.quantity,
          selected_options: c.selectedOptions
        }))
      ).catch(() => {});
    }
  }, [cart, cartStorageScope, activeAccountId]);
  const [currentPath, setCurrentPath] = useState<string>(() => (typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '/'));

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window !== 'undefined') {
        setCurrentPath(window.location.pathname.toLowerCase());
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Fetch live backend listings from MySQL database and merge seamlessly (only display sleek loading if network is slow > 2.5s)
  useEffect(() => {
    let isMounted = true;
    fetchAllListings(1, 500).then(liveListings => {
      if (!isMounted || !liveListings || liveListings.length === 0) return;
      setProducts(liveListings);
    }).catch(() => {
      // Offline fallback: retains existing products safely
    }).finally(() => {
      if (isMounted) setIsListingsLoading(false);
    });
    return () => { 
      isMounted = false; 
    };
  }, []);

  // Dynamically fetch marketplace categories and states/LGAs from backend via apiClient
  useEffect(() => {
    let isMounted = true;
    api.listings.getAllCategories().then(res => {
      if (!isMounted) return;
      const categoriesData = res.data?.categories || res.data;
      if (res.status && Array.isArray(categoriesData) && categoriesData.length > 0) {
        const productCategoryNames: string[] = [];
        categoriesData.forEach((c: any) => {
          if (Array.isArray(c.children) && c.children.length > 0) {
            c.children.forEach((child: any) => {
              if (child.name && !child.name.includes('Gigs') && !child.name.includes('Errands') && !child.name.includes('SERVICES') && !child.name.includes('GIGS')) {
                productCategoryNames.push(child.name);
              }
            });
          } else if (c.name && !c.name.includes('GIGS') && !c.name.includes('SERVICES') && !c.name.includes('PRODUCTS (') && !c.name.includes('Errands')) {
            productCategoryNames.push(c.name);
          }
        });

        const retailCategories = [
          'Phones & Tablets',
          'Fashion & Footwear',
          'Electronics & Appliances',
          'Groceries & Foodstuffs',
          'Beauty & Personal Care',
          'Home & Furniture',
          'Generators & Solar',
          'Automobile & Auto Parts',
          'Tools & Hardware',
          'Baby, Kids & Toys',
          'Wholesale Deals'
        ];

        const mergedList = Array.from(new Set([...productCategoryNames, ...retailCategories]));
        const finalCategories = ['All', ...mergedList.filter(c => c !== 'All' && c !== 'Other'), 'Other'];
        setCategories(finalCategories);
        try {
          localStorage.setItem('marketplaza_categories', JSON.stringify(finalCategories));
        } catch (e) {}
      }
    }).catch(() => {});

    api.markets.getLocations().then(res => {
      if (!isMounted) return;
      const states = res.data?.states;
      if (res.status && Array.isArray(states) && states.length > 0) {
        setSellerLocations(states);
        try {
          localStorage.setItem('marketplaza_seller_locations', JSON.stringify(states));
        } catch (e) {}
      }
    }).catch(() => {});

    return () => { isMounted = false; };
  }, []);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [autoOpenWalletDeposit, setAutoOpenWalletDeposit] = useState<boolean>(false);
  const [walletStatus, setWalletStatus] = useState<WalletStatus>('ACTIVE');
  const [walletRecord, setWalletRecord] = useState<MarketplazaWallet | null>(null);
  const [showWalletActivationModal, setShowWalletActivationModal] = useState<boolean>(false);

  const currentWalletUserId = authState.user?.marketplazaId || authState.user?.email || (authState.user as any)?.id || 'usr_merchant_default';

  const refreshWalletStatus = async () => {
    try {
      const [stored, walletRes, txRes] = await Promise.all([
        WalletService.getWalletStatus(currentWalletUserId).catch(() => null),
        api.wallet.getWallet().catch(() => null),
        api.wallet.getTransactions().catch(() => null)
      ]);
      if (walletRes?.status && walletRes.data?.balance !== undefined) {
        setWalletBalance(Number(walletRes.data.balance) || 0);
      } else if (stored && (stored as any).balance !== undefined) {
        setWalletBalance(Number((stored as any).balance) || 0);
      }
      const txRows = txRes?.data?.transactions || txRes?.data;
      if (txRes?.status && Array.isArray(txRows)) {
        setTransactions(txRows.map((tx: any) => ({
          id: String(tx.transaction_id || tx.id),
          type: tx.transaction_type === 'fund'
            ? 'deposit'
            : ['order_payout', 'referral_bonus', 'reseller_commission'].includes(tx.transaction_type)
              ? 'earning'
              : 'payment',
          amount: Number(tx.amount) || 0,
          date: tx.created_at ? new Date(tx.created_at).toLocaleDateString() : 'Recent',
          reference: tx.source_ref || tx.transaction_id || '',
          description: tx.description || 'Wallet transaction'
        })));
      }
      if (stored && stored.status) {
        setWalletRecord(stored);
        setWalletStatus(stored.status);
      } else {
        const defaultWallet: MarketplazaWallet = {
          walletId: `wal_${currentWalletUserId}`,
          userId: currentWalletUserId,
          userEmail: authState.user?.email || 'user@marketplaza.ng',
          userName: authState.user?.name || 'Customer',
          status: 'ACTIVE',
          balance: walletBalance,
          currency: 'NGN',
          partnerBank: {
            bankName: 'Providus Bank',
            bankCode: '101',
            accountNumber: '', // never show an account number the bank did not issue
            accountName: `Marketplaza / ${(authState.user?.name || 'Customer').toUpperCase()}`,
            providerReference: 'PRV-MPZ-001',
            providerEnvironment: 'sandbox',
            currency: 'NGN',
            createdAt: new Date().toISOString()
          },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        setWalletRecord(defaultWallet);
        setWalletStatus('ACTIVE');
      }
    } catch {
      setWalletStatus('ACTIVE');
    }
  };

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // Clear account-owned state immediately when a different user signs in or the current user signs out.
  useEffect(() => {
    const priorId = previousAccountId.current;
    if (priorId !== activeAccountId) {
      setOrders([]);
      setTransactions([]);
      setWalletBalance(0);
      setWalletRecord(null);
      setSavedProductIds([]);
      setSavedProductDetails({});
      loadedCartScope.current = `marketplaza_cart:${activeAccountId || 'guest'}`;
      try {
        const savedCart = localStorage.getItem(loadedCartScope.current);
        const parsedCart = savedCart ? JSON.parse(savedCart) : [];
        setCart(Array.isArray(parsedCart) ? parsedCart : []);
      } catch { setCart([]); }
      previousAccountId.current = activeAccountId;
    }
  }, [activeAccountId]);

  useEffect(() => {
    if (!activeAccountId || !api.getAuthToken()) return;
    let isCurrentAccount = true;
    Promise.allSettled([api.wallet.getWallet(), api.wallet.getTransactions()]).then(([walletResult, txResult]) => {
      if (!isCurrentAccount) return;
      if (walletResult.status === 'fulfilled' && walletResult.value?.status) {
        const walletData = walletResult.value.data;
        if (walletData && walletData.balance !== undefined) setWalletBalance(Number(walletData.balance) || 0);
      }
      if (txResult.status === 'fulfilled' && txResult.value?.status) {
        const rows = txResult.value.data?.transactions || txResult.value.data;
        if (Array.isArray(rows)) setTransactions(rows.map((tx: any) => ({
          id: String(tx.transaction_id || tx.id),
          type: tx.transaction_type === 'fund' ? 'deposit' : tx.transaction_type === 'order_payout' ? 'earning' : 'payment',
          amount: Number(tx.amount) || 0,
          date: tx.created_at ? new Date(tx.created_at).toLocaleDateString() : 'Recent',
          reference: tx.source_ref || tx.transaction_id || '',
          description: tx.description || 'Wallet transaction'
        })));
      }
    });
    return () => { isCurrentAccount = false; };
  }, [activeAccountId]);

  // Load authenticated seller inventory independently from the public active catalog.
  useEffect(() => {
    if (!activeAccountId || !isSeller || currentTab !== 'sell') return;
    let isCurrent = true;
    fetchMyListings().then(myListings => {
      if (!isCurrent || !myListings) return;
      setProducts(current => {
        const owned = new Set(myListings.map(item => item.id));
        const withoutCurrentInventory = current.filter(item =>
          item.sellerId !== activeAccountId && !owned.has(item.id)
        );
        return [...myListings, ...withoutCurrentInventory];
      });
    });
    return () => { isCurrent = false; };
  }, [activeAccountId, isSeller, currentTab]);

  // Load favorites from the user's account. Guest favorites remain isolated in guest storage.
  useEffect(() => {
    if (!activeAccountId) {
      try {
        const saved = JSON.parse(localStorage.getItem('marketplaza_favorites_guest') || '[]');
        setSavedProductIds(Array.isArray(saved) ? saved : []);
      } catch { setSavedProductIds([]); }
      return;
    }
    let isCurrent = true;
    const syncWishlist = async () => {
      try {
        const guestSaved = JSON.parse(localStorage.getItem('marketplaza_favorites_guest') || '[]');
        if (Array.isArray(guestSaved) && guestSaved.length > 0) {
          await Promise.allSettled(guestSaved.map((id: string) => api.wishlists.add(String(id))));
          localStorage.removeItem('marketplaza_favorites_guest');
        }
      } catch {}
      try {
        const res = await api.wishlists.all();
        if (!isCurrent || !res.status) return;
        const rows = Array.isArray(res.data) ? res.data : [];
        setSavedProductIds(rows.map((row: any) => String(row.listing_id || row.product_id || row.id)).filter(Boolean));
        const details: Record<string, Product> = {};
        rows.forEach((row: any) => {
          try {
            const prod = transformListingToProduct({ ...row, listing_id: row.listing_id });
            if (prod?.id) details[String(prod.id)] = prod;
          } catch { /* skip a row that cannot be shown */ }
        });
        setSavedProductDetails(details);
      } catch {}
    };
    syncWishlist();
    return () => { isCurrent = false; };
  }, [activeAccountId]);

  useEffect(() => {
    if (!activeAccountId) return;
    let isCurrentAccount = true;
    Promise.allSettled([api.subscriptions.mySubscription(), api.shops.myShops()]).then(([subscriptionResult, shopsResult]) => {
      if (!isCurrentAccount) return;
      const subscription = subscriptionResult.status === 'fulfilled' && subscriptionResult.value.status
        ? subscriptionResult.value.data?.subscription
        : null;
      const shops = shopsResult.status === 'fulfilled' && shopsResult.value.status
        ? shopsResult.value.data?.shops
        : null;
      const hasActiveShop = Array.isArray(shops) && shops.some((shop: any) => shop.status === 'active');
      const planId = String(subscription?.plan_id || '').toLowerCase();
      const hasRealPaidSubscription = subscription?.status === 'active' && Boolean(subscription?.subscription_id) && planId !== 'plan_free' && planId !== 'none' && planId !== '';
      if (!hasActiveShop && !hasRealPaidSubscription) return;
      // Any paid seller plan (Plus, Pro, Premium) is a paid seller. Only plan_premium used to count, so Plus and Pro
      // sellers were shown as Regular after every reload.
      const sellerRole = hasRealPaidSubscription && ['plan_plus', 'plan_pro', 'plan_premium'].includes(planId) ? 'premium' : 'regular';
      setAuthState(current => current.user ? ({
        ...current,
        user: { ...current.user, sellerRole, isSeller: true, role: 'seller' }
      }) : current);
    });
    return () => { isCurrentAccount = false; };
  }, [activeAccountId]);

  // Map backend order record from MySQL into standardized frontend Order schema
  const mapRawBackendOrder = useCallback((o: any, isSellerOrder = false): Order => {
    const rawStatus = String(o.order_status || o.status || 'pending').toLowerCase();
    let normalizedStatus: Order['status'] = 'pending';
    if (['pending', 'created', 'paid', 'new'].includes(rawStatus)) {
      normalizedStatus = 'pending';
    } else if (['accepted'].includes(rawStatus)) {
      normalizedStatus = 'accepted';
    } else if (['in_delivery', 'processing', 'shipping'].includes(rawStatus)) {
      normalizedStatus = 'processing';
    } else if (['delivered_pending_inspection', 'delivered'].includes(rawStatus)) {
      normalizedStatus = 'delivered';
    } else if (['completed'].includes(rawStatus)) {
      normalizedStatus = 'completed';
    } else if (['cancelled'].includes(rawStatus)) {
      normalizedStatus = 'cancelled';
    } else if (['rejected', 'payment_failed'].includes(rawStatus)) {
      normalizedStatus = 'rejected';
    } else if (['disputed'].includes(rawStatus)) {
      normalizedStatus = 'disputed';
    } else if (['dispute_resolved', 'dispute_resolved_refunded'].includes(rawStatus)) {
      normalizedStatus = 'dispute_resolved';
    }

    const orderQty = Math.max(1, Number(o.quantity) || 1);
    const orderTotalEscrow = Number(o.total_price) || 0;
    const unitPrice = orderTotalEscrow > 0 ? (orderTotalEscrow / orderQty) : (Number(o.listing_price) || 0);
    const parsedOrderDate = o.created_at
      ? new Date(
          typeof o.created_at === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(o.created_at)
            ? o.created_at.replace(' ', 'T') + '+01:00'
            : o.created_at
        )
      : null;

    return {
      id: o.order_id || `O-${o.id}`,
      products: [{
        product: {
          id: o.listing_id || 'lst_default',
          name: o.listing_title || o.title || 'Marketplaza Order Item',
          description: o.description || o.listing_title || o.title || 'Marketplaza Order Item',
          price: unitPrice,
          category: 'Commerce',
          image: o.image_url || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=400',
          sellerId: o.seller_id || (isSellerOrder ? (authState.user?.id || 'current_user') : 'seller_default'),
          sellerName: isSellerOrder ? (authState.user?.name || 'Your Shop') : (o.seller_name || 'Marketplaza Merchant'),
          marketId: 'mkt_default',
          marketName: o.listing_location || 'Lagos Market',
          unitsSold: 1,
          isVerified: true
        },
        quantity: orderQty
      }],
      total: orderTotalEscrow,
      totalPrice: orderTotalEscrow,
      status: normalizedStatus,
      date: parsedOrderDate && !isNaN(parsedOrderDate.getTime()) ? parsedOrderDate.toLocaleDateString() : 'Recent',
      orderDate: parsedOrderDate && !isNaN(parsedOrderDate.getTime()) ? parsedOrderDate.toLocaleDateString() : 'Recent',
      createdAt: parsedOrderDate && !isNaN(parsedOrderDate.getTime()) ? parsedOrderDate.getTime() : Date.now(),
      address: o.delivery_address || 'Customer Address',
      deliveryAddress: o.delivery_address || 'Customer Address',
      buyerId: o.buyer_id,
      buyerName: o.buyer_name || (isSellerOrder ? 'Customer' : (authState.user?.name || 'You')),
      recipientName: o.buyer_name || (isSellerOrder ? 'Customer' : (authState.user?.name || 'You')),
      recipientPhone: o.buyer_phone || (isSellerOrder ? '' : (authState.user?.phone || '')),
      sellerName: o.seller_name || (isSellerOrder ? (authState.user?.name || 'Your Shop') : 'Marketplaza Merchant'),
      sellerId: o.seller_id || (isSellerOrder ? (authState.user?.id || 'current_user') : undefined),
      trackingId: o.tracking_number || o.order_id,
      escrowStatus: o.escrow_status || (['paid', 'accepted', 'in_delivery', 'delivered_pending_inspection', 'completed'].includes(rawStatus) ? 'funded' : 'held'),
      deliveryOtp: o.pickup_otp,
      isSellerOrder: isSellerOrder
    };
  }, [authState.user]);

  // Unified Orders Synchronizer: retrieves both buyer and seller orders from MySQL
  const refreshOrders = useCallback(async () => {
    const requestAccountId = activeAccountId;
    if (!requestAccountId) return;
    try {
      const [buyerRes, sellerRes] = await Promise.allSettled([
        api.orders.buyer(),
        api.orders.seller()
      ]);
      if (activeAccountIdRef.current !== requestAccountId) return;

      const fetchedOrders: Order[] = [];
      const seenOrderIds = new Set<string>();

      if (sellerRes.status === 'fulfilled' && sellerRes.value?.status) {
        const rawSeller = sellerRes.value.data?.orders || sellerRes.value.data;
        if (Array.isArray(rawSeller)) {
          rawSeller.forEach((o: any) => {
            const mapped = mapRawBackendOrder(o, true);
            if (!seenOrderIds.has(mapped.id)) {
              seenOrderIds.add(mapped.id);
              fetchedOrders.push(mapped);
            }
          });
        }
      }

      if (buyerRes.status === 'fulfilled' && buyerRes.value?.status) {
        const rawBuyer = buyerRes.value.data?.orders || buyerRes.value.data;
        if (Array.isArray(rawBuyer)) {
          rawBuyer.forEach((o: any) => {
            const mapped = mapRawBackendOrder(o, false);
            if (!seenOrderIds.has(mapped.id)) {
              seenOrderIds.add(mapped.id);
              fetchedOrders.push(mapped);
            }
          });
        }
      }

      if (sellerRes.status === 'fulfilled' || buyerRes.status === 'fulfilled') {
        setOrders(prev => {
          const serverIds = new Set(fetchedOrders.map(o => o.id));
          const localOnly = prev.filter(p => !serverIds.has(p.id) && !serverIds.has(p.order_id || ''));
          return [...fetchedOrders, ...localOnly];
        });
      }
    } catch (e) {
      console.warn('Orders refresh error', e);
    }
  }, [mapRawBackendOrder, activeAccountId]);

  // Universal Pull-to-Refresh Handler: Refetches live backend listings, orders, wallet, and notifications
  const handleGlobalRefresh = useCallback(async () => {
    try {
      const results = await Promise.allSettled([
        fetchAllListings(1, 500),
        refreshWalletStatus(),
        api.orders.buyer(),
        api.orders.seller(),
        api.notifications.myNotifications(),
        api.listings.getAllCategories()
      ]);

      // 1. Update listings if successfully fetched from MySQL
      if (results[0].status === 'fulfilled' && Array.isArray(results[0].value) && results[0].value.length > 0) {
        setProducts(results[0].value);
      }

      // 2. Synchronize fresh buyer and seller orders from MySQL
      await refreshOrders();

      // 3. Reshuffle feeds and trigger smooth return to top
      setHomeClickTimestamp(Date.now());

      showToast('Page refreshed with latest updates');
    } catch (e) {
      console.error('Global refresh error', e);
    }
  }, [refreshWalletStatus, refreshOrders]);

  // Synchronize orders & wallet when switching to relevant tabs
  useEffect(() => {
    if (currentTab === 'sell' || currentTab === 'orders') {
      refreshOrders();
      refreshWalletStatus();
    } else if (currentTab === 'profile') {
      refreshWalletStatus();
    }
  }, [currentTab, refreshOrders]);

  // Synchronize orders when user authentication state changes
  useEffect(() => {
    if (authState.isAuthenticated) {
      refreshOrders();
    }
  }, [authState.isAuthenticated, authState.user?.id, refreshOrders]);

  const isWalletActive = true;

  const handleOpenWalletActivation = (customMessage?: string) => {
    // Close any modal/overlay that the user was currently interacting with
    setCheckoutActive(false);
    setShowAdsModal(false);
    setShowCreateBillboardModal(false);
    setResellProductModal(null);
    setBecomeResellerProduct(null);
    setShowBecomeBuilder(false);
    setShowCartOverlay(false);
    setBuyNowProduct(null);
    setIsPssPlansDashboardOpen(false);
    setActivePssProduct(null);
    setActiveCommunityGroup(null);
    setSelectedProduct(null);
    setShowWalletActivationModal(false);

    // ALWAYS REDIRECT THE USER TO THE "CREATE YOUR MARKETPLAZA WALLET" PAGE
    setCurrentTab('wallet');
    showToast(customMessage || 'Please create your Marketplaza Wallet (BVN & NIN verification) to continue.');
  };

  const handleWalletActivated = (newWallet: MarketplazaWallet) => {
    setWalletRecord(newWallet);
    setWalletStatus(newWallet.status);
    setShowWalletActivationModal(false);
    showToast('Marketplaza Wallet and Bank Account successfully activated!');
  };
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewedOrderIds, setReviewedOrderIds] = useState<string[]>([]);
  const [resellerEarnings, setResellerEarnings] = useState<number>(0);
  const [pendingMonthlyEarnings, setPendingMonthlyEarnings] = useState<number>(0);
  const [totalEarned, setTotalEarned] = useState<number>(0);
  const [isPayday, setIsPayday] = useState<boolean>(false);
  const [activeWorkspace, setActiveWorkspace] = useState<'seller' | 'reseller' | 'delivery'>('seller');
  const [showBecomeSellerModal, setShowBecomeSellerModal] = useState<boolean>(false);
  const openBecomeSellerPage = () => {
    if (typeof window !== 'undefined' && window.location.pathname.toLowerCase() !== '/upgrade/seller') {
      window.history.pushState({ page: 'upgrade_seller' }, '', '/upgrade/seller');
      setCurrentPath('/upgrade/seller');
    }
    setShowBecomeSellerModal(true);
  };
  const openBecomeResellerPage = () => {
    if (typeof window !== 'undefined' && window.location.pathname.toLowerCase() !== '/upgrade/reseller') {
      window.history.pushState({ page: 'upgrade_reseller' }, '', '/upgrade/reseller');
      setCurrentPath('/upgrade/reseller');
    }
    setBecomeResellerProduct('profile' as any);
  };
  const openBecomeDeliveryPage = () => {
    if (typeof window !== 'undefined' && window.location.pathname.toLowerCase() !== '/upgrade/delivery') {
      window.history.pushState({ page: 'upgrade_delivery' }, '', '/upgrade/delivery');
      setCurrentPath('/upgrade/delivery');
    }
    setShowBecomeDelivery(true);
  };

  const handleClaimMonthlyEarnings = (amount: number) => {
    setWalletBalance(prev => prev + amount);
    setPendingMonthlyEarnings(0);
    setResellerEarnings(0);
    setTotalEarned(prev => prev + amount);
    setTransactions(prev => [
      {
        id: `t-payday-${Date.now()}`,
        type: 'earning',
        amount,
        date: 'Just Now',
        reference: `PAYDAY-${Math.floor(10000 + Math.random() * 90000)}`,
        description: 'Monthly Earnings Settlement (Payday - Reseller, Referrals & Partner GMV)'
      },
      ...prev
    ]);
  };

  // Reseller link attribution, keyed by listing id. Kept for 30 days so a buyer who reloads or signs in
  // before paying still credits the reseller who sent them.
  const RESELLER_REF_KEY = 'mpz_reseller_referrals';
  const RESELLER_REF_TTL_MS = 30 * 24 * 60 * 60 * 1000;
  const [resellerReferrals, setResellerReferrals] = useState<Record<string, { resellerId: string; resellerName: string; at?: number }>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RESELLER_REF_KEY) || '{}') || {};
      const now = Date.now();
      return Object.fromEntries(Object.entries(saved).filter(([, v]: [string, any]) => v && v.resellerId && now - (v.at || 0) < RESELLER_REF_TTL_MS)) as any;
    } catch {
      return {};
    }
  });
  useEffect(() => {
    try { localStorage.setItem(RESELLER_REF_KEY, JSON.stringify(resellerReferrals)); } catch { /* storage blocked */ }
  }, [resellerReferrals]);

  // Business Verification States & Handlers (Trusted Seller Badge System)
  const [businessVerifications, setBusinessVerifications] = useState<BusinessVerificationRequest[]>([]);

  const handleSubmitVerification = (reqData: { businessLocation: string; businessPhone: string; shopPhotoUrl: string; selfieUrl: string; cacCertificateUrl?: string }) => {
    const newReq: BusinessVerificationRequest = {
      id: `bv-${Date.now()}`,
      sellerId: authState.user?.id || 'current_user',
      sellerName: authState.user?.name || 'Amina Textiles & Co.',
      ...reqData,
      status: 'pending',
      submittedAt: 'Just now'
    };
    setBusinessVerifications(prev => [newReq, ...prev.filter(r => r.sellerId !== newReq.sellerId && r.sellerName.toLowerCase() !== newReq.sellerName.toLowerCase())]);
    api.verifications.submit({
      business_location: reqData.businessLocation,
      business_phone: reqData.businessPhone,
      shop_photo_url: reqData.shopPhotoUrl,
      selfie_url: reqData.selfieUrl,
      cac_certificate_url: reqData.cacCertificateUrl
    }).catch(() => {});
    if (authState.user) {
      setAuthState(prevAuth => ({
        ...prevAuth,
        user: prevAuth.user ? { ...prevAuth.user, isBusinessVerified: false } : null
      }));
    }
  };

  const handleApproveVerification = (id: string) => {
    const targetReq = businessVerifications.find(v => v.id === id);
    if (!targetReq) return;

    setBusinessVerifications(prev => prev.map(v => v.id === id ? { ...v, status: 'approved' as const } : v));

    const reqSellerName = targetReq.sellerName.toLowerCase();
    const isCurrentGuestOrUser = 
      targetReq.sellerId === 'current_user' || 
      targetReq.sellerId === authState.user?.id ||
      reqSellerName.includes('guest') ||
      reqSellerName.includes('amina') ||
      (authState.user?.name && reqSellerName === authState.user.name.toLowerCase());

    setProducts(prevProds => prevProds.map(p => {
      const pSellerName = (p.sellerName || '').toLowerCase();
      const matchesName = pSellerName === reqSellerName;
      const matchesId = Boolean(p.sellerId && targetReq.sellerId && p.sellerId === targetReq.sellerId);
      const matchesCurrentSeller = isCurrentGuestOrUser && (
        p.sellerId === 'current_user' || 
        p.sellerId === authState.user?.id || 
        pSellerName.includes('guest') ||
        pSellerName.includes('amina') ||
        (authState.user?.name && pSellerName === authState.user.name.toLowerCase())
      );

      if (matchesName || matchesId || matchesCurrentSeller) {
        return { ...p, isVerified: true, isBusinessVerified: true };
      }
      return p;
    }));

    if (isCurrentGuestOrUser && authState.user) {
      setAuthState(prevAuth => ({
        ...prevAuth,
        user: prevAuth.user ? { ...prevAuth.user, isVerified: true, isBusinessVerified: true } : null
      }));
    }

    // Notify user about verified seller status
    addNotification({
      id: `n-verif-app-${id}-${Date.now()}`,
      title: 'Business Verification Approved!',
      body: `Your store verification for "${targetReq.sellerName}" has been approved. Your official "Trusted Seller" badge is now active across all your listings!`,
      type: 'verification',
      dedupeKey: `verif_app_${id}`
    });
  };

  const handleRejectVerification = (id: string, reason: string) => {
    const targetReq = businessVerifications.find(v => v.id === id);
    if (!targetReq) return;

    setBusinessVerifications(prev => prev.map(v => v.id === id ? { ...v, status: 'rejected' as const, rejectionReason: reason } : v));

    const reqSellerName = targetReq.sellerName.toLowerCase();
    const isCurrentGuestOrUser = 
      targetReq.sellerId === 'current_user' || 
      targetReq.sellerId === authState.user?.id ||
      reqSellerName.includes('guest') ||
      reqSellerName.includes('amina') ||
      (authState.user?.name && reqSellerName === authState.user.name.toLowerCase());

    setProducts(prevProds => prevProds.map(p => {
      const pSellerName = (p.sellerName || '').toLowerCase();
      const matchesName = pSellerName === reqSellerName;
      const matchesId = Boolean(p.sellerId && targetReq.sellerId && p.sellerId === targetReq.sellerId);
      const matchesCurrentSeller = isCurrentGuestOrUser && (
        p.sellerId === 'current_user' || 
        p.sellerId === authState.user?.id || 
        pSellerName.includes('guest') ||
        pSellerName.includes('amina') ||
        (authState.user?.name && pSellerName === authState.user.name.toLowerCase())
      );

      if (matchesName || matchesId || matchesCurrentSeller) {
        return { ...p, isVerified: false, isBusinessVerified: false };
      }
      return p;
    }));

    if (isCurrentGuestOrUser && authState.user) {
      setAuthState(prevAuth => ({
        ...prevAuth,
        user: prevAuth.user ? { ...prevAuth.user, isBusinessVerified: false } : null
      }));
    }

    // Notify user about rejection reason
    addNotification({
      id: `n-verif-rej-${id}-${Date.now()}`,
      title: 'Business Verification Update',
      body: `Your store verification for "${targetReq.sellerName}" was reviewed: ${reason || 'Documents could not be validated'}. Please re-submit valid documentation.`,
      type: 'verification',
      dedupeKey: `verif_rej_${id}`
    });
  };

  const [showWireframe, setShowWireframe] = useState<boolean>(false);
  const [showSandboxModal, setShowSandboxModal] = useState<boolean>(false);
  const [showDemoButton, setShowDemoButton] = useState<boolean>(false);
  // Markets come from the server only (no built-in sample markets)
  const [markets, setMarkets] = useState<Market[]>([]);

  useEffect(() => {
    initFlagsmithExperiment({
      userId: authState.user?.id,
      userRole: authState.user?.role || (authState.isAuthenticated ? 'buyer' : 'guest'),
    }).then(() => {
      setShowDemoButton(isShowDemoButtonEnabled());
    });
  }, []);

  // Billboard State Management (Explore Page rotating advertising system)
  const [billboardCampaigns, setBillboardCampaigns] = useState<BillboardCampaign[]>([]);
  const [billboardPricingConfig, setBillboardPricingConfig] = useState<BillboardPricingConfig>(DEFAULT_BILLBOARD_CONFIG);
  const [showCreateBillboardModal, setShowCreateBillboardModal] = useState<boolean>(false);

  // Multi-Seller Delivery & Platform Fee Configuration
  const [deliveryPricingConfig, setDeliveryPricingConfig] = useState<DeliveryPricingConfig>(DEFAULT_DELIVERY_PRICING_CONFIG);
  const [platformFeeConfig, setPlatformFeeConfig] = useState<PlatformFeeConfig>(DEFAULT_PLATFORM_FEE_CONFIG);

  const handleRecordBillboardImpression = (campaignId: string) => {
    setBillboardCampaigns(prev => prev.map(c => {
      if (c.id === campaignId) {
        return {
          ...c,
          analytics: {
            ...c.analytics,
            impressions: (c.analytics?.impressions || 0) + 1
          }
        };
      }
      return c;
    }));
  };

  const handleRecordBillboardClick = (campaignId: string) => {
    setBillboardCampaigns(prev => prev.map(c => {
      if (c.id === campaignId) {
        return {
          ...c,
          analytics: {
            ...c.analytics,
            clicks: (c.analytics?.clicks || 0) + 1
          }
        };
      }
      return c;
    }));
  };

  const handleCreateBillboardCampaign = (campaignData: {
    type: BillboardAdType;
    durationDays: BillboardAdDuration;
    price: number;
    productId?: string;
    productName?: string;
    productPrice?: number;
    productImage?: string;
    productCategory?: string;
    productMarketName?: string;
    productSellerName?: string;
    brandName?: string;
    headline?: string;
    tagline?: string;
    creativeUrl?: string;
    destinationUrl?: string;
    callToAction?: string;
  }): boolean => {
    if (!isWalletActive) {
      showToast('Marketplaza Wallet activation (BVN & NIN verification) is required before booking Billboard ads.');
      handleOpenWalletActivation();
      return false;
    }

    if (walletBalance < campaignData.price) {
      showToast('Insufficient wallet balance. Please fund your wallet first.');
      return false;
    }

    // Deduct ad cost from advertiser wallet & hold in escrow
    setWalletBalance(prev => prev - campaignData.price);
    
    const newTx: Transaction = {
      id: `tx-bb-${Date.now()}`,
      type: 'payment',
      amount: campaignData.price,
      date: 'Just Now',
      reference: `BB-${Math.floor(100000 + Math.random() * 900000)}`,
      description: `Billboard Ad Escrow Lock (${campaignData.type === 'product' ? 'Product Ad' : 'Brand Ad'} - ${campaignData.durationDays} Days)`
    };
    setTransactions(prev => [newTx, ...prev]);

    const tempBbId = `bb-${Date.now()}`;
    const newCampaign: BillboardCampaign = {
      ...campaignData,
      id: tempBbId,
      userId: authState.user?.id || 'current_user',
      userName: authState.user?.name || 'Amina Textiles & Co.',
      userEmail: authState.user?.email || 'merchant@marketplaza.app',
      status: 'pending_review',
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      orderIndex: billboardCampaigns.length,
      analytics: {
        impressions: 0,
        clicks: 0,
        spend: campaignData.price
      }
    };

    setBillboardCampaigns(prev => [newCampaign, ...prev]);

    // Genuinely wire to backend billboards/create and sync real billboard_id
    api.billboards.create({
      title: campaignData.headline || campaignData.brandName || campaignData.productName || 'Marketplaza Billboard',
      banner_url: campaignData.creativeUrl || campaignData.productImage || '',
      destination_url: campaignData.destinationUrl || '/',
      duration_seconds: (campaignData.durationDays || 7) * 86400,
      budget: campaignData.price
    }).then((res: any) => {
      if (res?.status && res?.data?.billboard_id) {
        const realId = String(res.data.billboard_id);
        setBillboardCampaigns(prev => prev.map(c => c.id === tempBbId ? { ...c, id: realId } : c));
      }
    }).catch(() => {});

    setShowCreateBillboardModal(false);
    showToast('Billboard campaign submitted! Payment locked in escrow pending Admin review.');
    return true;
  };

  const handleApproveBillboardCampaign = (campaignId: string) => {
    const target = billboardCampaigns.find(c => c.id === campaignId);
    if (!target) return;

    api.billboards.adminApprove(campaignId, 'active').catch(() => {});

    const activeCount = billboardCampaigns.filter(c => c.status === 'active').length;
    const startDate = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const nextStatus = activeCount < billboardPricingConfig.maxActiveAds ? 'active' : 'scheduled';
    const orderIndex = activeCount;

    setBillboardCampaigns(prev => prev.map(c => c.id === campaignId ? {
      ...c,
      status: nextStatus,
      startDate,
      orderIndex
    } : c));

    showToast(nextStatus === 'active' ? 'Campaign approved & live on Explore Page Billboard!' : 'Campaign approved & queued for rotation.');

    // Dispatch ad approval notification
    addNotification({
      id: `n-bb-app-${campaignId}-${Date.now()}`,
      title: 'Billboard Ad Approved & Live!',
      body: `Your billboard ad "${target.productName || target.brandName || 'Marketplace Ad'}" has been approved by admin and is now live on the Explore Page Billboard!`,
      type: 'ad_approval',
      targetProductId: target.productId,
      dedupeKey: `bb_app_${campaignId}`
    });
  };

  const handleRejectBillboardCampaign = (campaignId: string, reason?: string) => {
    const target = billboardCampaigns.find(c => c.id === campaignId);
    api.billboards.adminApprove(campaignId, 'rejected').catch(() => {});
    if (target && target.price > 0) {
      // Refund locked escrow funds back to merchant wallet
      setWalletBalance(prev => prev + target.price);
      const refundTx: Transaction = {
        id: `tx-bb-ref-${Date.now()}`,
        type: 'deposit',
        amount: target.price,
        date: 'Just Now',
        reference: `REF-BB-${Math.floor(100000 + Math.random() * 900000)}`,
        description: `Billboard Ad Escrow Refund: ${target.productName || target.brandName || 'Ad Campaign'}`
      };
      setTransactions(prev => [refundTx, ...prev]);
    }

    // Dispatch ad rejection notification
    addNotification({
      id: `n-bb-rej-${campaignId}-${Date.now()}`,
      title: 'Billboard Ad Not Approved',
      body: `Your billboard campaign "${target?.productName || target?.brandName || 'Ad'}" was reviewed: ${reason || 'Creative does not meet guidelines'}. ${target && target.price > 0 ? `${currencySymbol}${(target.price ?? 0).toLocaleString()} refunded to your wallet.` : ''}`,
      type: 'ad_approval',
      targetProductId: target?.productId,
      dedupeKey: `bb_rej_${campaignId}`
    });

    setBillboardCampaigns(prev => prev.map(c => c.id === campaignId ? {
      ...c,
      status: 'rejected',
      rejectionReason: reason || 'Creative does not meet marketplace advertising guidelines.'
    } : c));

    showToast('Campaign rejected. Escrow deposit refunded to merchant wallet.');
  };

  const handlePauseBillboardCampaign = (campaignId: string) => {
    setBillboardCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, status: 'paused' } : c));
    showToast('Billboard campaign paused.');
  };

  const handleResumeBillboardCampaign = (campaignId: string) => {
    setBillboardCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, status: 'active' } : c));
    showToast('Billboard campaign resumed and live.');
  };

  const handleEndBillboardCampaign = (campaignId: string) => {
    setBillboardCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, status: 'completed' } : c));
    showToast('Billboard campaign ended.');
  };

  const handleReorderBillboardCampaigns = (newCampaigns: BillboardCampaign[]) => {
    setBillboardCampaigns(newCampaigns);
    showToast('Billboard rotation sequence updated.');
  };

  const handleUpdateBillboardConfig = (newConfig: BillboardPricingConfig) => {
    setBillboardPricingConfig(newConfig);
    showToast('Billboard pricing and rotation settings updated.');
  };

  // -------------------------------------------------------------
  // SPONSORED PRODUCTS STATE & HANDLERS (CPC)
  // -------------------------------------------------------------
  const [sponsoredCampaigns, setSponsoredCampaigns] = useState<SponsoredProductCampaign[]>([]);
  const [sponsoredPricingConfig, setSponsoredPricingConfig] = useState<SponsoredProductPricingConfig>(DEFAULT_SPONSORED_CONFIG);
  const [sellTabInitialSection, setSellTabInitialSection] = useState<'orders' | 'analytics' | 'growth'>('orders');

  // Hydrate sponsored CPC ads from backend (public active ads + seller's own / admin's all ads)
  useEffect(() => {
    let mounted = true;
    const mapBackendAd = (ad: any): SponsoredProductCampaign => {
      let img = '';
      try {
        const parsed = typeof ad.media_urls === 'string' ? JSON.parse(ad.media_urls) : ad.media_urls;
        if (Array.isArray(parsed) && parsed.length > 0) img = parsed[0];
        else if (typeof ad.media_urls === 'string' && ad.media_urls.startsWith('http')) img = ad.media_urls.split(',')[0];
      } catch {
        if (typeof ad.media_urls === 'string') img = ad.media_urls.split(',')[0] || '';
      }
      const rawStatus = String(ad.status || 'pending').toLowerCase();
      const mappedStatus: SponsoredProductCampaign['status'] =
        rawStatus === 'pending' ? 'pending_review' : (rawStatus as SponsoredProductCampaign['status']);
      const budget = Number(ad.budget) || 0;
      const spent = Number(ad.spent) || 0;
      const clicks = Number(ad.clicks) || 0;
      const impressions = Number(ad.impressions) || 0;
      return {
        id: String(ad.ad_id || ad.id),
        userId: String(ad.seller_id || ''),
        userName: ad.seller_name || 'Verified Merchant',
        userEmail: ad.seller_email || '',
        productId: String(ad.listing_id || ''),
        productName: ad.listing_title || 'Sponsored Listing',
        productPrice: Number(ad.price) || 0,
        productImage: img,
        productCategory: ad.category_name || 'Commerce',
        productMarketName: ad.market_name || 'Marketplaza',
        productSellerName: ad.seller_name || 'Verified Merchant',
        budget,
        cpc: Number(ad.cpc_rate) || 20,
        status: mappedStatus,
        createdAt: ad.created_at ? new Date(ad.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent',
        analytics: {
          impressions,
          validClicks: clicks,
          invalidClicks: 0,
          ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(1)) : 0,
          spend: spent,
          remainingBudget: Math.max(0, budget - spent),
          salesAttributedCount: 0,
          salesAttributedRevenue: 0,
        },
      };
    };

    const loadAds = async () => {
      try {
        const isAdmin = String(authState.user?.role || '').toLowerCase() === 'admin';
        const [activeRes, personalRes] = await Promise.allSettled([
          api.ads.activeAds(),
          authState.isAuthenticated
            ? (isAdmin ? api.admin.getAds() : api.ads.myAds())
            : Promise.resolve(null),
        ]);
        if (!mounted) return;

        const merged = new Map<string, SponsoredProductCampaign>();
        const activeRows = activeRes.status === 'fulfilled' && Array.isArray(activeRes.value?.data) ? activeRes.value.data : [];
        activeRows.forEach((row: any) => {
          const c = mapBackendAd(row);
          merged.set(c.id, c);
        });
        if (personalRes.status === 'fulfilled' && personalRes.value) {
          const pRows = Array.isArray(personalRes.value?.data?.ads)
            ? personalRes.value.data.ads
            : (Array.isArray(personalRes.value?.data) ? personalRes.value.data : []);
          pRows.forEach((row: any) => {
            const c = mapBackendAd(row);
            merged.set(c.id, c);
          });
        }
        if (merged.size > 0) {
          setSponsoredCampaigns(Array.from(merged.values()));
        }

        // Hydrate Billboards & Off-Site Social Media Ads from backend
        const mapBackendBillboard = (b: any): BillboardCampaign => {
          const rawStatus = String(b.status || 'pending').toLowerCase();
          const status: BillboardCampaign['status'] =
            rawStatus === 'pending' ? 'pending_review' : (rawStatus as BillboardCampaign['status']);
          const days = Math.max(1, Math.round((Number(b.duration_seconds) || 604800) / 86400)) as BillboardAdDuration;
          return {
            id: String(b.billboard_id || b.id),
            userId: String(b.user_id || ''),
            userName: b.seller_name || 'Verified Merchant',
            userEmail: b.seller_email || '',
            type: 'brand',
            durationDays: days,
            price: Number(b.budget) || 0,
            brandName: b.title || 'Marketplaza Billboard',
            headline: b.title || 'Marketplaza Billboard',
            creativeUrl: b.banner_url || '',
            destinationUrl: b.destination_url || '/',
            status,
            createdAt: b.created_at ? new Date(b.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent',
            orderIndex: 0,
            analytics: { impressions: 0, clicks: 0, spend: Number(b.budget) || 0 },
          };
        };

        const mapBackendOffSite = (r: any): OffSiteAdRequest => {
          let chans: string[] = [];
          let media: string[] = [];
          try { chans = r.preferred_channels_json ? JSON.parse(r.preferred_channels_json) : []; } catch {}
          try { media = r.supporting_media_json ? JSON.parse(r.supporting_media_json) : []; } catch {}
          return {
            id: String(r.request_id || r.id),
            userId: String(r.user_id || ''),
            userName: r.user_name || 'Merchant',
            userEmail: r.user_email || '',
            type: (r.ad_type === 'content_feature' ? 'content_feature' : 'product_post'),
            packageName: r.package_name || 'Social Media Ad',
            price: Number(r.price) || 0,
            productId: r.product_id || undefined,
            productName: r.product_name || undefined,
            businessName: r.business_name || undefined,
            description: r.description || '',
            preferredChannels: Array.isArray(chans) ? chans : [],
            contactPhone: r.contact_phone || undefined,
            contactEmail: r.contact_email || undefined,
            supportingMediaUrls: Array.isArray(media) ? media : [],
            additionalInstructions: r.additional_instructions || undefined,
            status: (r.status as OffSiteAdRequest['status']) || 'submitted',
            adminNotes: r.admin_notes || undefined,
            rejectionReason: r.rejection_reason || undefined,
            createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recent',
          };
        };

        const [bbActiveRes, bbPersonalRes, offPersonalRes] = await Promise.allSettled([
          api.billboards.active(),
          authState.isAuthenticated ? (isAdmin ? api.admin.getBillboards() : api.billboards.myBillboards()) : Promise.resolve(null),
          authState.isAuthenticated ? (isAdmin ? api.admin.getOffSiteAds() : api.ads.myOffSite()) : Promise.resolve(null),
        ]);
        if (!mounted) return;

        const bbMap = new Map<string, BillboardCampaign>();
        const bbActiveRows = bbActiveRes.status === 'fulfilled' && Array.isArray(bbActiveRes.value?.data) ? bbActiveRes.value.data : [];
        bbActiveRows.forEach((row: any) => { const c = mapBackendBillboard(row); bbMap.set(c.id, c); });
        if (bbPersonalRes.status === 'fulfilled' && bbPersonalRes.value) {
          const pRows = Array.isArray(bbPersonalRes.value?.data?.billboards) ? bbPersonalRes.value.data.billboards : (Array.isArray(bbPersonalRes.value?.data) ? bbPersonalRes.value.data : []);
          pRows.forEach((row: any) => { const c = mapBackendBillboard(row); bbMap.set(c.id, c); });
        }
        if (bbMap.size > 0) setBillboardCampaigns(Array.from(bbMap.values()));

        if (offPersonalRes.status === 'fulfilled' && offPersonalRes.value) {
          const oRows = Array.isArray(offPersonalRes.value?.data?.requests) ? offPersonalRes.value.data.requests : (Array.isArray(offPersonalRes.value?.data) ? offPersonalRes.value.data : []);
          if (oRows.length > 0) setOffSiteRequests(oRows.map(mapBackendOffSite));
        }
      } catch {
        // non-blocking
      }
    };
    loadAds();
    return () => { mounted = false; };
  }, [authState.isAuthenticated, authState.user?.id, authState.user?.role]);

  const handleCreateSponsoredCampaign = (data: {
    productId: string;
    productName: string;
    productPrice: number;
    productImage: string;
    productCategory: string;
    productMarketName?: string;
    productSellerName?: string;
    budget: number;
    cpc: number;
  }): boolean => {
    if (walletBalance < data.budget) {
      showToast('Insufficient wallet balance for this campaign budget.');
      return false;
    }

    api.ads.createCpcCampaign({
      listing_id: data.productId,
      budget: data.budget,
      cpc_rate: data.cpc
    }).catch(() => {});

    // Deduct ad budget from merchant wallet into escrow
    setWalletBalance(prev => prev - data.budget);

    const newTx: Transaction = {
      id: `tx-sp-${Date.now()}`,
      type: 'payment',
      amount: data.budget,
      date: 'Just Now',
      reference: `SP-${Math.floor(100000 + Math.random() * 900000)}`,
      description: `Sponsored Product Escrow Lock (${data.productName} - ₦${data.cpc}/click CPC)`
    };
    setTransactions(prev => [newTx, ...prev]);

    const newCampaign: SponsoredProductCampaign = {
      ...data,
      id: `sp-${Date.now()}`,
      userId: authState.user?.id || 'current_user',
      userName: authState.user?.name || 'Amina Textiles & Co.',
      userEmail: authState.user?.email || 'merchant@marketplaza.app',
      status: 'pending_review',
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      analytics: {
        impressions: 0,
        validClicks: 0,
        invalidClicks: 0,
        ctr: 0,
        spend: 0,
        remainingBudget: data.budget,
        salesAttributedCount: 0,
        salesAttributedRevenue: 0
      }
    };

    setSponsoredCampaigns(prev => [newCampaign, ...prev]);
    showToast('Sponsored product campaign created! Budget locked in escrow pending Admin review.');
    return true;
  };

  const handleApproveSponsoredCampaign = (campaignId: string) => {
    const target = sponsoredCampaigns.find(c => c.id === campaignId);
    api.admin.reviewAd(campaignId, 'approved').catch(() => {});
    setSponsoredCampaigns(prev => prev.map(c => {
      if (c.id === campaignId) {
        return {
          ...c,
          status: 'active',
          startDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        };
      }
      return c;
    }));

    // Dispatch sponsored ad approval notification
    addNotification({
      id: `n-sp-app-${campaignId}-${Date.now()}`,
      title: 'Sponsored Product Ad Approved!',
      body: `Your sponsored campaign for "${target?.productName || 'Product'}" has been approved by admin and is now live across search and category feeds!`,
      type: 'ad_approval',
      targetProductId: target?.productId,
      dedupeKey: `sp_app_${campaignId}`
    });

    showToast('Sponsored product campaign approved and live in marketplace feeds!');
  };

  const handleRejectSponsoredCampaign = (campaignId: string, reason?: string) => {
    const target = sponsoredCampaigns.find(c => c.id === campaignId);
    api.admin.reviewAd(campaignId, 'rejected', reason).catch(() => {});
    if (target) {
      const remaining = target.analytics ? target.analytics.remainingBudget : target.budget;
      if (remaining > 0) {
        setWalletBalance(prev => prev + remaining);
        const refundTx: Transaction = {
          id: `tx-sp-ref-${Date.now()}`,
          type: 'deposit',
          amount: remaining,
          date: 'Just Now',
          reference: `REF-SP-${Math.floor(100000 + Math.random() * 900000)}`,
          description: `Sponsored Product Escrow Refund: ${target.productName}`
        };
        setTransactions(prev => [refundTx, ...prev]);
      }
    }

    // Dispatch sponsored ad rejection notification
    addNotification({
      id: `n-sp-rej-${campaignId}-${Date.now()}`,
      title: 'Sponsored Product Ad Not Approved',
      body: `Your sponsored ad for "${target?.productName || 'Product'}" was reviewed: ${reason || 'Product does not meet guidelines'}. Escrow budget refunded to wallet.`,
      type: 'ad_approval',
      targetProductId: target?.productId,
      dedupeKey: `sp_rej_${campaignId}`
    });

    setSponsoredCampaigns(prev => prev.map(c => c.id === campaignId ? {
      ...c,
      status: 'rejected',
      rejectionReason: reason || 'Product does not meet marketplace advertising guidelines.'
    } : c));

    showToast('Sponsored campaign rejected. Escrow budget refunded to merchant wallet.');
  };

  const handlePauseSponsoredCampaign = (campaignId: string) => {
    setSponsoredCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, status: 'paused' } : c));
    showToast('Sponsored campaign paused.');
  };

  const handleResumeSponsoredCampaign = (campaignId: string) => {
    setSponsoredCampaigns(prev => prev.map(c => c.id === campaignId ? { ...c, status: 'active' } : c));
    showToast('Sponsored campaign resumed and active.');
  };

  const handleUpdateSponsoredConfig = (newConfig: SponsoredProductPricingConfig) => {
    setSponsoredPricingConfig(newConfig);
    showToast('Sponsored product CPC default and budget settings updated.');
  };

  // Anti-fraud throttled Click Tracker for Sponsored Products
  const lastRecordedClickRef = new Map<string, number>();
  const handleRecordSponsoredClick = (productId: string, campaignId?: string) => {
    const now = Date.now();
    const lastClickTime = lastRecordedClickRef.get(productId) || 0;
    
    // Anti-fraud: clicks within 2.5 seconds from same user session are flagged as invalid / non-billable
    const isRapidRepeat = (now - lastClickTime) < 2500;
    lastRecordedClickRef.set(productId, now);

    setSponsoredCampaigns(prev => prev.map(c => {
      const matches = campaignId ? c.id === campaignId : (c.productId === productId && c.status === 'active');
      if (!matches) return c;

      const currRemaining = c.analytics?.remainingBudget ?? c.budget;
      if (currRemaining <= 0 || c.status !== 'active') return c;

      if (!isRapidRepeat && campaignId) {
        api.ads.recordClick(campaignId).catch(() => {});
      }

      if (isRapidRepeat) {
        // Fraud-shielding: increment invalid clicks without debiting CPC
        return {
          ...c,
          analytics: {
            ...c.analytics,
            invalidClicks: (c.analytics?.invalidClicks || 0) + 1
          }
        };
      }

      // Valid Click: Deduct CPC from remaining budget
      const cpcCost = c.cpc || sponsoredPricingConfig.defaultCpc;
      const actualDeduction = Math.min(cpcCost, currRemaining);
      const newRemaining = currRemaining - actualDeduction;
      const newSpend = (c.analytics?.spend || 0) + actualDeduction;
      const newValidClicks = (c.analytics?.validClicks || 0) + 1;
      const impressions = c.analytics?.impressions || (newValidClicks * 20);
      const newCtr = Number(((newValidClicks / Math.max(1, impressions)) * 100).toFixed(2));
      const nextStatus = newRemaining <= 0 ? 'completed' : c.status;

      return {
        ...c,
        status: nextStatus,
        analytics: {
          ...c.analytics,
          validClicks: newValidClicks,
          spend: newSpend,
          remainingBudget: newRemaining,
          ctr: newCtr
        }
      };
    }));
  };

  // -------------------------------------------------------------
  // OFF-SITE ADVERTISING STATE & HANDLERS (REACH)
  // -------------------------------------------------------------
  const [offSiteRequests, setOffSiteRequests] = useState<OffSiteAdRequest[]>([]);
  const [offSitePricingConfig, setOffSitePricingConfig] = useState<OffSitePricingConfig>(DEFAULT_OFFSITE_CONFIG);

  // -------------------------------------------------------------
  // SUBSCRIPTION & ACTIVATION PRICING (CONFIGURABLE BY ADMIN)
  // -------------------------------------------------------------
  const [subscriptionPricingConfig, setSubscriptionPricingConfig] = useState<SubscriptionPricingConfig>(DEFAULT_SUBSCRIPTION_PRICING_CONFIG);

  // Prices shown to users come from the server (admin settings + the Plus seller plan)
  const loadServerPricing = useCallback(async () => {
    try {
      const [settingsRes, plansRes]: any[] = await Promise.all([
        api.settings.getPublicSettings().catch(() => null),
        api.subscriptions.getPlans().catch(() => null),
      ]);
      const rawSettings = settingsRes?.data?.settings || [];
      const settingsList: any[] = Array.isArray(rawSettings) ? rawSettings : Object.values(rawSettings);
      const settingValue = (key: string) => settingsList.find((s: any) => s.setting_key === key)?.setting_value;
      const plans: any[] = Array.isArray(plansRes?.data) ? plansRes.data : (plansRes?.data?.plans || []);
      const plus = plans.find((p: any) => p.plan_id === 'plan_plus');
      setSubscriptionPricingConfig(prev => ({
        premiumSellerMonthlyFee: Number(plus?.price_1m ?? plus?.price) || prev.premiumSellerMonthlyFee,
        resellerMonthlyFee: Number(settingsRes?.data?.summary?.reseller_activation_fee ?? settingValue('reseller_activation_fee')) || prev.resellerMonthlyFee,
        partnerActivationFee: Number(settingValue('partner_activation_fee')) || prev.partnerActivationFee,
        resellerTermMonths: Number(settingValue('reseller_membership_months')) || prev.resellerTermMonths,
      }));
      // Ad prices are charged by the server; show the same numbers here
      const summary = settingsRes?.data?.summary || {};
      setOffSitePricingConfig(prev => ({
        ...prev,
        productPostPrice: Number(summary.offsite_product_post_price) || prev.productPostPrice,
        contentFeaturePrice: Number(summary.offsite_content_feature_price) || prev.contentFeaturePrice,
      }));
      if (Number(summary.sponsored_ad_cpc_rate) > 0) {
        setSponsoredPricingConfig(prev => ({ ...prev, defaultCpc: Number(summary.sponsored_ad_cpc_rate) }));
      }
    } catch {
      // keep defaults
    }
  }, []);

  useEffect(() => {
    loadServerPricing();
  }, [loadServerPricing]);


  const handleCreateOffSiteRequest = (data: {
    type: OffSiteAdType;
    packageName: string;
    price: number;
    productId?: string;
    productName?: string;
    businessName?: string;
    description: string;
    preferredChannels: string[];
    contactPhone?: string;
    contactEmail?: string;
    supportingMediaUrls?: string[];
    additionalInstructions?: string;
  }): boolean => {
    if (!isWalletActive) {
      showToast('Marketplaza Wallet activation (BVN & NIN verification) is required before booking off-site promotion packages.');
      handleOpenWalletActivation();
      return false;
    }

    if (walletBalance < data.price) {
      showToast('Insufficient wallet balance for this off-site campaign package.');
      return false;
    }

    // Deduct fixed package fee from merchant wallet into escrow
    setWalletBalance(prev => prev - data.price);

    const newTx: Transaction = {
      id: `tx-off-${Date.now()}`,
      type: 'payment',
      amount: data.price,
      date: 'Just Now',
      reference: `OFF-${Math.floor(100000 + Math.random() * 900000)}`,
      description: `Off-Site Ad Escrow Lock (${data.packageName} - ${data.businessName})`
    };
    setTransactions(prev => [newTx, ...prev]);

    const tempOffId = `off-${Date.now()}`;
    const newReq: OffSiteAdRequest = {
      ...data,
      id: tempOffId,
      userId: authState.user?.id || 'current_user',
      userName: authState.user?.name || 'Amina Textiles & Co.',
      userEmail: authState.user?.email || 'merchant@marketplaza.app',
      status: 'submitted',
      createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    };

    setOffSiteRequests(prev => [newReq, ...prev]);

    api.ads.createOffSite({
      type: data.type,
      package_name: data.packageName,
      price: data.price,
      product_id: data.productId,
      product_name: data.productName,
      business_name: data.businessName,
      description: data.description,
      preferred_channels: data.preferredChannels,
      contact_phone: data.contactPhone,
      contact_email: data.contactEmail,
      supporting_media_urls: data.supportingMediaUrls,
      additional_instructions: data.additionalInstructions,
    }).then((res: any) => {
      if (res?.status && res?.data?.request_id) {
        const realId = String(res.data.request_id);
        setOffSiteRequests(prev => prev.map(r => r.id === tempOffId ? { ...r, id: realId } : r));
      }
    }).catch(() => {});

    showToast('Off-site campaign request submitted! Fee held in escrow pending Admin onboarding.');
    return true;
  };

  const handleApproveOffSiteRequest = (requestId: string) => {
    const target = offSiteRequests.find(r => r.id === requestId);
    api.admin.reviewOffSiteAd(requestId, 'processing').catch(() => {});
    setOffSiteRequests(prev => prev.map(r => {
      if (r.id === requestId) {
        return {
          ...r,
          status: 'processing',
          approvedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        };
      }
      return r;
    }));

    // Dispatch off-site ad approval notification
    addNotification({
      id: `n-off-app-${requestId}-${Date.now()}`,
      title: 'Off-Site Campaign Approved & In Production!',
      body: `Your ${target?.packageName || 'off-site'} request for "${target?.businessName || target?.productName || 'Your Brand'}" has been approved by admin and queued for media production.`,
      type: 'ad_approval',
      targetProductId: target?.productId,
      dedupeKey: `off_app_${requestId}`
    });

    showToast('Off-site request approved and moved to Production & Publishing.');
  };

  const handleRejectOffSiteRequest = (requestId: string, reason?: string) => {
    const target = offSiteRequests.find(r => r.id === requestId);
    api.admin.reviewOffSiteAd(requestId, 'rejected', reason).catch(() => {});
    if (target && target.price > 0) {
      setWalletBalance(prev => prev + target.price);
      const refundTx: Transaction = {
        id: `tx-off-ref-${Date.now()}`,
        type: 'deposit',
        amount: target.price,
        date: 'Just Now',
        reference: `REF-OFF-${Math.floor(100000 + Math.random() * 900000)}`,
        description: `Off-Site Ad Escrow Refund: ${target.packageName}`
      };
      setTransactions(prev => [refundTx, ...prev]);
    }

    // Dispatch off-site ad rejection notification
    addNotification({
      id: `n-off-rej-${requestId}-${Date.now()}`,
      title: 'Off-Site Campaign Declined',
      body: `Your off-site ad campaign was reviewed: ${reason || 'Details or assets could not be fulfilled'}. ${target && target.price > 0 ? `${currencySymbol}${(target.price ?? 0).toLocaleString()} refunded to your wallet.` : ''}`,
      type: 'ad_approval',
      dedupeKey: `off_rej_${requestId}`
    });

    setOffSiteRequests(prev => prev.map(r => r.id === requestId ? {
      ...r,
      status: 'rejected',
      rejectionReason: reason || 'Request details or creative assets could not be fulfilled.'
    } : r));

    showToast('Off-site ad request rejected. Escrow deposit refunded to merchant wallet.');
  };

  const handleCompleteOffSiteRequest = (requestId: string, notes?: string) => {
    const target = offSiteRequests.find(r => r.id === requestId);
    api.admin.reviewOffSiteAd(requestId, 'completed', notes).catch(() => {});
    setOffSiteRequests(prev => prev.map(r => {
      if (r.id === requestId) {
        return {
          ...r,
          status: 'completed',
          completedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
          adminNotes: notes || r.adminNotes || 'Campaign successfully published across social channels.'
        };
      }
      return r;
    }));

    // Dispatch off-site completed/live notification
    addNotification({
      id: `n-off-comp-${requestId}-${Date.now()}`,
      title: 'Off-Site Campaign Published & Live!',
      body: `Your ${target?.packageName || 'off-site'} campaign is now completed and published across official Marketplaza social media channels!`,
      type: 'ad_approval',
      targetProductId: target?.productId,
      dedupeKey: `off_comp_${requestId}`
    });

    showToast('Off-site campaign marked as Completed!');
  };

  const handleUpdateOffSiteConfig = (newConfig: OffSitePricingConfig) => {
    setOffSitePricingConfig(newConfig);
    showToast('Off-site advertising package prices updated.');
  };

  // Unified Marketplaza Ads Modal State
  const [showAdsModal, setShowAdsModal] = useState<boolean>(false);
  const [initialAdsTab, setInitialAdsTab] = useState<'sponsored' | 'billboard' | 'offsite'>('sponsored');
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [partners, setPartners] = useState<PartnerAccount[]>([]);

  const handleAwardPartnerReward = (partnerId: string, rewardId: string, notes?: string) => {
    let rewardedTitle = '';
    let incentiveCash = 0;

    setPartners(prev => prev.map(p => {
      if (p.id !== partnerId) return p;
      const updatedRewards = p.milestoneRewards.map(r => {
        if (r.id !== rewardId) return r;
        rewardedTitle = r.rewardTitle;
        incentiveCash = getRewardCashIncentive(r);
        return {
          ...r,
          status: 'awarded' as const,
          awardedDate: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          awardedBy: 'Admin (Authorized)',
          notes: notes || r.notes || `Disbursed and approved by Admin on ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`,
          creditedToPayday: true,
          cashAmount: incentiveCash
        };
      });

      return {
        ...p,
        totalCommissionsEarned: p.totalCommissionsEarned + incentiveCash,
        pendingCommissions: p.pendingCommissions + incentiveCash,
        milestoneRewards: updatedRewards
      };
    }));

    // Disburse milestone cash grant directly to the user's "Earning Card" for Payday!
    if (incentiveCash > 0) {
      setPendingMonthlyEarnings(prev => prev + incentiveCash);

      // Create notification in user's notification feed
      addNotification({
        id: `notif-reward-${Date.now()}`,
        title: 'Milestone Incentive Credited!',
        body: `Your ${rewardedTitle} incentive of ${currencySymbol}${incentiveCash.toLocaleString()} has been approved by admin and credited to your Earning Card for Payday.`,
        time: 'Just now',
        type: 'general',
        read: false
      });

      showToast(`${currencySymbol}${incentiveCash.toLocaleString()} Milestone Incentive approved! Sent to Earning Card for Payday.`);
    } else {
      showToast(`Milestone reward "${rewardedTitle}" approved by Admin!`);
    }
  };

  const handleRevokePartnerReward = (partnerId: string, rewardId: string) => {
    let incentiveCash = 0;
    setPartners(prev => prev.map(p => {
      if (p.id !== partnerId) return p;
      const updatedRewards = p.milestoneRewards.map(r => {
        if (r.id !== rewardId) return r;
        incentiveCash = getRewardCashIncentive(r);
        return {
          ...r,
          status: 'qualified' as const,
          awardedDate: undefined,
          awardedBy: undefined,
          creditedToPayday: false
        };
      });

      return {
        ...p,
        totalCommissionsEarned: Math.max(0, p.totalCommissionsEarned - incentiveCash),
        pendingCommissions: Math.max(0, p.pendingCommissions - incentiveCash),
        milestoneRewards: updatedRewards
      };
    }));

    if (incentiveCash > 0) {
      setPendingMonthlyEarnings(prev => Math.max(0, prev - incentiveCash));
      showToast(`Milestone reward revoked. ${currencySymbol}${incentiveCash.toLocaleString()} deducted from Payday Earning Card.`);
    }
  };

  // Courier Delivery Fee Disbursal to Delivery Agent Wallet
  const handleDisburseDeliveryFeeToAgent = (orderId: string) => {
    const targetOrder = orders.find(ord => ord.id === orderId);
    const feeAmount = targetOrder?.deliveryTransaction?.finalDeliveryFee ?? targetOrder?.deliveryFee ?? 0;
    const agentId = targetOrder?.deliveryTransaction?.assignedDeliveryAgentId || 'agent-1';

    setOrders(prevOrders => prevOrders.map(ord => {
      if (ord.id === orderId) {
        return {
          ...ord,
          deliveryTransaction: ord.deliveryTransaction ? {
            ...ord.deliveryTransaction,
            creditedToAgentWallet: true,
            deliveryStatus: 'delivered',
            releaseStatus: 'released',
            agentWalletCreditedAt: Date.now()
          } : undefined
        };
      }
      return ord;
    }));

    if (feeAmount > 0) {
      setUsers(prev => prev.map(u => (u.id === agentId || u.role === 'Delivery Agent') ? { ...u, walletBalance: (u.walletBalance || 0) + feeAmount } : u));
      if (authState.user && (authState.user.id === agentId || authState.user.role === 'Delivery Agent')) {
        setWalletBalance(prev => prev + feeAmount);
      }
      setTransactions(prev => [
        {
          id: `t-del-disb-${Date.now()}`,
          type: 'earning',
          amount: feeAmount,
          date: 'Just Now',
          reference: `REF-${Math.floor(10000 + Math.random() * 90000)}`,
          description: `Delivery Fee Credited: Courier payout for Order #${orderId}`
        },
        ...prev
      ]);
    }

    showToast(`Delivery fee (${currencySymbol}${feeAmount.toLocaleString()}) disbursed to courier agent wallet.`);
  };

  // Multi-Seller Sub-Order Escrow & Dispute Resolution
  const handleResolveSellerSubOrderDispute = (
    orderId: string,
    subOrderId: string,
    resolution: 'release_to_seller' | 'refund_to_buyer'
  ) => {
    let releasedSellerNet = 0;
    let refundedBuyerAmount = 0;
    let targetSellerId = '';

    setOrders(prevOrders => prevOrders.map(ord => {
      if (ord.id === orderId && ord.sellerSubOrders) {
        const updatedSubOrders = ord.sellerSubOrders.map(sub => {
          if (sub.id === subOrderId) {
            targetSellerId = sub.sellerId;
            if (resolution === 'release_to_seller') {
              releasedSellerNet = sub.sellerNetAmount;
            } else {
              refundedBuyerAmount = sub.productAmount;
            }
            return {
              ...sub,
              escrowStatus: resolution === 'release_to_seller' ? ('released_to_seller' as const) : ('refunded_to_buyer' as const),
              fulfillmentStatus: resolution === 'release_to_seller' ? ('delivered' as const) : sub.fulfillmentStatus,
              releaseStatus: resolution === 'release_to_seller' ? ('released' as const) : sub.releaseStatus,
              disputeStatus: 'resolved' as const,
              releasedAt: resolution === 'release_to_seller' ? Date.now() : sub.releasedAt
            };
          }
          return sub;
        });

        const allSettled = updatedSubOrders.every(s => s.escrowStatus === 'released_to_seller' || s.escrowStatus === 'refunded_to_buyer');

        return {
          ...ord,
          sellerSubOrders: updatedSubOrders,
          status: allSettled ? 'completed' : ord.status
        };
      }
      return ord;
    }));

    if (resolution === 'release_to_seller' && releasedSellerNet > 0) {
      setWalletBalance(prev => prev + releasedSellerNet);
      if (targetSellerId) {
        setUsers(prev => prev.map(u => (u.id === targetSellerId || u.id === 's1' || u.id === 'guest' || u.role === 'Seller') ? { ...u, walletBalance: (u.walletBalance || 0) + releasedSellerNet } : u));
      }
      setTransactions(prev => [
        {
          id: `t-sub-rel-${Date.now()}`,
          type: 'deposit',
          amount: releasedSellerNet,
          date: 'Just Now',
          reference: `REF-${Math.floor(10000 + Math.random() * 90000)}`,
          description: `Escrow Released: Sub-order #${subOrderId} from Order #${orderId}`
        },
        ...prev
      ]);
      showToast(`Escrow funds (${currencySymbol}${releasedSellerNet.toLocaleString()}) released to store account.`);
    } else if (refundedBuyerAmount > 0) {
      setWalletBalance(prev => prev + refundedBuyerAmount);
      setTransactions(prev => [
        {
          id: `t-sub-ref-${Date.now()}`,
          type: 'deposit',
          amount: refundedBuyerAmount,
          date: 'Just Now',
          reference: `REF-${Math.floor(10000 + Math.random() * 90000)}`,
          description: `Dispute Refund: Sub-order #${subOrderId} from Order #${orderId}`
        },
        ...prev
      ]);
      showToast(`Sub-order cost (${currencySymbol}${refundedBuyerAmount.toLocaleString()}) refunded to buyer.`);
    }
  };

  const [deliveryAgents, setDeliveryAgents] = useState<DeliveryAgentAccount[]>([
    {
      id: 'agent-1',
      name: 'Ibrahim Danjuma',
      phone: '+234 705 333 2211',
      email: 'ibrahim.d@speedlogistics.ng',
      vehicleType: 'Motorcycle / Express Bike',
      vehicle: 'Motorcycle / Express Bike',
      assignedMarket: 'Balogun Market',
      location: 'Balogun Market & Lagos Island',
      status: 'approved',
      verificationStatus: 'approved',
      approvalDate: 'Apr 06, 2026',
      selfieUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      governmentIdUrls: [
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80',
        'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=80'
      ],
      governmentIdType: "Driver's License",
      completedDeliveries: 89,
      rating: 4.9,
      joinedDate: 'Apr 05, 2026'
    },
    {
      id: 'agent-2',
      name: 'Samuel Osei',
      phone: '+233 20 888 9900',
      email: 'samuel.osei@accradelivery.com',
      vehicleType: 'Delivery Van',
      vehicle: 'Delivery Van',
      assignedMarket: 'Makola Market',
      location: 'Makola Market & Accra',
      status: 'pending',
      verificationStatus: 'pending',
      selfieUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
      governmentIdUrls: [
        'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80'
      ],
      governmentIdType: 'National ID Card (NIN)',
      completedDeliveries: 0,
      rating: 5.0,
      joinedDate: 'July 20, 2026'
    },
    {
      id: 'agent-3',
      name: 'Sunday Okon',
      phone: '+234 809 111 2233',
      email: 'sunday.okon@logistics.ng',
      vehicleType: 'Tricycle (Keke)',
      vehicle: 'Tricycle (Keke)',
      assignedMarket: 'Computer Village',
      location: 'Computer Village & Ikeja',
      status: 'approved',
      verificationStatus: 'approved',
      approvalDate: 'Jun 12, 2026',
      selfieUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
      governmentIdUrls: [
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80'
      ],
      governmentIdType: 'International Passport',
      completedDeliveries: 42,
      rating: 4.8,
      joinedDate: 'June 10, 2026'
    }
  ]);

  const sellersList = useMemo(() => {
    const sellerMap = new Map<string, { id: string; name: string; market: string; rating: number; productCount: number; isVerified: boolean }>();
    
    users.filter(u => u.role === 'seller').forEach(u => {
      const userProducts = products.filter(p => p.sellerName === u.name);
      sellerMap.set(u.name, {
        id: u.id,
        name: u.name,
        market: (u as any).market || 'Independent Merchant',
        rating: 4.8,
        productCount: userProducts.length,
        isVerified: u.status === 'active'
      });
    });

    products.forEach(p => {
      if (!sellerMap.has(p.sellerName)) {
        const userProds = products.filter(prod => prod.sellerName === p.sellerName);
        const locDisplay = getProductLocationDisplay(p).text;
        sellerMap.set(p.sellerName, {
          id: `sel-${p.sellerName.toLowerCase().replace(/\s+/g, '-')}`,
          name: p.sellerName,
          market: locDisplay,
          rating: 4.8,
          productCount: userProds.length,
          isVerified: p.isVerified ?? true
        });
      }
    });

    return Array.from(sellerMap.values());
  }, [users, products]);

  // -------------------------------------------------------------
  // PSS (PAY SMALL SMALL) STATE & HANDLERS
  // -------------------------------------------------------------
  const [userPssPlans, setUserPssPlans] = useState<UserPssPlan[]>([]);
  useEffect(() => {
    setUserPssPlans([]);
  }, [activeAccountId]);
  const [communityPssGroups, setCommunityPssGroups] = useState<CommunityPssGroup[]>([]);
  const [activePssProduct, setActivePssProduct] = useState<Product | null>(null);
  const [activeCommunityGroup, setActiveCommunityGroup] = useState<CommunityPssGroup | null>(null);
  const [isPssPlansDashboardOpen, setIsPssPlansDashboardOpen] = useState<boolean>(false);

  // Customer Flows Backend Integration: Live Sync for Markets, Wallet, Billboards, Deliveries, PSS, Orders, Profile & Telemetry
  useEffect(() => {
    let isMounted = true;

    // 1. Sync Physical Markets
    api.markets.getAllMarkets().then(res => {
      if (!isMounted) return;
      const liveMarkets = res.data?.markets || res.data;
      if (res.status && Array.isArray(liveMarkets) && liveMarkets.length > 0) {
        setMarkets(prev => {
          const mapped: Market[] = liveMarkets.map((m: any) => ({
            id: m.market_id || m.id || `mkt_${m.name?.toLowerCase().replace(/\s+/g, '_')}`,
            name: m.name,
            location: m.address || `${m.lga || ''}, ${m.state || ''}`,
            city: m.lga || m.state || 'Lagos',
            state: m.state || 'Lagos',
            image: m.image_url || m.image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80',
            description: m.description || `Commercial trading hub in ${m.lga || m.state}`,
            rating: Number(m.rating) || 0,
            sellersCount: Number(m.total_shops ?? m.shop_count ?? m.sellers_count) || 0,
            marketType: 'physical'
          }));
          // Server list only; markets added in this session are kept
          const existingIds = new Set(mapped.map(m => m.id));
          const kept = prev.filter(p => !existingIds.has(p.id) && !MARKETS.some(s => s.id === p.id));
          return [...mapped, ...kept];
        });
      }
    }).catch(() => {});

    // 2. Sync Digital Wallet & Transactions (Authenticated only)
    if (api.getAuthToken()) {
      api.wallet.getWallet().then(res => {
        if (!isMounted) return;
        if (res.status && res.data && typeof res.data.balance !== 'undefined') {
          setWalletBalance(Number(res.data.balance));
        }
      }).catch(() => {});

      api.wallet.getTransactions().then(res => {
        if (!isMounted) return;
        const txs = res.data?.transactions || res.data;
        if (res.status && Array.isArray(txs) && txs.length > 0) {
          setTransactions(prev => {
            const mappedTxs: Transaction[] = txs.map((t: any) => ({
              id: t.transaction_id || `t_${t.id}`,
              type: t.transaction_type === 'fund' ? 'deposit' : t.transaction_type === 'order_payout' ? 'earning' : 'payment',
              amount: Number(t.amount) || 0,
              date: t.created_at ? new Date(t.created_at).toLocaleDateString() : 'Recent',
              reference: t.source_ref || t.transaction_id || `REF-${Math.floor(10000 + Math.random() * 90000)}`,
              description: t.description || 'Wallet transaction'
            }));
            const existingIds = new Set(mappedTxs.map(t => t.id));
            const kept = prev.filter(p => !existingIds.has(p.id));
            return [...mappedTxs, ...kept];
          });
        }
      }).catch(() => {});

      // 5. Sync Pay Small Small (PSS) User Plans
      api.pss.myPlans().then(res => {
        if (!isMounted) return;
        const livePlans = res.data?.plans || res.data;
        if (res.status && Array.isArray(livePlans) && livePlans.length > 0) {
          setUserPssPlans(prev => {
            const mapped: UserPssPlan[] = livePlans.map((p: any) => {
              const totAmt = Number(p.total_amount) || 0;
              const paidAmt = Number(p.paid_amount) || 0;
              const depPercent = 20;
              return {
                id: p.pss_id || `pss_${p.id}`,
                productId: p.listing_id,
                productName: p.listing_title || 'Marketplaza Item',
                totalPrice: totAmt,
                depositPercent: depPercent,
                depositAmount: Math.round((totAmt * depPercent) / 100),
                amountPaid: paidAmt,
                totalPaid: paidAmt,
                periodDays: 30,
                paymentPeriodDays: 30,
                startDate: p.created_at ? new Date(p.created_at).toLocaleDateString() : 'Recently',
                status: p.status === 'completed' ? 'completed' : 'active',
                isCheckoutUnlocked: paidAmt >= totAmt && totAmt > 0,
                createdAt: p.created_at ? new Date(p.created_at).getTime() : Date.now()
              };
            });
            const existingIds = new Set(mapped.map(m => m.id));
            const kept = prev.filter(p => !existingIds.has(p.id));
            return [...mapped, ...kept];
          });
        }
      }).catch(() => {});

      // 6. Sync Buyer and Seller Orders History dynamically from backend MySQL database
      refreshOrders();
    }

    // 3. Sync Billboard Campaigns
    api.billboards.active().then(res => {
      if (!isMounted) return;
      const liveBillboards = res.data?.billboards || res.data;
      if (res.status && Array.isArray(liveBillboards) && liveBillboards.length > 0) {
        setBillboardCampaigns(prev => {
          const mapped: BillboardCampaign[] = liveBillboards.map((b: any, idx: number) => ({
            id: b.billboard_id || `bb_${b.id}`,
            userId: b.user_id || 'system',
            userName: b.seller_name || b.title || 'Marketplaza Merchant',
            brandName: b.title || 'Marketplaza',
            type: 'brand',
            headline: b.title,
            tagline: b.description || 'Verified Marketplace Banner',
            creativeUrl: b.banner_url,
            destinationUrl: b.destination_url || '/',
            status: !b.status || b.status === 'active' ? 'active' : 'pending_review',
            durationDays: 7,
            price: Number(b.budget) || 10000,
            orderIndex: idx,
            analytics: {
              impressions: 1250,
              clicks: 84,
              spend: Number(b.budget) || 10000
            },
            createdAt: b.created_at || new Date().toISOString()
          }));
          const existingIds = new Set(mapped.map(m => m.id));
          const kept = prev.filter(p => !existingIds.has(p.id));
          return [...mapped, ...kept];
        });
      }
    }).catch(() => {});

    // 4. Sync Nearby Delivery Logistics Agents
    api.deliveries.getNearbyAgents('Lagos').then(res => {
      if (!isMounted) return;
      const liveAgents = res.data?.agents || res.data;
      if (res.status && Array.isArray(liveAgents) && liveAgents.length > 0) {
        setDeliveryAgents(prev => {
          const mapped: DeliveryAgentAccount[] = liveAgents.map((a: any) => ({
            id: a.agent_id || `agent_${a.id}`,
            name: a.user_name || a.name || 'Verified Rider',
            phone: a.phone || '+234 800 000 0000',
            vehicle: a.vehicle_type || 'Motorcycle',
            vehicleType: a.vehicle_type || 'Motorcycle',
            location: a.coverage_lga ? `${a.coverage_lga}, ${a.coverage_state || 'Lagos'}` : (a.coverage_state || 'Lagos'),
            status: a.status === 'available' ? 'approved' : 'pending',
            verificationStatus: 'approved'
          }));
          const existingIds = new Set(mapped.map(a => a.id));
          const kept = prev.filter(p => !existingIds.has(p.id));
          return [...mapped, ...kept];
        });
      }
    }).catch(() => {});

    // 7. Verify Authenticated User Profile via Token
    if (api.getAuthToken()) {
      api.auth.getUser().then(res => {
        if (!isMounted) return;
        if (res.status && res.data) {
          const u = res.data;
          const uid = u.user_id || u.marketplazaId || u.userId || (typeof u.id === 'string' && u.id.startsWith('MPZ-') ? u.id : '') || authState.user?.id || authState.user?.marketplazaId || '';
          setAuthState(prev => ({
            ...prev,
            isAuthenticated: true,
            user: {
              ...prev.user,
              id: uid || prev.user?.id || '',
              userId: uid || prev.user?.userId || '',
              marketplazaId: uid || prev.user?.marketplazaId || '',
              name: u.name || prev.user?.name || 'User',
              email: u.email || prev.user?.email || '',
              avatar: u.profile_pic_url || u.avatar || prev.user?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name || 'User')}`,
              isVerified: !!u.is_verified,
              totalReferredCount: prev.user?.totalReferredCount || 0,
              referredBy: u.referrer_id || prev.user?.referredBy || '',
              role: u.role || prev.user?.role || 'buyer',
              sellerRole: String(u.role || '').toLowerCase() === 'seller' ? (String(u.seller_role || u.sellerRole || '').toLowerCase() === 'premium' ? 'premium' : 'regular') : (u.sellerRole || u.seller_role || 'none'),
              isSeller: Boolean(String(u.role || '').toLowerCase() === 'seller' || u.seller_role === 'regular' || u.seller_role === 'premium' || u.sellerRole === 'regular' || u.sellerRole === 'premium' || u.has_shop || u.shop_id),
              // Reseller is a monthly membership; the server is the source of truth (no sticky local value)
              isReseller: (u.isReseller !== undefined || u.is_reseller !== undefined)
                ? Boolean(u.isReseller ?? Number(u.is_reseller))
                : Boolean(prev.user?.isReseller),
              resellerExpiresAt: u.reseller_expires_at ?? prev.user?.resellerExpiresAt ?? null,
              phone: u.phone || prev.user?.phone || '',
              location: u.location || prev.user?.location || '',
              state: u.state || prev.user?.state || '',
              local_government_area: u.local_government_area || u.lga || prev.user?.local_government_area || '',
            }
          }));
        }
      }).catch(() => {});
    }

    // 8. Global Telemetry Exception Listeners (filters third-party browser extensions & web3 provider noise)
    const isExtensionOrNoiseError = (msg: string, stack: string, filename?: string): boolean => {
      const combined = `${msg} ${stack} ${filename || ''}`.toLowerCase();
      const noisyPatterns = [
        'chrome-extension',
        'moz-extension',
        'safari-extension',
        'safari-web-extension',
        'the provider is disconnected from all chains',
        'cannot create proxy with a non-object as target or handler',
        'proxyeth',
        'safeinjectedscript',
        'injectedscript',
        'content-script',
        'contentscript',
        'resizeobserver loop',
        'extension context invalidated',
        'cannot redefine property: ethereum',
        'ethereum',
        'solana',
        'metamask',
        'phantom',
        'binance',
        'tronlink',
        'okx',
        'coinbase',
        'walletconnect',
        'bitkeep',
        'trustwallet'
      ];
      return noisyPatterns.some(pattern => combined.includes(pattern));
    };

    const errorHandler = (event: ErrorEvent) => {
      try {
        const msg = event.message || 'Frontend Uncaught Error';
        const stack = event.error?.stack || `${event.filename}:${event.lineno}:${event.colno}`;
        if (isExtensionOrNoiseError(msg, stack, event.filename)) return;

        api.telemetry.reportCrash({
          error_message: msg,
          stack_trace: stack,
          app_version: '2.0.0',
          device_info: typeof navigator !== 'undefined' ? navigator.userAgent : 'browser'
        }).catch(() => {});
      } catch {}
    };

    const rejectionHandler = (event: PromiseRejectionEvent) => {
      try {
        const msg = String(event.reason?.message || event.reason || 'Unhandled Promise Rejection');
        const stack = String(event.reason?.stack || 'Unhandled Promise Rejection');
        if (isExtensionOrNoiseError(msg, stack)) return;

        api.telemetry.reportCrash({
          error_message: msg,
          stack_trace: stack,
          app_version: '2.0.0',
          device_info: typeof navigator !== 'undefined' ? navigator.userAgent : 'browser'
        }).catch(() => {});
      } catch {}
    };

    window.addEventListener('error', errorHandler);
    window.addEventListener('unhandledrejection', rejectionHandler);

    return () => {
      isMounted = false;
      window.removeEventListener('error', errorHandler);
      window.removeEventListener('unhandledrejection', rejectionHandler);
    };
  }, []);

  const handleStartPssPlan = (newPlan: UserPssPlan, openDashboard: boolean = true): boolean => {
    if (!isWalletActive) {
      showToast('Marketplaza Wallet activation (BVN & NIN verification) is required before starting a PSS plan.');
      handleOpenWalletActivation();
      return false;
    }

    const prodName = newPlan.productName || newPlan.product?.name || 'Product';
    const period = newPlan.paymentPeriodDays || newPlan.periodDays || 30;
    const depAmt = newPlan.depositAmount || Math.round((newPlan.totalPrice * (newPlan.depositPercent || 10)) / 100);

    if (walletBalance < depAmt) {
      showToast(`Insufficient Marketplaza Wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Needed: ${currencySymbol}${depAmt.toLocaleString()}. Please top up your wallet.`);
      handleNavigateToWalletDeposit();
      return false;
    }

    // Deduct initial deposit from Marketplaza wallet
    setWalletBalance(prev => Math.max(0, prev - depAmt));
    if (authState.user?.id) {
      setUsers(prev => prev.map(u => u.id === authState.user?.id ? { ...u, walletBalance: Math.max(0, (u.walletBalance || 0) - depAmt) } : u));
      setAuthState(prev => ({
        ...prev,
        user: prev.user ? { ...prev.user, walletBalance: Math.max(0, (prev.user.walletBalance || 0) - depAmt) } : null
      }));
    }

    const planWithPayments: UserPssPlan = {
      ...newPlan,
      payments: newPlan.payments && newPlan.payments.length > 0 ? newPlan.payments : [
        {
          id: `p-${Date.now()}`,
          amount: depAmt,
          date: 'Just Now',
          reference: `PSS-DEP-${Math.floor(100000 + Math.random() * 900000)}`
        }
      ]
    };

    setUserPssPlans(prev => [planWithPayments, ...prev]);

    setTransactions(prev => [
      {
        id: `t-pss-dep-${Date.now()}`,
        type: 'payment',
        amount: depAmt,
        date: 'Just Now',
        reference: `PSS-DEP-${Math.floor(100000 + Math.random() * 900000)}`,
        description: `PSS Initial Deposit (${newPlan.depositPercent || 10}%) for ${prodName} • Marketplaza Wallet Debit`
      },
      ...prev
    ]);
    addNotification({
      id: `n-pss-start-${Date.now()}`,
      title: 'PSS Plan Activated!',
      body: `Your Pay Small Small plan for ${prodName} is active. Deposit of ${currencySymbol}${depAmt.toLocaleString()} debited from your Marketplaza Wallet. Fixed price locked for ${period} days.`,
      type: 'order',
      dedupeKey: `pss_start_${newPlan.id}`
    });
    showToast(`Debited ${currencySymbol}${depAmt.toLocaleString()} from Marketplaza Wallet. PSS Plan activated!`);
    
    // Genuinely wire to backend PSS plan creation
    api.pss.createPlan({
      listing_id: newPlan.productId || '',
      total_amount: newPlan.totalPrice || 0,
      period_days: period,
      deposit_percent: newPlan.depositPercent || 10
    }).catch(() => {});

    if (openDashboard) {
      setIsPssPlansDashboardOpen(true);
    }
    return true;
  };

  const handleMakeInstallmentPayment = (planId: string, amount: number): boolean => {
    if (!isWalletActive) {
      showToast('Marketplaza Wallet activation (BVN & NIN verification) is required before making installment payments.');
      handleOpenWalletActivation();
      return false;
    }

    if (walletBalance < amount) {
      showToast(`Insufficient Marketplaza Wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Needed: ${currencySymbol}${amount.toLocaleString()}. Please top up your wallet.`);
      handleNavigateToWalletDeposit();
      return false;
    }

    // Deduct installment payment from Marketplaza wallet
    setWalletBalance(prev => Math.max(0, prev - amount));
    if (authState.user?.id) {
      setUsers(prev => prev.map(u => u.id === authState.user?.id ? { ...u, walletBalance: Math.max(0, (u.walletBalance || 0) - amount) } : u));
      setAuthState(prev => ({
        ...prev,
        user: prev.user ? { ...prev.user, walletBalance: Math.max(0, (prev.user.walletBalance || 0) - amount) } : null
      }));
    }

    // Genuinely wire to backend PSS installment payment
    api.pss.payInstallment(planId, amount).catch(() => {});

    const newPayment = {
      id: `p-${Date.now()}`,
      amount: amount,
      date: 'Just Now',
      reference: `PSS-INST-${Math.floor(100000 + Math.random() * 900000)}`
    };

    setUserPssPlans(prev => prev.map(p => {
      if (p.id !== planId) return p;
      const currentPaid = p.amountPaid ?? p.totalPaid ?? 0;
      const newPaid = currentPaid + amount;
      const isCompleted = newPaid >= p.totalPrice;
      const existingPayments = p.payments || [];
      return {
        ...p,
        amountPaid: Math.min(newPaid, p.totalPrice),
        totalPaid: Math.min(newPaid, p.totalPrice),
        installmentsPaidCount: (p.installmentsPaidCount || 0) + 1,
        status: p.status || 'active',
        isCheckoutUnlocked: isCompleted ? true : p.isCheckoutUnlocked,
        payments: [newPayment, ...existingPayments],
        updatedAt: Date.now()
      };
    }));

    const targetPlan = userPssPlans.find(p => p.id === planId);
    const planName = targetPlan ? (targetPlan.productName || targetPlan.product?.name || 'Product') : 'Product';

    setTransactions(prev => [
      {
        id: `t-pss-pay-${Date.now()}`,
        type: 'payment',
        amount: amount,
        date: 'Just Now',
        reference: `PSS-INST-${Math.floor(100000 + Math.random() * 900000)}`,
        description: `PSS Installment Payment for ${planName} • Marketplaza Wallet Debit`
      },
      ...prev
    ]);

    addNotification({
      id: `n-pss-pay-${Date.now()}`,
      title: 'Installment Payment Received',
      body: `Successfully debited ${currencySymbol}${amount.toLocaleString()} from your Marketplaza Wallet towards ${planName}.`,
      type: 'order',
      dedupeKey: `pss_inst_${Date.now()}`
    });
    showToast(`Debited ${currencySymbol}${amount.toLocaleString()} from Marketplaza Wallet for ${planName}!`);
    return true;
  };

  const handleProceedToDeliveryCheckout = (plan: UserPssPlan) => {
    const paid = plan.amountPaid ?? plan.totalPaid ?? 0;
    const total = plan.totalPrice || 1;
    const is100Percent = paid >= total;
    
    if (!is100Percent) {
      showToast('PSS orders cannot proceed to delivery checkout until payments are 100% cleared.');
      return;
    }

    const baseProd = products.find(p => p.id === plan.productId);
    const pssProductPrice = plan.totalPrice || baseProd?.pssPrice || baseProd?.price || 0;
    const deliveryCheckoutProduct: Product = {
      id: plan.productId,
      name: `${plan.productName || baseProd?.name || 'PSS Item'} (PSS 100% Cleared)`,
      price: pssProductPrice, // Real product price paid into escrow via PSS installments
      pssPrice: pssProductPrice, // Preserve original PSS product price for transparent checkout breakdown
      image: plan.productImage || baseProd?.image || '',
      description: '100% Fully Paid via Pay Small Small (PSS) • Ready for Delivery Dispatch',
      category: baseProd?.category || 'General',
      sellerName: plan.sellerName || baseProd?.sellerName || 'Market Seller',
      sellerId: plan.sellerId || baseProd?.sellerId || 'seller-1',
      stock: 10,
      productType: 'pss',
      isPss: true,
      marketId: baseProd?.marketId || 'market-1',
      marketName: baseProd?.marketName || 'Marketplaza',
      unitsSold: 50,
      isVerified: true
    };

    setCart([{ 
      product: deliveryCheckoutProduct, 
      quantity: 1,
      isPssCleared: true,
      pssClearedPrice: pssProductPrice,
      pssPlanId: plan.id
    }]);
    setCheckoutActive(true);
    setIsPssPlansDashboardOpen(false);
    showToast('Plan 100% cleared! Confirm your delivery address to dispatch order.');
  };

  // Multi-Page URL Routing, Deep-Linking & Resell/Referral Parser
  // Standardized Routes:
  // - Direct Product: /product/[PRODUCT-ID]
  // - Resell & Earn:   /r/[RESELLER-USER-ID]/[PRODUCT-ID]
  // - Referral:        /ref/[USER-ID]
  // - Tabs:            /markets, /services, /requests, /sell, /wallet, /profile, /cart, /admin
  useEffect(() => {
    let isCancelled = false;

    const handleUrlRoute = async () => {
      try {
        const pathname = window.location.pathname;
        const hash = window.location.hash;
        const search = window.location.search;
        const searchParams = new URLSearchParams(search);

        // 1. Resell & Earn route check: /r/[RESELLER-ID]/[PRODUCT-ID]
        let matchedResellerId: string | null = null;
        let matchedProductId: string | null = null;

        const pathMatch = pathname.match(/\/r\/([^\/\?#]+)\/([^\/\?#]+)/);
        const hashMatch = hash.match(/#\/?r\/([^\/\?#]+)\/([^\/\?#]+)/);

        if (pathMatch) {
          matchedResellerId = decodeURIComponent(pathMatch[1]);
          matchedProductId = decodeURIComponent(pathMatch[2]);
        } else if (hashMatch) {
          matchedResellerId = decodeURIComponent(hashMatch[1]);
          matchedProductId = decodeURIComponent(hashMatch[2]);
        } else if (search) {
          const rParam = searchParams.get('r') || searchParams.get('reseller') || searchParams.get('resellerId');
          const pParam = searchParams.get('p') || searchParams.get('product') || searchParams.get('productId');
          if (rParam && pParam) {
            matchedResellerId = rParam;
            matchedProductId = pParam;
          }
        }

        if (matchedResellerId && matchedProductId) {
          const prodId = matchedProductId;
          const resId = matchedResellerId;
          let targetProduct = products.find(p => p.id === prodId);

          if (!targetProduct) {
            try {
              const liveProd = await fetchListingById(prodId);
              if (liveProd && !isCancelled) {
                targetProduct = liveProd;
                setProducts(prev => prev.some(p => p.id === liveProd.id) ? prev : [liveProd, ...prev]);
              }
            } catch (err) {
              console.error('Error fetching live reseller product:', err);
            }
          }

          if (targetProduct && !isCancelled) {
            const matchingUser = users.find(u => u.id === resId || (u as any).marketplazaId === resId);
            const resellerDisplayName = matchingUser?.name || 
              (resId === authState.user?.marketplazaId || resId === authState.user?.id ? (authState.user?.name || 'Authorized Reseller') : `Reseller (${resId})`);

            if (targetProduct.allowResellers !== false) {
              // Key by the real listing id: the link carries a slug, but checkout looks referrals up by id
              const listingKey = targetProduct.id;
              setResellerReferrals(prev => ({
                ...prev,
                [listingKey]: {
                  resellerId: resId,
                  resellerName: resellerDisplayName,
                  at: Date.now()
                }
              }));
              api.resellers?.trackClick?.(listingKey, resId).catch(() => {});
              setSelectedProduct(targetProduct);
              setCurrentTab('home');
              showToast(`Viewing ${targetProduct.name} via Resell & Earn link from ${resellerDisplayName}`);
            } else {
              setSelectedProduct(targetProduct);
              setCurrentTab('home');
            }
          }
          return;
        }

        // 2. Direct Product URL Route check: /product/:slugOrId, /products/:slugOrId, or /p/:slugOrId
        const productRouteMatch = pathname.match(/^\/(?:product|products|p)\/([^\/\?#]+)/i) || 
                                  hash.match(/^#\/?(?:product|products|p)\/([^\/\?#]+)/i);
        if (productRouteMatch) {
          const param = decodeURIComponent(productRouteMatch[1]);
          let targetProduct = matchProductBySlugOrId(products, param);
          if (!targetProduct) {
            try {
              // Direct parameter lookup in backend (supports both listing_id and SEO slug)
              let liveProd = await fetchListingById(param);
              // Fallback: extract trailing ID if formatted as slug--id
              if (!liveProd && param.includes('--')) {
                const trailingId = param.substring(param.lastIndexOf('--') + 2);
                liveProd = await fetchListingById(trailingId);
              }
              if (liveProd && !isCancelled) {
                targetProduct = liveProd;
                setProducts(prev => prev.some(p => p.id === liveProd.id) ? prev : [liveProd, ...prev]);
              }
            } catch (err) {
              console.error('Error fetching direct product route:', err);
            }
          }

          if (targetProduct && !isCancelled) {
            setSelectedProduct(targetProduct);
          }
          return;
        }

        // 3. Standard referral links: /ref/[USER-ID] or ?ref=[USER-ID] or ?referrer=[USER-ID]
        const refQueryParam = searchParams.get('ref') || searchParams.get('referrer');
        const refMatch = pathname.match(/\/ref\/([^\/\?#]+)/) || hash.match(/#\/?ref\/([^\/\?#]+)/);
        const resolvedRefCode = refMatch ? decodeURIComponent(refMatch[1]) : (refQueryParam ? decodeURIComponent(refQueryParam) : null);
        if (resolvedRefCode) {
          try {
            localStorage.setItem('marketplaza_referral_code', resolvedRefCode);
          } catch {}
          const matchingUser = users.find(u => u.id === resolvedRefCode || (u as any).marketplazaId === resolvedRefCode);
          const referrerName = matchingUser?.name || resolvedRefCode;
          showToast(`Welcome to Marketplaza! Referred by ${referrerName}`);
          if (!authState.isAuthenticated) {
            setShowAuthModal(true);
          }
        }

        // 3b. Shop & Catalog Deep Links: ?shop=..., ?seller=..., ?store=..., ?catalog=..., /shop/..., /catalog/...
        const shopParam = searchParams.get('shop') || searchParams.get('seller') || searchParams.get('store');
        const catalogParam = searchParams.get('catalog');
        const shopRouteMatch = pathname.match(/^\/(?:shop|store)\/([^\/\?#]+)/i) || 
                               hash.match(/^#\/?(?:shop|store)\/([^\/\?#]+)/i);
        const catalogRouteMatch = pathname.match(/^\/catalog\/([^\/\?#]+)/i) || 
                                 hash.match(/^#\/?catalog\/([^\/\?#]+)/i);

        const targetShopKey = shopParam || (shopRouteMatch ? decodeURIComponent(shopRouteMatch[1]) : null) ||
                              catalogParam || (catalogRouteMatch ? decodeURIComponent(catalogRouteMatch[1]) : null);

        if (targetShopKey && !isCancelled) {
          const lowerKey = targetShopKey.toLowerCase();
          const matchedMerchant = users.find(u => 
            u.id === targetShopKey || 
            (u as any).marketplazaId === targetShopKey ||
            u.name.toLowerCase() === lowerKey
          );

          let resolvedSellerName = matchedMerchant?.name;
          if (!resolvedSellerName) {
            const prod = products.find(p => 
              (p.sellerId && p.sellerId === targetShopKey) ||
              (p.sellerName && p.sellerName.toLowerCase() === lowerKey)
            );
            if (prod) {
              resolvedSellerName = prod.sellerName;
            }
          }

          // Unknown keys (shop_id, slug, user_id not yet loaded) are resolved by shops/publicProfile;
          // never display the raw key as the shop name.
          handleOpenPublicProfile({
            name: resolvedSellerName || '',
            id: matchedMerchant?.id || targetShopKey,
            marketplazaId: (matchedMerchant as any)?.marketplazaId || '',
            sellerRole: matchedMerchant?.sellerRole,
            isBusinessVerified: Boolean(matchedMerchant?.isBusinessVerified)
          });
          return;
        }

        // 4. Multi-Page URL Tab Synchronization
        // When not on a product detail route, close any open product modal
        if (!isCancelled) {
          setSelectedProduct(null);

          const cleanPath = pathname.replace(/\/+$/, '').toLowerCase() || '/';
          const cleanHash = hash.replace(/\/+$/, '').toLowerCase();

          if (cleanPath === '/markets' || cleanPath === '/market' || cleanHash === '#markets') {
            setCurrentTab('markets');
            setShowCartOverlay(false);
          } else if (cleanPath === '/services' || cleanPath === '/artisans' || cleanHash === '#services') {
            setCurrentTab('services');
            setShowCartOverlay(false);
          } else if (cleanPath === '/orders' || cleanPath === '/order' || cleanHash === '#orders' || cleanHash === '#order') {
            setCurrentTab('orders');
            setShowCartOverlay(false);
          } else if (cleanPath === '/requests' || cleanPath === '/demands' || cleanHash === '#requests' || cleanHash === '#demands') {
            setCurrentTab('requests');
            setShowCartOverlay(false);
          } else if (cleanPath === '/sell' || cleanPath === '/store' || cleanHash === '#sell') {
            setCurrentTab('sell');
            setShowCartOverlay(false);
          } else if (cleanPath === '/wallet' || cleanHash === '#wallet') {
            setCurrentTab('wallet');
            setShowCartOverlay(false);
          } else if (cleanPath === '/profile' || cleanPath === '/profile/edit' || cleanPath === '/edit-profile' || cleanPath === '/account' || cleanHash === '#profile' || cleanHash === '#edit-profile') {
            setCurrentTab('profile');
            setShowCartOverlay(false);
          } else if (cleanPath === '/cart' || cleanHash === '#cart') {
            setShowCartOverlay(true);
          } else if (cleanPath === '/chats' || cleanPath.startsWith('/chats') || cleanPath === '/messages' || cleanHash === '#chats') {
            setShowConversationsModal(true);
            setShowCartOverlay(false);
          } else if (cleanPath === '/admin' || cleanHash === '#admin') {
            window.location.href = '/admin/';
          } else if (cleanPath === '/' || cleanPath === '/home' || cleanPath === '/explore' || cleanHash === '#home') {
            setCurrentTab('home');
            setShowCartOverlay(false);
          }
        }
      } catch (err) {
        console.error('Error parsing route URL:', err);
      }
    };

    handleUrlRoute();
    window.addEventListener('popstate', handleUrlRoute);
    window.addEventListener('hashchange', handleUrlRoute);
    return () => {
      isCancelled = true;
      window.removeEventListener('popstate', handleUrlRoute);
      window.removeEventListener('hashchange', handleUrlRoute);
    };
  }, [products, users, authState.user]);

  const handleToggleUserStatus = (userId: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const nextStatus = u.status === 'active' ? 'suspended' : 'active';
        showToast(`Account for ${u.name} is now ${nextStatus}`);
        return { ...u, status: nextStatus };
      }
      return u;
    }));
  };

  const handleUpdateDeliveryAgentStatus = (agentId: string, status: 'approved' | 'rejected' | 'suspended') => {
    let agentName = '';
    setDeliveryAgents(prev => prev.map(a => {
      if (a.id === agentId) {
        agentName = a.name;
        showToast(`Delivery partner ${a.name} status updated to ${status}`);
        return { 
          ...a, 
          status,
          verificationStatus: status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : a.verificationStatus,
          approvalDate: status === 'approved' ? (a.approvalDate || 'Jul 23, 2026') : a.approvalDate
        };
      }
      return a;
    }));

    // CRITICAL: Always sync authState.user.deliveryRole so user profile shows Approved badge & active status
    setAuthState(prev => {
      if (prev.user) {
        const nextRole = status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'none';
        return {
          ...prev,
          user: {
            ...prev.user,
            deliveryRole: nextRole
          }
        };
      }
      return prev;
    });

    addNotification({
      id: `n-delivery-admin-update-${Date.now()}`,
      title: status === 'approved' ? 'Delivery Partner Profile Approved!' : 'Delivery Application Status Updated',
      body: status === 'approved' 
        ? `Congratulations! Your delivery partner application & identity verification documents have been approved by Admin. Your profile is now active in the directory.`
        : `Your delivery partner application status was updated to ${status} by administration.`,
      dedupeKey: `delivery_status_${status}`
    });
  };

  const handleAddMarket = (newMarket: Market) => {
    setMarkets(prev => [newMarket, ...prev]);
    showToast(`Market "${newMarket.name}" added successfully`);
  };

  const handleEditMarket = (updatedMarket: Market) => {
    setMarkets(prev => prev.map(m => m.id === updatedMarket.id ? updatedMarket : m));
    showToast(`Market "${updatedMarket.name}" updated`);
  };

  const handleRemoveMarket = (marketId: string) => {
    setMarkets(prev => prev.filter(m => m.id !== marketId));
    showToast(`Market removed`);
  };

  // Seller Location Management State (States & LGAs)
  const [sellerLocations, setSellerLocations] = useState<StateLgaOption[]>(() => {
    try {
      const saved = localStorage.getItem('marketplaza_seller_locations');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      // fallback
    }
    return NIGERIAN_STATES_AND_LGAS;
  });

  const handleAddLocation = (stateName: string, lgaName: string) => {
    const trimmedState = stateName.trim();
    const trimmedLga = lgaName.trim();
    if (!trimmedState) return;

    setSellerLocations(prev => {
      let updated: StateLgaOption[];
      const existingIdx = prev.findIndex(item => item.state.toLowerCase() === trimmedState.toLowerCase());

      if (existingIdx >= 0) {
        const existingState = prev[existingIdx];
        const lgaList = [...existingState.lgas];
        if (trimmedLga && !lgaList.some(l => l.toLowerCase() === trimmedLga.toLowerCase())) {
          lgaList.push(trimmedLga);
        }
        updated = prev.map((item, idx) => idx === existingIdx ? { ...item, lgas: lgaList } : item);
      } else {
        const newEntry: StateLgaOption = {
          state: trimmedState,
          lgas: trimmedLga ? [trimmedLga] : []
        };
        updated = [newEntry, ...prev];
      }

      try {
        localStorage.setItem('marketplaza_seller_locations', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    if (trimmedLga) {
      showToast(`Location "${trimmedLga}, ${trimmedState}" added successfully`);
    } else {
      showToast(`State "${trimmedState}" added successfully`);
    }
  };

  const handleRemoveLocation = (stateName: string, lgaName?: string) => {
    setSellerLocations(prev => {
      let updated: StateLgaOption[];
      if (lgaName) {
        updated = prev.map(item => {
          if (item.state.toLowerCase() === stateName.toLowerCase()) {
            return {
              ...item,
              lgas: item.lgas.filter(l => l.toLowerCase() !== lgaName.toLowerCase())
            };
          }
          return item;
        });
        showToast(`LGA "${lgaName}" removed from ${stateName}`);
      } else {
        updated = prev.filter(item => item.state.toLowerCase() !== stateName.toLowerCase());
        showToast(`State "${stateName}" removed`);
      }
      try {
        localStorage.setItem('marketplaza_seller_locations', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
  };

  // Product Category Management State
  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('marketplaza_categories');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const clean = parsed.filter(
            (c: string) =>
              c &&
              !c.includes('GIGS') &&
              !c.includes('SERVICES') &&
              !c.includes('PRODUCTS (') &&
              !c.includes('Hustle') &&
              !c.includes('Skilled')
          );
          if (clean.filter((c: string) => c !== 'All' && c !== 'Other').length >= 3) return clean;
        }
      }
    } catch (e) {
      // fallback
    }
    return CATEGORIES;
  });

  const handleAddCategory = (categoryName: string) => {
    const trimmed = categoryName.trim();
    if (!trimmed) return;
    
    // Optimistically update local state
    setCategories(prev => {
      if (prev.some(c => c.toLowerCase() === trimmed.toLowerCase())) {
        showToast(`Category "${trimmed}" already exists`);
        return prev;
      }
      const updated = [...prev, trimmed];
      try {
        localStorage.setItem('marketplaza_categories', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    // Persist to backend database
    api.admin.addCategory({ name: trimmed, parent_id: 'PRODUCTS' })
      .then(res => {
        if (res.status) {
          showToast(`Category "${trimmed}" added and saved to database`);
        } else {
          showToast(`Saved locally: ${res.message || 'database synced'}`);
        }
      })
      .catch(() => {
        showToast(`Category "${trimmed}" added locally`);
      });
  };

  const handleRemoveCategory = (categoryName: string) => {
    if (categoryName.toLowerCase() === 'all') {
      showToast('Cannot remove default "All" category');
      return;
    }
    
    setCategories(prev => {
      const updated = prev.filter(c => c.toLowerCase() !== categoryName.toLowerCase());
      try {
        localStorage.setItem('marketplaza_categories', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    api.admin.deleteCategory({ name: categoryName })
      .then(res => {
        if (res.status) {
          showToast(`Category "${categoryName}" removed from database`);
        } else {
          showToast(`Category "${categoryName}" removed locally`);
        }
      })
      .catch(() => {
        showToast(`Category "${categoryName}" removed`);
      });
  };

  const handleUpdateOrderStatus = async (
    orderId: string, 
    status: Order['status'], 
    details?: { 
      disputeReason?: string; 
      disputeDescription?: string; 
      disputeImage?: string;
      disputeResolution?: 'keep_product' | 'refund';
      cancelReason?: string;
    }
  ) => {
    const targetOrder = orders.find(o => o.id === orderId);
    if (!targetOrder) return;

    if (status === 'accepted' || status === 'processing' || status === 'delivered' || status === 'rejected' || status === 'cancelled') {
      const currentUserId = authState.user?.id || authState.user?.userId || authState.user?.marketplazaId;
      const sellerId = targetOrder.sellerId;
      if ((sellerId && currentUserId === sellerId) || targetOrder.isSellerOrder) {
        // accepted -> accepted, shipped/in transit -> in_delivery (both used to be sent as 'processing',
        // which made an accepted order reappear as "In Transit" after every refresh)
        const backendStatus = status === 'accepted'
          ? 'accepted'
          : status === 'processing'
            ? 'in_delivery'
            : status === 'delivered'
              ? 'delivered'
              : 'cancelled';
        try {
          const response = await api.orders.updateStatus(orderId, backendStatus);
          if (!response.status) throw new Error(response.message || 'Order status could not be updated.');
          if (backendStatus === 'cancelled' && targetOrder.paymentMethod === 'wallet') {
            const wallet = await api.wallet.getWallet();
            if (wallet.status && wallet.data?.balance !== undefined) setWalletBalance(Number(wallet.data.balance) || 0);
          }
        } catch (error: any) {
          showToast(error?.message || 'Order status could not be updated. Please retry.');
          return;
        }
      }
    }

    const isAlreadyCompleted = targetOrder.status === 'completed' || (targetOrder.status === 'dispute_resolved' && targetOrder.disputeResolution !== 'refund');
    const isBecomingCompleted = status === 'completed' || (status === 'dispute_resolved' && details?.disputeResolution !== 'refund');
    const isAlreadyCancelledRejectedRefund = targetOrder.status === 'cancelled' || targetOrder.status === 'rejected' || (targetOrder.status === 'dispute_resolved' && targetOrder.disputeResolution === 'refund');
    const isBecomingCancelledRejectedRefund = status === 'cancelled' || status === 'rejected' || (status === 'dispute_resolved' && details?.disputeResolution === 'refund');

    // Handle stock and sales count outside setOrders to prevent double triggers
    if (isBecomingCompleted && !isAlreadyCompleted) {
      setProducts(currProducts => currProducts.map(p => {
        const orderItem = targetOrder.products.find(item => item.product.id === p.id);
        if (orderItem) {
          return {
            ...p,
            unitsSold: (p.unitsSold || 0) + (orderItem.quantity || 1)
          };
        }
        return p;
      }));
    }

    if (isBecomingCancelledRejectedRefund && !isAlreadyCancelledRejectedRefund) {
      setProducts(currProducts => currProducts.map(p => {
        const orderItem = targetOrder.products.find(item => item.product.id === p.id);
        if (orderItem) {
          return {
            ...p,
            stock: (p.stock !== undefined ? p.stock : 35) + (orderItem.quantity || 1)
          };
        }
        return p;
      }));
    }

    setOrders(prev => prev.map(o => {
      if (o.id === orderId) {
        let commStatus = o.commissionStatus;
        let isCommissionsCredited = o.commissionsCredited;

        if (isBecomingCompleted) {
          isCommissionsCredited = true;
          if (o.commissionAmount) {
            commStatus = 'released';
          }
        } else if (isBecomingCancelledRejectedRefund) {
          if (o.commissionAmount) {
            commStatus = 'cancelled';
          }
        }

        const orderSubtotalCalc = o.products.reduce((acc, item) => {
          const p = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
          return acc + (p * item.quantity);
        }, 0);

        // Sync seller sub-orders with master order status transitions
        let updatedSubOrders = o.sellerSubOrders;
        if (updatedSubOrders && updatedSubOrders.length > 0) {
          if (isBecomingCompleted) {
            updatedSubOrders = updatedSubOrders.map(s => (
              s.escrowStatus !== 'refunded_to_buyer' ? {
                ...s,
                escrowStatus: 'released_to_seller' as const,
                fulfillmentStatus: 'delivered' as const,
                releaseStatus: 'released' as const
              } : s
            ));
          } else if (status === 'processing') {
            updatedSubOrders = updatedSubOrders.map(s => (
              s.fulfillmentStatus === 'pending' ? {
                ...s,
                fulfillmentStatus: 'dispatched' as const
              } : s
            ));
          } else if (isBecomingCancelledRejectedRefund) {
            updatedSubOrders = updatedSubOrders.map(s => (
              s.escrowStatus === 'locked' ? {
                ...s,
                escrowStatus: 'refunded_to_buyer' as const
              } : s
            ));
          }
        }

        // Sync courier delivery transaction
        let updatedDeliveryTx = o.deliveryTransaction;
        if (updatedDeliveryTx) {
          if (isBecomingCompleted) {
            updatedDeliveryTx = {
              ...updatedDeliveryTx,
              deliveryStatus: 'delivered',
              releaseStatus: 'released',
              creditedToAgentWallet: true
            };
          } else if (status === 'processing') {
            updatedDeliveryTx = {
              ...updatedDeliveryTx,
              deliveryStatus: 'dispatched'
            };
          }
        }

        return { 
          ...o, 
          status, 
          ...details, 
          acceptedAt: status === 'accepted' ? (o.acceptedAt || Date.now()) : o.acceptedAt,
          escrowReleasedAt: isBecomingCompleted ? (o.escrowReleasedAt || Date.now()) : o.escrowReleasedAt,
          commissionStatus: commStatus, 
          commissionsCredited: isCommissionsCredited,
          sellerSubOrders: updatedSubOrders,
          deliveryTransaction: updatedDeliveryTx
        };
      }
      return o;
    }));

    // Escrow release is requested by the buyer's confirmation handler in OrdersTab.
    if ((details as any)?.pickupOtp) {
      api.orders.verifyPickupOtp(orderId, (details as any).pickupOtp).catch(() => {});
    }
    if (status === 'disputed' || details?.disputeReason) {
      api.post('/disputes/raiseDispute', {
        order_id: orderId,
        reason_category: 'other',
        description: details?.disputeDescription || details?.disputeReason || 'Customer raised dispute'
      }).catch(() => {});
    }

    if (status === 'accepted') {
      addNotification({
        id: `n-acc-${Date.now()}`,
        title: 'Order Accepted!',
        body: `The seller has accepted your order ${orderId} and is preparing delivery.`,
        type: 'order',
        dedupeKey: `order_acc_${orderId}`
      });
    } else if (status === 'rejected') {
      const targetOrder = orders.find(o => o.id === orderId);
      const refundAmount = targetOrder ? targetOrder.total : 20500;

      addNotification({
        id: `n-rej-${Date.now()}`,
        title: 'Order Rejected',
        body: `The seller has rejected your order ${orderId}. Your escrow payment has been fully refunded to your wallet.`,
        type: 'order',
        dedupeKey: `order_rej_${orderId}`
      });

    } else if (status === 'cancelled') {
      const targetOrder = orders.find(o => o.id === orderId);
      const refundAmount = targetOrder ? targetOrder.total : 0;

      if (refundAmount > 0) {
        addNotification({
          id: `n-canc-${Date.now()}`,
          title: 'Order Cancelled & Refunded',
          body: `Order ${orderId} has been cancelled. Your escrow payment of ${currencySymbol}${refundAmount.toLocaleString()} has been fully refunded to your wallet.`,
          type: 'order',
          dedupeKey: `order_canc_${orderId}`
        });

        if (authState.user?.id === targetOrder?.userId) {
          api.wallet.getWallet().then(res => {
            if (res.status && res.data?.balance !== undefined) setWalletBalance(Number(res.data.balance) || 0);
          }).catch(() => {});
        }
      }
      if (details?.cancelReason?.toLowerCase().includes('automated refund')) {
        api.wallet.getWallet().then(res => {
          if (res.status && res.data?.balance !== undefined) setWalletBalance(Number(res.data.balance) || 0);
        }).catch(() => {});
      }
    } else if (status === 'completed') {
      const [walletResult, transactionResult] = await Promise.allSettled([
        api.wallet.getWallet(),
        api.wallet.getTransactions()
      ]);
      if (walletResult.status === 'fulfilled' && walletResult.value?.status) {
        const wallet = walletResult.value.data;
        if (wallet?.balance !== undefined) setWalletBalance(Number(wallet.balance) || 0);
      }
      if (transactionResult.status === 'fulfilled' && transactionResult.value?.status) {
        const rows = transactionResult.value.data?.transactions || transactionResult.value.data;
        if (Array.isArray(rows)) setTransactions(rows.map((tx: any) => ({
          id: String(tx.transaction_id || tx.id),
          type: tx.transaction_type === 'fund' ? 'deposit' : tx.transaction_type === 'order_payout' ? 'earning' : 'payment',
          amount: Number(tx.amount) || 0,
          date: tx.created_at ? new Date(tx.created_at).toLocaleDateString() : 'Recent',
          reference: tx.source_ref || tx.transaction_id || '',
          description: tx.description || 'Wallet transaction'
        })));
      }
    } else if (status === 'dispute_resolved') {
      const targetOrder = orders.find(o => o.id === orderId);
      const isRefund = details?.disputeResolution === 'refund';

      if (isRefund) {
        const targetDeliveryFee = targetOrder ? (targetOrder.deliveryFee || 0) : 0;
        const productsPriceTotal = targetOrder ? targetOrder.products.reduce((acc, item) => {
          const itemPrice = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
          return acc + (itemPrice * item.quantity);
        }, 0) : 20500;
        const targetOrderTotal = targetOrder ? Math.max(targetOrder.total, productsPriceTotal + targetDeliveryFee) : 20500;

        // Product price is refunded to buyer, delivery fee is released to seller
        const buyerRefundAmount = Math.max(0, targetOrderTotal - targetDeliveryFee);
        const sellerDeliveryPayout = targetDeliveryFee;

        // Release delivery fee to seller if present
        if (sellerDeliveryPayout > 0) {
          setWalletBalance(prev => prev + sellerDeliveryPayout);
          setTransactions(prev => [
            {
              id: `t-del-reimb-${Date.now()}`,
              type: 'earning',
              amount: sellerDeliveryPayout,
              date: 'Just Now',
              reference: `REF-${Math.floor(10000 + Math.random() * 90000)}`,
              description: `Delivery Fee Released: Order ${orderId} dispute resolved (Delivery Fee credited to seller)`
            },
            ...prev
          ]);
        }

        // Refund product price to buyer
        if (buyerRefundAmount > 0) {
          setWalletBalance(prev => prev + buyerRefundAmount);
          setTransactions(prev => [
            {
              id: `t-ref-disp-${Date.now()}`,
              type: 'deposit',
              amount: buyerRefundAmount,
              date: 'Just Now',
              reference: `REF-${Math.floor(10000 + Math.random() * 90000)}`,
              description: targetDeliveryFee > 0
                ? `Dispute Product Refund for Order ${orderId} (${currencySymbol}${buyerRefundAmount.toLocaleString()} product price refunded to buyer, ${currencySymbol}${sellerDeliveryPayout.toLocaleString()} delivery fee released to seller)`
                : `Dispute Full Refund for Order ${orderId} (${currencySymbol}${buyerRefundAmount.toLocaleString()})`
            },
            ...prev
          ]);
        }

        addNotification({
          id: `n-disp-res-${Date.now()}`,
          title: 'Dispute Resolved',
          body: targetDeliveryFee > 0
            ? `Dispute resolved! Product price refund of ${currencySymbol}${buyerRefundAmount.toLocaleString()} credited to buyer. Delivery fee of ${currencySymbol}${sellerDeliveryPayout.toLocaleString()} released to seller.`
            : `Dispute resolved! Full refund of ${currencySymbol}${buyerRefundAmount.toLocaleString()} credited to your wallet.`,
          type: 'order',
          dedupeKey: `order_disp_${orderId}`
        });
      } else {
        if (targetOrder) {
          const targetDeliveryFee = targetOrder.deliveryFee || 0;
          const resellerCommission = targetOrder.commissionAmount || 0;

          const pssPaidAmount = targetOrder.pssAmountPaid || 0;
          const rawProductsPriceTotal = targetOrder.products.reduce((acc, item) => {
            const itemPrice = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
            return acc + (itemPrice * item.quantity);
          }, 0);
          const productsPriceTotal = Math.max(rawProductsPriceTotal, pssPaidAmount);

          const isPssOrder = targetOrder.isPssOrder || pssPaidAmount > 0 || targetOrder.products.some(item => 
            item.isPssCleared || item.product.name.includes('(PSS 100% Cleared)')
          );

          const effectiveTotal = Math.max(
            targetOrder.total || 0,
            productsPriceTotal + (targetOrder.deliveryFeePaidBy === 'buyer' ? targetDeliveryFee : 0),
            pssPaidAmount + (targetOrder.checkoutAmountPaid ?? (targetOrder.deliveryFeePaidBy === 'buyer' ? targetDeliveryFee : 0))
          );

          const productTotal = Math.max(
            productsPriceTotal,
            pssPaidAmount,
            Math.max(0, effectiveTotal - targetDeliveryFee)
          );

          const platformFee = productTotal * 0.02;
          const sellerProductEarnings = Math.max(0, productTotal - platformFee - resellerCommission);
          const sellerDeliveryEarnings = targetDeliveryFee;
          const totalSellerPayout = sellerProductEarnings + sellerDeliveryEarnings;

          setWalletBalance(prev => prev + totalSellerPayout);
          if (authState.user) {
            setAuthState(prev => ({
              ...prev,
              user: prev.user ? { ...prev.user, walletBalance: (prev.user.walletBalance || 0) + totalSellerPayout } : null
            }));
          }
          const sellerId = targetOrder.products[0]?.product?.sellerId;
          if (sellerId) {
            setUsers(prev => prev.map(u => u.id === sellerId ? { ...u, walletBalance: (u.walletBalance || 0) + totalSellerPayout } : u));
          }

          setTransactions(prev => [
            {
              id: `t-sell-disp-${Date.now()}`,
              type: 'deposit',
              amount: totalSellerPayout,
              date: 'Just Now',
              reference: `REF-${Math.floor(10000 + Math.random() * 90000)}`,
              description: targetDeliveryFee > 0
                ? (resellerCommission > 0
                  ? `Escrow Released Payment (Dispute Resolved)${isPssOrder ? ' [PSS Cleared]' : ''}: Order ${orderId} (Product: ${currencySymbol}${productTotal.toLocaleString()} - 2% Platform Fee: ${currencySymbol}${platformFee.toLocaleString()} - Reseller Commission: ${currencySymbol}${resellerCommission.toLocaleString()} + Delivery: ${currencySymbol}${targetDeliveryFee.toLocaleString()})`
                  : `Escrow Released Payment (Dispute Resolved)${isPssOrder ? ' [PSS Cleared]' : ''}: Order ${orderId} (Product: ${currencySymbol}${productTotal.toLocaleString()} - 2% Fee: ${currencySymbol}${platformFee.toLocaleString()} + Delivery: ${currencySymbol}${targetDeliveryFee.toLocaleString()})`)
                : (resellerCommission > 0
                  ? `Escrow Released Payment (Dispute Resolved)${isPssOrder ? ' [PSS Cleared]' : ''}: Order ${orderId} (Product: ${currencySymbol}${productTotal.toLocaleString()} - 2% Platform Fee: ${currencySymbol}${platformFee.toLocaleString()} - Reseller Commission: ${currencySymbol}${resellerCommission.toLocaleString()})`
                  : `Escrow Released Payment (Dispute Resolved)${isPssOrder ? ' [PSS Cleared]' : ''}: Order ${orderId} (Product: ${currencySymbol}${productTotal.toLocaleString()} - 2% Platform Fee: ${currencySymbol}${platformFee.toLocaleString()})`)
            },
            ...prev
          ]);

          addNotification({
            id: `n-disp-res-${Date.now()}`,
            title: 'Dispute Resolved',
            body: resellerCommission > 0
              ? `Your dispute for order ${orderId} was resolved in favor of the seller. Payment of ${currencySymbol}${totalSellerPayout.toLocaleString()} (after 2% Platform Fee & ${currencySymbol}${resellerCommission.toLocaleString()} Reseller Commission) was released to the seller.`
              : `Your dispute for order ${orderId} was resolved in favor of the seller. Payment of ${currencySymbol}${totalSellerPayout.toLocaleString()} was released to the seller.`,
            type: 'order',
            dedupeKey: `order_disp_${orderId}`
          });

          showToast(`Escrow released! ${currencySymbol}${totalSellerPayout.toLocaleString()} added to Seller Wallet for Order #${orderId}.`);
        }
      }
    }
  };

  const handleAddReview = async (productId: string, rating: number, text: string, orderId: string, vendorRating?: number) => {
    try {
      const productResult = await api.reviews.rateProduct({ order_id: orderId, rating, review: text });
      if (!productResult.status) throw new Error(productResult.message || 'Review could not be saved.');
      if (vendorRating && vendorRating >= 1) {
        const vendorResult = await api.reviews.rateVendor({ order_id: orderId, rating: vendorRating, review: text });
        if (!vendorResult.status) throw new Error(vendorResult.message || 'Vendor rating could not be saved.');
      }
    } catch (error: any) {
      showToast(error?.message || 'Review could not be saved. Please try again.');
      return;
    }

    const newReview: ProductReview = {
      id: `rev-${Date.now()}`,
      productId,
      buyerName: authState.user?.name || 'Verified Buyer',
      rating,
      text,
      date: 'Today'
    };
    setReviews(prev => [newReview, ...prev]);
    setReviewedOrderIds(prev => [...prev, orderId]);
    showToast('Thank you! Your verified review has been published.');

  };

  // 4. Auxiliary / Navigation Overlays
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedMarket, setSelectedMarket] = useState<Market | null>(null);
  const [checkoutActive, setCheckoutActive] = useState<boolean>(false);
  const [grabPosterData, setGrabPosterData] = useState<OrderGrabPosterData | null>(null);
  const [incomingVoiceCall, setIncomingVoiceCall] = useState<{
    call_id: string;
    caller_id: string;
    caller_name: string;
    offer_sdp: string;
    caller_ice_json?: string;
  } | null>(null);
  const [answeredCallSession, setAnsweredCallSession] = useState<{
    callId: string;
    offerSdp: string;
    callerIce?: any[];
  } | null>(null);

  useEffect(() => {
    if (!authState.isAuthenticated) return;
    const sendHeartbeat = () => {
      api.auth.heartbeat().catch(() => {});
    };
    sendHeartbeat();
    const hbTimer = setInterval(sendHeartbeat, 35000);
    const onVis = () => {
      if (document.visibilityState === 'visible') sendHeartbeat();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(hbTimer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [authState.isAuthenticated, authState.user?.id]);

  useEffect(() => {
    if (!authState.isAuthenticated || !isVoiceCallsEnabled()) {
      setIncomingVoiceCall(null);
      return;
    }
    let mounted = true;
    const pollIncoming = async () => {
      try {
        const res = await api.calls.incoming();
        if (!mounted || !res?.status) return;
        const c = res?.data?.call;
        if (c && c.call_id && (!answeredCallSession || answeredCallSession.callId !== c.call_id)) {
          setIncomingVoiceCall(c);
        } else if (!c) {
          setIncomingVoiceCall(null);
        }
      } catch {
        // ignore transient network errors
      }
    };
    pollIncoming();
    const timer = setInterval(pollIncoming, 3500);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [authState.isAuthenticated, authState.user?.id, answeredCallSession?.callId]);
  const [checkoutCartItems, setCheckoutCartItems] = useState<CartItem[] | null>(null);
  const [resellProductModal, setResellProductModal] = useState<Product | null>(null);
  const [isResellConfirmed, setIsResellConfirmed] = useState<boolean>(false);
  
  // Role-activation and dynamic dashboards state
  const [becomeResellerProduct, setBecomeResellerProduct] = useState<Product | null>(null);
  const [showBecomeDelivery, setShowBecomeDelivery] = useState<boolean>(false);
  const [showBecomeArtisan, setShowBecomeArtisan] = useState<boolean>(false);
  const [showResellerDashboard, setShowResellerDashboard] = useState<boolean>(false);
  const [showBecomeBuilder, setShowBecomeBuilder] = useState<boolean>(false);
  const [showBuilderDashboard, setShowBuilderDashboard] = useState<boolean>(false);
  
  const [deliveryPartnerInfo, setDeliveryPartnerInfo] = useState<{
    fullName: string;
    phone: string;
    vehicle: string;
    area: string;
    selfieUrl?: string;
    governmentIdUrls?: string[];
    governmentIdType?: string;
  } | null>(null);

  const [showNotificationsDrawer, setShowNotificationsDrawer] = useState<boolean>(false);
  const [isSideMenuOpen, setIsSideMenuOpen] = useState<boolean>(false);
  const [autoOpenSellerUpgrade, setAutoOpenSellerUpgrade] = useState<boolean>(false);
  const [showCartOverlay, setShowCartOverlay] = useState<boolean>(false);
  const [buyNowProduct, setBuyNowProduct] = useState<Product | null>(null);
  const [buyNowInitialOptions, setBuyNowInitialOptions] = useState<{ selectedSize?: string; selectedColor?: string; selectedVariants?: Record<string, string> } | undefined>(undefined);

  // Multi-Page URL Navigation & Deep-Linking Handlers
  // Feeds the home feed ranking: products people open, save and add to bag rise. Never blocks the UI.
  const trackListing = (listingId: string | number | undefined, eventType: 'click' | 'cart' | 'wishlist') => {
    if (!listingId) return;
    try { api.recommendations?.trackEvent?.(String(listingId), eventType)?.catch?.(() => {}); } catch { /* ignore */ }
  };

  const handleSelectProduct = (p: Product) => {
    setSelectedProduct(p);
    trackListing(p?.id, 'click');
    try {
      const slug = getProductSlug(p);
      const targetPath = `/product/${slug}`;
      if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
        window.history.pushState({ productId: p.id, slug }, '', targetPath);
      }
    } catch (e) {}
  };

  const handleCloseProduct = () => {
    setSelectedProduct(null);
    try {
      if (typeof window !== 'undefined') {
        const fallback = currentTab === 'home' ? '/' : `/${currentTab}`;
        if (window.location.pathname !== fallback) {
          window.history.pushState({ tab: currentTab }, '', fallback);
        }
      }
    } catch (e) {}
  };

  const handleNavigateTab = (tab: 'home' | 'markets' | 'services' | 'sell' | 'wallet' | 'profile' | 'requests' | 'orders', customPath?: string) => {
    if (tab === 'services' && !authState.isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    if (tab === 'sell' && !authState.isAuthenticated) {
      setShowAuthModal(true);
      return;
    }
    setSelectedProduct(null);
    setShowCartOverlay(false);
    setCurrentTab(tab);
    try {
      if (typeof window !== 'undefined') {
        const targetPath = customPath || (tab === 'home' ? '/' : `/${tab}`);
        if (window.location.pathname !== targetPath) {
          window.history.pushState({ tab }, '', targetPath);
        }
        setCurrentPath(targetPath);
      }
    } catch (e) {}
  };

  const handleOpenCart = () => {
    setShowCartOverlay(true);
    try {
      if (typeof window !== 'undefined' && window.location.pathname !== '/cart') {
        window.history.pushState({ overlay: 'cart' }, '', '/cart');
      }
    } catch (e) {}
  };

  const handleCloseCart = () => {
    setShowCartOverlay(false);
    try {
      if (typeof window !== 'undefined' && window.location.pathname === '/cart') {
        const fallback = currentTab === 'home' ? '/' : `/${currentTab}`;
        window.history.pushState({ tab: currentTab }, '', fallback);
      }
    } catch (e) {}
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
    } catch {}
    api.clearAuthToken();
    try {
      localStorage.removeItem('marketplaza_auth_token');
      sessionStorage.removeItem('marketplaza_auth_token');
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      localStorage.removeItem('marketplaza_auth_state');
      sessionStorage.removeItem('marketplaza_auth_state');
      localStorage.removeItem('marketplaza_user_session');
      sessionStorage.removeItem('marketplaza_user_session');
      localStorage.removeItem('marketplaza_active_user');
      sessionStorage.removeItem('marketplaza_active_user');
    } catch {}
    try {
      signOutGoogle();
    } catch {}
    setAuthState({ isAuthenticated: false, step: 'welcome', user: null });
    setCurrentTab('home');
    handleNavigateTab('home', '/');
    showToast('You have been signed out successfully.');
  };

  // Appearance Theme Preference - Default is 'system' (follows OS preference; user can switch to 'light' or 'dark')
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'system'>(() => {
    try {
      const saved = localStorage.getItem('marketplaza_theme_mode');
      if (saved === 'dark' || saved === 'light' || saved === 'system') {
        return saved;
      }
    } catch (e) {}
    return 'system';
  });

  // Effective visual theme applied to the DOM ('light' | 'dark')
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // Synchronize active theme with document element and system preference
  useEffect(() => {
    const mediaQuery = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    const resolveTheme = (): 'light' | 'dark' => {
      if (themeMode === 'system') {
        return mediaQuery && mediaQuery.matches ? 'dark' : 'light';
      }
      return themeMode;
    };

    const active = resolveTheme();
    setTheme(active);

    if (active === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }

    try {
      localStorage.setItem('marketplaza_theme_mode', themeMode);
    } catch (e) {}

    if (!mediaQuery) return;

    const handleSystemChange = (e: MediaQueryListEvent) => {
      if (themeMode === 'system') {
        const next = e.matches ? 'dark' : 'light';
        setTheme(next);
        if (next === 'dark') {
          document.documentElement.classList.add('dark');
          document.documentElement.classList.remove('light');
        } else {
          document.documentElement.classList.remove('dark');
          document.documentElement.classList.add('light');
        }
      }
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [themeMode]);

  // Synchronize user-listed products with registered user name (avoiding Guest Merchant fallback)
  useEffect(() => {
    if (authState.isAuthenticated && authState.user?.name && !authState.user.isGuest) {
      const activeName = authState.user.name;
      const activeId = authState.user.id || 'current_user';
      setProducts(prev => {
        let changed = false;
        const updated = prev.map(p => {
          if (p.sellerId === 'guest' || p.sellerName === 'Guest Merchant (You)' || p.sellerName === 'Guest Merchant') {
            changed = true;
            return {
              ...p,
              sellerName: activeName,
              sellerId: activeId
            };
          }
          return p;
        });
        return changed ? updated : prev;
      });
    }
  }, [authState.isAuthenticated, authState.user?.name, authState.user?.isGuest, authState.user?.id]);

  const [currencySymbol, setCurrencySymbol] = useState<string>('₦');
  const [emptyStatesOverride, setEmptyStatesOverride] = useState<boolean>(false);
  const [successOverlayType, setSuccessOverlayType] = useState<'order' | 'published' | 'account' | null>(null);
  const [latestOrderId, setLatestOrderId] = useState<string | null>(null);
  const [autoOpenOrderId, setAutoOpenOrderId] = useState<string | null>(null);
  const [publishedProductData, setPublishedProductData] = useState<{
    product: Product;
    whatsappShareCard?: any;
    shareUrl: string;
    queuedChannels?: Record<string, any>;
  } | null>(null);
  
  // Search & Filtering States
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedState, setSelectedState] = useState<string>(() => {
    try {
      return localStorage.getItem('marketplaza_selected_state') || 'All';
    } catch {
      return 'All';
    }
  });
  const [selectedCity, setSelectedCity] = useState<string>(() => {
    try {
      return localStorage.getItem('marketplaza_selected_city') || 'All';
    } catch {
      return 'All';
    }
  });

  const handleSetSelectedState = (state: string) => {
    setSelectedState(state);
    try {
      localStorage.setItem('marketplaza_selected_state', state);
    } catch {}
  };

  const handleSetSelectedCity = (city: string) => {
    setSelectedCity(city);
    try {
      localStorage.setItem('marketplaza_selected_city', city);
    } catch {}
  };

  const [feedMode, setFeedMode] = useState<'grid' | 'tiktok' | 'tinder' | 'top_earners' | 'pss'>(() => {
    try {
      const saved = localStorage.getItem('mpz_preferred_feed');
      if (saved && ['grid', 'tiktok', 'tinder', 'top_earners', 'pss'].includes(saved)) {
        return saved as any;
      }
    } catch {}
    return 'grid';
  });

  const handleSetFeedMode = (mode: 'grid' | 'tiktok' | 'tinder' | 'top_earners' | 'pss') => {
    setFeedMode(mode);
    try {
      localStorage.setItem('mpz_preferred_feed', mode);
    } catch {}
  };

  // Follow System & Public Profile States
  const [followingNames, setFollowingNames] = useState<string[]>([]);
  const [viewingPublicProfile, setViewingPublicProfile] = useState<UserProfileInfo | null>(null);
  const [followedAlertsEnabled, setFollowedAlertsEnabled] = useState<boolean>(true);

  // Sync following names from backend on login
  useEffect(() => {
    const currentUid = (authState.user as any)?.id || (authState.user as any)?.user_id;
    if (!currentUid) {
      setFollowingNames([]);
      return;
    }
    let isMounted = true;
    api.social.getFollowing(currentUid)
      .then((res: any) => {
        if (isMounted && res && res.status && Array.isArray(res.data)) {
          const names = res.data.map((item: any) => item.name).filter(Boolean);
          setFollowingNames(names);
        }
      })
      .catch((err: any) => {
        console.error('Failed to load following list:', err);
      });
    return () => { isMounted = false; };
  }, [(authState.user as any)?.id, (authState.user as any)?.user_id]);

  const handleToggleFollow = async (targetName: string, targetId?: string) => {
    if (!targetName && !targetId) return;
    // Following is tied to an account; guests are asked to sign in first
    if (!authState.isAuthenticated) {
      showToast('Please sign in to follow sellers.');
      setShowAuthModal(true);
      return;
    }
    const isCurrentlyFollowing = followingNames.some(n => n.toLowerCase() === (targetName || '').toLowerCase());
    const followerId = (authState.user as any)?.id || (authState.user as any)?.user_id;
    const target = targetId || targetName;

    if (isCurrentlyFollowing) {
      setFollowingNames(prev => prev.filter(n => n.toLowerCase() !== targetName.toLowerCase()));
      showToast(`Unfollowed ${targetName}`);
      try {
        await api.social.unfollowUser(target, followerId);
      } catch (err) {
        console.error('Error unfollowing user:', err);
      }
    } else {
      setFollowingNames(prev => [...prev, targetName]);
      showToast(`Following ${targetName}. You'll be notified when they post new products or restock.`);
      try {
        await api.social.followUser(target, followerId);
      } catch (err) {
        console.error('Error following user:', err);
      }
      
      // Do NOT send the follower a notification simply because they followed another user.
      // Instead, if the recipient is the current user or a merchant on Marketplaza receiving followers,
      // notify them that someone just followed them, mentioning the follower's name.
      const followerName = authState.user?.name || 'A community buyer';
      const isSelfFollow = targetName.toLowerCase() === (authState.user?.name || '').toLowerCase();
      
      if (isSelfFollow) {
        addNotification({
          id: `fn-follower-${Date.now()}`,
          title: 'New Follower',
          body: `Someone just started following your shop and catalogue!`,
          type: 'seller_activity',
          dedupeKey: `follow_self_${Date.now()}`
        });
      }
    }
  };

  const isFollowingSeller = (sellerName: string): boolean => {
    if (!sellerName) return false;
    return followingNames.some(n => n.toLowerCase() === sellerName.toLowerCase());
  };

  const handleOpenPublicProfile = (userObj: any) => {
    if (!userObj) return;
    const resolvedName = userObj.name || userObj.sellerName || '';
    const targetId = userObj.id || userObj.sellerId;
    const stats = getUserStats(resolvedName, targetId);

    const cleanName = resolvedName.toLowerCase().trim();
    const isKnown = Boolean(cleanName && KNOWN_USER_STATS[cleanName]);
    const hasProducts = products.some(p => {
      const matchName = p.sellerName && p.sellerName.toLowerCase().trim() === cleanName;
      const matchId = p.sellerId && targetId && p.sellerId.trim() === targetId.trim();
      return matchName || matchId;
    });

    let effectiveSellerRole: 'none' | 'regular' | 'premium' = 'none';
    if (userObj.sellerRole !== undefined) {
      effectiveSellerRole = userObj.sellerRole;
    } else if (userObj.isPremiumSeller) {
      effectiveSellerRole = 'premium';
    } else if (isKnown) {
      effectiveSellerRole = stats.sellerRole || 'regular';
    } else if (hasProducts) {
      effectiveSellerRole = 'regular';
    }

    const isSelfUser = Boolean(
      (authState.user?.id && targetId && authState.user.id === targetId) ||
      (authState.user?.name && resolvedName && authState.user.name.toLowerCase() === resolvedName.toLowerCase()) ||
      targetId === 'current_user'
    );

    const matchingVerif = businessVerifications.find(bv => {
      const matchName = bv.sellerName && bv.sellerName.toLowerCase().trim() === cleanName;
      const matchId = bv.sellerId && targetId && bv.sellerId.trim() === targetId.trim();
      const matchCurrent = isSelfUser && (bv.sellerId === 'current_user' || (authState.user?.id && bv.sellerId === authState.user.id));
      return matchName || matchId || matchCurrent;
    });

    let resolvedIsBusinessVerified = false;
    if (matchingVerif) {
      resolvedIsBusinessVerified = effectiveSellerRole === 'premium' && matchingVerif.status === 'approved';
    } else if (isSelfUser) {
      resolvedIsBusinessVerified = effectiveSellerRole === 'premium' && Boolean(authState.user?.isBusinessVerified);
    } else if (isKnown) {
      resolvedIsBusinessVerified = effectiveSellerRole === 'premium' && Boolean(stats.isVerified);
    } else {
      resolvedIsBusinessVerified = effectiveSellerRole === 'premium' && Boolean(userObj.isBusinessVerified);
    }

    setViewingPublicProfile({
      id: targetId,
      name: resolvedName,
      email: userObj.email || `${resolvedName.toLowerCase().replace(/[^a-z0-9]/g, '')}@marketplaza.app`,
      marketplazaId: userObj.marketplazaId || targetId || '',
      avatar: userObj.avatar || userObj.profile_pic_url || userObj.imageUrl,
      isVerified: Boolean(userObj.isVerified),
      isBusinessVerified: resolvedIsBusinessVerified,
      sellerRole: effectiveSellerRole,
      followersCount: userObj.followersCount ?? 0,
      followingCount: userObj.followingCount ?? 0,
      isReseller: Boolean(userObj.isReseller),
      isBuilder: Boolean(userObj.isBuilder),
      isBusinessPartner: Boolean(userObj.isBusinessPartner),
      isGenesisMember: Boolean(userObj.isGenesisMember),
      location: userObj.location || userObj.businessLocation,
      storeType: userObj.storeType || userObj.store_type || (userObj.operatingAddress ? 'online' : (userObj.stallNumber ? 'physical' : undefined)),
      marketName: userObj.marketName || userObj.market_name,
      stallNumber: userObj.stallNumber || userObj.stall_number,
      operatingAddress: userObj.operatingAddress || userObj.operating_address,
      locationsCount: userObj.locationsCount || (Array.isArray(userObj.locations) ? userObj.locations.length : undefined)
    });

    try {
      const storeSlug = targetId || resolvedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const targetPath = `/shop/${encodeURIComponent(storeSlug)}`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ shop: storeSlug }, '', targetPath);
      }
    } catch {
      // Ignore history push errors in sandboxed frames
    }
  };

  const savedProducts = useMemo(() => {
    const byId = new Map(products.map(p => [p.id, p] as const));
    return savedProductIds
      .map(id => byId.get(id) || savedProductDetails[id])
      .filter((p): p is Product => Boolean(p));
  }, [products, savedProductIds, savedProductDetails]);

  // Core functions to interact with states
  const toggleSaveProduct = (id: string) => {
    const targetProduct = products.find(p => p.id === id) || savedProductDetails[id];
    if (targetProduct) {
      recordProductInteraction(targetProduct, 'like');
      setSavedProductDetails(prev => ({ ...prev, [id]: targetProduct }));
    }
    setSavedProductIds(prev => 
      prev.includes(id) ? prev.filter(pId => pId !== id) : [...prev, id]
    );
    if (activeAccountId) {
      const isSaved = savedProductIds.includes(id);
      const revert = () => setSavedProductIds(prev => (isSaved ? (prev.includes(id) ? prev : [...prev, id]) : prev.filter(x => x !== id)));
      (isSaved ? api.wishlists.remove(id) : api.wishlists.add(id))
        .then((res: any) => {
          // "already in your wishlist" is fine; anything else means it was not saved
          if (!res?.status && !/already/i.test(String(res?.message || ''))) {
            revert();
            showToast(isSaved ? 'Could not remove from Favourites. Please try again.' : 'Could not save to Favourites. Please try again.');
          }
        })
        .catch(() => {
          revert();
          showToast('Could not reach the server. Please try again.');
        });
      if (!isSaved) trackListing(id, 'wishlist');
    } else {
      const next = savedProductIds.includes(id)
        ? savedProductIds.filter(productId => productId !== id)
        : [...savedProductIds, id];
      try { localStorage.setItem('marketplaza_favorites_guest', JSON.stringify(next)); } catch {}
    }
  };

  const getProductShopKey = (p: Product) => p.sellerId || p.sellerName;

  const handleAddToCart = (
    product: Product, 
    isBuyNow: boolean = false, 
    qty: number = 1, 
    options?: { selectedSize?: string; selectedColor?: string; selectedVariants?: Record<string, string> }
  ): boolean => {
    if (product.stock === 0) {
      showToast(`${product.name} is currently out of stock`);
      return false;
    }

    const isOwnProduct =
      product.sellerId === 'current_user' ||
      Boolean(authState.user?.id && product.sellerId && product.sellerId === authState.user.id);
    if (isOwnProduct) {
      showToast('You cannot buy your own product.');
      return false;
    }

    trackListing(product.id, 'cart');
    const existingInCart = cart.find(i => i.product.id === product.id);
    const currentQtyInCart = existingInCart ? existingInCart.quantity : 0;
    if (typeof product.stock === 'number' && (currentQtyInCart + qty) > product.stock) {
      showToast(
        product.stock === 1
          ? `Only 1 item left in stock for "${product.name}".`
          : `Only ${product.stock} items left in stock for "${product.name}".`
      );
      return false;
    }

    // PSS products do not follow normal checkout unless payments are 100% cleared
    const isPssProduct = product.productType === 'pss' || product.isPss || !!product.pssPrice || product.category?.toLowerCase() === 'pss' || Boolean(product.isBundle);
    const isClearedForDelivery = product.price === 0 && product.name.includes('(PSS 100% Cleared)');
    if (isPssProduct && !isClearedForDelivery) {
      setActivePssProduct(product);
      showToast('PSS products do not follow normal checkout. Set up a Pay Small Small plan with deposit.');
      return false;
    }

    // Rule 2: ONE STATE PER CART — Enforce when adding to cart
    if (!isBuyNow && cart.length > 0) {
      const stateValidation = validateCartState(cart, product, markets);
      if (!stateValidation.valid) {
        setStateConflictModal({
          cartState: stateValidation.cartState || 'Current State',
          productState: stateValidation.productState || 'Product State',
          product,
          qty,
          options
        });
        showToast(stateValidation.message || `Cannot mix items from ${stateValidation.cartState} with ${stateValidation.productState}`);
        return false;
      }
      
      // Secondary backend API validation check
      try {
        fetch('/api/cart/validate-add', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cartItems: cart, newProduct: product })
        }).then(res => res.json()).then(data => {
          if (!data.valid && data.error) {
            console.warn('[Backend Cart State Validation]:', data.error);
          }
        }).catch(() => {});
      } catch {
        // Safe preview fallback
      }
    }

    if (isBuyNow) {
      // Instant Buy Now Checkout: Set cart strictly to this single product with its chosen variant & quantity
      setCart([{ 
        product, 
        quantity: qty,
        selectedSize: options?.selectedSize,
        selectedColor: options?.selectedColor,
        selectedVariants: options?.selectedVariants
      }]);
      return true;
    }

    setCart(prev => {
      const existingIndex = prev.findIndex(item => 
        item.product.id === product.id &&
        item.selectedSize === options?.selectedSize &&
        item.selectedColor === options?.selectedColor &&
        JSON.stringify(item.selectedVariants || {}) === JSON.stringify(options?.selectedVariants || {})
      );

      if (existingIndex > -1) {
        return prev.map((item, idx) => idx === existingIndex 
          ? { ...item, quantity: item.quantity + qty }
          : item
        );
      }
      return [...prev, { 
        product, 
        quantity: qty,
        selectedSize: options?.selectedSize,
        selectedColor: options?.selectedColor,
        selectedVariants: options?.selectedVariants
      }];
    });
    showToast(`Added "${product.name}" to cart`);
    return true;
  };

  const handleTriggerBuyNow = (
    product: Product,
    options?: { selectedSize?: string; selectedColor?: string; selectedVariants?: Record<string, string> }
  ) => {
    // Role-based auth check: Unauthenticated guests are asked to sign in/register when placing an order
    if (!authState.isAuthenticated) {
      setShowAuthModal(true);
      showToast('Please sign in or register to place your order');
      return;
    }

    // PSS products must always route to PSS setup instead of regular instant buy-now checkout
    if (product.productType === 'pss' || product.isPss || !!product.pssPrice || product.category?.toLowerCase() === 'pss' || Boolean(product.isBundle)) {
      setActivePssProduct(product);
      return;
    }

    const hasOptions = (product.sizes && product.sizes.length > 0) ||
      (product.colors && product.colors.length > 0) ||
      (product.variants && product.variants.length > 0);

    // If product stock is only 1 unit and has no options: skip quantity selector and continue directly to checkout page
    if (product.stock === 1 && !hasOptions) {
      const singleItem: CartItem = {
        product,
        quantity: 1,
        selectedSize: options?.selectedSize,
        selectedColor: options?.selectedColor,
        selectedVariants: options?.selectedVariants
      };
      setCheckoutCartItems([singleItem]);
      setCheckoutActive(true);
      return;
    }

    // Otherwise, display lightweight bottom sheet for quantity & options selection
    setBuyNowProduct(product);
    setBuyNowInitialOptions(options);
  };

  const handleInitiateCheckout = async (targetSellerId?: string) => {
    // Role-based auth check: Unauthenticated guests are asked to sign in/register when placing an order
    if (!authState.isAuthenticated) {
      setShowAuthModal(true);
      showToast('Please sign in or register to place your order');
      return;
    }

    if (activeCart.length === 0) {
      showToast('Your shopping bag is empty');
      return;
    }

    let candidateItems: CartItem[] = [];

    if (targetSellerId) {
      candidateItems = activeCart.filter(item => 
        (item.product.sellerId || item.product.sellerName) === targetSellerId
      );
      if (candidateItems.length === 0) {
        showToast('No products found for this seller');
        return;
      }
    } else {
      // Check single-seller validation for full cart
      const validation = validateSingleSellerCheckout(activeCart);
      if (!validation.valid && validation.sellers.length > 1) {
        const firstSellerId = validation.sellers[0].sellerId;
        candidateItems = activeCart.filter(item => 
          (item.product.sellerId || item.product.sellerName) === firstSellerId
        );
      } else {
        candidateItems = activeCart;
      }
    }

    // Real-time backend stock re-verification before entering checkout
    try {
      let hasOutOfStock = false;
      const verifiedItems: CartItem[] = [];

      for (const item of candidateItems) {
        const stockCheck = await checkListingStock(item.product.id);
        const liveStock = stockCheck.availableStock;

        if (!stockCheck.inStock || liveStock <= 0) {
          hasOutOfStock = true;
          showToast(`"${item.product.name}" is now out of stock. Please remove it from your bag.`);
          verifiedItems.push({
            ...item,
            product: { ...item.product, stock: 0 }
          });
        } else if (item.quantity > liveStock) {
          showToast(`Only ${liveStock} unit${liveStock === 1 ? '' : 's'} left in stock for "${item.product.name}". Bag quantity adjusted.`);
          verifiedItems.push({
            ...item,
            quantity: liveStock,
            product: { ...item.product, stock: liveStock }
          });
        } else {
          verifiedItems.push({
            ...item,
            product: { ...item.product, stock: liveStock }
          });
        }
      }

      // Sync verified stock into main cart
      setCart(prev => prev.map(cartItem => {
        const match = verifiedItems.find(v => v.product.id === cartItem.product.id);
        return match || cartItem;
      }));

      if (hasOutOfStock) {
        return; // Halt checkout until out of stock items are resolved
      }

      setCheckoutCartItems(verifiedItems);
      setCheckoutActive(true);
      setShowCartOverlay(false);
      return;
    } catch (e) {
      // Fallback
      setCheckoutCartItems(candidateItems);
      setCheckoutActive(true);
      setShowCartOverlay(false);
    }
  };

  const handleUpdateCartQuantity = async (itemIndexOrId: number | string, deltaOrExact: number, isExact: boolean = false) => {
    const targetItem = cart.find((item, idx) => 
      typeof itemIndexOrId === 'number' ? idx === itemIndexOrId : item.product.id === itemIndexOrId
    );
    if (!targetItem) return;

    const desiredQty = isExact ? Math.max(1, Math.floor(deltaOrExact)) : targetItem.quantity + deltaOrExact;
    const delta = desiredQty - targetItem.quantity;
    if (delta === 0) return;

    if (delta < 0) {
      setCart(prev => prev.map((item, idx) => {
        const isTarget = typeof itemIndexOrId === 'number' ? idx === itemIndexOrId : item.product.id === itemIndexOrId;
        if (isTarget) {
          return desiredQty > 0 ? { ...item, quantity: desiredQty } : null;
        }
        return item;
      }).filter(Boolean) as CartItem[]);
      return;
    }

    // INCREMENT / HIGHER QUANTITY: verify stock from backend in real-time
    try {
      const stockCheck = await checkListingStock(targetItem.product.id);
      const availableStock = stockCheck.availableStock;

      if (!stockCheck.inStock || availableStock <= 0) {
        showToast(`Sorry, "${targetItem.product.name}" is now completely out of stock.`);
        setCart(prev => prev.map(item => 
          item.product.id === targetItem.product.id ? { ...item, product: { ...item.product, stock: 0 } } : item
        ));
        setProducts(prev => prev.map(p => 
          p.id === targetItem.product.id ? { ...p, stock: 0 } : p
        ));
        return;
      }

      if (desiredQty > availableStock) {
        showToast(
          availableStock === 1
            ? `Only 1 item left in stock for "${targetItem.product.name}".`
            : `Only ${availableStock} items available in stock for "${targetItem.product.name}".`
        );
        // Clamp cart item to available stock and sync stock property
        setCart(prev => prev.map(item => {
          if (item.product.id === targetItem.product.id) {
            return {
              ...item,
              quantity: Math.min(desiredQty, availableStock),
              product: { ...item.product, stock: availableStock }
            };
          }
          return item;
        }));
        setProducts(prev => prev.map(p => 
          p.id === targetItem.product.id ? { ...p, stock: availableStock } : p
        ));
        return;
      }

      // Stock is available! Set quantity and update stock record
      setCart(prev => prev.map((item, idx) => {
        const isTarget = typeof itemIndexOrId === 'number' ? idx === itemIndexOrId : item.product.id === itemIndexOrId;
        if (isTarget) {
          return {
            ...item,
            quantity: desiredQty,
            product: { ...item.product, stock: availableStock }
          };
        }
        return item;
      }));
      setProducts(prev => prev.map(p => 
        p.id === targetItem.product.id ? { ...p, stock: availableStock } : p
      ));
    } catch {
      // Fallback if network interruption occurs
      setCart(prev => prev.map((item, idx) => {
        const isTarget = typeof itemIndexOrId === 'number' ? idx === itemIndexOrId : item.product.id === itemIndexOrId;
        if (isTarget) {
          return { ...item, quantity: desiredQty };
        }
        return item;
      }));
    }
  };

  const handleRemoveCartItem = (itemIndexOrId: number | string) => {
    setCart(prev => prev.filter((item, idx) => {
      return typeof itemIndexOrId === 'number' ? idx !== itemIndexOrId : item.product.id !== itemIndexOrId;
    }));
  };

  const handleAddProductListing = async (newProductData: Omit<Product, 'id' | 'unitsSold' | 'isVerified'>): Promise<{ success: boolean; message?: string }> => {
    const loggedInUserName = authState.user?.name;
    const isGuest = authState.user?.isGuest;

    // Use registered user's name if logged in and not a guest, or fallback if left as guest
    const effectiveSellerName = (!isGuest && loggedInUserName)
      ? loggedInUserName
      : ((newProductData.sellerName && newProductData.sellerName !== 'Guest Merchant (You)' && newProductData.sellerName !== 'Guest Merchant')
          ? newProductData.sellerName
          : (loggedInUserName || 'Merchant'));

    const effectiveSellerId = (!isGuest && authState.user?.id)
      ? authState.user.id
      : (newProductData.sellerId || 'current_user');

    // The listing cap depends on the seller plan (Regular 10, Plus 50, Pro 150, Premium unlimited) and only
    // counts active listings, so the server enforces it and its message is shown if the limit is reached.

    const isUserVerified = businessVerifications.some(v => 
      v.status === 'approved' && (
        v.sellerId === 'current_user' ||
        v.sellerId === authState.user?.id ||
        v.sellerName === 'Guest Merchant (You)' ||
        v.sellerName === 'Amina Textiles & Co.' ||
        (v.sellerName && effectiveSellerName && v.sellerName.toLowerCase() === effectiveSellerName.toLowerCase()) ||
        (authState.user?.name && v.sellerName.toLowerCase() === authState.user.name.toLowerCase())
      )
    );

    // Guaranteed State Attribution for both Market and Independent Seller listings
    const finalAttributedState = newProductData.state && newProductData.state.trim()
      ? normalizeStateName(newProductData.state)
      : getProductState(newProductData as Product, markets);

    const productMediaList: string[] = Array.isArray((newProductData as any).images) && (newProductData as any).images.length > 0
      ? (newProductData as any).images
      : (newProductData.image ? [newProductData.image] : []);

    // Await backend listing creation before presenting to user or updating store
    try {
      const rawPriceStr = String(newProductData.price ?? '');
      const parsedPrice = typeof newProductData.price === 'number' && !isNaN(newProductData.price)
        ? newProductData.price
        : (parseFloat(rawPriceStr.replace(/[^0-9.]/g, '')) || 0);

      const parsedStock = typeof (newProductData as any).stock === 'number' 
        ? (newProductData as any).stock 
        : (parseInt(String((newProductData as any).stock || (newProductData as any).stockQuantity || 1), 10) || 1);

      const resolvedUom = (newProductData as any).unitOfMeasure || (newProductData as any).unit_of_measure || 'piece';

      // Enforce strict 60-second timeout: keep waiting for backend response, and if after 60 seconds no response arrives, fail cleanly
      const timeoutPromise = new Promise<{ status: false; message: string }>((_, reject) => {
        setTimeout(() => {
          reject(new Error('Something unable occurred. Please try again later.'));
        }, 60000);
      });

      const res = await Promise.race([
        api.listings.createListing({
          user_id: effectiveSellerId,
          seller_id: effectiveSellerId,
          shop_id: (newProductData as any).shop_id || (newProductData as any).shopId || undefined,
          market_id: (newProductData as any).market_id || newProductData.marketId || undefined,
          title: newProductData.name,
          description: newProductData.description || newProductData.name,
          price: parsedPrice,
          original_price: (newProductData as any).originalPrice || (newProductData as any).original_price || null,
          discount_percent: (newProductData as any).discountPercent || (newProductData as any).discount_percent || null,
          category_id: newProductData.category || 'general',
          vertical_type: (newProductData as any).vertical_type || (newProductData as any).verticalType || 'general',
          item_condition: (newProductData as any).item_condition || (newProductData as any).itemCondition || (newProductData as any).condition || 'brand_new',
          warranty_type: (newProductData as any).warranty_type || (newProductData as any).warrantyType || 'none',
          warranty_duration_days: Number((newProductData as any).warranty_duration_days ?? (newProductData as any).warrantyDurationDays ?? 0),
          stock: parsedStock,
          unit_of_measure: resolvedUom,
          min_order_quantity: Number((newProductData as any).min_order_quantity ?? (newProductData as any).minOrderQuantity ?? 1),
          is_wholesale_enabled: (newProductData as any).is_wholesale_enabled || (newProductData as any).isWholesaleEnabled ? 1 : 0,
          bulk_tiers: (newProductData as any).bulk_tiers || (newProductData as any).bulkTiers || null,
          is_perishable: (newProductData as any).is_perishable || (newProductData as any).isPerishable ? 1 : 0,
          inspection_window_hours: Number((newProductData as any).inspection_window_hours ?? (newProductData as any).inspectionWindowHours ?? ((newProductData as any).is_perishable || (newProductData as any).isPerishable ? 3 : 24)),
          is_student_clearance: (newProductData as any).is_student_clearance || (newProductData as any).isStudentClearance ? 1 : 0,
          campus_name: (newProductData as any).campus_name || (newProductData as any).campusName || null,
          hostel_name: (newProductData as any).hostel_name || (newProductData as any).hostelName || null,
          is_bundle: (newProductData as any).is_bundle || (newProductData as any).isBundle ? 1 : 0,
          bundle_items_summary: (newProductData as any).bundle_items_summary || (newProductData as any).bundleItemsSummary || null,
          stall_location_details: (newProductData as any).stall_location_details || (newProductData as any).stallLocationDetails || null,
          allow_in_store_pickup: (newProductData as any).allow_in_store_pickup !== undefined ? ((newProductData as any).allow_in_store_pickup ? 1 : 0) : 1,
          include_delivery_fee: (newProductData as any).includeDeliveryFee ? 1 : 0,
          estimated_delivery_fee: Number((newProductData as any).estimatedDeliveryFee || 0),
          // One listingvariants row per option value (e.g. Size: M) so options survive the round trip
          variants: [
            ...((newProductData.sizes || []).map(v => ({ name: 'Size', value: v }))),
            ...((newProductData.colors || []).map(v => ({ name: 'Color', value: v }))),
            ...((newProductData.variants || []).flatMap(opt => opt.values.map(v => ({ name: opt.name, value: v })))),
          ].map(opt => ({
            variant_name: `${opt.name}: ${opt.value}`,
            price: newProductData.price,
            stock_quantity: parsedStock,
            attributes: { [opt.name]: opt.value },
          })),
          is_resellable: (newProductData as any).allowResellers ? 1 : 0,
          reseller_commission_percent: Number((newProductData as any).resellerCommission || 0),
          is_pss_eligible: (newProductData as any).isPss || (newProductData as any).productType === 'pss' ? 1 : 0,
          location: finalAttributedState || 'Lagos',
          images: productMediaList,
          video: newProductData.video || newProductData.videoUrl || undefined,
          media_urls: productMediaList,
          media: [
            ...productMediaList.map(img => ({ media_url: img, media_type: 'image' })),
            ...((newProductData.video || newProductData.videoUrl)
              ? [{ media_url: newProductData.video || newProductData.videoUrl, media_type: 'video' }]
              : [])
          ],
          post_to_facebook: (newProductData as any).post_to_facebook ? 1 : 0,
          post_to_instagram: (newProductData as any).post_to_instagram ? 1 : 0
        }, { timeoutMs: 60000 }),
        timeoutPromise
      ]) as any;

      if (res && res.status && res.data?.listing_id) {
        const realId = res.data.listing_id;
        const realSlug = res.data.listing?.slug || '';
        const realMedia = res.data.listing?.media_urls;
        const isVideoUrl = (u: string, t?: string) =>
          t === 'video' || /^data:video\//i.test(u) || /\.(mp4|mov|webm|m4v)(\?.*)?$/i.test(u);

        let committedVideo = newProductData.video || newProductData.videoUrl || undefined;
        const realImageUrls: string[] = [];
        if (Array.isArray(realMedia) && realMedia.length > 0) {
          realMedia.forEach((m: any) => {
            const u = typeof m === 'string' ? m : (m?.url || m?.media_url || '');
            const t = typeof m === 'object' && m !== null ? (m.type || m.media_type) : undefined;
            if (!u) return;
            if (isVideoUrl(u, t)) {
              committedVideo = resolveProductImageUrl(u) || u;
            } else {
              realImageUrls.push(resolveProductImageUrl(u) || u);
            }
          });
        }

        const rawFirstMedia = realImageUrls[0] || productMediaList[0] || '';
        const firstMediaUrl = resolveProductImageUrl(rawFirstMedia) || rawFirstMedia || getProductFallbackImage(newProductData.category, newProductData.name);

        const realImages = realImageUrls.length > 0
          ? realImageUrls
          : productMediaList.map(img => resolveProductImageUrl(img) || img);

        const deduplicatedImages = Array.from(new Set((realImages.length > 0 ? realImages : [firstMediaUrl]).filter(Boolean)));
        const userAvatar = authState.user?.avatar || (authState.user as any)?.profilePic || (authState.user as any)?.profile_pic_url || '';

        const committedProduct: Product = {
          ...newProductData,
          id: realId,
          slug: realSlug,
          price: parsedPrice,
          sellerName: effectiveSellerName,
          sellerId: effectiveSellerId,
          sellerAvatar: userAvatar,
          seller_profile_pic: userAvatar,
          state: finalAttributedState || 'Lagos',
          image: firstMediaUrl,
          images: deduplicatedImages,
          video: committedVideo,
          videoUrl: committedVideo,
          unitsSold: 0,
          isVerified: isUserVerified,
          isBusinessVerified: isUserVerified,
          isPremiumSeller: authState.user?.sellerRole === 'premium'
        };

        setProducts(prev => [committedProduct, ...prev]);

        // Group or dispatch notification for followed seller addition
        const isFollowed = committedProduct.sellerName ? isFollowingSeller(committedProduct.sellerName) : false;
        const isOwnProduct = committedProduct.sellerName?.toLowerCase() === (authState.user?.name || '').toLowerCase();
        
        if (followedAlertsEnabled && isFollowed && !isOwnProduct) {
          addNotification({
            id: `fn-add-${Date.now()}`,
            title: committedProduct.sellerName || 'Followed Seller',
            body: `Just added a new product: ${committedProduct.name}.`,
            time: 'Just now',
            read: false,
            type: 'activity',
            url: '/'
          });
        }

        const socialPublishing = res.data?.social_publishing;
        const waCard = socialPublishing?.whatsapp_share_card;
        const canonicalUrl = `https://app.marketplaza.ng/product/${realSlug || realId}`;

        setPublishedProductData({
          product: committedProduct,
          whatsappShareCard: waCard,
          shareUrl: canonicalUrl,
          queuedChannels: (socialPublishing?.queued_channels && !Array.isArray(socialPublishing.queued_channels)) ? socialPublishing.queued_channels : {}
        });

        setSuccessOverlayType('published');
        showToast('Product published successfully!');
        return { 
          success: true,
          message: 'Product published successfully.'
        };
      } else {
        const errMsg = res?.message || 'Something unable occurred. Please try again later.';
        showToast(errMsg);
        return { success: false, message: errMsg };
      }
    } catch (err: any) {
      const errMsg = err?.message || 'Something unable occurred. Please try again later.';
      showToast(errMsg);
      return { success: false, message: errMsg };
    }
  };

  const handleRemoveProductListing = (id: string) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    api.listings.deleteListing(id).catch(() => {});
  };

  const handleUpdateProductListing = (updatedProduct: Product) => {
    const prevProd = products.find(p => p.id === updatedProduct.id);
    const isFollowed = updatedProduct.sellerName ? isFollowingSeller(updatedProduct.sellerName) : false;
    const isOwnProduct = updatedProduct.sellerName?.toLowerCase() === (authState.user?.name || '').toLowerCase();

    if (prevProd && prevProd.stock === 0 && updatedProduct.stock > 0 && followedAlertsEnabled && isFollowed && !isOwnProduct) {
      addNotification({
        id: `fn-restock-${Date.now()}`,
        title: updatedProduct.sellerName || 'Followed Seller',
        body: `A product from a seller you follow is back in stock: ${updatedProduct.name}.`,
        type: 'restock',
        targetProductId: updatedProduct.id,
        targetSellerName: updatedProduct.sellerName,
        dedupeKey: `restock_${updatedProduct.id}`
      });
    }

    // Ensure state is maintained on update
    const finalAttributedState = updatedProduct.state && updatedProduct.state.trim()
      ? normalizeStateName(updatedProduct.state)
      : getProductState(updatedProduct, markets);

    const finalizedUpdatedProduct: Product = {
      ...updatedProduct,
      state: finalAttributedState || 'Lagos'
    };
    setProducts(prev => prev.map(p => p.id === finalizedUpdatedProduct.id ? finalizedUpdatedProduct : p));

    // Genuinely wire to backend listing editing
    const productImages = finalizedUpdatedProduct.images && finalizedUpdatedProduct.images.length > 0
      ? finalizedUpdatedProduct.images
      : (finalizedUpdatedProduct.image ? [finalizedUpdatedProduct.image] : []);

    const updatedVideo = finalizedUpdatedProduct.video || finalizedUpdatedProduct.videoUrl || undefined;
    api.listings.editListing({
      listing_id: finalizedUpdatedProduct.id,
      title: finalizedUpdatedProduct.name,
      price: finalizedUpdatedProduct.price,
      original_price: finalizedUpdatedProduct.originalPrice || null,
      discount_percent: finalizedUpdatedProduct.discountPercent || null,
      stock: finalizedUpdatedProduct.stock,
      is_resellable: finalizedUpdatedProduct.allowResellers ? 1 : 0,
      reseller_commission_percent: finalizedUpdatedProduct.allowResellers ? Number(finalizedUpdatedProduct.resellerCommission || 0) : 0,
      description: finalizedUpdatedProduct.description,
      category_id: finalizedUpdatedProduct.category,
      images: productImages,
      video: updatedVideo,
      media: [
        ...productImages.map(img => ({ media_url: img, media_type: 'image' })),
        ...(updatedVideo ? [{ media_url: updatedVideo, media_type: 'video' }] : [])
      ]
    }).catch(() => {});
  };

  const handleNavigateToWalletDeposit = () => {
    setCheckoutActive(false);
    setBuyNowProduct(null);
    setBecomeResellerProduct(null);
    setShowBecomeBuilder(false);
    setShowResellerDashboard(false);
    setShowBuilderDashboard(false);
    setCurrentTab('wallet');
    setAutoOpenWalletDeposit(true);
  };

  const handleDepositFunds = (amount: number, description: string, skipBackendFund = false) => {
    if (!isWalletActive) {
      showToast('Marketplaza Wallet activation (BVN & NIN verification) is required before depositing funds.');
      handleOpenWalletActivation();
      return;
    }

    if (skipBackendFund) {
      // The server already credited the wallet (payments/verify or the Bachs webhook); sync the real balance
      refreshWalletStatus();
    } else if (isGatewayRequiredForWalletFunding()) {
      // Live: money only enters a wallet through a confirmed Bachs payment
      handleNavigateToWalletDeposit();
      return;
    } else {
      // Testing: direct credit (the server refuses this once the gateway flag is on)
      api.wallet.fundWallet(amount, undefined, 'card').then(res => {
        if (res.status && res.data && typeof res.data.new_balance !== 'undefined') {
          setWalletBalance(Number(res.data.new_balance));
        } else {
          showToast(res?.message || 'Could not add funds.');
        }
      }).catch(() => showToast('Could not add funds.'));
    }

    setTransactions(prev => [
      {
        id: `t-dep-${Date.now()}`,
        type: 'deposit',
        amount,
        date: 'Just Now',
        reference: `REF-${Math.floor(10000 + Math.random() * 90000)}`,
        description
      },
      ...prev
    ]);
    addNotification({
      id: `n-dep-${Date.now()}`,
      title: 'Wallet Deposit Successful',
      body: `Your wallet deposit of ${currencySymbol}${amount.toLocaleString()} was successful (${description}).`,
      dedupeKey: `dep_${amount}_${Date.now()}`
    });
  };

  const handleWithdrawFunds = (amount: number, description: string): boolean => {
    if (walletBalance < amount) return false;
    setWalletBalance(prev => prev - amount);
    setTransactions(prev => [
      {
        id: `t-wdr-${Date.now()}`,
        type: 'withdraw',
        amount,
        date: 'Just Now',
        reference: `REF-${Math.floor(10000 + Math.random() * 90000)}`,
        description
      },
      ...prev
    ]);
    addNotification({
      id: `n-wdr-${Date.now()}`,
      title: 'Wallet Withdrawal Processed',
      body: `Your withdrawal of ${currencySymbol}${amount.toLocaleString()} from your wallet has been processed (${description}).`,
      dedupeKey: `wdr_${amount}_${Date.now()}`
    });
    return true;
  };

  const handleOrderSuccess = async (
    address: string,
    deliveryFee: number,
    deliveryFeePaidBy: 'seller' | 'buyer',
    deliveryOption: string,
    buyerName?: string,
    buyerPhone?: string,
    paymentMethod: 'bachs' | 'wallet' = 'bachs',
    couponCode?: string
  ): Promise<boolean> => {
    if (paymentMethod === 'wallet' && !isWalletActive) {
      showToast('Marketplaza Wallet activation (BVN & NIN verification) is required before placing orders with wallet.');
      handleOpenWalletActivation();
      return false;
    }

    const currentCheckoutItems = (checkoutCartItems && checkoutCartItems.length > 0)
      ? checkoutCartItems
      : cart;

    // Check if any items are PSS cleared
    const isItemPssCleared = (item: CartItem) => {
      return (
        item.isPssCleared === true ||
        item.product.name.includes('(PSS 100% Cleared)') ||
        (item.product.isPss && ((item.product.pssPrice || 0) > 0 || (item.pssClearedPrice || 0) > 0))
      );
    };

    // Calculate full product subtotal (using real/PSS price)
    const fullProductSubtotal = currentCheckoutItems.reduce((acc, item) => {
      const itemPrice = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
      return acc + (itemPrice * item.quantity);
    }, 0);

    // Calculate PSS amount already paid into escrow through installments
    const totalPssPaidAmount = currentCheckoutItems.reduce((acc, item) => {
      if (isItemPssCleared(item)) {
        const itemPrice = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
        return acc + (itemPrice * item.quantity);
      }
      return acc;
    }, 0);

    const hasPssCleared = totalPssPaidAmount > 0;

    // Buyer pays deliveryFee only if it was paid by the buyer (not seller-included)
    const buyerPaidDeliveryFee = deliveryFeePaidBy === 'buyer' ? deliveryFee : 0;
    
    // Total order escrow value (full product amount + delivery fee if buyer pays)
    const totalOrderEscrow = fullProductSubtotal + buyerPaidDeliveryFee;

    // Amount debited from wallet right now at delivery checkout (e.g. delivery fee)
    const amountDebitedNow = Math.max(0, totalOrderEscrow - totalPssPaidAmount);

    // Check if any product in the checkout items has an active reseller referral
    let orderResellerId: string | undefined = undefined;
    let orderResellerName: string | undefined = undefined;
    let orderCommissionAmount = 0;
    let orderCommissionStatus: 'pending' | undefined = undefined;

    currentCheckoutItems.forEach(item => {
      recordProductInteraction(item.product, 'buy');
      const referral = resellerReferrals[item.product.id];
      if (referral && item.product.allowResellers) {
        orderResellerId = referral.resellerId;
        orderResellerName = referral.resellerName;
        const commPercent = item.product.resellerCommission ?? 10;
        const itemPrice = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
        orderCommissionAmount += (itemPrice * (commPercent / 100)) * item.quantity;
        orderCommissionStatus = 'pending';
      }
    });

    // Calculate potential commissions for order tracking metadata
    const buyerRefCommission = fullProductSubtotal * 0.005;
    const sellerRefCommission = fullProductSubtotal * 0.005;

    const isPssOrderRecord = hasPssCleared || currentCheckoutItems.some(item => isItemPssCleared(item) || item.product.isPss);
    const calculatedPssAmount = totalPssPaidAmount > 0 
      ? totalPssPaidAmount 
      : (isPssOrderRecord ? fullProductSubtotal : undefined);

    const generatedId = `O-${Math.floor(10000 + Math.random() * 90000)}`;
    
    // Format cart items with actual cleared/effective prices
    const processedCart: CartItem[] = currentCheckoutItems.map(item => {
      const isCleared = isItemPssCleared(item);
      const effectivePrice = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
      return {
        product: {
          ...item.product,
          price: effectivePrice, // Real price so buyer and seller see the actual product amount paid into escrow!
          pssPrice: effectivePrice
        },
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        selectedColor: item.selectedColor,
        selectedVariants: item.selectedVariants ? { ...item.selectedVariants } : undefined,
        isPssCleared: isCleared,
        pssClearedPrice: effectivePrice
      };
    });

    // Build Single-Seller Order for V1 (Cart -> Single Seller -> Checkout -> Order -> Seller Acceptance -> Delivery)
    const singleSellerOrder = createSingleSellerOrder({
      orderId: generatedId,
      cart: processedCart,
      deliveryFee,
      deliveryFeePaidBy,
      deliveryOption,
      address,
      buyerName: buyerName || authState.user?.name || 'Kofi Mensah',
      buyerPhone: buyerPhone || authState.user?.phone || '+234 803 123 4567',
      buyerId: authState.user?.id,
      marketsList: markets,
      deliveryConfig: deliveryPricingConfig,
      platformFeeConfig: platformFeeConfig,
      isPssOrder: isPssOrderRecord,
      pssAmountPaid: calculatedPssAmount,
      checkoutAmountPaid: amountDebitedNow
    });

    const isCurrentSeller = Boolean(
      (singleSellerOrder.sellerId && singleSellerOrder.sellerId === authState.user?.id) ||
      (singleSellerOrder.sellerName && authState.user?.name && singleSellerOrder.sellerName.toLowerCase() === authState.user.name.toLowerCase())
    );

    const newOrder: Order = {
      ...singleSellerOrder,
      total: totalOrderEscrow, // True total escrow amount (PSS amount paid + delivery fee)
      resellerId: orderResellerId,
      resellerName: orderResellerName,
      commissionAmount: orderCommissionAmount > 0 ? orderCommissionAmount : undefined,
      commissionStatus: orderCommissionStatus,
      commissionsCredited: false,
      buyerRefCommission: buyerRefCommission > 0 ? buyerRefCommission : undefined,
      sellerRefCommission: sellerRefCommission > 0 ? sellerRefCommission : undefined,
      isSellerOrder: isCurrentSeller
    };

    const primaryItem = currentCheckoutItems[0];
    if (!primaryItem) {
      return false;
    }

    // Genuinely wire to backend orders/checkout BEFORE updating UI or showing success
    let backendOrderId = generatedId;
    try {
      const res = await api.orders.checkout({
        client_order_id: generatedId,
        order_id: generatedId,
        listing_id: primaryItem.product.id,
        quote_id: primaryItem.product.quoteId || undefined,
        request_id: primaryItem.product.requestId || undefined,
        quantity: primaryItem.quantity || 1,
        total_price: totalOrderEscrow,
        items: currentCheckoutItems.map(item => ({
          listing_id: item.product.id,
          quote_id: item.product.quoteId || undefined,
          request_id: item.product.requestId || undefined,
          quantity: item.quantity || 1,
          // Only the listing the reseller's link pointed at earns them commission
          reseller_id: (item as any).resellerId || resellerReferrals[item.product.id]?.resellerId || undefined
        })),
        delivery_address: address,
        delivery_method: deliveryOption === 'pickup' ? 'hand_to_hand_pickup' : 'rider_dispatch',
        payment_method: paymentMethod,
        coupon_code: couponCode || undefined,
        reseller_id: orderResellerId,
        buyer_name: buyerName || authState.user?.name || 'Market Customer',
        buyer_email: authState.user?.email || 'customer@marketplaza.ng',
        buyer_phone: buyerPhone || authState.user?.phone || ''
      } as any);

      if (!res?.status || !res?.data?.order_id) {
        showToast(res?.message || 'Order could not be placed. Please try again.');
        refreshWalletStatus();
        return false;
      }

      backendOrderId = res.data.order_id;
      const gp = res.data.grab_poster;
      // Buyer LGA, then state, then the city typed at checkout ("street, city"); never a country-wide label
      const checkoutCity = address.split(',').map(part => part.trim()).filter(Boolean).slice(-1)[0] || '';
      const fallbackLoc =
        (authState.user as any)?.local_government_area ||
        (authState.user as any)?.state ||
        checkoutCity ||
        '';
      const variantParts = [
        primaryItem.selectedColor,
        primaryItem.selectedSize,
        ...(primaryItem.selectedVariants ? Object.values(primaryItem.selectedVariants) : []),
      ].filter(Boolean);
      setGrabPosterData({
        productName: primaryItem.product.name,
        productImage: primaryItem.product.image || (primaryItem.product.images?.[0] ?? ''),
        variantText: variantParts.join(' / ') || undefined,
        rank: Number(gp?.rank) > 0 ? Number(gp.rank) : 1,
        locationLabel: gp?.location_label || fallbackLoc,
        orderId: backendOrderId || undefined,
      });

      const checkoutLink = res?.data?.checkout_url || res?.data?.authorization_url;
      if (paymentMethod === 'bachs' && checkoutLink) {
        window.open(checkoutLink, '_blank');
      }
    } catch (err) {
      console.error('Checkout error:', err);
      showToast('Could not connect to server to complete order.');
      return false;
    }

    const confirmedOrder: Order = {
      ...newOrder,
      id: backendOrderId
    };
    setOrders(prev => [confirmedOrder, ...prev]);
    setLatestOrderId(backendOrderId);
    refreshOrders();
    refreshWalletStatus();
    
    // Deduct stock for each product in the current checkout
    setProducts(currProducts => currProducts.map(p => {
      const cartItem = currentCheckoutItems.find(item => item.product.id === p.id);
      if (cartItem) {
        const currentStock = typeof p.stock === 'number' ? p.stock : (p.stock !== undefined && p.stock !== null ? Number(p.stock) : 0);
        const newStock = Math.max(0, currentStock - cartItem.quantity);
        return {
          ...p,
          stock: newStock
        };
      }
      return p;
    }));

    // Handle payment balance & transaction records based on payment method
    if (paymentMethod === 'wallet' && amountDebitedNow > 0) {
      setWalletBalance(prev => Math.max(0, prev - amountDebitedNow));
      setTransactions(prev => [
        {
          id: `t-pay-${Date.now()}`,
          type: 'payment',
          amount: amountDebitedNow,
          date: 'Just Now',
          reference: `REF-${Math.floor(10000 + Math.random() * 90000)}`,
          description: hasPssCleared 
            ? `Escrow Delivery Fee Payment for Order #${backendOrderId}`
            : `Escrow Secure Order Payment`
        },
        ...prev
      ]);
    } else if (paymentMethod === 'bachs' && amountDebitedNow > 0) {
      setTransactions(prev => [
        {
          id: `t-pay-${Date.now()}`,
          type: 'payment',
          amount: amountDebitedNow,
          date: 'Just Now',
          reference: `BACHS-${Math.floor(10000 + Math.random() * 90000)}`,
          description: hasPssCleared 
            ? `Bachs Gateway Delivery Fee for Order #${backendOrderId}`
            : `Bachs Gateway Order Payment`
        },
        ...prev
      ]);
    }

    if (hasPssCleared) {
      addNotification({
        id: `n-pay-${Date.now()}`,
        title: 'PSS Order Dispatched',
        body: `Order #${backendOrderId} is active! Total escrow amount of ${currencySymbol}${totalOrderEscrow.toLocaleString()} (${currencySymbol}${totalPssPaidAmount.toLocaleString()} paid via PSS + ${currencySymbol}${amountDebitedNow.toLocaleString()} delivery) is secured in Escrow.`,
        type: 'order',
        dedupeKey: `pay_${backendOrderId}`
      });

      showToast(`Order #${backendOrderId} placed! ${currencySymbol}${totalOrderEscrow.toLocaleString()} secured in Escrow (${currencySymbol}${totalPssPaidAmount.toLocaleString()} PSS + ${currencySymbol}${amountDebitedNow.toLocaleString()} delivery).`);
    } else if (paymentMethod === 'bachs') {
      addNotification({
        id: `n-pay-${Date.now()}`,
        title: 'Bachs Payment Secured in Escrow',
        body: `Payment of ${currencySymbol}${totalOrderEscrow.toLocaleString()} for order #${backendOrderId} was processed via Bachs Gateway and is secured in Genesis Shield Escrow.`,
        type: 'order',
        dedupeKey: `pay_${backendOrderId}`
      });

      showToast(`Order #${backendOrderId} placed! ${currencySymbol}${totalOrderEscrow.toLocaleString()} secured via Bachs Gateway in Escrow.`);
    } else {
      addNotification({
        id: `n-pay-${Date.now()}`,
        title: 'Order Payment Debited',
        body: `Payment of ${currencySymbol}${totalOrderEscrow.toLocaleString()} for order #${backendOrderId} was debited from your wallet and is held in secure Escrow.`,
        type: 'order',
        dedupeKey: `pay_${backendOrderId}`
      });

      showToast(`Order #${backendOrderId} placed! ${currencySymbol}${totalOrderEscrow.toLocaleString()} debited from wallet and held in Escrow.`);
    }

    // Update any matching PSS plans to completed/checked-out
    setUserPssPlans(prevPlans => prevPlans.map(p => {
      const isClearedMatch = currentCheckoutItems.some(item => 
        (item.pssPlanId && item.pssPlanId === p.id) ||
        (item.product.id === p.productId && (item.product.name.includes('(PSS 100% Cleared)') || item.isPssCleared)) ||
        (item.product.name.includes(p.productName || '---') && (item.product.name.includes('(PSS 100% Cleared)') || item.isPssCleared))
      );
      if (isClearedMatch) {
        return {
          ...p,
          status: 'completed',
          isCheckoutCompleted: true,
          orderId: backendOrderId
        };
      }
      return p;
    }));

    // Clear only checked-out items from cart, leaving other sellers' items intact
    setCart(prev => prev.filter(cItem => 
      !processedCart.some(pItem => 
        pItem.product.id === cItem.product.id &&
        pItem.selectedSize === cItem.selectedSize &&
        pItem.selectedColor === cItem.selectedColor
      )
    ));
    setCheckoutCartItems(null);
    setCheckoutActive(false);
    setSelectedProduct(null);
    setSuccessOverlayType('order');
    return true;
  };

  // Sandbox Administrative Simulator triggers
  const handleSimulateCommission = () => {
    // Generate simulated commission
    const commission = 2450;
    setPendingMonthlyEarnings(prev => prev + commission);
    setResellerEarnings(prev => prev + commission);
    addNotification({
      id: `n-com-${Date.now()}`,
      title: 'Reseller Commission Credited!',
      body: `You earned a ${currencySymbol}${commission} reseller commission! Credited to your Earning Card (Pending Monthly Earnings for Payday).`,
      type: 'commission',
      dedupeKey: `sim_comm_${Date.now()}`
    });
    showToast(`Success! You earned ${currencySymbol}${commission} Reseller Commission added to Earning Card.`);
  };

  const handleResetSandbox = () => {
    fetchAllListings(1, 500).then(res => setProducts(res)).catch(() => setProducts([]));
    setCart([]);
    setWalletBalance(0);
    setSavedProductIds([]);
    setTransactions([]);
    setOrders([]);
    setResellerEarnings(0);
    setResellerReferrals({});
    setEmptyStatesOverride(false);
    setSuccessOverlayType(null);
    setCurrencySymbol('₦');
    setCurrentTab('home');
    setAuthState(prev => {
      if (prev.user) {
        return {
          ...prev,
          user: {
            ...prev.user,
            sellerRole: 'none',
            isReseller: false,
            deliveryRole: 'none'
          }
        };
      }
      return prev;
    });
    showToast('Sandbox simulation state reset!');
  };

  const handleActivateReseller = async (): Promise<{ ok: boolean; message?: string }> => {
    if (authState.user?.isReseller) {
      showToast('You have already activated the Reseller Hub for this month.');
      return { ok: true };
    }
    try {
      const result = await api.resellers.activate();
      if (!result.status) throw new Error(result.message || 'Reseller activation failed.');
      const [wallet, transactions] = await Promise.all([
        api.wallet.getWallet().catch(() => null),
        api.wallet.getTransactions().catch(() => null)
      ]);
      if (wallet?.status && wallet.data?.balance !== undefined) setWalletBalance(Number(wallet.data.balance) || 0);
      const rows = transactions?.data?.transactions || transactions?.data;
      if (transactions?.status && Array.isArray(rows)) setTransactions(rows.map((tx: any) => ({
        id: String(tx.transaction_id || tx.id),
        type: tx.transaction_type === 'fund'
          ? 'deposit'
          : ['order_payout', 'referral_bonus', 'reseller_commission'].includes(tx.transaction_type)
            ? 'earning'
            : 'payment',
        amount: Number(tx.amount) || 0,
        date: tx.created_at ? new Date(tx.created_at).toLocaleDateString() : 'Recent',
        reference: tx.source_ref || tx.transaction_id || '',
        description: tx.description || 'Wallet transaction'
      })));
    } catch (error: any) {
      const msg = error?.message || 'Reseller activation failed. Please try again.';
      showToast(msg);
      return { ok: false, message: msg };
    }

    setAuthState(prev => {
      if (prev.user) {
        return {
          ...prev,
          user: {
            ...prev.user,
            isReseller: true
          }
        };
      }
      return prev;
    });
    addNotification({
      id: `n-reseller-${Date.now()}`,
      title: 'Reseller Activated!',
      body: 'You are now an active Marketplaza Reseller. Start sharing affiliate links to earn passive commissions!',
      dedupeKey: 'reseller_activated'
    });
    showToast('Reseller account successfully activated!');
    return { ok: true };
  };

  const handleActivateSeller = async (role: 'regular' | 'premium', fee: number, planIdOverride?: string) => {
    try {
      const result = await api.subscriptions.upgrade(planIdOverride || (role === 'premium' ? 'plan_plus' : 'plan_free'));
      if (!result.status) throw new Error(result.message || 'Seller activation failed.');
      const [wallet, transactions] = await Promise.all([api.wallet.getWallet(), api.wallet.getTransactions()]);
      if (wallet.status && wallet.data?.balance !== undefined) setWalletBalance(Number(wallet.data.balance) || 0);
      const rows = transactions.data?.transactions || transactions.data;
      if (transactions.status && Array.isArray(rows)) setTransactions(rows.map((tx: any) => ({
        id: String(tx.transaction_id || tx.id),
        type: tx.transaction_type === 'fund' ? 'deposit' : tx.transaction_type === 'order_payout' ? 'earning' : 'payment',
        amount: Number(tx.amount) || 0,
        date: tx.created_at ? new Date(tx.created_at).toLocaleDateString() : 'Recent',
        reference: tx.source_ref || tx.transaction_id || '',
        description: tx.description || 'Wallet transaction'
      })));
    } catch (error: any) {
      showToast(error?.message || 'Seller activation failed. Please try again.');
      return;
    }
    
    setAuthState(prev => {
      if (prev.user) {
        return {
          ...prev,
          user: {
            ...prev.user,
            sellerRole: role
          }
        };
      }
      return prev;
    });

    // Ensure blank slate for newly activated seller store - no dummy product reassignments
    addNotification({
      id: `n-seller-activate-${Date.now()}`,
      title: role === 'premium' ? 'Seller Plan Activated' : 'Store Activated',
      body: role === 'premium' 
        ? 'Your paid seller plan is active. Your new listing limit and plan features are ready to use.'
        : 'Your Regular Seller Store is now live on Marketplaza. Start listing your items today.',
      dedupeKey: `seller_act_${role}`
    });

    showToast(role === 'premium' ? 'Seller plan activated.' : 'Regular store activated.');
  };

  const handleActivateBuilder = (selectedCategory?: string) => {
    api.partners.activate().catch(() => {});
    const activationFee = subscriptionPricingConfig.partnerActivationFee;
    setWalletBalance(prev => Math.max(0, prev - activationFee));
    
    setTransactions(prev => [
      {
        id: `t-pay-partner-${Date.now()}`,
        type: 'payment',
        amount: activationFee,
        date: 'Just Now',
        reference: `PARTNER-${Math.floor(10000 + Math.random() * 90000)}`,
        description: 'Marketplaza Partner Activation Fee'
      },
      ...prev
    ]);

    setAuthState(prev => {
      if (prev.user) {
        return {
          ...prev,
          user: {
            ...prev.user,
            isBuilder: true,
            isBusinessPartner: true,
            isPartner: true,
            businessCategory: selectedCategory || prev.user.businessCategory || 'Fashion',
            businessLocation: prev.user.businessLocation || 'Lagos, Nigeria',
            pendingBuilderEarnings: prev.user.pendingBuilderEarnings ?? 11250,
            availableBuilderEarnings: prev.user.availableBuilderEarnings ?? 24000
          }
        };
      }
      return prev;
    });

    addNotification({
      id: `n-partner-act-${Date.now()}`,
      title: 'Partner Account Activated!',
      body: 'Welcome to Marketplaza Partner! Access your workspace to build your seller network, track GMV, and manage commissions.',
      dedupeKey: 'partner_activated'
    });

    showToast('Marketplaza Partner activated!');
    setShowBecomeBuilder(false);
    setShowBuilderDashboard(true);
  };

  const handleOpenBuilderHub = () => {
    if (authState.user?.isBuilder) {
      setShowBuilderDashboard(true);
    } else {
      setShowBecomeBuilder(true);
    }
  };

  const handleTriggerDeliveryPartner = (data: { 
    fullName: string; 
    phone: string; 
    vehicle: string; 
    area: string;
    selfieUrl?: string;
    governmentIdUrls?: string[];
    governmentIdType?: string;
  }) => {
    setDeliveryPartnerInfo(data);

    // Save pending application with identity verification records directly into deliveryAgents array for Admin Dashboard
    const pendingAgent: DeliveryAgentAccount = {
      id: `agent-applicant-${Date.now()}`,
      name: data.fullName,
      phone: data.phone,
      vehicle: data.vehicle,
      vehicleType: data.vehicle,
      location: data.area,
      status: 'pending',
      verificationStatus: 'pending',
      selfieUrl: data.selfieUrl,
      governmentIdUrls: data.governmentIdUrls || [],
      governmentIdType: data.governmentIdType || 'National ID Card (NIN)',
      joinedDate: 'Jul 23, 2026'
    };

    setDeliveryAgents(prev => {
      const filtered = prev.filter(a => a.phone !== data.phone && a.name !== data.fullName);
      return [pendingAgent, ...filtered];
    });

    setAuthState(prev => {
      if (prev.user) {
        return {
          ...prev,
          user: {
            ...prev.user,
            deliveryRole: 'pending'
          }
        };
      }
      return prev;
    });
    addNotification({
      id: `n-delivery-pending-${Date.now()}`,
      title: 'Delivery Application Submitted',
      body: `Your courier profile and identity verification documents are under review. Name: ${data.fullName}, Vehicle: ${data.vehicle}.`,
      dedupeKey: `delivery_submit_${data.phone}`
    });
    // Genuinely wire to backend deliveries/registerAgent
    api.deliveries.registerAgent({
      vehicle_type: data.vehicle || 'Motorcycle',
      vehicle_plate_number: 'LG-123-ABC',
      coverage_state: 'Lagos',
      coverage_lga: data.area || 'Ikeja'
    }).catch(() => {});

    showToast('Courier application & identity verification submitted!');
  };

  const handleSimulateReferredSignup = (referrerId: string) => {
    setAuthState(prev => {
      if (prev.user) {
        const currentCount = prev.user.totalReferredCount ?? 250;
        return {
          ...prev,
          user: {
            ...prev.user,
            totalReferredCount: currentCount + 1
          }
        };
      }
      return prev;
    });

    addNotification({
      id: `n-ref-join-${Date.now()}`,
      title: 'New Referral Joined!',
      body: `A new user created an account on Marketplaza using your referral link (${referrerId})! You will earn passive commissions from all their marketplace transactions & subscriptions.`,
      type: 'commission',
      dedupeKey: `ref_join_${Date.now()}`
    });

    showToast('New user joined Marketplaza using your referral link!');
  };

  const handleAdminApproveDelivery = (status: 'approved' | 'rejected') => {
    setAuthState(prev => {
      if (prev.user) {
        return {
          ...prev,
          user: {
            ...prev.user,
            deliveryRole: status
          }
        };
      }
      return prev;
    });

    if (deliveryPartnerInfo) {
      setDeliveryAgents(prev => prev.map(a => {
        if (a.name === deliveryPartnerInfo.fullName || a.phone === deliveryPartnerInfo.phone) {
          return {
            ...a,
            status,
            verificationStatus: status === 'approved' ? 'approved' : 'rejected',
            approvalDate: status === 'approved' ? 'Jul 23, 2026' : a.approvalDate
          };
        }
        return a;
      }));
    }

    addNotification({
      id: `n-delivery-approve-${Date.now()}`,
      title: status === 'approved' ? 'Delivery Profile Approved!' : 'Delivery Profile Declined',
      body: status === 'approved' 
        ? 'Congratulations! Your dispatcher profile is approved. You can now accept deliveries from the Delivery Hub.' 
        : 'Your dispatch profile was declined by administration. Please review and update your information.',
      dedupeKey: `delivery_app_${status}`
    });
    showToast(`Courier application ${status === 'approved' ? 'Approved' : 'Declined'} successfully!`);
  };

  const handleTransferEarnings = (amount: number, source: 'reseller' | 'courier' | 'partner' | 'seller_referrer' | 'buyer_referrer' = 'reseller') => {
    setWalletBalance(prev => prev + amount);
    setTotalEarned(prev => prev + amount);
    if (source === 'reseller') {
      setResellerEarnings(0);
    }
    
    let description = 'Earnings Claimed';
    if (source === 'reseller') {
      description = 'Reseller Affiliate Earnings Claimed';
    } else if (source === 'partner' || source === 'seller_referrer') {
      description = 'Partner GMV & Seller Referrer Commission Claimed';
    } else if (source === 'buyer_referrer') {
      description = 'Buyer Referrer Commission Claimed';
    } else if (source === 'courier') {
      description = 'Courier Dispatch Earnings Claimed';
    }

    setTransactions(prev => [
      {
        id: `t-earn-${Date.now()}`,
        type: 'earning',
        amount,
        date: 'Just Now',
        reference: `REF-${Math.floor(10000 + Math.random() * 90000)}`,
        description
      },
      ...prev
    ]);
    addNotification({
      id: `n-earn-${Date.now()}`,
      title: 'Earnings Claimed!',
      body: `Successfully transferred ${currencySymbol}${amount.toLocaleString()} to your main wallet balance.`,
      dedupeKey: `earn_claimed_${amount}_${Date.now()}`
    });
  };

  // Dynamic products list matching empty-states toggler
  const activeProducts = emptyStatesOverride ? [] : products.filter(p => !p.isPaused);
  const activeNotifications = emptyStatesOverride ? [] : notifications;
  const activeOrders = emptyStatesOverride ? [] : orders;
  // PSS products do not follow normal checkout unless payments are 100% cleared
  const activeCart = (emptyStatesOverride ? [] : cart).filter(item => {
    const isPss = item.product.productType === 'pss' || item.product.isPss || !!item.product.pssPrice || item.product.category?.toLowerCase() === 'pss';
    const isClearedForDelivery = item.isPssCleared === true || item.product.name.includes('(PSS 100% Cleared)');
    return !isPss || isClearedForDelivery;
  });

  const isDarkCanvas = true;

  if (currentPath === '/verify_account' || currentPath === '/verify-account') {
    return (
      <VerifyAccountPage
        onVerified={setAuthState}
        onBackToMarketplace={() => {
          window.history.pushState({}, '', '/');
          setCurrentPath('/');
        }}
      />
    );
  }

  return (
    <div id="marketplaza-root-canvas" className="w-full h-full min-h-[100dvh] flex flex-col font-sans antialiased select-none overflow-x-hidden relative bg-[#0B0B0E] text-white">
      
      {/* 1. Production Responsive Web & Mobile App Shell */}
      <PhoneFrame 
        currency={currencySymbol} 
        isDark={true}
      >
        
        {/* Public standalone pages (accessible without login) */}
        {currentPath === '/delete' || currentPath === '/data-deletion' ? (
          <DataDeletionPage 
            theme={theme} 
            onBackToHome={() => {
              window.history.pushState({}, '', '/');
              setCurrentPath('/');
            }} 
          />
        ) : currentPath === '/unsubscribe' ? (
          <EmailUnsubscribePage 
            theme={theme} 
            onBackToHome={() => {
              window.history.pushState({}, '', '/');
              setCurrentPath('/');
            }} 
          />
        ) : (
          
          /* Main application view - Open to all guests & authenticated members */
          <div className={`flex-1 flex flex-col overflow-hidden relative transition-colors duration-300 ${
            theme === 'dark' || (currentTab === 'home' && (feedMode === 'tiktok' || feedMode === 'tinder')) ? 'bg-[#0a0a0c]' : 'bg-white'
          }`}>
            
            {/* Desktop Full-Width Web Application Header (Hidden on mobile touch screens) */}
            <header className={`hidden md:flex items-center justify-between px-6 lg:px-8 h-16 border-b z-30 shrink-0 select-none transition-colors duration-200 ${
              theme === 'dark' ? 'bg-[#101014] border-neutral-800/80 text-white' : 'bg-white border-neutral-200 text-neutral-900 shadow-xs'
            }`}>
                  {/* 1. Left Brand Identity */}
                  <div className="flex items-center gap-4 shrink-0">
                    <button 
                      onClick={() => handleNavigateTab('home')}
                      className="flex items-center gap-2.5 cursor-pointer group"
                    >
                      <img 
                        src={shieldLogoImg} 
                        alt="Marketplaza Logo" 
                        className="w-8 h-8 rounded-xl object-contain bg-black border border-white/20 shadow-xs group-hover:scale-105 transition-transform"
                        referrerPolicy="no-referrer"
                      />
                      <div className="flex flex-col text-left">
                        <span className={`font-display font-black text-lg tracking-tight leading-none ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                          Market<span className="text-[#FF6B00]">plaza</span>
                        </span>
                        <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest leading-tight">
                          Street Economy
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* 2. Centralized Uncluttered Navigation Bar */}
                  <nav className="flex-1 flex justify-center items-center gap-1 sm:gap-1.5 max-w-2xl mx-auto px-2">
                    <button
                      onClick={() => handleNavigateTab('home')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        currentTab === 'home'
                          ? 'bg-[#FF6B00] text-white shadow-xs'
                          : theme === 'dark'
                            ? 'text-neutral-300 hover:text-white hover:bg-neutral-800/60'
                            : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                      }`}
                    >
                      <Home className="w-3.5 h-3.5" />
                      <span>Explore</span>
                    </button>

                    <button
                      onClick={() => handleNavigateTab('markets')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        currentTab === 'markets'
                          ? 'bg-[#FF6B00] text-white shadow-xs'
                          : theme === 'dark'
                            ? 'text-neutral-300 hover:text-white hover:bg-neutral-800/60'
                            : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                      }`}
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>Markets</span>
                    </button>

                    <button
                      onClick={() => {
                        if (!authState.isAuthenticated) {
                          setShowAuthModal(true);
                          return;
                        }
                        handleNavigateTab('services');
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        currentTab === 'services'
                          ? 'bg-[#FF6B00] text-white shadow-xs'
                          : theme === 'dark'
                            ? 'text-neutral-300 hover:text-white hover:bg-neutral-800/60'
                            : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                      }`}
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Services</span>
                    </button>

                    {/* 4. Sell (Only visible if authenticated and confirmed seller) */}
                    {isSeller && (
                      <button
                        onClick={() => handleNavigateTab('sell')}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          currentTab === 'sell'
                            ? 'bg-[#FF6B00] text-white shadow-xs'
                            : 'text-[#FF6B00] bg-[#FF6B00]/10 hover:bg-[#FF6B00]/20'
                        }`}
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Sell</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        if (!authState.isAuthenticated) {
                          setShowAuthModal(true);
                          return;
                        }
                        handleNavigateTab('orders');
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        currentTab === 'orders'
                          ? 'bg-[#FF6B00] text-white shadow-xs'
                          : theme === 'dark'
                            ? 'text-neutral-300 hover:text-white hover:bg-neutral-800/60'
                            : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                      }`}
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>Orders</span>
                    </button>

                    <button
                      onClick={() => { 
                        if (!authState.isAuthenticated) {
                          setShowAuthModal(true);
                          return;
                        }
                        handleNavigateTab('profile');
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        currentTab === 'profile'
                          ? 'bg-[#FF6B00] text-white shadow-xs'
                          : theme === 'dark'
                            ? 'text-neutral-300 hover:text-white hover:bg-neutral-800/60'
                            : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
                      }`}
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Profile</span>
                    </button>
                  </nav>

                  {/* 3. Right Utilities: Escrow Badge, Cart, Bell, Profile */}
                  <div className="flex items-center gap-3 shrink-0">
                {/* DepMi-style Buyer Protection Badge */}
                <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-bold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Escrow Safe Payment</span>
                </div>

                {/* Cart Action */}
                <button
                  onClick={handleOpenCart}
                  className={`relative p-2.5 rounded-xl transition-all cursor-pointer ${
                    theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-neutral-800'
                  }`}
                  title="View Shopping Bag"
                >
                  <ShoppingBag className="w-5 h-5 stroke-[2]" />
                  {activeCart.length > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-[#FF6B00] text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-xs">
                      {activeCart.length}
                    </span>
                  )}
                </button>

                {/* Notifications Action */}
                <button
                  onClick={() => setShowNotificationsDrawer(true)}
                  className={`relative p-2.5 rounded-xl transition-all cursor-pointer ${
                    theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-neutral-800'
                  }`}
                  title="Notifications"
                >
                  <Bell className="w-5 h-5 stroke-[2]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-[#FF6B00] text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-xs animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Side Navigation Menu Action */}
                <button
                  type="button"
                  onClick={() => setIsSideMenuOpen(true)}
                  className={`relative p-2.5 rounded-xl transition-all cursor-pointer ${
                    theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-neutral-800'
                  }`}
                  title="Open Navigation Menu"
                  aria-label="Open Navigation Menu"
                >
                  <Menu className="w-5 h-5 stroke-[2]" />
                </button>

                {/* User Profile / Sign In */}
                {!authState.isAuthenticated ? (
                  <div className="flex items-center gap-2 pl-2">
                    <button
                      onClick={() => setShowAuthModal(true)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-neutral-300 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                    >
                      Sign In
                    </button>
                    <button
                      onClick={() => setShowAuthModal(true)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-[#E56000] text-white shadow-md active:scale-95 transition-all cursor-pointer"
                    >
                      Register
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => handleNavigateTab('profile')}
                    className="flex items-center gap-2 pl-2 cursor-pointer group"
                    title="View Profile"
                  >
                    <img
                      src={authState.user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                      alt={authState.user?.name || 'User'}
                      className="w-8 h-8 rounded-full object-cover border-2 border-[#FF6B00]/40 group-hover:border-[#FF6B00] transition-colors"
                    />
                    <div className="hidden xl:flex flex-col text-left">
                      <span className={`text-xs font-bold leading-tight ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                        {authState.user?.name?.split(' ')[0] || 'Member'}
                      </span>
                      <span className="text-[10px] text-neutral-400 font-semibold leading-tight capitalize">
                        {authState.user?.sellerRole || 'Buyer'}
                      </span>
                    </div>
                  </button>
                )}
              </div>
            </header>

            {/* Core Tab View Selector */}
            <div className="flex-1 flex flex-col overflow-hidden relative">
              <PullToRefresh 
                onRefresh={handleGlobalRefresh} 
                theme={theme}
                disabled={currentTab === 'home' && feedMode === 'tiktok'}
              >
                {(currentPath === '/track' || currentPath.startsWith('/track/')) ? (
                  <OrderTrackingPage
                    initialOrderId={currentPath.startsWith('/track/') ? decodeURIComponent(currentPath.slice('/track/'.length).split('/')[0] || '') : ''}
                    orders={activeOrders}
                    currencySymbol={currencySymbol}
                    theme={theme}
                    isAuthenticated={authState.isAuthenticated}
                    onBack={() => handleNavigateTab('orders')}
                    onOpenInOrders={(oid) => {
                      setAutoOpenOrderId(oid);
                      handleNavigateTab('orders');
                    }}
                    onRequireAuth={() => setShowAuthModal(true)}
                  />
                ) : (
                <>
                {currentTab === 'home' && (
                <Homepage 
                  markets={markets}
                  products={activeProducts}
                  isLoadingListings={isListingsLoading}
                  savedProductIds={savedProductIds}
                  toggleSaveProduct={toggleSaveProduct}
                  onSelectProduct={handleSelectProduct}
                  onOpenNotifications={() => {
                    setShowNotificationsDrawer(true);
                  }}
                  onOpenSideMenu={() => setIsSideMenuOpen(true)}
                  onTriggerCheckout={(p) => handleTriggerBuyNow(p)}
                  onAddToCart={(p) => handleAddToCart(p, false, 1)}
                  onOpenCart={handleOpenCart}
                  cartCount={activeCart.length}
                  onNavigateToRequests={() => handleNavigateTab('requests')}
                  onTriggerResell={(p) => {
                    if (authState.user?.isReseller) {
                      setResellProductModal(p);
                    } else {
                      setBecomeResellerProduct(p);
                    }
                  }}
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  selectedCategory={selectedCategory}
                  setSelectedCategory={setSelectedCategory}
                  selectedState={selectedState}
                  setSelectedState={handleSetSelectedState}
                  selectedCity={selectedCity}
                  setSelectedCity={handleSetSelectedCity}
                  categories={categories}
                  currencySymbol={currencySymbol}
                  unreadNotificationsCount={unreadCount}
                  onOpenMessages={() => setShowConversationsModal(true)}
                  unreadMessagesCount={unreadMessagesCount}
                  onOpenSell={() => {
                    setSellTabInitialSection('growth');
                    setCurrentTab('sell');
                  }}
                  onCopyLink={showToast}
                  feedMode={feedMode}
                  setFeedMode={handleSetFeedMode}
                  theme={theme}
                  isGuest={authState.user?.isGuest}
                  onRedirectToLogin={() => {
                    setAuthState({ isAuthenticated: false, step: 'login', user: null });
                    showToast('Please sign in to use this feature');
                  }}
                  reviews={reviews}
                  billboardCampaigns={billboardCampaigns}
                  onRecordBillboardImpression={handleRecordBillboardImpression}
                  onRecordBillboardClick={handleRecordBillboardClick}
                  onOpenCreateBillboardAd={() => {
                    setShowCreateBillboardModal(true);
                  }}
                  billboardRotationIntervalSeconds={billboardPricingConfig.rotationIntervalSeconds}
                  billboardMaxActiveAds={billboardPricingConfig.maxActiveAds}
                  sponsoredCampaigns={sponsoredCampaigns}
                  onRecordSponsoredClick={handleRecordSponsoredClick}
                  currentUser={authState.user}
                  totalEarned={totalEarned}
                  onOpenShare={(p) => setSharingProduct(p)}
                  homeClickTimestamp={homeClickTimestamp}
                  onViewUserProfile={handleOpenPublicProfile}
                  isFollowingSeller={isFollowingSeller}
                  onToggleFollowSeller={handleToggleFollow}
                  onTriggerPss={(p) => setActivePssProduct(p)}
                  onOpenCommunityGroup={(g) => setActiveCommunityGroup(g)}
                  onOpenPssPlansDashboard={() => setIsPssPlansDashboardOpen(true)}
                  userPssPlans={userPssPlans}
                  communityPssGroups={communityPssGroups}
                />
              )}

              {currentTab === 'markets' && (
                <MarketsTab 
                  markets={markets}
                  products={activeProducts}
                  onSelectProduct={handleSelectProduct}
                  savedProductIds={savedProductIds}
                  toggleSaveProduct={toggleSaveProduct}
                  onTriggerCheckout={(p) => handleTriggerBuyNow(p)}
                  onAddToCart={(p) => handleAddToCart(p, false, 1)}
                  onOpenCart={handleOpenCart}
                  cartCount={activeCart.length}
                  onTriggerPss={(p) => setActivePssProduct(p)}
                  onTriggerResell={(p) => {
                    if (authState.user?.isReseller) {
                      setResellProductModal(p);
                    } else {
                      setBecomeResellerProduct(p);
                    }
                  }}
                  currencySymbol={currencySymbol}
                  reviews={reviews}
                  theme={theme}
                  sponsoredCampaigns={sponsoredCampaigns}
                  onRecordSponsoredClick={handleRecordSponsoredClick}
                  onOpenShare={(p) => setSharingProduct(p)}
                />
              )}

              {currentTab === 'sell' && (
                !isSeller ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto my-16 select-none">
                    <div className="w-16 h-16 rounded-2xl bg-[#FF6B00]/10 border border-[#FF6B00]/20 flex items-center justify-center text-[#FF6B00] mb-4 shadow-xs">
                      <Store className="w-8 h-8" />
                    </div>
                    <h2 className="text-xl font-black font-display tracking-tight text-neutral-900 dark:text-white">
                      {!authState.isAuthenticated ? 'Seller Studio Access' : 'Open Your Marketplaza Shop'}
                    </h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-2 leading-relaxed">
                      {!authState.isAuthenticated
                        ? 'Sign in or create an account to open your shop and start selling on Marketplaza.'
                        : 'Become a Marketplaza seller to list products, accept escrow-protected orders, and grow across Africa.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (!authState.isAuthenticated) {
                          setShowAuthModal(true);
                        } else {
                          openBecomeSellerPage();
                        }
                      }}
                      className="mt-6 px-6 py-2.5 rounded-xl text-xs font-bold bg-[#FF6B00] text-white shadow-md hover:bg-orange-600 transition-all cursor-pointer"
                    >
                      {!authState.isAuthenticated ? 'Sign In / Register' : 'Open a Shop (Become a Seller)'}
                    </button>
                  </div>
                ) : (
                <SellTab 
                  products={products}
                  onAddProduct={handleAddProductListing}
                  markets={markets}
                  categories={categories}
                  sellerLocations={sellerLocations}
                  currencySymbol={currencySymbol}
                  onSelectProduct={handleSelectProduct}
                  onRemoveProduct={handleRemoveProductListing}
                  sellerRole={authState.user?.sellerRole || 'none'}
                  sellerName={authState.user?.name}
                  sellerId={authState.user?.id || authState.user?.marketplazaId || 'current_user'}
                  currentUserName={authState.user?.name}
                  onActivateSeller={handleActivateSeller}
                  walletBalance={walletBalance}
                  autoOpenUpgrade={autoOpenSellerUpgrade}
                  onClearAutoOpenUpgrade={() => setAutoOpenSellerUpgrade(false)}
                  initialDashboardSection={sellTabInitialSection}
                  onClearInitialDashboardSection={() => setSellTabInitialSection('orders')}
                  onOpenUpgradePage={openBecomeSellerPage}
                  onFundWallet={(amount) => handleDepositFunds(amount, 'Merchant Seller Store Funding')}
                  theme={theme}
                  orders={orders}
                  onUpdateProduct={handleUpdateProductListing}
                  onUpdateOrderStatus={handleUpdateOrderStatus}
                  onShowToast={showToast}
                  deliveryAgents={deliveryAgents}
                  verificationRequest={businessVerifications.find(v => v.sellerId === (authState.user?.id || 'current_user') || v.sellerName === 'Amina Textiles & Co.' || v.sellerName === 'Guest Merchant (You)' || (authState.user?.name && v.sellerName.toLowerCase() === authState.user.name.toLowerCase())) || null}
                  onSubmitVerification={handleSubmitVerification}
                  onNavigateToWallet={handleNavigateToWalletDeposit}
                  premiumSellerFee={subscriptionPricingConfig.premiumSellerMonthlyFee}
                  isWalletActive={isWalletActive}
                  onActivateWallet={handleOpenWalletActivation}
                  onOpenAdsModal={(tab) => {
                    if (tab === 'brand') setInitialAdsTab('billboard');
                    else if (tab === 'reach') setInitialAdsTab('offsite');
                    else setInitialAdsTab('sponsored');
                    setShowAdsModal(true);
                  }}
                  onOpenChat={handleOpenCommunication}
                />
                )
              )}

              {currentTab === 'wallet' && (
                <WalletTab 
                  balance={walletBalance}
                  transactions={transactions}
                  onDeposit={handleDepositFunds}
                  onWithdraw={handleWithdrawFunds}
                  currencySymbol={currencySymbol}
                  theme={theme}
                  user={authState.user}
                  isPayday={isPayday}
                  pendingEarnings={pendingMonthlyEarnings}
                  totalEarned={totalEarned}
                  onClaimMonthlyEarnings={handleClaimMonthlyEarnings}
                  onShowToast={showToast}
                  autoOpenDeposit={autoOpenWalletDeposit}
                  onCloseDeposit={() => setAutoOpenWalletDeposit(false)}
                  walletStatus={walletStatus}
                  walletRecord={walletRecord}
                  onWalletStatusChange={(newWallet, newStatus) => {
                    setWalletRecord(newWallet);
                    setWalletStatus(newStatus);
                  }}
                />
              )}

              {currentTab === 'profile' && (
                !authState.isAuthenticated ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto my-16">
                    <div className="w-16 h-16 rounded-2xl bg-[#FF6B00]/10 border border-[#FF6B00]/20 flex items-center justify-center text-[#FF6B00] mb-4 shadow-sm">
                      <User className="w-8 h-8" />
                    </div>
                    <h3 className={`text-lg font-black mb-1.5 ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                      Sign in to View Your Profile
                    </h3>
                    <p className="text-xs text-neutral-500 mb-6 leading-relaxed">
                      Log in to access your orders, track escrow delivery, manage your shop, and edit your profile details.
                    </p>
                    <div className="flex items-center gap-3 w-full">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthState({ isAuthenticated: false, step: 'login', user: null });
                          setShowAuthModal(true);
                        }}
                        className="flex-1 py-3 px-4 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-orange-600 text-white shadow-md transition-all cursor-pointer"
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthState({ isAuthenticated: false, step: 'signup', user: null });
                          setShowAuthModal(true);
                        }}
                        className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          theme === 'dark' ? 'border-neutral-700 bg-neutral-800 text-white hover:bg-neutral-700' : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
                        }`}
                      >
                        Create Account
                      </button>
                    </div>
                  </div>
                ) : (
                  <ProfileTab 
                    user={authState.user}
                    onLogout={handleLogout}
                  onSwitchTab={handleNavigateTab}
                  savedProducts={savedProducts}
                  onToggleSaveProduct={toggleSaveProduct}
                  onSelectProduct={handleSelectProduct}
                  orders={activeOrders}
                  currencySymbol={currencySymbol}
                  onSelectCurrency={setCurrencySymbol}
                  theme={theme}
                  themeMode={themeMode}
                  onChangeThemeMode={setThemeMode}
                  onToggleTheme={() => setThemeMode(prev => prev === 'dark' ? 'light' : 'dark')}
                  onOpenResellerDashboard={() => {
                    if (authState.user?.isReseller) {
                      setShowResellerDashboard(true);
                    } else {
                      openBecomeResellerPage();
                    }
                  }}
                  onOpenDeliveryDashboard={openBecomeDeliveryPage}
                  activeWorkspace={activeWorkspace}
                  onRefreshProfile={() => {
                    api.auth.getUser().then((res: any) => {
                      if (!res?.status || !res.data) return;
                      const u = res.data;
                      setAuthState(prev => prev.user ? {
                        ...prev,
                        user: {
                          ...prev.user,
                          isReseller: Boolean(u.isReseller ?? Number(u.is_reseller)),
                          resellerExpiresAt: u.reseller_expires_at ?? null,
                        }
                      } : prev);
                    }).catch(() => {});
                  }}
                  onSelectWorkspace={(ws) => {
                    setActiveWorkspace(ws);
                    showToast(`Workspace switched to ${ws === 'seller' ? 'Seller Studio' : ws === 'reseller' ? 'Reseller Hub' : 'Delivery Hub'}`);
                  }}
                  onOpenBecomeSeller={openBecomeSellerPage}
                  onOpenBecomeArtisan={() => {
                    setShowBecomeArtisan(true);
                  }}
                  onOpenBuilderHub={handleOpenBuilderHub}
                  onOpenAdminDashboard={() => {
                    const isProdHost = typeof window !== 'undefined' && window.location.hostname.toLowerCase().endsWith('marketplaza.ng');
                    window.open(isProdHost ? 'https://xadmin.marketplaza.ng' : '/admin/', '_blank');
                  }}
                  autoOpenOrderId={autoOpenOrderId}
                  onClearAutoOpenOrder={() => setAutoOpenOrderId(null)}
                  onUpdateOrderStatus={handleUpdateOrderStatus}
                  reviews={reviews}
                  reviewedOrderIds={reviewedOrderIds}
                  onAddReview={handleAddReview}
                  onSimulateReferredSignup={handleSimulateReferredSignup}
                  onOpenPublicProfile={handleOpenPublicProfile}
                  followingNames={followingNames}
                  onToggleFollow={handleToggleFollow}
                  followedAlertsEnabled={followedAlertsEnabled}
                  onToggleFollowedAlerts={() => setFollowedAlertsEnabled(prev => !prev)}
                  businessVerifications={businessVerifications}
                  feedMode={feedMode}
                  onSetFeedMode={handleSetFeedMode}
                  onOpenMessages={() => setShowConversationsModal(true)}
                  onUpdateUser={(updated) => {
                    setAuthState(prev => {
                      const updatedUser = prev.user ? { ...prev.user, ...updated } : null;
                      try {
                        const savedAuth = localStorage.getItem('marketplaza_auth_state');
                        if (savedAuth && updatedUser) {
                          const parsed = JSON.parse(savedAuth);
                          parsed.user = { ...parsed.user, ...updated };
                          localStorage.setItem('marketplaza_auth_state', JSON.stringify(parsed));
                        }
                      } catch {}
                      return {
                        ...prev,
                        user: updatedUser
                      };
                    });
                  }}
                  onShowToast={showToast}
                />
                )
              )}

              {currentTab === 'orders' && (
                !authState.isAuthenticated ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto my-16">
                    <div className="w-16 h-16 rounded-2xl bg-[#FF6B00]/10 border border-[#FF6B00]/20 flex items-center justify-center text-[#FF6B00] mb-4 shadow-sm">
                      <Package className="w-8 h-8" />
                    </div>
                    <h3 className={`text-lg font-black mb-1.5 ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                      Sign in to View Your Orders
                    </h3>
                    <p className="text-xs text-neutral-500 mb-6 leading-relaxed">
                      Log in to access your orders, track escrow delivery, and inspect packages.
                    </p>
                    <div className="flex items-center gap-3 w-full">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthState({ isAuthenticated: false, step: 'login', user: null });
                          setShowAuthModal(true);
                        }}
                        className="flex-1 py-3 px-4 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-orange-600 text-white shadow-md transition-all cursor-pointer"
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthState({ isAuthenticated: false, step: 'signup', user: null });
                          setShowAuthModal(true);
                        }}
                        className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          theme === 'dark' ? 'border-neutral-700 bg-neutral-800 text-white hover:bg-neutral-700' : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
                        }`}
                      >
                        Create Account
                      </button>
                    </div>
                  </div>
                ) : (
                  <OrdersTab
                    orders={activeOrders}
                    user={authState.user}
                    theme={theme}
                    currencySymbol={currencySymbol}
                    onUpdateOrderStatus={handleUpdateOrderStatus}
                    onSelectProduct={handleSelectProduct}
                    onSwitchTab={handleNavigateTab}
                    onShowToast={showToast}
                    onAddReview={handleAddReview}
                    reviewedOrderIds={reviewedOrderIds}
                    autoOpenOrderId={autoOpenOrderId}
                    onClearAutoOpenOrder={() => setAutoOpenOrderId(null)}
                  />
                )
              )}
              </>
              )}

              {currentTab === 'requests' && (
                <RequestsTab
                  authState={authState}
                  currencySymbol={currencySymbol}
                  theme={theme}
                  onShowToast={showToast}
                  onRequireAuth={() => setShowAuthModal(true)}
                  onAcceptQuote={(req, quote) => {
                    const quotedPrice = Number(quote.quoted_price) || Number(req.budget) || 0;
                    if (quotedPrice <= 0) {
                      showToast('Quote has no valid price.');
                      return;
                    }
                    const quotedProduct: Product = {
                      id: req.request_id,
                      name: req.title,
                      description: quote.message || req.description || req.title,
                      price: quotedPrice,
                      category: req.category || 'Demand Quote',
                      image: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&q=80&w=400',
                      sellerId: quote.vendor_id || 'vendor_quote',
                      sellerName: quote.vendor_name || 'Verified Merchant',
                      marketId: 'mkt_default',
                      marketName: req.target_market || 'Marketplaza',
                      unitsSold: 0,
                      isVerified: true,
                      quoteId: quote.quote_id,
                      requestId: req.request_id,
                    };
                    setCheckoutCartItems([{ product: quotedProduct, quantity: 1 }]);
                    setCheckoutActive(true);
                  }}
                />
              )}

              {currentTab === 'services' && (
                !authState.isAuthenticated ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-md mx-auto my-16">
                    <div className="w-16 h-16 rounded-2xl bg-[#FF6B00]/10 border border-[#FF6B00]/20 flex items-center justify-center text-[#FF6B00] mb-4 shadow-sm">
                      <Wrench className="w-8 h-8" />
                    </div>
                    <h3 className={`text-lg font-black mb-1.5 ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                      Sign in to Access Services
                    </h3>
                    <p className="text-xs text-neutral-500 mb-6 leading-relaxed">
                      Connect with verified skilled artisans, technicians, and service providers across Nigeria with escrow milestone security.
                    </p>
                    <div className="flex items-center gap-3 w-full">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthState({ isAuthenticated: false, step: 'login', user: null });
                          setShowAuthModal(true);
                        }}
                        className="flex-1 py-3 px-4 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-orange-600 text-white shadow-md transition-all cursor-pointer"
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthState({ isAuthenticated: false, step: 'signup', user: null });
                          setShowAuthModal(true);
                        }}
                        className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          theme === 'dark' ? 'border-neutral-700 bg-neutral-800 text-white hover:bg-neutral-700' : 'border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-50'
                        }`}
                      >
                        Create Account
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-4">
                    <ArtisansDiscoveryTab
                      onOpenBecomeArtisan={() => {
                        if (!authState.isAuthenticated) {
                          setShowAuthModal(true);
                          return;
                        }
                        setShowBecomeArtisan(true);
                      }}
                      currencySymbol={currencySymbol}
                      theme={theme}
                    />
                  </div>
                )
              )}
              </PullToRefresh>
            </div>

            {/* Custom Bottom Tab Bar - Floating Island Obsidian Dock */}
            {(() => {
              const isDarkMode = theme === 'dark' || (currentTab === 'home' && (feedMode === 'tiktok' || feedMode === 'tinder'));
              return (
                <div className="w-full shrink-0 z-30 select-none pb-3 pt-1 px-2 sm:px-4 flex justify-center pointer-events-none sticky bottom-0 md:hidden">
                  <div className={`w-full max-w-md h-14 rounded-2xl flex items-center justify-between px-2 sm:px-3 pointer-events-auto transition-all duration-300 shadow-2xl ${
                    isDarkMode ? 'glass-dock text-white' : 'glass-dock-light text-neutral-900'
                  }`}>
                    {/* 1. Explore */}
                    <button 
                      id="tab-home"
                      onClick={() => {
                        if (currentTab === 'home') {
                          setHomeClickTimestamp(Date.now());
                        } else {
                          handleNavigateTab('home');
                        }
                      }}
                      className={`flex-1 flex flex-col items-center justify-center cursor-pointer transition-all relative py-1 px-1 rounded-xl ${
                        currentTab === 'home' 
                          ? 'text-[#FF6B00] bg-[#FF6B00]/10 font-bold' 
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      <Home className="w-5 h-5" />
                      <span className="text-[9px] font-bold mt-0.5 tracking-tight">Explore</span>
                      {currentTab === 'home' && (
                        <span className="w-1.5 h-1.5 bg-[#FF6B00] rounded-full glow-orange-sm mt-0.5"></span>
                      )}
                    </button>

                    {/* 2. Markets */}
                    <button 
                      id="tab-markets"
                      onClick={() => handleNavigateTab('markets')}
                      className={`flex-1 flex flex-col items-center justify-center cursor-pointer transition-all relative py-1 px-1 rounded-xl ${
                        currentTab === 'markets' 
                          ? 'text-[#FF6B00] bg-[#FF6B00]/10 font-bold' 
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      <Store className="w-5 h-5" />
                      <span className="text-[9px] font-bold mt-0.5 tracking-tight">Markets</span>
                      {currentTab === 'markets' && (
                        <span className="w-1.5 h-1.5 bg-[#FF6B00] rounded-full glow-orange-sm mt-0.5"></span>
                      )}
                    </button>

                    {/* 3. Center Workspace Orb (Seller Studio / Reseller Hub / Delivery Hub) */}
                    {(isSeller || authState.user?.isReseller || (authState.user?.deliveryRole && authState.user.deliveryRole !== 'none')) && (() => {
                      const effectiveWs =
                        activeWorkspace === 'reseller' && authState.user?.isReseller
                          ? 'reseller'
                          : activeWorkspace === 'delivery' && authState.user?.deliveryRole && authState.user.deliveryRole !== 'none'
                            ? 'delivery'
                            : isSeller
                              ? 'seller'
                              : authState.user?.isReseller
                                ? 'reseller'
                                : 'delivery';
                      const isRes = effectiveWs === 'reseller';
                      const isDel = effectiveWs === 'delivery';
                      return (
                        <button
                          id="tab-sell"
                          onClick={() => {
                            if (isRes) {
                              setShowResellerDashboard(true);
                            } else if (isDel) {
                              setShowBecomeDelivery(true);
                            } else {
                              handleNavigateTab('sell');
                            }
                          }}
                          className="flex-1 flex flex-col items-center justify-center cursor-pointer transition-all relative -mt-3.5 group"
                          title={isRes ? 'Reseller Hub' : isDel ? 'Delivery Hub' : 'Seller Studio'}
                        >
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg group-hover:scale-105 active:scale-95 transition-transform border-2 ${
                            isRes
                              ? 'bg-gradient-to-tr from-emerald-600 to-teal-500'
                              : isDel
                                ? 'bg-gradient-to-tr from-blue-600 to-indigo-500'
                                : 'bg-gradient-to-tr from-[#FF5B00] to-[#FF7518] glow-orange-sm'
                          } ${
                            currentTab === 'sell' && !isRes && !isDel
                              ? 'ring-2 ring-[#FF6B00] ring-offset-2 ring-offset-white dark:ring-offset-[#101014] border-white dark:border-[#101014] scale-105'
                              : 'border-white dark:border-[#101014]'
                          }`}>
                            {isRes ? <Repeat className="w-5 h-5 stroke-[2.5]" /> : isDel ? <Truck className="w-5 h-5 stroke-[2.5]" /> : <PlusCircle className="w-6 h-6 stroke-[2.5]" />}
                          </div>
                          <span className={`text-[9px] font-bold mt-0.5 tracking-tight ${
                            isRes ? 'text-emerald-400' : isDel ? 'text-blue-400' : 'text-[#FF6B00]'
                          }`}>
                            {isRes ? 'Reseller' : isDel ? 'Delivery' : 'Sell'}
                          </span>
                        </button>
                      );
                    })()}

                    {/* 4. Services */}
                    <button 
                      id="tab-services"
                      onClick={() => {
                        if (!authState.isAuthenticated) {
                          setShowAuthModal(true);
                          return;
                        }
                        handleNavigateTab('services');
                      }}
                      className={`flex-1 flex flex-col items-center justify-center cursor-pointer transition-all relative py-1 px-1 rounded-xl ${
                        currentTab === 'services' 
                          ? 'text-[#FF6B00] bg-[#FF6B00]/10 font-bold' 
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      <Wrench className="w-5 h-5" />
                      <span className="text-[9px] font-bold mt-0.5 tracking-tight">Services</span>
                      {currentTab === 'services' && (
                        <span className="w-1.5 h-1.5 bg-[#FF6B00] rounded-full glow-orange-sm mt-0.5"></span>
                      )}
                    </button>

                    {/* 5. Profile */}
                    <button 
                      id="tab-profile"
                      onClick={() => { 
                        if (!authState.isAuthenticated) {
                          setShowAuthModal(true);
                          return;
                        }
                        handleNavigateTab('profile');
                      }}
                      className={`flex-1 flex flex-col items-center justify-center cursor-pointer transition-all relative py-1 px-1 rounded-xl ${
                        currentTab === 'profile' 
                          ? 'text-[#FF6B00] bg-[#FF6B00]/10 font-bold' 
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      <User className="w-5 h-5" />
                      <span className="text-[9px] font-bold mt-0.5 tracking-tight">Profile</span>
                      {currentTab === 'profile' && (
                        <span className="w-1.5 h-1.5 bg-[#FF6B00] rounded-full glow-orange-sm mt-0.5"></span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Float cart indicator action when cart has items and tab is not wallet/sell */}
            {activeCart.length > 0 && currentTab !== 'wallet' && currentTab !== 'sell' && (
              <button 
                onClick={handleOpenCart}
                className="absolute bottom-20 right-4 bg-black text-white px-3.5 py-2.5 rounded-full shadow-2xl flex items-center gap-1.5 z-40 active:scale-95 transition-all text-[11px] font-bold border border-neutral-800 cursor-pointer animate-bounce"
              >
                <ShoppingBag className="w-4 h-4 text-[#FF6B00]" />
                <span>Bag ({activeCart.length})</span>
              </button>
            )}

            {/* SLIDEOUT MODALS AND DRAWERS PORTALS */}
            
            {/* Cart Drawer Overlay */}
            {showCartOverlay && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4 md:p-6 select-none">
                <div 
                  className="absolute inset-0 cursor-pointer" 
                  onClick={handleCloseCart} 
                />
                <div className={`relative z-10 w-full max-w-2xl h-full sm:h-[88vh] sm:rounded-3xl overflow-hidden shadow-2xl border-0 sm:border flex flex-col ${
                  theme === 'dark' ? 'bg-[#111111] border-neutral-800 text-white' : 'bg-neutral-50 border-neutral-200 text-black'
                }`}>
                  <div className="absolute top-3 right-4 z-50">
                    <button 
                      onClick={handleCloseCart} 
                      className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer font-bold text-xs transition-colors shadow-md ${
                        theme === 'dark' ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white border border-white/10' : 'bg-neutral-100 hover:bg-neutral-200 text-black'
                      }`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <CartTab 
                    cart={activeCart}
                    products={products}
                    orders={orders}
                    onUpdateQuantity={handleUpdateCartQuantity}
                    onRemoveItem={handleRemoveCartItem}
                    onTriggerCheckout={(sellerId?: string) => {
                      handleInitiateCheckout(sellerId);
                    }}
                    onExploreProducts={handleCloseCart}
                    onSelectProduct={(prod) => {
                      handleCloseCart();
                      setSelectedProduct(prod);
                    }}
                    onAddToBag={(prod) => handleAddToCart(prod, false, 1)}
                    currencySymbol={currencySymbol}
                    theme={theme}
                  />
                </div>
              </div>
            )}
            
            {/* A. Product details modal */}
            {selectedProduct && (
              <ProductDetails 
                product={products.find(p => p.id === selectedProduct.id) || selectedProduct}
                onClose={handleCloseProduct}
                onSelectCategory={(category) => {
                  setSelectedCategory(category && category !== 'All' ? normalizeCategoryLabel(category) : 'All');
                  handleSetFeedMode('grid');
                  setCurrentTab('home');
                  handleCloseProduct();
                }}
                isSaved={savedProductIds.includes(selectedProduct.id)}
                onToggleSave={() => toggleSaveProduct(selectedProduct.id)}
                onTriggerCheckout={(options) => handleTriggerBuyNow(products.find(p => p.id === selectedProduct.id) || selectedProduct, options)}
                onTriggerResell={() => {
                  if (authState.user?.isReseller) {
                    setResellProductModal(selectedProduct);
                  } else {
                    setBecomeResellerProduct(selectedProduct);
                  }
                }}
                onAddToCart={(options) => {
                  handleAddToCart(selectedProduct, false, 1, options);
                }}
                currencySymbol={currencySymbol}
                deliveryRole={authState.user?.deliveryRole || 'none'}
                onTriggerDeliveryPartner={() => {
                  setShowBecomeDelivery(true);
                }}
                isPartner={authState.user?.isBuilder || authState.user?.isBusinessPartner || false}
                onTriggerPartner={() => {
                  handleOpenBuilderHub();
                }}
                isReseller={authState.user?.isReseller || false}
                onTriggerResellerActivation={() => {
                  if (authState.user?.isReseller) {
                    setShowResellerDashboard(true);
                  } else {
                    setBecomeResellerProduct('profile' as any);
                  }
                }}
                reviews={reviews}
                theme={theme}
                businessVerifications={businessVerifications}
                allProducts={products}
                onSelectProduct={handleSelectProduct}
                savedProductIds={savedProductIds}
                onToggleSaveProduct={(id) => toggleSaveProduct(id)}
                onTriggerCheckoutForProduct={(p) => handleTriggerBuyNow(p)}
                onAddToCartForProduct={(p) => handleAddToCart(p, false, 1)}
                onTriggerResellForProduct={(p) => {
                  if (authState.user?.isReseller) {
                    setResellProductModal(p);
                  } else {
                    setBecomeResellerProduct(p);
                  }
                }}
                onOpenShare={(p) => setSharingProduct(p)}
                onViewUserProfile={handleOpenPublicProfile}
                isFollowingSeller={isFollowingSeller}
                onToggleFollowSeller={handleToggleFollow}
                onTriggerPss={(p) => setActivePssProduct(p)}
                onOpenChat={handleOpenCommunication}
                orders={orders}
                currentUserId={authState.user?.id}
              />
            )}

            {/* Buy Now Quantity Selection Bottom Sheet */}
            <BuyNowBottomSheet 
              product={buyNowProduct}
              initialOptions={buyNowInitialOptions}
              onClose={() => {
                setBuyNowProduct(null);
                setBuyNowInitialOptions(undefined);
              }}
              onContinueToCheckout={(quantity, options) => {
                if (buyNowProduct) {
                  const target = buyNowProduct;
                  setBuyNowProduct(null);
                  setBuyNowInitialOptions(undefined);
                  if (!authState.isAuthenticated) {
                    setShowAuthModal(true);
                    showToast('Please sign in or create an account to proceed to checkout');
                    return;
                  }
                  const singleItem: CartItem = {
                    product: target,
                    quantity,
                    selectedSize: options?.selectedSize || (target.sizes && target.sizes.length > 0 ? target.sizes[0] : undefined),
                    selectedColor: options?.selectedColor || (target.colors && target.colors.length > 0 ? target.colors[0] : undefined),
                    selectedVariants: options?.selectedVariants
                  };
                  setCheckoutCartItems([singleItem]);
                  setCheckoutActive(true);
                }
              }}
              currencySymbol={currencySymbol}
              theme={theme}
            />

            {/* Social Share & Commission Bottom Sheet */}
            <ShareBottomSheet 
              product={sharingProduct}
              onClose={() => setSharingProduct(null)}
              currentUser={authState.user}
              currencySymbol={currencySymbol}
              theme={theme}
              onShowToast={showToast}
              onRecordShare={handleRecordShare}
            />

            {/* B. Secure Checkout overlay */}
            {checkoutActive && (
              <CheckoutOverlay 
                cart={checkoutCartItems && checkoutCartItems.length > 0 ? checkoutCartItems : activeCart}
                user={authState.user}
                isAuthenticated={authState.isAuthenticated}
                onRequireAuth={() => setShowAuthModal(true)}
                onClose={() => {
                  setCheckoutActive(false);
                  setCheckoutCartItems(null);
                }}
                onOrderSuccess={handleOrderSuccess}
                currencySymbol={currencySymbol}
                walletBalance={walletBalance}
                theme={theme}
                onNavigateToWallet={handleNavigateToWalletDeposit}
                isWalletActive={isWalletActive}
                walletStatus={walletStatus}
                onActivateWallet={handleOpenWalletActivation}
                deliveryPricingConfig={deliveryPricingConfig}
              />
            )}

            <OrderGrabPosterModal
              isOpen={Boolean(grabPosterData)}
              data={grabPosterData}
              onClose={() => setGrabPosterData(null)}
              onShowToast={showToast}
            />

            {/* C. Resell information sharing overlay */}
            {resellProductModal && (
              <div className="absolute inset-0 bg-black/75 backdrop-blur-md z-50 flex items-center justify-center p-6 text-black select-none animate-none">
                <div className="bg-white rounded-3xl p-5 space-y-4 max-w-sm w-full relative">
                  <button 
                    onClick={() => {
                      setResellProductModal(null);
                      setIsResellConfirmed(false);
                    }}
                    className="absolute top-3 right-3 w-8 h-8 bg-neutral-100 hover:bg-neutral-200 rounded-full flex items-center justify-center text-black font-bold cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {!isResellConfirmed ? (
                    <div className="space-y-4 text-left">
                      <div className="text-center space-y-2">
                        <div className="w-12 h-12 bg-orange-50 rounded-full flex items-center justify-center mx-auto text-[#FF6B00]">
                          <Repeat className="w-6 h-6 stroke-[2.5]" />
                        </div>
                        <h3 className="font-display font-black text-lg text-black text-center">Confirm Resell</h3>
                        <p className="text-[11px] text-neutral-500 text-center leading-relaxed">
                          You are about to list this product for reselling on Marketplaza and generate your personal commission link.
                        </p>
                      </div>

                      <div className="bg-neutral-50 rounded-xl p-4 space-y-2.5 border text-xs text-black">
                        <div className="flex justify-between items-start gap-2">
                          <span className="text-neutral-500 font-medium">Product name:</span>
                          <span className="font-bold text-right truncate max-w-[65%]">{resellProductModal.name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500 font-medium">Original price:</span>
                          <span className="font-bold">{currencySymbol}{(resellProductModal.price || 0).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-neutral-500 font-medium">Commission %:</span>
                          <span className="font-bold text-emerald-600">{resellProductModal.resellerCommission ?? 10}%</span>
                        </div>
                        <div className="border-t border-neutral-200/60 my-1 pt-1.5 flex justify-between text-xs">
                          <span className="text-neutral-900 font-bold">Expected earnings:</span>
                          <span className="font-black text-[#FF6B00]">{currencySymbol}{((resellProductModal.price || 0) * ((resellProductModal.resellerCommission ?? 10) / 100)).toLocaleString()}</span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-2">
                        <button
                          onClick={() => setIsResellConfirmed(true)}
                          className="w-full bg-[#FF6B00] hover:bg-orange-600 text-white h-11 rounded-xl font-bold text-xs cursor-pointer active:scale-95 transition-all flex items-center justify-center"
                        >
                          Confirm Resell
                        </button>
                        <button
                          onClick={() => {
                            setResellProductModal(null);
                            setIsResellConfirmed(false);
                          }}
                          className="w-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 h-11 rounded-xl font-bold text-xs cursor-pointer active:scale-95 transition-all flex items-center justify-center"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="text-center space-y-2 animate-none">
                        <div className="w-12 h-12 bg-orange-50 rounded-full flex items-center justify-center mx-auto text-[#FF6B00]">
                          <Repeat className="w-6 h-6 stroke-[2.5]" />
                        </div>
                        <h3 className="font-display font-black text-base text-black">Resell & Earn Commission</h3>
                        <p className="text-[11px] text-neutral-500 leading-relaxed">
                          {(() => {
                            const locRes = getProductLocationDisplay(resellProductModal);
                            if (locRes.isMarket) {
                              return <>You are promoting a product hosted in <strong>{locRes.text}</strong>. Generate a referral affiliate token instantly.</>;
                            }
                            return <>You are promoting a product hosted by <strong>{resellProductModal.sellerName}</strong> ({locRes.text}). Generate a referral affiliate token instantly.</>;
                          })()}
                        </p>
                      </div>

                      {/* Product card preview inside modal */}
                      <div className="bg-neutral-50 border rounded-xl p-2.5 flex gap-3">
                        <img 
                          src={resolveProductImageUrl(resellProductModal.image) || getProductFallbackImage(resellProductModal.category, resellProductModal.name)} 
                          alt="preview" 
                          className="w-12 h-12 object-cover rounded-lg shrink-0 bg-neutral-100" 
                          onError={(e) => {
                            const target = e.currentTarget;
                            const fallback = getProductFallbackImage(resellProductModal.category, resellProductModal.name);
                            if (target.src !== fallback) {
                              target.src = fallback;
                            }
                          }}
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-black truncate">{resellProductModal.name}</h4>
                          <span className="text-[10px] text-neutral-400 block">{resellProductModal.sellerName}</span>
                          <span className="text-xs font-black text-black block mt-1">{currencySymbol}{(resellProductModal.price || 0).toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Profit estimate */}
                      <div className="bg-[#FFF0E6] rounded-xl p-3 flex justify-between items-center border border-orange-100">
                        <span className="text-[10px] font-bold text-neutral-600">Your Resell Profit ({resellProductModal.resellerCommission ?? 10}%):</span>
                        <span className="text-sm font-black text-[#FF6B00] font-display">
                          +{currencySymbol}{((resellProductModal.price || 0) * ((resellProductModal.resellerCommission ?? 10) / 100)).toLocaleString()}
                        </span>
                      </div>

                      {/* Sharing links buttons */}
                      <div className="grid grid-cols-2 gap-2 pt-2">
                        <button 
                          onClick={() => {
                            const resellerUserId = authState.user?.marketplazaId || authState.user?.id || 'usr-3';
                            const origin = typeof window !== 'undefined' ? window.location.origin : 'https://app.marketplaza.ng';
                            const resellLink = `${origin}/r/${encodeURIComponent(resellerUserId)}/${resellProductModal.id}`;
                            copyToClipboard(resellLink);
                            const shareMsg = `Check out ${resellProductModal.name} on Marketplaza: ${resellLink}`;
                            window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareMsg)}`, '_blank');
                            showToast('Resell & Earn link copied and WhatsApp share opened!');
                            setResellProductModal(null);
                            setIsResellConfirmed(false);
                          }}
                          className="bg-[#25D366] text-white py-2.5 px-1 rounded-xl text-[10px] font-bold text-center cursor-pointer active:scale-95 transition-all"
                        >
                          Share to WhatsApp
                        </button>
                        <button 
                          onClick={() => {
                            const resellerUserId = authState.user?.marketplazaId || authState.user?.id || 'usr-3';
                            const origin = typeof window !== 'undefined' ? window.location.origin : 'https://app.marketplaza.ng';
                            const resellLink = `${origin}/r/${encodeURIComponent(resellerUserId)}/${resellProductModal.id}`;
                            copyToClipboard(resellLink);
                            showToast('Resell & Earn link copied to clipboard!');
                            setResellProductModal(null);
                            setIsResellConfirmed(false);
                          }}
                          className="bg-black text-white py-2.5 px-1 rounded-xl text-[10px] font-bold text-center cursor-pointer active:scale-95 transition-all"
                        >
                          Copy Affiliate URL
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Side Navigation Menu Drawer */}
            <SideMenuDrawer
              isOpen={isSideMenuOpen}
              onClose={() => setIsSideMenuOpen(false)}
              currentTab={currentTab}
              onNavigateTab={(tab) => {
                handleNavigateTab(tab);
                setIsSideMenuOpen(false);
              }}
              authState={authState}
              onRequireAuth={() => {
                setIsSideMenuOpen(false);
                setShowAuthModal(true);
              }}
              onLogout={handleLogout}
              theme={theme}
              cartCount={activeCart.length}
              onOpenCart={() => {
                setIsSideMenuOpen(false);
                handleOpenCart();
              }}
              onOpenMessages={() => {
                setIsSideMenuOpen(false);
                setShowConversationsModal(true);
              }}
              unreadMessagesCount={unreadMessagesCount}
              unreadNotificationsCount={unreadCount}
              onOpenNotifications={() => {
                setIsSideMenuOpen(false);
                setShowNotificationsDrawer(true);
              }}
              savedCount={savedProductIds.length}
              onSelectFeedMode={(mode) => {
                handleSetFeedMode(mode);
                setCurrentTab('home');
                setIsSideMenuOpen(false);
              }}
              activeOrdersCount={activeOrders.length}
              walletBalance={walletBalance}
              currencySymbol={currencySymbol}
              onShowToast={showToast}
              onUpgradeAccount={() => {
                setAutoOpenSellerUpgrade(true);
                handleNavigateTab('sell');
                setIsSideMenuOpen(false);
              }}
            />

            {/* E. Notifications right drawer */}
            {showNotificationsDrawer && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-end">
                <div className={`w-[320px] max-w-full h-full p-4 flex flex-col justify-between shadow-2xl relative ${theme === 'dark' ? 'bg-[#181818] text-white' : 'bg-white text-black'}`}>
                  
                  {/* Header */}
                  <div>
                    <div className={`flex justify-between items-center border-b pb-3 ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-100'}`}>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider">Alerts</span>
                        {unreadCount > 0 && (
                          <span className="px-2 py-0.5 text-[10px] font-black bg-[#FF6B00] text-white rounded-full">
                            {unreadCount} unread
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {unreadCount > 0 && (
                          <button 
                            onClick={() => {
                              markAllAsRead();
                              showToast('All notifications marked as read');
                            }}
                            className="text-[11px] font-bold text-[#FF6B00] hover:underline cursor-pointer flex items-center gap-1"
                            title="Mark all as read"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            Mark all read
                          </button>
                        )}
                        <button 
                          onClick={() => {
                            clearAll();
                            showToast('Notifications cleared');
                          }}
                          className="text-[11px] font-medium text-neutral-400 hover:text-red-500 cursor-pointer"
                          title="Clear history"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    {/* Filter Tabs */}
                    <div className="flex gap-1 py-2.5 overflow-x-auto no-scrollbar border-b border-neutral-100 dark:border-neutral-800">
                      {(['all', 'unread', 'ads', 'orders', 'activity'] as const).map((tab) => {
                        const isActive = notificationTab === tab;
                        const label = tab === 'all' ? 'All' : tab === 'unread' ? `Unread (${unreadCount})` : tab === 'ads' ? 'Ads' : tab === 'orders' ? 'Orders' : 'Activity';
                        return (
                          <button
                            key={tab}
                            onClick={() => setNotificationTab(tab)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                              isActive 
                                ? 'bg-[#FF6B00] text-white' 
                                : theme === 'dark' 
                                  ? 'bg-neutral-800 text-neutral-400 hover:text-white' 
                                  : 'bg-neutral-100 text-neutral-600 hover:text-black'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* List */}
                  <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
                    {(() => {
                      const filteredList = activeNotifications.filter(n => {
                        if (notificationTab === 'unread') return !n.read;
                        if (notificationTab === 'ads') return n.type === 'ad_approval';
                        if (notificationTab === 'orders') return n.type === 'order' || n.type === 'commission';
                        if (notificationTab === 'activity') return n.type === 'seller_activity' || n.type === 'product' || n.type === 'restock';
                        return true;
                      });

                      if (filteredList.length === 0) {
                        return (
                          <div className="text-center py-12">
                            <Bell className="w-8 h-8 text-neutral-300 mx-auto mb-2" />
                            <h5 className={`font-bold text-xs ${theme === 'dark' ? 'text-white' : 'text-black'}`}>No notifications</h5>
                            <p className="text-[10px] text-neutral-500 mt-1">
                              {notificationTab === 'unread' ? 'You are all caught up!' : 'Alerts about your sales, ads, or followed sellers will appear here.'}
                            </p>
                          </div>
                        );
                      }

                      return filteredList.map((n) => (
                        <div 
                          key={n.id} 
                          onClick={() => {
                            // Mark as read
                            markAsRead(n.id);

                            // Navigate if chat message or DM received
                            if (n.type === 'chat_message' || n.title?.toLowerCase().includes('message') || n.url?.includes('chat') || n.data?.chat_id) {
                              setShowNotificationsDrawer(false);
                              if (n.data?.sender_id || n.targetUserId) {
                                handleOpenCommunication({
                                  id: n.data?.sender_id || n.targetUserId,
                                  name: n.targetSellerName || 'Market Participant'
                                });
                              } else {
                                setShowConversationsModal(true);
                              }
                              return;
                            }

                            // Navigate if quote or bid received
                            if (n.type === 'quote_received' || n.title?.toLowerCase().includes('quote') || n.title?.toLowerCase().includes('bid') || n.body?.toLowerCase().includes('quote') || n.body?.toLowerCase().includes('bid')) {
                              setShowNotificationsDrawer(false);
                              setCurrentTab('requests');
                              return;
                            }

                            // Navigate to specific order
                            const orderId = n.data?.order_id || (n as any).targetOrderId || (n as any).orderId;
                            if (
                              n.type === 'order' ||
                              orderId ||
                              n.title?.toLowerCase().includes('order') ||
                              n.body?.toLowerCase().includes('order') ||
                              n.body?.toLowerCase().includes('placed an order') ||
                              n.body?.toLowerCase().includes('accepted your order') ||
                              n.body?.toLowerCase().includes('dispatched')
                            ) {
                              setShowNotificationsDrawer(false);
                              if (orderId) {
                                setAutoOpenOrderId(orderId);
                              }
                              handleNavigateTab('orders');
                              return;
                            }
                            
                            // Navigate if actionable
                            if (n.targetProductId) {
                              const foundProd = products.find(p => p.id === n.targetProductId);
                              if (foundProd) {
                                setShowNotificationsDrawer(false);
                                setSelectedProduct(foundProd);
                                return;
                              }
                            }
                            if (n.targetSellerName) {
                              setShowNotificationsDrawer(false);
                              handleOpenPublicProfile({
                                name: n.targetSellerName,
                                id: n.targetUserId
                              });
                            }
                          }}
                          className={`p-3 rounded-xl text-xs border relative cursor-pointer hover:opacity-95 transition-all group ${
                            n.read 
                              ? theme === 'dark' ? 'bg-[#111111] border-neutral-800' : 'bg-white border-neutral-200' 
                              : theme === 'dark' ? 'bg-orange-950/30 border-orange-900/40 shadow-sm' : 'bg-orange-50/50 border-orange-100 shadow-sm'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <div className="flex items-center gap-1.5 flex-wrap flex-1 pr-4">
                              <h5 className={`font-bold text-[11px] ${theme === 'dark' ? 'text-white' : 'text-black'}`}>{n.title}</h5>
                              {n.type === 'ad_approval' && (
                                <span className="text-[9px] font-black bg-orange-100 text-[#FF6B00] dark:bg-orange-950/80 dark:text-orange-300 px-1.5 py-0.2 rounded">
                                  Ad Approved
                                </span>
                              )}
                              {n.type === 'verification' && (
                                <span className="text-[9px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 px-1.5 py-0.2 rounded">
                                  Verification
                                </span>
                              )}
                              {n.type === 'commission' && (
                                <span className="text-[9px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 px-1.5 py-0.2 rounded">
                                  Commission
                                </span>
                              )}
                              {n.type === 'order' && (
                                <span className="text-[9px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-950/80 dark:text-purple-300 px-1.5 py-0.2 rounded">
                                  Order
                                </span>
                              )}
                              {n.type === 'product' && (
                                <span className="text-[9px] font-bold bg-orange-100 text-orange-700 dark:bg-orange-950/80 dark:text-orange-300 px-1.5 py-0.2 rounded">
                                  New Item
                                </span>
                              )}
                              {n.type === 'restock' && (
                                <span className="text-[9px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300 px-1.5 py-0.2 rounded">
                                  Restocked
                                </span>
                              )}
                              {n.type === 'seller_activity' && (
                                <span className="text-[9px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 px-1.5 py-0.2 rounded">
                                  {n.title.toLowerCase().includes('follower') || n.body.toLowerCase().includes('following') || n.body.toLowerCase().includes('followed')
                                    ? 'Follower' 
                                    : n.title.toLowerCase().includes('milestone') || n.body.toLowerCase().includes('milestone') 
                                    ? 'Milestone' 
                                    : 'Activity'}
                                </span>
                              )}
                            </div>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                removeNotification(n.id);
                              }}
                              className="text-neutral-300 hover:text-neutral-500 dark:hover:text-neutral-200 p-0.5 rounded cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                              title="Delete notification"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>

                          {!n.read && (
                            <span className="absolute top-3.5 right-3 w-2 h-2 bg-[#FF6B00] rounded-full"></span>
                          )}

                          <p className={`text-[11px] leading-relaxed ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-600'}`}>{n.body}</p>
                          <span className="text-[9px] text-neutral-400 mt-1.5 block font-mono">{formatRelativeTime(n.createdAt || n.time)}</span>
                        </div>
                      ));
                    })()}
                  </div>

                  {/* Footer */}
                  <div className="pt-2">
                    <button 
                      onClick={() => setShowNotificationsDrawer(false)}
                      className="w-full h-10 bg-[#FF6B00] hover:bg-[#e05e00] text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      Close Alerts
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* F. Success Screen full-page overrides */}
            {successOverlayType && (
              <div className="absolute inset-0 bg-white z-50 flex flex-col items-center justify-center p-6 text-center select-none">
                
                <div className="relative mb-6">
                  <div className="absolute -inset-2 bg-green-100 rounded-full blur animate-pulse"></div>
                  <div className="relative w-20 h-20 bg-green-50 rounded-full flex items-center justify-center text-green-500">
                    <CheckCircle className="w-12 h-12 stroke-[2.5]" />
                  </div>
                </div>

                {successOverlayType === 'order' && (
                  <button
                    type="button"
                    aria-label="Close order confirmation and return to Explore"
                    onClick={() => {
                      setSuccessOverlayType(null);
                      setShowCartOverlay(false);
                      setCurrentTab('home');
                      handleNavigateTab('home', '/');
                    }}
                    className="absolute right-4 top-4 w-10 h-10 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}

                {successOverlayType === 'order' && (
                  <div className="space-y-2">
                    <h2 className="font-display font-black text-xl text-black">Escrow Order Successful!</h2>
                    <p className="text-xs text-neutral-600 max-w-xs mx-auto leading-relaxed">
                      Your payment has been secured in Escrow. The seller has been notified and will prepare your order for delivery within 12–24 hours.
                    </p>
                    <div className="bg-neutral-50 rounded-xl border p-3 mt-4 space-y-1 text-left text-xs font-mono">
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Order ID:</span>
                        <span className="font-bold text-black">{latestOrderId || 'MP-ORDER-88204-WA'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-neutral-400">Escrow Safeguard:</span>
                        <span className="font-bold text-green-600">ACTIVE</span>
                      </div>
                    </div>
                  </div>
                )}

                {successOverlayType === 'published' && (
                  <div className="space-y-3 w-full max-w-sm mx-auto">
                    <div className="space-y-1">
                      <h2 className="font-display font-black text-xl text-neutral-900">Listing Published Successfully!</h2>
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        Your product is now live on the marketplace feed. Buyers and resellers across Nigeria can discover and purchase it with Escrow protection.
                      </p>
                    </div>

                    {publishedProductData?.product && (
                      <div className="bg-neutral-50 rounded-2xl border border-neutral-200 p-3 space-y-3 text-left shadow-xs">
                        <div className="flex items-center gap-3">
                          <img 
                            src={resolveProductImageUrl(publishedProductData.product.image || (publishedProductData.product.images && publishedProductData.product.images[0])) || getProductFallbackImage(publishedProductData.product.category, publishedProductData.product.name)} 
                            alt={publishedProductData.product.name} 
                            className="w-12 h-12 rounded-xl object-cover border border-neutral-200 shrink-0 bg-neutral-100" 
                            onError={(e) => {
                              const target = e.currentTarget;
                              const fallback = getProductFallbackImage(publishedProductData.product.category, publishedProductData.product.name);
                              if (target.src !== fallback) {
                                target.src = fallback;
                              }
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="text-xs font-bold text-neutral-900 truncate">
                              {publishedProductData.product.name}
                            </h4>
                            <p className="text-xs font-black text-[#FF6B00]">
                              ₦{Number(publishedProductData.product.price).toLocaleString()}
                            </p>
                            <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                              Live & Discoverable
                            </span>
                          </div>
                        </div>

                        {/* Shareable Product Link display */}
                        <div className="pt-2 border-t border-neutral-200 space-y-1">
                          <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block">
                            Shareable Product Link
                          </span>
                          <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-xl border border-neutral-200">
                            <input 
                              type="text" 
                              readOnly 
                              value={publishedProductData.shareUrl} 
                              className="bg-transparent text-[11px] font-mono text-neutral-800 flex-1 outline-none select-all truncate px-1" 
                            />
                            <button 
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(publishedProductData.shareUrl);
                                showToast('Product link copied to clipboard!');
                              }}
                              className="px-2.5 py-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0"
                            >
                              <Copy className="w-3.5 h-3.5" />
                              Copy
                            </button>
                          </div>
                        </div>

                      </div>
                    )}

                    {/* Facebook / Instagram results for this post. Posting needs the seller's Meta account linked. */}
                    {(() => {
                      const ch = (publishedProductData?.queuedChannels || {}) as Record<string, any>;
                      const entries = Object.entries(ch).filter(([, v]) => v);
                      if (entries.length === 0) return null;
                      const notLinked = entries.some(([, v]) => v.status === 'skipped' || /not connected/i.test(String(v.error || '')));
                      return (
                        <div className="space-y-1 text-left">
                          {entries.filter(([, v]) => v.status === 'published' || (v.status === 'failed' && !/not connected/i.test(String(v.error || '')))).map(([channel, v]) => (
                            <div key={channel} className={`text-[11px] font-bold px-3 py-2 rounded-lg ${v.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                              {channel === 'facebook' ? 'Facebook Page' : 'Instagram'}: {v.status === 'published' ? 'Posted successfully' : `Not posted${v.error ? ` (${v.error})` : ''}`}
                            </div>
                          ))}
                          {notLinked && (
                            <div className="text-[11px] font-bold px-3 py-2 rounded-lg bg-amber-50 text-amber-800">
                              Not posted to Facebook or Instagram: link your Meta account in Seller Studio (in the listing form) first.
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Action Buttons */}
                    <div className="space-y-2 pt-2">
                      <button 
                        type="button"
                        onClick={() => {
                          if (publishedProductData?.product) {
                            setSelectedProduct(publishedProductData.product);
                          }
                          setSuccessOverlayType(null);
                        }}
                        className="w-full bg-[#FF6B00] hover:bg-orange-600 text-white h-11 rounded-xl font-bold text-xs shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <ExternalLink className="w-4 h-4" />
                        View Live Product Card
                      </button>

                      <button 
                        type="button"
                        onClick={() => {
                          const prod: any = publishedProductData?.product;
                          const images: string[] = (prod?.images?.length ? prod.images : [prod?.image])
                            .map((u: string) => resolveProductImageUrl(u))
                            .filter(Boolean);
                          shareProductPosterToWhatsApp({
                            title: prod?.name || 'New product',
                            price: Number(prod?.price || 0),
                            currencySymbol,
                            images,
                            productUrl: publishedProductData?.shareUrl || 'https://app.marketplaza.ng',
                            shopName: prod?.sellerName,
                          }, `Check out ${prod?.name || 'this product'} on Marketplaza`).then(result => {
                            if (result === 'saved') showToast('Poster saved. Attach it in WhatsApp.');
                          });
                        }}
                        className="w-full bg-[#25D366] hover:bg-[#20bd5a] text-white h-11 rounded-xl font-bold text-xs shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                        Share to WhatsApp
                      </button>

                      <button 
                        type="button"
                        onClick={() => {
                          setSuccessOverlayType(null);
                          setCurrentTab('sell');
                        }}
                        className="w-full bg-neutral-100 hover:bg-neutral-200 text-neutral-700 h-10 rounded-xl font-bold text-xs transition-all active:scale-[0.98] flex items-center justify-center cursor-pointer"
                      >
                        Back to Seller Studio
                      </button>
                    </div>
                  </div>
                )}

                {successOverlayType === 'account' && (
                  <div className="space-y-2">
                    <h2 className="font-display font-black text-xl text-black">Store Profile Created!</h2>
                    <p className="text-xs text-neutral-600 max-w-xs mx-auto leading-relaxed">
                      Welcome to Africa’s digital street marketplace. Your Level 2 merchant credentials have been verified.
                    </p>
                    <div className="bg-neutral-50 rounded-xl border p-3 mt-4 text-xs font-mono">
                      <span>Verified ID: <strong>MP-52901-WA</strong></span>
                    </div>
                  </div>
                )}

                {successOverlayType === 'order' && (
                  <div className="mt-8 w-full max-w-xs space-y-3">
                    <button 
                      onClick={() => {
                        setAutoOpenOrderId(latestOrderId);
                        setSuccessOverlayType(null);
                        setCurrentTab('orders');
                      }}
                      className="w-full bg-[#FF6B00] hover:bg-orange-600 text-white h-12 rounded-xl font-bold text-xs shadow-md transition-all active:scale-[0.98] flex items-center justify-center cursor-pointer"
                    >
                      View My Order
                    </button>
                    <button 
                      onClick={() => {
                        setSuccessOverlayType(null);
                        setCurrentTab('home');
                        handleOpenCart();
                      }}
                      className="w-full bg-neutral-100 hover:bg-neutral-200 text-neutral-800 h-12 rounded-xl font-bold text-xs transition-all active:scale-[0.98] flex items-center justify-center cursor-pointer"
                    >
                      Continue Shopping
                    </button>
                  </div>
                )}

                {successOverlayType === 'account' && (
                  <button 
                    onClick={() => {
                      setSuccessOverlayType(null);
                      setCurrentTab('home');
                    }}
                    className="mt-8 w-full max-w-xs bg-[#FF6B00] hover:bg-primary-hover text-white h-12 rounded-xl font-bold text-xs cursor-pointer"
                  >
                    Continue to Marketplaza
                  </button>
                )}
              </div>
            )}

            {/* Elegant Custom In-App Toast Notification */}
            <AnimatePresence>
              {toastMessage && (
                <motion.div
                  initial={{ y: 50, opacity: 0, scale: 0.95 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: 30, opacity: 0, scale: 0.95 }}
                  className="absolute bottom-20 left-4 right-4 bg-neutral-900/95 backdrop-blur-md text-white px-4 py-3 rounded-2xl flex items-center justify-between shadow-2xl z-50 text-[11px] font-bold border border-neutral-800"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-[#FF6B00] rounded-full animate-ping"></span>
                    <span>{toastMessage}</span>
                  </div>
                  <button 
                    onClick={() => setToastMessage(null)} 
                    className="text-neutral-400 hover:text-white font-bold ml-2 text-xs"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* G. Role Activation - Dedicated /upgrade/reseller Page */}
            {(becomeResellerProduct !== null || currentPath === '/upgrade/reseller') && (
              <BecomeResellerOverlay 
                product={becomeResellerProduct === 'profile' || becomeResellerProduct === null ? null : becomeResellerProduct}
                walletBalance={walletBalance}
                onClose={() => {
                  const targetProduct = becomeResellerProduct === 'profile' ? null : becomeResellerProduct;
                  setBecomeResellerProduct(null);
                  if (typeof window !== 'undefined' && window.location.pathname.toLowerCase() === '/upgrade/reseller') {
                    window.history.pushState({}, '', '/profile');
                    setCurrentPath('/profile');
                  }
                  if (targetProduct) {
                    setSelectedProduct(targetProduct);
                    if (authState.user?.isReseller) {
                      setResellProductModal(targetProduct);
                    }
                  }
                }}
                onFundWallet={(amount) => handleDepositFunds(amount, 'Reseller Wallet Funding')}
                onActivateReseller={handleActivateReseller}
                currencySymbol={currencySymbol}
                resellerFee={subscriptionPricingConfig.resellerMonthlyFee}
                resellerTermMonths={subscriptionPricingConfig.resellerTermMonths}
                onNavigateToWallet={handleNavigateToWalletDeposit}
                isWalletActive={isWalletActive}
                onActivateWallet={handleOpenWalletActivation}
                isAlreadyReseller={authState.user?.isReseller || false}
              />
            )}

            {/* H. Role Activation - Dedicated /upgrade/delivery Page */}
            {(showBecomeDelivery || currentPath === '/upgrade/delivery') && isDeliveryAgentOnboardingEnabled() && (
              <BecomeDeliveryOverlay 
                onClose={() => {
                  setShowBecomeDelivery(false);
                  if (typeof window !== 'undefined' && window.location.pathname.toLowerCase() === '/upgrade/delivery') {
                    window.history.pushState({}, '', '/profile');
                    setCurrentPath('/profile');
                  }
                }}
                onSubmitApplication={handleTriggerDeliveryPartner}
                deliveryRole={authState.user?.deliveryRole || 'none'}
                initialData={deliveryPartnerInfo}
                theme={theme}
              />
            )}

            {/* Role Activation - Become an Artisan / Service Provider Overlay */}
            {showBecomeArtisan && (
              <BecomeArtisanOverlay
                onClose={() => setShowBecomeArtisan(false)}
                onSuccess={() => {
                  showToast('Service provider application submitted for administrative review.');
                }}
                theme={theme}
                currencySymbol={currencySymbol}
              />
            )}

            {/* I. Active Role Dashboards - Reseller Dashboard */}
            {showResellerDashboard && (
              <ResellerDashboardOverlay 
                products={products.filter(p => !p.isPaused)}
                walletBalance={walletBalance}
                onClose={() => setShowResellerDashboard(false)}
                currencySymbol={currencySymbol}
                onTransferEarnings={(amt) => handleTransferEarnings(amt, 'reseller')}
                onShowToast={showToast}
                resellerEarnings={resellerEarnings}
                currentUser={authState.user}
                onRegisterReferral={(pId) => {
                  const resId = authState.user?.marketplazaId || authState.user?.id || 'usr-3';
                  setResellerReferrals(prev => ({
                    ...prev,
                    [pId]: {
                      resellerId: resId,
                      resellerName: authState.user?.name || 'Authorized Reseller'
                    }
                  }));
                }}
                pendingCommissions={orders.filter(o => o.commissionStatus === 'pending').reduce((acc, o) => acc + (o.commissionAmount ?? 0), 0)}
                orders={orders}
                theme={theme}
              />
            )}

            {/* Become a Seller / Open a Shop Page (/upgrade/seller) */}
            <BecomeSellerModal
              isOpen={showBecomeSellerModal || currentPath === '/upgrade/seller'}
              onClose={() => {
                setShowBecomeSellerModal(false);
                if (typeof window !== 'undefined' && window.location.pathname.toLowerCase() === '/upgrade/seller') {
                  window.history.pushState({}, '', '/profile');
                  setCurrentPath('/profile');
                } else if (currentPath === '/upgrade/seller') {
                  setCurrentPath(typeof window !== 'undefined' ? window.location.pathname : '/');
                }
              }}
              theme={theme}
              walletBalance={walletBalance}
              userProfile={authState.user}
              onUpgradeComplete={async ({ planId, planName }) => {
                setAuthState(prev => prev.user ? {
                  ...prev,
                  user: {
                    ...prev.user,
                    role: 'seller',
                    sellerRole: planId === 'plan_free' ? 'regular' : 'premium',
                  }
                } : prev);
                refreshWalletStatus().catch(() => {});
                setActiveWorkspace('seller');
                handleNavigateTab('sell');
                showToast(`Upgraded to ${planName} Seller!`);
              }}
              onCompleteSetup={async ({ planId, planName, shopName, storeType, marketId, customMarketName, stallNumber, locations, state, lga, address }) => {
                const res = await api.shops.createShop({
                  shop_name: shopName,
                  description: `${planName} seller on Marketplaza${customMarketName ? ` (${customMarketName})` : ''}`,
                  store_type: storeType,
                  market_id: marketId === 'OTHER' ? undefined : marketId,
                  stall_number: stallNumber,
                  operating_address: address || customMarketName,
                  locations_json: locations ? JSON.stringify(locations) : undefined,
                  unlisted_market_name: customMarketName,
                  state,
                  lga,
                } as any);
                if (!res?.status) {
                  throw new Error(res?.message || 'Could not create your shop. Please try again.');
                }
                setAuthState(prev => prev.user ? {
                  ...prev,
                  user: {
                    ...prev.user,
                    role: 'seller',
                    sellerRole: planId === 'plan_free' ? 'regular' : 'premium',
                    state: state || prev.user.state,
                    lga: lga || prev.user.lga,
                    location: address || prev.user.location,
                  }
                } : prev);
                setActiveWorkspace('seller');
                handleNavigateTab('sell');
                showToast(`Welcome! ${shopName} is now active on Marketplaza.`);
              }}
            />

            {/* J. Builder Activation Overlay */}
            {showBecomeBuilder && (
              <BecomeBuilderOverlay 
                walletBalance={walletBalance}
                onClose={() => setShowBecomeBuilder(false)}
                onFundWallet={(amount) => {
                  setWalletBalance(prev => prev + amount);
                  setTransactions(prev => [
                    {
                      id: `t-fund-${Date.now()}`,
                      type: 'funding',
                      amount: amount,
                      date: 'Just Now',
                      reference: `FUND-${Math.floor(10000 + Math.random() * 90000)}`,
                      description: 'Wallet Top-up via Bank Deposit'
                    },
                    ...prev
                  ]);
                }}
                onActivateBuilder={handleActivateBuilder}
                currencySymbol={currencySymbol}
                partnerActivationFee={subscriptionPricingConfig.partnerActivationFee}
                pendingBuilderEarnings={authState.user?.pendingBuilderEarnings ?? 11250}
                theme={theme}
                onNavigateToWallet={handleNavigateToWalletDeposit}
                isWalletActive={isWalletActive}
                onActivateWallet={handleOpenWalletActivation}
              />
            )}

            {/* K. Partner Hub Dashboard Workspace Overlay */}
            {showBuilderDashboard && (
              <BuilderDashboardOverlay 
                walletBalance={walletBalance}
                onClose={() => setShowBuilderDashboard(false)}
                currencySymbol={currencySymbol}
                onTransferEarnings={(amt) => handleTransferEarnings(amt, 'partner')}
                onShowToast={showToast}
                userRank={authState.user?.builderRank || 'Gold Master'}
                referralLink={`https://marketplaza.ng/builder?ref=${authState.user?.marketplazaId || 'MP-88210-NG'}`}
                theme={theme}
                businessCategory={authState.user?.businessCategory || 'Fashion'}
                onActivateBuilderModal={() => {
                  setShowBuilderDashboard(false);
                  setShowBecomeBuilder(true);
                }}
                isBuilder={authState.user?.isBuilder ?? false}
                onNavigateToWallet={() => {
                  setShowBuilderDashboard(false);
                  setCurrentTab('wallet');
                }}
                partnerAccount={partners.find(p => p.id === 'pt-1') || partners[0]}
                allPartners={partners}
                rankTiers={RANK_TIERS}
                pendingMonthlyEarnings={pendingMonthlyEarnings}
              />
            )}



            {/* Single State Cart Conflict Modal */}
            <AnimatePresence>
              {stateConflictModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="bg-white rounded-3xl max-w-xs w-full p-5 shadow-2xl border border-neutral-100 space-y-3.5 text-left"
                  >
                    <div className="flex items-center justify-between">
                      <div className="w-9 h-9 rounded-2xl bg-orange-100 flex items-center justify-center text-[#FF6B00]">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <button
                        onClick={() => setStateConflictModal(null)}
                        className="w-7 h-7 rounded-full bg-neutral-100 text-neutral-500 hover:text-black flex items-center justify-center text-xs font-bold"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div>
                      <h3 className="text-sm font-black text-black">Single State Cart Restriction</h3>
                      <p className="text-[11px] text-neutral-600 mt-1 leading-relaxed">
                        Your cart currently has items from <span className="font-bold text-[#FF6B00]">{stateConflictModal.cartState}</span>.
                      </p>
                      <p className="text-[11px] text-neutral-500 mt-1 leading-relaxed">
                        Orders are dispatched per state for coordinated local delivery. You cannot mix items from <strong className="text-neutral-800">{stateConflictModal.cartState}</strong> and <strong className="text-neutral-800">{stateConflictModal.productState}</strong> in one cart.
                      </p>
                    </div>

                    <div className="bg-neutral-50 rounded-2xl p-2.5 border border-neutral-200/60 text-xs space-y-1">
                      <div className="flex items-center justify-between text-neutral-500 text-[10px]">
                        <span>Current Cart:</span>
                        <span className="font-extrabold text-neutral-800 bg-neutral-200 px-2 py-0.5 rounded-full">{stateConflictModal.cartState}</span>
                      </div>
                      <div className="flex items-center justify-between text-neutral-500 text-[10px]">
                        <span>New Product:</span>
                        <span className="font-extrabold text-[#FF6B00] bg-orange-100 px-2 py-0.5 rounded-full">{stateConflictModal.productState}</span>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <button
                        onClick={handleSwitchCartToNewState}
                        className="w-full py-2.5 bg-[#FF6B00] hover:bg-[#e05e00] active:scale-[0.98] text-white font-bold text-xs rounded-xl transition-all shadow-md shadow-orange-500/20"
                      >
                        Start New Cart in {stateConflictModal.productState}
                      </button>
                      <button
                        onClick={() => setStateConflictModal(null)}
                        className="w-full py-2 bg-neutral-100 hover:bg-neutral-200 active:scale-[0.98] text-neutral-700 font-bold text-xs rounded-xl transition-all"
                      >
                        Keep {stateConflictModal.cartState} Cart
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

          </div>
        )}
      </PhoneFrame>

      {/* Auth Modal Overlay - Shown when guest clicks Sign In / Register or an action requiring authentication */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl bg-[#0B0B0E] border border-white/10 shadow-2xl">
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute top-4 right-4 z-50 p-2 rounded-full bg-neutral-800 text-neutral-300 hover:text-white cursor-pointer"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
            <AuthScreens 
              authState={authState} 
              setAuthState={(newAuth: any) => {
                setAuthState(newAuth);
                if (newAuth && typeof newAuth === 'object' && newAuth.isAuthenticated) {
                  setShowAuthModal(false);
                }
              }} 
              currencySymbol={currencySymbol}
            />
          </div>
        </div>
      )}


      {/* Sandbox Environment Simulator Lab */}
      <AnimatePresence>
        {showSandboxModal && (
          <SandboxEnvironmentModal
            isOpen={showSandboxModal}
            onClose={() => setShowSandboxModal(false)}
            currencySymbol={currencySymbol}
            onSelectCurrency={setCurrencySymbol}
            isPayday={isPayday}
            onTogglePayday={() => {
              setIsPayday(prev => {
                const nextState = !prev;
                api.payday.toggle(nextState).catch(() => {});
                showToast(nextState ? 'Payday enabled (Payday active)' : 'Payday disabled');
                return nextState;
              });
            }}
            onSimulateCommission={handleSimulateCommission}
            emptyStatesActive={emptyStatesOverride}
            onToggleEmptyStates={() => {
              const nextVal = !emptyStatesOverride;
              setEmptyStatesOverride(nextVal);
              showToast(`Empty state ${nextVal ? 'activated' : 'deactivated'}`);
            }}
            onTriggerSuccess={setSuccessOverlayType}
            deliveryRole={authState.user?.deliveryRole || 'none'}
            onAdminApproveDelivery={handleAdminApproveDelivery}
            onResetSandbox={handleResetSandbox}
            user={authState.user}
            orders={orders}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onSimulateReferredSignup={handleSimulateReferredSignup}
            onDepositFunds={handleDepositFunds}
            onShowToast={showToast}
            onWalletStatusChanged={refreshWalletStatus}
            onBypassLogin={() => {
              setAuthState(prev => ({
                isAuthenticated: !prev.isAuthenticated,
                step: prev.isAuthenticated ? 'welcome' : 'authenticated',
                user: prev.isAuthenticated ? null : {
                  name: 'Sandbox Merchant',
                  email: 'sandbox@marketplaza.app',
                  marketplazaId: 'MP-SANDBOX-99',
                  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
                  isVerified: true,
                  deliveryRole: 'none'
                }
              }));
              showToast('Toggled authentication bypass');
            }}
          />
        )}
      </AnimatePresence>

      {/* Standalone Admin Console now isolated in /admin/ */}

      {/* Marketplaza Ads System Modal (SELL / BRAND / REACH) */}
      {showAdsModal && (
        <MarketplazaAdsModal
          isOpen={showAdsModal}
          onClose={() => setShowAdsModal(false)}
          initialTab={initialAdsTab}
          products={products}
          walletBalance={walletBalance}
          currencySymbol={currencySymbol}
          user={authState.user}
          billboardCampaigns={billboardCampaigns}
          billboardPricingConfig={billboardPricingConfig}
          onCreateBillboardCampaign={handleCreateBillboardCampaign}
          onPauseBillboardCampaign={handlePauseBillboardCampaign}
          onResumeBillboardCampaign={handleResumeBillboardCampaign}
          sponsoredCampaigns={sponsoredCampaigns}
          sponsoredPricingConfig={sponsoredPricingConfig}
          onCreateSponsoredCampaign={handleCreateSponsoredCampaign}
          onPauseSponsoredCampaign={handlePauseSponsoredCampaign}
          onResumeSponsoredCampaign={handleResumeSponsoredCampaign}
          offSiteRequests={offSiteRequests}
          offSitePricingConfig={offSitePricingConfig}
          onCreateOffSiteRequest={handleCreateOffSiteRequest}
          onNavigateToWalletDeposit={() => {
            setShowAdsModal(false);
            setCurrentTab('wallet');
            setAutoOpenWalletDeposit(true);
            showToast('Please fund your wallet to book your ad campaign.');
          }}
          theme={theme}
          isWalletActive={isWalletActive}
          onActivateWallet={handleOpenWalletActivation}
        />
      )}

      {/* Create Billboard Campaign Modal */}
      {showCreateBillboardModal && (
        <CreateBillboardModal
          isOpen={showCreateBillboardModal}
          onClose={() => setShowCreateBillboardModal(false)}
          products={products}
          walletBalance={walletBalance}
          currencySymbol={currencySymbol}
          pricingConfig={billboardPricingConfig}
          user={authState.user}
          onSubmitCampaign={handleCreateBillboardCampaign}
          onNavigateToWalletDeposit={() => {
            setShowCreateBillboardModal(false);
            setCurrentTab('wallet');
            setAutoOpenWalletDeposit(true);
            showToast('Please fund your wallet to book your Billboard campaign.');
          }}
          theme={theme}
          isWalletActive={isWalletActive}
          onActivateWallet={handleOpenWalletActivation}
        />
      )}

      {/* Providus Bank / Marketplaza Wallet Tier-1 KYC Activation Modal */}
      {showWalletActivationModal && (
        <WalletActivationModal
          userId={currentWalletUserId}
          userName={authState.user?.name || 'User'}
          userEmail={authState.user?.email || 'user@marketplaza.app'}
          currentStatus={walletStatus}
          onActivated={handleWalletActivated}
          onStatusChange={(newStatus) => {
            setWalletStatus(newStatus);
            if (newStatus === 'ACTIVE') {
              refreshWalletStatus();
            }
          }}
          onClose={() => setShowWalletActivationModal(false)}
          theme={theme}
        />
      )}

      {/* Full Prototype System Wireframe Modal */}
      <WireframeModal 
        isOpen={showWireframe}
        onClose={() => setShowWireframe(false)}
        onShowToast={showToast}
      />

      {/* Public Profile & Catalogue Modal (Unified Follow & Shop Experience) */}
      <PublicProfileModal
        isOpen={Boolean(viewingPublicProfile)}
        onClose={() => {
          setViewingPublicProfile(null);
          try {
            if (/^\/(?:shop|store|catalog)\//i.test(window.location.pathname)) {
              window.history.pushState(null, '', '/');
            }
          } catch {}
        }}
        user={viewingPublicProfile}
        products={products}
        isFollowing={viewingPublicProfile ? isFollowingSeller(viewingPublicProfile.name) : false}
        onToggleFollow={(targetName, targetId) => handleToggleFollow(targetName, targetId)}
        followingNames={followingNames}
        onSelectProduct={(p) => {
          setViewingPublicProfile(null);
          handleSelectProduct(p);
        }}
        onTriggerCheckout={(p) => {
          setViewingPublicProfile(null);
          handleTriggerBuyNow(p);
        }}
        onAddToCart={(p) => {
          handleAddToCart(p, false, 1);
        }}
        onTriggerPss={(p) => {
          setViewingPublicProfile(null);
          setActivePssProduct(p);
        }}
        onTriggerResell={(p) => {
          setViewingPublicProfile(null);
          if (authState.user?.isReseller) {
            setResellProductModal(p);
          } else {
            setBecomeResellerProduct(p);
          }
        }}
        onOpenShare={(p) => {
          setSharingProduct(p);
        }}
        currencySymbol={currencySymbol}
        theme={theme}
        businessVerifications={businessVerifications}
        orders={orders}
        currentLoggedInUser={authState.user ? { name: authState.user.name, id: (authState.user as any).id, email: authState.user.email } : null}
        onOpenChat={handleOpenCommunication}
      />

      {/* Incoming Voice Call Banner */}
      {incomingVoiceCall && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[140] w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-[#111218] border border-emerald-500/40 text-white p-4 shadow-2xl flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block">
              Incoming Voice Call
            </span>
            <p className="text-sm font-black truncate">{incomingVoiceCall.caller_name || 'Marketplaza User'}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                const c = incomingVoiceCall;
                setIncomingVoiceCall(null);
                api.calls.reject(c.call_id).catch(() => {});
              }}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => {
                const c = incomingVoiceCall;
                setIncomingVoiceCall(null);
                let parsedIce: any[] = [];
                try {
                  parsedIce = c.caller_ice_json ? JSON.parse(c.caller_ice_json) : [];
                } catch {}
                setAnsweredCallSession({
                  callId: c.call_id,
                  offerSdp: c.offer_sdp,
                  callerIce: Array.isArray(parsedIce) ? parsedIce : [],
                });
                setActiveCommunication({
                  user: {
                    id: c.caller_id,
                    name: c.caller_name || 'Marketplaza User',
                  },
                });
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              Answer
            </button>
          </div>
        </div>
      )}

      {/* Unified Communication Drawer (Voice Call + Chat) */}
      <CommunicationDrawer
        isOpen={Boolean(activeCommunication)}
        onClose={() => {
          setActiveCommunication(null);
          setAnsweredCallSession(null);
        }}
        user={activeCommunication?.user || null}
        currentUserId={authState.user?.id}
        product={activeCommunication?.product || null}
        currencySymbol={currencySymbol}
        theme={theme}
        onShowToast={showToast}
        incomingCallSession={answeredCallSession}
        onClearIncomingCall={() => setAnsweredCallSession(null)}
        onSelectProduct={(p) => {
          setActiveCommunication(null);
          handleSelectProduct(p);
        }}
      />

      {/* Direct Messages & Conversations Inbox Modal */}
      <ConversationsModal
        isOpen={showConversationsModal}
        onClose={() => setShowConversationsModal(false)}
        onSelectConversation={(partner, product) => {
          handleOpenCommunication(partner, product);
        }}
        theme={theme}
        currencySymbol={currencySymbol}
        products={products}
      />

      {/* PSS Option Choice Modal (Pay Alone vs Community PSS) */}
      {activePssProduct && (
        <PssChoiceModal
          isOpen={Boolean(activePssProduct)}
          onClose={() => setActivePssProduct(null)}
          product={activePssProduct}
          currencySymbol={currencySymbol}
          theme={theme}
          walletBalance={walletBalance}
          onFundWallet={() => {
            setActivePssProduct(null);
            handleNavigateToWalletDeposit();
          }}
          onStartAlone={(planData) => {
            if (walletBalance < planData.depositAmount) {
              showToast(`Insufficient Marketplaza Wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Needed: ${currencySymbol}${(planData.depositAmount ?? 0).toLocaleString()}.`);
              setActivePssProduct(null);
              handleNavigateToWalletDeposit();
              return;
            }

            const remainingBal = planData.totalPrice - planData.depositAmount;
            const isDaily = planData.paymentFrequency === 'daily' || !planData.paymentFrequency;
            const calculatedInstallment = planData.installmentAmount || (isDaily
              ? Math.max(500, Math.ceil(remainingBal / (planData.periodDays || 30)))
              : Math.ceil(remainingBal / Math.max(1, Math.round((planData.periodDays || 30) / 7))));

            const newPlan: UserPssPlan = {
              id: `pss-plan-${Date.now()}`,
              productId: activePssProduct.id,
              productName: activePssProduct.name,
              productImage: activePssProduct.image,
              sellerName: activePssProduct.sellerName,
              sellerId: activePssProduct.sellerId,
              totalPrice: planData.totalPrice,
              depositPercent: planData.depositPercent,
              depositAmount: planData.depositAmount,
              installmentAmount: calculatedInstallment,
              periodDays: planData.periodDays,
              paymentPeriodDays: planData.periodDays,
              paymentFrequency: planData.paymentFrequency || 'daily',
              totalPaid: planData.depositAmount,
              amountPaid: planData.depositAmount,
              installmentsPaidCount: 1,
              status: 'active',
              createdAt: Date.now(),
              startDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
              targetCompletionDate: new Date(Date.now() + planData.periodDays * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
              isCommunity: false
            };
            const started = handleStartPssPlan(newPlan);
            if (started) {
              setActivePssProduct(null);
            }
          }}
          onJoinCommunity={(group) => {
            setActivePssProduct(null);
            setActiveCommunityGroup(group);
          }}
          onCreateCommunity={(data) => {
            const effDepPercent = (data as any).depositPercent || activePssProduct.pssDepositPercent || 10;
            const depositAmt = (data as any).depositAmount || Math.round(activePssProduct.price * (effDepPercent / 100));
            if (walletBalance < depositAmt) {
              showToast(`Insufficient Marketplaza Wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Needed: ${currencySymbol}${depositAmt.toLocaleString()}.`);
              setActivePssProduct(null);
              handleNavigateToWalletDeposit();
              return;
            }

            const newGroup: CommunityPssGroup = {
              id: `pss-group-${Date.now()}`,
              productId: activePssProduct.id,
              productName: activePssProduct.name,
              productImage: activePssProduct.image,
              sellerName: activePssProduct.sellerName,
              sellerId: activePssProduct.sellerId,
              totalPrice: activePssProduct.pssPrice || activePssProduct.price,
              depositPercent: effDepPercent,
              paymentPeriodDays: activePssProduct.pssPaymentPeriodDays || 30,
              title: data.title,
              description: data.description,
              participantsCount: 1,
              totalContributed: depositAmt,
              createdAt: Date.now(),
              creatorName: authState.user?.name || 'You',
              creatorAvatar: authState.user?.avatar,
              isUserJoined: true,
              chatMessages: [
                {
                  id: `msg-${Date.now()}`,
                  senderName: authState.user?.name || 'You',
                  senderAvatar: authState.user?.avatar,
                  text: `Created this PSS group for ${activePssProduct.name}. Welcome everyone!`,
                  timestamp: 'Just now',
                  isSystem: true
                }
              ]
            };
            setCommunityPssGroups(prev => [newGroup, ...prev]);

            // Also start personal plan for the creator
            const remaining = activePssProduct.price - depositAmt;
            const days = activePssProduct.pssPaymentPeriodDays || 30;
            const freq = activePssProduct.pssInstallmentFrequency || 'daily';
            const instAmt = freq === 'daily'
              ? Math.max(500, Math.ceil(remaining / days))
              : Math.ceil(remaining / Math.max(1, Math.round(days / 7)));

            const newPlan: UserPssPlan = {
              id: `pss-plan-${Date.now()}`,
              productId: activePssProduct.id,
              productName: activePssProduct.name,
              productImage: activePssProduct.image,
              sellerName: activePssProduct.sellerName,
              sellerId: activePssProduct.sellerId,
              totalPrice: activePssProduct.price,
              depositPercent: effDepPercent,
              depositAmount: depositAmt,
              installmentAmount: instAmt,
              periodDays: days,
              paymentPeriodDays: days,
              paymentFrequency: freq,
              totalPaid: depositAmt,
              amountPaid: depositAmt,
              installmentsPaidCount: 1,
              status: 'active',
              createdAt: Date.now(),
              startDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
              targetCompletionDate: new Date(Date.now() + days * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
              isCommunity: true,
              communityGroupId: newGroup.id
            };
            handleStartPssPlan(newPlan, false);
            setActivePssProduct(null);
            setActiveCommunityGroup(newGroup);
          }}
        />
      )}

      {/* Community PSS View & Chat Modal */}
      {activeCommunityGroup && (
        <CommunityPssViewModal
          isOpen={Boolean(activeCommunityGroup)}
          onClose={() => setActiveCommunityGroup(null)}
          group={activeCommunityGroup}
          currencySymbol={currencySymbol}
          theme={theme}
          user={authState.user}
          walletBalance={walletBalance}
          userPlan={userPssPlans.find(p => (activeCommunityGroup?.id && p.communityGroupId === activeCommunityGroup.id) || (p.productId === activeCommunityGroup?.productId)) || null}
          onFundWallet={(needed) => {
            setActiveCommunityGroup(null);
            handleNavigateToWalletDeposit();
          }}
          onPayInstallment={(planId, amount) => {
            return handleMakeInstallmentPayment(planId, amount);
          }}
          onUnlockCheckout={(plan) => {
            setActiveCommunityGroup(null);
            handleProceedToDeliveryCheckout(plan);
          }}
          onShowToast={(msg) => showToast(msg)}
          onJoinGroup={(group, chosenDepositAmt) => {
            const pssPrice = group.totalPrice || group.product?.pssPrice || group.product?.price || 0;
            const baseDepositPercent = group.depositPercent || group.product?.pssDepositPercent || 10;
            const minAllowedDeposit = Math.round((pssPrice * 10) / 100);
            const defaultDeposit = Math.round((pssPrice * baseDepositPercent) / 100);
            const depositAmt = chosenDepositAmt && chosenDepositAmt >= minAllowedDeposit ? chosenDepositAmt : defaultDeposit;
            const calculatedDepPercent = pssPrice > 0 ? Math.round((depositAmt / pssPrice) * 100) : baseDepositPercent;
            const paymentPeriodDays = group.paymentPeriodDays || group.product?.pssPaymentPeriodDays || 30;

            if (walletBalance < depositAmt) {
              showToast(`Insufficient Marketplaza Wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Needed: ${currencySymbol}${depositAmt.toLocaleString()}.`);
              setActiveCommunityGroup(null);
              handleNavigateToWalletDeposit();
              return;
            }

            setCommunityPssGroups(prev => prev.map(g => {
              if (g.id !== group.id) return g;
              return {
                ...g,
                participantsCount: g.participantsCount + 1,
                isUserJoined: true
              };
            }));

            // Create personal plan for this product
            const remaining = Math.max(0, pssPrice - depositAmt);
            const freq = group.product?.pssInstallmentFrequency || 'daily';
            const instAmt = freq === 'daily'
              ? Math.max(500, Math.ceil(remaining / Math.max(1, paymentPeriodDays)))
              : Math.ceil(remaining / Math.max(1, Math.round(paymentPeriodDays / 7)));

            const newPlan: UserPssPlan = {
              id: `pss-plan-${Date.now()}`,
              productId: group.productId,
              productName: group.productName || group.product?.name || 'Community PSS Product',
              productImage: group.productImage || group.product?.image || '',
              sellerName: group.sellerName || group.product?.sellerName || 'Verified Seller',
              sellerId: group.sellerId || group.product?.sellerId,
              totalPrice: pssPrice,
              depositPercent: calculatedDepPercent,
              depositAmount: depositAmt,
              installmentAmount: instAmt,
              periodDays: paymentPeriodDays,
              paymentPeriodDays: paymentPeriodDays,
              paymentFrequency: freq,
              totalPaid: depositAmt,
              amountPaid: depositAmt,
              installmentsPaidCount: 1,
              status: 'active',
              createdAt: Date.now(),
              startDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
              targetCompletionDate: new Date(Date.now() + paymentPeriodDays * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
              isCommunity: true,
              communityGroupId: group.id
            };
            handleStartPssPlan(newPlan, false);
          }}
          onSendMessage={(groupId, messageText) => {
            setCommunityPssGroups(prev => prev.map(g => {
              if (g.id !== groupId) return g;
              const newMsg = {
                id: `msg-${Date.now()}`,
                senderName: authState.user?.name || 'You',
                senderAvatar: authState.user?.avatar,
                text: messageText,
                timestamp: 'Just now'
              };
              return {
                ...g,
                chatMessages: [...(g.chatMessages || []), newMsg]
              };
            }));
          }}
          onMakePayment={(amount) => {
            // Find user plan for this product
            const plan = userPssPlans.find(p => p.productId === activeCommunityGroup.productId && p.status === 'active');
            if (plan) {
              handleMakeInstallmentPayment(plan.id, amount);
            } else {
              showToast(`Recorded payment of ${currencySymbol}${amount.toLocaleString()}!`);
            }
          }}
        />
      )}

      {/* User PSS Active & Completed Plans Dashboard */}
      {isPssPlansDashboardOpen && (
        <PssPlansDashboardModal
          isOpen={isPssPlansDashboardOpen}
          onClose={() => setIsPssPlansDashboardOpen(false)}
          plans={userPssPlans}
          currencySymbol={currencySymbol}
          theme={theme}
          walletBalance={walletBalance}
          onFundWallet={() => {
            setIsPssPlansDashboardOpen(false);
            handleNavigateToWalletDeposit();
          }}
          onMakeInstallmentPayment={handleMakeInstallmentPayment}
          onProceedToDeliveryCheckout={handleProceedToDeliveryCheckout}
          onExplorePss={() => {
            setIsPssPlansDashboardOpen(false);
            setCurrentTab('home');
          }}
        />
      )}

      {showDemoButton && (
        <button
          type="button"
          onClick={() => setShowSandboxModal(true)}
          className="fixed bottom-24 right-4 z-40 flex items-center gap-2 rounded-full bg-[#FF6B00] px-4 py-2.5 text-xs font-semibold text-white shadow-lg hover:bg-[#e55f00] transition-colors cursor-pointer"
          title="Open Interactive Demo"
        >
          <Sparkles className="w-4 h-4" />
          <span>Demo</span>
        </button>
      )}

    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <NotificationProvider>
        <MarketplazaApp />
      </NotificationProvider>
    </BrowserRouter>
  );
}

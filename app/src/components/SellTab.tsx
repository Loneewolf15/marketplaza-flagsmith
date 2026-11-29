import React, { useState, useRef, useMemo, useEffect } from 'react';
import { 
  TrendingUp, Plus, LayoutList, Package, DollarSign, 
  Eye, CheckCircle, CheckCircle2, ChevronRight, ChevronLeft, ArrowLeft, X, Image as ImageIcon, Sparkles, Trash2, MapPin,
  ShieldCheck, Award, Wallet, ArrowRight, Star, Store, Truck, Phone, Copy, User,
  Pencil, Pause, Play, Minus, Flame, Clock, XCircle, Upload, Video, Calendar, AlertCircle,
  Megaphone, Tag, Globe, SlidersHorizontal, Lock, Scale, ChevronDown, ChevronUp, HelpCircle, Check, MessageSquare,
  Share2, ExternalLink, LayoutDashboard, PlusCircle, Menu, Building2
} from 'lucide-react';
import { Product, Market, Order, BusinessVerificationRequest } from '../types';
import { NIGERIAN_STATES_AND_LGAS, getProductLocationDisplay, StateLgaOption } from '../data/locations';
import { ProcessingOverlay } from './ProcessingOverlay';
import { ImageUploader } from './ImageUploader';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { VariantBadges } from './VariantBadges';
import { TransactionPinModal } from './TransactionPinModal';
import { EscrowDispatchTimer } from './EscrowDispatchTimer';
import { copyToClipboard } from '../utils/clipboard';
import { SellerPerformanceCard } from './SellerPerformanceCard';
import { SellerCustomerOrders } from './SellerCustomerOrders';
import { computeSellerAnalytics, AnalyticsPeriod, UnifiedMerchantAnalytics } from '../lib/merchantAnalytics';
import { normalizeStateName } from '../utils/deliveryAndEscrow';
import { RequestsTab } from './RequestsTab';
import { resolveProductImageUrl, getProductFallbackImage } from '../utils/imageUrl';
import api from '../services/apiClient';
import { MetaConnectCard } from './MetaConnectCard';
import { PAN_AFRICAN_DEPARTMENTS } from '../data/taxonomy';
import { isBusinessVerificationRequired, isInHouseDeliveryEnabled } from '../services/flagsmithService';

interface DeliveryAgent {
  id?: string;
  name: string;
  location?: string;
  assignedMarket?: string;
  phone: string;
  email?: string;
  vehicle?: string;
  vehicleType?: string;
  status?: string;
}

const DELIVERY_AGENTS: DeliveryAgent[] = [
  { name: 'Chinedu Okeke', location: 'Balogun Market & Lagos Island', phone: '+234 803 111 2222', vehicle: 'Motorcycle' },
  { name: 'Kojo Mensah', location: 'Kejetia Market & Kumasi', phone: '+233 24 411 2233', vehicle: 'Motorcycle' },
  { name: 'Yusuf Ibrahim', location: 'Kurmi Market & Kano', phone: '+234 806 333 4444', vehicle: 'Motorcycle' },
  { name: 'Adebayo Adesina', location: 'Alaba International & Ojo', phone: '+234 812 555 6666', vehicle: 'Motorcycle' },
  { name: 'Emeka Nwosu', location: 'Ariaria International & Aba', phone: '+234 805 777 8888', vehicle: 'Motorcycle' },
  { name: 'Efe Okey', location: 'New Benin Market & Benin City', phone: '+234 809 999 0000', vehicle: 'Motorcycle' },
  { name: 'Blessing Pepple', location: 'Oil Mill Market & Port Harcourt', phone: '+234 815 222 3333', vehicle: 'Motorcycle' },
  { name: 'Sani Adamu', location: 'Wuse Market & Abuja', phone: '+234 802 444 5555', vehicle: 'Motorcycle' }
];

const PREMIUM_SELLER_BENEFITS = [
  "Up to 50 active product listings",
  "Respond to 20 Buyer Product Requests monthly",
  "Business verification eligibility",
  "Verified seller badge after approval",
  "Advanced sales analytics and reports",
  "Create customer discount codes for checkout",
];

export interface ShopBranch {
  id: string;
  state: string;
  marketName: string;
  stallAddress: string;
  marketId?: string;
  customMarketName?: string;
  stallNumber?: string;
}

export interface UserShopData {
  shopId?: string;
  shopName: string;
  storeType: 'physical' | 'online';
  marketId?: string;
  marketName?: string;
  stallNumber?: string;
  operatingAddress?: string;
  locations?: ShopBranch[];
}

const DEFAULT_NIGERIAN_MARKETS = [
  { id: 'mkt_alaba_01', name: 'Alaba International Market', state: 'Lagos' },
  { id: 'mkt_compvil_03', name: 'Computer Village', state: 'Lagos' },
  { id: 'mkt_balogun_02', name: 'Balogun Market', state: 'Lagos' },
  { id: 'mkt_tradefair_01', name: 'Trade Fair Complex', state: 'Lagos' },
  { id: 'mkt_ariaria_04', name: 'Ariaria International Market', state: 'Abia' },
  { id: 'mkt_onitsha_05', name: 'Main Market Onitsha', state: 'Anambra' },
  { id: 'mkt_kurmi_06', name: 'Kurmi Market', state: 'Kano' },
  { id: 'mkt_wuse_07', name: 'Wuse Market', state: 'Abuja (FCT)' },
  { id: 'mkt_bodija_08', name: 'Bodija Market', state: 'Oyo' },
  { id: 'mkt_mile12_09', name: 'Mile 12 International Market', state: 'Lagos' }
];

interface SellTabProps {
  products: Product[];
  onAddProduct: (p: Omit<Product, 'id' | 'unitsSold' | 'isVerified'>) => Promise<{ success: boolean; message?: string; listingId?: string; slug?: string; product?: Product; whatsappShareCard?: string }> | any;
  markets: Market[];
  categories: string[];
  currencySymbol: string;
  onSelectProduct: (p: Product) => void;
  onRemoveProduct: (id: string) => void;
  onUpdateProduct?: (p: Product) => void;
  // Role upgrade props
  sellerRole?: 'none' | 'regular' | 'premium';
  sellerName?: string;
  sellerId?: string;
  currentUserName?: string;
  onActivateSeller?: (role: 'regular' | 'premium', fee: number) => void;
  walletBalance?: number;
  onFundWallet?: (amount: number) => void;
  theme?: 'light' | 'dark';
  orders?: Order[];
  onUpdateOrderStatus?: (orderId: string, status: Order['status'], details?: any) => void;
  onShowToast?: (msg: string) => void;
  deliveryAgents?: DeliveryAgent[];
  verificationRequest?: BusinessVerificationRequest | null;
  onSubmitVerification?: (req: { businessLocation: string; businessPhone: string; shopPhotoUrl: string; selfieUrl: string; cacCertificateUrl?: string }) => void;
  onNavigateToWallet?: () => void;
  onOpenAdsModal?: (initialTab?: 'sell' | 'brand' | 'reach' | 'manager') => void;
  sellerLocations?: StateLgaOption[];
  premiumSellerFee?: number;
  isWalletActive?: boolean;
  autoOpenUpgrade?: boolean;
  onClearAutoOpenUpgrade?: () => void;
  initialDashboardSection?: 'orders' | 'analytics' | 'growth';
  onClearInitialDashboardSection?: () => void;
  onOpenUpgradePage?: () => void;
  onActivateWallet?: () => void;
  onOpenChat?: (user: any, product?: any) => void;
}

export function SellTab({
  products,
  onAddProduct,
  markets,
  categories,
  currencySymbol,
  onSelectProduct,
  onRemoveProduct,
  onUpdateProduct,
  sellerRole = 'none',
  sellerName,
  sellerId,
  currentUserName,
  onActivateSeller,
  walletBalance = 0,
  onFundWallet,
  theme = 'light',
  orders = [],
  onUpdateOrderStatus,
  onShowToast,
  deliveryAgents,
  verificationRequest = null,
  onSubmitVerification,
  onNavigateToWallet,
  onOpenAdsModal,
  sellerLocations,
  premiumSellerFee = 5000,
  isWalletActive = true,
  autoOpenUpgrade = false,
  onClearAutoOpenUpgrade,
  initialDashboardSection,
  onClearInitialDashboardSection,
  onOpenUpgradePage,
  onActivateWallet,
  onOpenChat
}: SellTabProps) {
  const effectiveSellerName = (sellerName && sellerName !== 'Guest Merchant (You)' && sellerName !== 'Guest Merchant')
    ? sellerName 
    : (currentUserName || 'Merchant');
  const effectiveSellerId = sellerId || 'current_user';
  const shopStorageKey = `mpz_user_shop_profile:${effectiveSellerId}`;

  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'create' | 'inventory' | 'demands'>(() => {
    try {
      const saved = localStorage.getItem('marketplaza_sell_subtab');
      if (saved && ['dashboard', 'create', 'inventory', 'demands'].includes(saved)) {
        return saved as any;
      }
    } catch {}
    return 'dashboard';
  });

  useEffect(() => {
    try {
      localStorage.setItem('marketplaza_sell_subtab', activeSubTab);
    } catch {}
  }, [activeSubTab]);

  const [customCategory, setCustomCategory] = useState('');
  const [editCustomCategory, setEditCustomCategory] = useState('');
  const [editModalTab, setEditModalTab] = useState<'basics' | 'media' | 'logistics'>('basics');
  const [upgradeStep, setUpgradeStep] = useState<'selection' | 'insufficient'>('selection');
  const [confirmingRole, setConfirmingRole] = useState<'regular' | 'premium' | null>(null);
  const [showPremiumPrompt, setShowPremiumPrompt] = useState<{
    type: 'initial' | 'upgrade';
    action: 'direct' | 'fund';
    amountToFund?: number;
  } | null>(null);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingPremiumType, setPendingPremiumType] = useState<'initial' | 'upgrade' | null>(null);

  const [showShopMenu, setShowShopMenu] = useState(false);

  // User registered shop profile state
  const [userShop, setUserShop] = useState<UserShopData | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem(shopStorageKey);
        if (stored) return JSON.parse(stored);
      } catch {}
    }
    return null;
  });
  const [isCheckingExistingShop, setIsCheckingExistingShop] = useState(Boolean(sellerId && sellerId !== 'current_user'));

  const [activePlanInfo, setActivePlanInfo] = useState<{ planId: string; planName: string; maxShops: number; maxListings: number; expiresAt?: string | null; autoRenew?: boolean }>(() => ({
    planId: sellerRole === 'premium' ? 'plan_plus' : 'plan_free',
    planName: sellerRole === 'premium' ? 'Plus' : 'Regular',
    maxShops: sellerRole === 'premium' ? 2 : 1,
    maxListings: sellerRole === 'premium' ? 50 : 15,
    expiresAt: null,
    autoRenew: false,
  }));
  const [isTogglingAutoRenew, setIsTogglingAutoRenew] = useState(false);
  const [activeLocationIdx, setActiveLocationIdx] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`mpz_active_loc:${effectiveSellerId}`);
      const parsed = saved ? parseInt(saved, 10) : 0;
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    } catch { return 0; }
  });
  const [menuAddLocOpen, setMenuAddLocOpen] = useState(false);
  const [menuNewMarketId, setMenuNewMarketId] = useState('');
  const [menuNewCustomMarket, setMenuNewCustomMarket] = useState('');
  const [menuNewStallNo, setMenuNewStallNo] = useState('');
  const [menuLocSaving, setMenuLocSaving] = useState(false);
  const [menuLocError, setMenuLocError] = useState('');

  useEffect(() => {
    let isCurrent = true;
    setIsCheckingExistingShop(Boolean(sellerId && sellerId !== 'current_user'));
    setUserShop(() => {
      try {
        const stored = localStorage.getItem(shopStorageKey);
        return stored ? JSON.parse(stored) : null;
      } catch { return null; }
    });
    if (!sellerId || sellerId === 'current_user') {
      setIsCheckingExistingShop(false);
      return () => { isCurrent = false; };
    }

    api.subscriptions?.mySubscription?.().then((subRes: any) => {
      if (!isCurrent || !subRes?.status) return;
      const sub = subRes?.data?.subscription;
      const plan = subRes?.data?.plan;
      const planId = sub?.plan_id || plan?.plan_id || (sellerRole === 'premium' ? 'plan_plus' : 'plan_free');
      const maxShops = Number(plan?.max_shops) || (
        planId === 'plan_premium' ? 15 : planId === 'plan_pro' ? 5 : planId === 'plan_plus' ? 2 : 1
      );
      const planName = plan?.name || (
        planId === 'plan_premium' ? 'Premium' : planId === 'plan_pro' ? 'Pro' : planId === 'plan_plus' ? 'Plus' : 'Regular'
      );
      const maxListings = Number(plan?.max_listings) || (
        planId === 'plan_premium' ? 99999 : planId === 'plan_pro' ? 150 : planId === 'plan_plus' ? 50 : 10
      );
      setActivePlanInfo({
        planId,
        planName,
        maxShops,
        maxListings,
        expiresAt: sub?.expires_at || null,
        autoRenew: Boolean(Number(sub?.auto_renew)),
      });
    }).catch(() => {});

    api.shops.myShops().then(result => {
      if (!isCurrent || !result.status) return;
      const rows = result.data?.shops;
      if (!Array.isArray(rows) || rows.length === 0) return;
      const shop = rows.find((row: any) => row.status === 'active') || rows[0];
      let locations: ShopBranch[] = [];
      try {
        const parsed = typeof shop.locations_json === 'string' ? JSON.parse(shop.locations_json) : shop.locations_json;
        if (Array.isArray(parsed)) {
          locations = parsed.map((entry: any, i: number) => {
            const mId = entry.marketId || entry.market_id || '';
            const matchedMkt = markets.find(m => m.id === mId);
            return {
              id: entry.id || `loc_${i}`,
              state: entry.state || matchedMkt?.state || '',
              marketId: mId,
              customMarketName: entry.customMarketName || '',
              marketName: entry.marketName || entry.customMarketName || matchedMkt?.name || shop.market_name || 'Physical Market',
              stallNumber: entry.stallNumber || entry.stallAddress || '',
              stallAddress: entry.stallAddress || entry.stallNumber || '',
            };
          });
        }
      } catch {}
      const mappedShop: UserShopData = {
        shopId: shop.shop_id,
        shopName: shop.shop_name || effectiveSellerName,
        storeType: shop.store_type === 'online' ? 'online' : 'physical',
        marketId: shop.market_id || undefined,
        marketName: shop.market_name || undefined,
        stallNumber: shop.stall_number || undefined,
        operatingAddress: shop.operating_address || undefined,
        locations
      };
      setUserShop(mappedShop);
      try { localStorage.setItem(shopStorageKey, JSON.stringify(mappedShop)); } catch {}
    }).catch(() => {}).finally(() => {
      if (isCurrent) setIsCheckingExistingShop(false);
    });

    return () => { isCurrent = false; };
  }, [effectiveSellerName, sellerId, shopStorageKey, sellerRole]);

  // Auto-populate listing market, state, and shop/suite details from active shop location
  useEffect(() => {
    if (!userShop) return;
    const activeLoc = userShop.locations?.[activeLocationIdx] || userShop.locations?.[0];
    const resolvedMarketId = activeLoc?.marketId || userShop.marketId || '';
    const resolvedStall = activeLoc?.stallAddress || activeLoc?.stallNumber || userShop.stallNumber || '';
    const matchedMkt = markets.find(m => m.id === resolvedMarketId);
    const resolvedState = activeLoc?.state || matchedMkt?.state || '';

    if (resolvedMarketId && !selectedMarketId) {
      setSelectedMarketId(resolvedMarketId);
    }
    if (resolvedStall && !stallLocationDetails) {
      setStallLocationDetails(resolvedStall);
    }
    if (resolvedState && stateName === 'Lagos' && resolvedState !== 'Lagos') {
      setStateName(resolvedState);
      setLgaName('');
    }
  }, [userShop, activeLocationIdx, markets]);

  // Shop application / setup form state
  const [useMyNameForShop, setUseMyNameForShop] = useState(true);
  const [shopFormName, setShopFormName] = useState(effectiveSellerName ? `${effectiveSellerName}'s Store` : '');
  const [shopFormType, setShopFormType] = useState<'physical' | 'online'>('physical');
  const [shopFormMarketId, setShopFormMarketId] = useState('mkt_alaba_01');
  const [shopFormMarketName, setShopFormMarketName] = useState('Alaba International Market');
  const [unlistedMarketName, setUnlistedMarketName] = useState('');
  const [shopFormStallNumber, setShopFormStallNumber] = useState('');
  const [shopFormOperatingAddress, setShopFormOperatingAddress] = useState('');
  const [shopFormBranches, setShopFormBranches] = useState<ShopBranch[]>([]);
  const [newBranchState, setNewBranchState] = useState('Lagos');
  const [newBranchMarket, setNewBranchMarket] = useState('');
  const [newBranchStall, setNewBranchStall] = useState('');
  const [isAddingBranch, setIsAddingBranch] = useState(false);
  const [shopFormError, setShopFormError] = useState('');

  // Seller coupon state
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount_percent: number; discount_amount: number; final_price: number } | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const [couponError, setCouponError] = useState('');

  // Listing discount states
  const [hasDiscount, setHasDiscount] = useState(false);
  const [originalPrice, setOriginalPrice] = useState('');
  const [editHasDiscount, setEditHasDiscount] = useState(false);
  const [editOriginalPrice, setEditOriginalPrice] = useState('');

  // Keep shopFormName in sync if effectiveSellerName changes
  useEffect(() => {
    if (useMyNameForShop && effectiveSellerName) {
      setShopFormName(`${effectiveSellerName}'s Store`);
    }
  }, [useMyNameForShop, effectiveSellerName]);

  const getShopUrl = () => {
    const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const origin = (typeof window !== 'undefined' && !isLocal) ? window.location.origin : 'https://app.marketplaza.ng';
    const key = effectiveSellerId && effectiveSellerId !== 'current_user' ? effectiveSellerId : effectiveSellerName;
    return `${origin}/?shop=${encodeURIComponent(key)}`;
  };

  const getCatalogUrl = () => {
    const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const origin = (typeof window !== 'undefined' && !isLocal) ? window.location.origin : 'https://app.marketplaza.ng';
    const key = effectiveSellerId && effectiveSellerId !== 'current_user' ? effectiveSellerId : effectiveSellerName;
    return `${origin}/?catalog=${encodeURIComponent(key)}`;
  };

  const handleCopyShopUrl = async () => {
    const url = getShopUrl();
    await copyToClipboard(url);
    if (onShowToast) onShowToast('Shop storefront URL copied! Share it with buyers to view your shop.');
  };

  const handleShareShopUrl = async () => {
    const url = getShopUrl();
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${effectiveSellerName}'s Shop on Marketplaza`,
          text: `Check out my verified storefront on Marketplaza:`,
          url: url
        });
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          handleCopyShopUrl();
        }
      }
    } else {
      handleCopyShopUrl();
    }
  };

  const handleCopyCatalogUrl = async () => {
    const url = getCatalogUrl();
    await copyToClipboard(url);
    if (onShowToast) onShowToast('Catalog link copied! Anyone clicking it can view and order your products.');
  };

  const handleShareCatalogUrl = async () => {
    const url = getCatalogUrl();
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${effectiveSellerName}'s Catalog on Marketplaza`,
          text: `Browse my product catalog and place orders on Marketplaza:`,
          url: url
        });
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          handleCopyCatalogUrl();
        }
      }
    } else {
      handleCopyCatalogUrl();
    }
  };

  // Status-grouped orders filtering state
  const [orderFilter, setOrderFilter] = useState<'pending' | 'accepted' | 'processing' | 'completed' | 'rejected' | 'disputed'>('pending');
  // Modal states for managing shop
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  useEffect(() => {
    if (autoOpenUpgrade) {
      setShowUpgradeModal(true);
      onClearAutoOpenUpgrade?.();
    }
  }, [autoOpenUpgrade, onClearAutoOpenUpgrade]);
  const [selectedEditProduct, setSelectedEditProduct] = useState<Product | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editUnitOfMeasure, setEditUnitOfMeasure] = useState('piece');
  const [editSelectedMarketId, setEditSelectedMarketId] = useState('');
  const [editLgaName, setEditLgaName] = useState('');
  const [editStateName, setEditStateName] = useState('');
  const [editCondition, setEditCondition] = useState<'New' | 'Used - Like New' | 'Used - Good' | 'Refurbished'>('New');
  const [editAllowResellers, setEditAllowResellers] = useState(false);
  const [editResellerCommission, setEditResellerCommission] = useState('10');
  const [editIncludeDeliveryFee, setEditIncludeDeliveryFee] = useState(false);
  const [editEstimatedDeliveryFee, setEditEstimatedDeliveryFee] = useState('');
  const [editPackageSize, setEditPackageSize] = useState<'small' | 'medium' | 'large' | 'oversized'>('small');
  const [editWeightKg, setEditWeightKg] = useState('');
  const [editSizesInput, setEditSizesInput] = useState('');
  const [editColorsInput, setEditColorsInput] = useState('');
  const [editCustomVariantName, setEditCustomVariantName] = useState('');
  const [editCustomVariantValues, setEditCustomVariantValues] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editCoverIndex, setEditCoverIndex] = useState<number>(0);
  const [editVideo, setEditVideo] = useState<string>('');
  const [editVideoName, setEditVideoName] = useState<string>('');
  
  const [selectedStockProduct, setSelectedStockProduct] = useState<Product | null>(null);
  const [stockUpdateVal, setStockUpdateVal] = useState('');
  
  // Business Verification Modal State
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verifLocation, setVerifLocation] = useState('');
  const [verifPhone, setVerifPhone] = useState('');
  const [verifShopPhoto, setVerifShopPhoto] = useState('');
  const [verifSelfie, setVerifSelfie] = useState('');
  const [verifCac, setVerifCac] = useState('');
  const [verifError, setVerifError] = useState('');
  
  // States for order actions and delivery coordination
  const [acceptConfirmingOrder, setAcceptConfirmingOrder] = useState<Order | null>(null);
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null);
  const [deliveryArrangingOrder, setDeliveryArrangingOrder] = useState<Order | null>(null);
  const [copiedAgentPhone, setCopiedAgentPhone] = useState<string | null>(null);
  const [agentSearchQuery, setAgentSearchQuery] = useState('');
  
  // Create listing form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState(''); // Category must be selected explicitly before publishing
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState(''); // Stock quantity, blank by default (numeric input only)
  const [unitOfMeasure, setUnitOfMeasure] = useState('piece'); // Unit of measurement
  const [verticalType, setVerticalType] = useState('general');

  // Smart Question Specifications
  const [isQuestionsDropdownOpen, setIsQuestionsDropdownOpen] = useState(false);
  const [isPerishable, setIsPerishable] = useState(false);
  const [inspectionWindowHours, setInspectionWindowHours] = useState(3);
  const [hasWarranty, setHasWarranty] = useState(false);
  const [warrantyType, setWarrantyType] = useState<'none' | 'shop_warranty' | 'testing_warranty' | 'manufacturer_warranty'>('shop_warranty');
  const [warrantyDurationDays, setWarrantyDurationDays] = useState(14);
  const [isWholesaleEnabled, setIsWholesaleEnabled] = useState(false);
  // Wholesale listings (MOQ and bulk price tiers) are a Pro and Premium feature; the server enforces the same rule
  const canUseWholesale = ['plan_pro', 'plan_premium', 'plan_enterprise'].includes(activePlanInfo.planId);
  const [minOrderQuantity, setMinOrderQuantity] = useState('5');
  const [isStudentClearance, setIsStudentClearance] = useState(false);
  const [campusName, setCampusName] = useState('');
  const [hostelName, setHostelName] = useState('');
  const [isBundleListing, setIsBundleListing] = useState(false);
  const [bundleSummary, setBundleSummary] = useState('');
  const [allowInStorePickup, setAllowInStorePickup] = useState(true);
  const [stallLocationDetails, setStallLocationDetails] = useState('');
  const [selectedMarketId, setSelectedMarketId] = useState(''); // Optional, empty by default

  // Custom location fields when market is empty (Street / Independent Seller)
  const [stateName, setStateName] = useState('Lagos');
  const [lgaName, setLgaName] = useState('Ikeja');

  // Photos & Video
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [coverIndex, setCoverIndex] = useState<number>(0);
  const [productVideo, setProductVideo] = useState<string>(''); // blank if none
  const [productVideoName, setProductVideoName] = useState<string>('');

  const videoInputRef = useRef<HTMLInputElement>(null);
  const editVideoInputRef = useRef<HTMLInputElement>(null);

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('video/')) {
      onShowToast?.('Please select a valid video file (MP4, MOV, WebM).');
      return;
    }

    const maxBytes = 25 * 1024 * 1024;
    if (file.size > maxBytes) {
      onShowToast?.('Video must be 25MB or smaller.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        onShowToast?.('Could not read video file.');
        return;
      }
      if (isEdit) {
        setEditVideo(dataUrl);
        setEditVideoName(file.name);
      } else {
        setProductVideo(dataUrl);
        setProductVideoName(file.name);
      }
      onShowToast?.(`Video "${file.name}" attached and ready to publish.`);
    };
    reader.onerror = () => {
      onShowToast?.('Failed to read selected video file.');
    };
    reader.readAsDataURL(file);
  };

  // Condition
  const [condition, setCondition] = useState<'New' | 'Used - Like New' | 'Used - Good' | 'Refurbished'>('New');

  // PSS (Pay Small Small) Listing State (Premium Sellers only)
  const [listingProductType, setListingProductType] = useState<'regular' | 'pss'>('regular');
  const [pssIsBundle, setPssIsBundle] = useState<boolean>(false);
  const [pssBundleItems, setPssBundleItems] = useState<{ name: string; quantity: string }[]>([
    { name: '50kg bag of rice', quantity: '1 bag' },
    { name: 'Tubers of yam', quantity: '4 tubers' }
  ]);
  const [newBundleItemName, setNewBundleItemName] = useState('');
  const [newBundleItemQty, setNewBundleItemQty] = useState('');
  const [pssDepositPercent, setPssDepositPercent] = useState<10 | 20 | 30 | 50>(10);
  const [pssPaymentPeriodDays, setPssPaymentPeriodDays] = useState<number>(30);
  const [pssInstallmentFrequency, setPssInstallmentFrequency] = useState<'daily' | 'weekly' | 'flexible'>('daily');
  const [pssAllowBuyWithOthers, setPssAllowBuyWithOthers] = useState<boolean>(true);

  // Listing Preview Modal State
  const [showListingPreviewModal, setShowListingPreviewModal] = useState(false);
  const [pendingProductPreview, setPendingProductPreview] = useState<Omit<Product, 'id' | 'unitsSold' | 'isVerified'> | null>(null);
  const [previewActiveImageIdx, setPreviewActiveImageIdx] = useState(0);

  // Dynamic Nigerian States & LGAs (Admin editable)
  const availableLocations = useMemo(() => {
    return (sellerLocations && sellerLocations.length > 0) ? sellerLocations : NIGERIAN_STATES_AND_LGAS;
  }, [sellerLocations]);

  // Resellers integration
  const [allowResellers, setAllowResellers] = useState(false);
  const [resellerCommission, setResellerCommission] = useState('10');

  // Delivery integration
  const [includeDeliveryFee, setIncludeDeliveryFee] = useState(false);
  const [estimatedDeliveryFee, setEstimatedDeliveryFee] = useState('');
  const [packageSize, setPackageSize] = useState<'small' | 'medium' | 'large' | 'oversized'>('small');
  const [weightKg, setWeightKg] = useState('');

  // Omni-Channel Social Auto-Publishing (Facebook, Instagram & WhatsApp)
  const [postToFacebook, setPostToFacebook] = useState<boolean>(false);
  // Auto-posting needs the seller's Meta account linked (set by MetaConnectCard); null while checking
  const [metaLinked, setMetaLinked] = useState<boolean | null>(null);
  const [postToInstagram, setPostToInstagram] = useState<boolean>(false);

  // Product Variants / Options (Sizes, Colors, Custom Variants)
  const [sizesInput, setSizesInput] = useState('');
  const [colorsInput, setColorsInput] = useState('');
  const [customVariantName, setCustomVariantName] = useState('');
  const [customVariantValues, setCustomVariantValues] = useState('');

  // Unified period filter state for Shopify-style merchant analytics suite
  const [analyticsPeriod, setAnalyticsPeriod] = useState<AnalyticsPeriod>('30d');

  // Inline validation error message
  const [validationError, setValidationError] = useState('');

  // Simplified Dashboard view switcher: 'orders' | 'analytics' | 'growth'
  const [dashboardSection, setDashboardSection] = useState<'orders' | 'analytics' | 'growth'>('orders');

  useEffect(() => {
    if (initialDashboardSection && initialDashboardSection !== 'orders') {
      setActiveSubTab('dashboard');
      setDashboardSection(initialDashboardSection);
      onClearInitialDashboardSection?.();
    }
  }, [initialDashboardSection, onClearInitialDashboardSection]);

  // Step-by-step guided product listing wizard: Step 1 (Basics), Step 2 (Media & Pricing), Step 3 (Logistics & Review)
  const [listingStep, setListingStep] = useState<1 | 2 | 3>(1);

  const handleStep1Next = () => {
    setValidationError('');
    if (!name.trim()) {
      const msg = 'Product Title is required.';
      setValidationError(msg);
      onShowToast?.(msg);
      return;
    }
    if (!category) {
      const msg = 'Please select a Category before continuing.';
      setValidationError(msg);
      onShowToast?.(msg);
      return;
    }
    if (category === 'Other' && !customCategory.trim()) {
      const msg = 'Please enter your custom category name.';
      setValidationError(msg);
      onShowToast?.(msg);
      return;
    }
    if (!condition) {
      const msg = 'Please select the Product Condition.';
      setValidationError(msg);
      onShowToast?.(msg);
      return;
    }
    if (!selectedMarketId) {
      if (!stateName || !stateName.trim()) {
        const msg = 'State is required for Street / Independent sellers.';
        setValidationError(msg);
        onShowToast?.(msg);
        return;
      }
      if (!lgaName || !lgaName.trim()) {
        const msg = 'LGA (Local Government Area) is required for Street / Independent sellers.';
        setValidationError(msg);
        onShowToast?.(msg);
        return;
      }
    }
    setListingStep(2);
  };

  const handleStep2Next = () => {
    setValidationError('');
    if (selectedImages.length === 0) {
      const msg = 'At least one product image is required.';
      setValidationError(msg);
      onShowToast?.(msg);
      return;
    }
    const priceNum = Number(price);
    if (!price || isNaN(priceNum) || priceNum <= 0) {
      const msg = 'Please enter a valid Price (₦ greater than 0).';
      setValidationError(msg);
      onShowToast?.(msg);
      return;
    }
    const qtyNum = Number(quantity);
    if (!quantity || isNaN(qtyNum) || qtyNum <= 0 || !Number.isInteger(qtyNum)) {
      const msg = 'Please enter a valid Stock Quantity (numeric integer greater than 0).';
      setValidationError(msg);
      onShowToast?.(msg);
      return;
    }
    if (listingProductType === 'pss' && pssIsBundle && pssBundleItems.length === 0) {
      const msg = 'Please add at least one bundle item to your PSS bundle listing.';
      setValidationError(msg);
      onShowToast?.(msg);
      return;
    }
    setListingStep(3);
  };

  // Filter products owned strictly by this merchant (blank slate with 0 dummy products)
  const myInventory = products.filter(p => {
    if (!effectiveSellerId && !effectiveSellerName) return false;
    const matchId = Boolean(effectiveSellerId && p.sellerId === effectiveSellerId);
    const matchName = Boolean(effectiveSellerName && p.sellerName && p.sellerName.toLowerCase() === effectiveSellerName.toLowerCase());
    return matchId || matchName;
  });
  const outOfStockProducts = myInventory.filter(p => (p.stock !== undefined ? p.stock : 35) === 0);

  // Filter orders that belong strictly to this merchant (blank slate for newly activated store)
  const sellerOrders = orders.filter(o => {
    if (o.isSellerOrder) return true;
    if (!effectiveSellerId && !effectiveSellerName) return false;

    // Check if order seller matches current seller ID
    const matchId = Boolean(effectiveSellerId && (
      o.sellerId === effectiveSellerId || 
      (o.products && o.products.some(p => p.product.sellerId === effectiveSellerId))
    ));

    // Check if order seller name matches merchant name or merchant shop name
    const matchName = Boolean(
      (effectiveSellerName && o.sellerName && o.sellerName.toLowerCase() === effectiveSellerName.toLowerCase()) ||
      (shopFormName && o.sellerName && o.sellerName.toLowerCase() === shopFormName.toLowerCase())
    );

    // Check if any product in the order is in the merchant's inventory
    const matchesInventory = Boolean(
      o.products && o.products.some(p => 
        myInventory.some(myP => myP.id === p.product.id || (myP.name && p.product.name && myP.name.toLowerCase() === p.product.name.toLowerCase()))
      )
    );

    // Sandbox / Simulator mode fallback: allow test orders to be viewed and managed by sandbox merchant
    const isSandboxMerchant = Boolean(
      effectiveSellerId === 'MP-SANDBOX-99' || 
      effectiveSellerName === 'Sandbox Merchant' || 
      effectiveSellerId === 'current_user'
    );

    return matchId || matchName || matchesInventory || isSandboxMerchant;
  });

  // UNIFIED SOURCE OF TRUTH: Compute using shared merchantAnalytics library
  const unifiedAnalytics = useMemo(() => {
    return computeSellerAnalytics(sellerOrders, analyticsPeriod);
  }, [sellerOrders, analyticsPeriod]);

  // Compute shop business metrics from unified source of truth
  const activeListingsCount = myInventory.filter(p => !p.isPaused).length;
  const maxListingsLimit = activePlanInfo.maxListings || (sellerRole === 'premium' ? 50 : 15);

  const activeOrders = sellerOrders.filter(o => ['pending', 'accepted', 'processing', 'delivered', 'disputed'].includes(o.status));
  const activeOrdersCount = unifiedAnalytics.activeOrdersCount;

  const completedOrders = sellerOrders.filter(o => 
    o.status === 'completed' || (o.status === 'dispute_resolved' && o.disputeResolution === 'keep_product')
  );
  const completedOrdersCount = unifiedAnalytics.completedOrdersCount;
  const totalCompletedSales = unifiedAnalytics.completedOrdersCount;

  const totalEarnings = unifiedAnalytics.settledNetEarnings;
  const pendingEscrow = unifiedAnalytics.activeEscrowGross;

  // Grouped order counts and filtered orders list
  const countNew = sellerOrders.filter(o => ['pending', 'new', 'paid', 'created'].includes(o.status)).length;
  const countAccepted = sellerOrders.filter(o => o.status === 'accepted').length;
  const countInDelivery = sellerOrders.filter(o => o.status === 'processing' || o.status === 'delivered').length;
  const countCompleted = sellerOrders.filter(o => 
    o.status === 'completed' || (o.status === 'dispute_resolved' && o.disputeResolution === 'keep_product')
  ).length;
  const countRejected = sellerOrders.filter(o => 
    o.status === 'rejected' || o.status === 'cancelled' || (o.status === 'dispute_resolved' && o.disputeResolution === 'refund')
  ).length;
  const countDisputed = sellerOrders.filter(o => o.status === 'disputed').length;

  const filteredOrders = sellerOrders.filter(o => {
    if (orderFilter === 'pending') return ['pending', 'new', 'paid', 'created'].includes(o.status);
    if (orderFilter === 'accepted') return o.status === 'accepted';
    if (orderFilter === 'processing') return o.status === 'processing' || o.status === 'delivered';
    if (orderFilter === 'completed') return o.status === 'completed' || o.status === 'dispute_resolved';
    if (orderFilter === 'rejected') return o.status === 'rejected' || o.status === 'cancelled';
    if (orderFilter === 'disputed') return o.status === 'disputed';
    return true;
  });

  const categoriesList = useMemo(() => {
    const taxonomyCats = PAN_AFRICAN_DEPARTMENTS.flatMap(d => d.categories);
    const baseCats = categories && categories.length > 0 ? categories.filter(c => c !== 'All') : [];
    return Array.from(new Set([...taxonomyCats, ...baseCats]));
  }, [categories]);

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingTitle, setProcessingTitle] = useState('Processing Product');
  const [processingSubtitle, setProcessingSubtitle] = useState('Publishing product listing to Marketplaza directory...');

  // Seller Auto-Reply Chatbot Settings State
  const [botEnabled, setBotEnabled] = useState<boolean>(true);
  const [botAwayMessage, setBotAwayMessage] = useState<string>('');
  const [botRules, setBotRules] = useState<Array<{ keywords: string; reply: string }>>([
    { keywords: 'price, bulk, discount', reply: 'We offer bulk discounts on 3+ units. Share your quantity for a quote!' }
  ]);
  const [isSavingBot, setIsSavingBot] = useState<boolean>(false);

  useEffect(() => {
    api.chats?.getAutoReplySettings?.()
      .then((res: any) => {
        if (res?.status && res?.data) {
          setBotEnabled(Boolean(res.data.enabled));
          setBotAwayMessage(res.data.away_message || '');
          if (Array.isArray(res.data.rules) && res.data.rules.length > 0) {
            setBotRules(
              res.data.rules.map((r: any) => ({
                keywords: Array.isArray(r.keywords) ? r.keywords.join(', ') : String(r.keywords || ''),
                reply: String(r.reply || '')
              }))
            );
          }
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveBotSettings = async () => {
    setIsSavingBot(true);
    try {
      const payload = {
        enabled: botEnabled,
        away_message: botAwayMessage,
        rules: botRules
          .map(r => ({
            keywords: r.keywords.split(',').map(k => k.trim()).filter(Boolean),
            reply: r.reply.trim()
          }))
          .filter(r => r.keywords.length > 0 && r.reply.length > 0)
      };
      const res = await api.chats.saveAutoReplySettings(payload);
      if (res?.status) {
        onShowToast?.('Auto-reply chatbot settings saved!');
      } else {
        onShowToast?.(res?.message || 'Failed to save auto-reply settings.');
      }
    } catch {
      onShowToast?.('Failed to save auto-reply settings.');
    } finally {
      setIsSavingBot(false);
    }
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');

    // Enforce listing limits based on active seller plan
    const activeListingsCount = myInventory.filter(p => !p.isPaused).length;
    const maxListingsLimit = activePlanInfo.maxListings || (sellerRole === 'premium' ? 50 : 15);
    if (activeListingsCount >= maxListingsLimit) {
      setValidationError(`You have reached the maximum of ${maxListingsLimit} active product listings. Upgrade your seller plan to list more products and unlock additional seller tools.`);
      return;
    }

    // 1. Validation Rules
    if (selectedImages.length === 0) {
      setValidationError('At least one product image is required.');
      return;
    }
    if (!name.trim()) {
      setValidationError('Product Title is required.');
      return;
    }
    if (!category) {
      setValidationError('Please select a Category before publishing.');
      return;
    }
    if (category === 'Other' && !customCategory.trim()) {
      setValidationError('Please enter your custom category name.');
      return;
    }
    const resolvedCategory = (category === 'Other' && customCategory.trim()) ? customCategory.trim() : category;
    if (!condition) {
      setValidationError('Please select a Product Condition.');
      return;
    }
    const priceNum = Number(price);
    if (!price || isNaN(priceNum) || priceNum <= 0) {
      setValidationError('Please enter a valid Price (₦ greater than 0).');
      return;
    }
    const qtyNum = Number(quantity);
    if (!quantity || isNaN(qtyNum) || qtyNum <= 0 || !Number.isInteger(qtyNum)) {
      setValidationError('Please enter a valid Stock Quantity (numeric integer greater than 0).');
      return;
    }
    if (!description.trim()) {
      setValidationError('Product Description is required.');
      return;
    }

    // Conditional Market & Seller Location Validation
    if (!selectedMarketId) {
      if (!stateName || !stateName.trim()) {
        setValidationError('State is required for Street / Independent Sellers so buyers can group products by state.');
        return;
      }
      if (!lgaName || !lgaName.trim()) {
        setValidationError('LGA (Local Government Area) is required for Street / Independent Sellers.');
        return;
      }
    }

    // Conditional Resellers Validation
    if (allowResellers) {
      const commNum = Number(resellerCommission);
      if (isNaN(commNum) || commNum < 1 || commNum > 50) {
        setValidationError('Reseller Commission must be between 1% and 50%.');
        return;
      }
    }

    // Conditional PSS Bundle Validation
    if (listingProductType === 'pss' && pssIsBundle && pssBundleItems.length === 0) {
      setValidationError('Please add at least one bundle item to your PSS bundle listing.');
      return;
    }

    // Conditional Delivery Fee Validation
    let delFeeNum = 0;
    if (listingProductType === 'regular' && includeDeliveryFee) {
      delFeeNum = Number(estimatedDeliveryFee);
      if (!estimatedDeliveryFee || isNaN(delFeeNum) || delFeeNum <= 0) {
        setValidationError('Estimated Delivery Fee is required and must be greater than 0 when delivery is included.');
        return;
      }
    }

    const marketObj = markets.find(m => m.id === selectedMarketId);
    const finalPrice = (listingProductType === 'regular' && includeDeliveryFee) ? priceNum + delFeeNum : priceNum;

    // Guaranteed State Attribution for both Market and Independent sellers
    const attributedState = selectedMarketId && marketObj?.state
      ? normalizeStateName(marketObj.state)
      : (normalizeStateName(stateName) || 'Lagos');
    const attributedLga = selectedMarketId
      ? (marketObj?.city || marketObj?.location || lgaName || 'General Market')
      : lgaName;

    const primaryImage = selectedImages[coverIndex] || selectedImages[0] || '';
    const remainingImages = selectedImages.filter((_, idx) => idx !== coverIndex);
    const orderedImages = primaryImage ? [primaryImage, ...remainingImages] : selectedImages;

    const parsedSizes = sizesInput.split(',').map(s => s.trim()).filter(Boolean);
    const parsedColors = colorsInput.split(',').map(c => c.trim()).filter(Boolean);
    const parsedCustomVals = customVariantValues.split(',').map(v => v.trim()).filter(Boolean);
    const customVariantsList = (customVariantName.trim() && parsedCustomVals.length > 0)
      ? [{ name: customVariantName.trim(), values: parsedCustomVals }]
      : undefined;

    // Build pending payload for preview modal
    const pendingPayload: Omit<Product, 'id' | 'unitsSold' | 'isVerified'> = {
      name,
      price: finalPrice, // Final Display Price
      originalPrice: (hasDiscount && Number(originalPrice) > finalPrice) ? Number(originalPrice) : undefined,
      discountPercent: (hasDiscount && Number(originalPrice) > finalPrice) ? Math.round(((Number(originalPrice) - finalPrice) / Number(originalPrice)) * 100) : undefined,
      category: resolvedCategory,
      description,
      image: primaryImage,
      images: orderedImages,
      video: productVideo || undefined,
      videoUrl: productVideo || undefined,
      shopId: userShop?.shopId,
      shop_id: userShop?.shopId,
      marketId: selectedMarketId || userShop?.locations?.[activeLocationIdx]?.marketId || userShop?.marketId || '',
      marketName: (selectedMarketId && marketObj ? marketObj.name : '') || userShop?.locations?.[activeLocationIdx]?.marketName || userShop?.marketName || '',
      sellerName: effectiveSellerName,
      sellerId: effectiveSellerId,
      condition,
      stock: qtyNum,
      unitOfMeasure,
      unit_of_measure: unitOfMeasure,
      verticalType,
      vertical_type: verticalType,
      itemCondition: condition === 'New' ? 'brand_new' : (condition === 'Used - Like New' ? 'open_box' : (condition === 'Refurbished' ? 'refurbished' : 'fairly_used')),
      item_condition: condition === 'New' ? 'brand_new' : (condition === 'Used - Like New' ? 'open_box' : (condition === 'Refurbished' ? 'refurbished' : 'fairly_used')),
      warrantyType: hasWarranty ? warrantyType : 'none',
      warranty_type: hasWarranty ? warrantyType : 'none',
      warrantyDurationDays: hasWarranty ? warrantyDurationDays : 0,
      warranty_duration_days: hasWarranty ? warrantyDurationDays : 0,
      isWholesaleEnabled,
      is_wholesale_enabled: isWholesaleEnabled,
      minOrderQuantity: isWholesaleEnabled ? Number(minOrderQuantity) || 1 : 1,
      min_order_quantity: isWholesaleEnabled ? Number(minOrderQuantity) || 1 : 1,
      isPerishable,
      is_perishable: isPerishable,
      inspectionWindowHours: isPerishable ? inspectionWindowHours : 24,
      inspection_window_hours: isPerishable ? inspectionWindowHours : 24,
      isStudentClearance,
      is_student_clearance: isStudentClearance,
      campusName: isStudentClearance ? campusName : undefined,
      campus_name: isStudentClearance ? campusName : undefined,
      hostelName: isStudentClearance ? hostelName : undefined,
      hostel_name: isStudentClearance ? hostelName : undefined,
      stallLocationDetails: allowInStorePickup ? (stallLocationDetails || userShop?.locations?.[activeLocationIdx]?.stallAddress || userShop?.locations?.[activeLocationIdx]?.stallNumber || userShop?.stallNumber || undefined) : undefined,
      stall_location_details: allowInStorePickup ? (stallLocationDetails || userShop?.locations?.[activeLocationIdx]?.stallAddress || userShop?.locations?.[activeLocationIdx]?.stallNumber || userShop?.stallNumber || undefined) : undefined,
      allowInStorePickup,
      allow_in_store_pickup: allowInStorePickup,
      sizes: parsedSizes.length > 0 ? parsedSizes : undefined,
      colors: parsedColors.length > 0 ? parsedColors : undefined,
      variants: customVariantsList,
      allowResellers,
      resellerCommission: allowResellers ? Number(resellerCommission) : undefined,
      includeDeliveryFee: listingProductType === 'pss' ? false : includeDeliveryFee,
      estimatedDeliveryFee: (listingProductType === 'regular' && includeDeliveryFee) ? delFeeNum : undefined,
      packageSize: packageSize || 'small',
      weightKg: weightKg ? parseFloat(weightKg) : undefined,
      lga: attributedLga,
      state: attributedState,
      streetName: undefined,
      post_to_facebook: postToFacebook ? 1 : 0,
      post_to_instagram: postToInstagram ? 1 : 0,
      // PSS Attributes
      productType: listingProductType,
      isPss: listingProductType === 'pss',
      pssPrice: listingProductType === 'pss' ? priceNum : undefined,
      pssDepositPercent: listingProductType === 'pss' ? pssDepositPercent : undefined,
      pssPaymentPeriodDays: listingProductType === 'pss' ? pssPaymentPeriodDays : undefined,
      pssInstallmentFrequency: listingProductType === 'pss' ? pssInstallmentFrequency : undefined,
      allowDailyInstallments: listingProductType === 'pss' ? (pssInstallmentFrequency === 'daily' || pssInstallmentFrequency === 'flexible') : undefined,
      dailyRateText: listingProductType === 'pss' ? (() => {
        const remaining = Math.max(0, priceNum - Math.round((priceNum * pssDepositPercent) / 100));
        const dailyRate = Math.max(500, Math.round(remaining / pssPaymentPeriodDays));
        const dailyK = Math.round(dailyRate / 1000);
        return dailyK >= 1 ? `₦${dailyK}k daily` : `₦${dailyRate.toLocaleString()} daily`;
      })() : undefined,
      allowBuyWithOthers: listingProductType === 'pss' ? pssAllowBuyWithOthers : undefined,
      isBundle: listingProductType === 'pss' ? pssIsBundle : undefined,
      bundleItems: (listingProductType === 'pss' && pssIsBundle) ? pssBundleItems : undefined,
      activeCommunityCount: listingProductType === 'pss' ? 1 : undefined,
    };

    setPendingProductPreview(pendingPayload);
    setPreviewActiveImageIdx(0);
    setShowListingPreviewModal(true);
  };

  // Called from within the Preview Modal when merchant confirms publishing
  const executePublishListing = async () => {
    if (!pendingProductPreview) return;
    setShowListingPreviewModal(false);

    setProcessingTitle(pendingProductPreview.isPss ? 'Publishing PSS Product' : 'Processing Product Publishing');
    setProcessingSubtitle('Sending product to Marketplaza servers. Please wait for backend confirmation...');
    setIsProcessing(true);

    try {
      const result = await onAddProduct(pendingProductPreview);

      // Strictly verify backend success confirmation before wiping inputs or moving away
      if (result && result.success === true) {
        // Reset Form fields
        setListingProductType('regular');
        setPssIsBundle(false);
        setPssBundleItems([]);
        setPssInstallmentFrequency('daily');
        setName('');
        setCategory('');
        setDescription('');
        setPrice('');
        setQuantity('');
        setUnitOfMeasure('piece');
        setIsPerishable(false);
        setInspectionWindowHours(3);
        setHasWarranty(false);
        setWarrantyType('shop_warranty');
        setWarrantyDurationDays(14);
        setIsWholesaleEnabled(false);
        setMinOrderQuantity('5');
        setIsStudentClearance(false);
        setCampusName('');
        setHostelName('');
        setIsBundleListing(false);
        setBundleSummary('');
        setAllowInStorePickup(true);
        setStallLocationDetails('');
        setVerticalType('general');
        setIsQuestionsDropdownOpen(false);
        setSelectedMarketId('');
        setStateName('Lagos');
        setLgaName('Ikeja');
        setSelectedImages([]);
        setCoverIndex(0);
        setProductVideo('');
        setProductVideoName('');
        setCondition('New');
        setSizesInput('');
        setColorsInput('');
        setCustomVariantName('');
        setCustomVariantValues('');
        setAllowResellers(false);
        setResellerCommission('10');
        setPostToFacebook(false);
        setPostToInstagram(false);
        setIncludeDeliveryFee(false);
        setEstimatedDeliveryFee('');
        setValidationError('');
        setPendingProductPreview(null);

        // Return to dashboard & reset listing step
        setListingStep(1);
        setActiveSubTab('dashboard');
      } else {
        // Backend returned failure or timed out: preserve inputs, photos, and state so merchant doesn't lose work
        const errMsg = result?.message || 'Something unable occurred. Please try again later.';
        setValidationError(errMsg);
        onShowToast?.(errMsg);
      }
    } catch (err: any) {
      const errMsg = err?.message || 'Something unable occurred. Please try again later.';
      setValidationError(errMsg);
      onShowToast?.(errMsg);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenEditModal = (p: Product) => {
    const isDelIncluded = !!p.includeDeliveryFee;
    const estDelFee = p.estimatedDeliveryFee || 0;
    const basePrice = (isDelIncluded && estDelFee > 0 && p.price > estDelFee) ? p.price - estDelFee : p.price;

    const initialImages = (p.images && p.images.length > 0) ? p.images : (p.image ? [p.image] : []);

    setSelectedEditProduct(p);
    setEditModalTab('basics');
    setEditName(p.name || '');
    
    // Check if category is standard or custom
    if (p.category && categoriesList.includes(p.category) && p.category !== 'Other') {
      setEditCategory(p.category);
      setEditCustomCategory('');
    } else if (p.category) {
      setEditCategory('Other');
      setEditCustomCategory(p.category === 'Other' ? '' : p.category);
    } else {
      setEditCategory('');
      setEditCustomCategory('');
    }

    setEditDescription(p.description || '');
    setEditPrice(String(basePrice || ''));
    if (p.originalPrice && p.originalPrice > p.price) {
      setEditHasDiscount(true);
      setEditOriginalPrice(String(p.originalPrice));
    } else {
      setEditHasDiscount(false);
      setEditOriginalPrice('');
    }
    setEditStock(String(p.stock !== undefined ? p.stock : 10));
    setEditUnitOfMeasure(p.unitOfMeasure || (p as any).unit_of_measure || 'piece');
    setEditSelectedMarketId(p.marketId || '');
    setEditStateName(p.state || 'Lagos');
    setEditLgaName(p.lga || p.streetName || 'Ikeja');
    setEditCondition(p.condition || 'New');
    setEditSizesInput(p.sizes ? p.sizes.join(', ') : '');
    setEditColorsInput(p.colors ? p.colors.join(', ') : '');
    const firstCustomVariant = p.variants && p.variants.length > 0 ? p.variants[0] : null;
    setEditCustomVariantName(firstCustomVariant ? firstCustomVariant.name : '');
    setEditCustomVariantValues(firstCustomVariant ? firstCustomVariant.values.join(', ') : '');
    setEditAllowResellers(!!p.allowResellers);
    setEditResellerCommission(String(p.resellerCommission || '10'));
    setEditIncludeDeliveryFee(isDelIncluded);
    setEditEstimatedDeliveryFee(estDelFee > 0 ? String(estDelFee) : '');
    setEditPackageSize(p.packageSize || 'small');
    setEditWeightKg(p.weightKg ? String(p.weightKg) : '');
    setEditImages(initialImages);
    setEditCoverIndex(0);

    const initialVideo = p.video || p.videoUrl || '';
    setEditVideo(initialVideo);
    setEditVideoName(initialVideo ? 'Product_Video.mp4' : '');
  };

  const handleSaveEditProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEditProduct) return;
    
    if (!editName.trim()) {
      onShowToast?.('Product title is required.');
      return;
    }
    if (!editCategory) {
      onShowToast?.('Category is required.');
      return;
    }
    if (editCategory === 'Other' && !editCustomCategory.trim()) {
      onShowToast?.('Please specify your custom category name.');
      return;
    }
    const resolvedEditCategory = (editCategory === 'Other' && editCustomCategory.trim()) ? editCustomCategory.trim() : editCategory;
    const priceNum = Number(editPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      onShowToast?.('Please enter a valid price.');
      return;
    }
    const stockNum = Number(editStock);
    if (isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
      onShowToast?.('Please enter a valid integer for stock quantity.');
      return;
    }

    let delFeeNum = 0;
    if (editIncludeDeliveryFee) {
      delFeeNum = Number(editEstimatedDeliveryFee);
      if (!editEstimatedDeliveryFee || isNaN(delFeeNum) || delFeeNum <= 0) {
        onShowToast?.('Estimated Delivery Fee is required and must be greater than 0 when delivery is included.');
        return;
      }
    }
    
    if (!editSelectedMarketId) {
      if (!editStateName.trim()) {
        onShowToast?.('State is required for Street / Independent Sellers.');
        return;
      }
      if (!editLgaName.trim()) {
        onShowToast?.('LGA (Local Government Area) is required for Street / Independent Sellers.');
        return;
      }
    }

    const marketObj = markets.find(m => m.id === editSelectedMarketId);
    const finalPrice = editIncludeDeliveryFee ? priceNum + delFeeNum : priceNum;
    
    const primaryImg = editImages[editCoverIndex] || editImages[0] || selectedEditProduct.image;
    const remainingImgs = editImages.filter((_, idx) => idx !== editCoverIndex);
    const orderedImgs = primaryImg ? [primaryImg, ...remainingImgs] : editImages;

    const parsedEditSizes = editSizesInput.split(',').map(s => s.trim()).filter(Boolean);
    const parsedEditColors = editColorsInput.split(',').map(c => c.trim()).filter(Boolean);
    const parsedEditCustomVals = editCustomVariantValues.split(',').map(v => v.trim()).filter(Boolean);
    const customEditVariantsList = (editCustomVariantName.trim() && parsedEditCustomVals.length > 0)
      ? [{ name: editCustomVariantName.trim(), values: parsedEditCustomVals }]
      : undefined;

    const updated: Product = {
      ...selectedEditProduct,
      name: editName,
      category: resolvedEditCategory,
      description: editDescription,
      price: finalPrice,
      originalPrice: (editHasDiscount && Number(editOriginalPrice) > finalPrice) ? Number(editOriginalPrice) : undefined,
      discountPercent: (editHasDiscount && Number(editOriginalPrice) > finalPrice) ? Math.round(((Number(editOriginalPrice) - finalPrice) / Number(editOriginalPrice)) * 100) : undefined,
      stock: stockNum,
      unitOfMeasure: editUnitOfMeasure,
      unit_of_measure: editUnitOfMeasure,
      image: primaryImg,
      images: orderedImgs,
      video: editVideo || undefined,
      videoUrl: editVideo || undefined,
      marketId: editSelectedMarketId || '',
      marketName: editSelectedMarketId && marketObj ? marketObj.name : '',
      condition: editCondition,
      sizes: parsedEditSizes.length > 0 ? parsedEditSizes : undefined,
      colors: parsedEditColors.length > 0 ? parsedEditColors : undefined,
      variants: customEditVariantsList,
      allowResellers: editAllowResellers,
      resellerCommission: editAllowResellers ? Number(editResellerCommission) : undefined,
      includeDeliveryFee: editIncludeDeliveryFee,
      estimatedDeliveryFee: editIncludeDeliveryFee ? delFeeNum : undefined,
      packageSize: editPackageSize || 'small',
      weightKg: editWeightKg ? parseFloat(editWeightKg) : undefined,
      lga: editSelectedMarketId 
        ? (marketObj?.city || marketObj?.location || editLgaName || 'General Market') 
        : editLgaName,
      state: editSelectedMarketId && marketObj?.state 
        ? normalizeStateName(marketObj.state) 
        : (normalizeStateName(editStateName) || 'Lagos'),
      streetName: undefined,
    };
    
    setProcessingTitle('Processing Listing Changes');
    setProcessingSubtitle('Updating product details and pricing configuration...');
    setIsProcessing(true);

    setTimeout(() => {
      onUpdateProduct?.(updated);
      setIsProcessing(false);
      setSelectedEditProduct(null);
      onShowToast?.(`Listing "${editName}" updated successfully.`);
    }, 1500);
  };

  const handleOpenStockModal = (p: Product) => {
    setSelectedStockProduct(p);
    setStockUpdateVal(String(p.stock ?? 35));
  };

  const handleSaveStock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStockProduct) return;
    
    const stockNum = Number(stockUpdateVal);
    if (isNaN(stockNum) || stockNum < 0 || !Number.isInteger(stockNum)) {
      onShowToast?.('Please enter a valid non-negative integer for stock quantity.');
      return;
    }
    
    setProcessingTitle('Processing Inventory Stock');
    setProcessingSubtitle('Updating available inventory count in Marketplaza database...');
    setIsProcessing(true);

    setTimeout(() => {
      onUpdateProduct?.({
        ...selectedStockProduct,
        stock: stockNum
      });
      setIsProcessing(false);
      setSelectedStockProduct(null);
      onShowToast?.(`Stock level for "${selectedStockProduct.name}" updated to ${stockNum}.`);
    }, 1500);
  };

  const handlePremiumActivation = () => {
    if (!isWalletActive) {
      onShowToast?.('Marketplaza Wallet activation (BVN & NIN verification) is required before paying merchant activation fee.');
      onActivateWallet?.();
      return;
    }
    if (walletBalance >= premiumSellerFee) {
      onActivateSeller?.('premium', premiumSellerFee);
      setUpgradeStep('selection');
    } else {
      setUpgradeStep('insufficient');
    }
  };

  const executePremiumActivation = (type: 'initial' | 'upgrade') => {
    if (!isWalletActive) {
      onShowToast?.('Marketplaza Wallet activation (BVN & NIN verification) is required before paying merchant activation fee.');
      onActivateWallet?.();
      return;
    }
    if (type === 'initial') {
      setProcessingTitle('Processing Plus Plan Activation');
      setProcessingSubtitle('Verifying wallet payment and activating your Plus plan...');
      setIsProcessing(true);
      setTimeout(() => {
        onActivateSeller?.('premium', premiumSellerFee);
        setConfirmingRole(null);
        setUpgradeStep('selection');
        setIsProcessing(false);
      }, 1500);
    } else if (type === 'upgrade') {
      setProcessingTitle('Processing Plus Plan Upgrade');
      setProcessingSubtitle('Deducting the plan fee and unlocking Plus features...');
      setIsProcessing(true);
      setTimeout(() => {
        onActivateSeller?.('premium', premiumSellerFee);
        setShowUpgradeModal(false);
        setIsProcessing(false);
        if (onShowToast) {
          onShowToast(`Your seller account is now on the Plus plan.`);
        }
      }, 1500);
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setIsApplyingCoupon(true);
    setCouponError('');
    try {
      const res = await api.post('subscriptions/validateCoupon', {
        code: couponCode.trim(),
        plan_id: 'plan_plus'
      });
      if (res.status && res.data?.valid) {
        setAppliedCoupon(res.data);
        onShowToast?.(`Coupon applied: ${res.data.discount_percent}% OFF!`);
      } else {
        setCouponError(res.message || 'Invalid or expired coupon code.');
      }
    } catch (e: any) {
      setCouponError(e.message || 'Unable to validate coupon.');
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleExecutePremiumActivation = () => {
    if (!showPremiumPrompt) return;
    const { type, action } = showPremiumPrompt;
    setShowPremiumPrompt(null);

    if (action === 'fund') {
      setConfirmingRole(null);
      setShowUpgradeModal(false);
      onNavigateToWallet?.();
      return;
    }

    // 100% discount coupon bypasses wallet balance check and pin
    if (appliedCoupon?.discount_percent === 100) {
      executePremiumActivation(type);
      return;
    }

    if (walletBalance < premiumSellerFee) {
      setUpgradeStep('insufficient');
      return;
    }

    setPendingPremiumType(type);
    setShowPinModal(true);
  };

  const handleFundAndActivate = () => {
    setUpgradeStep('selection');
    onNavigateToWallet?.();
  };

  const handleUpdateStock = (p: Product, change: number) => {
    const currentStock = p.stock ?? 10;
    const newStock = Math.max(0, currentStock + change);
    if (onUpdateProduct) {
      onUpdateProduct({
        ...p,
        stock: newStock
      });
      if (onShowToast) {
        onShowToast(`Stock updated for "${p.name}": ${newStock} units available.`);
      }
    }
  };

  const handleTogglePause = (p: Product) => {
    const wasPaused = p.isPaused;
    if (wasPaused) {
      // Activating product: check limit (15 for regular/glass store, 50 for premium)
      const activeCount = myInventory.filter(item => !item.isPaused).length;
      const maxLimit = sellerRole === 'premium' ? 50 : 15;
      if (activeCount >= maxLimit) {
        if (onShowToast) {
          onShowToast(`Cannot resume listing. You have reached your limit of ${maxLimit} active product listings.`);
        }
        return;
      }
    }
    if (onUpdateProduct) {
      onUpdateProduct({
        ...p,
        isPaused: !p.isPaused
      });
      if (onShowToast) {
        onShowToast(`Listing "${p.name}" ${wasPaused ? 'resumed' : 'paused'}.`);
      }
    }
  };

  const renderPremiumPromptModal = () => {
    if (!showPremiumPrompt) return null;
    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-[60] flex items-center justify-center p-3 sm:p-4 text-black select-none overflow-y-auto">
        <div className={`rounded-[28px] max-w-sm w-full p-5 space-y-4 shadow-2xl relative transition-colors ${
          theme === 'dark' ? 'bg-[#181818] text-white border border-neutral-800' : 'bg-white text-black border border-neutral-100'
        }`}>
          <button 
            type="button"
            onClick={() => setShowPremiumPrompt(null)}
            className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center font-bold cursor-pointer transition-colors ${
              theme === 'dark' ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-black'
            }`}
          >
            <X className="w-4 h-4" />
          </button>

          <div className="text-center space-y-2 pt-1">
            <div className="w-12 h-12 bg-gradient-to-tr from-amber-500 to-[#FF6B00] rounded-2xl flex items-center justify-center mx-auto text-white shadow-md">
              <Sparkles className="w-6 h-6 fill-white" />
            </div>
            <h3 className="font-display font-black text-lg">Subscribe to Plus</h3>
          </div>

          <div className={`p-4 rounded-2xl border text-left space-y-2 ${
            theme === 'dark' 
              ? 'bg-gradient-to-br from-amber-950/40 to-neutral-900 border-amber-800/50 text-amber-100' 
              : 'bg-gradient-to-br from-amber-50/90 to-orange-50/60 border-amber-200/80 text-amber-950'
          }`}>
            <div className="flex items-center gap-1.5 font-extrabold text-xs text-amber-600 dark:text-amber-400">
              <CheckCircle className="w-4 h-4 shrink-0 text-amber-500" />
              <span>Uninterrupted Merchant Growth</span>
            </div>
            <p className="text-xs font-medium leading-relaxed">
              You are subscribing to <strong>Plus</strong>. Your subscription renews on the same date every month so you keep 50 active listings, 20 Buyer Product Request responses a month and advanced sales analytics.
            </p>
            <div className="pt-1.5 border-t border-amber-200/60 dark:border-amber-800/40 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <CheckCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>Renews automatically on the same date monthly</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold">
                <CheckCircle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>50 active listing capacity & priority search ranking</span>
              </div>
            </div>
          </div>

          <div className={`rounded-2xl p-3.5 space-y-2 border text-xs text-left ${
            theme === 'dark' ? 'bg-neutral-900/60 border-neutral-800' : 'bg-neutral-50 border-neutral-100'
          }`}>
            <div className="flex justify-between items-center text-neutral-500 dark:text-neutral-400">
              <span>Plan:</span>
              <span className="font-bold text-amber-500">Plus Seller Plan</span>
            </div>
            <div className="flex justify-between items-center text-neutral-500 dark:text-neutral-400">
              <span>Subscription Fee:</span>
              {appliedCoupon?.discount_percent === 100 ? (
                <div className="text-right">
                  <span className="line-through text-neutral-400 text-xs mr-1.5">{currencySymbol}{premiumSellerFee.toLocaleString()}</span>
                  <span className="font-black text-emerald-500">{currencySymbol}0 (Free Beta Coupon)</span>
                </div>
              ) : (
                <span className="font-black text-black dark:text-white">{currencySymbol}{premiumSellerFee.toLocaleString()} / month</span>
              )}
            </div>
            <div className="flex justify-between items-center text-neutral-500 dark:text-neutral-400">
              <span>Billing Schedule:</span>
              <span className="font-bold text-neutral-800 dark:text-neutral-200">Renews same date monthly</span>
            </div>
          </div>

          {/* Promotional Coupon Code Input */}
          <div className={`p-3 rounded-2xl border text-xs text-left space-y-2 ${
            theme === 'dark' ? 'bg-neutral-900/40 border-neutral-800' : 'bg-slate-50 border-slate-200'
          }`}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-[11px] uppercase tracking-wider text-neutral-500">
                Have a Beta Coupon Code?
              </span>
              {appliedCoupon && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {appliedCoupon.discount_percent}% OFF APPLIED
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <input 
                type="text"
                value={couponCode}
                onChange={(e) => {
                  setCouponCode(e.target.value.toUpperCase());
                  if (couponError) setCouponError('');
                }}
                placeholder="Enter coupon code"
                disabled={!!appliedCoupon || isApplyingCoupon}
                className={`flex-1 px-3 py-2 border rounded-xl text-xs font-mono font-bold uppercase ${
                  theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-white border-slate-300 text-slate-900'
                }`}
              />
              {appliedCoupon ? (
                <button 
                  type="button"
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponCode('');
                  }}
                  className="px-3 py-2 rounded-xl bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-bold cursor-pointer"
                >
                  Remove
                </button>
              ) : (
                <button 
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={!couponCode.trim() || isApplyingCoupon}
                  className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {isApplyingCoupon ? 'Verifying...' : 'Apply'}
                </button>
              )}
            </div>
            {couponError && (
              <span className="text-[10px] text-red-500 font-bold block">{couponError}</span>
            )}
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setShowPremiumPrompt(null)}
              disabled={isProcessing}
              className={`flex-1 py-3 rounded-xl font-bold text-xs transition-all active:scale-95 cursor-pointer border ${
                theme === 'dark' 
                  ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700' 
                  : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border-neutral-200'
              }`}
            >
              Go Back
            </button>
            <button
              type="button"
              onClick={handleExecutePremiumActivation}
              disabled={isProcessing}
              className="flex-[2] bg-[#FF6B00] hover:bg-orange-600 text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md"
            >
              <Sparkles className="w-4 h-4 fill-white text-amber-200" />
              <span>{appliedCoupon?.discount_percent === 100 ? 'Activate Free Store (100% OFF)' : 'Confirm & Subscribe'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderSubscriptionModals = () => (
    <>
      {renderPremiumPromptModal()}

      <ProcessingOverlay 
        isOpen={isProcessing}
        title={processingTitle}
        subtitle={processingSubtitle}
        status="processing"
      />

      <TransactionPinModal
        isOpen={showPinModal}
        onClose={() => {
          setShowPinModal(false);
          setPendingPremiumType(null);
        }}
        onSuccess={() => {
          setShowPinModal(false);
          if (pendingPremiumType) {
            executePremiumActivation(pendingPremiumType);
            setPendingPremiumType(null);
          }
        }}
        title="Authorize Store Upgrade"
        amount={premiumSellerFee}
        currencySymbol={currencySymbol}
        description="Plus Seller Plan Subscription"
        theme={theme}
      />
    </>
  );

  const handleSaveShopProfile = async (role: 'regular' | 'premium'): Promise<boolean> => {
    if (!shopFormName.trim()) {
      setShopFormError('Please enter your store name.');
      return false;
    }
    if (shopFormType === 'physical' && !shopFormStallNumber.trim()) {
      setShopFormError('Please enter your physical shop address or shop number.');
      return false;
    }
    if (shopFormType === 'physical' && shopFormMarketId === 'unlisted_other' && !unlistedMarketName.trim()) {
      setShopFormError('Please enter the name of your physical market.');
      return false;
    }
    if (shopFormType === 'online' && !shopFormOperatingAddress.trim()) {
      setShopFormError('Please enter your operating house or business address.');
      return false;
    }

    setShopFormError('');

    const isUnlisted = shopFormType === 'physical' && shopFormMarketId === 'unlisted_other';
    const effectiveMarketName = isUnlisted ? unlistedMarketName.trim() : shopFormMarketName;

    const shopProfile: UserShopData = {
      shopName: shopFormName.trim(),
      storeType: shopFormType,
      marketId: (shopFormType === 'physical' && !isUnlisted) ? shopFormMarketId : undefined,
      marketName: shopFormType === 'physical' ? effectiveMarketName : undefined,
      stallNumber: shopFormType === 'physical' ? shopFormStallNumber.trim() : undefined,
      operatingAddress: shopFormType === 'online' ? shopFormOperatingAddress.trim() : undefined,
      locations: shopFormBranches // Open for all merchants in beta
    };

    try {
      let existingShopId = userShop?.shopId;
      if (!existingShopId) {
        const existingResult = await api.shops.myShops();
        const existingRows = existingResult.data?.shops;
        if (existingResult.status && Array.isArray(existingRows) && existingRows.length > 0) {
          existingShopId = existingRows.find((shop: any) => shop.status === 'active')?.shop_id || existingRows[0].shop_id;
        }
      }

      const payload = {
        shop_name: shopProfile.shopName,
        store_type: shopProfile.storeType,
        market_id: shopProfile.marketId,
        stall_number: shopProfile.stallNumber,
        operating_address: shopProfile.operatingAddress,
        locations: shopProfile.locations,
        unlisted_market_name: isUnlisted ? unlistedMarketName.trim() : undefined,
        custom_market_name: isUnlisted ? unlistedMarketName.trim() : undefined
      };
      const result = existingShopId
        ? await api.shops.editShop({ ...payload, shop_id: existingShopId })
        : await api.shops.createShop(payload);
      if (!result.status) throw new Error(result.message || 'Unable to save your shop profile. Please try again.');

      const savedShop = result.data?.shop;
      const savedProfile = {
        ...shopProfile,
        shopId: savedShop?.shop_id || existingShopId,
        shopName: savedShop?.shop_name || shopProfile.shopName
      };
      setUserShop(savedProfile);
      try { localStorage.setItem(shopStorageKey, JSON.stringify(savedProfile)); } catch {}
      return true;
    } catch (error: any) {
      const message = error?.message || 'Unable to save your shop profile. Please try again.';
      setShopFormError(message);
      onShowToast?.(message);
      return false;
    }

  };

  const handleAddBranch = () => {
    if (!newBranchMarket.trim() || !newBranchStall.trim()) {
      setShopFormError('Please enter market name and shop location for the branch.');
      return;
    }
    const newBranch: ShopBranch = {
      id: `brn_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      state: newBranchState,
      marketName: newBranchMarket.trim(),
      stallAddress: newBranchStall.trim()
    };
    setShopFormBranches(prev => [...prev, newBranch]);
    setNewBranchMarket('');
    setNewBranchStall('');
    setIsAddingBranch(false);
    setShopFormError('');
  };

  const handleRemoveBranch = (branchId: string) => {
    setShopFormBranches(prev => prev.filter(b => b.id !== branchId));
  };

  const renderShopApplicationForm = (role: 'regular' | 'premium') => {
    const isPremium = role === 'premium';
    const marketOptions = markets && markets.length > 0 ? markets : DEFAULT_NIGERIAN_MARKETS;

    return (
      <div className={`flex-1 flex flex-col select-none p-4 sm:p-6 overflow-y-auto pb-24 ${
        theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-[#F9FAFB] text-slate-900'
      }`}>
        <div className={`max-w-xl mx-auto w-full rounded-3xl p-5 sm:p-7 border shadow-sm space-y-5 my-auto ${
          theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-100'
        }`}>
          {/* Header */}
          <div className="text-center space-y-2">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${
              isPremium ? 'bg-amber-500/10 text-amber-500' : 'bg-orange-500/10 text-[#FF6B00]'
            }`}>
              <Store className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                isPremium ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400' : 'bg-orange-500/15 text-[#FF6B00]'
              }`}>
                {isPremium ? 'Plus Seller Setup' : 'Regular Seller Setup (Free)'}
              </span>
              <h2 className="font-display font-black text-xl sm:text-2xl mt-1.5">
                Register Your Store
              </h2>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto leading-relaxed mt-1">
                Configure your merchant profile, physical shop locations, or online house address for escrow commerce.
              </p>
            </div>
          </div>

          {/* Form Error Banner */}
          {shopFormError && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-bold flex items-center gap-2 text-left">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{shopFormError}</span>
            </div>
          )}

          {/* Field 0: Merchant Name */}
          <div className="space-y-1 text-left">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-neutral-400 block">
              Merchant Name (From Account)
            </label>
            <div className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold ${
              theme === 'dark' ? 'bg-neutral-900/60 border-neutral-800 text-neutral-300' : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}>
              {effectiveSellerName || 'Verified Merchant'}
            </div>
          </div>

          {/* Field 1: Store Name */}
          <div className="space-y-2 text-left">
            <label className="text-xs font-bold text-slate-700 dark:text-neutral-300 block">
              Store Name <span className="text-red-500">*</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input 
                type="checkbox"
                checked={useMyNameForShop}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setUseMyNameForShop(checked);
                  if (checked && effectiveSellerName) {
                    setShopFormName(`${effectiveSellerName}'s Store`);
                  }
                }}
                className="w-4 h-4 rounded text-[#FF6B00] focus:ring-[#FF6B00]"
              />
              <span className="text-xs text-slate-600 dark:text-neutral-300 font-medium">
                Use my name for store name ({effectiveSellerName ? `${effectiveSellerName}'s Store` : 'My Store'})
              </span>
            </label>

            {!useMyNameForShop && (
              <input 
                type="text"
                value={shopFormName}
                onChange={(e) => {
                  setShopFormName(e.target.value);
                  if (shopFormError) setShopFormError('');
                }}
                placeholder="e.g. Chukwuma Electronics & Gadgets"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold focus:ring-[#FF6B00] ${
                  theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
            )}
          </div>

          {/* Field 2: Store Type (Physical vs Online) */}
          <div className="space-y-2 text-left">
            <label className="text-xs font-bold text-slate-700 dark:text-neutral-300 block">
              Store Type <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShopFormType('physical')}
                className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                  shopFormType === 'physical'
                    ? 'border-[#FF6B00] bg-orange-500/10 ring-1 ring-[#FF6B00]'
                    : theme === 'dark' ? 'border-neutral-800 bg-neutral-900/40 hover:bg-neutral-800/60' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Building2 className={`w-4 h-4 ${shopFormType === 'physical' ? 'text-[#FF6B00]' : 'text-neutral-400'}`} />
                    <span className="text-xs font-black">Physical Shop</span>
                  </div>
                  {shopFormType === 'physical' && <CheckCircle className="w-4 h-4 text-[#FF6B00]" />}
                </div>
                <p className="text-[10px] text-neutral-500 leading-tight">
                  You operate from a physical shop in an open-air market, plaza, or commercial complex. Supports in-store customer collection.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setShopFormType('online')}
                className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                  shopFormType === 'online'
                    ? 'border-[#FF6B00] bg-orange-500/10 ring-1 ring-[#FF6B00]'
                    : theme === 'dark' ? 'border-neutral-800 bg-neutral-900/40 hover:bg-neutral-800/60' : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Truck className={`w-4 h-4 ${shopFormType === 'online' ? 'text-[#FF6B00]' : 'text-neutral-400'}`} />
                    <span className="text-xs font-black">Online Store</span>
                  </div>
                  {shopFormType === 'online' && <CheckCircle className="w-4 h-4 text-[#FF6B00]" />}
                </div>
                <p className="text-[10px] text-neutral-500 leading-tight">
                  You operate remotely or from home without walk-in shops. Customer orders are dispatched exclusively via courier escrow delivery.
                </p>
              </button>
            </div>
          </div>

          {/* Conditional Fields based on Store Type */}
          {shopFormType === 'physical' ? (
            <div className="space-y-4 pt-1">
              {/* Primary Market Selection */}
              <div className="space-y-1.5 text-left">
                <label className="text-xs font-bold text-slate-700 dark:text-neutral-300 block">
                  Primary Market Location <span className="text-red-500">*</span>
                </label>
                <select
                  value={shopFormMarketId}
                  onChange={(e) => {
                    const selId = e.target.value;
                    setShopFormMarketId(selId);
                    if (selId === 'unlisted_other') {
                      setShopFormMarketName('Other Market');
                    } else {
                      const found = marketOptions.find(m => (m as any).id === selId || (m as any).market_id === selId);
                      if (found) setShopFormMarketName(found.name);
                    }
                  }}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold focus:ring-[#FF6B00] ${
                    theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                >
                  {marketOptions.map((m: any) => (
                    <option key={m.id || m.market_id} value={m.id || m.market_id}>
                      {m.name} ({m.state || m.location || 'Nigeria'})
                    </option>
                  ))}
                  <option value="unlisted_other">+ Other / Market Not Listed</option>
                </select>

                {shopFormMarketId === 'unlisted_other' && (
                  <div className="mt-2 space-y-1">
                    <label className="text-[11px] font-bold text-[#FF6B00] block">
                      Enter Market Name (Will be flagged to Admin to add to available markets) *
                    </label>
                    <input 
                      type="text"
                      value={unlistedMarketName}
                      onChange={(e) => {
                        setUnlistedMarketName(e.target.value);
                        if (shopFormError) setShopFormError('');
                      }}
                      placeholder="e.g. Kurmi Market, Kano or Trade Fair Complex, Badagry"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold focus:ring-[#FF6B00] ${
                        theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                      required
                    />
                  </div>
                )}
              </div>

              {/* Primary Shop Physical Address */}
              <div className="space-y-1.5 text-left">
                <label className="text-xs font-bold text-slate-700 dark:text-neutral-300 block">
                  Shop Physical Address in Market <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text"
                  value={shopFormStallNumber}
                  onChange={(e) => {
                    setShopFormStallNumber(e.target.value);
                    if (shopFormError) setShopFormError('');
                  }}
                  placeholder="e.g. Shop B14, Line 3, Near Main Market Gate"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold focus:ring-[#FF6B00] ${
                    theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>

              {/* Multiple Locations Section */}
              <div className="space-y-2.5 text-left pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-800 dark:text-neutral-200 block">
                        Multiple Store Branches & Locations
                      </span>
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-md bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        Open Beta
                      </span>
                    </div>
                    <span className="text-[10px] text-neutral-400 block">
                      Add stores across different states or multiple physical markets
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAddingBranch(true)}
                    className="px-2.5 py-1 rounded-lg bg-[#FF6B00]/10 text-[#FF6B00] hover:bg-[#FF6B00]/20 text-xs font-bold cursor-pointer transition-all flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Location</span>
                  </button>
                </div>

                {/* List of existing branches */}
                {shopFormBranches.length > 0 && (
                  <div className="space-y-2">
                    {shopFormBranches.map((branch) => (
                      <div 
                        key={branch.id}
                        className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 flex items-center justify-between text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900 dark:text-white block">{branch.marketName} ({branch.state})</span>
                          <span className="text-[11px] text-neutral-400 block">{branch.stallAddress}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveBranch(branch.id)}
                          className="p-1 rounded-md text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors"
                          title="Remove Branch"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Branch Inline Form */}
                {isAddingBranch && isPremium && (
                  <div className="p-3.5 rounded-2xl border border-orange-500/30 bg-orange-500/5 dark:bg-orange-950/20 space-y-3">
                    <span className="text-xs font-black text-slate-900 dark:text-white block">
                      Register Additional Branch Location
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-neutral-400 uppercase block mb-1">State</label>
                        <select
                          value={newBranchState}
                          onChange={(e) => setNewBranchState(e.target.value)}
                          className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold ${
                            theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-white border-slate-200'
                          }`}
                        >
                          {NIGERIAN_STATES_AND_LGAS.map(s => (
                            <option key={s.state} value={s.state}>{s.state}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-neutral-400 uppercase block mb-1">Market / Commercial Plaza</label>
                        <input
                          type="text"
                          value={newBranchMarket}
                          onChange={(e) => setNewBranchMarket(e.target.value)}
                          placeholder="e.g. Computer Village or Ariaria"
                          className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold ${
                            theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-white border-slate-200'
                          }`}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-neutral-400 uppercase block mb-1">Shop Number / Address</label>
                      <input
                        type="text"
                        value={newBranchStall}
                        onChange={(e) => setNewBranchStall(e.target.value)}
                        placeholder="e.g. Shop C12, Ground Floor"
                        className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-bold ${
                          theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-white border-slate-200'
                        }`}
                      />
                    </div>
                    <div className="flex gap-2 justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => setIsAddingBranch(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleAddBranch}
                        className="px-4 py-1.5 rounded-lg bg-[#FF6B00] text-white text-xs font-bold hover:bg-orange-600 cursor-pointer"
                      >
                        Save Branch
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Online Store Address */
            <div className="space-y-3 pt-1 text-left">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-neutral-300 block">
                  Current House / Operating Address <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text"
                  value={shopFormOperatingAddress}
                  onChange={(e) => {
                    setShopFormOperatingAddress(e.target.value);
                    if (shopFormError) setShopFormError('');
                  }}
                  placeholder="e.g. 14 Adeola Odeku St, Victoria Island, Lagos"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold focus:ring-[#FF6B00] ${
                    theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                  }`}
                />
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-neutral-900/60 border border-slate-200/80 dark:border-neutral-800 text-[10.5px] text-neutral-500 leading-relaxed space-y-1">
                <div className="font-bold text-slate-800 dark:text-neutral-300 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span>Doorstep Courier Dispatch Fulfillments</span>
                </div>
                <p>
                  As an online store merchant, your orders are fulfilled through Marketplaza’s verified dispatch courier network. Buyers cannot select in-store pickup for your products.
                </p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-2.5">
            {role === 'regular' ? (
              <button
                type="button"
                onClick={async () => {
                  if (await handleSaveShopProfile('regular')) {
                    onActivateSeller?.('regular', 0);
                    setConfirmingRole(null);
                    if (onShowToast) {
                      onShowToast('Regular seller plan activated. You can now list up to 10 products.');
                    }
                  }
                }}
                disabled={isProcessing}
                className="w-full bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white h-12 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-95 flex items-center justify-center shadow-md"
              >
                Activate Regular (Free)
              </button>
            ) : !isWalletActive ? (
              <div className="space-y-3">
                <div className="text-left py-0.5">
                  <span className="text-[10px] text-amber-600 font-bold block">Wallet Activation Required</span>
                  <p className="text-[9px] text-amber-600/90 mt-0.5">Add your 11-digit BVN and NIN to activate your Marketplaza Wallet before paying store fees.</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (await handleSaveShopProfile('premium')) {
                      setConfirmingRole(null);
                      onActivateWallet?.();
                    }
                  }}
                  className="w-full bg-[#FF6B00] hover:bg-orange-600 text-white h-11 rounded-xl font-bold text-xs cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1 shadow-md"
                >
                  Create your Marketplaza Wallet →
                </button>
              </div>
            ) : walletBalance >= premiumSellerFee ? (
              <button
                type="button"
                onClick={async () => {
                  if (await handleSaveShopProfile('premium')) {
                    setShowPremiumPrompt({ type: 'initial', action: 'direct' });
                  }
                }}
                disabled={isProcessing}
                className="w-full bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white h-12 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-95 flex items-center justify-center shadow-md"
              >
                {isProcessing ? 'Processing...' : `Confirm Details & Pay ${currencySymbol}${premiumSellerFee.toLocaleString()}`}
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  if (await handleSaveShopProfile('premium')) {
                    setConfirmingRole(null);
                    onNavigateToWallet?.();
                  }
                }}
                disabled={isProcessing}
                className="w-full bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white h-12 rounded-xl font-bold text-xs cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1 shadow-md"
              >
                {isProcessing ? 'Processing...' : `Fund Wallet & Pay ${currencySymbol}${premiumSellerFee.toLocaleString()}`}
              </button>
            )}

            <button
              type="button"
              onClick={() => setConfirmingRole(null)}
              disabled={isProcessing}
              className="w-full bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 disabled:opacity-50 text-neutral-700 dark:text-neutral-300 h-11 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-95 flex items-center justify-center"
            >
              Cancel
            </button>
          </div>
        </div>

        {renderSubscriptionModals()}
      </div>
    );
  };

  // -------------------------------------------------------------
  // RENDER BECOME A SELLER SCREEN IF NOT ACTIVE
  // -------------------------------------------------------------
  if (sellerRole === 'none' && !userShop?.shopId && isCheckingExistingShop) {
    return (
      <div role="status" aria-live="polite" className={`flex-1 flex items-center justify-center ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-[#FAFAFA] text-slate-900'}`}>
        <div className="text-center">
          <div className="w-9 h-9 rounded-full border-[3px] border-[#FF6B00]/20 border-t-[#FF6B00] animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold">Checking your shop profile</p>
        </div>
      </div>
    );
  }

  if (sellerRole === 'none' && !userShop?.shopId) {
    if (confirmingRole === 'regular' || confirmingRole === 'premium') {
      return renderShopApplicationForm(confirmingRole);
    }

    return (
      <div id="become-seller-container" className={`flex-1 flex flex-col select-none overflow-y-auto p-5 pb-24 text-left ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-[#FAFAFA] text-slate-900'}`}>
        {upgradeStep === 'selection' ? (
          <div className="space-y-5 max-w-md mx-auto w-full">
            
            {/* Header Title */}
            <div className="text-center py-5 space-y-1.5">
              <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto text-[#FF6B00] mb-2 border ${
                theme === 'dark' ? 'bg-orange-950/40 border-orange-500/30' : 'bg-orange-50 border-orange-100'
              }`}>
                <Store className="w-7 h-7 stroke-[2]" />
              </div>
              <h2 className="font-display font-black text-2xl text-[#FF6B00] tracking-tight">Launch your Shop</h2>
              <p className={`text-xs max-w-sm mx-auto leading-relaxed ${theme === 'dark' ? 'text-neutral-400' : 'text-slate-600'}`}>
                Connect your inventory to Marketplaza’s digital street economy and accept secure guaranteed orders instantly.
              </p>
            </div>

            {/* Benefit Highlights */}
            <div className={`border rounded-2xl p-4 flex gap-3.5 shadow-xs ${
              theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-200/80 text-slate-900'
            }`}>
              <ShieldCheck className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
              <div>
                <h4 className="text-[10px] font-black uppercase text-neutral-400 tracking-wider">Marketplaza Merchant Guard</h4>
                <p className={`text-xs mt-1 leading-relaxed ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-600'}`}>
                  Ship items with confidence. Payment is guaranteed and credited immediately upon customer confirmation.
                </p>
              </div>
            </div>

            {/* SELLER PLANS SELECTION */}
            <div className="space-y-4">
              <h3 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest pl-1">Select Store Option</h3>

              {/* PLAN 1: REGULAR (FREE) */}
              <div className={`border rounded-3xl p-6 shadow-sm relative overflow-hidden transition-all ${
                theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-slate-900'
              }`}>
                <div className={`absolute top-0 right-0 text-[9px] font-extrabold tracking-wider uppercase px-3 py-1 rounded-bl-2xl ${
                  theme === 'dark' ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-100 text-neutral-600'
                }`}>
                  Free Setup
                </div>
                <div>
                  <h4 className={`font-display font-black text-lg ${theme === 'dark' ? 'text-white' : 'text-slate-950'}`}>Regular</h4>
                  <p className={`text-xs mt-1 leading-relaxed ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    Free setup. Sell up to 10 products with escrow protection.
                  </p>
                </div>

                <ul className={`my-5 space-y-2 border-t pt-4 ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-100'}`}>
                  <li className={`flex items-center gap-2.5 text-xs font-bold ${theme === 'dark' ? 'text-neutral-200' : 'text-neutral-700'}`}>
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Free activation (₦0.00)
                  </li>
                  <li className={`flex items-center gap-2.5 text-xs ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-600'}`}>
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Up to 10 active product listings
                  </li>
                  <li className={`flex items-center gap-2.5 text-xs ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-600'}`}>
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Access to basic seller console
                  </li>
                  <li className={`flex items-center gap-2.5 text-xs ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-600'}`}>
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Standard market catalog placement
                  </li>
                </ul>

                <button
                  onClick={() => {
                    onActivateSeller?.('regular', 0);
                    if (onShowToast) {
                      onShowToast('Regular seller plan activated. You can now list up to 10 products.');
                    }
                  }}
                  className="w-full h-11 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-[0.98] shadow-xs bg-[#FF6B00] hover:bg-orange-600 text-white"
                >
                  Activate Regular (Free)
                </button>
              </div>

              {/* PLAN 2: PREMIUM (₦5,000) */}
              <div className="bg-[#121214] border border-amber-500/80 rounded-3xl p-6 shadow-md relative overflow-hidden transition-all hover:border-amber-400">
                <div className="absolute top-0 right-0 bg-amber-500 text-neutral-950 text-[9px] font-black tracking-wider uppercase px-3.5 py-1 rounded-bl-2xl">
                  Best Value
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-display font-black text-lg text-white flex items-center gap-1.5">
                      Plus <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
                    </h4>
                  </div>
                  <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                    Up to 50 listings, buyer requests and sales analytics.
                  </p>
                </div>

                <ul className="my-5 space-y-2 border-t border-neutral-800 pt-4">
                  <li className="flex items-center gap-2.5 text-xs font-bold text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" /> paid activation ({currencySymbol}{premiumSellerFee.toLocaleString()}/month)
                  </li>
                  <li className="flex items-center gap-2.5 text-xs text-neutral-200 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" /> Up to 50 active product listings
                  </li>
                  <li className="flex items-center gap-2.5 text-xs text-neutral-300">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" /> Verified seller badge after business approval
                  </li>
                  <li className="flex items-center gap-2.5 text-xs text-neutral-300">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" /> Respond to 20 Buyer Product Requests monthly
                  </li>
                  <li className="flex items-center gap-2.5 text-xs text-neutral-300">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" /> Advanced sales analytics and reports
                  </li>
                </ul>

                <button
                  onClick={() => {
                    if (!isWalletActive) {
                      onShowToast?.('Marketplaza Wallet activation (BVN & NIN verification) is required before paying merchant activation fee.');
                      onActivateWallet?.();
                      return;
                    }
                    setConfirmingRole('premium');
                  }}
                  className="w-full bg-[#FF6B00] hover:bg-orange-600 text-white h-9.5 rounded-xl font-bold text-xs cursor-pointer shadow-md transition-all active:scale-[0.98]"
                >
                  Activate Plus ({currencySymbol}{premiumSellerFee.toLocaleString()})
                </button>
              </div>
            </div>

            {/* Wallet balance footer */}
            <div className={`rounded-2xl p-4 flex justify-between items-center text-xs font-medium border shadow-xs ${
              theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-neutral-300' : 'bg-white border-neutral-200 text-neutral-600'
            }`}>
              <span className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-neutral-400" />
                <span className={`font-bold uppercase tracking-wider text-[10px] ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>Wallet Balance:</span>
              </span>
              <span className={`font-extrabold text-sm ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                {currencySymbol}{walletBalance.toLocaleString()}
              </span>
            </div>

          </div>
        ) : (
          /* INSUFFICIENT WALLET BALANCE SCREEN */
          <div className="flex-1 flex flex-col justify-center items-center py-12 px-2 text-center space-y-6">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center text-red-500 shadow-sm border ${
              theme === 'dark' ? 'bg-red-950/40 border-red-900/50' : 'bg-red-50 border-red-100'
            }`}>
              <Wallet className="w-10 h-10 stroke-[1.5]" />
            </div>

            <div className="space-y-2">
              <h2 className={`font-display font-black text-xl ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>Insufficient Wallet Balance</h2>
              <p className={`text-xs max-w-xs mx-auto leading-relaxed ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`}>
                You need <strong>{currencySymbol}{premiumSellerFee.toLocaleString()}</strong> to activate the Plus seller plan. Your current balance is only <strong>{currencySymbol}{walletBalance.toLocaleString()}</strong>.
              </p>
            </div>

            {/* Required Amount widget */}
            <div className={`rounded-2xl border p-4 w-full max-w-xs space-y-2.5 ${
              theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-red-50/50 border-red-100'
            }`}>
              <div className="flex justify-between items-center text-xs">
                <span className="text-neutral-400">Required Deposit:</span>
                <span className={`font-bold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{currencySymbol}{premiumSellerFee.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-neutral-400">Available Balance:</span>
                <span className={`font-bold ${theme === 'dark' ? 'text-neutral-200' : 'text-neutral-700'}`}>{currencySymbol}{walletBalance.toLocaleString()}</span>
              </div>
              <div className={`border-t my-2 pt-2 flex justify-between items-center text-xs ${
                theme === 'dark' ? 'border-neutral-800' : 'border-red-100/80'
              }`}>
                <span className="text-neutral-400 font-bold">Funding Needed:</span>
                <span className="font-extrabold text-[#FF6B00]">
                  {currencySymbol}{(premiumSellerFee - walletBalance > 0 ? premiumSellerFee - walletBalance : premiumSellerFee).toLocaleString()}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="w-full max-w-xs space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setUpgradeStep('selection');
                  onNavigateToWallet?.();
                }}
                className="w-full bg-[#FF6B00] hover:bg-orange-600 text-white h-11 rounded-xl font-bold text-xs shadow-md transition-all active:scale-[0.98] cursor-pointer"
              >
                Fund & Pay ({currencySymbol}{premiumSellerFee.toLocaleString()})
              </button>
              
              <button
                onClick={() => setUpgradeStep('selection')}
                className={`w-full border h-11 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                  theme === 'dark' ? 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-white' : 'bg-white hover:bg-neutral-100 border-neutral-200 text-slate-900'
                }`}
              >
                Cancel & Go Back
              </button>
            </div>
          </div>
        )}
        {renderSubscriptionModals()}
      </div>
    );
  }

  // -------------------------------------------------------------
  // RENDER SELLER DASHBOARD (IF ALREADY SELLER)
  // -------------------------------------------------------------
  return (
    <div id="sell-tab-container" className={`flex-1 flex flex-col overflow-hidden select-none ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-slate-50 text-slate-900'}`}>
      
      {/* Uncluttered Top Bar Header with Centered View Title and Menu Bar */}
      <div className={`relative h-15 border-b px-4 sm:px-6 flex items-center justify-between shrink-0 select-none z-30 ${
        theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200 shadow-2xs'
      }`}>
        {/* Left: Store identity badge */}
        <div className="flex items-center gap-2.5 min-w-0 max-w-[28%] sm:max-w-xs">
          <div className="w-8.5 h-8.5 rounded-xl bg-[#FF6B00]/10 border border-[#FF6B00]/20 flex items-center justify-center text-[#FF6B00] shrink-0">
            <Store className="w-4.5 h-4.5" />
          </div>
          <div className="hidden sm:block truncate text-left">
            <span className={`font-display font-black text-xs block truncate ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
              {userShop?.shopName || effectiveSellerName}
            </span>
            <span className="text-[9px] font-bold text-neutral-400 block uppercase tracking-wider">
              {sellerRole === 'premium' ? (activePlanInfo.planName ? `${activePlanInfo.planName} Store` : 'Plus Store') : 'Regular Store'}
            </span>
          </div>
        </div>

        {/* Center: Clean uncluttered view title */}
        <div className="text-center px-2 flex-1">
          <h2 className={`font-display font-black text-sm sm:text-base tracking-tight leading-tight ${
            theme === 'dark' ? 'text-white' : 'text-slate-900'
          }`}>
            {activeSubTab === 'dashboard' ? 'Dashboard' :
             activeSubTab === 'create' ? 'List Product' :
             activeSubTab === 'inventory' ? `My Products (${myInventory.length})` :
             'Product Demands'}
          </h2>
          <span className="text-[8.5px] font-bold uppercase tracking-wider text-[#FF6B00] block sm:hidden truncate max-w-[180px] mx-auto">
            {userShop?.storeType === 'online'
              ? 'Online Store'
              : (userShop?.locations?.[activeLocationIdx]?.marketName || userShop?.marketName || 'Physical Shop')}
          </span>
        </div>

        {/* Right: Clean Shop Menu Navigation Button */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowShopMenu(prev => !prev)}
            className={`px-3 py-1.5 rounded-xl border flex items-center gap-1.5 text-xs font-bold transition-all cursor-pointer ${
              showShopMenu
                ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-sm'
                : theme === 'dark'
                  ? 'bg-neutral-900 border-neutral-700 text-neutral-200 hover:bg-neutral-800'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200'
            }`}
            title="Shop Navigation Menu"
          >
            <Menu className="w-4 h-4 text-[#FF6B00]" />
            <span className="hidden sm:inline font-bold">Shop Menu</span>
          </button>
        </div>

        {/* Floating Shop Navigation Menu Dropdown */}
        {showShopMenu && (
          <>
            <div 
              className="fixed inset-0 z-40 bg-black/40 backdrop-blur-2xs"
              onClick={() => setShowShopMenu(false)}
            />
            <div className={`absolute top-15 right-4 z-50 w-72 rounded-2xl border shadow-2xl p-2.5 space-y-1.5 transition-all text-left ${
              theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-slate-900'
            }`}>
              <div className="px-3 py-2 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                <div className="truncate pr-2">
                  <span className="text-[9.5px] font-black uppercase text-neutral-400 tracking-wider block">Shop Menu</span>
                  <span className="text-xs font-black truncate block text-slate-900 dark:text-white">
                    {userShop?.shopName || effectiveSellerName}
                  </span>
                </div>
                <button 
                  type="button" 
                  onClick={() => setShowShopMenu(false)}
                  className="p-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-400 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Navigation Items */}
              <div className="space-y-1 py-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSubTab('dashboard');
                    setShowShopMenu(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                    activeSubTab === 'dashboard'
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : theme === 'dark' ? 'hover:bg-neutral-800 text-neutral-300' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Dashboard</span>
                  </div>
                  {activeSubTab === 'dashboard' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveSubTab('create');
                    setListingStep(1);
                    setValidationError('');
                    setShowShopMenu(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                    activeSubTab === 'create'
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : theme === 'dark' ? 'hover:bg-neutral-800 text-neutral-300' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <PlusCircle className="w-4 h-4" />
                    <span>List Item</span>
                  </div>
                  {activeSubTab === 'create' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveSubTab('inventory');
                    setShowShopMenu(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                    activeSubTab === 'inventory'
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : theme === 'dark' ? 'hover:bg-neutral-800 text-neutral-300' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Package className="w-4 h-4" />
                    <span>My Products</span>
                  </div>
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                    activeSubTab === 'inventory' ? 'bg-white/20 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
                  }`}>
                    {myInventory.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveSubTab('demands');
                    setShowShopMenu(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                    activeSubTab === 'demands'
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : theme === 'dark' ? 'hover:bg-neutral-800 text-neutral-300' : 'hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Product Demands</span>
                  </div>
                  {activeSubTab === 'demands' && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </button>
              </div>

              {/* Quick Storefront Actions */}
              <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    handleCopyShopUrl();
                    setShowShopMenu(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-[11px] font-bold text-neutral-500 hover:text-[#FF6B00] hover:bg-neutral-50 dark:hover:bg-neutral-800/60 flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Official Shop Link</span>
                  </div>
                  <ExternalLink className="w-3 h-3 text-neutral-400" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    handleShareShopUrl();
                    setShowShopMenu(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-[11px] font-bold text-neutral-500 hover:text-[#FF6B00] hover:bg-neutral-50 dark:hover:bg-neutral-800/60 flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share Storefront Link</span>
                  </div>
                  <ExternalLink className="w-3 h-3 text-neutral-400" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowShopMenu(false);
                    if (onOpenUpgradePage) {
                      onOpenUpgradePage();
                    } else {
                      setShowUpgradeModal(true);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-xl text-[11px] font-bold bg-[#FF6B00]/10 text-[#FF6B00] hover:bg-[#FF6B00]/20 flex items-center justify-between cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Award className="w-3.5 h-3.5" />
                    <span>{activePlanInfo.planId === 'plan_premium' ? 'Manage Seller Plan' : 'Upgrade Seller Plan'}</span>
                  </div>
                  <span className="text-[9.5px] font-black uppercase px-1.5 py-0.5 rounded-md bg-[#FF6B00] text-white">
                    {activePlanInfo.planName}
                  </span>
                </button>

                {/* Registered Store Locations (Switch & Add for eligible plans) */}
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-neutral-900/60 border border-slate-200/60 dark:border-neutral-800 text-[10px] text-neutral-500 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-700 dark:text-neutral-300">
                      {userShop?.storeType === 'online' ? 'Online Store' : 'Shop Locations'}
                    </span>
                    <span className="font-bold text-[#FF6B00]">
                      {Math.max(1, userShop?.locations?.length || 0)}/{activePlanInfo.maxShops}
                    </span>
                  </div>

                  {userShop?.storeType === 'online' ? (
                    <p className="truncate text-neutral-400">
                      {userShop.operatingAddress || 'Operating from registered address'}
                    </p>
                  ) : (
                    <>
                      {userShop?.locations && userShop.locations.length > 0 ? (
                        <div className="space-y-1 max-h-36 overflow-y-auto">
                          {userShop.locations.map((loc, idx) => {
                            const isActive = idx === activeLocationIdx || (activeLocationIdx >= userShop.locations!.length && idx === 0);
                            const label = `${loc.stallAddress || loc.stallNumber || 'Shop'}, ${loc.marketName || 'Market'}`;
                            return (
                              <button
                                key={loc.id || idx}
                                type="button"
                                onClick={() => {
                                  setActiveLocationIdx(idx);
                                  try { localStorage.setItem(`mpz_active_loc:${effectiveSellerId}`, String(idx)); } catch {}
                                  if (loc.marketId) setSelectedMarketId(loc.marketId);
                                  onShowToast?.(`Switched active shop location to ${loc.marketName || 'selected branch'}.`);
                                }}
                                className={`w-full px-2 py-1.5 rounded-lg text-left flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                                  isActive
                                    ? 'bg-[#FF6B00]/15 text-[#FF6B00] font-bold'
                                    : 'hover:bg-neutral-200/60 dark:hover:bg-neutral-800 text-neutral-400'
                                }`}
                              >
                                <span className="truncate">{label}</span>
                                {isActive && <Check className="w-3 h-3 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="truncate text-neutral-400">
                          {userShop?.stallNumber ? `${userShop.stallNumber}, ${userShop.marketName || ''}` : 'Primary market shop configured'}
                        </p>
                      )}

                      {activePlanInfo.maxShops > 1 && (userShop?.locations?.length || 1) < activePlanInfo.maxShops ? (
                        !menuAddLocOpen ? (
                          <button
                            type="button"
                            onClick={() => {
                              setMenuAddLocOpen(true);
                              setMenuLocError('');
                            }}
                            className="w-full py-1.5 px-2 rounded-lg border border-dashed border-[#FF6B00]/50 text-[#FF6B00] font-bold flex items-center justify-center gap-1 hover:bg-[#FF6B00]/10 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Shop Location</span>
                          </button>
                        ) : (
                          <div className="space-y-1.5 pt-1 border-t border-neutral-800/60">
                            <select
                              value={menuNewMarketId}
                              onChange={(e) => {
                                setMenuNewMarketId(e.target.value);
                                setMenuLocError('');
                              }}
                              className={`w-full px-2 py-1.5 rounded-lg border text-[10px] font-semibold ${
                                theme === 'dark' ? 'bg-neutral-950 border-neutral-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            >
                              <option value="">Select Market *</option>
                              {markets.map(m => (
                                <option key={m.id} value={m.id}>{m.name}{m.state ? ` (${m.state})` : ''}</option>
                              ))}
                              <option value="OTHER">Other (Enter market)</option>
                            </select>
                            {menuNewMarketId === 'OTHER' && (
                              <input
                                type="text"
                                value={menuNewCustomMarket}
                                onChange={(e) => {
                                  setMenuNewCustomMarket(e.target.value);
                                  setMenuLocError('');
                                }}
                                placeholder="Market name *"
                                className={`w-full px-2 py-1.5 rounded-lg border text-[10px] ${
                                  theme === 'dark' ? 'bg-neutral-950 border-neutral-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                                }`}
                              />
                            )}
                            <input
                              type="text"
                              value={menuNewStallNo}
                              onChange={(e) => {
                                setMenuNewStallNo(e.target.value);
                                setMenuLocError('');
                              }}
                              placeholder="Shop / Suite No. *"
                              className={`w-full px-2 py-1.5 rounded-lg border text-[10px] ${
                                theme === 'dark' ? 'bg-neutral-950 border-neutral-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                              }`}
                            />
                            {menuLocError && <p className="text-[10px] font-semibold text-red-500">{menuLocError}</p>}
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setMenuAddLocOpen(false);
                                  setMenuLocError('');
                                }}
                                className="px-2 py-1 rounded-md text-[10px] font-bold text-neutral-400 hover:text-white cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={menuLocSaving}
                                onClick={async () => {
                                  if (!menuNewMarketId) {
                                    setMenuLocError('Select a market.');
                                    return;
                                  }
                                  if (menuNewMarketId === 'OTHER' && menuNewCustomMarket.trim().length < 2) {
                                    setMenuLocError('Enter market name.');
                                    return;
                                  }
                                  if (!menuNewStallNo.trim()) {
                                    setMenuLocError('Enter Shop / Suite No.');
                                    return;
                                  }
                                  if (!userShop?.shopId) {
                                    setMenuLocError('Shop profile not loaded yet.');
                                    return;
                                  }
                                  const chosenMkt = markets.find(m => m.id === menuNewMarketId);
                                  const existingLocs: ShopBranch[] = (userShop.locations && userShop.locations.length > 0)
                                    ? userShop.locations
                                    : [{
                                        id: 'loc_0',
                                        state: '',
                                        marketId: userShop.marketId || '',
                                        marketName: userShop.marketName || 'Primary Market',
                                        stallNumber: userShop.stallNumber || '',
                                        stallAddress: userShop.stallNumber || '',
                                      }];
                                  const newLoc: ShopBranch = {
                                    id: `loc_${Date.now()}`,
                                    state: chosenMkt?.state || '',
                                    marketId: menuNewMarketId,
                                    customMarketName: menuNewMarketId === 'OTHER' ? menuNewCustomMarket.trim() : '',
                                    marketName: menuNewMarketId === 'OTHER' ? menuNewCustomMarket.trim() : (chosenMkt?.name || 'Market'),
                                    stallNumber: menuNewStallNo.trim(),
                                    stallAddress: menuNewStallNo.trim(),
                                  };
                                  const nextLocs = [...existingLocs, newLoc];
                                  setMenuLocSaving(true);
                                  try {
                                    const res = await api.shops.editShop({
                                      shop_id: userShop.shopId,
                                      locations_json: JSON.stringify(nextLocs),
                                    } as any);
                                    if (!res?.status) {
                                      setMenuLocError(res?.message || 'Could not add location.');
                                      return;
                                    }
                                    const updatedShop: UserShopData = { ...userShop, locations: nextLocs };
                                    setUserShop(updatedShop);
                                    try { localStorage.setItem(shopStorageKey, JSON.stringify(updatedShop)); } catch {}
                                    const newIdx = nextLocs.length - 1;
                                    setActiveLocationIdx(newIdx);
                                    try { localStorage.setItem(`mpz_active_loc:${effectiveSellerId}`, String(newIdx)); } catch {}
                                    setMenuNewMarketId('');
                                    setMenuNewCustomMarket('');
                                    setMenuNewStallNo('');
                                    setMenuAddLocOpen(false);
                                    onShowToast?.(`Added ${newLoc.marketName} (${newLoc.stallNumber})!`);
                                  } catch (err: any) {
                                    setMenuLocError(err?.message || 'Failed to save location.');
                                  } finally {
                                    setMenuLocSaving(false);
                                  }
                                }}
                                className="px-2.5 py-1 rounded-md bg-[#FF6B00] text-white text-[10px] font-bold hover:bg-orange-600 cursor-pointer disabled:opacity-50"
                              >
                                {menuLocSaving ? 'Saving...' : 'Save'}
                              </button>
                            </div>
                          </div>
                        )
                      ) : activePlanInfo.planId !== 'plan_premium' && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowShopMenu(false);
                            if (onOpenUpgradePage) {
                              onOpenUpgradePage();
                            } else {
                              setShowUpgradeModal(true);
                            }
                          }}
                          className="text-[10px] font-bold text-[#FF6B00] hover:underline cursor-pointer block"
                        >
                          Upgrade plan to add more locations
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto pb-24">
        {activeSubTab === 'demands' && (
          <div className="p-3 sm:p-5 max-w-5xl mx-auto">
            <RequestsTab 
              authState={{
                isAuthenticated: true,
                user: {
                  id: effectiveSellerId,
                  userId: effectiveSellerId,
                  name: effectiveSellerName,
                  email: `${effectiveSellerName.toLowerCase().replace(/[^a-z0-9]/g, '')}@marketplaza.ng`,
                  marketplazaId: effectiveSellerId,
                  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
                  isVerified: true,
                  sellerRole: sellerRole as any
                },
                step: 'authenticated'
              }}
              currencySymbol={currencySymbol}
              theme={theme}
              onShowToast={onShowToast || (() => {})}
            />
          </div>
        )}

        {activeSubTab === 'dashboard' && (
          <div className="p-3.5 sm:p-5 space-y-4 max-w-4xl mx-auto">

            {/* 1. SELLER HERO & PRIMARY CALL TO ACTION */}
            <div className={`rounded-2xl border p-4 sm:p-5 relative overflow-hidden transition-all shadow-xs ${
              theme === 'dark' 
                ? 'bg-gradient-to-br from-[#1c1c1c] via-[#161616] to-[#121212] border-neutral-800' 
                : 'bg-gradient-to-br from-white via-orange-50/20 to-white border-slate-200'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 text-left">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="w-8 h-8 rounded-xl bg-[#FF6B00]/10 border border-[#FF6B00]/20 flex items-center justify-center text-[#FF6B00]">
                      <Store className="w-4 h-4" />
                    </div>
                    <h3 className={`text-base sm:text-lg font-black font-display tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      {effectiveSellerName || 'Merchant Shop'}
                    </h3>
                    <span className={`text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      sellerRole === 'premium'
                        ? 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                        : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-300'
                    }`}>
                      {activePlanInfo.planName ? `${activePlanInfo.planName} Seller` : (sellerRole === 'premium' ? 'Plus Seller' : 'Regular Seller')}
                    </span>
                    {verificationRequest?.status === 'approved' && (
                      <span className="text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        <span>Verified</span>
                      </span>
                    )}
                  </div>
                  <p className={`text-xs ${theme === 'dark' ? 'text-neutral-400' : 'text-slate-500'}`}>
                    Active Quota: <strong className={theme === 'dark' ? 'text-white' : 'text-slate-900'}>{activeListingsCount} / {maxListingsLimit}</strong> products live across Nigeria.
                  </p>
                  {activePlanInfo.planId !== 'plan_free' && (
                    <div className="flex items-center gap-2 flex-wrap pt-0.5">
                      {activePlanInfo.expiresAt && (
                        <span className={`text-[11px] ${theme === 'dark' ? 'text-neutral-400' : 'text-slate-500'}`}>
                          Expires: <strong className={theme === 'dark' ? 'text-neutral-200' : 'text-slate-700'}>{new Date(String(activePlanInfo.expiresAt).replace(' ', 'T')).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</strong>
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={isTogglingAutoRenew}
                        onClick={async () => {
                          const nextVal = !activePlanInfo.autoRenew;
                          setIsTogglingAutoRenew(true);
                          try {
                            const res = await api.subscriptions.setAutoRenew(nextVal);
                            if (res?.status) {
                              setActivePlanInfo(prev => ({ ...prev, autoRenew: nextVal }));
                            }
                          } finally {
                            setIsTogglingAutoRenew(false);
                          }
                        }}
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                          activePlanInfo.autoRenew
                            ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                            : theme === 'dark'
                              ? 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:border-neutral-600'
                              : 'bg-slate-100 text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {isTogglingAutoRenew ? 'Saving...' : `Auto-Resubscribe: ${activePlanInfo.autoRenew ? 'ON' : 'OFF'}`}
                      </button>
                    </div>
                  )}
                </div>

                {/* Primary List Product Action */}
                <button
                  type="button"
                  onClick={() => {
                    setActiveSubTab('create');
                    setListingStep(1);
                    setValidationError('');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Start 3-Step Listing</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Quota Progress Bar */}
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-neutral-800/80 flex items-center gap-3">
                <div className="flex-1 bg-slate-100 dark:bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      sellerRole === 'premium' ? 'bg-amber-500' : 'bg-[#FF6B00]'
                    }`}
                    style={{ width: `${Math.min(100, (activeListingsCount / maxListingsLimit) * 100)}%` }}
                  />
                </div>
                {/* Upgrade prompt follows the active plan, not the cached seller role, and only near the limit */}
                {activePlanInfo.planId !== 'plan_premium' && activePlanInfo.planId !== 'plan_enterprise' &&
                  activeListingsCount >= Math.max(3, Math.floor(maxListingsLimit * 0.8)) && (
                  <button
                    type="button"
                    onClick={() => setShowUpgradeModal(true)}
                    className="text-[10px] font-bold text-[#FF6B00] hover:underline cursor-pointer shrink-0"
                  >
                    Upgrade for more items
                  </button>
                )}
              </div>
            </div>

            {/* 2. THREE KEY METRICS SNAPSHOT */}
            <div className="grid grid-cols-3 gap-2.5 text-left">
              <div className={`p-3 rounded-xl border shadow-2xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'}`}>
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider block">Total Earnings</span>
                  <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                </div>
                <h4 className="text-sm sm:text-base font-black text-emerald-500 font-display mt-1 truncate">
                  {currencySymbol}{totalEarnings.toLocaleString()}
                </h4>
                <span className="text-[9px] text-slate-400 block mt-0.5 truncate">Withdrawable</span>
              </div>

              <div className={`p-3 rounded-xl border shadow-2xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'}`}>
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider block">Active Orders</span>
                  <Clock className="w-3.5 h-3.5 text-[#FF6B00]" />
                </div>
                <h4 className="text-sm sm:text-base font-black text-[#FF6B00] font-display mt-1">
                  {activeOrdersCount}
                </h4>
                <span className="text-[9px] text-slate-400 block mt-0.5 truncate">
                  Escrow: {currencySymbol}{pendingEscrow.toLocaleString()}
                </span>
              </div>

              <div className={`p-3 rounded-xl border shadow-2xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'}`}>
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider block">Products Live</span>
                  <Package className="w-3.5 h-3.5 text-blue-500" />
                </div>
                <h4 className={`text-sm sm:text-base font-black font-display mt-1 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  {myInventory.length}
                </h4>
                <span className="text-[9px] text-slate-400 block mt-0.5 truncate">
                  {activeListingsCount} active
                </span>
              </div>
            </div>

            {/* SHOP & CATALOG SHARING PROMOTION CARD */}
            <div className={`p-4 sm:p-5 rounded-2xl border transition-all shadow-xs text-left ${
              theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-neutral-800/80">
                <div className="space-y-0.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#FF6B00]">Promote Your Brand</span>
                  <h4 className={`text-sm sm:text-base font-extrabold ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                    Shop Storefront & Catalog Deep Links
                  </h4>
                  <p className="text-xs text-neutral-400 leading-relaxed">
                    Share your official shop URL or live product catalog with buyers on WhatsApp, Instagram, or Facebook. Visitors click to directly view all your listings and order in escrow.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3">
                {/* Shop Storefront Link */}
                <div className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 min-w-0 overflow-hidden ${
                  theme === 'dark' ? 'bg-neutral-900/60 border-neutral-800' : 'bg-slate-50 border-slate-200/80'
                }`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-[#FF6B00]/10 flex items-center justify-center text-[#FF6B00] shrink-0">
                        <Store className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold truncate">Official Shop URL</span>
                    </div>
                    <span className="text-[10px] font-semibold text-neutral-400 shrink-0">Direct Storefront</span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <input
                      type="text"
                      readOnly
                      value={getShopUrl()}
                      className={`flex-1 min-w-0 text-[11px] font-mono px-2.5 sm:px-3 py-2 rounded-lg border focus:outline-none truncate ${
                        theme === 'dark' ? 'bg-neutral-950 border-neutral-800 text-neutral-300' : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={handleCopyShopUrl}
                      className="px-2.5 sm:px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                      title="Copy Shop URL"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleShareShopUrl}
                      className="px-2.5 sm:px-3 py-2 rounded-lg bg-[#FF6B00] hover:bg-orange-600 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                      title="Share Shop URL"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>
                  </div>
                </div>

                {/* Catalog Deep Link */}
                <div className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 min-w-0 overflow-hidden ${
                  theme === 'dark' ? 'bg-neutral-900/60 border-neutral-800' : 'bg-slate-50 border-slate-200/80'
                }`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0">
                        <Package className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold truncate">Catalog Deep Link</span>
                    </div>
                    <span className="text-[10px] font-semibold text-neutral-400 shrink-0">Products Only</span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <input
                      type="text"
                      readOnly
                      value={getCatalogUrl()}
                      className={`flex-1 min-w-0 text-[11px] font-mono px-2.5 sm:px-3 py-2 rounded-lg border focus:outline-none truncate ${
                        theme === 'dark' ? 'bg-neutral-950 border-neutral-800 text-neutral-300' : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={handleCopyCatalogUrl}
                      className="px-2.5 sm:px-3 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                      title="Copy Catalog Link"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleShareCatalogUrl}
                      className="px-2.5 sm:px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                      title="Share Catalog"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. DASHBOARD SECTION CONTROLS (DE-CLUTTER TABS) */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-neutral-800/80">
              <button
                type="button"
                onClick={() => setDashboardSection('orders')}
                className={`flex-1 py-1.5 px-2 sm:px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  dashboardSection === 'orders'
                    ? 'bg-white dark:bg-[#181818] text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Orders & Deliveries ({countNew + countAccepted + countInDelivery})
              </button>
              <button
                type="button"
                onClick={() => setDashboardSection('analytics')}
                className={`flex-1 py-1.5 px-2 sm:px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  dashboardSection === 'analytics'
                    ? 'bg-white dark:bg-[#181818] text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Analytics & Quota
              </button>
              <button
                type="button"
                onClick={() => setDashboardSection('growth')}
                className={`flex-1 py-1.5 px-2 sm:px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  dashboardSection === 'growth'
                    ? 'bg-white dark:bg-[#181818] text-slate-900 dark:text-white shadow-2xs'
                    : 'text-slate-500 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Ads & Growth
              </button>
            </div>

            {/* 4. DYNAMIC SECTION CONTENT */}
            {dashboardSection === 'orders' && (
              <div className="space-y-3">
                {outOfStockProducts.length > 0 && (
                  <div className={`border rounded-xl p-3 text-left space-y-2 animate-fadeIn shadow-2xs ${
                    theme === 'dark' ? 'bg-amber-950/30 border-amber-800/40 text-amber-200' : 'bg-amber-50 border-amber-200/80 text-amber-900'
                  }`}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                          theme === 'dark' ? 'bg-amber-900/60 text-amber-400' : 'bg-amber-100 text-amber-600'
                        }`}>
                          <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        </div>
                        <div>
                          <h5 className={`text-xs font-bold ${theme === 'dark' ? 'text-amber-300' : 'text-amber-900'}`}>Inventory Restock Alert</h5>
                          <p className={`text-[11px] ${theme === 'dark' ? 'text-neutral-300' : 'text-slate-600'}`}>
                            <strong className={theme === 'dark' ? 'text-white' : 'text-slate-900'}>"{outOfStockProducts[0].name}"</strong> {outOfStockProducts.length > 1 ? `and ${outOfStockProducts.length - 1} other items` : ''} are out of stock.
                          </p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleOpenStockModal(outOfStockProducts[0])}
                        className="px-3 py-1 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-lg text-[10px] font-bold cursor-pointer transition-colors shadow-2xs ml-auto shrink-0"
                      >
                        Restock Now
                      </button>
                    </div>
                  </div>
                )}

                <SellerCustomerOrders
                  filteredOrders={filteredOrders}
                  orderFilter={orderFilter}
                  setOrderFilter={setOrderFilter}
                  countNew={countNew}
                  countAccepted={countAccepted}
                  countInDelivery={countInDelivery}
                  countCompleted={countCompleted}
                  countRejected={countRejected}
                  countDisputed={countDisputed}
                  theme={theme}
                  currencySymbol={currencySymbol}
                  setRejectingOrderId={setRejectingOrderId}
                  setAcceptConfirmingOrder={setAcceptConfirmingOrder}
                  setDeliveryArrangingOrder={setDeliveryArrangingOrder}
                  inHouseDeliveryEnabled={isInHouseDeliveryEnabled()}
                  onMarkShipped={(o) => {
                    onUpdateOrderStatus?.(o.id, 'processing');
                    onShowToast?.(`Order ${o.id} marked as shipped. The buyer will confirm when it arrives.`);
                    setOrderFilter('processing');
                  }}
                />
              </div>
            )}

            {dashboardSection === 'analytics' && (
              <div className="space-y-3.5">
                {sellerRole === 'premium' ? (
                  <SellerPerformanceCard
                    sellerRole={sellerRole}
                    currencySymbol={currencySymbol}
                    theme={theme}
                    inventory={myInventory}
                    orders={sellerOrders}
                    selectedPeriod={analyticsPeriod}
                    onPeriodChange={setAnalyticsPeriod}
                    analytics={unifiedAnalytics}
                  />
                ) : (
                  /* Regular Seller overview */
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-left">
                    <div className={`border rounded-xl p-3 shadow-2xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'}`}>
                      <span className="text-[9.5px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">Seller Tier</span>
                      <h4 className="text-sm font-extrabold uppercase font-display mt-0.5 truncate text-slate-800 dark:text-neutral-200">Regular (Free)</h4>
                      <span className="text-[9.5px] text-slate-500 dark:text-neutral-400 block mt-0.5 font-medium">Quota: 15 items</span>
                    </div>
                    <div className={`border rounded-xl p-3 shadow-2xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'}`}>
                      <span className="text-[9.5px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">Products</span>
                      <h4 className={`text-base font-extrabold font-display mt-0.5 ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{myInventory.length}</h4>
                      <span className="text-[9.5px] text-slate-500 dark:text-neutral-400 block mt-0.5 font-medium">{activeListingsCount} active</span>
                    </div>
                    <div className={`border rounded-xl p-3 shadow-2xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'}`}>
                      <span className="text-[9.5px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider block">Delivered Orders</span>
                      <h4 className="text-base font-extrabold text-emerald-600 font-display mt-0.5">{completedOrdersCount}</h4>
                      <span className="text-[9.5px] text-slate-500 dark:text-neutral-400 block mt-0.5 font-medium">Paid out</span>
                    </div>
                  </div>
                )}

                {/* Combined Plan Status & Business Verification Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
                  {/* Card 1: Listing Quota */}
                  <div className={`border rounded-xl p-3.5 shadow-2xs space-y-2.5 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'}`}>
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800 dark:text-neutral-200">Listing Quota</h4>
                        <p className="text-[10px] text-slate-500 dark:text-neutral-400 mt-0.5">
                          Active: <span className="font-extrabold text-slate-900 dark:text-white">{activeListingsCount} / {maxListingsLimit}</span> items
                        </p>
                      </div>
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-md ${
                        sellerRole === 'premium' ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400' : 'bg-orange-50 text-[#FF6B00] dark:bg-orange-950/40 dark:text-orange-400'
                      }`}>
                        {sellerRole === 'premium' ? 'Premium' : 'Regular'}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-neutral-800 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${sellerRole === 'premium' ? 'bg-amber-500' : 'bg-[#FF6B00]'}`}
                        style={{ width: `${Math.min(100, (activeListingsCount / maxListingsLimit) * 100)}%` }}
                      />
                    </div>
                    {sellerRole === 'regular' && (
                      <div className="pt-1.5 border-t border-slate-100 dark:border-neutral-800 flex items-center justify-between gap-2">
                        <p className="text-[10px] text-slate-500 dark:text-neutral-400 font-medium">Upgrade to list up to 50 items.</p>
                        <button
                          type="button"
                          onClick={() => setShowUpgradeModal(true)}
                          className="px-2.5 py-1 bg-slate-900 hover:bg-black dark:bg-neutral-700 dark:hover:bg-neutral-600 text-white rounded-lg text-[10.5px] font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                        >
                          <Sparkles className="w-3 h-3 fill-white text-amber-400" />
                          Upgrade
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Card 2: Business Verification */}
                  <div className={`border rounded-xl p-3.5 shadow-2xs space-y-2.5 ${
                    sellerRole === 'premium' && verificationRequest?.status === 'approved'
                      ? 'bg-emerald-50/50 border-emerald-200/80 dark:bg-emerald-950/20 dark:border-emerald-800/40'
                      : theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          sellerRole === 'premium' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400'
                        }`}>
                          <ShieldCheck className={`w-4 h-4 ${sellerRole === 'premium' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-[11px] font-black text-slate-900 dark:text-white leading-tight truncate">Business Verification</h4>
                          <p className="text-[9.5px] text-slate-500 dark:text-neutral-400 truncate">
                            {!isBusinessVerificationRequired()
                              ? 'Optional during testing (Flagsmith)'
                              : sellerRole === 'premium'
                                ? 'Trusted Seller badge'
                                : 'Document verification required'}
                          </p>
                        </div>
                      </div>
                      {sellerRole !== 'premium' ? (
                        <span className="bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 border border-slate-200 dark:border-neutral-700 text-[9.5px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                          <Lock className="w-3 h-3 text-slate-400" />
                          <span>Premium</span>
                        </span>
                      ) : verificationRequest?.status === 'approved' ? (
                        <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 text-[9.5px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setVerifError('');
                            setShowVerifyModal(true);
                          }}
                          className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-lg text-[10.5px] font-extrabold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 shadow-2xs shrink-0"
                        >
                          <ShieldCheck className="w-3 h-3" />
                          Verify
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Seller Auto-Reply Chatbot Settings */}
                <div className={`border rounded-xl p-3.5 shadow-2xs space-y-2.5 ${
                  theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'
                }`}>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-black text-slate-900 dark:text-white">Enquiry Auto-Reply Chatbot</h4>
                      <p className="text-[10.5px] text-slate-500 dark:text-neutral-400">
                        Automatically replies to common buyer questions (availability, delivery, pricing, escrow, authenticity). Custom rules below override defaults; unmatched questions are emailed to you.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-[11px] font-bold">
                      <input
                        type="checkbox"
                        checked={botEnabled}
                        onChange={(e) => setBotEnabled(e.target.checked)}
                        className="accent-[#FF6B00] w-4 h-4"
                      />
                      <span>{botEnabled ? 'Active' : 'Off'}</span>
                    </label>
                  </div>

                  {/* Seller Instructions & Quick Starter Templates */}
                  <div className={`rounded-lg p-2.5 border text-[10.5px] space-y-2 ${
                    theme === 'dark' ? 'bg-neutral-900/70 border-neutral-800 text-neutral-300' : 'bg-slate-50 border-slate-200/80 text-slate-600'
                  }`}>
                    <p className="font-bold text-[10px] uppercase tracking-wider text-[#FF6B00]">
                      Instructions &amp; Quick FAQ Templates
                    </p>
                    <p className="leading-relaxed">
                      Enter comma-separated trigger words (e.g. <code className="font-mono">price, discount, bulk</code>) and your custom answer. Tap a template below to insert a starter rule:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: '+ Availability & Stock', keywords: 'available, stock, in stock, left', reply: 'Yes, this item is in stock and ready for immediate dispatch via Marketplaza Escrow!' },
                        { label: '+ Delivery & Pickup', keywords: 'deliver, delivery, shipping, pickup, location', reply: 'We offer tracked delivery nationwide and pickup from our physical shop. Exact fees show at checkout.' },
                        { label: '+ Bulk / Last Price', keywords: 'price, discount, bulk, wholesale, last price', reply: 'Our listed price is our best direct-market rate, with bulk discounts available for 3+ units.' },
                        { label: '+ Warranty & Quality', keywords: 'original, authentic, warranty, condition, genuine', reply: 'All items are genuine and inspected before dispatch. You can inspect on delivery before releasing escrow.' },
                        { label: '+ Escrow & Payment', keywords: 'escrow, payment, pss, installment, safe', reply: 'Your payment is 100% protected by Marketplaza Escrow and only released after you confirm delivery.' }
                      ].map((tpl) => (
                        <button
                          key={tpl.label}
                          type="button"
                          onClick={() => setBotRules(prev => [...prev, { keywords: tpl.keywords, reply: tpl.reply }])}
                          className={`px-2 py-1 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                            theme === 'dark'
                              ? 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:border-[#FF6B00]'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-[#FF6B00]'
                          }`}
                        >
                          {tpl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {botRules.map((rule, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={rule.keywords}
                          onChange={(e) => setBotRules(prev => prev.map((r, i) => i === idx ? { ...r, keywords: e.target.value } : r))}
                          placeholder="Keywords (e.g. price, delivery, stock)"
                          className={`sm:col-span-4 px-2.5 py-1.5 rounded-lg border text-xs ${
                            theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                        <input
                          type="text"
                          value={rule.reply}
                          onChange={(e) => setBotRules(prev => prev.map((r, i) => i === idx ? { ...r, reply: e.target.value } : r))}
                          placeholder="Bot reply message"
                          className={`sm:col-span-7 px-2.5 py-1.5 rounded-lg border text-xs ${
                            theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setBotRules(prev => prev.filter((_, i) => i !== idx))}
                          className="sm:col-span-1 text-xs text-red-500 font-bold hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={botAwayMessage}
                    onChange={(e) => setBotAwayMessage(e.target.value)}
                    placeholder="Optional away message when no keyword matches (seller is always emailed)"
                    className={`w-full px-2.5 py-1.5 rounded-lg border text-xs ${
                      theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setBotRules(prev => [...prev, { keywords: '', reply: '' }])}
                      className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
                    >
                      + Add FAQ Rule
                    </button>
                    <button
                      type="button"
                      disabled={isSavingBot}
                      onClick={handleSaveBotSettings}
                      className="px-3 py-1.5 bg-[#FF6B00] hover:bg-[#e56000] text-white rounded-lg text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isSavingBot ? 'Saving...' : 'Save Chatbot Rules'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {dashboardSection === 'growth' && (
              <div className="space-y-3.5">
                {onOpenAdsModal && (
                  <div className="bg-gradient-to-br from-orange-500/10 via-amber-500/5 to-transparent border border-orange-500/20 dark:border-orange-500/25 rounded-2xl p-4 text-left shadow-xs transition-all space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#FF6B00] to-amber-500 flex items-center justify-center text-white shadow-xs shrink-0 mt-0.5">
                        <Megaphone className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-black text-[#FF6B00] tracking-tight">Marketplaza Ads System</h4>
                          <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-orange-500/15 text-[#FF6B00] border border-orange-500/20 tracking-wide">
                            SELL • BRAND • REACH
                          </span>
                        </div>
                        <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-neutral-300' : 'text-slate-600'}`}>
                          Promote listings across feeds (₦20 CPC), Billboard showcases, and targeted search discovery.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold ${
                        theme === 'dark' ? 'bg-neutral-800/80 text-neutral-300 border border-neutral-700/60' : 'bg-white/90 text-slate-700 border border-orange-100 shadow-2xs'
                      }`}>
                        <Tag className="w-3 h-3 text-[#FF6B00]" />
                        <span>Feed Ads (₦20 CPC)</span>
                      </div>
                      <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold ${
                        theme === 'dark' ? 'bg-neutral-800/80 text-neutral-300 border border-neutral-700/60' : 'bg-white/90 text-slate-700 border border-orange-100 shadow-2xs'
                      }`}>
                        <Sparkles className="w-3 h-3 text-amber-500" />
                        <span>Billboard Spotlight</span>
                      </div>
                      <div className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-semibold ${
                        theme === 'dark' ? 'bg-neutral-800/80 text-neutral-300 border border-neutral-700/60' : 'bg-white/90 text-slate-700 border border-orange-100 shadow-2xs'
                      }`}>
                        <Globe className="w-3 h-3 text-blue-500" />
                        <span>Targeted Reach</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenAdsModal('manager')}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 border ${
                          theme === 'dark' ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border-neutral-700' : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 shadow-2xs'
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-400" />
                        <span>Ads Manager</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAdsModal('sell')}
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-gradient-to-r from-[#FF6B00] to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-xs active:scale-95 transition-all cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 fill-white" />
                        <span>RUN ADS</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick action publish shortcut */}
            <div className={`border rounded-xl p-3 shadow-2xs flex items-center justify-between ${
              theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'
            }`}>
              <div className="text-left">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">Have more items to sell?</h4>
                <p className="text-[10.5px] text-slate-500 dark:text-neutral-400 font-sans">List another product in 3 quick steps</p>
              </div>
              <button 
                type="button"
                onClick={() => {
                  setActiveSubTab('create');
                  setListingStep(1);
                  setValidationError('');
                }}
                className="px-3 py-1.5 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-lg flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-xs shrink-0 transition-colors text-xs font-bold"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>List Product</span>
              </button>
            </div>

          </div>
        )}

        {/* Create Listing Form */}
        {activeSubTab === 'create' && (
          activeListingsCount >= maxListingsLimit && sellerRole !== 'premium' ? (
            <div className="p-6 text-center space-y-4 bg-white dark:bg-[#181818] rounded-2xl border border-slate-200 dark:border-neutral-800 m-4 shadow-sm text-left max-w-lg mx-auto">
              <div className="w-12 h-12 bg-amber-50 dark:bg-amber-950/40 rounded-full flex items-center justify-center mx-auto text-amber-500 animate-pulse-subtle">
                <Package className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div className="space-y-2 text-center">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white">Listing Limit Reached</h4>
                <p className="text-xs text-slate-600 dark:text-neutral-400 leading-relaxed">
                  You have reached the maximum of 3 active product listings. Upgrade your seller plan to list more products and unlock additional seller tools.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgradeModal(true)}
                className="w-full h-10 bg-slate-900 hover:bg-black dark:bg-amber-600 dark:hover:bg-amber-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 fill-white text-amber-400" />
                <span>Upgrade your seller plan</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handlePublish} className="text-left relative p-3 sm:p-5 max-w-2xl mx-auto space-y-5">
              
              {/* STEP PROGRESS INDICATOR */}
              <div className={`p-3 sm:p-4 rounded-2xl border shadow-2xs space-y-3 ${
                theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className={`text-sm sm:text-base font-black font-display tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      List a Product
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5">
                      {listingStep === 1 && "Step 1 of 3: Product Basics, Category & Location"}
                      {listingStep === 2 && "Step 2 of 3: Product Photos, Pricing & Inventory"}
                      {listingStep === 3 && "Step 3 of 3: Delivery Options, Resellers & Final Review"}
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-100 dark:bg-neutral-800 h-2 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-[#FF6B00] to-orange-500 rounded-full transition-all duration-300"
                    style={{ width: `${listingStep === 1 ? 33.3 : listingStep === 2 ? 66.6 : 100}%` }}
                  />
                </div>

                {/* Step tabs pills */}
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => { setValidationError(''); setListingStep(1); }}
                    className={`py-1.5 px-2 rounded-lg text-[10.5px] font-bold text-center transition-all cursor-pointer ${
                      listingStep === 1
                        ? 'bg-[#FF6B00] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    1. Basics
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (listingStep === 1) handleStep1Next();
                      else { setValidationError(''); setListingStep(2); }
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[10.5px] font-bold text-center transition-all cursor-pointer ${
                      listingStep === 2
                        ? 'bg-[#FF6B00] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    2. Media & Price
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (listingStep === 1) {
                        handleStep1Next();
                      } else if (listingStep === 2) {
                        handleStep2Next();
                      }
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[10.5px] font-bold text-center transition-all cursor-pointer ${
                      listingStep === 3
                        ? 'bg-[#FF6B00] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-neutral-800 text-slate-600 dark:text-neutral-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    3. Logistics & Review
                  </button>
                </div>
              </div>

              {/* Validation error notification */}
              {validationError && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2.5 animate-fadeIn">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="font-semibold">{validationError}</span>
                </div>
              )}

              {/* ============================================================== */}
              {/* STEP 1: PRODUCT INFORMATION, CATEGORY & MARKET LOCATION        */}
              {/* ============================================================== */}
              {listingStep === 1 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className={`p-4 rounded-2xl border space-y-4 shadow-2xs ${
                    theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'
                  }`}>
                    
                    {/* 1. PRODUCT TITLE */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                          Product Title <span className="text-red-500">*</span>
                        </label>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {name.length}/100
                        </span>
                      </div>
                      <input 
                        type="text" 
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. 50kg Kano Brown Beans or Raw Silk Gele Headtie"
                        maxLength={100}
                        required
                        className={`w-full px-3.5 py-2.5 border rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all ${
                          theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white placeholder-neutral-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                        }`}
                      />
                    </div>

                    {/* 2. CATEGORY SELECTION */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                        Category <span className="text-red-500">*</span>
                      </label>
                      <select 
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        required
                        className={`w-full px-3.5 py-2.5 border rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all cursor-pointer ${
                          theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      >
                        <option value="">Select a product category</option>
                        {PAN_AFRICAN_DEPARTMENTS.map(dept => (
                          <optgroup key={dept.id} label={dept.name}>
                            {dept.categories.map(c => (
                              <option key={c} value={c}>{c}</option>
                            ))}
                          </optgroup>
                        ))}
                        {categoriesList.filter(c => !PAN_AFRICAN_DEPARTMENTS.some(d => d.categories.includes(c))).map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      {category === 'Other' && (
                        <div className="pt-1.5 space-y-1 animate-fadeIn">
                          <label className="text-[11px] font-semibold text-slate-600 dark:text-neutral-400 block">
                            Specify Custom Category <span className="text-red-500">*</span>
                          </label>
                          <input 
                            type="text" 
                            value={customCategory}
                            onChange={(e) => setCustomCategory(e.target.value)}
                            placeholder="e.g. Handmade Crafts, Solar Accessories, Local Pottery"
                            maxLength={50}
                            className={`w-full px-3.5 py-2 border rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all ${
                              theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white placeholder-neutral-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                            }`}
                          />
                        </div>
                      )}
                    </div>

                    {/* 3. STORE TYPE & LOCATION */}
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                        Store Type & Location <span className="text-red-500">*</span>
                      </label>
                      <select 
                        value={selectedMarketId}
                        onChange={(e) => setSelectedMarketId(e.target.value)}
                        className={`w-full px-3.5 py-2.5 border rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all cursor-pointer ${
                          theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      >
                        <option value="">Online Vendor / Independent Store (Local LGA / State)</option>
                        <optgroup label="Physical Markets">
                          {markets.map(m => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.city || m.location}, {m.state || 'Nigeria'})
                            </option>
                          ))}
                        </optgroup>
                      </select>

                      {/* If Independent Seller: State & LGA */}
                      {!selectedMarketId && (
                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                          <div>
                            <label className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400 block mb-1">State</label>
                            <select
                              value={stateName}
                              onChange={(e) => {
                                const newSt = e.target.value;
                                setStateName(newSt);
                                const match = availableLocations.find(s => s.state === newSt);
                                if (match && match.lgas && match.lgas.length > 0) {
                                  setLgaName(match.lgas[0]);
                                } else {
                                  setLgaName('');
                                }
                              }}
                              className={`w-full px-3 py-2 border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] cursor-pointer ${
                                theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                              }`}
                            >
                              <option value="">Select State</option>
                              {availableLocations.map(s => (
                                <option key={s.state} value={s.state}>{s.state}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400 block mb-1">LGA</label>
                            <select
                              value={lgaName}
                              onChange={(e) => setLgaName(e.target.value)}
                              className={`w-full px-3 py-2 border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] cursor-pointer ${
                                theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                              }`}
                            >
                              <option value="">Select LGA</option>
                              {(availableLocations.find(s => s.state === stateName)?.lgas || []).map(lga => (
                                <option key={lga} value={lga}>{lga}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* 4. PRODUCT CONDITION */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                        Item Condition <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(['New', 'Like New', 'Fair', 'Refurbished'] as const).map(cond => (
                          <button
                            key={cond}
                            type="button"
                            onClick={() => setCondition(cond)}
                            className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                              condition === cond
                                ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-xs'
                                : theme === 'dark'
                                ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {cond}
                          </button>
                        ))}
                      </div>
                    </div>

                  </div>

                  {/* Step 1 Continue Button */}
                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleStep1Next}
                      className="w-full sm:w-auto px-6 py-3 bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Continue to Media & Pricing</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* STEP 2: MEDIA (PHOTOS/VIDEO), PRICING & INVENTORY               */}
              {/* ============================================================== */}
              {listingStep === 2 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className={`p-4 rounded-2xl border space-y-4 shadow-2xs ${
                    theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'
                  }`}>
                    
                    {/* PRODUCT PHOTOS */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                          Product Photos <span className="text-red-500">*</span>
                        </label>
                        <span className="text-[10px] text-slate-400">
                          {selectedImages.length} uploaded (Click star to set Cover)
                        </span>
                      </div>
                      
                      <ImageUploader
                        images={selectedImages}
                        onChange={(imgs) => {
                          setSelectedImages(imgs);
                          if (coverIndex >= imgs.length) setCoverIndex(0);
                        }}
                        coverIndex={coverIndex}
                        onSelectCover={setCoverIndex}
                        maxImages={8}
                        theme={theme}
                      />

                      {/* Optional Product Video Selector */}
                      <input
                        ref={videoInputRef}
                        type="file"
                        accept="video/mp4,video/quicktime,video/webm,video/x-m4v,video/*"
                        className="hidden"
                        onChange={(e) => handleVideoChange(e, false)}
                      />
                      <div className={`mt-3 border rounded-xl p-3 flex items-center justify-between ${
                        theme === 'dark' ? 'bg-neutral-900/60 border-neutral-800' : 'bg-slate-50/70 border-slate-200'
                      }`}>
                        <div className="flex items-center gap-2.5 text-left">
                          <div className={`p-2 rounded-xl ${
                            theme === 'dark' ? 'bg-neutral-800 text-[#FF6B00]' : 'bg-white text-[#FF6B00] shadow-2xs'
                          }`}>
                            <Video className="w-4 h-4" />
                          </div>
                          <div className="text-left">
                            <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block">Product Video (Optional)</span>
                            <span className="text-[10px] text-slate-500 dark:text-neutral-400 font-medium">MP4, MOV, WebM up to 25MB</span>
                          </div>
                        </div>

                        {productVideo ? (
                          <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                            <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold max-w-[110px] truncate" title={productVideoName || 'Uploaded Video'}>
                              {productVideoName || 'Product_Video.mp4'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setProductVideo('');
                                setProductVideoName('');
                                if (videoInputRef.current) videoInputRef.current.value = '';
                              }}
                              className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                              title="Remove Video"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => videoInputRef.current?.click()}
                            className="text-xs font-semibold bg-[#FF6B00] hover:bg-orange-600 text-white px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            Upload Video
                          </button>
                        )}
                      </div>
                    </div>

                    {/* PRICING, STOCK QUANTITY & UNIT OF MEASURE */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                          Price ({currencySymbol}) <span className="text-red-500">*</span>
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                            {currencySymbol}
                          </span>
                          <input 
                            type="number"
                            min="1"
                            step="any"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            placeholder="45,000"
                            required
                            className={`w-full pl-8 pr-3.5 py-2.5 border rounded-xl text-xs sm:text-sm font-bold focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all ${
                              theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white placeholder-neutral-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                            }`}
                          />
                        </div>

                        {/* Optional Promotional Discount */}
                        <div className="pt-1.5 space-y-1">
                          <label className="flex items-center gap-1.5 cursor-pointer select-none">
                            <input 
                              type="checkbox"
                              checked={hasDiscount}
                              onChange={(e) => {
                                setHasDiscount(e.target.checked);
                                if (!e.target.checked) setOriginalPrice('');
                              }}
                              className="w-3.5 h-3.5 rounded text-[#FF6B00] focus:ring-[#FF6B00]"
                            />
                            <span className="text-[11px] font-semibold text-slate-600 dark:text-neutral-400">
                              Add Promotional Discount
                            </span>
                          </label>
                          {hasDiscount && (
                            <div className="space-y-1">
                              <input 
                                type="number"
                                min="1"
                                step="any"
                                value={originalPrice}
                                onChange={(e) => setOriginalPrice(e.target.value)}
                                placeholder="Original price (before discount)"
                                className={`w-full px-2.5 py-1.5 border rounded-lg text-xs font-bold focus:ring-[#FF6B00] ${
                                  theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white placeholder-neutral-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                                }`}
                              />
                              {Number(originalPrice) > Number(price) && Number(price) > 0 && (
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">
                                  {Math.round(((Number(originalPrice) - Number(price)) / Number(originalPrice)) * 100)}% OFF discount badge will display
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                          Available Stock <span className="text-red-500">*</span>
                        </label>
                        <input 
                          type="number"
                          min="1"
                          step="1"
                          value={quantity}
                          onChange={(e) => setQuantity(e.target.value)}
                          placeholder="e.g. 100"
                          required
                          className={`w-full px-3.5 py-2.5 border rounded-xl text-xs sm:text-sm font-bold focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all ${
                            theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white placeholder-neutral-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                          }`}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                          Unit of Measure <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={unitOfMeasure}
                          onChange={(e) => setUnitOfMeasure(e.target.value)}
                          className={`w-full px-3 py-2.5 border rounded-xl text-xs sm:text-sm font-bold focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all cursor-pointer ${
                            theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        >
                          <option value="piece">Piece / Item</option>
                          <option value="bag">Bag (e.g. 50kg rice, garri, beans)</option>
                          <option value="kg">Kilogram (kg)</option>
                          <option value="carton">Carton / Box</option>
                          <option value="crate">Crate (e.g. eggs, drinks)</option>
                          <option value="bundle">Bundle / Pack</option>
                          <option value="pair">Pair (e.g. shoes, footwear)</option>
                          <option value="litre">Litre (e.g. palm oil, cooking oil)</option>
                          <option value="yard">Yard / Meter (e.g. lace, fabrics)</option>
                          <option value="set">Set (e.g. cookware, dining, bed)</option>
                          <option value="basket">Basket / Basin (e.g. tomatoes, pepper)</option>
                        </select>
                      </div>
                    </div>

                    {/* SMART PRODUCT SPECIFICATIONS & QUESTIONS ACCORDION */}
                    <div className="pt-2 border-t border-slate-100 dark:border-neutral-800">
                      <button
                        type="button"
                        onClick={() => setIsQuestionsDropdownOpen(!isQuestionsDropdownOpen)}
                        className={`w-full p-3 rounded-xl border flex items-center justify-between transition-all cursor-pointer ${
                          isQuestionsDropdownOpen
                            ? 'bg-orange-500/10 border-[#FF6B00]/40 text-[#FF6B00]'
                            : theme === 'dark'
                              ? 'bg-neutral-900/60 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 text-left">
                          <HelpCircle className="w-4 h-4 text-[#FF6B00] shrink-0" />
                          <div>
                            <span className="text-xs font-bold block">
                              Additional Product Details & Questions (Optional)
                            </span>
                            <span className="text-[10px] text-neutral-400 block">
                              Configure warranty, perishables, wholesale, campus clearance, and shop pickup
                            </span>
                          </div>
                        </div>
                        {isQuestionsDropdownOpen ? (
                          <ChevronUp className="w-4 h-4 shrink-0 text-[#FF6B00]" />
                        ) : (
                          <ChevronDown className="w-4 h-4 shrink-0 text-neutral-400" />
                        )}
                      </button>

                      {isQuestionsDropdownOpen && (
                        <div className="mt-3 space-y-3 pl-1 pr-1 animate-fadeIn">
                          {/* Question 1: Is this fresh food or perishable produce? */}
                          <div className={`p-3 rounded-xl border transition-all ${
                            isPerishable 
                              ? 'border-emerald-500/40 bg-emerald-500/5 dark:bg-emerald-950/20' 
                              : theme === 'dark' ? 'border-neutral-800 bg-neutral-900/40' : 'border-slate-200 bg-white'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-xs font-bold block text-slate-900 dark:text-white">
                                  Is this item perishable or fresh food?
                                </span>
                                <span className="text-[10px] text-slate-500 dark:text-neutral-400 block">
                                  Uses accelerated escrow inspection to prevent food spoilage
                                </span>
                              </div>
                              <input 
                                type="checkbox"
                                checked={isPerishable}
                                onChange={(e) => {
                                  setIsPerishable(e.target.checked);
                                  if (e.target.checked) setInspectionWindowHours(3);
                                }}
                                className="w-4 h-4 text-[#FF6B00] rounded-sm focus:ring-[#FF6B00] cursor-pointer"
                              />
                            </div>
                            {isPerishable && (
                              <div className="mt-3 pt-2.5 border-t border-emerald-500/20 space-y-2">
                                <label className="text-[10.5px] font-bold text-slate-600 dark:text-neutral-300 block">
                                  Buyer Escrow Inspection Window
                                </label>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                  {[
                                    { hours: 3, label: '3 Hours (Recommended)' },
                                    { hours: 6, label: '6 Hours' },
                                    { hours: 12, label: '12 Hours' },
                                    { hours: 24, label: '24 Hours' }
                                  ].map(item => (
                                    <button
                                      key={item.hours}
                                      type="button"
                                      onClick={() => setInspectionWindowHours(item.hours)}
                                      className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                                        inspectionWindowHours === item.hours
                                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                          : 'border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                                      }`}
                                    >
                                      {item.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Question 2: Does this item include a warranty? */}
                          <div className={`p-3 rounded-xl border transition-all ${
                            hasWarranty 
                              ? 'border-blue-500/40 bg-blue-500/5 dark:bg-blue-950/20' 
                              : theme === 'dark' ? 'border-neutral-800 bg-neutral-900/40' : 'border-slate-200 bg-white'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-xs font-bold block text-slate-900 dark:text-white">
                                  Does this product include a warranty?
                                </span>
                                <span className="text-[10px] text-slate-500 dark:text-neutral-400 block">
                                  Attracts buyers by guaranteeing repairs, testing, or replacement
                                </span>
                              </div>
                              <input 
                                type="checkbox"
                                checked={hasWarranty}
                                onChange={(e) => setHasWarranty(e.target.checked)}
                                className="w-4 h-4 text-[#FF6B00] rounded-sm focus:ring-[#FF6B00] cursor-pointer"
                              />
                            </div>
                            {hasWarranty && (
                              <div className="mt-3 pt-2.5 border-t border-blue-500/20 space-y-2.5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <div>
                                    <label className="text-[10.5px] font-bold text-slate-600 dark:text-neutral-300 block mb-1">
                                      Warranty Type
                                    </label>
                                    <select
                                      value={warrantyType}
                                      onChange={(e) => setWarrantyType(e.target.value as any)}
                                      className={`w-full px-3 py-2 border rounded-xl text-xs font-bold focus:ring-[#FF6B00] ${
                                        theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                                      }`}
                                    >
                                      <option value="shop_warranty">Shop / Merchant Warranty</option>
                                      <option value="testing_warranty">Testing Warranty (Inspect on Delivery)</option>
                                      <option value="manufacturer_warranty">Official Manufacturer Warranty</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="text-[10.5px] font-bold text-slate-600 dark:text-neutral-300 block mb-1">
                                      Warranty Duration
                                    </label>
                                    <select
                                      value={warrantyDurationDays}
                                      onChange={(e) => setWarrantyDurationDays(Number(e.target.value))}
                                      className={`w-full px-3 py-2 border rounded-xl text-xs font-bold focus:ring-[#FF6B00] ${
                                        theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                                      }`}
                                    >
                                      <option value={7}>7 Days</option>
                                      <option value={14}>14 Days (2 Weeks)</option>
                                      <option value={30}>30 Days (1 Month)</option>
                                      <option value={90}>90 Days (3 Months)</option>
                                      <option value={180}>180 Days (6 Months)</option>
                                      <option value={365}>365 Days (1 Year)</option>
                                    </select>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Question 3: Is wholesale / bulk order available? */}
                          <div className={`p-3 rounded-xl border transition-all ${
                            isWholesaleEnabled 
                              ? 'border-amber-500/40 bg-amber-500/5 dark:bg-amber-950/20' 
                              : theme === 'dark' ? 'border-neutral-800 bg-neutral-900/40' : 'border-slate-200 bg-white'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-xs font-bold block text-slate-900 dark:text-white">
                                  Is wholesale or bulk purchase available?
                                </span>
                                <span className="text-[10px] text-slate-500 dark:text-neutral-400 block">
                                  {canUseWholesale
                                    ? 'Appear in the Wholesale Catalog for business buyers'
                                    : 'Available on the Pro and Premium plans'}
                                </span>
                              </div>
                              <input 
                                type="checkbox"
                                checked={isWholesaleEnabled}
                                disabled={!canUseWholesale}
                                onChange={(e) => {
                                  if (!canUseWholesale) {
                                    onShowToast?.('Wholesale listings are available on the Pro and Premium plans.');
                                    return;
                                  }
                                  setIsWholesaleEnabled(e.target.checked);
                                }}
                                className="w-4 h-4 text-[#FF6B00] rounded-sm focus:ring-[#FF6B00] cursor-pointer"
                              />
                            </div>
                            {isWholesaleEnabled && (
                              <div className="mt-3 pt-2.5 border-t border-amber-500/20 space-y-2">
                                <label className="text-[10.5px] font-bold text-slate-600 dark:text-neutral-300 block">
                                  Minimum Order Quantity (MOQ)
                                </label>
                                <input 
                                  type="number"
                                  min="2"
                                  value={minOrderQuantity}
                                  onChange={(e) => setMinOrderQuantity(e.target.value)}
                                  placeholder="e.g. 5"
                                  className={`w-full px-3 py-2 border rounded-xl text-xs font-bold focus:ring-[#FF6B00] ${
                                    theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                                  }`}
                                />
                                <span className="text-[10px] text-slate-400 block">
                                  Buyers must purchase at least this quantity in a single order.
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Question 4: Is this a student campus clearance sale? */}
                          <div className={`p-3 rounded-xl border transition-all ${
                            isStudentClearance 
                              ? 'border-purple-500/40 bg-purple-500/5 dark:bg-purple-950/20' 
                              : theme === 'dark' ? 'border-neutral-800 bg-neutral-900/40' : 'border-slate-200 bg-white'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-xs font-bold block text-slate-900 dark:text-white">
                                  Is this a student campus clearance deal?
                                </span>
                                <span className="text-[10px] text-slate-500 dark:text-neutral-400 block">
                                  Feature on the Campus Clearance Feed for fellow students
                                </span>
                              </div>
                              <input 
                                type="checkbox"
                                checked={isStudentClearance}
                                onChange={(e) => setIsStudentClearance(e.target.checked)}
                                className="w-4 h-4 text-[#FF6B00] rounded-sm focus:ring-[#FF6B00] cursor-pointer"
                              />
                            </div>
                            {isStudentClearance && (
                              <div className="mt-3 pt-2.5 border-t border-purple-500/20 space-y-2.5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <div>
                                    <label className="text-[10.5px] font-bold text-slate-600 dark:text-neutral-300 block mb-1">
                                      Campus / University Name
                                    </label>
                                    <input 
                                      type="text"
                                      value={campusName}
                                      onChange={(e) => setCampusName(e.target.value)}
                                      placeholder="e.g. UNILAG, UNIBEN, LASU, UI, OAU"
                                      className={`w-full px-3 py-2 border rounded-xl text-xs font-bold focus:ring-[#FF6B00] ${
                                        theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                                      }`}
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[10.5px] font-bold text-slate-600 dark:text-neutral-300 block mb-1">
                                      Hostel / Hall / Location
                                    </label>
                                    <input 
                                      type="text"
                                      value={hostelName}
                                      onChange={(e) => setHostelName(e.target.value)}
                                      placeholder="e.g. Moremi Hall, Jaja Hostel"
                                      className={`w-full px-3 py-2 border rounded-xl text-xs font-bold focus:ring-[#FF6B00] ${
                                        theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                                      }`}
                                    />
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Question 5: Is this a package / bundle deal? */}
                          <div className={`p-3 rounded-xl border transition-all ${
                            isBundleListing 
                              ? 'border-indigo-500/40 bg-indigo-500/5 dark:bg-indigo-950/20' 
                              : theme === 'dark' ? 'border-neutral-800 bg-neutral-900/40' : 'border-slate-200 bg-white'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="text-xs font-bold block text-slate-900 dark:text-white">
                                  Is this a package or bundle deal?
                                </span>
                                <span className="text-[10px] text-slate-500 dark:text-neutral-400 block">
                                  Multiple items sold together in one package
                                </span>
                              </div>
                              <input 
                                type="checkbox"
                                checked={isBundleListing}
                                onChange={(e) => setIsBundleListing(e.target.checked)}
                                className="w-4 h-4 text-[#FF6B00] rounded-sm focus:ring-[#FF6B00] cursor-pointer"
                              />
                            </div>
                            {isBundleListing && (
                              <div className="mt-3 pt-2.5 border-t border-indigo-500/20 space-y-2">
                                <label className="text-[10.5px] font-bold text-slate-600 dark:text-neutral-300 block">
                                  Bundle Items Summary
                                </label>
                                <input 
                                  type="text"
                                  value={bundleSummary}
                                  onChange={(e) => setBundleSummary(e.target.value)}
                                  placeholder="e.g. 10kg Rice + 5L Groundnut Oil + 1 Carton Noodles"
                                  className={`w-full px-3 py-2 border rounded-xl text-xs font-bold focus:ring-[#FF6B00] ${
                                    theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                                  }`}
                                />
                              </div>
                            )}
                          </div>

                          {/* Question 6: Do you offer in-store pickup at your shop? */}
                          {userShop?.storeType === 'online' ? (
                            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900/60 text-left space-y-1.5">
                              <div className="flex items-center gap-2">
                                <Truck className="w-4 h-4 text-[#FF6B00]" />
                                <span className="text-xs font-bold text-slate-800 dark:text-neutral-200">
                                  Courier Escrow Delivery (Online Store)
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 dark:text-neutral-400 leading-relaxed">
                                In-store pickup is available only for merchants with physical market shops. Because your shop is registered as an online store, all customer orders are dispatched safely via door-to-door courier escrow delivery.
                              </p>
                            </div>
                          ) : (
                            <div className={`p-3 rounded-xl border transition-all ${
                              allowInStorePickup 
                                ? 'border-teal-500/40 bg-teal-500/5 dark:bg-teal-950/20' 
                                : theme === 'dark' ? 'border-neutral-800 bg-neutral-900/40' : 'border-slate-200 bg-white'
                            }`}>
                              <div className="flex items-center justify-between">
                                <div>
                                  <span className="text-xs font-bold block text-slate-900 dark:text-white">
                                    Do you offer in-store pickup at your shop?
                                  </span>
                                  <span className="text-[10px] text-slate-500 dark:text-neutral-400 block">
                                    Allow local shoppers to collect the item directly from your verified shop
                                  </span>
                                </div>
                                <input 
                                  type="checkbox"
                                  checked={allowInStorePickup}
                                  onChange={(e) => setAllowInStorePickup(e.target.checked)}
                                  className="w-4 h-4 text-[#FF6B00] rounded-sm focus:ring-[#FF6B00] cursor-pointer"
                                />
                              </div>
                              {allowInStorePickup && (
                                <div className="mt-3 pt-2.5 border-t border-teal-500/20 space-y-2 text-left">
                                  <div className="flex items-center justify-between">
                                    <label className="text-[10.5px] font-bold text-slate-600 dark:text-neutral-300 block">
                                      Shop Location Details
                                    </label>
                                    {userShop?.stallNumber && (
                                      <button
                                        type="button"
                                        onClick={() => setStallLocationDetails(`${userShop.stallNumber}, ${userShop.marketName || ''}`)}
                                        className="text-[9.5px] font-bold text-[#FF6B00] hover:underline cursor-pointer"
                                      >
                                        Use Profile Shop
                                      </button>
                                    )}
                                  </div>

                                  {/* Quick Selection for Multiple Locations */}
                                  {userShop?.locations && userShop.locations.length > 0 && (
                                    <div className="space-y-1">
                                      <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider block">
                                        Select from registered store branches:
                                      </span>
                                      <div className="flex flex-wrap gap-1.5">
                                        {userShop.stallNumber && (
                                          <button
                                            type="button"
                                            onClick={() => setStallLocationDetails(`${userShop.stallNumber}, ${userShop.marketName || 'Main Shop'}`)}
                                            className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-500/30 hover:bg-teal-500/20 cursor-pointer"
                                          >
                                            Main: {userShop.stallNumber}
                                          </button>
                                        )}
                                        {userShop.locations.map((loc) => (
                                          <button
                                            key={loc.id}
                                            type="button"
                                            onClick={() => setStallLocationDetails(`${loc.stallAddress}, ${loc.marketName} (${loc.state})`)}
                                            className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 cursor-pointer"
                                          >
                                            {loc.marketName}: {loc.stallAddress}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  <input 
                                    type="text"
                                    value={stallLocationDetails}
                                    onChange={(e) => setStallLocationDetails(e.target.value)}
                                    placeholder={userShop?.stallNumber ? `e.g. ${userShop.stallNumber}, ${userShop.marketName || ''}` : "e.g. Shop B14, Line 3, Main Market Gate"}
                                    className={`w-full px-3 py-2 border rounded-xl text-xs font-bold focus:ring-[#FF6B00] ${
                                      theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                                    }`}
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* PRODUCT TYPE: REGULAR VS PSS (PREMIUM SELLERS) */}
                    {sellerRole === 'premium' && (
                      <div className="pt-2 border-t border-slate-100 dark:border-neutral-800 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                            Listing Type
                          </span>
                          <span className="text-[9.5px] font-black uppercase text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                            Premium Access
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setListingProductType('regular')}
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              listingProductType === 'regular'
                                ? 'border-[#FF6B00] bg-orange-500/10 text-slate-900 dark:text-white shadow-xs'
                                : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-500 hover:border-neutral-300'
                            }`}
                          >
                            <span className="font-extrabold text-xs block">Standard Direct Sale</span>
                            <span className="text-[10px] text-neutral-400 leading-tight block mt-0.5">
                              Standard buy now, reseller commissions, escrow protection.
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setListingProductType('pss')}
                            className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                              listingProductType === 'pss'
                                ? 'border-[#FF6B00] bg-[#FF6B00] text-white shadow-md'
                                : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-neutral-500 hover:border-neutral-300'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-black text-xs block">Pay Small Small</span>
                              <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-sm ${
                                listingProductType === 'pss' ? 'bg-white text-[#FF6B00]' : 'bg-orange-100 text-[#FF6B00]'
                              }`}>
                                Installments
                              </span>
                            </div>
                            <span className={`text-[10px] leading-tight block mt-0.5 ${listingProductType === 'pss' ? 'text-white/90' : 'text-neutral-400'}`}>
                              Allow buyers to pay via flexible daily or weekly installments.
                            </span>
                          </button>
                        </div>
                      </div>
                    )}

                  </div>

                  {/* Step 2 Actions */}
                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => { setValidationError(''); setListingStep(1); }}
                      className="px-4 py-2.5 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-700 dark:text-neutral-200 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back to Basics</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleStep2Next}
                      className="px-6 py-2.5 bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
                    >
                      <span>Continue to Logistics</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* ============================================================== */}
              {/* STEP 3: LOGISTICS, VARIANTS, DESCRIPTION & FINAL REVIEW       */}
              {/* ============================================================== */}
              {listingStep === 3 && (
                <div className="space-y-4 animate-fadeIn">
                  <div className={`p-4 rounded-2xl border space-y-4 shadow-2xs ${
                    theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200'
                  }`}>
                    
                    {/* 1. PACKAGE SIZE FOR DELIVERY */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                        Package Size & Delivery Handling
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { id: 'small', label: 'Small', desc: 'Fits in pouch (phone, shirts)' },
                          { id: 'medium', label: 'Medium', desc: 'Shoebox size (shoes, blender)' },
                          { id: 'large', label: 'Large', desc: 'Microwave or 25kg bag' },
                          { id: 'oversized', label: 'Oversized', desc: 'Furniture, bulky items' }
                        ].map((pkg) => (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => setPackageSize(pkg.id as any)}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              packageSize === pkg.id
                                ? 'border-[#FF6B00] bg-orange-500/10 text-slate-900 dark:text-white shadow-2xs'
                                : 'border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900 text-slate-600 dark:text-neutral-400'
                            }`}
                          >
                            <span className="font-bold text-xs block">{pkg.label}</span>
                            <span className="text-[9.5px] text-slate-400 leading-tight block mt-0.5">{pkg.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2. INCLUDE DELIVERY FEE TOGGLE */}
                    <div className="p-3 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900/60 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-slate-800 dark:text-neutral-200 block">
                          Include Delivery Fee in Listing Price
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-neutral-400 block">
                          Advertise as "Free Delivery" to buyers
                        </span>
                      </div>
                      <input 
                        type="checkbox"
                        checked={includeDeliveryFee}
                        onChange={(e) => setIncludeDeliveryFee(e.target.checked)}
                        className="w-4 h-4 text-[#FF6B00] rounded-sm focus:ring-[#FF6B00] cursor-pointer"
                      />
                    </div>
                    {includeDeliveryFee && (
                      <div className="pl-3 space-y-1">
                        <label className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
                          Estimated Delivery Fee ({currencySymbol})
                        </label>
                        <input
                          type="number"
                          value={estimatedDeliveryFee}
                          onChange={(e) => setEstimatedDeliveryFee(e.target.value)}
                          placeholder="e.g. 2,500"
                          className={`w-full px-3 py-2 border rounded-xl text-xs font-bold focus:ring-[#FF6B00] ${
                            theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                    )}

                    {/* 3. RESELLER NETWORK TOGGLE */}
                    <div className="p-3 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-900/60 flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-xs font-bold text-slate-800 dark:text-neutral-200 block">
                          Allow Resellers to Resell & Earn
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-neutral-400 block">
                          Affiliate sellers promote your item to their WhatsApp networks
                        </span>
                      </div>
                      <input 
                        type="checkbox"
                        checked={allowResellers}
                        onChange={(e) => setAllowResellers(e.target.checked)}
                        className="w-4 h-4 text-[#FF6B00] rounded-sm focus:ring-[#FF6B00] cursor-pointer"
                      />
                    </div>
                    {allowResellers && (
                      <div className="pl-3 space-y-1">
                        <label className="text-[11px] font-semibold text-slate-500 dark:text-neutral-400">
                          Reseller Commission (%)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1"
                            max="50"
                            value={resellerCommission}
                            onChange={(e) => setResellerCommission(e.target.value)}
                            className={`w-24 px-3 py-2 border rounded-xl text-xs font-bold focus:ring-[#FF6B00] ${
                              theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-white border-slate-200 text-slate-900'
                            }`}
                          />
                          <span className="text-xs text-slate-500 font-bold">%</span>
                        </div>
                      </div>
                    )}

                    {/* 3. OMNI-CHANNEL SOCIAL PUBLISHING */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-bold text-slate-800 dark:text-neutral-200 block">
                            Omni-Channel Social Publishing
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-neutral-400 block">
                            Broadcast to social feeds & generate instant WhatsApp escrow share cards
                          </span>
                        </div>
                        <Share2 className="w-4 h-4 text-[#FF6B00]" />
                      </div>
                      <div className="space-y-2 pl-1 pt-1">
                        <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-900/50 cursor-pointer hover:border-slate-300 transition-colors">
                          <span className="text-xs font-semibold text-slate-700 dark:text-neutral-300">
                            Auto-post to Facebook Storefront
                          </span>
                          <input 
                            type="checkbox"
                            checked={postToFacebook}
                            onChange={(e) => setPostToFacebook(e.target.checked)}
                            className="w-4 h-4 text-[#FF6B00] rounded-sm focus:ring-[#FF6B00] cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200/80 dark:border-neutral-800 bg-slate-50/50 dark:bg-neutral-900/50 cursor-pointer hover:border-slate-300 transition-colors">
                          <span className="text-xs font-semibold text-slate-700 dark:text-neutral-300">
                            Auto-post to Instagram Catalog
                          </span>
                          <input 
                            type="checkbox"
                            checked={postToInstagram}
                            onChange={(e) => setPostToInstagram(e.target.checked)}
                            className="w-4 h-4 text-[#FF6B00] rounded-sm focus:ring-[#FF6B00] cursor-pointer"
                          />
                        </label>
                        {metaLinked === false && (postToFacebook || postToInstagram) && (
                          <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 px-1">
                            Link your Meta account below to auto-post. Until then this listing will not be posted to Facebook or Instagram.
                          </p>
                        )}
                        <MetaConnectCard onChange={setMetaLinked} />
                      </div>
                    </div>

                    {/* 4. OPTIONAL VARIANTS */}
                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300 block">
                        Variants & Options (Optional)
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-0.5">Sizes (comma separated)</label>
                          <input
                            type="text"
                            value={sizesInput}
                            onChange={(e) => setSizesInput(e.target.value)}
                            placeholder="S, M, L, XL or 41, 42, 43"
                            className={`w-full px-3 py-2 border rounded-xl text-xs ${
                              theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-0.5">Colors (comma separated)</label>
                          <input
                            type="text"
                            value={colorsInput}
                            onChange={(e) => setColorsInput(e.target.value)}
                            placeholder="Black, White, Brown"
                            className={`w-full px-3 py-2 border rounded-xl text-xs ${
                              theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* 5. PRODUCT DESCRIPTION */}
                    <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-neutral-800">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                        Product Description <span className="text-red-500">*</span>
                      </label>
                      <textarea
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Detail materials, origin, warranty, authentic features, or packaging details..."
                        required
                        className={`w-full px-3.5 py-2.5 border rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all ${
                          theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white placeholder-neutral-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                        }`}
                      />
                    </div>

                    {/* 6. LIVE SUMMARY CARD PREVIEW */}
                    <div className={`p-3 rounded-xl border flex items-center gap-3 ${
                      theme === 'dark' ? 'bg-neutral-900/60 border-neutral-800' : 'bg-orange-50/50 border-orange-100'
                    }`}>
                      <div className="w-14 h-14 rounded-lg overflow-hidden bg-slate-200 dark:bg-neutral-800 shrink-0">
                        {selectedImages.length > 0 ? (
                          <img
                            src={selectedImages[coverIndex] || selectedImages[0]}
                            alt="Cover"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <ImageIcon className="w-5 h-5" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 text-left space-y-0.5">
                        <span className="text-[9px] font-bold text-[#FF6B00] uppercase tracking-wider block">
                          Listing Snapshot
                        </span>
                        <h4 className="text-xs font-bold truncate text-slate-900 dark:text-white">
                          {name || 'Untitled Product'}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px]">
                          <strong className="text-[#FF6B00]">
                            {currencySymbol}{price ? Number(price).toLocaleString() : '0'}
                          </strong>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-500 dark:text-neutral-400">{category || 'Category'}</span>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* Step 3 Actions */}
                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => { setValidationError(''); setListingStep(2); }}
                      className="px-4 py-2.5 border border-slate-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-slate-700 dark:text-neutral-200 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back to Pricing</span>
                    </button>

                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-gradient-to-r from-[#FF6B00] to-orange-600 hover:from-orange-600 hover:to-orange-700 active:scale-95 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Preview & Publish Product</span>
                    </button>
                  </div>
                </div>
              )}

            </form>
          )
        )}

        {/* Inventory listing tab */}
        {activeSubTab === 'inventory' && (
          <div className="p-4 space-y-4">
            <div className="flex justify-between items-center mb-1">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">Active Store Catalog</h3>
              <span className="text-[10px] bg-slate-100 dark:bg-neutral-800 text-slate-700 dark:text-neutral-300 px-2 py-0.5 rounded-full font-bold">
                {activeListingsCount} / {maxListingsLimit} Active
              </span>
            </div>
            
            {myInventory.length === 0 ? (
              <div className="text-center py-12 bg-white dark:bg-[#181818] rounded-xl border border-slate-200 dark:border-neutral-800 p-6">
                <Package className="w-10 h-10 text-slate-300 dark:text-neutral-600 mx-auto mb-2" />
                <h5 className="font-bold text-slate-900 dark:text-white text-xs">No custom listings yet</h5>
                <button 
                  onClick={() => setActiveSubTab('create')}
                  className="mt-3 px-4 py-1.5 bg-[#FF6B00] text-white text-[11px] font-bold rounded-lg cursor-pointer hover:bg-orange-600 transition-colors shadow-2xs"
                >
                  Create First Listing
                </button>
              </div>
            ) : (
              myInventory.map((p) => (
                <div key={p.id} className="bg-white dark:bg-[#181818] border border-slate-200 dark:border-neutral-800 rounded-xl p-3 flex flex-col sm:flex-row gap-3 shadow-xs relative overflow-hidden text-left">
                  {p.isPaused && (
                    <div className="absolute top-0 right-0 bg-amber-500 text-white text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded-bl-lg">
                      Paused
                    </div>
                  )}
                  
                  {/* Product Image section */}
                  <div className="relative w-20 h-20 shrink-0 mx-auto sm:mx-0">
                    <img 
                      src={resolveProductImageUrl(p.image) || getProductFallbackImage(p.category, p.name)} 
                      alt={p.name} 
                      className="w-20 h-20 object-cover rounded-lg bg-slate-50 dark:bg-neutral-900 border border-slate-200 dark:border-neutral-800" 
                      onError={(e) => {
                        const target = e.currentTarget;
                        const fallback = getProductFallbackImage(p.category, p.name);
                        if (target.src !== fallback) {
                          target.src = fallback;
                        }
                      }}
                    />
                    {p.isPaused && (
                      <div className="absolute inset-0 bg-black/40 rounded-lg flex items-center justify-center">
                        <span className="text-[9px] font-black text-white bg-amber-500 px-1.5 py-0.5 rounded uppercase tracking-wider">Paused</span>
                      </div>
                    )}
                  </div>

                  {/* Product Info & Controls section */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between space-y-2">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">{p.name}</h4>
                        <span className="text-xs font-extrabold text-[#FF6B00] whitespace-nowrap">
                          {currencySymbol}{(p.price ?? 0).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-neutral-400 block truncate mt-0.5">
                        {p.category} • {getProductLocationDisplay(p).text} • {p.condition || 'New'}
                      </p>

                      {/* Stock level and units sold badges */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider">Stock Level:</span>
                          <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                            (p.stock !== undefined ? p.stock : 35) > 0 
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400' 
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400'
                          }`}>
                            {p.stock !== undefined ? p.stock : 35} units {(p.stock !== undefined ? p.stock : 35) === 0 ? '(Out of Stock)' : ''}
                          </span>
                        </div>
                        {p.unitsSold !== undefined && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] font-bold text-slate-500 dark:text-neutral-400 uppercase tracking-wider">Units Sold:</span>
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-orange-50 text-[#FF6B00] dark:bg-orange-950/40 dark:text-orange-400">
                              {p.unitsSold >= 1000 ? (p.unitsSold / 1000).toFixed(1).replace(/\.0$/, '') + 'K' : p.unitsSold} sold
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-neutral-800">
                      {/* Left side actions: Edit, Pause/Activate */}
                      <div className="flex items-center gap-1.5">
                        <button 
                          onClick={() => handleOpenEditModal(p)}
                          className="flex items-center gap-1 text-[10px] font-bold bg-slate-50 hover:bg-slate-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 px-2 py-1.5 rounded-lg text-slate-700 dark:text-neutral-200 border border-slate-200 dark:border-neutral-700 transition-all cursor-pointer"
                          title="Edit Product Details"
                        >
                          <Pencil className="w-3 h-3 text-slate-500" />
                          Edit
                        </button>

                        <button 
                          onClick={() => handleTogglePause(p)}
                          className={`flex items-center gap-1 text-[10px] font-bold px-2 py-1.5 rounded-lg border transition-all cursor-pointer ${
                            p.isPaused 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-800/60 dark:text-emerald-400' 
                              : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:border-amber-800/60 dark:text-amber-400'
                          }`}
                          title={p.isPaused ? "Activate Listing" : "Pause Listing"}
                        >
                          {p.isPaused ? (
                            <>
                              <Play className="w-3 h-3 fill-emerald-700 stroke-none" />
                              Activate
                            </>
                          ) : (
                            <>
                              <Pause className="w-3 h-3 fill-amber-700 stroke-none" />
                              Pause
                            </>
                          )}
                        </button>
                      </div>

                      {/* Right side actions: Update Stock directly, View, Delete */}
                      <div className="flex items-center gap-1.5">
                        {/* Quick stock adjustment widget */}
                        <div className="flex items-center border border-slate-200 dark:border-neutral-700 rounded-lg overflow-hidden bg-slate-50 dark:bg-neutral-800 h-[26px]">
                          <button 
                            onClick={() => handleUpdateStock(p, -1)}
                            className="px-1.5 h-full hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 transition-all cursor-pointer border-r border-slate-200 dark:border-neutral-700"
                            title="Decrease Stock"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <button 
                            onClick={() => handleOpenStockModal(p)}
                            className="px-2 h-full text-[10px] font-bold text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-700 transition-all cursor-pointer whitespace-nowrap bg-white dark:bg-neutral-900"
                            title="Set Exact Stock level"
                          >
                            Qty: {p.stock ?? 35}
                          </button>
                          <button 
                            onClick={() => handleUpdateStock(p, 1)}
                            className="px-1.5 h-full hover:bg-slate-200 dark:hover:bg-neutral-700 text-slate-600 dark:text-neutral-300 transition-all cursor-pointer border-l border-slate-200 dark:border-neutral-700"
                            title="Increase Stock"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>
                        </div>

                        <button 
                          onClick={() => onSelectProduct(p)}
                          className="text-[10px] font-bold bg-slate-50 hover:bg-slate-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-neutral-700 text-slate-700 dark:text-neutral-200 transition-all cursor-pointer"
                        >
                          View
                        </button>
                        <button 
                          onClick={() => onRemoveProduct(p.id)}
                          className="text-[10px] font-bold bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 px-2 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/40 transition-all cursor-pointer"
                          title="Delete Listing permanently"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Accept Order Confirmation Dialog */}
      {acceptConfirmingOrder && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50 animate-fadeIn overflow-y-auto"
          onClick={() => setAcceptConfirmingOrder(null)}
        >
          <div 
            className={`rounded-2xl max-w-sm sm:max-w-md w-full my-auto max-h-[90vh] flex flex-col text-left relative overflow-hidden transition-all shadow-xl ${
              theme === 'dark' 
                ? 'bg-[#161616] border border-neutral-800 text-white' 
                : 'bg-white border border-slate-100 text-slate-900'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className={`p-4 sm:p-5 pb-3.5 border-b flex items-center justify-between shrink-0 ${
              theme === 'dark' ? 'border-neutral-800/80 bg-[#161616]' : 'border-slate-100 bg-white'
            }`}>
              <div>
                <span className="text-[10px] font-semibold text-slate-400 dark:text-neutral-500 uppercase tracking-wider block">
                  Incoming Order
                </span>
                <h3 className={`font-display font-bold text-base sm:text-lg leading-tight mt-0.5 ${
                  theme === 'dark' ? 'text-white' : 'text-slate-900'
                }`}>
                  Accept Order
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-neutral-400 font-mono mt-0.5">
                  #{acceptConfirmingOrder.id} • {acceptConfirmingOrder.date || 'Recent Order'}
                </p>
              </div>

              {/* Close button */}
              <button
                type="button"
                onClick={() => setAcceptConfirmingOrder(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 flex items-center justify-center transition-all cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Modal Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Ordered Items Summary */}
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 block">
                  Items to Fulfill
                </span>
                <div className="space-y-2">
                  {acceptConfirmingOrder.products.map((item, idx) => (
                    <div key={idx} className={`p-3 rounded-xl border flex gap-3 items-center ${
                      theme === 'dark' ? 'bg-neutral-900/40 border-neutral-800' : 'bg-slate-50/60 border-slate-100'
                    }`}>
                      <img 
                        src={resolveProductImageUrl(item.product.image) || getProductFallbackImage(item.product.category, item.product.name)} 
                        alt={item.product.name} 
                        className="w-11 h-11 object-cover rounded-lg shrink-0 border border-slate-200/50 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-800" 
                        onError={(e) => {
                          const target = e.currentTarget;
                          const fallback = getProductFallbackImage(item.product.category, item.product.name);
                          if (target.src !== fallback) {
                            target.src = fallback;
                          }
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <h6 className="text-xs font-semibold truncate text-slate-900 dark:text-white">
                          {item.product.name}
                        </h6>
                        <div className="mt-1">
                          <VariantBadges 
                            selectedSize={item.selectedSize}
                            selectedColor={item.selectedColor}
                            selectedVariants={item.selectedVariants}
                            size="xs"
                          />
                        </div>
                        <div className="flex justify-between items-center text-[11px] mt-1 text-slate-500 dark:text-neutral-400">
                          <span>Qty: <strong className="text-slate-800 dark:text-neutral-200">{item.quantity}</strong></span>
                          <span className="font-semibold text-slate-900 dark:text-white font-mono">
                            {currencySymbol}{(item.product.price * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delivery Destination */}
              <div className="space-y-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-neutral-400 block">
                  Delivery Destination
                </span>
                <div className={`p-3.5 rounded-xl border space-y-2 text-xs ${
                  theme === 'dark' 
                    ? 'bg-neutral-900/40 border-neutral-800 text-white' 
                    : 'bg-slate-50/60 border-slate-100 text-slate-800'
                }`}>
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {acceptConfirmingOrder.buyerName || 'Buyer'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-600 dark:text-neutral-300">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-mono">{acceptConfirmingOrder.buyerPhone || 'Not provided'}</span>
                  </div>
                  <div className="flex items-start gap-2 pt-1 border-t border-slate-200/50 dark:border-neutral-800 text-slate-600 dark:text-neutral-300">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{acceptConfirmingOrder.address || 'Address provided upon acceptance'}</span>
                  </div>
                </div>
              </div>

              {/* Calm Escrow Protection Badge */}
              <div className={`rounded-xl p-3 border flex items-start gap-2.5 ${
                theme === 'dark'
                  ? 'bg-emerald-950/20 border-emerald-800/30 text-emerald-300'
                  : 'bg-emerald-50/70 border-emerald-100 text-emerald-900'
              }`}>
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed">
                  <span className="font-semibold block">Marketplaza Escrow Protected</span>
                  <span className="text-emerald-700/80 dark:text-emerald-300/80">
                    Funds are held securely in escrow and will be credited to your wallet immediately once buyer confirms receipt.
                  </span>
                </div>
              </div>

              {/* 48-Hour Escrow Dispatch Countdown Window Reminder */}
              <EscrowDispatchTimer
                order={acceptConfirmingOrder}
                role="seller"
                theme={theme}
              />
            </div>

            {/* Action Buttons: Decline | Accept Order */}
            <div className={`p-4 pt-3 border-t shrink-0 flex gap-2.5 ${
              theme === 'dark' ? 'border-neutral-800 bg-[#161616]' : 'border-slate-100 bg-white'
            }`}>
              <button
                type="button"
                onClick={() => {
                  const orderToRejectId = acceptConfirmingOrder.id;
                  setAcceptConfirmingOrder(null);
                  setRejectingOrderId(orderToRejectId);
                }}
                className="flex-1 h-10 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 active:scale-[0.98] text-slate-700 dark:text-neutral-200 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center justify-center"
              >
                Decline
              </button>
              <button
                type="button"
                onClick={() => {
                  const acceptedOrder = acceptConfirmingOrder;
                  if (onUpdateOrderStatus) {
                    onUpdateOrderStatus(acceptedOrder.id, 'accepted');
                  }
                  if (onShowToast) {
                    onShowToast(`Order ${acceptedOrder.id} accepted. Choose a delivery agent next.`);
                  }
                  setAcceptConfirmingOrder(null);
                  // Linear flow: follow the order to its new stage and go straight to arranging delivery
                  setOrderFilter('accepted');
                  if (isInHouseDeliveryEnabled()) {
                    setDeliveryArrangingOrder({ ...acceptedOrder, status: 'accepted' });
                  } else if (onShowToast) {
                    onShowToast(`Order ${acceptedOrder.id} accepted. Hand it to your rider or courier, then tap Mark as Shipped.`);
                  }
                }}
                className="flex-1 h-10 bg-[#FF6B00] hover:bg-orange-600 active:scale-[0.98] text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                Accept Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Confirmation Dialog */}
      {rejectingOrderId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className={`rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl border text-center transition-all ${
            theme === 'dark'
              ? 'bg-[#1a1a1a] border-neutral-800 text-white'
              : 'bg-white border-2 border-slate-200 text-slate-900'
          }`}>
            <div className="w-12 h-12 bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/60 rounded-2xl flex items-center justify-center mx-auto text-rose-600 dark:text-rose-400">
              <X className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <h4 className="font-display font-black text-base text-slate-900 dark:text-white">Are you sure you want to reject this order?</h4>
              <p className="text-xs text-slate-600 dark:text-neutral-400 mt-1 leading-relaxed">This will cancel the order, notify the buyer, and instantly refund their escrow payment.</p>
            </div>
            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setRejectingOrderId(null)}
                className="flex-1 h-11 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-800 dark:text-neutral-200 border-2 border-slate-300 dark:border-neutral-700 rounded-xl text-xs font-black transition-all cursor-pointer shadow-2xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onUpdateOrderStatus) {
                    onUpdateOrderStatus(rejectingOrderId, 'rejected');
                    if (onShowToast) {
                      onShowToast(`Order ${rejectingOrderId} has been rejected and buyer refunded.`);
                    }
                  }
                  setRejectingOrderId(null);
                }}
                className="flex-1 h-11 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow-md transition-all cursor-pointer"
              >
                Yes, Reject Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Arrange Delivery Sheet */}
      {deliveryArrangingOrder && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex flex-col justify-end animate-fadeIn">
          <div className={`rounded-t-3xl max-h-[85vh] flex flex-col overflow-hidden animate-slideUp shadow-2xl ${
            theme === 'dark' ? 'bg-[#181818] text-white border-t border-neutral-800' : 'bg-white text-slate-900'
          }`}>
            {/* Drag Handle */}
            <div className={`w-12 h-1.5 rounded-full mx-auto my-3 shrink-0 ${
              theme === 'dark' ? 'bg-neutral-700' : 'bg-neutral-200'
            }`}></div>
            
            {/* Header */}
            <div className={`px-4 pb-3 border-b flex justify-between items-center shrink-0 text-left ${
              theme === 'dark' ? 'border-neutral-800' : 'border-slate-100'
            }`}>
              <div>
                <h3 className={`font-bold text-sm ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                  Arrange Dispatch Delivery
                </h3>
                <p className={`text-[10px] font-mono mt-0.5 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  Order Ref: {deliveryArrangingOrder.id}
                </p>
              </div>
              <button
                onClick={() => {
                  setDeliveryArrangingOrder(null);
                  setCopiedAgentPhone(null);
                  setAgentSearchQuery('');
                }}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold cursor-pointer transition-colors ${
                  theme === 'dark' 
                    ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300' 
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content list */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-left">
              <div className={`rounded-xl p-3.5 space-y-2 border transition-all ${
                theme === 'dark'
                  ? 'bg-orange-950/20 border-orange-900/40 text-neutral-200'
                  : 'bg-orange-50/70 border-orange-200/80 text-slate-800'
              }`}>
                <div className="flex items-start gap-2 text-xs">
                  <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <h5 className={`font-bold text-xs ${theme === 'dark' ? 'text-orange-400' : 'text-[#FF6B00]'}`}>
                      Buyer Delivery Details
                    </h5>
                    <p className={`font-bold text-xs ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                      {deliveryArrangingOrder.buyerName || 'Kofi Mensah'}
                    </p>
                    <p className={`font-mono text-[11px] ${theme === 'dark' ? 'text-neutral-300' : 'text-slate-700'}`}>
                      {deliveryArrangingOrder.buyerPhone || '+234 803 123 4567'}
                    </p>
                    <p className={`text-xs leading-relaxed ${theme === 'dark' ? 'text-neutral-300' : 'text-slate-600'}`}>
                      {deliveryArrangingOrder.address}
                    </p>
                  </div>
                </div>
              </div>

              {/* Package Content & Variants for Dispatch */}
              <div className="space-y-1.5">
                <span className={`text-[10px] font-black uppercase tracking-widest block ${
                  theme === 'dark' ? 'text-neutral-400' : 'text-slate-500'
                }`}>
                  Package Items
                </span>
                {deliveryArrangingOrder.products.map((item, idx) => (
                  <div 
                    key={idx} 
                    className={`p-2.5 rounded-xl border flex gap-2.5 items-center transition-all ${
                      theme === 'dark' 
                        ? 'bg-neutral-900/80 border-neutral-800' 
                        : 'bg-slate-50/80 border-slate-200/80'
                    }`}
                  >
                    <img 
                      src={resolveProductImageUrl(item.product.image) || getProductFallbackImage(item.product.category, item.product.name)} 
                      alt={item.product.name} 
                      className={`w-9 h-9 object-cover rounded-lg shrink-0 border bg-neutral-100 dark:bg-neutral-800 ${
                        theme === 'dark' ? 'border-neutral-700' : 'border-slate-200'
                      }`} 
                      onError={(e) => {
                        const target = e.currentTarget;
                        const fallback = getProductFallbackImage(item.product.category, item.product.name);
                        if (target.src !== fallback) {
                          target.src = fallback;
                        }
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <h6 className={`text-xs font-bold truncate ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                        {item.product.name}
                      </h6>
                      <div className="mt-0.5">
                        <VariantBadges 
                          selectedSize={item.selectedSize}
                          selectedColor={item.selectedColor}
                          selectedVariants={item.selectedVariants}
                          size="xs"
                        />
                      </div>
                      <span className={`text-[10px] font-bold block mt-0.5 ${
                        theme === 'dark' ? 'text-neutral-400' : 'text-slate-500'
                      }`}>
                        Qty: {item.quantity}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-black uppercase tracking-widest block ${
                    theme === 'dark' ? 'text-neutral-400' : 'text-slate-500'
                  }`}>
                    Available Street Couriers
                  </span>
                </div>

                {/* Delivery Agent Search Bar */}
                <div className="relative mb-3">
                  <input
                    type="text"
                    value={agentSearchQuery}
                    onChange={(e) => setAgentSearchQuery(e.target.value)}
                    placeholder="Search delivery agents"
                    className={`w-full rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#FF6B00]/30 focus:border-[#FF6B00] transition-all border ${
                      theme === 'dark'
                        ? 'bg-neutral-900 border-neutral-800 text-white placeholder-neutral-500'
                        : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                    }`}
                  />
                  {agentSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setAgentSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 text-xs font-bold cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  {(() => {
                    const rawAgents = deliveryAgents && deliveryAgents.length > 0 ? deliveryAgents : DELIVERY_AGENTS;
                    // Filter active or approved agents if status exists
                    const activeAgents = rawAgents.filter((a: any) => !a.status || a.status === 'approved' || a.status === 'active');
                    const agentsCopy = activeAgents.length > 0 ? activeAgents : rawAgents;

                    const query = agentSearchQuery.trim().toLowerCase();
                    const matchingAgents = query
                      ? agentsCopy.filter((agent: any) => {
                          const nameMatch = (agent.name || '').toLowerCase().includes(query);
                          const locMatch = (agent.location || agent.assignedMarket || '').toLowerCase().includes(query);
                          return nameMatch || locMatch;
                        })
                      : agentsCopy;

                    if (matchingAgents.length === 0) {
                      return (
                        <div className={`p-6 text-center text-xs rounded-xl border ${
                          theme === 'dark' 
                            ? 'bg-neutral-900/60 border-neutral-800 text-neutral-400' 
                            : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}>
                          No delivery agents found matching "{agentSearchQuery}".
                        </div>
                      );
                    }

                    const sortedAgents = [...matchingAgents].sort((a, b) => {
                      const getScore = (agent: any) => {
                        let score = 0;
                        const agentLoc = (agent.location || agent.assignedMarket || '').toLowerCase();
                        
                        (deliveryArrangingOrder.products || []).forEach(item => {
                          if (!item || !item.product) return;
                          const mName = item.product.marketName?.toLowerCase() || '';
                          const parts = mName.split(',').map((s: string) => s.trim());
                          const marketPrefix = parts[0] || 'nonexistent';
                          const marketSuffix = parts[1] || 'nonexistent';
                          
                          // Same market location (highest priority)
                          if (marketPrefix && agentLoc.includes(marketPrefix)) {
                            score += 100;
                          }
                          
                          // Same state
                          if (marketSuffix !== 'nonexistent' && agentLoc.includes(marketSuffix)) {
                            score += 30;
                          }
                          
                          // Same city
                          ['lagos', 'abuja', 'kano', 'kumasi', 'aba', 'benin', 'port harcourt'].forEach(city => {
                            if (agentLoc.includes(city) && mName.includes(city)) {
                              score += 20;
                            }
                          });
                        });
                        
                        // Also match against Buyer's Address
                        const dest = (deliveryArrangingOrder.address || '').toLowerCase();
                        const destParts = dest.split(',').map((s: string) => s.trim());
                        destParts.forEach(part => {
                          if (part && agentLoc.includes(part)) {
                            score += 10;
                          }
                        });
                        
                        return score;
                      };
                      
                      return getScore(b) - getScore(a);
                    });

                    return sortedAgents.map((agent: any) => {
                      const agentLocStr = agent.location || agent.assignedMarket || 'Local Courier';
                      const agentLocLower = agentLocStr.toLowerCase();
                      const agentVehicleStr = agent.vehicle || agent.vehicleType || 'Motorcycle';
                      let isSameMarket = false;
                      let isSameState = false;
                      
                      (deliveryArrangingOrder.products || []).forEach(item => {
                        if (!item || !item.product) return;
                        const mName = item.product.marketName?.toLowerCase() || '';
                        const parts = mName.split(',').map((s: string) => s.trim());
                        const marketPrefix = parts[0] || 'nonexistent';
                        const marketSuffix = parts[1] || 'nonexistent';
                        
                        if (marketPrefix && agentLocLower.includes(marketPrefix)) {
                          isSameMarket = true;
                        }
                        if (marketSuffix !== 'nonexistent' && agentLocLower.includes(marketSuffix)) {
                          isSameState = true;
                        }
                      });
                      
                      const destLower = (deliveryArrangingOrder.address || '').toLowerCase();
                      if (['lagos', 'abuja', 'kano', 'kumasi', 'aba', 'benin', 'port harcourt'].some(city => 
                        agentLocLower.includes(city) && destLower.includes(city)
                      )) {
                        isSameState = true;
                      }

                      return (
                        <div 
                          key={agent.id || agent.phone || agent.name} 
                          className={`p-3.5 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
                            isSameMarket 
                              ? theme === 'dark'
                                ? 'bg-emerald-950/20 border-emerald-800/40'
                                : 'bg-emerald-50/70 border-emerald-200'
                              : isSameState 
                                ? theme === 'dark'
                                  ? 'bg-orange-950/20 border-orange-900/40'
                                  : 'bg-orange-50/70 border-orange-200'
                                : theme === 'dark'
                                  ? 'bg-neutral-900/70 border-neutral-800'
                                  : 'bg-white border-slate-200/90 shadow-2xs'
                          }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h5 className={`font-bold text-xs ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                                  {agent.name}
                                </h5>
                                {isSameMarket && (
                                  <span className="bg-emerald-600 text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded uppercase tracking-wider">
                                    Same Market (Nearby)
                                  </span>
                                )}
                                {!isSameMarket && isSameState && (
                                  <span className="bg-[#FF6B00] text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded uppercase tracking-wider">
                                    Same State
                                  </span>
                                )}
                              </div>
                              <p className={`text-[10px] mt-0.5 flex items-center gap-1 ${
                                theme === 'dark' ? 'text-neutral-400' : 'text-slate-500'
                              }`}>
                                <MapPin className="w-3 h-3 text-[#FF6B00] shrink-0" />
                                {agentLocStr}
                              </p>
                              {agentVehicleStr && (
                                <p className={`text-[9px] mt-0.5 ${
                                  theme === 'dark' ? 'text-neutral-400' : 'text-slate-500'
                                }`}>
                                  Transport Method: <strong className={theme === 'dark' ? 'text-neutral-200' : 'text-slate-700'}>{agentVehicleStr}</strong>
                                </p>
                              )}
                            </div>
                            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md shrink-0 capitalize ${
                              theme === 'dark' ? 'bg-neutral-800 text-neutral-300' : 'bg-slate-100 text-slate-700'
                            }`}>
                              {agent.status || 'Active'}
                            </span>
                          </div>
                          
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (agent.phone) {
                                  copyToClipboard(agent.phone);
                                  setCopiedAgentPhone(agent.phone);
                                }
                                if (onShowToast) {
                                  onShowToast(`Phone number for ${agent.name} copied!`);
                                }
                                setTimeout(() => setCopiedAgentPhone(null), 2000);
                              }}
                              className={`flex-1 h-9 border rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-all cursor-pointer ${
                                theme === 'dark' 
                                  ? 'border-neutral-700 bg-neutral-800/80 hover:bg-neutral-750 text-neutral-200' 
                                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                              }`}
                            >
                              <Copy className="w-3.5 h-3.5 text-neutral-400" />
                              {copiedAgentPhone === agent.phone ? 'Copied!' : 'Copy Number'}
                            </button>
                          
                            <button
                              type="button"
                              id={`agent-message-btn-${agent.id || agent.phone || agent.name}`}
                              onClick={() => {
                                if (onOpenChat) {
                                  onOpenChat({
                                    id: agent.id || `agent-${agent.phone}`,
                                    name: agent.name,
                                    role: 'agent',
                                    badge: 'Delivery Partner',
                                    verified: true,
                                    phone: agent.phone,
                                    location: agent.location || agent.assignedMarket,
                                    vehicle: agent.vehicle || agent.vehicleType || 'Motorcycle',
                                    avatar: agent.selfieUrl || agent.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
                                    joinedDate: agent.joinedDate || 'Verified Partner'
                                  }, null);
                                } else if (onShowToast) {
                                  onShowToast(`Opening message with ${agent.name}...`);
                                }
                              }}
                              className="flex-1 h-9 bg-[#FF6B00] hover:bg-orange-600 active:scale-[0.98] rounded-lg text-[10px] font-black uppercase tracking-wider text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              Message
                            </button>
                          </div>
                        </div>
                      );
                    })
                  })()}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className={`p-3.5 border-t shrink-0 ${
              theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-slate-50 border-slate-100'
            }`}>
              <button
                type="button"
                onClick={() => {
                  if (onUpdateOrderStatus) {
                    onUpdateOrderStatus(deliveryArrangingOrder.id, 'processing');
                  }
                  if (onShowToast) {
                    onShowToast("Delivery rider coordinator notified. Courier dispatch on the way!");
                  }
                  setDeliveryArrangingOrder(null);
                  setOrderFilter('processing');
                  setAgentSearchQuery('');
                }}
                className="w-full h-11 bg-[#FF6B00] hover:bg-orange-600 active:scale-[0.98] text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer flex items-center justify-center gap-1.5"
              >
                Confirm Dispatch
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upgrade to Premium Seller Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn text-left">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl border border-neutral-100 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 bg-amber-500/10 rounded-full blur-xl"></div>
            
            <button
              onClick={() => setShowUpgradeModal(false)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 w-7 h-7 rounded-full bg-neutral-50 hover:bg-neutral-100 flex items-center justify-center transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            <div className="text-center space-y-1.5 pt-1">
              <div className="w-10 h-10 bg-amber-50 rounded-full flex items-center justify-center mx-auto text-amber-500">
                <Star className="w-5 h-5 fill-amber-500" />
              </div>
              <h2 className="font-display font-black text-base text-black">Upgrade to Plus</h2>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Get up to 50 listings, respond to Buyer Product Requests and see advanced sales analytics.
              </p>
            </div>

            <div className="bg-neutral-50 rounded-xl p-3 space-y-1.5 border border-neutral-100 text-left">
              <h3 className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Benefits:</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {PREMIUM_SELLER_BENEFITS.map((benefit, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <CheckCircle className="w-3 h-3 text-amber-500 shrink-0" />
                    <span className="text-[11px] font-bold text-neutral-700">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-neutral-100 pt-3 flex justify-between items-center text-xs">
              <div>
                <span className="text-[9.5px] text-neutral-400 block font-bold uppercase">Upgrade Fee</span>
                <span className="text-sm font-black text-black font-display">{currencySymbol}{premiumSellerFee.toLocaleString()}</span>
              </div>
              <div className="text-right">
                <span className="text-[9.5px] text-neutral-400 block font-bold uppercase">Wallet Balance</span>
                <span className={`text-sm font-black font-display ${walletBalance >= premiumSellerFee ? 'text-green-600' : 'text-red-500'}`}>
                  {currencySymbol}{walletBalance.toLocaleString()}
                </span>
              </div>
            </div>

            {!isWalletActive ? (
              <div className="space-y-2.5 pt-1">
                <div className="text-left py-0.5">
                  <span className="text-[10px] text-amber-600 font-bold block">Wallet Activation Required</span>
                  <p className="text-[9.5px] text-amber-600/90 mt-0.5 leading-relaxed">
                    Marketplaza Wallet activation is required before paying the merchant store subscription.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowUpgradeModal(false);
                    onActivateWallet?.();
                  }}
                  className="w-full bg-[#FF6B00] hover:bg-orange-600 text-white h-9.5 rounded-xl font-bold text-xs cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1 shadow-sm"
                >
                  Create your Marketplaza Wallet →
                </button>
              </div>
            ) : walletBalance >= premiumSellerFee ? (
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowUpgradeModal(false)}
                  disabled={isProcessing}
                  className="flex-1 bg-neutral-100 hover:bg-neutral-200 disabled:opacity-50 text-neutral-700 h-9.5 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-95 flex items-center justify-center"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => setShowPremiumPrompt({ type: 'upgrade', action: 'direct' })}
                  disabled={isProcessing}
                  className="flex-1 bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white h-9.5 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-1 shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5 fill-white text-amber-400" />
                  {isProcessing ? 'Processing...' : `Pay ${currencySymbol}${premiumSellerFee.toLocaleString()}`}
                </button>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                <div className="text-left py-0.5">
                  <span className="text-[10px] text-red-600 font-bold block">Insufficient Wallet Balance</span>
                  <p className="text-[9.5px] text-red-500 mt-0.5 leading-relaxed">
                    You need to fund an additional {currencySymbol}{(premiumSellerFee - walletBalance).toLocaleString()} to upgrade.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowUpgradeModal(false)}
                    disabled={isProcessing}
                    className="bg-neutral-100 hover:bg-neutral-200 disabled:opacity-50 text-neutral-700 px-3.5 h-9.5 rounded-xl font-bold text-xs cursor-pointer active:scale-95 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUpgradeModal(false);
                      onNavigateToWallet?.();
                    }}
                    disabled={isProcessing}
                    className="flex-1 h-9.5 bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white rounded-xl font-bold text-xs cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-1 shadow-sm"
                  >
                    <Sparkles className="w-3.5 h-3.5 fill-white text-amber-400" />
                    {isProcessing ? 'Processing...' : `Fund & Pay ${currencySymbol}${premiumSellerFee.toLocaleString()}`}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Product Details Modal */}
      {selectedEditProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-fadeIn text-left overflow-y-auto">
          <div className={`rounded-3xl max-w-lg w-full p-5 sm:p-6 my-6 shadow-2xl border relative max-h-[90vh] overflow-y-auto space-y-5 ${
            theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-slate-100 text-slate-900'
          }`}>
            <button
              type="button"
              onClick={() => setSelectedEditProduct(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-white w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 flex items-center justify-center transition-all cursor-pointer z-10"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-slate-400 dark:text-neutral-500 uppercase tracking-wider block">
                Listing Management
              </span>
              <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">Edit Listing Details</h2>
              <p className="text-xs text-slate-500 dark:text-neutral-400 truncate">
                Update configuration for "{selectedEditProduct.name}"
              </p>
            </div>

            {/* Segmented 3-Tab Navigator */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-neutral-900 rounded-xl">
              <button
                type="button"
                onClick={() => setEditModalTab('basics')}
                className={`py-2 px-2 rounded-lg text-xs font-semibold text-center transition-all cursor-pointer ${
                  editModalTab === 'basics'
                    ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200'
                }`}
              >
                1. Details & Price
              </button>
              <button
                type="button"
                onClick={() => setEditModalTab('media')}
                className={`py-2 px-2 rounded-lg text-xs font-semibold text-center transition-all cursor-pointer ${
                  editModalTab === 'media'
                    ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200'
                }`}
              >
                2. Media
              </button>
              <button
                type="button"
                onClick={() => setEditModalTab('logistics')}
                className={`py-2 px-2 rounded-lg text-xs font-semibold text-center transition-all cursor-pointer ${
                  editModalTab === 'logistics'
                    ? 'bg-white dark:bg-neutral-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-neutral-400 hover:text-slate-800 dark:hover:text-neutral-200'
                }`}
              >
                3. Logistics
              </button>
            </div>

            <form onSubmit={handleSaveEditProduct} className="space-y-4">
              {/* TAB 1: DETAILS & PRICE */}
              {editModalTab === 'basics' && (
                <div className="space-y-4 animate-fadeIn">
                  {/* Product Title */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                      Product Title <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="text" 
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="e.g. Royal Ankara Fabric" 
                      className={`w-full px-3.5 py-2.5 border rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all ${
                        theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                      required
                    />
                  </div>

                  {/* Category Selection */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                      Category <span className="text-red-500">*</span>
                    </label>
                    <select 
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className={`w-full px-3.5 py-2.5 border rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all cursor-pointer ${
                        theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                      required
                    >
                      <option value="">Select Category</option>
                      {PAN_AFRICAN_DEPARTMENTS.map(dept => (
                        <optgroup key={dept.id} label={dept.name}>
                          {dept.categories.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </optgroup>
                      ))}
                      {categoriesList.filter(c => !PAN_AFRICAN_DEPARTMENTS.some(d => d.categories.includes(c))).map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>

                    {editCategory === 'Other' && (
                      <div className="pt-1.5 space-y-1 animate-fadeIn">
                        <label className="text-[11px] font-semibold text-slate-600 dark:text-neutral-400 block">
                          Specify Custom Category <span className="text-red-500">*</span>
                        </label>
                        <input 
                          type="text" 
                          value={editCustomCategory}
                          onChange={(e) => setEditCustomCategory(e.target.value)}
                          placeholder="e.g. Handmade Crafts, Solar Accessories"
                          maxLength={50}
                          className={`w-full px-3.5 py-2 border rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all ${
                            theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white placeholder-neutral-500' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                          }`}
                        />
                      </div>
                    )}
                  </div>

                  {/* Product Condition */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                      Product Condition <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(['New', 'Used - Like New', 'Used - Good', 'Refurbished'] as const).map((cond) => {
                        const isSelected = editCondition === cond;
                        return (
                          <button
                            key={cond}
                            type="button"
                            onClick={() => setEditCondition(cond)}
                            className={`py-2 px-1 rounded-xl text-xs font-semibold border transition-all text-center cursor-pointer ${
                              isSelected 
                                ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-xs' 
                                : theme === 'dark'
                                  ? 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:border-neutral-600'
                                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            {cond}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Price, Stock Quantity & Unit of Measure */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                        Price (₦) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#FF6B00]">₦</span>
                        <input 
                          type="number" 
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          placeholder="15000" 
                          className={`w-full pl-7 pr-3.5 py-2.5 border rounded-xl text-xs font-bold focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all ${
                            theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                          required
                        />
                      </div>

                      {/* Edit Promotional Discount */}
                      <div className="pt-1.5 space-y-1">
                        <label className="flex items-center gap-1.5 cursor-pointer select-none">
                          <input 
                            type="checkbox"
                            checked={editHasDiscount}
                            onChange={(e) => {
                              setEditHasDiscount(e.target.checked);
                              if (!e.target.checked) setEditOriginalPrice('');
                            }}
                            className="w-3.5 h-3.5 rounded text-[#FF6B00] focus:ring-[#FF6B00]"
                          />
                          <span className="text-[11px] font-semibold text-slate-600 dark:text-neutral-400">
                            Promotional Discount
                          </span>
                        </label>
                        {editHasDiscount && (
                          <div className="space-y-1">
                            <input 
                              type="number"
                              min="1"
                              step="any"
                              value={editOriginalPrice}
                              onChange={(e) => setEditOriginalPrice(e.target.value)}
                              placeholder="Original price (before discount)"
                              className={`w-full px-2.5 py-1.5 border rounded-lg text-xs font-bold focus:ring-[#FF6B00] ${
                                theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                              }`}
                            />
                            {Number(editOriginalPrice) > Number(editPrice) && Number(editPrice) > 0 && (
                              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">
                                {Math.round(((Number(editOriginalPrice) - Number(editPrice)) / Number(editOriginalPrice)) * 100)}% OFF discount badge
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                        Stock Quantity <span className="text-red-500">*</span>
                      </label>
                      <input 
                        type="number" 
                        value={editStock}
                        onChange={(e) => setEditStock(e.target.value)}
                        placeholder="10" 
                        className={`w-full px-3.5 py-2.5 border rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all ${
                          theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                        Unit of Measure <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={editUnitOfMeasure}
                        onChange={(e) => setEditUnitOfMeasure(e.target.value)}
                        className={`w-full px-3 py-2.5 border rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all cursor-pointer ${
                          theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      >
                        <option value="piece">Piece / Item</option>
                        <option value="bag">Bag (e.g. 50kg rice, garri, beans)</option>
                        <option value="kg">Kilogram (kg)</option>
                        <option value="carton">Carton / Box</option>
                        <option value="crate">Crate (e.g. eggs, drinks)</option>
                        <option value="bundle">Bundle / Pack</option>
                        <option value="pair">Pair (e.g. shoes, footwear)</option>
                        <option value="litre">Litre (e.g. palm oil, cooking oil)</option>
                        <option value="yard">Yard / Meter (e.g. lace, fabrics)</option>
                        <option value="set">Set (e.g. cookware, dining, bed)</option>
                        <option value="basket">Basket / Basin (e.g. tomatoes, pepper)</option>
                      </select>
                    </div>
                  </div>

                  {/* Product Description */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                      Product Description <span className="text-red-500">*</span>
                    </label>
                    <textarea 
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      placeholder="Describe your product specs, colors, sizes, condition..."
                      rows={3}
                      className={`w-full px-3.5 py-2.5 border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all leading-relaxed ${
                        theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                      required
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: MEDIA (PHOTOS & VIDEO) */}
              {editModalTab === 'media' && (
                <div className="space-y-4 animate-fadeIn">
                  {/* Product Photos */}
                  <div className="space-y-1">
                    <ImageUploader
                      label="Product Photos"
                      description="Upload images from your device. Click 'Set Cover' on any image to choose your primary cover photo."
                      maxImages={5}
                      images={editImages}
                      coverIndex={editCoverIndex}
                      onSelectCover={(idx) => setEditCoverIndex(idx)}
                      onChange={(imgs) => {
                        setEditImages(imgs);
                        if (editCoverIndex >= imgs.length) setEditCoverIndex(0);
                      }}
                    />
                  </div>

                  {/* Edit Product Video Selector */}
                  <input
                    ref={editVideoInputRef}
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm,video/x-m4v,video/*"
                    className="hidden"
                    onChange={(e) => handleVideoChange(e, true)}
                  />
                  <div className={`border rounded-xl p-3 flex items-center justify-between ${
                    theme === 'dark' ? 'bg-neutral-900/60 border-neutral-800' : 'bg-slate-50/70 border-slate-200'
                  }`}>
                    <div className="flex items-center gap-2.5 text-left">
                      <div className={`p-2 rounded-xl ${
                        theme === 'dark' ? 'bg-neutral-800 text-[#FF6B00]' : 'bg-white text-[#FF6B00] shadow-2xs'
                      }`}>
                        <Video className="w-4 h-4" />
                      </div>
                      <div className="text-left">
                        <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider block">Product Video</span>
                        <span className="text-[10px] text-slate-500 dark:text-neutral-400 font-medium">Upload or update product video clip</span>
                      </div>
                    </div>

                    {editVideo ? (
                      <div className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
                        <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
                        <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold max-w-[100px] truncate" title={editVideoName || 'Uploaded Video'}>
                          {editVideoName || 'Video_Clip.mp4'}
                        </span>
                        <button 
                          type="button" 
                          onClick={() => {
                            setEditVideo('');
                            setEditVideoName('');
                            if (editVideoInputRef.current) editVideoInputRef.current.value = '';
                          }}
                          className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                          title="Remove Video"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => editVideoInputRef.current?.click()}
                        className="text-xs font-semibold bg-[#FF6B00] hover:bg-orange-600 text-white px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-2xs"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: LOCATION & LOGISTICS */}
              {editModalTab === 'logistics' && (
                <div className="space-y-4 animate-fadeIn">
                  {/* Seller Store Type & Location */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-neutral-300">
                      Store Type & Location <span className="text-red-500">*</span>
                    </label>
                    <select 
                      value={editSelectedMarketId}
                      onChange={(e) => setEditSelectedMarketId(e.target.value)}
                      className={`w-full px-3.5 py-2.5 border rounded-xl text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] transition-all cursor-pointer ${
                        theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    >
                      <option value="">Online Vendor / Independent Store (Local LGA / State)</option>
                      <optgroup label="Physical Markets">
                        {markets.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.city || m.location}, {m.state || 'Nigeria'})
                          </option>
                        ))}
                      </optgroup>
                    </select>

                    {/* Attributed State & Market Hub (if Physical Market) */}
                    {editSelectedMarketId && (
                      <div className={`rounded-xl border p-3 space-y-1 text-left ${
                        theme === 'dark' ? 'bg-orange-950/20 border-orange-800/40 text-orange-200' : 'bg-orange-50/60 border-orange-200/80 text-orange-900'
                      }`}>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />
                          <span className="text-xs font-bold">Physical Market Hub</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-neutral-400 leading-tight">
                          Located in <strong>{markets.find(m => m.id === editSelectedMarketId)?.name}</strong> ({markets.find(m => m.id === editSelectedMarketId)?.city || 'Nigeria'}).
                        </p>
                      </div>
                    )}

                    {/* Online Vendor State & LGA Selection */}
                    {!editSelectedMarketId && (
                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-neutral-400 mb-1">State</label>
                          <select 
                            value={editStateName}
                            onChange={(e) => {
                              const newSt = e.target.value;
                              setEditStateName(newSt);
                              const match = availableLocations.find(s => s.state === newSt);
                              if (match && match.lgas.length > 0) {
                                setEditLgaName(match.lgas[0]);
                              } else {
                                setEditLgaName('');
                              }
                            }}
                            className={`w-full px-3 py-2 border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] cursor-pointer ${
                              theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}
                            required={!editSelectedMarketId}
                          >
                            <option value="">Select State</option>
                            {availableLocations.map(s => (
                              <option key={s.state} value={s.state}>{s.state}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-neutral-400 mb-1">LGA</label>
                          <select 
                            value={editLgaName}
                            onChange={(e) => setEditLgaName(e.target.value)}
                            className={`w-full px-3 py-2 border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] cursor-pointer ${
                              theme === 'dark' ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                            }`}
                            required={!editSelectedMarketId}
                          >
                            <option value="">Select LGA</option>
                            {(availableLocations.find(s => s.state === editStateName)?.lgas || []).map(lga => (
                              <option key={lga} value={lga}>{lga}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Allow Resellers */}
                  <div className={`border rounded-2xl p-3.5 space-y-2.5 ${
                    theme === 'dark' ? 'bg-neutral-900/40 border-neutral-800' : 'bg-slate-50/60 border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Allow Resellers</h4>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 leading-tight">
                          Let affiliates promote this listing to expand reach.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditAllowResellers(!editAllowResellers)}
                        className={`w-11 h-6 rounded-full p-0.5 transition-all cursor-pointer shrink-0 ${
                          editAllowResellers ? 'bg-[#FF6B00]' : 'bg-slate-200 dark:bg-neutral-700'
                        }`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full shadow-xs transition-all transform ${
                          editAllowResellers ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>

                    {editAllowResellers && (
                      <div className={`rounded-xl p-3 space-y-2 animate-fadeIn text-left ${
                        theme === 'dark' ? 'bg-neutral-900 border border-neutral-800' : 'bg-white border border-slate-200'
                      }`}>
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-semibold text-slate-700 dark:text-neutral-300">Reseller Commission</span>
                          <span className="font-bold text-[#FF6B00]">
                            {editResellerCommission}% ({currencySymbol}{Math.round(((Number(editPrice) || 0) * Number(editResellerCommission)) / 100).toLocaleString()})
                          </span>
                        </div>
                        <input 
                          type="range" 
                          min="1" 
                          max="50" 
                          value={editResellerCommission}
                          onChange={(e) => setEditResellerCommission(e.target.value)}
                          className="w-full accent-[#FF6B00] cursor-pointer"
                        />
                      </div>
                    )}
                  </div>

                  {/* Include Delivery Fee */}
                  <div className={`border rounded-2xl p-3.5 space-y-2.5 ${
                    theme === 'dark' ? 'bg-neutral-900/40 border-neutral-800' : 'bg-slate-50/60 border-slate-200'
                  }`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">Include Delivery Fee</h4>
                        <p className="text-[11px] text-slate-500 dark:text-neutral-400 mt-0.5 leading-tight">
                          Incorporate estimated shipping into buyer price.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditIncludeDeliveryFee(!editIncludeDeliveryFee)}
                        className={`w-11 h-6 rounded-full p-0.5 transition-all cursor-pointer shrink-0 ${
                          editIncludeDeliveryFee ? 'bg-[#FF6B00]' : 'bg-slate-200 dark:bg-neutral-700'
                        }`}
                      >
                        <div className={`w-5 h-5 bg-white rounded-full shadow-xs transition-all transform ${
                          editIncludeDeliveryFee ? 'translate-x-5' : 'translate-x-0'
                        }`} />
                      </button>
                    </div>

                    {editIncludeDeliveryFee && (
                      <div className={`rounded-xl p-3 space-y-2.5 animate-fadeIn text-left ${
                        theme === 'dark' ? 'bg-neutral-900 border border-neutral-800' : 'bg-white border border-slate-200'
                      }`}>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 dark:text-neutral-400 mb-1">
                            Estimated Delivery Fee (₦) <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">₦</span>
                            <input 
                              type="number" 
                              value={editEstimatedDeliveryFee}
                              onChange={(e) => setEditEstimatedDeliveryFee(e.target.value)}
                              placeholder="2000" 
                              className={`w-full pl-7 pr-3 py-2 border rounded-xl text-xs font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] ${
                                theme === 'dark' ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                              }`}
                              required={editIncludeDeliveryFee}
                            />
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200 dark:border-neutral-800 space-y-1 text-xs">
                          <div className="flex justify-between text-slate-500 dark:text-neutral-400">
                            <span>Base Price:</span>
                            <span className="font-mono">{currencySymbol}{(Number(editPrice) || 0).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-slate-500 dark:text-neutral-400">
                            <span>Delivery:</span>
                            <span className="font-mono">{currencySymbol}{(Number(editEstimatedDeliveryFee) || 0).toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1">
                            <span className="text-[#FF6B00]">Final Buyer Price:</span>
                            <span className="font-mono text-[#FF6B00]">
                              {currencySymbol}{((Number(editPrice) || 0) + (Number(editEstimatedDeliveryFee) || 0)).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Package Size & Weight */}
                  <div className={`border rounded-2xl p-3.5 space-y-2.5 text-left ${
                    theme === 'dark' ? 'bg-neutral-900/40 border-neutral-800' : 'bg-slate-50/60 border-slate-200'
                  }`}>
                    <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-[#FF6B00]" />
                      Package Size & Weight
                    </span>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {[
                        { id: 'small', label: 'Small' },
                        { id: 'medium', label: 'Medium' },
                        { id: 'large', label: 'Large' },
                        { id: 'oversized', label: 'Oversized' }
                      ].map(pkg => (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => setEditPackageSize(pkg.id as any)}
                          className={`p-2 rounded-xl border text-center transition-all cursor-pointer text-xs font-semibold ${
                            editPackageSize === pkg.id 
                              ? 'border-[#FF6B00] bg-[#FF6B00] text-white shadow-xs' 
                              : theme === 'dark'
                                ? 'border-neutral-800 bg-neutral-900 text-neutral-300'
                                : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {pkg.label}
                        </button>
                      ))}
                    </div>

                    <div className="pt-1">
                      <label className="block text-[11px] font-semibold text-slate-500 dark:text-neutral-400 mb-1">
                        Weight (kg) <span className="text-slate-400 dark:text-neutral-500 font-normal">(Optional)</span>
                      </label>
                      <input 
                        type="number"
                        step="0.1"
                        min="0"
                        value={editWeightKg}
                        onChange={(e) => setEditWeightKg(e.target.value)}
                        placeholder="e.g. 2.0"
                        className={`w-full px-3 py-2 border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] ${
                          theme === 'dark' ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Product Variants & Options */}
                  <div className={`border rounded-2xl p-3.5 space-y-2.5 text-left ${
                    theme === 'dark' ? 'bg-neutral-900/40 border-neutral-800' : 'bg-slate-50/60 border-slate-200'
                  }`}>
                    <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                      <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF6B00]" />
                      Product Variants & Options
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 dark:text-neutral-400 mb-1">Sizes (comma-separated)</label>
                        <input 
                          type="text"
                          value={editSizesInput}
                          onChange={(e) => setEditSizesInput(e.target.value)}
                          placeholder="e.g. 42, 43, 44 or S, M, L"
                          className={`w-full px-3 py-2 border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] ${
                            theme === 'dark' ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-500 dark:text-neutral-400 mb-1">Colors (comma-separated)</label>
                        <input 
                          type="text"
                          value={editColorsInput}
                          onChange={(e) => setEditColorsInput(e.target.value)}
                          placeholder="e.g. Black, White, Blue"
                          className={`w-full px-3 py-2 border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] ${
                            theme === 'dark' ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200/60 dark:border-neutral-800">
                      <div className="sm:col-span-1">
                        <label className="block text-[11px] font-semibold text-slate-500 dark:text-neutral-400 mb-1">Custom Option</label>
                        <input 
                          type="text"
                          value={editCustomVariantName}
                          onChange={(e) => setEditCustomVariantName(e.target.value)}
                          placeholder="e.g. Storage"
                          className={`w-full px-3 py-2 border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] ${
                            theme === 'dark' ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-semibold text-slate-500 dark:text-neutral-400 mb-1">Option Values</label>
                        <input 
                          type="text"
                          value={editCustomVariantValues}
                          onChange={(e) => setEditCustomVariantValues(e.target.value)}
                          placeholder="e.g. 128GB, 256GB, 512GB"
                          className={`w-full px-3 py-2 border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-[#FF6B00] ${
                            theme === 'dark' ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons: Cancel & Save Changes */}
              <div className="flex gap-2.5 pt-3 border-t border-slate-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setSelectedEditProduct(null)}
                  className="flex-1 h-10 bg-slate-100 hover:bg-slate-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-slate-700 dark:text-neutral-200 rounded-xl font-semibold text-xs transition-all cursor-pointer active:scale-98"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-10 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl font-semibold text-xs transition-all cursor-pointer active:scale-98 shadow-xs"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Set Exact Stock Modal */}
      {selectedStockProduct && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn text-left">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-3.5 shadow-2xl border border-neutral-100 relative overflow-hidden">
            <button
              onClick={() => setSelectedStockProduct(null)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-600 w-7 h-7 rounded-full bg-neutral-50 hover:bg-neutral-100 flex items-center justify-center transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            <div className="space-y-1">
              <h2 className="font-display font-black text-base text-black">Update Stock Level</h2>
              <p className="text-xs text-neutral-500 leading-normal">
                Set the absolute inventory count for "{selectedStockProduct.name}".
              </p>
            </div>

            <form onSubmit={handleSaveStock} className="space-y-3 pt-1">
              <div>
                <label className="block text-[10.5px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                  Available Units <span className="text-red-500">*</span>
                </label>
                <input 
                  type="number" 
                  value={stockUpdateVal}
                  onChange={(e) => setStockUpdateVal(e.target.value)}
                  placeholder="35" 
                  className="w-full px-3.5 py-2.5 bg-white border border-neutral-200 rounded-xl text-sm font-black focus:outline-none focus:border-[#FF6B00] text-black text-center"
                  required
                  min="0"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedStockProduct(null)}
                  className="flex-1 h-9.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-9.5 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-95 shadow-sm"
                >
                  Update Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BUSINESS VERIFICATION MODAL */}
      {showVerifyModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl text-left border border-neutral-100">
            <div className="flex justify-between items-center border-b pb-2.5">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="font-display font-black text-base text-black">Business Verification</h3>
                  <p className="text-[10.5px] text-neutral-500">Earn your official "Trusted Seller" badge</p>
                </div>
              </div>
              <button 
                onClick={() => setShowVerifyModal(false)}
                className="w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-600 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Rejection Notice Banner if previously rejected */}
            {verificationRequest?.status === 'rejected' && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-extrabold block text-red-900">Previous Application Declined</span>
                  <p className="text-[11px] text-red-700 leading-normal">
                    Reason: {verificationRequest.rejectionReason || 'Please review your store location, photos, and documents.'}
                  </p>
                  <p className="text-[10.5px] text-red-600 font-medium pt-0.5">
                    Update any invalid details or attach clearer photos below and re-submit.
                  </p>
                </div>
              </div>
            )}

            {verifError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium">
                {verifError}
              </div>
            )}

            {/* Address Verification Notice Clause */}
            <div className="p-3 bg-amber-50 border border-amber-200/80 text-amber-900 text-xs rounded-xl flex items-start gap-2 shadow-2xs">
              <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed text-[11px]">
                <span className="font-extrabold text-amber-950">Important Notice: </span>
                We may send Marketplaza authorized agents to this business address to confirm that it really exists.
              </div>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              setVerifError('');
              if (!verifLocation.trim()) {
                setVerifError('Business Location is required.');
                return;
              }
              if (!verifPhone.trim()) {
                setVerifError('Business Phone Number is required.');
                return;
              }
              if (!verifShopPhoto.trim()) {
                setVerifError('Shop/Workspace Photo is required.');
                return;
              }
              if (!verifSelfie.trim()) {
                setVerifError('Representative Selfie is required.');
                return;
              }

              if (onSubmitVerification) {
                onSubmitVerification({
                  businessLocation: verifLocation.trim(),
                  businessPhone: verifPhone.trim(),
                  shopPhotoUrl: verifShopPhoto.trim(),
                  selfieUrl: verifSelfie.trim(),
                  cacCertificateUrl: verifCac.trim() || undefined
                });
              }
              if (onShowToast) {
                onShowToast(verificationRequest?.status === 'rejected' 
                  ? 'Business verification re-submitted to Admin Dashboard for review!'
                  : 'Business verification request submitted to Admin Dashboard for review!'
                );
              }
              setShowVerifyModal(false);
            }} className="space-y-3.5 text-xs">

              {/* 1. Business Location (Required) */}
              <div>
                <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1">
                  Business Location <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text"
                  value={verifLocation}
                  onChange={(e) => setVerifLocation(e.target.value)}
                  placeholder="e.g. Shop 42, Balogun Market, Lagos Island, Lagos"
                  className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-200 rounded-xl font-semibold text-black focus:outline-none focus:border-emerald-600 focus:bg-white"
                  required
                />
                <p className="text-[10.5px] text-amber-800 font-medium mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-amber-600 inline shrink-0" />
                  We may send Marketplaza authorized agents to confirm address.
                </p>
              </div>

              {/* 2. Business Phone Number (Required) */}
              <div>
                <label className="block text-xs font-bold text-neutral-800 uppercase tracking-wider mb-1">
                  Business Phone Number <span className="text-red-500">*</span>
                </label>
                <input 
                  type="tel"
                  value={verifPhone}
                  onChange={(e) => setVerifPhone(e.target.value)}
                  placeholder="e.g. +234 803 123 4567"
                  className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-200 rounded-xl font-semibold text-black focus:outline-none focus:border-emerald-600 focus:bg-white"
                  required
                />
              </div>

              {/* 3. Shop/Workspace Photo (Required) */}
              <div className="space-y-1">
                <ImageUploader
                  label="Shop / Workspace Photo"
                  description="Upload a photo of your shop or market shop from your device."
                  required
                  maxImages={1}
                  images={verifShopPhoto ? [verifShopPhoto] : []}
                  onChange={(imgs) => setVerifShopPhoto(imgs[0] || '')}
                />
              </div>

              {/* 4. Representative Selfie (Required) */}
              <div className="space-y-1">
                <ImageUploader
                  label="Representative Selfie"
                  description="Upload a selfie photo of yourself or store manager."
                  required
                  maxImages={1}
                  images={verifSelfie ? [verifSelfie] : []}
                  onChange={(imgs) => setVerifSelfie(imgs[0] || '')}
                />
              </div>

              {/* 5. CAC Certificate (Optional) */}
              <div className="space-y-1">
                <ImageUploader
                  label="CAC Certificate"
                  description="Upload CAC incorporation document (optional)."
                  maxImages={1}
                  images={verifCac ? [verifCac] : []}
                  onChange={(imgs) => setVerifCac(imgs[0] || '')}
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 pt-1.5">
                <button
                  type="button"
                  onClick={() => setShowVerifyModal(false)}
                  className="flex-1 h-9.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-xl font-bold text-xs transition-all active:scale-95 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-9.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-extrabold text-xs transition-all active:scale-95 shadow-sm cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {verificationRequest?.status === 'rejected' ? 'Re-submit Verification' : 'Submit Verification'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Listing Preview Modal */}
      {showListingPreviewModal && pendingProductPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl border border-neutral-200 overflow-hidden text-left animate-scale-in">
            {/* Modal Header */}
            <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/70">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-100 flex items-center justify-center text-[#FF6B00]">
                  <Eye className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-neutral-900 leading-tight">Product Listing Preview</h3>
                  <p className="text-[11px] text-neutral-500 font-medium">Verify your details before making this item live</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowListingPreviewModal(false)}
                className="w-7 h-7 rounded-lg hover:bg-neutral-200/70 text-neutral-400 hover:text-neutral-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Preview Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* Product Type Banner */}
              <div className="flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider ${
                  pendingProductPreview.isPss
                    ? 'bg-orange-100 text-[#FF6B00] border border-orange-200'
                    : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                }`}>
                  {pendingProductPreview.isPss ? 'Pay Small Small (PSS)' : 'Regular Listing'}
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" /> Protected Listing
                </span>
              </div>

              {/* Images Carousel / Preview */}
              {(() => {
                const previewImgs = (pendingProductPreview.images && pendingProductPreview.images.length > 0)
                  ? pendingProductPreview.images
                  : (pendingProductPreview.image ? [pendingProductPreview.image] : []);
                const currentImg = previewImgs[previewActiveImageIdx] || previewImgs[0];

                return (
                  <div className="space-y-2">
                    <div className="relative aspect-4/3 w-full rounded-xl overflow-hidden bg-neutral-100 border border-neutral-200 flex items-center justify-center">
                      {currentImg ? (
                        <img
                          src={resolveProductImageUrl(currentImg) || getProductFallbackImage(pendingProductPreview.category, pendingProductPreview.name)}
                          alt={pendingProductPreview.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.currentTarget;
                            const fallback = getProductFallbackImage(pendingProductPreview.category, pendingProductPreview.name);
                            if (target.src !== fallback) {
                              target.src = fallback;
                            }
                          }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-neutral-400">
                          <ImageIcon className="w-10 h-10 stroke-1" />
                          <span className="text-xs mt-1">No image provided</span>
                        </div>
                      )}
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-black/60 text-white backdrop-blur-xs">
                          {pendingProductPreview.condition || 'New'}
                        </span>
                        {pendingProductPreview.stock !== undefined && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-emerald-700/80 text-white backdrop-blur-xs">
                            {pendingProductPreview.stock} {pendingProductPreview.unitOfMeasure ? (pendingProductPreview.unitOfMeasure === 'kg' || pendingProductPreview.unitOfMeasure === 'litre' ? pendingProductPreview.unitOfMeasure : (pendingProductPreview.stock === 1 ? pendingProductPreview.unitOfMeasure : pendingProductPreview.unitOfMeasure + 's')) : 'in stock'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Thumbnails */}
                    {previewImgs.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto pb-1">
                        {previewImgs.map((img, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setPreviewActiveImageIdx(idx)}
                            className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                              previewActiveImageIdx === idx
                                ? 'border-[#FF6B00] shadow-xs'
                                : 'border-neutral-200 opacity-70 hover:opacity-100'
                            }`}
                          >
                            <img src={img} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Title, Category & Location */}
              <div>
                <h4 className="text-base font-extrabold text-neutral-900 leading-snug">
                  {pendingProductPreview.name || 'Untitled Product'}
                </h4>
                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-neutral-500 font-medium">
                  {pendingProductPreview.category && (
                    <span className="px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 text-[11px] font-bold">
                      {pendingProductPreview.category}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-[11px]">
                    <MapPin className="w-3 h-3 text-[#FF6B00]" />
                    {pendingProductPreview.marketName 
                      ? pendingProductPreview.marketName 
                      : (pendingProductPreview.lga && pendingProductPreview.state 
                          ? `${pendingProductPreview.lga}, ${pendingProductPreview.state}` 
                          : (pendingProductPreview.state || 'Independent / Street Seller'))}
                  </span>
                </div>
              </div>

              {/* Price & PSS Breakdown */}
              <div className="bg-neutral-50 rounded-xl p-3 border border-neutral-200/80 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                    {pendingProductPreview.isPss ? 'Full Product Price' : 'Listing Price'}
                  </span>
                  <span className="text-lg font-black text-[#FF6B00]">
                    ₦{(pendingProductPreview.pssPrice || pendingProductPreview.price || 0).toLocaleString()}
                  </span>
                </div>

                {pendingProductPreview.isPss && (
                  <div className="pt-2 border-t border-neutral-200/60 space-y-1.5">
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div className="bg-white p-2 rounded-lg border border-neutral-200/70">
                        <span className="block text-[9px] font-bold text-neutral-400 uppercase">Min Deposit</span>
                        <span className="text-xs font-black text-neutral-900">
                          ₦{Math.round(((pendingProductPreview.pssPrice || pendingProductPreview.price) * (pendingProductPreview.pssDepositPercent || 10)) / 100).toLocaleString()}
                          <span className="text-[10px] text-neutral-500 font-medium"> ({pendingProductPreview.pssDepositPercent || 10}%)</span>
                        </span>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-neutral-200/70">
                        <span className="block text-[9px] font-bold text-neutral-400 uppercase">Period</span>
                        <span className="text-xs font-black text-neutral-900">
                          {pendingProductPreview.pssPaymentPeriodDays || 30} Days
                        </span>
                      </div>
                      <div className="bg-white p-2 rounded-lg border border-neutral-200/70">
                        <span className="block text-[9px] font-bold text-neutral-400 uppercase">Frequency</span>
                        <span className="text-xs font-black text-[#FF6B00] capitalize">
                          {pendingProductPreview.pssInstallmentFrequency || 'daily'}
                        </span>
                      </div>
                    </div>
                    {pendingProductPreview.dailyRateText && (
                      <div className="text-[11px] text-center font-bold text-neutral-600 bg-orange-50/70 py-1 rounded-md border border-orange-100">
                        Estimated Installment: <span className="text-[#FF6B00] font-extrabold">{pendingProductPreview.dailyRateText}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Additional Features Chips */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {pendingProductPreview.includeDeliveryFee && pendingProductPreview.estimatedDeliveryFee ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                      <Truck className="w-3 h-3" /> Delivery Included (₦{(pendingProductPreview.estimatedDeliveryFee ?? 0).toLocaleString()})
                    </span>
                  ) : null}
                  {pendingProductPreview.allowResellers && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                      Resellers Allowed ({pendingProductPreview.resellerCommission || 10}% Comm.)
                    </span>
                  )}
                </div>
              </div>

              {/* Variants (Sizes, Colors, Custom Variants) if any */}
              {((pendingProductPreview.sizes && pendingProductPreview.sizes.length > 0) ||
                (pendingProductPreview.colors && pendingProductPreview.colors.length > 0) ||
                (pendingProductPreview.variants && pendingProductPreview.variants.length > 0)) && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-neutral-700 uppercase tracking-wider block">Available Options</span>
                  <div className="flex flex-wrap gap-1.5">
                    {pendingProductPreview.sizes?.map(size => (
                      <span key={size} className="px-2 py-0.5 text-[11px] font-bold bg-neutral-100 text-neutral-700 rounded-md border border-neutral-200">
                        Size: {size}
                      </span>
                    ))}
                    {pendingProductPreview.colors?.map(col => (
                      <span key={col} className="px-2 py-0.5 text-[11px] font-bold bg-neutral-100 text-neutral-700 rounded-md border border-neutral-200">
                        Color: {col}
                      </span>
                    ))}
                    {pendingProductPreview.variants?.map(v => (
                      <span key={v.name} className="px-2 py-0.5 text-[11px] font-bold bg-neutral-100 text-neutral-700 rounded-md border border-neutral-200">
                        {v.name}: {v.values.join(', ')}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Product Description */}
              <div className="space-y-1">
                <span className="text-[11px] font-bold text-neutral-700 uppercase tracking-wider block">Description</span>
                <p className="text-xs text-neutral-600 font-normal leading-relaxed whitespace-pre-wrap bg-neutral-50/50 p-2.5 rounded-xl border border-neutral-100">
                  {pendingProductPreview.description || 'No description provided.'}
                </p>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="px-5 py-3 border-t border-neutral-100 bg-neutral-50/50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowListingPreviewModal(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-neutral-700 bg-white border border-neutral-200 hover:bg-neutral-100 transition-all cursor-pointer"
              >
                Back to Edit
              </button>
              <button
                type="button"
                onClick={executePublishListing}
                className="flex-1 max-w-[260px] py-2.5 px-4 rounded-xl text-xs font-extrabold uppercase tracking-wider text-white bg-[#FF6B00] hover:bg-orange-600 active:scale-[0.98] shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 fill-white text-[#FF6B00]" />
                <span>Confirm & Publish Now</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {renderSubscriptionModals()}

    </div>
  );
}

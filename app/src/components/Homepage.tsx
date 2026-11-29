import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { SafeSection } from './SafeSection';
import { motion } from 'motion/react';
import { 
  Search, Mic, Camera, Menu, Bell, Heart, Share2, Repeat, 
  MapPin, CheckCircle, Flame, Grid, Smartphone, LayoutList,
  AlertCircle, Sparkles, X, Volume2, MessageCircle, Bookmark,
  ShieldCheck, Check, Star, Tag, Trophy, CreditCard, Layers,
  LayoutGrid, ShoppingBasket, Apple, Shirt, Watch, Laptop,
  Headphones, Utensils, Fan, Armchair, Hammer, BookOpen,
  Wrench, Sprout, Car, Package, Scissors, Smartphone as PhoneIcon,
  Tv, Zap, HeartPulse, Dumbbell, Baby, ArrowUpDown, ChevronDown, ShoppingBag, ShoppingCart, ArrowLeft, Store, ArrowRight, MessageSquare, Play, SlidersHorizontal
} from 'lucide-react';
import { Product, ProductReview, BillboardCampaign, SponsoredProductCampaign, Market } from '../types';
import { getProductLocationDisplay } from '../data/locations';
import { ProductCarouselMedia } from './ProductCarouselMedia';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { TikTokFollowButton } from './TikTokFollowButton';
import { TikTokPullToRefreshLoader } from './TikTokPullToRefreshLoader';
import { Billboard } from './Billboard';
import { TopEarnersTab } from './TopEarnersTab';
import { PssDiscoveryTab } from './PssDiscoveryTab';
import { MarketStoriesBar } from './MarketStoriesBar';
import { TinderProductDeck } from './TinderProductDeck';
import { CommunityPssGroup, UserPssPlan } from '../types';
import api from '../services/apiClient';
import { initFlagsmithExperiment, getTaxonomyExperimentVariant, getEscrowBadgeVariant, trackExperimentEvent } from '../services/flagsmithService';
import { PAN_AFRICAN_DEPARTMENTS } from '../data/taxonomy';
import { 
  recordProductInteraction, 
  recordSearchQueryInteraction,
  getUserAffinityProfile, 
  sortProductsWithPersonalization, 
  UserAffinityProfile, 
  InteractionType 
} from '../utils/personalization';
import { getProductFallbackImage, resolveProductImageUrl } from '../utils/imageUrl';
import { copyToClipboard } from '../utils/clipboard';
import { LocationFilterModal } from './LocationFilterModal';
import { getProductState, normalizeStateName } from '../utils/deliveryAndEscrow';
import { matchesProductCategory } from '../utils/marketplaceBugRules';
// @ts-ignore
import shieldLogoImg from '../assets/images/marketplaza_shield_logo_1784906190524.jpg';

interface HomepageProps {
  products: Product[];
  markets?: Market[];
  isLoadingListings?: boolean;
  savedProductIds: string[];
  toggleSaveProduct: (id: string) => void;
  onSelectProduct: (p: Product) => void;
  onOpenNotifications: () => void;
  onTriggerCheckout: (p: Product) => void;
  onAddToCart?: (p: Product) => void;
  onOpenCart?: () => void;
  cartCount?: number;
  onTriggerResell: (p: Product) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  selectedState?: string;
  setSelectedState?: (state: string) => void;
  selectedCity?: string;
  setSelectedCity?: (city: string) => void;
  categories: string[];
  currencySymbol: string;
  unreadNotificationsCount: number;
  onCopyLink?: (msg: string) => void;
  feedMode: 'grid' | 'tiktok' | 'tinder' | 'top_earners' | 'pss';
  setFeedMode: (mode: 'grid' | 'tiktok' | 'tinder' | 'top_earners' | 'pss') => void;
  theme?: 'light' | 'dark';
  isGuest?: boolean;
  onRedirectToLogin?: () => void;
  reviews?: ProductReview[];
  billboardCampaigns?: BillboardCampaign[];
  onOpenCreateBillboardAd?: () => void;
  onRecordBillboardImpression?: (id: string) => void;
  onRecordBillboardClick?: (id: string) => void;
  billboardRotationIntervalSeconds?: number;
  billboardMaxActiveAds?: number;
  sponsoredCampaigns?: SponsoredProductCampaign[];
  onRecordSponsoredClick?: (productId: string, campaignId?: string) => void;
  currentUser?: {
    name?: string;
    id?: string;
    email?: string;
    marketplazaId?: string;
    isGuest?: boolean;
  } | null;
  totalEarned?: number;
  onOpenShare?: (p: Product) => void;
  homeClickTimestamp?: number;
  onViewUserProfile?: (user: { id?: string; name: string; avatar?: string; marketplazaId?: string; isVerified?: boolean; sellerRole?: string }) => void;
  isFollowingSeller?: (sellerName: string) => boolean;
  onToggleFollowSeller?: (sellerName: string, sellerId?: string) => void;
  onTriggerPss?: (product: Product) => void;
  onOpenCommunityGroup?: (group: CommunityPssGroup) => void;
  onOpenPssPlansDashboard?: () => void;
  userPssPlans?: UserPssPlan[];
  communityPssGroups?: CommunityPssGroup[];
  onNavigateToRequests?: () => void;
  onOpenMessages?: () => void;
  unreadMessagesCount?: number;
  onOpenSell?: () => void;
  onOpenSideMenu?: () => void;
}

export type SortOption = 'recommended' | 'price_asc' | 'price_desc' | 'newest';

export const SORT_OPTIONS: { id: SortOption; label: string }[] = [
  { id: 'recommended', label: 'Recommended' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'newest', label: 'Newest First' },
];

// Intuitive modern e-commerce icons for category filters
const getCategoryIcon = (category: string, className = "w-3.5 h-3.5") => {
  const norm = category.toLowerCase().trim();
  switch (norm) {
    case 'all':
      return <LayoutGrid className={className} />;
    case 'fashion':
    case 'clothing':
      return <Shirt className={className} />;
    case 'fabrics & textiles':
    case 'fabrics':
    case 'textiles':
      return <Scissors className={className} />;
    case 'fashion accessories':
    case 'accessories':
      return <Watch className={className} />;
    case 'phones & tablets':
    case 'phones':
      return <Smartphone className={className} />;
    case 'electronics & appliances':
    case 'electronics':
      return <Tv className={className} />;
    case 'phone & tech accessories':
    case 'electronics accessories':
      return <Headphones className={className} />;
    case 'generators, solar & power':
    case 'solar & energy':
    case 'power':
      return <Zap className={className} />;
    case 'groceries & foodstuffs':
    case 'groceries':
    case 'grocery':
      return <ShoppingBasket className={className} />;
    case 'fresh produce & meat':
    case 'fresh food':
    case 'food':
      return <Apple className={className} />;
    case 'beauty, hair & skincare':
    case 'beauty':
      return <Sparkles className={className} />;
    case 'health & wellness':
    case 'health':
      return <HeartPulse className={className} />;
    case 'home, kitchen & dining':
    case 'home & kitchen':
      return <Utensils className={className} />;
    case 'furniture & interior decor':
    case 'furniture':
    case 'home & living':
      return <Armchair className={className} />;
    case 'tools & electrical hardware':
    case 'tools':
      return <Wrench className={className} />;
    case 'building materials':
      return <Hammer className={className} />;
    case 'auto parts & accessories':
    case 'auto parts':
    case 'automotive':
      return <Car className={className} />;
    case 'baby, kids & toys':
    case 'baby':
    case 'kids':
      return <Baby className={className} />;
    case 'stationery, books & office':
    case 'stationery & kids':
    case 'stationery':
    case 'books':
      return <BookOpen className={className} />;
    case 'sports, fitness & outdoor':
    case 'sports':
      return <Dumbbell className={className} />;
    case 'general merchandise & packaging':
    case 'general merchandise':
    case 'packaging':
      return <Package className={className} />;
    case 'agriculture':
      return <Sprout className={className} />;
    default:
      if (norm.includes('solar') || norm.includes('power') || norm.includes('generator')) return <Zap className={className} />;
      if (norm.includes('fabric') || norm.includes('textile') || norm.includes('ankara') || norm.includes('lace')) return <Scissors className={className} />;
      if (norm.includes('phone') || norm.includes('tablet')) return <Smartphone className={className} />;
      if (norm.includes('sport') || norm.includes('gym') || norm.includes('fitness')) return <Dumbbell className={className} />;
      if (norm.includes('baby') || norm.includes('toy')) return <Baby className={className} />;
      if (norm.includes('health') || norm.includes('wellness') || norm.includes('tea') || norm.includes('herb')) return <HeartPulse className={className} />;
      if (norm.includes('food') || norm.includes('grocer')) return <ShoppingBasket className={className} />;
      if (norm.includes('cloth') || norm.includes('fashion') || norm.includes('wear')) return <Shirt className={className} />;
      if (norm.includes('tech') || norm.includes('electronic') || norm.includes('tv')) return <Tv className={className} />;
      if (norm.includes('tool') || norm.includes('hardware')) return <Wrench className={className} />;
      if (norm.includes('auto') || norm.includes('motor') || norm.includes('car')) return <Car className={className} />;
      if (norm.includes('home') || norm.includes('house') || norm.includes('kitchen')) return <Utensils className={className} />;
      if (norm.includes('book') || norm.includes('school') || norm.includes('office')) return <BookOpen className={className} />;
      if (norm.includes('beauty') || norm.includes('cosmetic') || norm.includes('skin') || norm.includes('hair')) return <Sparkles className={className} />;
      return <Tag className={className} />;
  }
};

export function Homepage({
  products,
  markets = [],
  isLoadingListings = false,
  savedProductIds,
  toggleSaveProduct,
  onSelectProduct,
  onOpenNotifications,
  onTriggerCheckout,
  onAddToCart,
  onOpenCart,
  cartCount,
  onTriggerResell,
  searchQuery,
  setSearchQuery,
  selectedCategory,
  setSelectedCategory,
  selectedState: propSelectedState,
  setSelectedState: propSetSelectedState,
  selectedCity: propSelectedCity,
  setSelectedCity: propSetSelectedCity,
  categories,
  currencySymbol,
  unreadNotificationsCount,
  onCopyLink,
  feedMode,
  setFeedMode,
  theme = 'light',
  isGuest = false,
  onRedirectToLogin,
  reviews = [],
  billboardCampaigns = [],
  onOpenCreateBillboardAd,
  onRecordBillboardImpression,
  onRecordBillboardClick,
  billboardRotationIntervalSeconds = 5,
  billboardMaxActiveAds = 10,
  sponsoredCampaigns = [],
  onRecordSponsoredClick,
  currentUser,
  totalEarned = 125000,
  onOpenShare,
  homeClickTimestamp,
  onViewUserProfile,
  isFollowingSeller,
  onToggleFollowSeller,
  onTriggerPss,
  onOpenCommunityGroup,
  onOpenPssPlansDashboard,
  userPssPlans = [],
  communityPssGroups = [],
  onNavigateToRequests,
  onOpenMessages,
  unreadMessagesCount = 0,
  onOpenSell,
  onOpenSideMenu
}: HomepageProps) {
  const [activeTikTokIndex, setActiveTikTokIndex] = useState(0);
  const [showMicOverlay, setShowMicOverlay] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const speechRecognitionRef = useRef<any>(null);
  const voiceTranscriptRef = useRef('');
  const [showCameraOverlay, setShowCameraOverlay] = useState(false);
  const [selectedProductForReviews, setSelectedProductForReviews] = useState<Product | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  // Local fallback for state and city if not passed from props
  const [localSelectedState, setLocalSelectedState] = useState<string>('All');
  const [localSelectedCity, setLocalSelectedCity] = useState<string>('All');
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  const effectiveSelectedState = propSelectedState !== undefined ? propSelectedState : localSelectedState;
  const effectiveSelectedCity = propSelectedCity !== undefined ? propSelectedCity : localSelectedCity;

  const handleSetSelectedState = (st: string) => {
    if (propSetSelectedState) {
      propSetSelectedState(st);
    } else {
      setLocalSelectedState(st);
    }
  };

  const handleSetSelectedCity = (ct: string) => {
    if (propSetSelectedCity) {
      propSetSelectedCity(ct);
    } else {
      setLocalSelectedCity(ct);
    }
  };

  const handleAddToCart = (product: Product, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (product.stock === 0) return;
    logInteraction(product, 'view');
    if (onAddToCart) {
      onAddToCart(product);
      setRecentlyAddedId(product.id);
      setTimeout(() => {
        setRecentlyAddedId((curr) => (curr === product.id ? null : curr));
      }, 1500);
    } else {
      onTriggerCheckout(product);
    }
  };

  // Sorting state for category/product views
  const [sortBy, setSortBy] = useState<SortOption>('recommended');

  // Top bar: 'b' (compact premium bar) is the design for everyone since 29 Nov 2026. The previous bar stays
  // reachable with ?topbar=a for a short while in case something needs comparing.
  const topBarVariant: 'a' | 'b' = (() => {
    try { return new URLSearchParams(window.location.search).get('topbar') === 'a' ? 'a' : 'b'; } catch { return 'b'; }
  })();
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const greeting = (() => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  })();
  const [isSortDropdownOpen, setIsSortDropdownOpen] = useState(false);
  const sortDropdownRef = useRef<HTMLDivElement>(null);

  // Close sort dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (sortDropdownRef.current && !sortDropdownRef.current.contains(e.target as Node)) {
        setIsSortDropdownOpen(false);
      }
    };
    if (isSortDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSortDropdownOpen]);

  // Pull-to-refresh state for TikTok feed
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshCount, setRefreshCount] = useState(0);
  const [lastViewedProductId, setLastViewedProductId] = useState<string | null>(null);
  const tiktokContainerRef = useRef<HTMLDivElement>(null);
  const isPullingRef = useRef(false);
  const categoryStripRef = useRef<HTMLDivElement | null>(null);
  const pullStartYRef = useRef(0);
  const currentPullDistanceRef = useRef(0);

  // Clear last viewed item if category filter, search query, or location changes
  const [taxonomyVariant, setTaxonomyVariant] = useState(() => getTaxonomyExperimentVariant());
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>('ALL');
  const [searchSuggestions, setSearchSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState<boolean>(false);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchSuggestions([]);
      return;
    }
    const timer = setTimeout(() => {
      api.search?.suggestions?.(q)
        .then((res: any) => {
          const list = res?.data?.suggestions || res?.data || [];
          if (Array.isArray(list)) {
            setSearchSuggestions(list.map((s: any) => typeof s === 'string' ? s : (s.term || s.title || '')).filter(Boolean).slice(0, 6));
          }
        })
        .catch(() => {});
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    initFlagsmithExperiment().then(() => {
      setTaxonomyVariant(getTaxonomyExperimentVariant());
    });
  }, []);

  useEffect(() => {
    setLastViewedProductId(null);
  }, [selectedCategory, searchQuery, effectiveSelectedState, effectiveSelectedCity]);

  // User behavioral affinity profile state
  const [affinityProfile, setAffinityProfile] = useState<UserAffinityProfile>(() => getUserAffinityProfile());

  const logInteraction = useCallback((product: Product, type: InteractionType, dwellSeconds?: number) => {
    const updated = recordProductInteraction(product, type, dwellSeconds);
    setAffinityProfile({ ...updated });
    api.recommendations?.trackEvent?.(product.id, type).catch(() => {});
  }, []);

  // Filter and prioritize sponsored products + apply behavioral personalization ranking or selected sort
  const filteredProducts = useMemo(() => {
    const rawFiltered = products.filter(product => {
      if (product.isPaused) return false;

      const matchesSearch = 
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.marketName && product.marketName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (product.lga && product.lga.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (product.state && product.state.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (product.streetName && product.streetName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        product.category.toLowerCase().includes(searchQuery.toLowerCase());
      
      const activeDepartment = selectedDepartmentId !== 'ALL'
        ? PAN_AFRICAN_DEPARTMENTS.find(d => d.id === selectedDepartmentId)
        : undefined;
      const matchesCategory = selectedCategory !== 'All' || !activeDepartment
        ? matchesProductCategory(product.category || '', selectedCategory)
        : activeDepartment.categories.some(c => matchesProductCategory(product.category || '', c))
          || matchesProductCategory(product.category || '', activeDepartment.shortName);

      // Location matching (State and City/LGA)
      const currentProdState = normalizeStateName(getProductState(product));
      const normSelectedState = normalizeStateName(effectiveSelectedState);
      const matchesState = effectiveSelectedState === 'All' || 
        currentProdState === normSelectedState ||
        (product.state && normalizeStateName(product.state) === normSelectedState) ||
        (product.marketName && normalizeStateName(product.marketName) === normSelectedState) ||
        (product.state && product.state.toLowerCase().includes(effectiveSelectedState.toLowerCase())) ||
        (product.marketName && product.marketName.toLowerCase().includes(effectiveSelectedState.toLowerCase()));

      const matchesCity = effectiveSelectedCity === 'All' || (
        Boolean(product.lga && product.lga.toLowerCase().includes(effectiveSelectedCity.toLowerCase())) ||
        Boolean(product.streetName && product.streetName.toLowerCase().includes(effectiveSelectedCity.toLowerCase())) ||
        Boolean(product.marketName && product.marketName.toLowerCase().includes(effectiveSelectedCity.toLowerCase())) ||
        Boolean(effectiveSelectedCity.toLowerCase().includes(product.lga?.toLowerCase() || '___'))
      );

      return matchesSearch && matchesCategory && matchesState && matchesCity;
    });

    if (sortBy === 'price_asc') {
      return [...rawFiltered].sort((a, b) => a.price - b.price);
    }

    if (sortBy === 'price_desc') {
      return [...rawFiltered].sort((a, b) => b.price - a.price);
    }

    if (sortBy === 'newest') {
      const getTimestamp = (p: Product): number => {
        if (p.createdAt) {
          if (typeof p.createdAt === 'number') return p.createdAt;
          const parsed = new Date(p.createdAt).getTime();
          if (!isNaN(parsed)) return parsed;
        }
        const numericId = parseInt(p.id.replace(/\D/g, ''), 10);
        return !isNaN(numericId) ? numericId : 0;
      };
      return [...rawFiltered].sort((a, b) => getTimestamp(b) - getTimestamp(a));
    }

    // Check if there are active sponsored products among all products that match search/category
    const activeSponsoredIds = new Set(
      sponsoredCampaigns
        .filter(c => c.status === 'active' && (c.analytics?.remainingBudget ?? c.budget) > 0)
        .map(c => c.productId)
    );

    // Apply behavioral personalization algorithm to rank products and real-time reshuffle everything on refresh (including sponsored)
    // Ensuring the previous product disappears from index 0 and a new product takes over (exact TikTok refresh model)
    return sortProductsWithPersonalization(
      rawFiltered, 
      affinityProfile, 
      activeSponsoredIds, 
      refreshCount,
      lastViewedProductId
    );
  }, [products, searchQuery, selectedCategory, selectedDepartmentId, effectiveSelectedState, effectiveSelectedCity, sortBy, sponsoredCampaigns, affinityProfile, refreshCount, lastViewedProductId]);

  // Active filter state detection for search, category, and location
  const hasActiveFilters = Boolean(searchQuery && searchQuery.trim().length > 0) || 
    selectedCategory !== 'All' || 
    effectiveSelectedState !== 'All' || 
    effectiveSelectedCity !== 'All';

  const handleClearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    handleSetSelectedState('All');
    handleSetSelectedCity('All');
  };

  // Track video/feed watch dwell time in TikTok feed mode & eagerly preload adjacent product images
  const dwellStartTimeRef = useRef<number>(Date.now());
  const activeProductRef = useRef<Product | null>(null);

  // Eager preloader for next 4 and previous 2 products in the feed
  useEffect(() => {
    if (filteredProducts.length === 0) return;
    const preloadIndices = [
      activeTikTokIndex,
      activeTikTokIndex + 1,
      activeTikTokIndex + 2,
      activeTikTokIndex + 3,
      activeTikTokIndex + 4,
      activeTikTokIndex - 1,
      activeTikTokIndex - 2
    ].filter(i => i >= 0 && i < filteredProducts.length);

    preloadIndices.forEach(idx => {
      const prod = filteredProducts[idx];
      if (!prod) return;
      
      const urls: string[] = [];
      if (prod.image) urls.push(prod.image);
      if (prod.images && Array.isArray(prod.images)) {
        prod.images.forEach(img => { if (img) urls.push(img); });
      }

      urls.forEach(url => {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
      });
    });
  }, [activeTikTokIndex, filteredProducts]);

  useEffect(() => {
    const currentProd = filteredProducts[activeTikTokIndex];
    if (activeProductRef.current && activeProductRef.current.id !== currentProd?.id) {
      const elapsed = (Date.now() - dwellStartTimeRef.current) / 1000;
      if (elapsed > 0.4) {
        logInteraction(activeProductRef.current, 'dwell', elapsed);
      }
    }
    dwellStartTimeRef.current = Date.now();
    activeProductRef.current = currentProd || null;
  }, [activeTikTokIndex, filteredProducts, logInteraction]);

  useEffect(() => {
    return () => {
      if (activeProductRef.current) {
        const elapsed = (Date.now() - dwellStartTimeRef.current) / 1000;
        if (elapsed > 0.4) {
          recordProductInteraction(activeProductRef.current, 'dwell', elapsed);
        }
      }
    };
  }, []);

  useEffect(() => {
    if (searchQuery.trim().length >= 2) {
      const updated = recordSearchQueryInteraction(searchQuery, products);
      setAffinityProfile({ ...updated });
      api.listings.searchListings(searchQuery.trim()).catch(() => {});
    }
  }, [searchQuery, products]);

  useEffect(() => {
    const catLower = selectedCategory.toLowerCase();
    if (catLower.includes('food')) {
      api.listings.foodstuffsMarket().catch(() => {});
    } else if (catLower.includes('wholesale') || catLower.includes('bulk')) {
      api.listings.wholesaleCatalog().catch(() => {});
    } else if (catLower.includes('clearance') || catLower.includes('student')) {
      api.listings.campusClearance().catch(() => {});
    }
  }, [selectedCategory]);

  const stopMicSearch = () => {
    try {
      speechRecognitionRef.current?.abort?.();
    } catch {
      // ignore abort errors
    }
    speechRecognitionRef.current = null;
    setShowMicOverlay(false);
  };

  const handleMicSearch = () => {
    setVoiceTranscript('');
    voiceTranscriptRef.current = '';
    setVoiceError('');
    setShowMicOverlay(true);

    const SpeechRec =
      typeof window !== 'undefined'
        ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition)
        : null;

    if (!SpeechRec) {
      setVoiceError('Voice search is not supported on this browser. Please type your search or use Chrome.');
      return;
    }

    try {
      speechRecognitionRef.current?.abort?.();
    } catch {
      // ignore previous instance cleanup
    }

    try {
      const recognition = new SpeechRec();
      speechRecognitionRef.current = recognition;
      recognition.lang = 'en-NG';
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      let finalized = false;

      recognition.onresult = (event: any) => {
        let combined = '';
        let hasFinal = false;
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) hasFinal = true;
        }
        const cleaned = combined.trim().replace(/[.,!?]+$/, '');
        voiceTranscriptRef.current = cleaned;
        setVoiceTranscript(cleaned);

        if (hasFinal && cleaned) {
          finalized = true;
          setSearchQuery(cleaned);
          setShowMicOverlay(false);
          speechRecognitionRef.current = null;
        }
      };

      recognition.onerror = (event: any) => {
        const code = event?.error || '';
        if (code === 'aborted') return;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setVoiceError('Microphone access denied. Please allow microphone permission in your browser settings.');
        } else if (code === 'no-speech') {
          setVoiceError('No speech detected. Tap Try Again and speak clearly.');
        } else if (code === 'network') {
          setVoiceError('Network error during voice recognition. Check your connection and try again.');
        } else {
          setVoiceError('Could not recognize speech. Tap Try Again or type your search.');
        }
      };

      recognition.onend = () => {
        if (finalized) return;
        const fallbackTranscript = voiceTranscriptRef.current.trim();
        if (fallbackTranscript) {
          setSearchQuery(fallbackTranscript);
          setShowMicOverlay(false);
        } else {
          setVoiceError((prev) => prev || 'No speech detected. Tap Try Again and speak into your microphone.');
        }
        speechRecognitionRef.current = null;
      };

      recognition.start();
    } catch {
      setVoiceError('Unable to start microphone. Please check browser permissions and try again.');
    }
  };

  const handleCameraSearch = () => {
    setShowCameraOverlay(true);
    setTimeout(() => {
      setShowCameraOverlay(false);
      setSearchQuery('Ankara');
    }, 2500);
  };

  const filteredProductsRef = useRef(filteredProducts);
  filteredProductsRef.current = filteredProducts;
  const activeTikTokIndexRef = useRef(activeTikTokIndex);
  activeTikTokIndexRef.current = activeTikTokIndex;

  // Instant real-time refresh for TikTok feed (exact TikTok refresh mechanics)
  const handleTriggerRefresh = useCallback(() => {
    setIsRefreshing(true);
    setAffinityProfile(getUserAffinityProfile());

    // Record the current product so it is reshuffled with the catalog
    const currentProd = filteredProductsRef.current[activeTikTokIndexRef.current] || filteredProductsRef.current[0];
    if (currentProd) {
      setLastViewedProductId(currentProd.id);
    }

    // Increment seed to trigger immediate re-sort & real-time reshuffle of all products including sponsored
    setRefreshCount(c => c + 1);

    if (tiktokContainerRef.current) {
      tiktokContainerRef.current.scrollTop = 0;
      tiktokContainerRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
    setActiveTikTokIndex(0);

    // Smooth return to position 0 after showing authentic TikTok orbit animation
    setTimeout(() => {
      setPullDistance(0);
      currentPullDistanceRef.current = 0;
      isPullingRef.current = false;
      setIsRefreshing(false);
      if (tiktokContainerRef.current) {
        tiktokContainerRef.current.scrollTop = 0;
      }
    }, 1000);
  }, []);

  // TikTok-Style Home Button Navigation & Feed Refresh:
  // 1. If scrolled down, tapping Home scrolls smoothly back to top.
  // 2. If already at top (or on repeat tap), tapping Home triggers full feed refresh & reshuffle!
  const lastProcessedHomeClickRef = useRef<number>(homeClickTimestamp || 0);
  useEffect(() => {
    if (!homeClickTimestamp || homeClickTimestamp <= lastProcessedHomeClickRef.current) return;
    lastProcessedHomeClickRef.current = homeClickTimestamp;

    if (feedMode === 'tiktok') {
      const container = tiktokContainerRef.current;
      if (container && (container.scrollTop > 80 || activeTikTokIndexRef.current > 0)) {
        container.scrollTo({ top: 0, behavior: 'smooth' });
        setActiveTikTokIndex(0);
      } else {
        handleTriggerRefresh();
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      handleTriggerRefresh();
    }
  }, [homeClickTimestamp, feedMode, handleTriggerRefresh]);

  // Comprehensive Real-time Touch, Mouse, and Wheel Pull-to-Refresh Listeners matching TikTok
  useEffect(() => {
    if (feedMode !== 'tiktok') return;
    const container = tiktokContainerRef.current;
    if (!container) return;

    // Check if user is physically at the top of the scroll container
    const isAtTop = () => {
      if (!container) return true;
      return container.scrollTop <= 5 && activeTikTokIndexRef.current === 0;
    };

    // Touch events - non-passive touchstart & touchmove to reliably intercept pull down
    const onTouchStart = (e: TouchEvent) => {
      if (isRefreshing) return;
      if (isAtTop()) {
        isPullingRef.current = true;
        pullStartYRef.current = e.touches[0].clientY;
        currentPullDistanceRef.current = 0;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (isRefreshing) return;
      const currentY = e.touches[0].clientY;

      if (!isPullingRef.current) {
        if (isAtTop()) {
          isPullingRef.current = true;
          pullStartYRef.current = currentY;
        } else {
          return;
        }
      }

      const diffY = currentY - pullStartYRef.current;

      // Downward pull when at the top of the feed: ALWAYS intercept as pull-to-refresh, NEVER scroll
      if (diffY > 0 && isAtTop()) {
        if (e.cancelable) {
          e.preventDefault(); // Complete lock on downward scrolling
        }
        // Elastic resistance formula
        const dist = Math.min(diffY * 0.42, 70);
        currentPullDistanceRef.current = dist;
        setPullDistance(dist);
      } else if (diffY < 0) {
        // Upward scroll/swipe to next product
        currentPullDistanceRef.current = 0;
        setPullDistance(0);
        isPullingRef.current = false;
      }
    };

    const onTouchEnd = () => {
      if (!isPullingRef.current) return;
      isPullingRef.current = false;
      const finalDist = currentPullDistanceRef.current;
      if (finalDist >= 18 && !isRefreshing && isAtTop()) {
        handleTriggerRefresh();
      } else {
        setPullDistance(0);
        currentPullDistanceRef.current = 0;
      }
    };

    // Mouse drag support
    const onMouseDown = (e: MouseEvent) => {
      if (isRefreshing) return;
      if (isAtTop()) {
        isPullingRef.current = true;
        pullStartYRef.current = e.clientY;
        currentPullDistanceRef.current = 0;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!isPullingRef.current || isRefreshing) return;
      const diffY = e.clientY - pullStartYRef.current;
      if (diffY > 0 && isAtTop()) {
        const dist = Math.min(diffY * 0.42, 70);
        currentPullDistanceRef.current = dist;
        setPullDistance(dist);
      } else if (diffY < 0) {
        currentPullDistanceRef.current = 0;
        setPullDistance(0);
        isPullingRef.current = false;
      }
    };

    const onMouseUp = () => {
      if (!isPullingRef.current) return;
      isPullingRef.current = false;
      const finalDist = currentPullDistanceRef.current;
      if (finalDist >= 18 && !isRefreshing && isAtTop()) {
        handleTriggerRefresh();
      } else {
        setPullDistance(0);
        currentPullDistanceRef.current = 0;
      }
    };

    // Mouse Wheel / Trackpad pull-down gesture support
    let wheelAccumulator = 0;
    let wheelTimer: any = null;

    const onWheel = (e: WheelEvent) => {
      if (isRefreshing) return;
      // When at the top of the feed and pulling down (deltaY < 0), intercept and pull-refresh
      if (isAtTop() && e.deltaY < 0) {
        if (e.cancelable) {
          e.preventDefault(); // Prevent standard downward scroll
        }
        wheelAccumulator += Math.abs(e.deltaY);
        const dist = Math.min(wheelAccumulator * 0.4, 70);
        setPullDistance(dist);

        clearTimeout(wheelTimer);
        if (dist >= 22) {
          wheelAccumulator = 0;
          handleTriggerRefresh();
        } else {
          wheelTimer = setTimeout(() => {
            wheelAccumulator = 0;
            setPullDistance(0);
          }, 180);
        }
      }
    };

    container.addEventListener('touchstart', onTouchStart, { passive: false });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd, { passive: true });
    container.addEventListener('mousedown', onMouseDown);
    container.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('mousedown', onMouseDown);
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      clearTimeout(wheelTimer);
    };
  }, [feedMode, isRefreshing, handleTriggerRefresh, activeTikTokIndex]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    const scrollPosition = container.scrollTop;
    const itemHeight = container.clientHeight;
    if (itemHeight > 0) {
      const index = Math.round(scrollPosition / itemHeight);
      if (index !== activeTikTokIndex && index >= 0 && index < filteredProducts.length) {
        setActiveTikTokIndex(index);
      }
    }
  };

  const currentActiveProduct = filteredProducts[activeTikTokIndex] || filteredProducts[0];

  return (
    <div 
      id="homepage-container" 
      className={`flex-1 flex flex-col overflow-hidden transition-colors duration-300 relative ${
        theme === 'dark' ? 'bg-[#111111] text-white' : feedMode === 'tiktok' ? 'bg-[#111111]' : 'bg-white'
      }`}
    >
      
      {/* Dynamic Header - Adapts to Grid / TikTok mode to replicate premium screenshot */}
      {feedMode === 'grid' ? (
        /* Standard Light/Dark Adaptive Header for Explore Grid with Categories, Search, and Feed button */
        <div className={`pt-2 px-3 sm:px-6 border-b flex flex-col gap-2 z-10 shrink-0 transition-colors duration-300 ${
          theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-100'
        }`}>
          <div className="max-w-7xl mx-auto w-full flex flex-col gap-2">
          
          {/* Option B top row: greeting + brand, round utility buttons, current side menu kept */}
          {topBarVariant === 'b' && (
            <div className="flex md:hidden justify-between items-center pt-1">
              <div className="flex items-center gap-2 min-w-0">
              <img
                src={shieldLogoImg}
                alt="Marketplaza Logo"
                className="w-8 h-8 rounded-xl object-contain bg-black border border-white/20 shrink-0"
                referrerPolicy="no-referrer"
              />
              <div className="min-w-0">
                <span className="block text-[11px] text-neutral-500 dark:text-neutral-400 leading-tight truncate">
                  {greeting}{currentUser?.name && !currentUser?.isGuest ? `, ${String(currentUser.name).split(' ')[0]}` : ''}
                </span>
                <span className={`font-display font-black text-[19px] tracking-tight leading-tight ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                  Market<span className="text-[#FF6B00]">plaza</span>
                </span>
              </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onOpenMessages && (
                  <button type="button" onClick={onOpenMessages} aria-label="Messages" title="Messages"
                    className={`w-9 h-9 rounded-full flex items-center justify-center relative active:scale-95 transition-all cursor-pointer ${theme === 'dark' ? 'bg-neutral-900 text-neutral-200' : 'bg-neutral-100 text-neutral-800'}`}>
                    <MessageSquare className="w-4 h-4" />
                    {unreadMessagesCount > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-[#FF6B00] text-white text-[9px] font-black rounded-full flex items-center justify-center">{unreadMessagesCount}</span>}
                  </button>
                )}
                <button type="button" onClick={onOpenNotifications} aria-label="Notifications" title="Notifications"
                  className={`w-9 h-9 rounded-full flex items-center justify-center relative active:scale-95 transition-all cursor-pointer ${theme === 'dark' ? 'bg-neutral-900 text-neutral-200' : 'bg-neutral-100 text-neutral-800'}`}>
                  <Bell className="w-4 h-4" />
                  {unreadNotificationsCount > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-[#FF6B00] text-white text-[9px] font-black rounded-full flex items-center justify-center">{unreadNotificationsCount}</span>}
                </button>
                {onOpenCart && (
                  <button type="button" onClick={onOpenCart} aria-label="Shopping bag" title="Shopping bag"
                    className="w-9 h-9 rounded-full flex items-center justify-center relative active:scale-95 transition-all cursor-pointer bg-[#FF6B00] text-white">
                    <ShoppingBag className="w-4 h-4" />
                    {cartCount !== undefined && cartCount > 0 && <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-white text-[#FF6B00] text-[9px] font-black rounded-full flex items-center justify-center border border-[#FF6B00]">{cartCount}</span>}
                  </button>
                )}
                {onOpenSideMenu && (
                  <button type="button" onClick={onOpenSideMenu} aria-label="Open Navigation Menu" title="Menu"
                    className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer ${theme === 'dark' ? 'text-neutral-200' : 'text-neutral-800'}`}>
                    <Menu className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Top bar with balanced Brand & Utilities (Mobile only; desktop is handled by primary top nav) */}
          <div className={`${topBarVariant === 'b' ? 'hidden' : 'flex md:hidden'} justify-between items-center h-10 relative`}>
            <div className="flex items-center gap-2">
              <img 
                src={shieldLogoImg} 
                alt="Marketplaza Logo" 
                className="w-7 h-7 rounded-xl object-contain bg-black border border-white/20 shadow-xs"
                referrerPolicy="no-referrer"
              />
              <div className="flex flex-col">
                <span className={`font-display font-black text-lg tracking-tight leading-none ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                  Market<span className="text-[#FF6B00]">plaza</span>
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Quick Location badge */}
              <button 
                type="button"
                onClick={() => setIsLocationModalOpen(true)}
                className={`hidden xs:flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer border ${
                  effectiveSelectedState !== 'All'
                    ? 'bg-[#FF6B00]/10 border-[#FF6B00]/40 text-[#FF6B00]'
                    : theme === 'dark'
                      ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                      : 'bg-neutral-100 border-neutral-200 text-neutral-700 hover:border-neutral-300'
                }`}
                title="Change Market Location"
              >
                <MapPin className="w-3 h-3 text-[#FF6B00]" />
                <span className="truncate max-w-[90px]">
                  {effectiveSelectedState === 'All' ? 'All Nigeria' : effectiveSelectedState}
                </span>
              </button>

              {onOpenCart && (
                <button 
                  onClick={onOpenCart}
                  className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                    theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-neutral-900'
                  }`}
                  title="View Shopping Bag"
                >
                  <ShoppingBag className="w-4.5 h-4.5 stroke-[2]" />
                  {cartCount !== undefined && cartCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-[#FF6B00] text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-xs">
                      {cartCount}
                    </span>
                  )}
                </button>
              )}
              {onOpenMessages && (
                <button 
                  onClick={onOpenMessages}
                  className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                    theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-neutral-900'
                  }`}
                  title="Direct Messages"
                >
                  <MessageSquare className="w-4.5 h-4.5 stroke-[2]" />
                  {unreadMessagesCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-[#FF6B00] text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-xs animate-pulse">
                      {unreadMessagesCount}
                    </span>
                  )}
                </button>
              )}
              <button 
                onClick={onOpenNotifications}
                className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                  theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-neutral-900'
                }`}
                title="Notifications"
              >
                <Bell className="w-4.5 h-4.5 stroke-[2]" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-[#FF6B00] text-white text-[9px] font-black rounded-full flex items-center justify-center shadow-xs animate-pulse">
                    {unreadNotificationsCount}
                  </span>
                )}
              </button>

              {onOpenSideMenu && (
                <button 
                  type="button"
                  onClick={onOpenSideMenu}
                  className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                    theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-neutral-900'
                  }`}
                  title="Open Navigation Menu"
                  aria-label="Open Navigation Menu"
                >
                  <Menu className="w-5 h-5 stroke-[2]" />
                </button>
              )}
            </div>
          </div>

          {/* Large search bar & Categories only on Explore Page */}
          <div className={`relative flex items-center px-3.5 mb-0.5 border transition-all ${topBarVariant === 'b' ? 'rounded-2xl py-2.5' : 'rounded-xl py-2'} ${
            theme === 'dark'
              ? `${topBarVariant === 'b' ? 'bg-[#17171c] border-transparent' : 'bg-[#121212] border-neutral-800'} focus-within:border-orange-500/50`
              : 'bg-neutral-100 border-transparent focus-within:border-orange-300 focus-within:bg-white'
          }`}>
            <Search className="w-4.5 h-4.5 text-neutral-400 mr-2 shrink-0" />
            <input 
              type="text" 
              placeholder="Search products, markets, sellers..."
              value={searchQuery}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              className={`w-full bg-transparent text-xs focus:outline-none ${
                theme === 'dark' ? 'text-white placeholder-neutral-500' : 'text-black placeholder-neutral-400'
              }`}
            />
            {showSuggestions && searchSuggestions.length > 0 && (
              <div className={`absolute left-0 right-0 top-full mt-1 rounded-xl border shadow-lg z-50 overflow-hidden ${
                theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
              }`}>
                {searchSuggestions.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onMouseDown={() => {
                      setSearchQuery(term);
                      setShowSuggestions(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs flex items-center gap-2 cursor-pointer ${
                      theme === 'dark' ? 'hover:bg-neutral-800' : 'hover:bg-neutral-100'
                    }`}
                  >
                    <Search className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                    <span className="truncate">{term}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex items-center gap-1.5 shrink-0 ml-2">
              {/* Single Clear button inside search bar - appears when search or category filter is active */}
              {hasActiveFilters && (
                <button
                  id="search-bar-clear-filters-btn"
                  type="button"
                  onClick={handleClearAllFilters}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold transition-all cursor-pointer active:scale-95 select-none ${
                    theme === 'dark'
                      ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40'
                      : 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 shadow-2xs'
                  }`}
                  title="Clear filters (reset search and category)"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
              <button 
                onClick={handleMicSearch}
                className={`p-1 active:scale-90 transition-all cursor-pointer ${
                  theme === 'dark' ? 'text-neutral-400 hover:text-[#FF6B00]' : 'text-neutral-500 hover:text-[#FF6B00]'
                }`}
                title="Voice Search"
              >
                <Mic className="w-4 h-4" />
              </button>
              {topBarVariant === 'b' && (
                <button
                  type="button"
                  onClick={() => setIsFilterSheetOpen(true)}
                  aria-label="Filters"
                  title="Location, category and sort"
                  className="ml-0.5 w-8 h-8 -my-1 rounded-xl flex items-center justify-center bg-[#FF6B00]/15 text-[#FF6B00] active:scale-95 transition-all cursor-pointer"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Flagsmith Experiment: 12 Pan-African Departments (Variants A & B) */}
          {taxonomyVariant !== 'legacy_flat' && (
            <div className={`flex items-center overflow-x-auto no-scrollbar ${topBarVariant === 'b' ? `gap-4 border-b ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-200'}` : 'gap-1.5 pb-1.5'}`}>
              <button
                type="button"
                onClick={() => {
                  setSelectedDepartmentId('ALL');
                  setSelectedCategory('All');
                  trackExperimentEvent('category_filter_applied', { department: 'ALL', category: 'All' });
                }}
                className={topBarVariant === 'b'
                  ? `pb-2 pt-1 text-xs whitespace-nowrap cursor-pointer shrink-0 border-b-2 -mb-px transition-colors ${selectedDepartmentId === 'ALL' ? 'border-[#FF6B00] font-bold text-neutral-900 dark:text-white' : 'border-transparent font-medium text-neutral-500 dark:text-neutral-400'}`
                  : `px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  selectedDepartmentId === 'ALL'
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-black'
                    : 'bg-neutral-100/80 text-neutral-600 dark:bg-neutral-900/70 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                }`}
              >
                {topBarVariant === 'b' ? 'For you' : 'All 12 Departments'}
              </button>
              {PAN_AFRICAN_DEPARTMENTS.map((dept) => {
                const activeDept = selectedDepartmentId === dept.id;
                return (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => {
                      // Show the whole department. It used to jump straight to the department's first category
                      // (e.g. "Phones & Tech" silently became "Smartphones" only).
                      setSelectedDepartmentId(dept.id);
                      setSelectedCategory('All');
                      trackExperimentEvent('category_filter_applied', { department: dept.id, category: 'All' });
                    }}
                    className={topBarVariant === 'b'
                      ? `pb-2 pt-1 text-xs whitespace-nowrap cursor-pointer shrink-0 border-b-2 -mb-px transition-colors ${activeDept ? 'border-[#FF6B00] font-bold text-neutral-900 dark:text-white' : 'border-transparent font-medium text-neutral-500 dark:text-neutral-400'}`
                      : `px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                      activeDept
                        ? 'bg-[#FF6B00]/15 text-[#FF6B00] border border-[#FF6B00]/40'
                        : 'bg-neutral-100/80 text-neutral-600 dark:bg-neutral-900/70 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {dept.shortName}
                  </button>
                );
              })}
            </div>
          )}

          {/* Legacy Control Variant: flat horizontal category pills */}
          {taxonomyVariant === 'legacy_flat' && (
            <div className="relative">
              <div ref={categoryStripRef} className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 pt-0.5 pr-8">
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => {
                        setSelectedCategory(cat);
                        trackExperimentEvent('category_filter_applied', { category: cat });
                      }}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer select-none shrink-0 ${
                        isActive 
                          ? 'bg-[#FF6B00] text-white shadow-xs font-bold' 
                          : theme === 'dark'
                            ? 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white border border-neutral-800/80'
                            : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 border border-neutral-200/60'
                      }`}
                    >
                      <span className={isActive ? 'text-white' : 'text-[#FF6B00]'}>
                        {getCategoryIcon(cat, "w-3.5 h-3.5 shrink-0")}
                      </span>
                      <span>{cat}</span>
                    </button>
                  );
                })}
              </div>
              <div className="pointer-events-none absolute right-0 top-0 bottom-2 w-10 bg-gradient-to-l from-white dark:from-[#0b0b0b] to-transparent" />
              <button type="button" aria-label="Scroll to more categories" title="More categories" onClick={() => categoryStripRef.current?.scrollBy({ left: 220, behavior: 'smooth' })} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-7 w-7 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-sm flex items-center justify-center text-neutral-700 dark:text-white">
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Controls bar: Location Filter, Category Dropdown & Sort by */}
          {topBarVariant !== 'b' && (
          <div className={`flex items-center justify-between gap-2 flex-wrap pt-1.5 pb-2.5 border-t relative z-30 ${
            theme === 'dark' ? 'border-neutral-800/80 text-neutral-300' : 'border-neutral-100 text-neutral-600'
          }`}>
            <div className="flex items-center gap-2 flex-wrap">
            {/* Location filter button right on grid view page where sort: is */}
              <button
                type="button"
                id="grid-view-location-filter-btn"
                onClick={() => setIsLocationModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer select-none border shadow-2xs active:scale-95 ${
                  effectiveSelectedState !== 'All'
                    ? 'bg-[#FF6B00]/10 border-[#FF6B00]/40 text-[#FF6B00] font-bold'
                    : theme === 'dark'
                      ? 'bg-neutral-900 border-neutral-800 hover:bg-neutral-800 text-neutral-300'
                      : 'bg-neutral-50 border-neutral-200/80 hover:bg-neutral-100 text-neutral-700'
                }`}
                title="Filter products by state or city"
              >
                <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                <span className="text-xs whitespace-nowrap">
                  Location: <strong className={effectiveSelectedState !== 'All' ? 'text-[#FF6B00]' : theme === 'dark' ? 'text-white' : 'text-neutral-900'}>
                    {effectiveSelectedState === 'All' 
                      ? 'All' 
                      : effectiveSelectedCity !== 'All' 
                        ? effectiveSelectedCity 
                        : effectiveSelectedState}
                  </strong>
                </span>
                {effectiveSelectedState !== 'All' ? (
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSetSelectedState('All');
                      handleSetSelectedCity('All');
                    }}
                    className="ml-0.5 p-0.5 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-full"
                    title="Reset location"
                  >
                    <X className="w-3 h-3 text-neutral-400 hover:text-red-500" />
                  </span>
                ) : (
                  <ChevronDown className="w-3 h-3 text-neutral-400" />
                )}
              </button>

              {/* Category Dropdown (Variants A & B) */}
              {taxonomyVariant !== 'legacy_flat' && (
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border shadow-2xs ${
                  selectedCategory !== 'All'
                    ? 'bg-[#FF6B00]/10 border-[#FF6B00]/40 text-[#FF6B00]'
                    : theme === 'dark'
                      ? 'bg-neutral-900 border-neutral-800 text-neutral-300'
                      : 'bg-neutral-50 border-neutral-200/80 text-neutral-700'
                }`}>
                  <Tag className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                  <select
                    aria-label="Filter by category"
                    value={selectedCategory}
                    onChange={(e) => {
                      const nextCat = e.target.value;
                      setSelectedCategory(nextCat);
                      trackExperimentEvent('category_filter_applied', {
                        department: selectedDepartmentId,
                        category: nextCat,
                      });
                    }}
                    className={`bg-transparent text-xs font-semibold outline-none cursor-pointer max-w-[180px] sm:max-w-[250px] truncate ${
                      theme === 'dark' ? 'text-white [&>option]:bg-neutral-900 [&>optgroup]:bg-neutral-900' : 'text-neutral-900 [&>option]:bg-white [&>optgroup]:bg-white'
                    }`}
                  >
                    <option value="All">Category: All</option>
                    {selectedDepartmentId !== 'ALL' ? (
                      (PAN_AFRICAN_DEPARTMENTS.find(d => d.id === selectedDepartmentId)?.categories || []).map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))
                    ) : (
                      PAN_AFRICAN_DEPARTMENTS.map(dept => (
                        <optgroup key={dept.id} label={dept.shortName}>
                          {dept.categories.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </optgroup>
                      ))
                    )}
                  </select>
                </div>
              )}
            </div>

              {/* Sort by Dropdown */}
              <div className="relative shrink-0" ref={sortDropdownRef}>
              <button
                type="button"
                id="category-sort-dropdown-button"
                onClick={() => setIsSortDropdownOpen(!isSortDropdownOpen)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer select-none border shadow-2xs ${
                  sortBy !== 'recommended'
                    ? 'bg-[#FF6B00]/10 border-[#FF6B00]/50 text-[#FF6B00] font-bold'
                    : theme === 'dark'
                      ? 'bg-neutral-900 border-neutral-800 hover:bg-neutral-800 text-neutral-300'
                      : 'bg-neutral-50 border-neutral-200/80 hover:bg-neutral-100 text-neutral-700'
                }`}
                aria-haspopup="true"
                aria-expanded={isSortDropdownOpen}
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                <span className="text-[11px] whitespace-nowrap">
                  Sort: <strong className={sortBy !== 'recommended' ? 'text-[#FF6B00]' : theme === 'dark' ? 'text-white' : 'text-neutral-900'}>
                    {SORT_OPTIONS.find(o => o.id === sortBy)?.label || 'Recommended'}
                  </strong>
                </span>
                <ChevronDown className={`w-3 h-3 transition-transform ${isSortDropdownOpen ? 'rotate-180 text-[#FF6B00]' : 'text-neutral-400'}`} />
              </button>

              {/* Dropdown Menu */}
              {isSortDropdownOpen && (
                <div 
                  id="category-sort-dropdown-menu"
                  className={`absolute left-0 sm:left-auto sm:right-0 top-full mt-1.5 w-52 max-w-[calc(100vw-2rem)] rounded-xl shadow-xl border p-1.5 z-50 animate-fadeIn ${
                    theme === 'dark' 
                      ? 'bg-[#1e1e1e] border-neutral-700 text-white shadow-black/60' 
                      : 'bg-white border-neutral-200 text-neutral-900 shadow-slate-300/40'
                  }`}
                >
                  <div className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-neutral-400 select-none">
                    Sort Products By
                  </div>
                  <div className="space-y-0.5 mt-0.5">
                    {SORT_OPTIONS.map((opt) => {
                      const isSelected = sortBy === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          id={`sort-option-${opt.id}`}
                          onClick={() => {
                            setSortBy(opt.id);
                            setIsSortDropdownOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold text-left transition-all cursor-pointer ${
                            isSelected
                              ? theme === 'dark'
                                ? 'bg-[#FF6B00]/20 text-[#FF6B00] font-bold'
                                : 'bg-orange-50 text-[#FF6B00] font-bold'
                              : theme === 'dark'
                                ? 'hover:bg-neutral-800 text-neutral-200'
                                : 'hover:bg-neutral-100 text-neutral-700'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#FF6B00] stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
          )}

          {/* Option B: only the filters in use show, as chips; everything else lives in the filter sheet */}
          {topBarVariant === 'b' && (
            <div className="flex items-center gap-1.5 flex-wrap pb-2 min-h-[6px]">
              {effectiveSelectedState !== 'All' && (
                <button type="button" onClick={() => { handleSetSelectedState('All'); handleSetSelectedCity('All'); }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FF6B00]/12 text-[#FF6B00] cursor-pointer">
                  <MapPin className="w-3 h-3" />{effectiveSelectedCity !== 'All' ? effectiveSelectedCity : effectiveSelectedState}<X className="w-3 h-3" />
                </button>
              )}
              {selectedCategory !== 'All' && (
                <button type="button" onClick={() => setSelectedCategory('All')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FF6B00]/12 text-[#FF6B00] cursor-pointer max-w-[220px]">
                  <Tag className="w-3 h-3 shrink-0" /><span className="truncate">{selectedCategory}</span><X className="w-3 h-3 shrink-0" />
                </button>
              )}
              {sortBy !== 'recommended' && (
                <button type="button" onClick={() => setSortBy('recommended')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#FF6B00]/12 text-[#FF6B00] cursor-pointer">
                  <ArrowUpDown className="w-3 h-3" />{SORT_OPTIONS.find(o => o.id === sortBy)?.label}<X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}

          {topBarVariant === 'b' && isFilterSheetOpen && typeof document !== 'undefined' && createPortal(
            // Rendered on <body> so it sits above the bottom navigation bar (inside the header it was drawn under it,
            // which hid "Clear all" and "Show results" on phones)
            <div className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/60" onClick={() => setIsFilterSheetOpen(false)}>
              <div
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-lg rounded-t-3xl flex flex-col max-h-[85dvh] ${theme === 'dark' ? 'bg-[#141418] text-white' : 'bg-white text-neutral-900'}`}
              >
                <div className="flex-1 overflow-y-auto px-4 pt-4">
                <div className="w-10 h-1 rounded-full bg-neutral-500/40 mx-auto mb-3" />
                <div className="flex items-center justify-between mb-4">
                  <span className="font-display font-black text-base">Filters</span>
                  <button type="button" onClick={() => setIsFilterSheetOpen(false)} aria-label="Close filters" className="p-1 cursor-pointer"><X className="w-5 h-5" /></button>
                </div>

                <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">Location</span>
                <button type="button" onClick={() => { setIsFilterSheetOpen(false); setIsLocationModalOpen(true); }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-semibold mb-4 cursor-pointer ${theme === 'dark' ? 'border-neutral-800 bg-neutral-900' : 'border-neutral-200 bg-neutral-50'}`}>
                  <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[#FF6B00]" />{effectiveSelectedState === 'All' ? 'All Nigeria' : (effectiveSelectedCity !== 'All' ? `${effectiveSelectedCity}, ${effectiveSelectedState}` : effectiveSelectedState)}</span>
                  <ChevronDown className="w-4 h-4 -rotate-90 text-neutral-400" />
                </button>

                <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">Category</span>
                <select
                  aria-label="Category"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs font-semibold mb-4 cursor-pointer outline-none ${theme === 'dark' ? 'border-neutral-800 bg-neutral-900 text-white' : 'border-neutral-200 bg-neutral-50 text-neutral-900'}`}
                >
                  <option value="All">All categories</option>
                  {(selectedDepartmentId !== 'ALL'
                    ? PAN_AFRICAN_DEPARTMENTS.filter(d => d.id === selectedDepartmentId)
                    : PAN_AFRICAN_DEPARTMENTS
                  ).map(dept => (
                    <optgroup key={dept.id} label={dept.shortName}>
                      {dept.categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </optgroup>
                  ))}
                </select>

                <span className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">Sort by</span>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {SORT_OPTIONS.map(opt => (
                    <button key={opt.id} type="button" onClick={() => setSortBy(opt.id)}
                      className={`px-3 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer text-left ${sortBy === opt.id
                        ? 'border-[#FF6B00] bg-[#FF6B00]/10 text-[#FF6B00]'
                        : theme === 'dark' ? 'border-neutral-800 bg-neutral-900 text-neutral-300' : 'border-neutral-200 bg-neutral-50 text-neutral-700'}`}>
                      {opt.label}
                    </button>
                  ))}
                </div>

                </div>
                <div className={`flex gap-2 px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t ${theme === 'dark' ? 'border-neutral-800' : 'border-neutral-200'}`}>
                  <button type="button" onClick={() => { handleClearAllFilters(); setSortBy('recommended'); }}
                    className={`flex-1 py-3 rounded-xl text-xs font-bold border cursor-pointer ${theme === 'dark' ? 'border-neutral-700' : 'border-neutral-300'}`}>
                    Clear all
                  </button>
                  <button type="button" onClick={() => setIsFilterSheetOpen(false)}
                    className="flex-[2] py-3 rounded-xl text-xs font-bold bg-[#FF6B00] text-white cursor-pointer">
                    Show results
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}

          </div>
        </div>
      ) : feedMode === 'pss' ? (
        /* Rebuilt Clean & Premium PSS Top Navigation */
        <div className={`pt-2.5 px-3 sm:px-4 pb-2.5 border-b flex items-center justify-between z-20 shrink-0 select-none transition-colors ${
          theme === 'dark' ? 'bg-[#141414] border-neutral-800 text-white' : 'bg-white border-neutral-200/80 text-black'
        }`}>
          {/* Brand Identity */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setFeedMode('grid')}
              className={`p-1.5 -ml-1.5 rounded-full transition-colors cursor-pointer ${
                theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-neutral-800'
              }`}
              title="Back to Catalog"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex flex-col">
              <span className={`font-display font-black text-sm tracking-tight ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                Pay Small Small <span className="text-[#FF6B00]">PSS</span>
              </span>
              <span className="text-[10px] text-neutral-400 font-medium leading-none">
                Zero Interest Flexible Installments
              </span>
            </div>
          </div>

          {/* Utilities: Cart & Notification Bell */}
          <div className="flex items-center gap-1 shrink-0">
            {onOpenCart && (
              <button 
                onClick={onOpenCart}
                className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                  theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-black'
                }`}
                title="View Shopping Bag"
              >
                <ShoppingBag className="w-4 h-4 stroke-[1.8]" />
                {cartCount !== undefined && cartCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-[#FF6B00] text-white text-[8px] font-black rounded-full flex items-center justify-center shadow-xs">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
            {onOpenMessages && (
              <button 
                onClick={onOpenMessages}
                className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                  theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-black'
                }`}
                title="Direct Messages"
              >
                <MessageSquare className="w-4 h-4 stroke-[1.8]" />
                {unreadMessagesCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-[#FF6B00] text-white text-[8px] font-extrabold rounded-full flex items-center justify-center shadow-xs">
                    {unreadMessagesCount}
                  </span>
                )}
              </button>
            )}
            <button 
              onClick={onOpenNotifications}
              className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-black'
              }`}
            >
              <Bell className="w-4 h-4 stroke-[1.8]" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-[#FF6B00] text-white text-[8px] font-extrabold rounded-full flex items-center justify-center shadow-xs">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
            {onOpenSideMenu && (
              <button 
                type="button"
                onClick={onOpenSideMenu}
                className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                  theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-black'
                }`}
                title="Open Navigation Menu"
                aria-label="Open Navigation Menu"
              >
                <Menu className="w-4 h-4 stroke-[1.8]" />
              </button>
            )}
          </div>
        </div>
      ) : feedMode === 'top_earners' ? (
        /* Sleek Header for Top Earners */
        <div className={`pt-2.5 px-3 sm:px-4 pb-2 border-b flex items-center justify-between z-20 shrink-0 select-none ${
          theme === 'dark' ? 'bg-[#111111] border-neutral-800 text-white' : 'bg-white border-neutral-100 text-black'
        }`}>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFeedMode('grid')}
              className={`p-1.5 -ml-1.5 rounded-full transition-colors cursor-pointer ${
                theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-neutral-800'
              }`}
              title="Back to Catalog"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex flex-col">
              <span className={`font-display font-black text-sm tracking-tight ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                Top Earners <span className="text-[#FF6B00]">Leaderboard</span>
              </span>
              <span className="text-[10px] text-neutral-400 font-medium leading-none">
                Weekly Reseller Payouts
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button 
              onClick={onOpenNotifications}
              className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                theme === 'dark' ? 'hover:bg-neutral-800/60 text-white' : 'hover:bg-neutral-100 text-black'
              }`}
            >
              <Bell className="w-5 h-5 stroke-[1.5]" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#FF6B00] text-white text-[9px] font-extrabold rounded-full flex items-center justify-center shadow-lg">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
            {onOpenSideMenu && (
              <button 
                type="button"
                onClick={onOpenSideMenu}
                className={`w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                  theme === 'dark' ? 'hover:bg-neutral-800/60 text-white' : 'hover:bg-neutral-100 text-black'
                }`}
                title="Open Navigation Menu"
                aria-label="Open Navigation Menu"
              >
                <Menu className="w-5 h-5 stroke-[1.5]" />
              </button>
            )}
          </div>
        </div>
      ) : feedMode === 'tinder' ? (
        /* Sleek Clean Header for Tinder Swipe Mode */
        <div className={`pt-2.5 px-3 sm:px-4 pb-2 border-b flex items-center justify-between z-20 shrink-0 select-none transition-colors ${
          theme === 'dark' ? 'bg-[#0f0f12] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-black'
        }`}>
          {/* Brand Identity */}
          <div className="flex items-center gap-2 shrink-0">
            <img 
              src={shieldLogoImg} 
              alt="Marketplaza Logo" 
              className="w-7 h-7 rounded-xl object-contain bg-black border border-white/20 shadow-xs"
              referrerPolicy="no-referrer"
            />
            <span className={`font-display font-black text-base tracking-tight ${theme === 'dark' ? 'text-white' : 'text-black'}`}>
              Market<span className="text-[#FF6B00]">plaza</span>
            </span>
          </div>

          {/* Utilities: Location + Cart + Bell */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button 
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className={`hidden xs:flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all cursor-pointer border ${
                effectiveSelectedState !== 'All'
                  ? 'bg-[#FF6B00]/10 border-[#FF6B00]/40 text-[#FF6B00]'
                  : theme === 'dark'
                    ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                    : 'bg-neutral-100 border-neutral-200 text-neutral-700 hover:border-neutral-300'
              }`}
              title="Change Market Location"
            >
              <MapPin className="w-3 h-3 text-[#FF6B00]" />
              <span className="truncate max-w-[90px]">
                {effectiveSelectedState === 'All' ? 'All Nigeria' : effectiveSelectedState}
              </span>
            </button>

            {onOpenCart && (
              <button 
                onClick={onOpenCart}
                className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                  theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-black'
                }`}
                title="View Shopping Bag"
              >
                <ShoppingBag className="w-4 h-4 stroke-[1.8]" />
                {cartCount !== undefined && cartCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-[#FF6B00] text-white text-[8px] font-black rounded-full flex items-center justify-center shadow-xs">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
            {onOpenMessages && (
              <button 
                onClick={onOpenMessages}
                className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                  theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-black'
                }`}
                title="Direct Messages"
              >
                <MessageSquare className="w-4 h-4 stroke-[1.8]" />
                {unreadMessagesCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-[#FF6B00] text-white text-[8px] font-extrabold rounded-full flex items-center justify-center shadow-xs">
                    {unreadMessagesCount}
                  </span>
                )}
              </button>
            )}
            <button 
              onClick={onOpenNotifications}
              className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-black'
              }`}
            >
              <Bell className="w-4 h-4 stroke-[1.8]" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-[#FF6B00] text-white text-[8px] font-extrabold rounded-full flex items-center justify-center shadow-xs">
                  {unreadNotificationsCount}
                </span>
              )}
            </button>
            {onOpenSideMenu && (
              <button 
                type="button"
                onClick={onOpenSideMenu}
                className={`w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative ${
                  theme === 'dark' ? 'hover:bg-neutral-800 text-white' : 'hover:bg-neutral-100 text-black'
                }`}
                title="Open Navigation Menu"
                aria-label="Open Navigation Menu"
              >
                <Menu className="w-4 h-4 stroke-[1.8]" />
              </button>
            )}
          </div>
        </div>
      ) : null}

      {/* Main product display content area */}
      <div id="main-content-area" className={`flex-1 relative ${
        feedMode === 'tiktok' 
          ? 'overflow-hidden bg-neutral-950 flex flex-col' 
          : `overflow-y-auto ${theme === 'dark' ? 'bg-[#111111]' : 'bg-neutral-50'}`
      }`}>
        
        {/* Top Earners Live Leaderboard Screen */}
        {feedMode === 'top_earners' ? (
          <SafeSection name="TopEarners" fallback={<div className="p-8 text-center text-sm text-neutral-500">Leaderboard is unavailable right now.</div>}>
          <TopEarnersTab
            currentUser={currentUser}
            totalEarned={totalEarned}
            currencySymbol={currencySymbol}
            theme={theme}
            isFollowingSeller={isFollowingSeller}
            onToggleFollowSeller={onToggleFollowSeller}
            onViewUserProfile={onViewUserProfile}
          />
          </SafeSection>
        ) : feedMode === 'pss' ? (
          /* Full PSS (Pay Small Small) Marketplace Discovery Flow */
          <PssDiscoveryTab
            products={products}
            currencySymbol={currencySymbol}
            theme={theme}
            userPssPlans={userPssPlans}
            communityGroups={communityPssGroups}
            onSelectProduct={onSelectProduct}
            onTriggerPss={onTriggerPss || onTriggerCheckout}
            onOpenCommunityGroup={onOpenCommunityGroup}
            onOpenPlansDashboard={onOpenPssPlansDashboard}
          />
        ) : feedMode === 'tinder' ? (
          <div className="flex-1 flex flex-col h-full overflow-hidden">
            <MarketStoriesBar
              markets={markets}
              products={products}
              sponsoredCampaigns={sponsoredCampaigns}
              currencySymbol={currencySymbol}
              theme={theme}
              currentUser={currentUser}
              onOpenSell={onOpenSell}
              onSelectMarket={(m) => {
                setSelectedCategory(m.name);
                setFeedMode('grid');
                onCopyLink?.(`Browsing ${m.name}`);
              }}
              onSelectProduct={onSelectProduct}
              onTriggerCheckout={onTriggerCheckout}
            />
            <TinderProductDeck
              products={filteredProducts}
              savedProductIds={savedProductIds}
              onToggleSave={toggleSaveProduct}
              onSelectProduct={onSelectProduct}
              onTriggerCheckout={onTriggerCheckout}
              onTriggerResell={onTriggerResell}
              onTriggerPss={onTriggerPss}
              currencySymbol={currencySymbol}
              theme={theme}
              reviews={reviews}
            />
          </div>
        ) : feedMode === 'grid' ? (
          <>
            {/* Instagram-Style Nigerian Market Stories Bar */}
            <MarketStoriesBar
              markets={markets}
              products={products}
              sponsoredCampaigns={sponsoredCampaigns}
              currencySymbol={currencySymbol}
              theme={theme}
              currentUser={currentUser}
              onOpenSell={onOpenSell}
              onSelectMarket={(m) => {
                setSelectedCategory(m.name);
                onCopyLink?.(`Viewing ${m.name}`);
              }}
              onSelectProduct={onSelectProduct}
              onTriggerCheckout={onTriggerCheckout}
            />

            {/* Marketplaza Billboard on Explore Page */}
            <Billboard
              campaigns={billboardCampaigns}
              products={products}
              onSelectProduct={onSelectProduct}
              onOpenCreateAd={() => onOpenCreateBillboardAd && onOpenCreateBillboardAd()}
              onRecordImpression={(id) => onRecordBillboardImpression && onRecordBillboardImpression(id)}
              onRecordClick={(id) => onRecordBillboardClick && onRecordBillboardClick(id)}
              currencySymbol={currencySymbol}
              rotationIntervalSeconds={billboardRotationIntervalSeconds}
              maxActiveAds={billboardMaxActiveAds}
              theme={theme}
              onShowToast={onCopyLink}
            />

            {/* Empty state when no products match filters */}
            {filteredProducts.length === 0 && isLoadingListings ? (
              <div role="status" aria-live="polite" className={`flex flex-col items-center justify-center px-8 py-16 text-center ${theme === 'dark' ? 'text-white' : 'text-black'}`}>
                <div className="w-9 h-9 rounded-full border-[3px] border-[#FF6B00]/20 border-t-[#FF6B00] animate-spin mb-4" />
                <h3 className="font-display font-bold text-base">Loading products</h3>
                <p className="text-sm mt-2 max-w-xs text-neutral-500">Fetching the latest available listings.</p>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className={`flex flex-col items-center justify-center px-8 py-16 text-center transition-colors duration-300 ${
                theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-transparent text-black'
              }`}>
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
                  theme === 'dark' ? 'bg-neutral-900' : 'bg-neutral-100'
                }`}>
                  <AlertCircle className="w-8 h-8 text-neutral-400" />
                </div>
                <h3 className={`font-display font-bold text-lg ${theme === 'dark' ? 'text-white' : 'text-black'}`}>No Products Found</h3>
                <p className={`text-sm mt-2 max-w-xs ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  {effectiveSelectedState !== 'All'
                    ? `No vendors in ${effectiveSelectedCity !== 'All' ? `${effectiveSelectedCity}, ` : ''}${effectiveSelectedState} match your current filters.`
                    : `No vendors are listing items under "${selectedCategory}" that match "${searchQuery}" right now.`}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
                  {effectiveSelectedState !== 'All' && (
                    <button
                      id="empty-state-search-all-nigeria-btn"
                      type="button"
                      onClick={() => {
                        handleSetSelectedState('All');
                        handleSetSelectedCity('All');
                        onCopyLink?.('Showing products from All Nigeria');
                      }}
                      className="px-4 py-2.5 bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-bold rounded-xl hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                    >
                      Browse All Nigeria
                    </button>
                  )}
                  <button 
                    id="reset-filters-empty-btn"
                    onClick={handleClearAllFilters}
                    className="px-5 py-2.5 bg-[#FF6B00] text-white text-xs font-semibold rounded-xl hover:bg-orange-600 active:scale-95 transition-all cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                </div>
              </div>
            ) : (
          
          /* Standard responsive grid layout */
          <div className="max-w-7xl mx-auto w-full px-3.5 sm:px-6 pb-24 flex flex-col gap-3">
            {/* DepMi-Style Direct Market Sourcing & Demand Banner */}
            <div className={`p-4 sm:p-5 rounded-2xl border transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
              theme === 'dark' 
                ? 'bg-gradient-to-r from-[#17171E] via-[#131318] to-[#1A1512] border-white/10 shadow-lg' 
                : 'bg-gradient-to-r from-orange-50/70 via-white to-amber-50/60 border-orange-200/60 shadow-xs'
            }`}>
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-[#FF5B00] to-[#FF8533] flex items-center justify-center text-white shrink-0 shadow-md">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className={`text-xs sm:text-sm md:text-base font-black font-display tracking-tight ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                      Need a specific product or bulk market pricing?
                    </h3>
                    <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] font-bold">
                      Escrow Safe
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-neutral-400 mt-0.5">
                    Connect directly with verified merchants in Alaba, Balogun & Mile 12 with full buyer protection.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (onNavigateToRequests) {
                    onNavigateToRequests();
                  } else {
                    onCopyLink?.('Post a Demand feature: Tell sellers what you need!');
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#E56000] text-white text-xs font-bold tracking-tight shadow-md hover:shadow-orange-500/20 active:scale-95 transition-all cursor-pointer whitespace-nowrap self-stretch md:self-auto justify-center"
              >
                <span>Request Custom Item</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Product Cards Grid - Maximum 4 or 5 columns on desktop for spacious, high-end presentation */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-5.5 pt-1">
            {filteredProducts.map((p) => {
              const isSaved = savedProductIds.includes(p.id);
              const activeCampaign = sponsoredCampaigns.find(
                c => c.productId === p.id && c.status === 'active' && (c.analytics?.remainingBudget ?? c.budget) > 0
              );
              const isSponsored = Boolean(activeCampaign || (p as any).isSponsored);
              const isPssProduct = p.productType === 'pss' || p.isPss || !!p.pssPrice || p.category?.toLowerCase() === 'pss' || Boolean(p.isBundle);

              const handleCardProductSelect = (prod: Product) => {
                logInteraction(prod, 'view');
                if (activeCampaign) {
                  onRecordSponsoredClick?.(prod.id, activeCampaign.id);
                }
                onSelectProduct(prod);
              };

              const prodReviews = reviews.filter(r => r.productId === p.id);
              const avgRating = prodReviews.length > 0 ? (prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length).toFixed(1) : null;
              const locationInfo = getProductLocationDisplay(p);

              return (
                <div 
                  key={p.id}
                  onClick={() => handleCardProductSelect(p)}
                  className={`group rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 ease-out cursor-pointer transform-gpu hover:-translate-y-1.5 ${
                    theme === 'dark' 
                      ? 'bg-[#15151B] border border-white/[0.08] hover:border-[#FF6B00]/70 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.5)] hover:shadow-[0_16px_36px_-8px_rgba(255,107,0,0.22)] text-white' 
                      : 'bg-white border border-neutral-200/90 hover:border-[#FF6B00]/60 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_32px_-6px_rgba(0,0,0,0.12)] text-neutral-900'
                  }`}
                >
                  {/* Hero image card with refined depth and frosted glass badges */}
                  <div className={`relative aspect-[4/5] w-full overflow-hidden ${
                    theme === 'dark' ? 'bg-[#1a1a20]' : 'bg-neutral-100'
                  }`}>
                    <img 
                      src={resolveProductImageUrl(p.image) || p.image || getProductFallbackImage(p.category, p.name)} 
                      alt={p.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getProductFallbackImage(p.category, p.name);
                      }}
                      className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />

                    {/* Gradient depth scrim */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent pointer-events-none opacity-60 group-hover:opacity-40 transition-opacity duration-300" />

                    {/* Video Indicator Badge when listing includes a product video */}
                    {(p.video || p.videoUrl) && (
                      <div className="absolute bottom-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-black/75 border border-white/20 text-white text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 backdrop-blur-md shadow-sm pointer-events-none">
                        <Play className="w-2.5 h-2.5 fill-[#FF6B00] text-[#FF6B00]" />
                        <span>Video</span>
                      </div>
                    )}

                    {/* Top-Left Floating Badges */}
                    <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1 items-start pointer-events-none">
                      {p.stock === 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-neutral-900/90 text-neutral-200 border border-white/20 text-[8.5px] font-black uppercase tracking-wider shadow-sm backdrop-blur-md">
                          Sold Out
                        </span>
                      ) : isPssProduct ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#FF5B00] to-[#FF8533] text-white text-[8.5px] font-extrabold uppercase tracking-wide shadow-md flex items-center gap-1 backdrop-blur-md">
                          <Sparkles className="w-2.5 h-2.5 text-white" />
                          PSS
                        </span>
                      ) : isSponsored ? (
                        <span className="px-2 py-0.5 rounded-full bg-black/75 border border-amber-400/40 text-amber-300 text-[8.5px] font-extrabold uppercase tracking-wider shadow-sm backdrop-blur-md">
                          Ad
                        </span>
                      ) : p.isVerified ? (
                        <span className="px-2 py-0.5 rounded-full bg-blue-950/80 border border-blue-400/40 text-blue-300 text-[8.5px] font-extrabold uppercase tracking-wider shadow-sm backdrop-blur-md flex items-center gap-1">
                          <CheckCircle className="w-2.5 h-2.5" />
                          Verified
                        </span>
                      ) : null}
                    </div>

                    {/* Top-Right Frosted Glass Heart Button */}
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        const willSave = !isSaved;
                        logInteraction(p, willSave ? 'like' : 'unlike');
                        toggleSaveProduct(p.id);
                      }}
                      className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md shadow-md transition-all duration-200 active:scale-90 hover:scale-110 cursor-pointer z-10 ${
                        isSaved 
                          ? 'bg-rose-500 text-white shadow-rose-500/30 border border-rose-400/50' 
                          : 'bg-black/40 hover:bg-black/70 text-white/90 hover:text-white border border-white/20'
                      }`}
                      title={isSaved ? "Saved" : "Save"}
                    >
                      <Heart className={`w-3.5 h-3.5 transition-colors ${isSaved ? 'fill-white stroke-white' : ''}`} />
                    </button>

                    {/* Bottom-left DepMi-style Buyer Protection / Escrow badge */}
                    <div className="absolute bottom-2 left-2 z-10 pointer-events-none flex items-center gap-1">
                      <span className="px-2 py-0.5 rounded-md bg-black/65 border border-white/20 text-white/90 text-[8.5px] font-bold tracking-tight backdrop-blur-md shadow-xs flex items-center gap-1">
                        <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
                        Escrow Safe
                      </span>
                      {p.allowResellers && p.resellerProfit && p.resellerProfit > 0 && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-950/85 border border-emerald-500/40 text-emerald-300 text-[8.5px] font-extrabold tracking-tight backdrop-blur-md shadow-xs">
                          +{currencySymbol}{(p.resellerProfit ?? 0).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Seller & Market Location Tag */}
                      <div className="flex items-center justify-between gap-1 text-[10.5px] text-neutral-400 font-medium mb-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <Store className="w-3 h-3 text-[#FF6B00] shrink-0" />
                          <span className="truncate text-neutral-400 dark:text-neutral-300 font-semibold text-[11px]">
                            {p.sellerName || locationInfo.text}
                          </span>
                          {p.isVerified && (
                            <CheckCircle className="w-2.5 h-2.5 text-blue-400 shrink-0" />
                          )}
                        </div>
                        {avgRating ? (
                          <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-400/10 border border-amber-400/20 text-amber-400 shrink-0 font-bold text-[9.5px]">
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400 shrink-0" />
                            <span className="font-mono">{avgRating}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-0.5 text-[9.5px] text-neutral-500 font-mono">
                            <MapPin className="w-2.5 h-2.5 text-neutral-400 shrink-0" />
                            <span className="truncate max-w-[60px]">{locationInfo.text.split(',')[0]}</span>
                          </div>
                        )}
                      </div>

                      {/* Title */}
                      <h4 className="text-xs sm:text-[13px] font-bold line-clamp-2 leading-snug group-hover:text-[#FF6B00] transition-colors min-h-[34px]">
                        {p.name}
                      </h4>
                    </div>

                    {/* Price & Quick Add Footer */}
                    <div className={`mt-2.5 pt-2 border-t flex items-center justify-between gap-2 ${
                      theme === 'dark' ? 'border-white/[0.07]' : 'border-neutral-100'
                    }`}>
                      <div className="min-w-0">
                        <span className="text-sm sm:text-base font-black font-display tracking-tight text-neutral-900 dark:text-white truncate block">
                          {currencySymbol}{(p.price ?? 0).toLocaleString()}
                        </span>
                        {isPssProduct ? (
                          <span className="text-[9.5px] text-[#FF6B00] font-bold block tracking-tight">
                            Min. 10% Deposit
                          </span>
                        ) : p.stock > 0 && p.stock <= 5 ? (
                          <span className="text-[9.5px] text-amber-500 font-semibold block tracking-tight">
                            Only {p.stock} {p.unitOfMeasure && p.unitOfMeasure !== 'piece' ? p.unitOfMeasure : ''} left
                          </span>
                        ) : p.stock > 5 ? (
                          <span className="text-[9.5px] text-emerald-600 dark:text-emerald-400 font-semibold block tracking-tight">
                            {p.stock} {p.unitOfMeasure ? (p.unitOfMeasure === 'kg' || p.unitOfMeasure === 'litre' ? p.unitOfMeasure : p.unitOfMeasure + 's') : 'in stock'}
                          </span>
                        ) : (
                          <span className="text-[9px] text-neutral-400 block tracking-tight">
                            Verified Shop
                          </span>
                        )}
                      </div>

                      {/* Fast Add to Bag Button */}
                      <button
                        onClick={(e) => handleAddToCart(p, e)}
                        disabled={p.stock === 0}
                        className={`w-8 h-8 sm:w-8.5 sm:h-8.5 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 active:scale-90 cursor-pointer shadow-xs ${
                          p.stock === 0
                            ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-400 cursor-not-allowed'
                            : recentlyAddedId === p.id
                              ? 'bg-emerald-600 text-white shadow-emerald-600/30 scale-105'
                              : 'bg-[#FF6B00]/10 hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white border border-[#FF6B00]/20 hover:border-transparent'
                        }`}
                        title={p.stock === 0 ? "Out of Stock" : "Add to Cart"}
                      >
                        {recentlyAddedId === p.id ? (
                          <Check className="w-4 h-4 text-white stroke-[3]" />
                        ) : (
                          <ShoppingCart className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
            )}
          </>
        ) : (
          
          /* TikTok Shopping Feed Swipe mode - Scrollable, Snappable, clean, edge-to-edge full screen */
          <div className="w-full h-full flex flex-col relative bg-neutral-950 text-white overflow-hidden select-none">
            
            {/* Floating Top Navigation Overlay (Clean brand & notification bell) */}
            <div className="absolute top-0 left-0 right-0 z-30 pointer-events-none flex flex-col pt-3.5 pb-2 px-3">
              <div className="flex items-center justify-between relative w-full h-9">
                <div className="flex items-center gap-2 pointer-events-auto">
                  <img 
                    src={shieldLogoImg} 
                    alt="Marketplaza Logo" 
                    className="w-7 h-7 rounded-xl object-contain bg-black border border-white/20 shadow-xs"
                    referrerPolicy="no-referrer"
                  />
                  <span className="font-display font-black text-base tracking-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                    Market<span className="text-[#FF6B00]">plaza</span>
                  </span>
                </div>

                {/* Right Actions: Notification Bell + Menu */}
                <div className="flex items-center gap-1.5 pointer-events-auto shrink-0 -mr-1">
                  <button 
                    onClick={onOpenNotifications}
                    className="w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] hover:text-white/80"
                    title="Notifications"
                  >
                    <Bell className="w-4.5 h-4.5 stroke-[1.8]" />
                    {unreadNotificationsCount > 0 && (
                      <span className="absolute top-0.5 right-0.5 w-3.5 h-3.5 bg-[#FF6B00] text-white text-[8px] font-extrabold rounded-full flex items-center justify-center shadow-lg">
                        {unreadNotificationsCount}
                      </span>
                    )}
                  </button>
                  {onOpenSideMenu && (
                    <button 
                      type="button"
                      onClick={onOpenSideMenu}
                      className="w-8 h-8 rounded-full flex items-center justify-center active:scale-95 transition-all cursor-pointer relative text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] hover:text-white/80"
                      title="Open Navigation Menu"
                      aria-label="Open Navigation Menu"
                    >
                      <Menu className="w-4.5 h-4.5 stroke-[1.8]" />
                    </button>
                  )}
                </div>
              </div>

              {/* Location Text Indicator - Brought lower with extra margin so it never overlaps tabs */}
              {currentActiveProduct && (
                <div className="flex items-center justify-center pt-2.5 pointer-events-auto">
                  <div className="flex items-center gap-1 text-white/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]">
                    <MapPin className="w-3.5 h-3.5 text-[#FF6B00] fill-[#FF6B00]" />
                    <span className="text-[11px] font-bold tracking-wide">
                      {getProductLocationDisplay(currentActiveProduct).text}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Authentic TikTok-Style Pull-to-Refresh Indicator with Marketplaza Brand Triad: Orange • Black • White */}
            <TikTokPullToRefreshLoader
              pullDistance={pullDistance}
              isRefreshing={isRefreshing}
              threshold={18}
            />

            {/* Scrollable TikTok Snapping Container with TikTok elastic pull & snap transition */}
            <div 
              ref={tiktokContainerRef}
              onScroll={handleScroll}
              style={{
                transform: pullDistance > 0 ? `translateY(${pullDistance * 0.45}px)` : undefined,
                transition: pullDistance === 0 ? 'transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none',
                overscrollBehaviorY: 'contain'
              }}
              className={`flex-1 w-full snap-y snap-mandatory no-scrollbar relative h-full select-none overscroll-contain touch-pan-y ${
                pullDistance > 0 || isRefreshing ? 'overflow-hidden' : 'overflow-y-scroll'
              }`}
            >
              {filteredProducts.map((p, index) => {
                const isSaved = savedProductIds.includes(p.id);
                const activeCampaign = sponsoredCampaigns.find(
                  c => c.productId === p.id && c.status === 'active' && (c.analytics?.remainingBudget ?? c.budget) > 0
                );
                const isSponsored = Boolean(activeCampaign || (p as any).isSponsored);

                const handleTikTokProductSelect = (prod: Product) => {
                  logInteraction(prod, 'view');
                  if (activeCampaign) {
                    onRecordSponsoredClick?.(prod.id, activeCampaign.id);
                  }
                  onSelectProduct(prod);
                };

                const handleTikTokCheckout = (prod: Product) => {
                  const isPssProd = prod.productType === 'pss' || prod.isPss || !!prod.pssPrice || prod.category?.toLowerCase() === 'pss' || Boolean(prod.isBundle);
                  if (isPssProd) {
                    logInteraction(prod, 'pss');
                    if (activeCampaign) {
                      onRecordSponsoredClick?.(prod.id, activeCampaign.id);
                    }
                    if (onTriggerPss) {
                      onTriggerPss(prod);
                      return;
                    }
                  }
                  logInteraction(prod, 'buy');
                  if (activeCampaign) {
                    onRecordSponsoredClick?.(prod.id, activeCampaign.id);
                  }
                  onTriggerCheckout(prod);
                };

                const handleTikTokResell = (prod: Product) => {
                  logInteraction(prod, 'resell');
                  if (activeCampaign) {
                    onRecordSponsoredClick?.(prod.id, activeCampaign.id);
                  }
                  onTriggerResell(prod);
                };

                // Real counts only (made-up numbers here were fake social proof)
                const likesCount = Number((p as any).likesCount ?? (p as any).likes_count ?? (p as any).saves ?? 0) || 0;
                const commentsCount = 0;
                const sharesCount = Number((p as any).sharesCount ?? (p as any).shares_count ?? 0) || 0;

                return (
                  <div 
                    key={p.id}
                    className="w-full h-full shrink-0 snap-start snap-always relative flex flex-col justify-end p-4 pb-6"
                  >
                    {/* Hero Full Image Background Carousel */}
                    <ProductCarouselMedia 
                      product={p} 
                      onSelectProduct={handleTikTokProductSelect} 
                      aspectRatio="full" 
                      isActive={index === activeTikTokIndex}
                    />
                    
                    {/* Bottom gradient mask for text readability */}
                    <div className="absolute inset-x-0 bottom-0 h-96 bg-gradient-to-t from-black/90 via-black/35 to-transparent pointer-events-none"></div>

                    {/* Right-aligned Floating Interaction Bar */}
                    <div className="absolute right-3.5 bottom-8 flex flex-col gap-4 items-center z-20">
                      
                      {/* Save button with count */}
                      <div className="flex flex-col items-center">
                        <button 
                          onClick={() => {
                            const willSave = !isSaved;
                            logInteraction(p, willSave ? 'like' : 'unlike');
                            toggleSaveProduct(p.id);
                          }}
                          className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md shadow-lg transition-all active:scale-90 cursor-pointer border ${
                            isSaved 
                              ? 'bg-[#FF6B00] border-[#FF6B00] text-white' 
                              : 'bg-black/45 border-white/10 text-white hover:bg-black/60'
                          }`}
                        >
                          <Heart className={`w-5 h-5 ${isSaved ? 'fill-white' : ''}`} />
                        </button>
                        <span className="text-[10px] font-bold mt-1 text-white/90 drop-shadow-md">
                          {isSaved ? likesCount + 1 : likesCount}
                        </span>
                      </div>

                      {/* Comment button with genuine product reviews */}
                      <div className="flex flex-col items-center">
                        <button 
                          onClick={() => {
                            logInteraction(p, 'comment');
                            setSelectedProductForReviews(p);
                          }}
                          className="w-11 h-11 rounded-full bg-black/45 hover:bg-black/60 border border-white/10 text-white flex items-center justify-center backdrop-blur-md shadow-lg transition-all active:scale-90 cursor-pointer"
                        >
                          <MessageCircle className="w-5 h-5" />
                        </button>
                        <span className="text-[10px] font-bold mt-1 text-white/90 drop-shadow-md">
                          {(() => {
                            const prodReviews = reviews.filter(r => r.productId === p.id);
                            return prodReviews.length > 0 ? prodReviews.length : commentsCount;
                          })()}
                        </span>
                      </div>

                      {/* Share button with upgraded Share Bottom Sheet */}
                      <div className="flex flex-col items-center">
                        <button 
                          onClick={() => {
                            logInteraction(p, 'share');
                            if (onOpenShare) {
                              onOpenShare(p);
                            } else {
                              copyToClipboard(`${window.location.origin}/product/${p.id}`);
                              if (onCopyLink) {
                                onCopyLink("Listing link copied! Share to earn resell commission.");
                              }
                            }
                          }}
                          className="w-11 h-11 rounded-full bg-black/45 hover:bg-black/60 border border-white/10 text-white flex items-center justify-center backdrop-blur-md shadow-lg transition-all active:scale-90 cursor-pointer"
                          title="Share Product"
                        >
                          <Share2 className="w-5 h-5" />
                        </button>
                        <span className="text-[10px] font-bold mt-1 text-white/90 drop-shadow-md">
                          {sharesCount}
                        </span>
                      </div>

                      {/* Save Flag / Bookmark */}
                      <div className="flex flex-col items-center">
                        <button 
                          onClick={() => {
                            const willSave = !isSaved;
                            logInteraction(p, willSave ? 'like' : 'unlike');
                            toggleSaveProduct(p.id);
                            if (onCopyLink) {
                              onCopyLink(isSaved ? "Removed from list" : "Saved to your list");
                            }
                          }}
                          className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md shadow-lg transition-all active:scale-90 cursor-pointer border ${
                            isSaved 
                              ? 'bg-amber-500 border-amber-500 text-white' 
                              : 'bg-black/45 border-white/10 text-white'
                          }`}
                        >
                          <Bookmark className={`w-5 h-5 ${isSaved ? 'fill-white' : ''}`} />
                        </button>
                      </div>

                    </div>

                    {/* Bottom Left Content Panel */}
                    <div className="absolute bottom-4 left-4 right-16 sm:right-18 z-10 text-left flex flex-col gap-2.5">
                      
                      {/* Vendor Identification Row */}
                      <div className="flex items-center gap-2">
                        <div 
                          onClick={() => onViewUserProfile?.({
                            name: p.sellerName,
                            id: p.sellerId,
                            avatar: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80`,
                            isVerified: p.isVerified,
                            sellerRole: p.isPremiumSeller ? 'premium' : 'regular'
                          })}
                          className="w-9 h-9 rounded-full border border-white/30 overflow-hidden bg-neutral-800 p-0.5 relative shrink-0 cursor-pointer hover:opacity-90 transition-opacity"
                        >
                          <img 
                            src={`https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80`} 
                            alt={p.sellerName}
                            className="w-full h-full object-cover rounded-full"
                          />
                        </div>
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span 
                              onClick={() => onViewUserProfile?.({
                                name: p.sellerName,
                                id: p.sellerId,
                                avatar: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80`,
                                isVerified: p.isVerified,
                                sellerRole: p.isPremiumSeller ? 'premium' : 'regular'
                              })}
                              className="text-[11px] font-extrabold text-white tracking-tight drop-shadow cursor-pointer hover:underline"
                            >
                              {p.sellerName}
                            </span>
                            
                            {/* TikTok-Style Circular + Follow Button */}
                            {onToggleFollowSeller && (
                              <TikTokFollowButton
                                isFollowing={isFollowingSeller ? isFollowingSeller(p.sellerName) : false}
                                onToggleFollow={(e) => {
                                  e?.stopPropagation();
                                  onToggleFollowSeller(p.sellerName, p.sellerId);
                                }}
                                size="xs"
                              />
                            )}

                            <GenesisShieldBadge sellerId={p.sellerId} sellerName={p.sellerName} isGenesisMember={p.isGenesisMember} size="xs" />
                            {p.isPremiumSeller && (
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            )}
                            {isSponsored && (
                              <span className="text-[8.5px] font-bold text-amber-300/90 tracking-wide lowercase opacity-90 drop-shadow-xs">
                                (sponsored)
                              </span>
                            )}
                          </div>
                          {p.isPremiumSeller && (
                            <span className="text-[9px] text-amber-400 font-bold tracking-wider uppercase drop-shadow-sm">
                              Subscribed Seller
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Product Name Display */}
                      <h3 
                        onClick={() => handleTikTokProductSelect(p)}
                        className="text-[15px] font-black text-white tracking-tight leading-snug cursor-pointer hover:underline drop-shadow"
                      >
                        {p.name}
                      </h3>

                      {/* Product Price */}
                      <div className="text-lg font-black text-white font-display drop-shadow flex items-baseline gap-1.5">
                        <span>{currencySymbol}{(p.price ?? 0).toLocaleString()}</span>
                      </div>

                      {/* Screenshot-aligned Security & Delivery Badges */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        {(p.productType === 'pss' || p.isPss || !!p.pssPrice || p.category?.toLowerCase() === 'pss' || Boolean(p.isBundle)) && (
                          <span className="text-[9px] font-black bg-[#FF6B00] text-white px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                            <Sparkles className="w-3 h-3 fill-white text-white" />
                            {p.isBundle ? 'Community Bundle' : 'Pay Small Small'}
                          </span>
                        )}
                        {p.stock === 0 && (
                          <span className="text-[9px] font-bold bg-red-600 text-white border border-red-500/30 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                            OUT OF STOCK
                          </span>
                        )}
                        <span className="text-[9px] font-bold bg-[#FF6B00]/25 backdrop-blur-sm text-orange-200 border border-orange-500/30 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                          <Flame className="w-3 h-3 text-orange-400 fill-orange-400" />
                          {p.unitsSold >= 1000 ? (p.unitsSold / 1000).toFixed(1).replace(/\.0$/, '') + 'K' : p.unitsSold} sold
                        </span>
                        <span className="text-[9px] font-bold bg-white/10 backdrop-blur-sm text-white/90 border border-white/15 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                          <ShieldCheck className="w-3 h-3 text-orange-400" />
                          Fast Delivery
                        </span>
                        {p.isBusinessVerified && (
                          <span className="text-[9px] font-bold bg-emerald-500/20 backdrop-blur-sm text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                            <Check className="w-3 h-3 text-emerald-400 stroke-[3]" />
                            Trusted Seller
                          </span>
                        )}
                        {(() => {
                          const escrowBadgeVariant = getEscrowBadgeVariant();
                          if (escrowBadgeVariant === 'escrow_pill_visible') {
                            return (
                              <span className="text-[9px] font-bold bg-emerald-500/20 backdrop-blur-sm text-emerald-300 border border-emerald-500/40 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                                Escrow Protected
                              </span>
                            );
                          }
                          if (escrowBadgeVariant === 'verified_market_pill') {
                            return (
                              <span className="text-[9px] font-bold bg-sky-500/20 backdrop-blur-sm text-sky-300 border border-sky-500/40 px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                                <Store className="w-3 h-3 text-sky-400" />
                                Verified Market Shop
                              </span>
                            );
                          }
                          return null;
                        })()}
                      </div>

                      {/* CTA Action Panel - Add to Cart | BUY NOW (Center & Bigger) | Resell & Earn */}
                      <div className={`grid ${p.allowResellers ? 'grid-cols-[1fr_1.45fr_1fr]' : 'grid-cols-[1fr_1.45fr]'} items-center gap-1.5 sm:gap-2 mt-2 max-w-md w-full`}>
                        {/* 1. Add to Cart (Left) */}
                        <button 
                          onClick={() => {
                            if (p.stock === 0) return;
                            handleAddToCart(p);
                          }}
                          disabled={p.stock === 0}
                          className={`h-9 sm:h-10 px-1 sm:px-2 rounded-full font-bold text-[9px] sm:text-[10px] tracking-tight shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap overflow-hidden select-none ${
                            p.stock === 0 
                              ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed opacity-60' 
                              : recentlyAddedId === p.id
                                ? 'bg-emerald-600 text-white'
                                : 'bg-neutral-900/90 hover:bg-black text-white border border-white/20 backdrop-blur-md'
                          }`}
                          title="Add to Cart"
                        >
                          {recentlyAddedId === p.id ? (
                            <>
                              <Check className="w-3 h-3 text-white stroke-[3] shrink-0" />
                              <span className="whitespace-nowrap">Added!</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="w-3 h-3 shrink-0" />
                              <span className="whitespace-nowrap">Add to Cart</span>
                            </>
                          )}
                        </button>

                        {/* 2. BUY NOW / Start PSS (Middle - Bigger & Prominent) */}
                        {(p.productType === 'pss' || p.isPss || !!p.pssPrice || p.category?.toLowerCase() === 'pss' || Boolean(p.isBundle)) ? (
                          <button 
                            id={`pss-btn-tiktok-${p.id}`}
                            onClick={() => {
                              if (p.stock === 0) return;
                              logInteraction(p, 'pss');
                              if (activeCampaign) {
                                onRecordSponsoredClick?.(p.id, activeCampaign.id);
                              }
                              if (onTriggerPss) {
                                onTriggerPss(p);
                              } else {
                                handleTikTokCheckout(p);
                              }
                            }}
                            disabled={p.stock === 0}
                            className={`h-11 sm:h-12 px-2 sm:px-3 rounded-full font-black text-[11px] sm:text-xs tracking-wider uppercase shadow-xl transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap overflow-hidden ring-2 ring-[#FF6B00]/40 ${
                              p.stock === 0 
                                ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed opacity-60' 
                                : 'bg-[#FF6B00] hover:bg-[#E56000] text-white'
                            }`}
                          >
                            <Sparkles className="w-3.5 h-3.5 fill-white shrink-0" />
                            <span className="whitespace-nowrap">{p.stock === 0 ? 'Out of Stock' : 'Start PSS'}</span>
                          </button>
                        ) : (
                          <button 
                            onClick={() => p.stock !== 0 && handleTikTokCheckout(p)}
                            disabled={p.stock === 0}
                            className={`h-11 sm:h-12 px-2 sm:px-3 rounded-full font-black text-[11px] sm:text-xs tracking-wider uppercase shadow-xl transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap overflow-hidden ring-2 ring-white/30 ${
                              p.stock === 0 
                                ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed opacity-60' 
                                : 'bg-white hover:bg-neutral-100 text-black'
                            }`}
                          >
                            <span className="whitespace-nowrap">{p.stock === 0 ? 'Out of Stock' : 'BUY NOW'}</span>
                          </button>
                        )}

                        {/* 3. Resell & Earn (Right) */}
                        {p.allowResellers && (
                          <button 
                            onClick={() => p.stock !== 0 && handleTikTokResell(p)}
                            disabled={p.stock === 0}
                            className={`h-9 sm:h-10 px-1 sm:px-2 rounded-full font-bold text-[9px] sm:text-[10px] tracking-tight shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap overflow-hidden select-none ${
                              p.stock === 0
                                ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed opacity-60'
                                : 'bg-[#FF6B00] hover:bg-orange-600 text-white'
                            }`}
                            title="Resell & Earn"
                          >
                            <Repeat className="w-3 h-3 shrink-0" />
                            <span className="whitespace-nowrap">Resell & Earn</span>
                          </button>
                        )}
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Live Web Speech API voice search overlay */}
      {showMicOverlay && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[120] flex flex-col items-center justify-center text-white px-8">
          <button
            type="button"
            onClick={stopMicSearch}
            aria-label="Close voice search"
            className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="relative flex items-center justify-center">
            {!voiceError && (
              <div className="w-20 h-20 bg-[#FF6B00] rounded-full flex items-center justify-center animate-ping absolute opacity-40"></div>
            )}
            <div className="w-20 h-20 bg-[#FF6B00] rounded-full flex items-center justify-center relative shadow-lg">
              <Volume2 className="w-10 h-10 text-white" />
            </div>
          </div>

          <h3 className="font-display font-bold text-lg mt-8">
            {voiceError ? 'Voice Search Paused' : 'Listening to Street Buzz...'}
          </h3>
          <p className="text-xs text-white/70 mt-2 text-center max-w-xs">
            {voiceError || 'Speak a product name, market name, or category now.'}
          </p>

          {voiceTranscript && !voiceError && (
            <span className="text-sm text-orange-300 font-mono font-bold mt-6 bg-orange-950/60 px-4 py-2 rounded-full border border-orange-500/40 max-w-xs text-center">
              "{voiceTranscript}"
            </span>
          )}

          <div className="flex items-center gap-3 mt-8">
            {voiceError && (
              <button
                type="button"
                onClick={handleMicSearch}
                className="px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-bold cursor-pointer"
              >
                Try Again
              </button>
            )}
            <button
              type="button"
              onClick={stopMicSearch}
              className="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Camera search overlay simulation */}
      {showCameraOverlay && (
        <div className="absolute inset-0 bg-neutral-900 z-50 flex flex-col justify-between text-white pb-10">
          <div className="pt-10 px-6 flex justify-between items-center bg-black/40">
            <span className="text-xs font-bold tracking-widest uppercase text-white/80">Marketplaza Lens AI</span>
            <button onClick={() => setShowCameraOverlay(false)} className="text-white">
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="relative w-72 h-72 border-[3px] border-dashed border-orange-500 rounded-2xl mx-auto my-auto flex items-center justify-center">
            <div className="absolute inset-0 bg-orange-500/10 animate-pulse-subtle"></div>
            <Camera className="w-14 h-14 text-orange-400 opacity-60" />
            <span className="absolute bottom-4 text-[10px] text-white/80 font-bold bg-black/60 px-3 py-1 rounded-md">
              Align product thumbnail image
            </span>
          </div>

          <div className="text-center px-8">
            <h3 className="text-sm font-bold">Scanning Local Fabrics & Spices...</h3>
            <p className="text-xs text-white/50 mt-1">Recognizing texture and traditional color patterns.</p>
          </div>
        </div>
      )}

      {/* Product Reviews Bottom Sheet */}
      {selectedProductForReviews && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-end justify-center animate-fadeIn">
          {/* Click outside to close */}
          <div className="absolute inset-0" onClick={() => setSelectedProductForReviews(null)}></div>
          
          <motion.div 
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 350 }}
            className={`w-full max-w-md rounded-t-[32px] p-5 pb-8 relative z-10 shadow-2xl flex flex-col max-h-[70%] ${
              theme === 'dark' || feedMode === 'tiktok'
                ? 'bg-[#161616] border-t border-neutral-800 text-white' 
                : 'bg-white border-t border-neutral-100 text-neutral-900'
            }`}
          >
            {/* Top Indicator bar */}
            <div className="w-12 h-1.5 bg-neutral-300 dark:bg-neutral-700 rounded-full mx-auto mb-4 shrink-0"></div>
            
            {/* Header */}
            <div className="flex justify-between items-start mb-4 shrink-0 text-left">
              <div>
                <h3 className="text-xs font-black uppercase tracking-widest text-[#FF6B00]">Street Buzz Feedback</h3>
                <h4 className="text-sm font-black truncate max-w-[280px] mt-0.5">{selectedProductForReviews.name}</h4>
                {(() => {
                  const prodReviews = reviews.filter(r => r.productId === selectedProductForReviews.id);
                  if (prodReviews.length === 0) return <p className="text-[10px] text-neutral-400 mt-1">Authentic buyer transparency</p>;
                  const avgRating = (prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length).toFixed(1);
                  return (
                    <div className="flex items-center gap-1.5 mt-1 bg-amber-500/10 px-2 py-0.5 rounded-lg w-max border border-amber-500/20">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400 inline shrink-0" />
                      <span className="text-xs font-black text-amber-500">{avgRating}</span>
                      <span className="text-[9.5px] text-neutral-400 font-medium font-sans">({prodReviews.length} verified ratings)</span>
                    </div>
                  );
                })()}
              </div>
              <button 
                onClick={() => setSelectedProductForReviews(null)}
                className={`p-1.5 rounded-full transition-all hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer ${
                  theme === 'dark' || feedMode === 'tiktok' ? 'text-white' : 'text-neutral-500'
                }`}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Reviews List */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1.5 no-scrollbar">
              {(() => {
                const prodReviews = reviews.filter(r => r.productId === selectedProductForReviews.id);
                if (prodReviews.length === 0) {
                  return (
                    <div className="text-center py-10 space-y-2">
                      <MessageCircle className="w-10 h-10 text-neutral-300 dark:text-neutral-700 mx-auto" />
                      <p className="text-xs text-neutral-400 italic font-medium px-4">
                        No verified buyer reviews yet for this product. Be the first to buy and share authentic feedback!
                      </p>
                    </div>
                  );
                }

                return prodReviews.map((rev) => (
                  <div 
                    key={rev.id} 
                    className={`rounded-2xl p-3.5 text-left space-y-1.5 border transition-all ${
                      theme === 'dark' || feedMode === 'tiktok'
                        ? 'bg-[#1d1d1d] border-neutral-800/60' 
                        : 'bg-neutral-50 border-neutral-100/60'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-black flex items-center gap-1">
                        <span className={theme === 'dark' || feedMode === 'tiktok' ? 'text-neutral-100' : 'text-neutral-850'}>
                          {rev.buyerName}
                        </span>
                        <span className="text-[8px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full font-black uppercase">Verified Buyer</span>
                      </span>
                      <span className="text-[9px] text-neutral-400 font-mono">{rev.date}</span>
                    </div>
                    
                    <div className="flex items-center gap-0.5 text-xs text-amber-500">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className={`w-3 h-3 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'fill-neutral-700 text-neutral-700'}`} />
                      ))}
                    </div>

                    <p className={`text-xs leading-relaxed font-sans ${
                      theme === 'dark' || feedMode === 'tiktok' ? 'text-neutral-300' : 'text-neutral-650'
                    }`}>
                      {rev.text}
                    </p>
                  </div>
                ));
              })()}
            </div>
          </motion.div>
        </div>
      )}

      {/* Location Filter Modal (Sheet) for Browsing by City or State */}
      <LocationFilterModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        selectedState={effectiveSelectedState}
        onSelectState={handleSetSelectedState}
        selectedCity={effectiveSelectedCity}
        onSelectCity={handleSetSelectedCity}
        products={products}
        theme={theme}
        onShowToast={onCopyLink}
      />

    </div>
  );
}

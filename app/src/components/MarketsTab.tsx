import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MapPin, Star, Users, ArrowLeft, Heart,
  Flame, Search, ChevronRight, Locate,
  SlidersHorizontal, ChevronDown, Check, Store,
  ShoppingBag, ShieldCheck, Tag, Share2, Sparkles, ShoppingCart, Repeat,
  Globe, Building2, Plus, Send, CheckCircle2, X
} from 'lucide-react';
import api from '../services/apiClient';
import { Market, Product, ProductReview, SponsoredProductCampaign } from '../types';
import { getProductFallbackImage } from '../utils/imageUrl';

const NIGERIAN_STATES = [
  'All States',
  'Abia State',
  'Adamawa State',
  'Akwa Ibom State',
  'Anambra State',
  'Bauchi State',
  'Bayelsa State',
  'Benue State',
  'Borno State',
  'Cross River State',
  'Delta State',
  'Ebonyi State',
  'Edo State',
  'Ekiti State',
  'Enugu State',
  'FCT Abuja',
  'Gombe State',
  'Imo State',
  'Jigawa State',
  'Kaduna State',
  'Kano State',
  'Katsina State',
  'Kebbi State',
  'Kogi State',
  'Kwara State',
  'Lagos State',
  'Nasarawa State',
  'Niger State',
  'Ogun State',
  'Ondo State',
  'Osun State',
  'Oyo State',
  'Plateau State',
  'Rivers State',
  'Sokoto State',
  'Taraba State',
  'Yobe State',
  'Zamfara State'
];
import { formatPrice } from '../utils/currency';
import { ProductCarouselMedia } from './ProductCarouselMedia';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { ShopStorefrontBanner } from './ShopStorefrontBanner';
import {
  getUserAffinityProfile,
  sortShopsWithPersonalization,
  recordProductInteraction,
  recordSearchQueryInteraction,
  UserAffinityProfile
} from '../utils/personalization';

interface MarketsTabProps {
  markets: Market[];
  products: Product[];
  onSelectProduct: (p: Product) => void;
  savedProductIds: string[];
  toggleSaveProduct: (id: string) => void;
  onTriggerCheckout: (p: Product) => void;
  onAddToCart?: (p: Product) => void;
  onOpenCart?: () => void;
  cartCount?: number;
  onTriggerResell: (p: Product) => void;
  onTriggerPss?: (p: Product) => void;
  currencySymbol: string;
  reviews?: ProductReview[];
  theme?: 'light' | 'dark';
  sponsoredCampaigns?: SponsoredProductCampaign[];
  onRecordSponsoredClick?: (productId: string, campaignId?: string) => void;
  onOpenShare?: (p: Product) => void;
}

export function MarketsTab({
  markets,
  products,
  onSelectProduct,
  savedProductIds,
  toggleSaveProduct,
  onTriggerCheckout,
  onAddToCart,
  onOpenCart,
  cartCount,
  onTriggerResell,
  onTriggerPss,
  currencySymbol,
  reviews = [],
  theme = 'light',
  sponsoredCampaigns = [],
  onRecordSponsoredClick,
  onOpenShare
}: MarketsTabProps) {
  // Navigation hierarchy:
  // - Level 1: selectedMarketId === null (Browse physical markets)
  // - Level 2: selectedMarketId !== null, selectedShopId === null (Explore shops in selected market)
  // - Level 3: selectedMarketId !== null, selectedShopId !== null (Discover products of selected shop)
  const [selectedMarketId, setSelectedMarketId] = useState<string | null>(null);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const handleAddToCart = (product: Product) => {
    if (product.stock === 0) return;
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
  const [selectedShopName, setSelectedShopName] = useState<string | null>(null);
  const [inShopSearchQuery, setInShopSearchQuery] = useState<string>('');

  const [viewAllMarkets, setViewAllMarkets] = useState<boolean>(false);
  const [activeHorizontalMarketId, setActiveHorizontalMarketId] = useState<string>('m1');

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<string>('Ikeja, Lagos');
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [savedMarketIds, setSavedMarketIds] = useState<string[]>(['m1', 'm6']);
  const [localToast, setLocalToast] = useState<string | null>(null);

  // Market Type Filter: 'physical' or 'virtual' ("Hold the Corner")
  const [marketType, setMarketType] = useState<'physical' | 'virtual'>('physical');
  const [isMarketTypeDropdownOpen, setIsMarketTypeDropdownOpen] = useState<boolean>(false);

  // Wafita by State
  const [selectedState, setSelectedState] = useState<string>('All States');

  // Request for Market Modal / Screen
  const [isRequestMarketOpen, setIsRequestMarketOpen] = useState<boolean>(false);
  const [requestFormData, setRequestFormData] = useState({
    market_name: '',
    market_type: 'physical' as 'physical' | 'virtual',
    state: 'Lagos State',
    lga: '',
    address: '',
    landmark_details: '',
    estimated_stalls: ''
  });
  const [isSubmittingRequest, setIsSubmittingRequest] = useState<boolean>(false);
  const [requestSubmittedResult, setRequestSubmittedResult] = useState<any | null>(null);
  const [requestFormError, setRequestFormError] = useState<string | null>(null);

  const handleMarketRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestFormError(null);

    if (!requestFormData.market_name.trim()) {
      setRequestFormError('Market name is required.');
      return;
    }
    if (!requestFormData.state.trim()) {
      setRequestFormError('State is required.');
      return;
    }
    if (!requestFormData.lga.trim()) {
      setRequestFormError('Local Government Area (LGA) is required.');
      return;
    }
    if (!requestFormData.address.trim()) {
      setRequestFormError('Street address / location is required.');
      return;
    }

    setIsSubmittingRequest(true);
    try {
      const res = await api.post('markets/requestMarket', {
        market_name: requestFormData.market_name.trim(),
        state: requestFormData.state.trim(),
        lga: requestFormData.lga.trim(),
        address: requestFormData.address.trim(),
        landmark_details: requestFormData.landmark_details.trim() || undefined,
        estimated_stalls: Number(requestFormData.estimated_stalls) || 0,
        market_type: requestFormData.market_type
      });

      if (res.status && res.data) {
        setRequestSubmittedResult(res.data);
        triggerLocalToast('Market request submitted for review');
      } else {
        setRequestFormError(res.message || 'Unable to submit market request. Please try again.');
      }
    } catch (err: any) {
      setRequestFormError(err.message || 'Network error submitting market request.');
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  // Behavioral affinity profile for dynamic shop & market personalization
  const [affinityProfile, setAffinityProfile] = useState<UserAffinityProfile>(() => getUserAffinityProfile());

  useEffect(() => {
    // Refresh profile on mount or tab focus
    setAffinityProfile(getUserAffinityProfile());
  }, []);

  const triggerLocalToast = (msg: string) => {
    setLocalToast(msg);
    setTimeout(() => {
      setLocalToast(prev => prev === msg ? null : prev);
    }, 2500);
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val.trim().length >= 2) {
      const updated = recordSearchQueryInteraction(val, products);
      setAffinityProfile({ ...updated });
    }
  };

  const handleEnterShop = (sellerId: string, sellerName: string, category?: string) => {
    const sampleProd = products.find(p => p.sellerId === sellerId || (p.sellerName && p.sellerName.toLowerCase() === sellerName.toLowerCase()));
    if (sampleProd) {
      const updated = recordProductInteraction(sampleProd, 'view');
      setAffinityProfile({ ...updated });
    }
    setSelectedShopId(sellerId);
    setSelectedShopName(sellerName);
  };

  const handleProductAction = (product: Product, action: () => void, type: 'view' | 'like' | 'buy' | 'resell' = 'view') => {
    const updated = recordProductInteraction(product, type);
    setAffinityProfile({ ...updated });
    action();
  };

  const handleSelectMarket = (marketId: string | null) => {
    setSelectedMarketId(marketId);
    setSelectedShopId(null);
    setSelectedShopName(null);
  };

  const handleUseLocation = () => {
    setIsLocating(true);
    triggerLocalToast("Scanning GPS satellite signals...");
    setTimeout(() => {
      setIsLocating(false);
      setSelectedLocation("Balogun Way, Lagos");
      triggerLocalToast("Location pinned to closest market zone!");
    }, 1200);
  };

  const toggleSaveMarket = (marketId: string, name: string) => {
    const isSaved = savedMarketIds.includes(marketId);
    if (isSaved) {
      setSavedMarketIds(prev => prev.filter(id => id !== marketId));
      triggerLocalToast(`Removed ${name} from favorites`);
    } else {
      setSavedMarketIds(prev => [...prev, marketId]);
      triggerLocalToast(`Saved ${name} to favorites!`);
    }
  };

  // Helper to calculate shops & products inside a physical market dynamically
  const getMarketStats = (marketId: string) => {
    const mProducts = products.filter(p => p.marketId === marketId && !p.isPaused);
    const uniqueSellers = Array.from(new Set(mProducts.map(p => p.sellerId || p.sellerName)));
    const dynamicShopsCount = uniqueSellers.length;
    const dynamicProductsCount = mProducts.length;

    return {
      shopsCount: dynamicShopsCount,
      productsCount: dynamicProductsCount,
      dynamicSellers: uniqueSellers,
      dynamicProducts: mProducts
    };
  };

  // Markets list only real sellers whose listings are placed in that market; no placeholder shops
  const getPredefinedShops = (_marketId: string): Array<{
    sellerId: string; sellerName: string; isPremiumSeller: boolean; description: string; rating: number; category: string;
  }> => [];

  // Unified query engine for Markets & Shops (Scalable with result limits)
  const searchResults = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return { markets: [], shops: [] };

    // 1. Query markets matching type, state, and search term (limited to 10 for performance)
    const matchingMarkets = markets.filter(m => {
      const itemType = m.marketType || 'physical';
      if (itemType !== marketType) return false;

      if (selectedState !== 'All States') {
        const normSelected = selectedState.toLowerCase().replace(' state', '').trim();
        const normMarketState = (m.state || '').toLowerCase().replace(' state', '').trim();
        const normCity = (m.city || '').toLowerCase();
        if (!normMarketState.includes(normSelected) && !normCity.includes(normSelected)) {
          return false;
        }
      }

      return (
        m.name.toLowerCase().includes(term) ||
        m.state.toLowerCase().includes(term) ||
        m.city.toLowerCase().includes(term) ||
        m.location.toLowerCase().includes(term)
      );
    }).slice(0, 10);

    // 2. Gather candidate shops from markets & products
    const shopMap = new Map<string, {
      sellerId: string;
      sellerName: string;
      isPremiumSeller: boolean;
      description: string;
      category: string;
      rating: number;
      marketId?: string | null;
      marketName?: string | null;
      location: string;
      locationDisplay: string;
      productsCount: number;
      previewProducts: Product[];
    }>();

    // A. Predefined market shops
    markets.forEach(m => {
      const predefined = getPredefinedShops(m.id);
      const locName = m.state.replace(' State', '') || m.city;
      predefined.forEach(shop => {
        const key = `${shop.sellerId}_${m.id}`;
        const shopProducts = products.filter(
          p => Boolean(p.marketId) && p.marketId === m.id && (p.sellerId === shop.sellerId || (p.sellerName && p.sellerName.toLowerCase() === shop.sellerName.toLowerCase())) && !p.isPaused
        );
        if (shopProducts.length === 0) return;
        shopMap.set(key, {
          sellerId: shop.sellerId,
          sellerName: shop.sellerName,
          isPremiumSeller: Boolean(shop.isPremiumSeller),
          description: shop.description || `Active merchant shop inside ${m.name}`,
          category: shop.category || (shopProducts[0]?.category || 'Fashion'),
          rating: shop.rating || 0,
          marketId: m.id,
          marketName: m.name,
          location: locName,
          locationDisplay: `Shop · ${m.name} · ${locName}`,
          productsCount: shopProducts.length,
          previewProducts: shopProducts.slice(0, 3)
        });
      });
    });

    // B. Dynamic shops from products (including street / independent sellers)
    products.forEach(p => {
      if (!p.sellerName && !p.sellerId) return;
      const sId = p.sellerId || p.sellerName;
      const mId = p.marketId || null;
      const key = `${sId}_${mId || 'independent'}`;

      if (!shopMap.has(key)) {
        if (mId) {
          const m = markets.find(item => item.id === mId);
          if (m) {
            const locName = m.state.replace(' State', '') || m.city;
            const shopProducts = products.filter(item => item.marketId === mId && (item.sellerId === sId || item.sellerName === p.sellerName) && !item.isPaused);
            shopMap.set(key, {
              sellerId: sId,
              sellerName: p.sellerName || 'Merchant Shop',
              isPremiumSeller: Boolean(p.isPremiumSeller),
              description: `Active merchant shop listed inside ${m.name}`,
              category: p.category || 'Fashion',
              rating: 0,
              marketId: m.id,
              marketName: m.name,
              location: locName,
              locationDisplay: `Shop · ${m.name} · ${locName}`,
              productsCount: shopProducts.length,
              previewProducts: shopProducts.slice(0, 3)
            });
          }
        } else {
          // Independent / Street Seller Shop (never associated with a physical market)
          const locName = p.lga ? `${p.lga}, ${p.state || ''}`.trim() : (p.state || 'Nigeria');
          const shopProducts = products.filter(item => !item.marketId && (item.sellerId === sId || item.sellerName === p.sellerName) && !item.isPaused);
          shopMap.set(key, {
            sellerId: sId,
            sellerName: p.sellerName || 'Independent Merchant',
            isPremiumSeller: Boolean(p.isPremiumSeller),
            description: `Independent merchant shop in ${locName}`,
            category: p.category || 'General',
            rating: 0,
            marketId: null,
            marketName: null,
            location: locName,
            locationDisplay: `Shop · ${locName}`,
            productsCount: shopProducts.length,
            previewProducts: shopProducts.slice(0, 3)
          });
        }
      }
    });

    // C. Search matching shops (bounded to top 25 results for scalability)
    const matchingShops: Array<NonNullable<ReturnType<typeof shopMap.get>>> = [];
    for (const shop of shopMap.values()) {
      if (!shop) continue;
      const matchesName = shop.sellerName.toLowerCase().includes(term);
      const matchesDesc = shop.description.toLowerCase().includes(term);
      const matchesCategory = shop.category.toLowerCase().includes(term);
      const matchesMarket = Boolean(shop.marketName && shop.marketName.toLowerCase().includes(term));
      const matchesLocation = Boolean(shop.location && shop.location.toLowerCase().includes(term));

      if (matchesName || matchesDesc || matchesCategory || matchesMarket || matchesLocation) {
        matchingShops.push(shop);
        if (matchingShops.length >= 25) break;
      }
    }

    // Apply Dynamic Market Shops Personalization to search results
    const personalizedMatchingShops = sortShopsWithPersonalization(matchingShops, products, affinityProfile);

    return {
      markets: matchingMarkets,
      shops: personalizedMatchingShops
    };
  }, [searchQuery, markets, products, affinityProfile]);

  // Filtering physical / virtual markets list with State filter for default browse view
  const filteredMarkets = useMemo(() => {
    return markets.filter(m => {
      const itemType = m.marketType || 'physical';
      if (itemType !== marketType) return false;

      if (selectedState !== 'All States') {
        const normSelected = selectedState.toLowerCase().replace(' state', '').trim();
        const normMarketState = (m.state || '').toLowerCase().replace(' state', '').trim();
        const normCity = (m.city || '').toLowerCase();
        if (!normMarketState.includes(normSelected) && !normCity.includes(normSelected)) {
          return false;
        }
      }

      const searchLower = searchQuery.trim().toLowerCase();
      if (searchLower) {
        return (
          m.name.toLowerCase().includes(searchLower) ||
          m.state.toLowerCase().includes(searchLower) ||
          m.location.toLowerCase().includes(searchLower) ||
          m.city.toLowerCase().includes(searchLower)
        );
      }

      return true;
    });
  }, [markets, marketType, selectedState, searchQuery]);

  // Keep active horizontal market synchronized with filteredMarkets
  useEffect(() => {
    if (filteredMarkets.length > 0) {
      if (!filteredMarkets.some(m => m.id === activeHorizontalMarketId)) {
        setActiveHorizontalMarketId(filteredMarkets[0].id);
      }
    }
  }, [filteredMarkets, activeHorizontalMarketId]);

  // Synchronize state filter with backend getMarketsByState
  useEffect(() => {
    if (selectedState && selectedState !== 'All States') {
      const cleanState = selectedState.replace(' State', '').trim();
      api.markets.getMarketsByState(cleanState).catch(() => { });
    }
  }, [selectedState]);

  // Determine current active market if selected
  const activeMarket = markets.find(m => m.id === selectedMarketId);

  // -----------------------------------------------------------------
  // LEVEL 3: DISCOVER PRODUCTS INSIDE SHOP DETAIL VIEW
  // -----------------------------------------------------------------
  if (selectedShopId && (selectedMarketId ? Boolean(activeMarket) : true)) {
    const displayMarket = activeMarket || null;
    const shopName = selectedShopName || 'Anonymous Shop';

    // Filter real products from database for this market & shop
    const dynamicShopProducts = products.filter(
      p => {
        if (displayMarket) {
          return Boolean(p.marketId) && p.marketId === displayMarket.id && (p.sellerId === selectedShopId || (p.sellerName && shopName && p.sellerName.toLowerCase() === shopName.toLowerCase())) && !p.isPaused;
        } else {
          return !p.marketId && (p.sellerId === selectedShopId || (p.sellerName && shopName && p.sellerName.toLowerCase() === shopName.toLowerCase())) && !p.isPaused;
        }
      }
    );

    const shopProducts = dynamicShopProducts;
    const filteredShopProducts = inShopSearchQuery.trim()
      ? shopProducts.filter(p => {
          const q = inShopSearchQuery.trim().toLowerCase();
          return p.name.toLowerCase().includes(q) ||
            (p.description && p.description.toLowerCase().includes(q)) ||
            (p.category && p.category.toLowerCase().includes(q));
        })
      : shopProducts;

    const isPremiumShop = shopProducts.some(p => p.isPremiumSeller) || selectedShopId === 's0' || selectedShopId === 's1' || selectedShopId === 's8' || selectedShopId === 's-emma-phones';
    const shopCategory = shopProducts.length > 0 ? shopProducts[0].category : 'Electronics';

    return (
      <div id="shop-detail-panel" className={`flex-1 flex flex-col overflow-hidden select-none ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-[#FAFAFA] text-black'}`}>

        {/* Navigation Sticky Bar */}
        <div className={`h-16 border-b px-5 flex items-center justify-between shrink-0 shadow-xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-100 text-black'}`}>
          <button
            onClick={() => {
              setSelectedShopId(null);
              setSelectedShopName(null);
            }}
            className={`text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 py-2 group ${theme === 'dark' ? 'text-neutral-300 hover:text-white' : 'text-neutral-800 hover:text-black'}`}
          >
            <ArrowLeft className="w-4 h-4 text-neutral-500 group-hover:-translate-x-0.5 transition-transform" />
            <span className="uppercase tracking-wider font-extrabold text-[10px]">{displayMarket ? 'Back to Shops' : 'Back'}</span>
          </button>

          <div className="flex flex-col items-center max-w-[50%]">
            <span className={`font-display font-black text-xs truncate uppercase tracking-widest leading-none ${theme === 'dark' ? 'text-white' : 'text-neutral-950'}`}>
              {shopName}
            </span>
            <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-widest mt-0.5 font-mono">
              Shop Directory
            </span>
          </div>

          <div className="w-12"></div>
        </div>

        {/* Scrollable products list */}
        <div className="flex-1 overflow-y-auto pb-28 p-5 space-y-6 max-w-7xl mx-auto w-full">

          {/* 3D Shop Storefront Hero Banner */}
          <ShopStorefrontBanner
            shopName={shopName}
            category={shopCategory}
            isPremium={isPremiumShop}
            isVerified={true}
            sellerId={selectedShopId}
            marketName={displayMarket?.name}
            variant="hero"
          />

          {/* Shop Meta Stats Bar */}
          <div className={`rounded-2xl p-4 border text-left shadow-xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-150 text-neutral-900'
            }`}>
            <div className="grid grid-cols-3 gap-2 text-center divide-x divide-neutral-200 dark:divide-neutral-800">
              <div>
                <span className="text-[8px] text-neutral-400 block uppercase font-bold tracking-widest mb-0.5">Catalog</span>
                <span className="text-xs font-black font-mono">{shopProducts.length} Items</span>
              </div>
              <div>
                <span className="text-[8px] text-neutral-400 block uppercase font-bold tracking-widest mb-0.5">Escrow Protection</span>
                <span className="text-xs font-black text-emerald-500 font-mono">100% Safe</span>
              </div>
              <div>
                <span className="text-[8px] text-neutral-400 block uppercase font-bold tracking-widest mb-0.5">Merchant Rating</span>
                <span className="text-xs font-black text-amber-500 flex items-center justify-center gap-1 font-mono">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>4.9</span>
                </span>
              </div>
            </div>
          </div>

          {/* Shop Products grid */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="text-left">
                <h4 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                  Shop Catalog ({shopProducts.length})
                </h4>
                <p className={`text-[11px] font-extrabold mt-0.5 ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>Explore Authentic Listings</p>
              </div>
              <span className={`text-[9px] font-extrabold text-[#FF6B00] px-3 py-1 rounded-full uppercase tracking-wider ${theme === 'dark' ? 'bg-orange-950/40 border border-orange-900/40' : 'bg-orange-50 border border-orange-100'}`}>
                {shopCategory}
              </span>
            </div>

            {/* In-store Search Bar */}
            {shopProducts.length > 0 && (
              <div className="relative w-full">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={inShopSearchQuery}
                  onChange={(e) => setInShopSearchQuery(e.target.value)}
                  placeholder={`Search ${shopName}'s products...`}
                  className={`w-full pl-9 pr-8 py-2 rounded-xl text-xs font-bold border focus:ring-[#FF6B00] transition-all ${
                    theme === 'dark' 
                      ? 'bg-[#181818] border-neutral-800 text-white placeholder-neutral-500' 
                      : 'bg-white border-neutral-200 text-slate-900 placeholder-neutral-400 shadow-2xs'
                  }`}
                />
                {inShopSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setInShopSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {shopProducts.length === 0 ? (
              <div className={`text-center py-16 rounded-3xl border border-dashed ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200'}`}>
                <Store className="w-10 h-10 text-neutral-300 mx-auto mb-2" />
                <span className={`text-xs font-bold block ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-500'}`}>No active listings inside this shop</span>
                <p className={`text-[10px] mt-1 max-w-xs mx-auto px-4 ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-400'}`}>This merchant hasn't published products to this specific street bazaar market yet.</p>
              </div>
            ) : filteredShopProducts.length === 0 ? (
              <div className={`text-center py-12 rounded-3xl border ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-neutral-400' : 'bg-white border-neutral-200 text-neutral-500 shadow-2xs'}`}>
                <Search className="w-8 h-8 text-neutral-400 mx-auto mb-2 stroke-1" />
                <span className={`text-xs font-bold block ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>No products found</span>
                <p className="text-[10px] mt-1 max-w-xs mx-auto text-neutral-400">No items in {shopName} match "{inShopSearchQuery}".</p>
                <button
                  type="button"
                  onClick={() => setInShopSearchQuery('')}
                  className="mt-2 text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4.5">
                {filteredShopProducts.map((p) => {
                  const isSaved = savedProductIds.includes(p.id);
                  const isSponsored = sponsoredCampaigns.some(c => c.productId === p.id && c.status === 'active');
                  const handleProductInteraction = (action: () => void) => {
                    if (isSponsored && onRecordSponsoredClick) {
                      onRecordSponsoredClick(p.id);
                    }
                    action();
                  };

                  return (
                    <div
                      key={p.id}
                      onClick={() => handleProductInteraction(() => onSelectProduct(p))}
                      className={`group rounded-2xl overflow-hidden border flex flex-col justify-between transition-all duration-300 ease-out cursor-pointer text-left transform-gpu hover:-translate-y-1.5 ${theme === 'dark'
                        ? 'bg-[#141418] border-white/[0.08] hover:border-[#FF6B00]/60 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.5)] hover:shadow-[0_16px_36px_-8px_rgba(255,107,0,0.2)] text-white'
                        : 'bg-white border-neutral-200/90 hover:border-[#FF6B00]/50 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_32px_-6px_rgba(0,0,0,0.12)] text-neutral-900'
                        }`}
                    >
                      {/* Hero Image */}
                      <div className={`relative aspect-[4/5] w-full overflow-hidden ${theme === 'dark' ? 'bg-[#1e1e1e]' : 'bg-neutral-100'
                        }`}>
                        <img
                          src={p.image}
                          alt={p.name}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getProductFallbackImage(p.category, p.name);
                          }}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />

                        {/* Minimal Badge */}
                        <div className="absolute top-2 left-2 z-10 pointer-events-none">
                          {p.stock === 0 ? (
                            <span className="bg-red-600/90 text-white text-[8px] font-black uppercase px-2 py-0.5 rounded-md shadow-xs">
                              Sold Out
                            </span>
                          ) : isSponsored ? (
                            <span className="bg-amber-500/90 text-white text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md shadow-xs">
                              Ad
                            </span>
                          ) : null}
                        </div>

                        {/* Single Clean Save Heart Button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSaveProduct(p.id);
                          }}
                          className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-md shadow-md transition-all active:scale-90 cursor-pointer z-10 ${isSaved
                            ? 'bg-red-950/80 text-red-500 border border-red-500/40'
                            : 'bg-black/50 text-neutral-300 border border-white/15 hover:bg-black/80'
                            }`}
                          title={isSaved ? "Saved" : "Save"}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-red-500' : ''}`} />
                        </button>
                      </div>

                      {/* Content */}
                      <div className="p-3 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-1 text-[10px] text-neutral-400 font-medium mb-1">
                            <span className="text-[9px] font-bold text-[#FF6B00] uppercase tracking-wider truncate">
                              {p.category}
                            </span>
                            {(() => {
                              const prodReviews = reviews.filter(r => r.productId === p.id);
                              if (prodReviews.length === 0) return null;
                              const avgRating = (prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length).toFixed(1);
                              return (
                                <div className="flex items-center gap-0.5 text-amber-500 shrink-0 font-bold">
                                  <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400 shrink-0" />
                                  <span className="font-mono text-[9px]">{avgRating}</span>
                                </div>
                              );
                            })()}
                          </div>

                          <h5 className="text-xs font-semibold line-clamp-2 leading-snug group-hover:text-[#FF6B00] transition-colors min-h-[32px]">
                            {p.name}
                          </h5>
                        </div>

                        {/* Price & Fast Add to Cart */}
                        <div className="mt-2.5 pt-2 border-t border-neutral-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                          <span className={`text-sm font-black font-display truncate ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                            {formatPrice(p.price, currencySymbol)}
                          </span>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (p.stock === 0) return;
                              handleProductInteraction(() => handleAddToCart(p));
                            }}
                            disabled={p.stock === 0}
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer shadow-xs ${p.stock === 0
                              ? 'bg-neutral-100 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-600 cursor-not-allowed'
                              : recentlyAddedId === p.id
                                ? 'bg-emerald-600 text-white'
                                : theme === 'dark'
                                  ? 'bg-white/10 hover:bg-[#FF6B00] text-white border border-white/10 hover:border-[#FF6B00]'
                                  : 'bg-neutral-100 hover:bg-[#FF6B00] text-neutral-900 hover:text-white border border-neutral-200 hover:border-[#FF6B00]'
                              }`}
                            title={p.stock === 0 ? "Out of Stock" : "Add to Cart"}
                          >
                            {recentlyAddedId === p.id ? (
                              <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
                            ) : (
                              <ShoppingBag className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </div>
    );
  }

  // -----------------------------------------------------------------
  // LEVEL 2: EXPLORE SHOPS INSIDE SELECTED PHYSICAL MARKET
  // -----------------------------------------------------------------
  if (selectedMarketId && !selectedShopId && activeMarket) {
    const displayMarket = activeMarket;
    const marketStats = getMarketStats(displayMarket.id);

    // Get predefined shops inside this market
    const baseShops = getPredefinedShops(displayMarket.id);
    const dynamicSellers = marketStats.dynamicSellers; // e.g. ['s1', 'guest']

    // Merge both dynamic user shops & predefined shops so the list is live and responsive
    const mergedShops = baseShops.filter(shop => products.some(
      p => !p.isPaused && p.marketId === displayMarket.id &&
        (p.sellerId === shop.sellerId || p.sellerName?.toLowerCase() === shop.sellerName.toLowerCase())
    ));

    dynamicSellers.forEach(sellerId => {
      if (!mergedShops.some(s => s.sellerId === sellerId)) {
        const productForSeller = products.find(
          p => p.marketId === displayMarket.id && p.sellerId === sellerId
        );
        if (productForSeller) {
          mergedShops.unshift({
            sellerId,
            sellerName: productForSeller.sellerName || 'Merchant Shop',
            isPremiumSeller: productForSeller.isPremiumSeller || sellerId === 'guest',
            description: `Active merchant shop listed inside ${displayMarket.name}`,
            rating: 0,
            category: productForSeller.category
          });
        }
      }
    });

    // Apply Dynamic Market Shops Personalization & Category Reinforcement ranking
    const personalizedShops = sortShopsWithPersonalization(mergedShops, products, affinityProfile);

    return (
      <div id="market-shops-panel" className={`flex-1 flex flex-col overflow-hidden select-none ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-[#FAFAFA] text-black'}`}>

        {/* Market header details sticky bar */}
        <div className={`h-16 border-b px-5 flex items-center justify-between shrink-0 shadow-xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-100 text-black'}`}>
          <button
            onClick={() => handleSelectMarket(null)}
            className={`text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 py-2 group ${theme === 'dark' ? 'text-neutral-300 hover:text-white' : 'text-neutral-800 hover:text-black'}`}
          >
            <ArrowLeft className="w-4 h-4 text-neutral-500 group-hover:-translate-x-0.5 transition-transform" />
            <span className="uppercase tracking-wider font-extrabold text-[10px]">Back</span>
          </button>

          <div className="flex flex-col items-center max-w-[50%]">
            <span className={`font-display font-black text-xs truncate uppercase tracking-widest leading-none ${theme === 'dark' ? 'text-white' : 'text-neutral-950'}`}>
              {displayMarket.name}
            </span>
            <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-widest mt-0.5">
              Shops Directory
            </span>
          </div>

          <div className="w-12"></div>
        </div>

        {/* Scrollable details */}
        <div className="flex-1 overflow-y-auto pb-28 max-w-7xl mx-auto w-full">

          {/* Cover image banner with deep contrast overlay */}
          <div className="h-52 w-full bg-neutral-200 relative overflow-hidden">
            <img
              src={displayMarket.image}
              alt={displayMarket.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent"></div>

            {/* Meta tags overlaid */}
            <div className="absolute bottom-5 left-5 right-5 text-white text-left space-y-1.5">
              <span className="inline-block bg-[#FF6B00] text-white text-[8px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md">
                {displayMarket.state}
              </span>
              <h2 className="font-display font-black text-lg leading-tight tracking-tight">
                {displayMarket.name}
              </h2>
              <p className="text-[11px] text-neutral-300 font-medium flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#FF6B00] fill-[#FF6B00]/10" />
                <span>{displayMarket.location}, {displayMarket.city}</span>
              </p>
            </div>
          </div>

          {/* Details body */}
          <div className="p-5 space-y-5">

            <p className={`text-xs leading-relaxed text-left p-4 rounded-3xl border shadow-xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-neutral-300' : 'bg-white border-neutral-100 text-neutral-600'}`}>
              {displayMarket.description}
            </p>

            {/* Micro stats indicators - Premium Bento design */}
            <div className="grid grid-cols-2 gap-3.5">
              <div className={`p-4 rounded-3xl border flex items-center gap-3 text-left shadow-xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-150 text-black'}`}>
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 shrink-0">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                </div>
                <div>
                  <span className="text-[8px] text-neutral-400 block uppercase font-bold tracking-widest mb-0.5">Assurance</span>
                  <span className={`text-xs font-black font-mono ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                    {displayMarket.rating ? `${displayMarket.rating} Rating` : 'No ratings yet'}
                  </span>
                </div>
              </div>

              <div className={`p-4 rounded-3xl border flex items-center gap-3 text-left shadow-xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-150 text-black'}`}>
                <div className="w-10 h-10 rounded-2xl bg-[#FF6B00]/10 flex items-center justify-center text-[#FF6B00] shrink-0">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[8px] text-neutral-400 block uppercase font-bold tracking-widest mb-0.5">Live Merchants</span>
                  <span className={`text-xs font-black ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                    {personalizedShops.length} Stores
                  </span>
                </div>
              </div>
            </div>

            {/* List of Shops inside this physical market */}
            <div className="space-y-4 pt-2">
              <div className="flex justify-between items-center">
                <div className="text-left">
                  <h4 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                    Available Shops ({personalizedShops.length})
                  </h4>
                  <p className={`text-[11px] font-extrabold mt-0.5 ${theme === 'dark' ? 'text-white' : 'text-neutral-950'}`}>Explore Trusted Physical Stores</p>
                </div>
                <span className="text-[9px] text-neutral-400 font-bold uppercase tracking-widest">
                  Tap to enter
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {personalizedShops.map((shop, idx) => {
                  // Find products registered by this shop in this market
                  // Independent seller products (or products from other markets) must never appear in market shops.
                  const shopInMarketProducts = products.filter(
                    p => Boolean(p.marketId) && p.marketId === displayMarket.id && (p.sellerId === shop.sellerId || (p.sellerName && shop.sellerName && p.sellerName.toLowerCase() === shop.sellerName.toLowerCase())) && !p.isPaused
                  );

                  const previewProducts = shopInMarketProducts;

                  const shopNum = String(idx + 1).padStart(2, '0');

                  return (
                    <div
                      key={shop.sellerId}
                      onClick={() => handleEnterShop(shop.sellerId, shop.sellerName, shop.category)}
                      className={`rounded-3xl border overflow-hidden transition-all cursor-pointer text-left space-y-0 ${theme === 'dark'
                        ? 'bg-[#181818] border-neutral-800 hover:border-neutral-700 text-white'
                        : 'bg-white border-neutral-200 hover:border-neutral-300 hover:shadow-md text-black'
                        }`}
                    >
                      {/* 3D Storefront Awning & Signboard Banner */}
                      <ShopStorefrontBanner
                        shopName={shop.sellerName}
                        shopNumber={shopNum}
                        category={shop.category || 'GENERAL'}
                        isPremium={shop.isPremiumSeller}
                        isVerified={true}
                        sellerId={shop.sellerId}
                        marketName={displayMarket.name}
                        variant="card"
                      />

                      <div className="p-4 space-y-3.5">
                        {/* Shop Main Info */}
                        <div className="flex justify-between items-start">
                          <div className="flex gap-3 items-center">
                            <div className="w-11 h-11 rounded-2xl bg-[#111111] text-white font-display font-black text-xs uppercase flex items-center justify-center shrink-0 border border-neutral-800 shadow-md">
                              {shop.sellerName.substring(0, 2)}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <h5 className={`font-black text-xs leading-none ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                                  {shop.sellerName}
                                </h5>
                                <GenesisShieldBadge sellerId={shop.sellerId} sellerName={shop.sellerName} />
                                {products.some(p => (p.sellerName || 'Marketplaza Seller') === shop.sellerName && (p.isBusinessVerified || (p.isVerified && p.sellerId !== 'current_user')) && p.isPremiumSeller) && (
                                  <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-700 text-[8px] font-black px-2 py-0.5 rounded-full border border-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/40">
                                    <ShieldCheck className="w-2.5 h-2.5 text-emerald-500" />
                                    <span>Trusted</span>
                                  </span>
                                )}
                                {shop.isPremiumSeller && (
                                  <span className="inline-flex items-center gap-0.5 bg-amber-50 text-amber-600 text-[8px] font-black px-2 py-0.5 rounded-full border border-amber-100 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/40">
                                    <Star className="w-2.5 h-2.5 fill-amber-500" />
                                    <span>Premium</span>
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-neutral-400 font-medium block mt-1.5 leading-snug">
                                {shop.description}
                              </span>
                            </div>
                          </div>

                          <div className="bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 p-2 rounded-2xl transition-colors shrink-0">
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        </div>

                        {/* Category Tag & Rating & Escrow */}
                        <div className="flex justify-between items-center border-t border-neutral-100 dark:border-neutral-800/60 pt-2.5">
                          <span className="text-[8px] bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-black px-2.5 py-1 rounded-lg uppercase tracking-wider">
                            {shop.category || 'General'}
                          </span>
                          <div className="flex items-center gap-2 text-[10px] font-bold text-neutral-500">
                            <span className="text-emerald-600 flex items-center gap-0.5">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Safe Escrow</span>
                            </span>
                            <span>•</span>
                            <span className="text-amber-500 flex items-center gap-1 font-mono">
                              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                              <span>{shop.rating ? shop.rating : 'New'}</span>
                            </span>
                          </div>
                        </div>

                        {/* Products Store Window Display */}
                        <div className="space-y-1.5 pt-1">
                          <div className="flex justify-between items-center text-[9px] font-black text-neutral-400 uppercase tracking-widest">
                            <span className="flex items-center gap-1">
                              <ShoppingBag className="w-3 h-3 text-[#FF6B00]" />
                              Store Window
                            </span>
                            <span className="font-mono text-[9px]">{previewProducts.length} items</span>
                          </div>

                          {previewProducts.length > 0 ? (
                            <div className="flex gap-2.5 overflow-x-auto pb-1 select-none no-scrollbar">
                              {previewProducts.map(p => (
                                <div
                                  key={p.id}
                                  className="w-[110px] shrink-0 bg-[#FAFAFA] dark:bg-neutral-900 rounded-2xl overflow-hidden border border-neutral-150 dark:border-neutral-800 flex flex-col hover:border-neutral-300 transition-all"
                                >
                                  <div className="aspect-square w-full bg-neutral-100 dark:bg-neutral-800 relative">
                                    <img
                                      src={p.image}
                                      alt={p.name}
                                      loading="lazy"
                                      decoding="async"
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                  <div className="p-2 flex flex-col justify-between flex-1">
                                    <h6 className="text-[9.5px] text-neutral-800 dark:text-neutral-200 font-black truncate leading-tight">
                                      {p.name}
                                    </h6>
                                    <span className="text-[10px] text-[#FF6B00] font-black mt-1 block font-mono">
                                      {formatPrice(p.price, currencySymbol)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[10px] text-neutral-400 italic">No products listed inside this shop</p>
                          )}
                        </div>

                        {/* Enter Shop Button */}
                        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedShopId(shop.sellerId);
                              setSelectedShopName(shop.sellerName);
                            }}
                            className="w-full py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] text-white text-xs font-black uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98] cursor-pointer"
                          >
                            <span>Enter Shop</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        </div>
      </div>
    );
  }

  // -----------------------------------------------------------------
  // LEVEL 0: DEDICATED REQUEST FOR MARKET PAGE / VIEW
  // -----------------------------------------------------------------
  if (isRequestMarketOpen) {
    return (
      <div id="request-market-panel" className={`flex-1 flex flex-col overflow-hidden select-none ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-[#FAFAFA] text-black'}`}>
        {/* Navigation Sticky Bar */}
        <div className={`h-16 border-b px-5 flex items-center justify-between shrink-0 shadow-xs ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-100 text-black'}`}>
          <button
            onClick={() => {
              setIsRequestMarketOpen(false);
              setRequestSubmittedResult(null);
              setRequestFormError(null);
            }}
            className={`text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 py-2 group ${theme === 'dark' ? 'text-neutral-300 hover:text-white' : 'text-neutral-800 hover:text-black'}`}
          >
            <ArrowLeft className="w-4 h-4 text-neutral-500 group-hover:-translate-x-0.5 transition-transform" />
            <span className="uppercase tracking-wider font-extrabold text-[10px]">Back to Markets</span>
          </button>

          <div className="flex flex-col items-center max-w-[60%]">
            <span className={`font-display font-black text-xs truncate uppercase tracking-widest leading-none ${theme === 'dark' ? 'text-white' : 'text-neutral-950'}`}>
              Request a Market
            </span>
            <span className="text-[9px] text-[#FF6B00] font-bold uppercase tracking-widest mt-0.5 font-mono">
              Admin Submission Desk
            </span>
          </div>

          <div className="w-12"></div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto pb-28 p-5 space-y-6 max-w-xl mx-auto w-full text-left">
          {requestSubmittedResult ? (
            <div className={`p-6 rounded-3xl border text-center space-y-5 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900 shadow-md'
              }`}>
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center">
                <ShieldCheck className="w-9 h-9" />
              </div>
              <div className="space-y-1">
                <h3 className={`font-black text-base uppercase tracking-tight ${theme === 'dark' ? 'text-white' : 'text-neutral-950'}`}>
                  Market Request Submitted
                </h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Your request for <strong className="text-[#FF6B00]">{requestFormData.market_name}</strong> has been received by our administrative verification team.
                </p>
              </div>

              <div className={`p-4 rounded-2xl text-left space-y-2 border text-xs font-mono ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-neutral-300' : 'bg-neutral-50 border-neutral-200 text-neutral-700'
                }`}>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Reference ID:</span>
                  <span className="font-bold text-[#FF6B00]">{requestSubmittedResult.request_id || 'MKR-PENDING'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Market Type:</span>
                  <span className="font-bold capitalize">{requestFormData.market_type} Market</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">State:</span>
                  <span className="font-bold">{requestFormData.state}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">LGA / Area:</span>
                  <span className="font-bold">{requestFormData.lga}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-400">Status:</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-500 uppercase">Pending Review</span>
                </div>
              </div>

              <button
                onClick={() => {
                  setIsRequestMarketOpen(false);
                  setRequestSubmittedResult(null);
                  setRequestFormError(null);
                  setRequestFormData({
                    market_name: '',
                    market_type: 'physical',
                    state: selectedState !== 'All States' ? selectedState : 'Lagos State',
                    lga: '',
                    address: '',
                    landmark_details: '',
                    estimated_stalls: ''
                  });
                }}
                className="w-full bg-[#FF6B00] hover:bg-[#E56000] text-white py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 cursor-pointer"
              >
                Return to Markets Directory
              </button>
            </div>
          ) : (
            <form onSubmit={handleMarketRequestSubmit} className="space-y-4">
              <div className="space-y-1">
                <h2 className={`text-lg font-black tracking-tight ${theme === 'dark' ? 'text-white' : 'text-neutral-950'}`}>
                  Submit a Market Addition
                </h2>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Provide details for your local street market or digital vendor hub. Our administrative desk will review and onboard shop sellers.
                </p>
              </div>

              {requestFormError && (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-semibold">
                  {requestFormError}
                </div>
              )}

              {/* Market Type Selector */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400">Market Classification</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRequestFormData(prev => ({ ...prev, market_type: 'physical' }))}
                    className={`py-3 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${requestFormData.market_type === 'physical'
                      ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-xs'
                      : theme === 'dark'
                        ? 'bg-neutral-900 border-neutral-800 text-neutral-300'
                        : 'bg-white border-neutral-200 text-neutral-700'
                      }`}
                  >
                    <Store className="w-4 h-4" />
                    <span>Physical Market</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRequestFormData(prev => ({ ...prev, market_type: 'virtual' }))}
                    className={`py-3 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${requestFormData.market_type === 'virtual'
                      ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-xs'
                      : theme === 'dark'
                        ? 'bg-neutral-900 border-neutral-800 text-neutral-300'
                        : 'bg-white border-neutral-200 text-neutral-700'
                      }`}
                  >
                    <Globe className="w-4 h-4" />
                    <span>Online Store</span>
                  </button>
                </div>
              </div>

              {/* Market Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400">Market Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mile 12 International Market"
                  value={requestFormData.market_name}
                  onChange={(e) => setRequestFormData(prev => ({ ...prev, market_name: e.target.value }))}
                  className={`w-full py-3 px-3.5 rounded-2xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
                    }`}
                />
              </div>

              {/* State & LGA */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400">State *</label>
                  <select
                    value={requestFormData.state}
                    onChange={(e) => setRequestFormData(prev => ({ ...prev, state: e.target.value }))}
                    className={`w-full py-3 px-3.5 rounded-2xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
                      }`}
                  >
                    {NIGERIAN_STATES.filter(s => s !== 'All States').map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400">LGA / Area *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kosofe, Alimosho, Ikeja"
                    value={requestFormData.lga}
                    onChange={(e) => setRequestFormData(prev => ({ ...prev, lga: e.target.value }))}
                    className={`w-full py-3 px-3.5 rounded-2xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
                      }`}
                  />
                </div>
              </div>

              {/* Street Address */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400">Street / Location Address *</label>
                <textarea
                  required
                  rows={2}
                  placeholder="e.g. Along Ikorodu Road, Mile 12 Bus Stop"
                  value={requestFormData.address}
                  onChange={(e) => setRequestFormData(prev => ({ ...prev, address: e.target.value }))}
                  className={`w-full py-3 px-3.5 rounded-2xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
                    }`}
                />
              </div>

              {/* Landmark & Shops */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400">Nearest Landmark</label>
                  <input
                    type="text"
                    placeholder="e.g. Beside BRT Terminal"
                    value={requestFormData.landmark_details}
                    onChange={(e) => setRequestFormData(prev => ({ ...prev, landmark_details: e.target.value }))}
                    className={`w-full py-3 px-3.5 rounded-2xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
                      }`}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400">Estimated Shops</label>
                  <input
                    type="number"
                    placeholder="e.g. 1500"
                    value={requestFormData.estimated_stalls}
                    onChange={(e) => setRequestFormData(prev => ({ ...prev, estimated_stalls: e.target.value }))}
                    className={`w-full py-3 px-3.5 rounded-2xl border text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] ${theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
                      }`}
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isSubmittingRequest}
                className="w-full mt-4 bg-[#FF6B00] hover:bg-[#E56000] text-white py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {isSubmittingRequest ? (
                  <span>Submitting to Admin...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Market Request</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // -----------------------------------------------------------------
  // LEVEL 1: PHYSICAL / VIRTUAL MARKETS MAIN DIRECTORY LIST PAGE
  // -----------------------------------------------------------------
  return (
    <div id="markets-tab-panel" className={`flex-1 flex flex-col overflow-hidden select-none relative ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-[#FAFAFA] text-black'}`}>

      {/* Markets Header Title Section */}
      <div className={`pt-6 px-6 pb-4 shrink-0 border-b shadow-xs relative ${theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-100 text-black'}`}>
        <div className="max-w-7xl mx-auto w-full flex justify-between items-start">
          <div className="text-left space-y-1">
            <h1 className={`text-2xl font-black tracking-tight font-sans uppercase ${theme === 'dark' ? 'text-white' : 'text-neutral-950'}`}>Markets</h1>
            <p className="text-[11px] text-neutral-400 font-bold uppercase tracking-wider">
              {marketType === 'virtual' ? 'Verified Online Stores & Vendors' : 'Physical Markets near you'}
            </p>
          </div>

          {/* Hold the Corner: Market Type Switcher Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsMarketTypeDropdownOpen(!isMarketTypeDropdownOpen)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl text-[11px] font-black transition-all border cursor-pointer active:scale-95 shadow-2xs ${theme === 'dark'
                ? 'bg-neutral-900 border-neutral-800 text-white hover:border-neutral-700'
                : 'bg-white border-neutral-200 text-neutral-900 hover:border-neutral-300'
                }`}
            >
              {marketType === 'physical' ? (
                <>
                  <Store className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span className="font-sans">Physical Markets</span>
                </>
              ) : (
                <>
                  <Globe className="w-3.5 h-3.5 text-blue-500" />
                  <span className="font-sans">Online Shops</span>
                </>
              )}
              <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 transition-transform ${isMarketTypeDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isMarketTypeDropdownOpen && (
              <div className={`absolute right-0 top-full mt-2 w-60 rounded-2xl border shadow-xl z-50 p-1.5 space-y-1 ${theme === 'dark' ? 'bg-[#1e1e1e] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
                }`}>
                <button
                  onClick={() => {
                    setMarketType('physical');
                    setIsMarketTypeDropdownOpen(false);
                    triggerLocalToast('Showing Physical Markets');
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-colors cursor-pointer ${marketType === 'physical'
                    ? 'bg-[#FF6B00]/10 text-[#FF6B00]'
                    : theme === 'dark' ? 'hover:bg-neutral-800 text-neutral-200' : 'hover:bg-neutral-50 text-neutral-800'
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <Store className="w-4 h-4 text-[#FF6B00]" />
                    <span>Physical Markets</span>
                  </div>
                  {marketType === 'physical' && <Check className="w-4 h-4 text-[#FF6B00] stroke-[3]" />}
                </button>

                <button
                  onClick={() => {
                    setMarketType('virtual');
                    setIsMarketTypeDropdownOpen(false);
                    triggerLocalToast('Showing Online Stores');
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-colors cursor-pointer ${marketType === 'virtual'
                    ? 'bg-[#FF6B00]/10 text-[#FF6B00]'
                    : theme === 'dark' ? 'hover:bg-neutral-800 text-neutral-200' : 'hover:bg-neutral-50 text-neutral-800'
                    }`}
                >
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-500" />
                    <span>Online Shops</span>
                  </div>
                  {marketType === 'virtual' && <Check className="w-4 h-4 text-[#FF6B00] stroke-[3]" />}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main scrollable layout container */}
      <div className="flex-1 overflow-y-auto px-5 space-y-5 pt-4 pb-28 max-w-7xl mx-auto w-full">

        {/* Under Markets: Wafita by State */}
        <div className="space-y-2.5 text-left">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span className="text-[11px] font-black uppercase tracking-wider text-neutral-400">
                Wafita by State
              </span>
            </div>

            {/* Dropdown filter */}
            <div className="relative">
              <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className={`text-[11px] font-bold py-1.5 px-3 pr-7 rounded-xl border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] cursor-pointer appearance-none ${theme === 'dark'
                  ? 'bg-neutral-900 border-neutral-800 text-neutral-200'
                  : 'bg-white border-neutral-200 text-neutral-800 shadow-2xs'
                  }`}
              >
                {NIGERIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3 h-3 text-neutral-400 absolute right-2 top-2.5 pointer-events-none" />
            </div>
          </div>

          {/* Quick Filter Horizontal State Pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar select-none">
            {['All States', 'Lagos State', 'Kano State', 'Anambra State', 'Abia State', 'Rivers State', 'Edo State', 'FCT Abuja'].map((st) => {
              const isSelected = selectedState === st;
              const label = st === 'All States' ? 'All States' : st.replace(' State', '');
              return (
                <button
                  key={st}
                  onClick={() => setSelectedState(st)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer border ${isSelected
                    ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-xs'
                    : theme === 'dark'
                      ? 'bg-[#181818] text-neutral-400 border-neutral-800 hover:text-white'
                      : 'bg-white text-neutral-600 border-neutral-200 hover:text-neutral-900 shadow-2xs'
                    }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Directory Search bar */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search markets or shops"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            className={`w-full border rounded-2xl py-3.5 pl-11 pr-5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#FF6B00] focus:border-transparent transition-all shadow-xs ${theme === 'dark'
              ? 'bg-[#181818] border-neutral-800 text-white placeholder-neutral-500'
              : 'bg-white border-neutral-200 text-neutral-900 placeholder-neutral-400'
              }`}
          />
          <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-4" />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className={`absolute right-3.5 top-3.5 text-[10px] px-2.5 py-1 rounded-lg font-black transition-colors ${theme === 'dark' ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
            >
              Clear
            </button>
          )}
        </div>

        {/* If searching, display Unified Market & Shop Search Results */}
        {searchQuery.trim().length > 0 ? (
          <div className="space-y-6 text-left">
            {/* Search Results Summary Header */}
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">
                Search Results
              </span>
              <span className="text-[10px] font-black text-[#FF6B00]">
                {searchResults.markets.length} {searchResults.markets.length === 1 ? 'Market' : 'Markets'} • {searchResults.shops.length} {searchResults.shops.length === 1 ? 'Shop' : 'Shops'}
              </span>
            </div>

            {/* Matching Markets Section */}
            {searchResults.markets.length > 0 && (
              <div className="space-y-3">
                <h3 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                  <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span>Markets ({searchResults.markets.length})</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {searchResults.markets.map((m) => {
                    const stats = getMarketStats(m.id);
                    return (
                      <div
                        key={m.id}
                        onClick={() => {
                          setSelectedMarketId(m.id);
                        }}
                        className={`rounded-2xl border overflow-hidden transition-all cursor-pointer flex gap-3 p-3 items-center group shadow-xs ${theme === 'dark'
                          ? 'bg-[#181818] border-neutral-800 hover:border-neutral-700 text-white'
                          : 'bg-white border-neutral-200 hover:border-neutral-300 hover:shadow-md text-neutral-900'
                          }`}
                      >
                        <div className="w-16 h-16 rounded-xl bg-neutral-100 relative overflow-hidden shrink-0">
                          <img
                            src={m.image}
                            alt={m.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute top-1 left-1 bg-black/60 backdrop-blur-xs text-white text-[8px] font-black px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <Star className="w-2 h-2 fill-amber-400 text-amber-400" />
                            <span>{m.rating ? m.rating : 'New'}</span>
                          </div>
                        </div>

                        <div className="flex-1 min-w-0">
                          <span className="text-[8px] font-black uppercase tracking-widest text-[#FF6B00] block truncate">
                            Market · {m.state.replace(' State', '') || m.city}
                          </span>
                          <h4 className="font-display font-black text-xs truncate leading-tight group-hover:text-[#FF6B00] transition-colors">
                            {m.name}
                          </h4>
                          <p className="text-[10px] text-neutral-400 truncate mt-0.5 font-medium">
                            {m.location}, {m.city}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-[9px] text-neutral-400 font-bold">
                            <span>{stats.shopsCount} Shops</span>
                            <span>•</span>
                            <span>{stats.productsCount} Items</span>
                          </div>
                        </div>

                        <ChevronRight className="w-4 h-4 text-neutral-400 group-hover:text-[#FF6B00] group-hover:translate-x-0.5 transition-all shrink-0" />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Matching Shops Section */}
            {searchResults.shops.length > 0 && (
              <div className="space-y-3">
                <h3 className={`text-xs font-black uppercase tracking-widest flex items-center gap-1.5 ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                  <Store className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span>Shops ({searchResults.shops.length})</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {searchResults.shops.map((shop) => {
                    return (
                      <div
                        key={`${shop.sellerId}_${shop.marketId || 'ind'}`}
                        onClick={() => {
                          setSelectedMarketId(shop.marketId || null);
                          setSelectedShopId(shop.sellerId);
                          setSelectedShopName(shop.sellerName);
                        }}
                        className={`rounded-3xl border overflow-hidden transition-all cursor-pointer text-left ${theme === 'dark'
                          ? 'bg-[#181818] border-neutral-800 hover:border-neutral-700 text-white'
                          : 'bg-white border-neutral-200 hover:border-neutral-300 hover:shadow-md text-black'
                          }`}
                      >
                        {/* 3D Storefront Awning & Signboard Banner */}
                        <ShopStorefrontBanner
                          shopName={shop.sellerName}
                          category={shop.category || 'GENERAL'}
                          isPremium={shop.isPremiumSeller}
                          isVerified={true}
                          sellerId={shop.sellerId}
                          marketName={shop.locationDisplay}
                          variant="card"
                        />

                        <div className="p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neutral-800 to-neutral-900 text-white font-display font-black text-xs uppercase flex items-center justify-center border border-neutral-700/60 shadow-xs shrink-0">
                                {shop.sellerName.substring(0, 2)}
                              </div>
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <h4 className="font-display font-black text-xs leading-tight">
                                    {shop.sellerName}
                                  </h4>
                                  <GenesisShieldBadge sellerId={shop.sellerId} sellerName={shop.sellerName} />
                                  {shop.isPremiumSeller && (
                                    <span className="inline-flex items-center gap-0.5 bg-orange-500/10 border border-orange-500/20 text-[#FF6B00] text-[7px] font-black uppercase px-1.5 py-0.5 rounded-full">
                                      <Star className="w-2 h-2 fill-orange-500 text-orange-500" />
                                      <span>Elite</span>
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-[#FF6B00] font-bold mt-0.5 flex items-center gap-1">
                                  <span>{shop.locationDisplay}</span>
                                </p>
                              </div>
                            </div>
                          </div>

                          <p className="text-[10px] text-neutral-400 line-clamp-2 leading-relaxed">
                            {shop.description}
                          </p>

                          {/* Preview product thumbnails if any */}
                          {shop.previewProducts.length > 0 && (
                            <div className="flex gap-2 pt-1">
                              {shop.previewProducts.map((p) => (
                                <div key={p.id} className="w-12 h-12 rounded-lg bg-neutral-100 overflow-hidden border border-neutral-200/50 shrink-0">
                                  <img
                                    src={p.image}
                                    alt={p.name}
                                    loading="lazy"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                </div>
                              ))}
                              {shop.productsCount > shop.previewProducts.length && (
                                <div className="w-12 h-12 rounded-lg bg-neutral-100 flex items-center justify-center border border-neutral-200/50 shrink-0">
                                  <span className="text-[9px] font-black text-neutral-500">
                                    +{shop.productsCount - shop.previewProducts.length}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          <div className="border-t border-neutral-100 pt-3 flex items-center justify-between">
                            <span className="text-[9px] text-neutral-400 font-bold">
                              {shop.productsCount} Listed {shop.productsCount === 1 ? 'Item' : 'Items'}
                            </span>
                            <span className="text-[10px] font-black text-[#FF6B00] uppercase tracking-wider flex items-center gap-0.5">
                              <span>Enter Shop</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Empty State when no Markets and no Shops match */}
            {searchResults.markets.length === 0 && searchResults.shops.length === 0 && (
              <div className={`text-center py-12 rounded-3xl border border-dashed p-6 space-y-4 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200 shadow-xs'
                }`}>
                <Store className="w-10 h-10 text-neutral-400 mx-auto" />
                <div className="space-y-1">
                  <h5 className={`font-black text-sm ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                    No markets or shops found
                  </h5>
                  <p className="text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed">
                    No results matching <strong className={theme === 'dark' ? 'text-neutral-200' : 'text-neutral-700'}>"{searchQuery}"</strong> in our directory.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setRequestFormData(prev => ({
                      ...prev,
                      market_name: searchQuery.trim(),
                      market_type: marketType,
                      state: selectedState !== 'All States' ? selectedState : 'Lagos State'
                    }));
                    setIsRequestMarketOpen(true);
                  }}
                  className="inline-flex items-center gap-2 bg-[#FF6B00] hover:bg-[#E56000] text-white px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider shadow-md active:scale-95 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Request for Market</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Level 1: Market Grid/List cards */
          <div className="space-y-4">
            <div className="flex justify-between items-center px-1">
              <h2 className="text-[10px] font-black text-neutral-400 uppercase tracking-widest text-left">
                {marketType === 'virtual'
                  ? (viewAllMarkets ? 'All Online Stores' : 'Browse Online Stores')
                  : (viewAllMarkets ? 'All Physical Markets' : 'Browse Physical Markets')}
              </h2>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setRequestFormData(prev => ({
                      ...prev,
                      market_type: marketType,
                      state: selectedState !== 'All States' ? selectedState : 'Lagos State'
                    }));
                    setIsRequestMarketOpen(true);
                  }}
                  className="text-[10px] font-black text-neutral-400 hover:text-[#FF6B00] uppercase tracking-wider cursor-pointer flex items-center gap-1 transition-colors"
                >
                  <Plus className="w-3 h-3 text-[#FF6B00]" />
                  <span>{marketType === 'virtual' ? 'Request Store' : 'Request Market'}</span>
                </button>
                <button
                  onClick={() => setViewAllMarkets(!viewAllMarkets)}
                  className="text-[10px] font-black text-[#FF6B00] uppercase tracking-widest hover:underline cursor-pointer flex items-center gap-1"
                >
                  {viewAllMarkets ? (
                    <>
                      <ArrowLeft className="w-3 h-3" />
                      <span>Show Shops</span>
                    </>
                  ) : (
                    <span>View All</span>
                  )}
                </button>
              </div>
            </div>

            {!viewAllMarkets ? (
              filteredMarkets.length === 0 ? (
                <div className={`text-center py-12 rounded-3xl border border-dashed p-6 space-y-4 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200 shadow-xs'
                  }`}>
                  <Store className="w-10 h-10 text-neutral-400 mx-auto" />
                  <div className="space-y-1">
                    <h5 className={`font-black text-sm ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                      No {marketType === 'virtual' ? 'online stores' : 'physical markets'} listed in {selectedState}
                    </h5>
                    <p className="text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed">
                      Know a vibrant physical market or verified merchant store in {selectedState}? Request it to be verified and added to Marketplaza.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setRequestFormData(prev => ({
                        ...prev,
                        market_type: marketType,
                        state: selectedState !== 'All States' ? selectedState : 'Lagos State'
                      }));
                      setIsRequestMarketOpen(true);
                    }}
                    className="inline-flex items-center gap-2 bg-[#FF6B00] hover:bg-[#E56000] text-white px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider shadow-md active:scale-95 transition-all cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[2.5]" />
                    <span>{marketType === 'virtual' ? 'Request for Store' : 'Request for Market'}</span>
                  </button>
                </div>
              ) : (
                <>
                  {/* Horizontal Markets Scroll View */}
                  <div className="flex gap-4 overflow-x-auto pb-3 px-1 no-scrollbar select-none">
                    {filteredMarkets.map((m) => {
                      const isActive = m.id === activeHorizontalMarketId;
                      const stats = getMarketStats(m.id);

                      return (
                        <div
                          key={m.id}
                          onClick={() => {
                            setActiveHorizontalMarketId(m.id);
                            triggerLocalToast(`Switched to ${m.name}`);
                          }}
                          className={`w-48 shrink-0 rounded-3xl border transition-all duration-300 cursor-pointer relative overflow-hidden shadow-xs flex flex-col text-left ${isActive
                            ? 'border-[#FF6B00] ring-4 ring-[#FF6B00]/10 scale-[1.02]'
                            : theme === 'dark'
                              ? 'bg-[#181818] border-neutral-800 hover:border-neutral-700'
                              : 'bg-white border-neutral-150 hover:border-neutral-250 hover:shadow-md'
                            }`}
                        >
                          {/* Market image header */}
                          <div className="h-24 w-full relative bg-neutral-100 shrink-0">
                            <img
                              src={m.image}
                              alt={m.name}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent"></div>

                            {/* Top corner rating */}
                            <div className="absolute top-2.5 left-2.5 bg-black/50 backdrop-blur-xs text-white text-[9px] font-black px-2 py-0.5 rounded-lg flex items-center gap-1 shadow-sm">
                              <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                              <span>{m.rating ? m.rating : 'New'}</span>
                            </div>

                            {isActive && (
                              <div className="absolute top-2.5 right-2.5 bg-emerald-500 text-white rounded-full p-1 shadow-md z-10">
                                <Check className="w-2.5 h-2.5 stroke-[4]" />
                              </div>
                            )}

                            {/* Text Overlay */}
                            <div className="absolute bottom-2 left-3 right-3">
                              <span className="text-[8px] font-black tracking-widest text-amber-400 block uppercase leading-none mb-1">
                                {m.state}
                              </span>
                              <h4 className="font-display font-black text-xs text-white tracking-tight truncate leading-none">
                                {m.name}
                              </h4>
                            </div>
                          </div>

                          {/* Small details */}
                          <div className={`p-3 flex flex-col justify-between flex-1 space-y-2 ${theme === 'dark' ? 'bg-[#181818]' : 'bg-white'}`}>
                            <p className="text-[10px] text-neutral-400 font-semibold truncate">
                              {m.location}
                            </p>
                            <div className="flex items-center justify-between text-[9px] font-black uppercase tracking-wider text-[#FF6B00]">
                              <span>{stats.shopsCount} Shops</span>
                              <span className="text-neutral-300">•</span>
                              <span className="text-[#FF6B00]">{stats.productsCount} items</span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Shops list vertically below the horizontal market list */}
                  <div className="space-y-4 pt-2">
                    {(() => {
                      const currentMarket = markets.find(m => m.id === activeHorizontalMarketId) || markets[0];
                      if (!currentMarket) return null;

                      const marketStats = getMarketStats(currentMarket.id);
                      const baseShops = getPredefinedShops(currentMarket.id);
                      const dynamicSellers = marketStats.dynamicSellers;

                      // Merge both dynamic user shops & predefined shops
                      const mergedShops = [...baseShops];
                      dynamicSellers.forEach(sellerId => {
                        if (!mergedShops.some(s => s.sellerId === sellerId)) {
                          const productForSeller = products.find(
                            p => p.marketId === currentMarket.id && p.sellerId === sellerId
                          );
                          if (productForSeller) {
                            mergedShops.unshift({
                              sellerId,
                              sellerName: productForSeller.sellerName || 'Merchant Shop',
                              isPremiumSeller: productForSeller.isPremiumSeller || sellerId === 'guest',
                              description: `Active merchant shop listed inside ${currentMarket.name}`,
                              rating: 0,
                              category: productForSeller.category
                            });
                          }
                        }
                      });

                      // Apply Dynamic Market Shops Personalization & Category Reinforcement ranking
                      const personalizedShops = sortShopsWithPersonalization(mergedShops, products, affinityProfile);

                      return (
                        <div className="space-y-4">
                          <div className="flex justify-between items-center px-1">
                            <div className="text-left">
                              <h3 className={`text-xs font-black uppercase tracking-widest ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                                Shops in {currentMarket.name} ({personalizedShops.length})
                              </h3>
                              <p className="text-[10px] text-neutral-400 font-semibold">Tap any merchant shop below to browse catalog</p>
                            </div>
                            <span className="text-[9px] text-[#FF6B00] bg-orange-50 border border-orange-100 px-3 py-1 rounded-full font-black uppercase tracking-wider">
                              {currentMarket.city}
                            </span>
                          </div>

                          {personalizedShops.length === 0 ? (
                            <div className="text-center py-12 bg-white rounded-3xl border border-dashed border-neutral-200">
                              <Store className="w-9 h-9 text-neutral-300 mx-auto mb-2" />
                              <span className="text-xs text-neutral-500 font-bold">No active shops in this market yet</span>
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                              {personalizedShops.map((shop, idx) => {
                                // Find products registered by this shop in this market
                                // Independent seller products (or products from other markets) must never appear in market shops.
                                const shopInMarketProducts = products.filter(
                                  p => Boolean(p.marketId) && p.marketId === currentMarket.id && (p.sellerId === shop.sellerId || (p.sellerName && shop.sellerName && p.sellerName.toLowerCase() === shop.sellerName.toLowerCase())) && !p.isPaused
                                );

                                const previewProducts = shopInMarketProducts;

                                const shopNum = String(idx + 1).padStart(2, '0');

                                return (
                                  <div
                                    key={shop.sellerId}
                                    onClick={() => {
                                      setSelectedMarketId(currentMarket.id);
                                      handleEnterShop(shop.sellerId, shop.sellerName, shop.category);
                                    }}
                                    className={`rounded-3xl border overflow-hidden transition-all cursor-pointer text-left space-y-0 ${theme === 'dark'
                                      ? 'bg-[#181818] border-neutral-800 hover:border-neutral-700 text-white'
                                      : 'bg-white border-neutral-200 hover:border-neutral-300 hover:shadow-md text-black'
                                      }`}
                                  >
                                    {/* 3D Storefront Awning & Signboard Banner */}
                                    <ShopStorefrontBanner
                                      shopName={shop.sellerName}
                                      shopNumber={shopNum}
                                      category={shop.category || 'GENERAL'}
                                      isPremium={shop.isPremiumSeller}
                                      isVerified={true}
                                      sellerId={shop.sellerId}
                                      marketName={currentMarket.name}
                                      variant="card"
                                    />

                                    <div className="p-4 space-y-3.5">
                                      {/* Shop Main Info */}
                                      <div className="flex justify-between items-start">
                                        <div className="flex gap-3 items-center">
                                          <div className="w-11 h-11 rounded-2xl bg-[#111111] text-white font-display font-black text-xs uppercase flex items-center justify-center shrink-0 border border-neutral-800 shadow-md">
                                            {shop.sellerName.substring(0, 2)}
                                          </div>
                                          <div>
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <h5 className={`font-black text-xs leading-none ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                                                {shop.sellerName}
                                              </h5>
                                              <GenesisShieldBadge sellerId={shop.sellerId} sellerName={shop.sellerName} />
                                              {shop.isPremiumSeller && (
                                                <span className="inline-flex items-center gap-0.5 bg-emerald-50 text-emerald-600 text-[8px] font-black px-2 py-0.5 rounded-full border border-emerald-100">
                                                  <Check className="w-2.5 h-2.5 stroke-[4]" />
                                                  <span>Elite</span>
                                                </span>
                                              )}
                                            </div>
                                            <span className="text-[10px] text-neutral-400 font-medium block mt-1.5 leading-snug">
                                              {shop.description}
                                            </span>
                                          </div>
                                        </div>

                                        <div className="bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 p-2 rounded-2xl transition-colors shrink-0">
                                          <ChevronRight className="w-4 h-4" />
                                        </div>
                                      </div>

                                      {/* Category Tag & Rating & Escrow */}
                                      <div className="flex justify-between items-center border-t border-neutral-100 dark:border-neutral-800/60 pt-2.5">
                                        <span className="text-[8px] bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-black px-2.5 py-1 rounded-lg uppercase tracking-wider">
                                          {shop.category || 'General'}
                                        </span>
                                        <div className="flex items-center gap-2 text-[10px] font-bold text-neutral-500">
                                          <span className="text-emerald-600 flex items-center gap-0.5">
                                            <ShieldCheck className="w-3.5 h-3.5" />
                                            <span>Safe Escrow</span>
                                          </span>
                                          <span>•</span>
                                          <span className="text-amber-500 flex items-center gap-1 font-mono">
                                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                                            <span>{shop.rating ? shop.rating : 'New'}</span>
                                          </span>
                                        </div>
                                      </div>

                                      {/* Products Store Window Display */}
                                      <div className="space-y-1.5 pt-1">
                                        <div className="flex justify-between items-center text-[9px] font-black text-neutral-400 uppercase tracking-widest">
                                          <span className="flex items-center gap-1">
                                            <ShoppingBag className="w-3 h-3 text-[#FF6B00]" />
                                            Store Window
                                          </span>
                                          <span className="font-mono text-[9px]">{previewProducts.length} items</span>
                                        </div>

                                        {previewProducts.length > 0 ? (
                                          <div className="flex gap-2.5 overflow-x-auto pb-1 select-none no-scrollbar">
                                            {previewProducts.map(p => (
                                              <div
                                                key={p.id}
                                                className="w-[110px] shrink-0 bg-[#FAFAFA] dark:bg-neutral-900 rounded-2xl overflow-hidden border border-neutral-150 dark:border-neutral-800 flex flex-col hover:border-neutral-300 transition-all"
                                              >
                                                <div className="aspect-square w-full bg-neutral-100 dark:bg-neutral-800 relative">
                                                  <img
                                                    src={p.image}
                                                    alt={p.name}
                                                    className="w-full h-full object-cover"
                                                  />
                                                </div>
                                                <div className="p-2 flex flex-col justify-between flex-1">
                                                  <h6 className="text-[9.5px] text-neutral-800 dark:text-neutral-200 font-black truncate leading-tight">
                                                    {p.name}
                                                  </h6>
                                                  <span className="text-[10px] text-[#FF6B00] font-black mt-1 block font-mono">
                                                    {formatPrice(p.price, currencySymbol)}
                                                  </span>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        ) : (
                                          <p className="text-[10px] text-neutral-400 italic">No products listed inside this shop</p>
                                        )}
                                      </div>

                                      {/* Enter Shop Button */}
                                      <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setSelectedMarketId(currentMarket.id);
                                            handleEnterShop(shop.sellerId, shop.sellerName, shop.category);
                                          }}
                                          className="w-full py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] text-white text-xs font-black uppercase tracking-widest rounded-2xl flex items-center justify-center gap-2 transition-all shadow-md active:scale-[0.98] cursor-pointer"
                                        >
                                          <span>Enter Shop</span>
                                          <ChevronRight className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>

                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </>
              )
            ) : (
              /* Level 1: Full vertical Market list view when viewAllMarkets is true */
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMarkets.map((m) => {
                  const stats = getMarketStats(m.id);
                  const isMarketSaved = savedMarketIds.includes(m.id);

                  return (
                    <div
                      key={m.id}
                      onClick={() => {
                        setActiveHorizontalMarketId(m.id);
                        setViewAllMarkets(false);
                        triggerLocalToast(`Switched to ${m.name}`);
                      }}
                      className={`rounded-[32px] overflow-hidden border transition-all duration-300 active:scale-[0.99] cursor-pointer text-left flex flex-col shadow-xs ${theme === 'dark'
                        ? 'bg-[#181818] border-neutral-800 hover:border-neutral-700 text-white'
                        : 'bg-white border-neutral-150 hover:border-neutral-200 hover:shadow-md text-black'
                        }`}
                    >
                      {/* Market image header */}
                      <div className="h-44 w-full relative bg-neutral-100">
                        <img
                          src={m.image}
                          alt={m.name}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-transparent"></div>

                        {/* Absolute layout badge overlays */}
                        <div className="absolute top-4 left-4 flex gap-1.5">
                          <div className="bg-[#137333]/90 backdrop-blur-xs text-white text-[9px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                            <span>{m.rating ? m.rating : 'New'}</span>
                          </div>
                          <div className="bg-emerald-600 text-white text-[9px] font-black px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                            <Check className="w-3 h-3 stroke-[3]" />
                            <span>Verified Market</span>
                          </div>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSaveMarket(m.id, m.name);
                          }}
                          className="absolute top-4 right-4 w-9 h-9 bg-black/20 hover:bg-black/40 backdrop-blur-xs rounded-full flex items-center justify-center text-white transition-all active:scale-90"
                        >
                          <Heart className={`w-4.5 h-4.5 ${isMarketSaved ? 'fill-rose-500 text-rose-500' : 'text-white'}`} />
                        </button>

                        {/* Meta location tags overlaid on image bottom */}
                        <div className="absolute bottom-4 left-5 right-5">
                          <span className="text-[9px] font-black tracking-widest text-amber-400 block uppercase leading-none mb-1">
                            {m.state}
                          </span>
                          <h3 className="font-display font-black text-sm text-white tracking-tight leading-tight">
                            {m.name}
                          </h3>
                        </div>
                      </div>

                      {/* Market Description & Dynamic Stats Footer */}
                      <div className={`p-5 space-y-4 ${theme === 'dark' ? 'bg-[#181818]' : 'bg-white'}`}>
                        <p className="text-[11px] text-neutral-500 leading-relaxed line-clamp-2">
                          {m.description}
                        </p>

                        <div className="flex items-center gap-2 text-[10px] text-neutral-400 font-bold">
                          <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                          <span className="truncate">{m.location}, {m.city}</span>
                        </div>

                        <div className="border-t border-neutral-100 pt-4 flex items-center justify-between">
                          <div className="flex gap-2">
                            <span className="text-[9px] bg-orange-50 text-[#FF6B00] border border-orange-100 font-black px-3 py-1.5 rounded-lg flex items-center gap-1">
                              <Store className="w-3.5 h-3.5" />
                              <span>{stats.shopsCount} Shops</span>
                            </span>
                            <span className="text-[9px] bg-[#FF6B00]/5 text-[#FF6B00] border border-[#FF6B00]/10 font-black px-3 py-1.5 rounded-lg flex items-center gap-1">
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>{stats.productsCount} Items</span>
                            </span>
                          </div>

                          <div className="text-[10px] font-black text-[#FF6B00] hover:underline flex items-center gap-0.5 uppercase tracking-wider">
                            <span>Enter</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </div>

                    </div>
                  );
                })}

                {filteredMarkets.length === 0 && (
                  <div className={`text-center py-12 rounded-3xl border border-dashed p-6 space-y-4 col-span-full ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200 shadow-xs'
                    }`}>
                    <Store className="w-10 h-10 text-neutral-400 mx-auto" />
                    <div className="space-y-1">
                      <h5 className={`font-black text-sm ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                        No {marketType} markets listed in {selectedState}
                      </h5>
                      <p className="text-xs text-neutral-400 max-w-xs mx-auto leading-relaxed">
                        Know a vibrant street market or digital vendor collective in {selectedState}? Request it to be verified and added to Marketplaza.
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setRequestFormData(prev => ({
                          ...prev,
                          market_type: marketType,
                          state: selectedState !== 'All States' ? selectedState : 'Lagos State'
                        }));
                        setIsRequestMarketOpen(true);
                      }}
                      className="inline-flex items-center gap-2 bg-[#FF6B00] hover:bg-[#E56000] text-white px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-wider shadow-md active:scale-95 transition-all cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[2.5]" />
                      <span>Request for Market</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </div>

      {/* Floating internal toast inside phone view */}
      {localToast && (
        <div className="absolute bottom-20 left-5 right-5 bg-neutral-950/95 backdrop-blur-md text-white text-[10px] font-bold px-4 py-2.5 rounded-xl text-center shadow-xl z-50 flex items-center justify-center gap-1.5 animate-bounce">
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping"></span>
          <span>{localToast}</span>
        </div>
      )}

    </div>
  );
}

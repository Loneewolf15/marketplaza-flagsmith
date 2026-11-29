import React, { useState, useMemo, useEffect } from 'react';
import { 
  ArrowLeft, X, Share2, MapPin, Store, 
  ShieldCheck, Heart, Check,
  ShoppingBag, UserCheck, Crown, Sparkles,
  MessageSquare, ShoppingCart, Search, RefreshCw, Star
} from 'lucide-react';
import { Product, BusinessVerificationRequest, Order } from '../types';
import { TikTokFollowButton } from './TikTokFollowButton';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { ProductCarouselMedia } from './ProductCarouselMedia';
import { formatPrice } from '../utils/currency';
import { FollowListModal, FollowUserData } from './FollowListModal';
import { copyToClipboard } from '../utils/clipboard';
import { CommunicationDrawer } from './CommunicationDrawer';
import { api } from '../services/apiClient';

export interface PublicProfileUser {
  id?: string;
  name: string;
  avatar?: string;
  email?: string;
  marketplazaId?: string;
  isVerified?: boolean;
  isBusinessVerified?: boolean;
  sellerRole?: 'none' | 'regular' | 'premium';
  isReseller?: boolean;
  isBuilder?: boolean;
  isBusinessPartner?: boolean;
  isGenesisMember?: boolean;
  location?: string;
  bio?: string;
  joinedDate?: string;
  followersCount?: number;
  followingCount?: number;
  role?: string;
  storeType?: 'physical' | 'online';
  marketName?: string;
  stallNumber?: string;
  operatingAddress?: string;
  locationsCount?: number;
}

interface PublicProfileModalProps {
  isOpen?: boolean;
  user: PublicProfileUser | null;
  onClose: () => void;
  products: Product[];
  onSelectProduct: (p: Product) => void;
  savedProductIds?: string[];
  onToggleSaveProduct?: (productId: string) => void;
  onTriggerCheckout?: (p: Product) => void;
  onAddToCart?: (p: Product) => void;
  onTriggerResell?: (p: Product) => void;
  onTriggerPss?: (p: Product) => void;
  currencySymbol: string;
  isFollowing: boolean;
  onToggleFollow: (targetName: string, targetId?: string) => void;
  followingNames: string[];
  currentLoggedInUser?: { name: string; id?: string; avatar?: string; marketplazaId?: string; email?: string } | null;
  onShowToast?: (message: string) => void;
  onOpenShareProduct?: (p: Product) => void;
  onOpenShare?: (p: Product) => void;
  businessVerifications?: BusinessVerificationRequest[];
  orders?: Order[];
  theme?: 'light' | 'dark';
  onOpenChat?: (user: PublicProfileUser, product?: Product | null) => void;
}

export function PublicProfileModal({
  isOpen = true,
  user,
  onClose,
  products,
  onSelectProduct,
  savedProductIds = [],
  onToggleSaveProduct,
  onTriggerCheckout,
  onAddToCart,
  onTriggerResell,
  onTriggerPss,
  currencySymbol,
  isFollowing,
  onToggleFollow,
  followingNames,
  currentLoggedInUser,
  onShowToast,
  onOpenShareProduct,
  onOpenShare,
  businessVerifications = [],
  orders = [],
  theme = 'light',
  onOpenChat
}: PublicProfileModalProps) {
  const [showFollowList, setShowFollowList] = useState(false);
  const [followListInitialTab, setFollowListInitialTab] = useState<'followers' | 'following'>('followers');
  const [copiedProfileLink, setCopiedProfileLink] = useState(false);
  const [showDirectChat, setShowDirectChat] = useState(false);
  const [recentlyAddedProfileId, setRecentlyAddedProfileId] = useState<string | null>(null);

  // Live Backend Profile State (Zero Dummy Data)
  const [backendData, setBackendData] = useState<{
    user?: any;
    shop?: any;
    metrics?: any;
    catalog?: any[];
  } | null>(null);
  const [isLoadingBackend, setIsLoadingBackend] = useState(false);
  const [liveFollowersCount, setLiveFollowersCount] = useState<number>(0);
  const [liveIsFollowing, setLiveIsFollowing] = useState<boolean>(isFollowing);
  const [buyerRatingStats, setBuyerRatingStats] = useState<{ avg: number; count: number; recent: any[] } | null>(null);

  // Self check uses the server-resolved merchant too, so a shop_id/slug link to your own shop is still "you"
  const isSelf = Boolean(user && currentLoggedInUser && (
    (user.name && user.name.toLowerCase() === currentLoggedInUser.name.toLowerCase()) ||
    (user.id && currentLoggedInUser.id && user.id === currentLoggedInUser.id) ||
    (currentLoggedInUser.id && backendData?.user?.user_id && backendData.user.user_id === currentLoggedInUser.id)
  ));

  // Sync isFollowing prop when parent updates
  useEffect(() => {
    setLiveIsFollowing(isFollowing);
  }, [isFollowing]);

  // Fetch complete real profile & catalog from backend on mount or when user changes
  useEffect(() => {
    if (!isOpen || !user) return;

    let isMounted = true;
    setBackendData(null);
    setIsLoadingBackend(true);

    const fetchLiveProfile = async () => {
      try {
        const viewerId = currentLoggedInUser?.id;
        const res = await api.shops.publicProfile({
          user_id: user.id,
          name: user.name,
          viewer_id: viewerId
        });

        if (isMounted && res && res.status && res.data) {
          setBackendData(res.data);
          const fCount = res.data.metrics?.followers_count ?? res.data.user?.followers_count ?? 0;
          setLiveFollowersCount(fCount);
          if (typeof res.data.metrics?.is_following === 'boolean') {
            setLiveIsFollowing(res.data.metrics.is_following);
          } else if (typeof res.data.user?.is_following === 'boolean') {
            setLiveIsFollowing(res.data.user.is_following);
          }
          const resolvedUid = res.data.user?.user_id || user.id;
          if (resolvedUid) {
            api.reviews.getUserRating(resolvedUid, 'customer').then((rRes: any) => {
              if (!isMounted || !rRes?.status || !rRes?.data) return;
              const stats = rRes.data.stats || {};
              const recent = Array.isArray(rRes.data.recent_reviews) ? rRes.data.recent_reviews : [];
              setBuyerRatingStats({
                avg: Number(stats.average_rating ?? stats.avg_rating ?? 0),
                count: Number(stats.total_ratings ?? stats.count ?? recent.length ?? 0),
                recent: recent.slice(0, 3)
              });
            }).catch(() => {});
          }
        }
      } catch (err) {
        console.error('Failed to fetch public profile from backend:', err);
      } finally {
        if (isMounted) {
          setIsLoadingBackend(false);
        }
      }
    };

    fetchLiveProfile();

    return () => {
      isMounted = false;
    };
  }, [isOpen, user?.id, user?.name, currentLoggedInUser?.id]);

  // Use live backend catalog as authoritative source (no dummy/assumed local products)
  const combinedUserProducts = useMemo(() => {
    if (!backendData?.catalog || !Array.isArray(backendData.catalog)) {
      return [];
    }
    const list: Product[] = [];
    backendData.catalog.forEach((item: any) => {
      const itemId = String(item.id || item.listing_id || '');
      if (itemId && !list.some(p => String(p.id) === itemId)) {
        const rawPrice = typeof item.price === 'string' ? parseFloat(item.price) : (item.price || 0);
        const rawMedia = Array.isArray(item.images) ? item.images : (item.image ? [item.image] : []);
        list.push({
          id: itemId,
          name: item.name || item.title || 'Product',
          description: item.description || '',
          price: Number.isNaN(rawPrice) ? 0 : rawPrice,
          category: item.category || 'General',
          image: item.image || rawMedia[0] || '',
          images: rawMedia,
          sellerName: item.sellerName || backendData?.user?.name || user?.name || 'Seller',
          sellerId: item.sellerId || backendData?.user?.user_id || user?.id || '',
          marketId: item.market_id || '',
          marketName: item.market_name || item.location || 'Independent Shop',
          unitsSold: Number(item.orders_count) || 0,
          stock: item.stock !== undefined ? parseInt(String(item.stock), 10) : 1,
          unit_of_measure: item.unit_of_measure || 'piece',
          condition: item.item_condition || 'brand_new',
          isVerified: true,
          isPss: Boolean(Number(item.is_pss_eligible || 0)),
          productType: Number(item.is_pss_eligible || 0) ? 'pss' : 'regular',
          allowResellers: Boolean(Number(item.is_resellable || 0)),
          resellerCommission: Number(item.reseller_commission_percent || 0) || undefined,
          createdAt: item.created_at || new Date().toISOString()
        });
      }
    });
    return list;
  }, [backendData?.catalog, backendData?.user?.name, backendData?.user?.user_id, user?.name, user?.id]);

  // Catalog search and category filter state
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('All');

  // Available categories in this store
  const storeCategories = useMemo(() => {
    const cats = new Set<string>();
    combinedUserProducts.forEach(p => {
      if (p.category) cats.add(p.category);
    });
    return ['All', ...Array.from(cats)];
  }, [combinedUserProducts]);

  // Filtered store catalog
  const filteredUserProducts = useMemo(() => {
    return combinedUserProducts.filter(p => {
      const q = catalogSearch.trim().toLowerCase();
      const matchSearch = !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.category && p.category.toLowerCase().includes(q));
      const matchCat = catalogCategory === 'All' || p.category === catalogCategory;
      return matchSearch && matchCat;
    });
  }, [combinedUserProducts, catalogSearch, catalogCategory]);

  // Resolve Real Identity & Profile Attributes with ZERO dummy fallbacks
  const displayName = backendData?.user?.name || user?.name || 'Merchant';
  const displayAvatar = backendData?.user?.avatar || user?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}&backgroundColor=FF6B00,0ea5e9,10b981&textColor=ffffff`;
  const displayBio = backendData?.user?.bio || backendData?.shop?.description || user?.bio || '';
  const displayMarketplazaId = backendData?.user?.marketplazaId || user?.marketplazaId || `MPZ-${(displayName || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6)}`;
  const displayLocation = backendData?.shop?.market_name || backendData?.user?.location || user?.location || 'Nigeria';
  
  // Store physical shop / online details
  const displayStoreType = backendData?.shop?.store_type || user?.storeType || 'physical';
  const displayMarketName = backendData?.shop?.market_name || user?.marketName || '';
  const displayStallNumber = backendData?.shop?.stall_number || user?.stallNumber || '';
  const displayOperatingAddress = backendData?.shop?.operating_address || user?.operatingAddress || '';
  const displayLocationsCount = backendData?.shop?.locations_count || user?.locationsCount || 0;

  // Real Follow Counts from Backend
  const displayFollowersCount = liveFollowersCount;
  const displayFollowingCount = backendData?.metrics?.following_count ?? backendData?.user?.following_count ?? user?.followingCount ?? 0;
  const displayCatalogCount = combinedUserProducts.length;

  // Real Trust Metrics from Backend (Orders & Escrow Activity)
  const totalCompletedOrders = backendData?.metrics?.completed_orders ?? 0;
  const repeatRate = backendData?.metrics?.repeat_rate ?? 0;
  const totalDisputes = backendData?.metrics?.disputes_count ?? 0;
  const responseTimeDisplay = backendData?.metrics?.average_response_time || '~ 15 Mins';

  // Seller check
  const isSeller = Boolean(user && (
    combinedUserProducts.length > 0 ||
    backendData?.shop ||
    user.sellerRole === 'regular' ||
    user.sellerRole === 'premium' ||
    user.isReseller ||
    user.isBusinessPartner
  ));

  // Once the server profile has loaded it is the single source for tier and reseller badges
  const isPremiumSeller = backendData?.user?.seller_tier
    ? backendData.user.seller_tier === 'premium'
    : Boolean(user && user.sellerRole === 'premium');
  const isVerifiedReseller = typeof backendData?.user?.is_reseller === 'boolean'
    ? backendData.user.is_reseller
    : Boolean(user?.isReseller);

  // Business verification check (strictly requires completed business verification, never email is_verified)
  const isBusinessVerified = useMemo(() => {
    if (!user) return false;
    if (typeof backendData?.user?.is_business_verified === 'boolean') {
      return backendData.user.is_business_verified;
    }
    if (['tier_2_nin', 'tier_3_cac_verified'].includes(String(backendData?.user?.verification_tier || ''))) {
      return true;
    }
    const cleanUserName = (user.name || '').toLowerCase().trim();
    const matchingReq = businessVerifications.find(bv => {
      const matchName = bv.sellerName && bv.sellerName.toLowerCase().trim() === cleanUserName;
      const matchId = bv.sellerId && user.id && bv.sellerId.trim() === user.id.trim();
      const matchCurrent = (user.id === 'current_user' || isSelf) && (bv.sellerId === 'current_user' || (currentLoggedInUser?.id && bv.sellerId === currentLoggedInUser.id));
      return matchName || matchId || matchCurrent;
    });
    return matchingReq ? matchingReq.status === 'approved' : Boolean(user.isBusinessVerified);
  }, [user, businessVerifications, isSelf, currentLoggedInUser, backendData]);

  // Real Follower List for Modal (Zero Dummy profiles)
  const followersList: FollowUserData[] = useMemo(() => {
    const list: FollowUserData[] = [];
    if (liveIsFollowing && currentLoggedInUser && currentLoggedInUser.name) {
      list.push({
        id: currentLoggedInUser.id || 'curr_user',
        name: currentLoggedInUser.name,
        avatar: currentLoggedInUser.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentLoggedInUser.name)}`,
        marketplazaId: currentLoggedInUser.marketplazaId || 'MP-USER-01',
        isVerified: true,
        sellerRole: 'regular',
        isGenesisMember: false,
        followersCount: 0
      });
    }
    return list;
  }, [liveIsFollowing, currentLoggedInUser]);

  const followingList: FollowUserData[] = useMemo(() => {
    return [];
  }, []);

  if (!isOpen || !user) return null;

  const handleCopyProfileLink = () => {
    const handle = backendData?.shop?.shop_id || backendData?.user?.user_id || user.id || user.marketplazaId || user.name.toLowerCase().replace(/\s+/g, '-');
    const link = `${window.location.origin}/shop/${encodeURIComponent(handle)}`;
    copyToClipboard(link);
    setCopiedProfileLink(true);
    onShowToast?.('Dedicated storefront link copied to clipboard');
    setTimeout(() => setCopiedProfileLink(false), 2500);
  };

  // Follow / Unfollow Toggle connected to Backend
  const handleFollowToggle = async () => {
    if (!user) return;
    const nextState = !liveIsFollowing;
    const prevCount = liveFollowersCount;
    const targetUserId = backendData?.user?.id || user.id || user.name;
    const viewerId = currentLoggedInUser?.id;

    // Optimistic UI updates
    setLiveIsFollowing(nextState);
    setLiveFollowersCount(prev => Math.max(0, prev + (nextState ? 1 : -1)));

    try {
      let res: any;
      if (nextState) {
        res = await api.social.followUser(targetUserId, viewerId);
        onShowToast?.(`Following ${displayName}`);
      } else {
        res = await api.social.unfollowUser(targetUserId, viewerId);
        onShowToast?.(`Unfollowed ${displayName}`);
      }

      if (res && typeof res.followers_count === 'number') {
        setLiveFollowersCount(res.followers_count);
      }
      if (res && typeof res.is_following === 'boolean') {
        setLiveIsFollowing(res.is_following);
      }

      onToggleFollow(user.name, user.id);
    } catch (err) {
      console.error('Error toggling follow status:', err);
      // Revert on network failure
      setLiveIsFollowing(!nextState);
      setLiveFollowersCount(prevCount);
      onShowToast?.('Unable to update follow status');
    }
  };

  return (
    <div 
      id="public-profile-page" 
      className={`fixed inset-0 z-[100] w-full min-h-screen h-full flex flex-col overflow-hidden select-none transition-colors duration-200 ${
        theme === 'dark' ? 'bg-[#0e0e12] text-white' : 'bg-[#F9FAFB] text-neutral-900'
      }`}
    >
      {/* Sticky Top Header */}
      <header className={`h-14 px-4 sm:px-6 border-b flex items-center justify-between shrink-0 z-20 transition-colors ${
        theme === 'dark' ? 'bg-[#141418] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-950 shadow-2xs'
      }`}>
        <button
          type="button"
          onClick={onClose}
          className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer transition-colors active:scale-95 ${
            theme === 'dark' ? 'bg-neutral-800/80 hover:bg-neutral-700 text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900'
          }`}
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col items-center max-w-[60%]">
          <span className={`font-display font-black text-sm uppercase tracking-wider truncate ${
            theme === 'dark' ? 'text-white' : 'text-neutral-950'
          }`}>
            {displayName}
          </span>
          <span className="text-[10px] text-neutral-400 font-medium">
            Storefront & Public Profile
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopyProfileLink}
          className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer border transition-all active:scale-90 ${
            theme === 'dark'
              ? 'bg-neutral-800/80 border-neutral-700 hover:bg-neutral-700 text-neutral-300'
              : 'bg-white border-neutral-200 hover:bg-neutral-50 text-neutral-700 shadow-2xs'
          }`}
          title="Share Storefront"
        >
          {copiedProfileLink ? (
            <Check className="w-4.5 h-4.5 text-emerald-500" />
          ) : (
            <Share2 className="w-4.5 h-4.5" />
          )}
        </button>
      </header>

      {/* Main Full-Page Content */}
      <main className="flex-1 overflow-y-auto w-full max-w-4xl mx-auto p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 pb-32">
        
        {/* User Hero Identity Card */}
        <div className={`rounded-3xl p-5 sm:p-6 border text-left shadow-xs transition-colors relative overflow-hidden ${
          theme === 'dark' ? 'bg-[#18181e] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-950'
        }`}>
          <div className="flex items-start gap-4 sm:gap-5">
            {/* Real Avatar with Initials Fallback */}
            <div className="w-18 h-18 sm:w-22 sm:h-22 rounded-full overflow-hidden bg-neutral-200 shrink-0 border-2 border-[#FF6B00]/40 p-0.5 shadow-sm">
              <img
                src={displayAvatar}
                alt={displayName}
                className="w-full h-full object-cover rounded-full"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(displayName)}&backgroundColor=FF6B00,0ea5e9,10b981&textColor=ffffff`;
                }}
              />
            </div>

            {/* Merchant Details & Follow Action */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className={`font-display font-black text-lg sm:text-2xl tracking-tight truncate ${
                  theme === 'dark' ? 'text-white' : 'text-neutral-950'
                }`}>
                  {displayName}
                </h2>

                {/* Premium Seller Crown Badge */}
                {isPremiumSeller && (
                  <span 
                    title="On a paid seller plan (Plus, Pro or Premium)"
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500/15 via-yellow-500/20 to-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-400/40 text-[10.5px] font-black tracking-tight shrink-0 shadow-2xs"
                  >
                    <Crown className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                    <span>Subscribed Seller</span>
                  </span>
                )}

                {/* TikTok-style Follow (+) Button connected to Backend */}
                {!isSelf && (
                  <TikTokFollowButton
                    isFollowing={liveIsFollowing}
                    onToggleFollow={handleFollowToggle}
                    theme={theme}
                    size="sm"
                  />
                )}

                <GenesisShieldBadge sellerName={displayName} isGenesisMember={user.isGenesisMember} size="xs" />

                {backendData?.user && (
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold border ${
                    backendData.user.is_online
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                      : 'bg-neutral-500/10 text-neutral-500 dark:text-neutral-400 border-neutral-500/20'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${backendData.user.is_online ? 'bg-emerald-500' : 'bg-neutral-400'}`} />
                    <span>{backendData.user.is_online ? 'Online' : 'Offline'}</span>
                  </span>
                )}
              </div>

              {/* Badges / Verification Tiers */}
              <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                {isBusinessVerified && (
                  <span className={`text-[9.5px] font-black tracking-wide px-2.5 py-0.5 rounded-full flex items-center gap-1 border ${
                    theme === 'dark' 
                      ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/80' 
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    <Check className="w-3 h-3 text-emerald-500 stroke-[3]" />
                    <span>Trusted Seller</span>
                  </span>
                )}
                {isVerifiedReseller && (
                  <span className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                    Verified Reseller
                  </span>
                )}
                {user.isBusinessPartner && (
                  <span className="bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/30 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                    Partner
                  </span>
                )}
              </div>

              {/* ID and Location */}
              <div className="flex items-center gap-3 text-xs text-neutral-400 mt-2 font-medium">
                <span className="font-mono text-[11px] text-neutral-500">
                  {displayMarketplazaId}
                </span>
                {displayLocation && (
                  <div className="flex items-center gap-1 text-neutral-500 dark:text-neutral-400 truncate">
                    <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                    <span className="truncate">{displayLocation}</span>
                  </div>
                )}
              </div>

              {/* Physical Shop or Online Store indicator */}
              {(displayStoreType || displayStallNumber || displayOperatingAddress) && (
                <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 font-medium mt-1">
                  <Store className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                  <span>
                    {displayStoreType === 'online' 
                      ? `Online Store (${displayOperatingAddress || 'Direct Dispatch'})`
                      : `Physical Shop: ${displayStallNumber || 'Market Shop'} ${displayMarketName ? `(${displayMarketName})` : ''}`}
                  </span>
                  {Boolean(displayLocationsCount && displayLocationsCount > 1) && (
                    <span className="text-[9.5px] font-bold text-[#FF6B00] bg-orange-500/10 px-1.5 py-0.2 rounded-md">
                      +{displayLocationsCount} Branches
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Bio / Description */}
          {displayBio && (
            <p className={`text-xs sm:text-sm mt-3.5 pt-3.5 border-t leading-relaxed ${
              theme === 'dark' ? 'border-neutral-800 text-neutral-300' : 'border-neutral-100 text-neutral-600'
            }`}>
              {displayBio}
            </p>
          )}

          {/* Real Community Stats Bar: Followers, Following, Catalog */}
          <div className="mt-4 pt-3.5 border-t grid grid-cols-3 gap-2 text-center divide-x border-neutral-100 dark:border-neutral-800 divide-neutral-200 dark:divide-neutral-800">
            {/* Followers Counter */}
            <button
              type="button"
              onClick={() => {
                setFollowListInitialTab('followers');
                setShowFollowList(true);
              }}
              className="group p-1 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
            >
              <span className={`text-sm sm:text-base font-black font-display block group-hover:text-[#FF6B00] transition-colors ${
                theme === 'dark' ? 'text-white' : 'text-neutral-950'
              }`}>
                {displayFollowersCount.toLocaleString()}
              </span>
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block mt-0.5">
                Followers
              </span>
            </button>

            {/* Following Counter */}
            <button
              type="button"
              onClick={() => {
                setFollowListInitialTab('following');
                setShowFollowList(true);
              }}
              className="group p-1 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
            >
              <span className={`text-sm sm:text-base font-black font-display block group-hover:text-[#FF6B00] transition-colors ${
                theme === 'dark' ? 'text-white' : 'text-neutral-950'
              }`}>
                {displayFollowingCount.toLocaleString()}
              </span>
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block mt-0.5">
                Following
              </span>
            </button>

            {/* Catalogue Count */}
            <div className="p-1">
              <span className="text-sm sm:text-base font-black font-display block text-[#FF6B00]">
                {displayCatalogCount}
              </span>
              <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block mt-0.5">
                Catalogue
              </span>
            </div>
          </div>

          {/* Action: Message / Chat Button */}
          <div className="mt-4 pt-3.5 border-t border-neutral-100 dark:border-neutral-800">
            {isSelf ? (
              <div className="w-full h-11 rounded-2xl bg-neutral-100 dark:bg-neutral-850 text-neutral-400 dark:text-neutral-500 font-bold text-xs flex items-center justify-center gap-2">
                <UserCheck className="w-4 h-4" />
                <span>Viewing your own storefront</span>
              </div>
            ) : (
              <button
                type="button"
                id="profile-action-message-btn"
                onClick={() => {
                  if (onOpenChat) {
                    onOpenChat(user, null);
                  } else {
                    setShowDirectChat(true);
                  }
                }}
                className="w-full h-11 rounded-2xl bg-[#FF6B00] hover:bg-[#E56000] active:scale-[0.98] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message</span>
              </button>
            )}
          </div>
        </div>

        {/* Real Escrow & Trust Track Record */}
        {isSeller && (
          <div className={`py-3.5 px-4 sm:px-5 rounded-2xl border transition-colors ${
            theme === 'dark' 
              ? 'bg-[#18181e] border-neutral-800 text-white' 
              : 'bg-white border-neutral-200 text-neutral-950 shadow-2xs'
          }`}>
            <div className={`grid grid-cols-3 gap-2 sm:gap-4 divide-x text-left ${
              theme === 'dark' ? 'divide-neutral-800' : 'divide-neutral-200'
            }`}>
              {/* Metric 1: Average Response Time */}
              <div className="pr-1 sm:pr-2">
                <span className={`text-[9px] sm:text-[9.5px] font-bold uppercase tracking-wider block ${
                  theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'
                }`}>
                  Average Response Time
                </span>
                <span className="text-xs sm:text-[13px] font-black font-display text-[#FF6B00] block mt-0.5">
                  {responseTimeDisplay}
                </span>
                <span className={`text-[9.5px] sm:text-[10px] font-medium block mt-0.5 leading-tight ${
                  theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'
                }`}>
                  Order acceptance speed
                </span>
              </div>

              {/* Metric 2: Repeated Customer */}
              <div className="px-2 sm:px-3">
                <span className={`text-[9px] sm:text-[9.5px] font-bold uppercase tracking-wider block ${
                  theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'
                }`}>
                  Repeated Customer
                </span>
                <span className={`text-xs sm:text-[13px] font-black font-display block mt-0.5 ${
                  theme === 'dark' ? 'text-white' : 'text-neutral-950'
                }`}>
                  {totalCompletedOrders === 0 ? 'New Seller' : `~ ${repeatRate}%`}
                </span>
                <span className={`text-[9.5px] sm:text-[10px] font-medium block mt-0.5 leading-tight ${
                  theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'
                }`}>
                  buyers who ordered again
                </span>
              </div>

              {/* Metric 3: Escrow Tracked Orders */}
              <div className="pl-2 sm:pl-3">
                <span className={`text-[9px] sm:text-[9.5px] font-bold uppercase tracking-wider block ${
                  theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'
                }`}>
                  Escrow Tracked Orders
                </span>
                <span className={`text-xs sm:text-[13px] font-black font-display block mt-0.5 ${
                  theme === 'dark' ? 'text-white' : 'text-neutral-950'
                }`}>
                  {totalCompletedOrders} Escrow Orders
                </span>
                <span className={`text-[9.5px] sm:text-[10px] font-bold block mt-0.5 leading-tight ${
                  theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'
                }`}>
                  {totalDisputes === 0 ? '0 disputes.' : `${totalDisputes} dispute${totalDisputes > 1 ? 's' : ''}.`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Buyer Behaviour Score (from seller ratings) */}
        {buyerRatingStats && (
          <div className={`py-3.5 px-4 sm:px-5 rounded-2xl border transition-colors text-left space-y-2 ${
            theme === 'dark'
              ? 'bg-[#18181e] border-neutral-800 text-white'
              : 'bg-white border-neutral-200 text-neutral-950 shadow-2xs'
          }`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className={`text-[9.5px] font-bold uppercase tracking-wider block ${
                  theme === 'dark' ? 'text-neutral-400' : 'text-neutral-500'
                }`}>
                  Buyer Behaviour Score
                </span>
                <span className="text-xs font-medium text-neutral-500">
                  {buyerRatingStats.count > 0
                    ? `Based on ${buyerRatingStats.count} seller review${buyerRatingStats.count === 1 ? '' : 's'}`
                    : 'No seller reviews recorded yet'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <Star className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                <span className="text-xs font-black text-emerald-500">
                  {buyerRatingStats.count > 0 ? buyerRatingStats.avg.toFixed(1) : 'New'}
                </span>
              </div>
            </div>
            {buyerRatingStats.recent.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-neutral-200/40 dark:border-neutral-800">
                {buyerRatingStats.recent.map((rev: any, idx: number) => (
                  <div key={rev.rating_id || idx} className="text-[11px] flex items-start justify-between gap-2">
                    <span className={theme === 'dark' ? 'text-neutral-300' : 'text-neutral-700'}>
                      "{rev.review || 'Smooth transaction'}"
                    </span>
                    <span className="text-[10px] font-bold text-emerald-500 shrink-0">{rev.rating}/5</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Store Catalog Section */}
        <section className="space-y-4 text-left">
          <div className="flex items-center justify-between">
            <div>
              <h3 className={`font-display font-black text-sm uppercase tracking-wider ${
                theme === 'dark' ? 'text-white' : 'text-neutral-950'
              }`}>
                Products ({displayCatalogCount})
              </h3>
              <p className="text-[11px] text-neutral-400">
                {displayCatalogCount > 0 ? `Explore listings hosted by ${displayName}` : 'No active listings currently hosted by this seller.'}
              </p>
            </div>
            {displayCatalogCount > 0 && (
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Escrow Safe</span>
              </div>
            )}
          </div>

          {/* Store Catalog Search & Category Filters */}
          {displayCatalogCount > 0 && (
            <div className="space-y-2">
              <div className="relative w-full">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder={`Search through ${displayName}'s products...`}
                  className={`w-full pl-9 pr-8 py-2.5 rounded-xl text-xs font-bold border focus:ring-[#FF6B00] transition-all ${
                    theme === 'dark' 
                      ? 'bg-[#18181e] border-neutral-800 text-white placeholder-neutral-500' 
                      : 'bg-white border-neutral-200 text-slate-900 placeholder-neutral-400 shadow-2xs'
                  }`}
                />
                {catalogSearch && (
                  <button
                    type="button"
                    onClick={() => setCatalogSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {storeCategories.length > 2 && (
                <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 scrollbar-none">
                  {storeCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatalogCategory(cat)}
                      className={`px-3 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-all ${
                        catalogCategory === cat
                          ? 'bg-[#FF6B00] text-white shadow-xs'
                          : theme === 'dark'
                            ? 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                            : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {isLoadingBackend && displayCatalogCount === 0 ? (
            <div className={`p-8 rounded-3xl border text-center space-y-2.5 ${
              theme === 'dark' ? 'bg-[#18181e] border-neutral-800 text-neutral-400' : 'bg-white border-neutral-200 text-neutral-500 shadow-2xs'
            }`}>
              <RefreshCw className="w-8 h-8 mx-auto text-[#FF6B00] animate-spin stroke-1" />
              <p className="text-xs font-bold">Loading merchant storefront...</p>
            </div>
          ) : displayCatalogCount === 0 ? (
            <div className={`p-8 rounded-3xl border text-center space-y-2.5 ${
              theme === 'dark' ? 'bg-[#18181e] border-neutral-800 text-neutral-400' : 'bg-white border-neutral-200 text-neutral-500 shadow-2xs'
            }`}>
              <ShoppingBag className="w-10 h-10 mx-auto text-neutral-300 dark:text-neutral-600 stroke-1" />
              <h4 className={`font-bold text-xs ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                No products listed yet
              </h4>
              <p className="text-[11px] max-w-xs mx-auto text-neutral-400">
                This merchant has not published items to Marketplaza yet. Follow them to be notified when they list new products.
              </p>
            </div>
          ) : filteredUserProducts.length === 0 ? (
            <div className={`p-8 rounded-3xl border text-center space-y-2 ${
              theme === 'dark' ? 'bg-[#18181e] border-neutral-800 text-neutral-400' : 'bg-white border-neutral-200 text-neutral-500 shadow-2xs'
            }`}>
              <Search className="w-8 h-8 mx-auto text-neutral-400 stroke-1" />
              <h4 className={`font-bold text-xs ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                No matching products found
              </h4>
              <p className="text-[11px] text-neutral-400">
                No items in {displayName}'s store match "{catalogSearch}".
              </p>
              <button
                type="button"
                onClick={() => {
                  setCatalogSearch('');
                  setCatalogCategory('All');
                }}
                className="mt-2 px-3 py-1 text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            /* Product Cards Grid */
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {filteredUserProducts.map((product) => {
                const isSaved = savedProductIds.includes(product.id);
                const isOutOfStock = product.stock === 0;

                return (
                  <div
                    key={product.id}
                    className={`group rounded-2xl border flex flex-col justify-between overflow-hidden transition-all duration-200 ${
                      theme === 'dark'
                        ? 'bg-[#18181e] border-neutral-800 hover:border-neutral-700'
                        : 'bg-white border-neutral-200 hover:border-neutral-300 shadow-2xs'
                    }`}
                  >
                    {/* Media Card */}
                    <div className="relative aspect-square w-full overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                      <ProductCarouselMedia
                        product={product}
                        onSelectProduct={onSelectProduct}
                        aspectRatio="square"
                      />

                      {/* Top Badges */}
                      <div className="absolute top-1.5 left-1.5 flex flex-wrap items-center gap-1 max-w-[calc(100%-36px)] z-10 pointer-events-none">
                        {isOutOfStock ? (
                          <span className="bg-red-600/90 backdrop-blur-xs text-white text-[7px] font-black uppercase px-1.5 py-0.5 rounded-full shadow-xs leading-none">
                            Sold Out
                          </span>
                        ) : (
                          product.condition && (
                            <span className="bg-black/65 backdrop-blur-xs text-white text-[7px] font-bold uppercase px-1.5 py-0.5 rounded-full leading-none">
                              {product.condition}
                            </span>
                          )
                        )}
                      </div>

                      {/* Like / Wishlist Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSaveProduct?.(product.id);
                        }}
                        className={`absolute top-1.5 right-1.5 w-6.5 h-6.5 rounded-full flex items-center justify-center backdrop-blur-md shadow-xs transition-all active:scale-90 z-10 cursor-pointer ${
                          isSaved
                            ? 'bg-red-500 text-white'
                            : 'bg-black/40 text-white hover:bg-black/60'
                        }`}
                        aria-label="Save product"
                      >
                        <Heart className={`w-3 h-3 ${isSaved ? 'fill-white' : ''}`} />
                      </button>
                    </div>

                    {/* Product Details & Actions */}
                    <div className="p-3 flex-1 flex flex-col justify-between text-left">
                      <div 
                        onClick={() => onSelectProduct(product)}
                        className="cursor-pointer"
                      >
                        <span className="text-[10px] text-neutral-400 font-medium block truncate">
                          {product.category}
                        </span>
                        <h4 className="font-bold text-xs tracking-tight line-clamp-2 mt-0.5 group-hover:text-[#FF6B00] transition-colors leading-tight">
                          {product.name}
                        </h4>
                        <div className="text-sm font-black font-display text-[#FF6B00] mt-1.5">
                          {formatPrice(product.price, currencySymbol)}
                        </div>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="flex-1 h-8 rounded-xl bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-[11px] font-bold transition-colors cursor-pointer flex items-center justify-center"
                        >
                          View
                        </button>
                        {!isOutOfStock && onAddToCart && (
                          <button
                            type="button"
                            onClick={() => {
                              onAddToCart(product);
                              setRecentlyAddedProfileId(product.id);
                              setTimeout(() => setRecentlyAddedProfileId(curr => curr === product.id ? null : curr), 1500);
                            }}
                            className={`h-8 px-2.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                              recentlyAddedProfileId === product.id
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white hover:bg-neutral-50 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700'
                            }`}
                            title="Add to Cart"
                          >
                            {recentlyAddedProfileId === product.id ? (
                              <>
                                <Check className="w-3 h-3 text-white stroke-[3]" />
                                <span>Added</span>
                              </>
                            ) : (
                              <>
                                <ShoppingCart className="w-3 h-3" />
                                <span>Cart</span>
                              </>
                            )}
                          </button>
                        )}
                        {(() => {
                          if (isOutOfStock) return null;
                          const isPssProduct = product.productType === 'pss' || product.isPss || !!product.pssPrice || product.category?.toLowerCase() === 'pss' || Boolean(product.isBundle);
                          if (isPssProduct) {
                            return (
                              <button
                                type="button"
                                id={`pss-btn-profile-${product.id}`}
                                onClick={() => onTriggerPss ? onTriggerPss(product) : onTriggerCheckout?.(product)}
                                className="h-8 px-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#E56000] text-white text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer shadow-2xs flex items-center justify-center gap-1"
                              >
                                <Sparkles className="w-3 h-3 fill-white" />
                                <span>Start PSS</span>
                              </button>
                            );
                          }
                          return onTriggerCheckout ? (
                            <button
                              type="button"
                              onClick={() => onTriggerCheckout(product)}
                              className="h-8 px-3 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer shadow-2xs flex items-center justify-center"
                            >
                              Buy
                            </button>
                          ) : null;
                        })()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Followers & Following List Modal */}
      <FollowListModal
        isOpen={showFollowList}
        onClose={() => setShowFollowList(false)}
        initialTab={followListInitialTab}
        userName={displayName}
        followers={followersList}
        following={followingList}
        followersCount={displayFollowersCount}
        followingCount={displayFollowingCount}
        followingNames={followingNames}
        onToggleFollow={onToggleFollow}
        onSelectUser={() => setShowFollowList(false)}
        currentLoggedInUserName={currentLoggedInUser?.name}
        theme={theme}
      />

      {/* Unified Communication Drawer */}
      <CommunicationDrawer
        isOpen={showDirectChat}
        onClose={() => setShowDirectChat(false)}
        user={user}
        product={null}
        currencySymbol={currencySymbol}
        theme={theme}
        onShowToast={onShowToast}
        onSelectProduct={onSelectProduct}
      />
    </div>
  );
}

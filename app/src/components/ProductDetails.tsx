import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, MapPin, CheckCircle, Heart, Share2, Repeat, 
  MessageSquare, ShoppingCart, ShoppingBag, ShieldCheck, Truck, Sparkles, Send, Clock, Flame, Star,
  ZoomIn, ZoomOut, Maximize2, ChevronLeft, ChevronRight, RotateCcw, Building2, CheckCircle2, Check, Crown,
  ArrowLeft, RefreshCw, Store, Play, Video
} from 'lucide-react';
import { Product, ProductReview, BusinessVerificationRequest } from '../types';
import { getProductLocationDisplay } from '../data/locations';
import { formatPrice } from '../utils/currency';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { TikTokFollowButton } from './TikTokFollowButton';
import { recordProductInteraction } from '../utils/personalization';
import { getColorSwatch } from '../utils/variantUtils';
import { getUserStats, KNOWN_USER_STATS } from '../utils/userStats';
import { copyToClipboard } from '../utils/clipboard';
import { getProductSlug } from '../utils/slug';
import { CommunicationDrawer } from './CommunicationDrawer';
import { MarketplazaWatermark } from './MarketplazaWatermark';
import { fetchListingById, fetchListingReviews } from '../services/listingService';
import { resolveProductImageUrl, getProductFallbackImage } from '../utils/imageUrl';
import { api } from '../services/apiClient';
import { getTaxonomyExperimentVariant, getProductCtaVariant, getPssNudgeVariant, trackExperimentEvent, isDeliveryAgentOnboardingEnabled, initFlagsmithExperiment } from '../services/flagsmithService';
import { buildWhatsAppQuickShareText } from '../data/taxonomy';

interface ProductDetailsProps {
  product: Product;
  onClose: () => void;
  onSelectCategory?: (category: string) => void;
  isSaved: boolean;
  onToggleSave: () => void;
  onTriggerCheckout: (options?: { selectedSize?: string; selectedColor?: string; selectedVariants?: Record<string, string> }) => void;
  onTriggerResell: () => void;
  onAddToCart: (options?: { selectedSize?: string; selectedColor?: string; selectedVariants?: Record<string, string> }) => void;
  currencySymbol: string;
  // Role upgrade props
  deliveryRole?: 'none' | 'pending' | 'approved' | 'rejected';
  onTriggerDeliveryPartner?: () => void;
  isPartner?: boolean;
  onTriggerPartner?: () => void;
  isReseller?: boolean;
  onTriggerResellerActivation?: () => void;
  onTriggerPss?: (product: Product) => void;
  reviews?: ProductReview[];
  theme?: 'light' | 'dark';
  businessVerifications?: BusinessVerificationRequest[];
  // Additional props for "More from this Shop"
  allProducts?: Product[];
  onSelectProduct?: (product: Product) => void;
  savedProductIds?: string[];
  onToggleSaveProduct?: (productId: string) => void;
  onTriggerCheckoutForProduct?: (product: Product) => void;
  onAddToCartForProduct?: (product: Product) => void;
  onTriggerResellForProduct?: (product: Product) => void;
  onOpenShare?: (product: Product) => void;
  onViewUserProfile?: (user: { id?: string; name: string; avatar?: string; marketplazaId?: string; isVerified?: boolean; isBusinessVerified?: boolean; sellerRole?: string }) => void;
  isFollowingSeller?: (sellerName: string) => boolean;
  onToggleFollowSeller?: (sellerName: string, sellerId?: string) => void;
  onOpenChat?: (user: any, product?: Product | null) => void;
  orders?: any[];
  currentUserId?: string;
}

export function ProductDetails({
  product,
  onClose,
  onSelectCategory,
  isSaved,
  onToggleSave,
  onTriggerCheckout,
  onTriggerResell,
  onAddToCart,
  currencySymbol,
  deliveryRole = 'none',
  onTriggerDeliveryPartner,
  isPartner = false,
  onTriggerPartner,
  isReseller = false,
  onTriggerResellerActivation,
  onTriggerPss,
  reviews = [],
  theme = 'dark',
  businessVerifications = [],
  allProducts = [],
  onSelectProduct,
  savedProductIds = [],
  onToggleSaveProduct,
  onTriggerCheckoutForProduct,
  onAddToCartForProduct,
  onTriggerResellForProduct,
  onOpenShare,
  onViewUserProfile,
  isFollowingSeller,
  onToggleFollowSeller,
  onOpenChat,
  orders = [],
  currentUserId,
}: ProductDetailsProps) {
  // Live backend synchronized product and reviews
  const [currentProduct, setCurrentProduct] = useState<Product>(product);
  const [activeImage, setActiveImage] = useState(product.image);
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [cartSuccessFeedback, setCartSuccessFeedback] = useState(false);
  // Re-render once Flagsmith flags load, so the CTA shows the assigned variant (and records its exposure)
  const [, setFlagsLoaded] = useState(false);
  useEffect(() => { initFlagsmithExperiment().then(() => setFlagsLoaded(true)).catch(() => {}); }, []);
  const [recentlyAddedRecId, setRecentlyAddedRecId] = useState<string | null>(null);
  const [isLiveSyncing, setIsLiveSyncing] = useState<boolean>(false);
  const [hasLiveSynced, setHasLiveSynced] = useState<boolean>(false);

  // Variant selector states
  const [selectedSize, setSelectedSize] = useState<string>(product.sizes?.[0] || '');
  const [selectedColor, setSelectedColor] = useState<string>(product.colors?.[0] || '');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    product.variants?.forEach(v => {
      if (v.values.length > 0) initial[v.name] = v.values[0];
    });
    return initial;
  });

  // Live reviews state
  const [liveReviews, setLiveReviews] = useState<ProductReview[]>(() => {
    return reviews.filter(r => r.productId === product.id);
  });
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewText, setNewReviewText] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewSubmitMessage, setReviewSubmitMessage] = useState<string | null>(null);

  const handleSubmitReview = async () => {
    if (!newReviewText.trim()) return;
    setIsSubmittingReview(true);
    setReviewSubmitMessage(null);
    try {
      const res = await api.post('reviews/addOrEditReview', {
        listing_id: currentProduct.id,
        rating: newReviewRating,
        comment: newReviewText.trim()
      });
      if (res.status) {
        const newRev: ProductReview = {
          id: `rev-${Date.now()}`,
          productId: currentProduct.id,
          buyerName: 'You',
          rating: newReviewRating,
          text: newReviewText.trim(),
          date: 'Just now'
        };
        setLiveReviews(prev => [newRev, ...prev]);
        setShowReviewModal(false);
        setNewReviewText('');
      } else {
        setReviewSubmitMessage(res.message || 'Unable to submit review. A completed order may be required.');
      }
    } catch (err: any) {
      setReviewSubmitMessage(err?.message || 'Error submitting review. Please check your connection.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  // Check if current user has an order for this product that has been delivered / completed with escrow released
  const canLeaveReview = useMemo(() => {
    if (!currentUserId || !orders || !Array.isArray(orders)) return false;
    return orders.some((o: any) => {
      if (o.isSellerOrder) return false;
      const status = String(o.status || o.order_status || '').toLowerCase();
      const isCompleted = ['completed', 'delivered'].includes(status) || o.escrowStatus === 'released';
      if (!isCompleted) return false;
      if (o.productId && String(o.productId) === String(currentProduct.id)) return true;
      if (Array.isArray(o.items) && o.items.some((it: any) => String(it.productId || it.product?.id || it.id) === String(currentProduct.id))) return true;
      return false;
    });
  }, [currentUserId, orders, currentProduct.id]);

  // Fullscreen ImageViewer state
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const [viewerImageIndex, setViewerImageIndex] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [touchDistance, setTouchDistance] = useState<number | null>(null);

  // Sync with live backend whenever product.id changes
  useEffect(() => {
    setCurrentProduct(product);
    setActiveImage(product.image);
    setSelectedSize(product.sizes?.[0] || '');
    setSelectedColor(product.colors?.[0] || '');
    const initial: Record<string, string> = {};
    product.variants?.forEach(v => {
      if (v.values.length > 0) initial[v.name] = v.values[0];
    });
    setSelectedVariants(initial);

    // Initial local reviews
    const matchingLocalReviews = reviews.filter(r => r.productId === product.id);
    setLiveReviews(matchingLocalReviews);

    recordProductInteraction(product, 'view');
    const scrollContainer = document.getElementById('product-details-scroll-container');
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }

    // Connect to live backend
    let isMounted = true;
    setIsLiveSyncing(true);

    Promise.all([
      fetchListingById(product.id),
      fetchListingReviews(product.id)
    ]).then(([backendListing, backendReviews]) => {
      if (!isMounted) return;
      if (backendListing) {
        const normalizedImg = resolveProductImageUrl(backendListing.image) || backendListing.image;
        const normalizedImgs = (backendListing.images && backendListing.images.length > 0)
          ? Array.from(new Set(backendListing.images.map((img: string) => resolveProductImageUrl(img) || img).filter(Boolean)))
          : undefined;

        const effectiveSellerPic = (backendListing as any).seller_profile_pic || (backendListing as any).seller_avatar || backendListing.sellerAvatar || '';

        setCurrentProduct(prev => ({
          ...prev,
          ...backendListing,
          // Retain high quality images if backend returns placeholder
          image: normalizedImg || prev.image,
          images: normalizedImgs || prev.images,
          sellerAvatar: effectiveSellerPic || prev.sellerAvatar,
          seller_profile_pic: effectiveSellerPic || (prev as any).seller_profile_pic
        }));
        if (normalizedImg) {
          setActiveImage(normalizedImg);
        }
        if (backendListing.sizes && backendListing.sizes.length > 0 && !selectedSize) {
          setSelectedSize(backendListing.sizes[0]);
        }
        if (backendListing.colors && backendListing.colors.length > 0 && !selectedColor) {
          setSelectedColor(backendListing.colors[0]);
        }
        setHasLiveSynced(true);
      }
      if (backendReviews && backendReviews.length > 0) {
        setLiveReviews(backendReviews);
      }
    }).catch(() => {
      // Graceful offline fallback
    }).finally(() => {
      if (isMounted) setIsLiveSyncing(false);
    });

    return () => { isMounted = false; };
  }, [product.id]);

  // Seller stats & verification resolution (synced with PublicProfileModal backend metrics)
  const sellerStats = getUserStats(currentProduct.sellerName, currentProduct.sellerId);
  const [liveSellerMetrics, setLiveSellerMetrics] = useState<{
    completed_orders?: number;
    repeat_rate?: number;
    disputes_count?: number;
    average_response_time?: string;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;
    const sellerId = currentProduct.sellerId;
    const shopId = currentProduct.shopId || currentProduct.shop_id;
    const sellerName = currentProduct.sellerName;
    if (!sellerId && !shopId && !sellerName) return;

    api.shops.publicProfile({
      user_id: sellerId,
      shop_id: shopId,
      name: sellerName,
    }).then((res: any) => {
      if (isMounted && res?.status && res?.data?.metrics) {
        setLiveSellerMetrics(res.data.metrics);
      }
    }).catch(() => {});

    return () => { isMounted = false; };
  }, [currentProduct.sellerId, currentProduct.shopId, currentProduct.shop_id, currentProduct.sellerName]);

  const isPremiumSellerEffective = Boolean(currentProduct.isPremiumSeller || sellerStats.sellerRole === 'premium');
  
  const isVerifiedBiz = React.useMemo(() => {
    const cleanSellerName = (currentProduct.sellerName || '').toLowerCase().trim();

    const matchingVerif = businessVerifications.find(bv => {
      const matchName = bv.sellerName && bv.sellerName.toLowerCase().trim() === cleanSellerName;
      const matchId = bv.sellerId && currentProduct.sellerId && bv.sellerId.trim() === currentProduct.sellerId.trim();
      return matchName || matchId;
    });

    if (matchingVerif) {
      return matchingVerif.status === 'approved';
    }

    return Boolean(currentProduct.isBusinessVerified);
  }, [currentProduct, businessVerifications]);

  const getDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      setTouchDistance(getDistance(e.touches));
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && touchDistance !== null) {
      const newDistance = getDistance(e.touches);
      const factor = newDistance / touchDistance;
      setZoomScale(prev => Math.min(Math.max(prev * factor, 1), 3.5));
      setTouchDistance(newDistance);
    }
  };

  const handleTouchEnd = () => {
    setTouchDistance(null);
  };

  // Filter products from the same shop/seller, excluding current product
  const shopProducts = allProducts.filter(p => {
    if (p.id === currentProduct.id) return false;
    if (p.isPaused) return false;
    const sameSellerId = Boolean(p.sellerId && currentProduct.sellerId && p.sellerId === currentProduct.sellerId);
    const sameSellerName = Boolean(p.sellerName && currentProduct.sellerName && p.sellerName.toLowerCase().trim() === currentProduct.sellerName.toLowerCase().trim());
    return sameSellerId || sameSellerName;
  });

  // Images gallery array for product (strictly deduplicated to prevent repeated thumbnails)
  const productVideoUrl = currentProduct.video || currentProduct.videoUrl || '';
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);

  const galleryImages = useMemo(() => {
    const raw = (currentProduct.images && currentProduct.images.length > 0)
      ? currentProduct.images 
      : [currentProduct.image];
    return Array.from(new Set(raw.filter(Boolean)));
  }, [currentProduct.images, currentProduct.image]);

  const sellerAvatarUrl = currentProduct.sellerAvatar || (currentProduct as any).seller_profile_pic || (currentProduct as any).seller_avatar;
  const displaySellerAvatar = sellerAvatarUrl
    ? (resolveProductImageUrl(sellerAvatarUrl) || sellerAvatarUrl)
    : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentProduct.sellerName || 'Merchant')}&backgroundColor=FF6B00,0ea5e9,10b981&textColor=ffffff`;

  const isOutOfStock = currentProduct.stock === 0;
  const ctaVariant = getProductCtaVariant();
  // product_cta_experiment: five button copies (see hackathon/README.md)
  const CTA_COPY: Record<string, { bag: string; buy: string; bagShield?: boolean; buyShield?: boolean }> = {
    control: { bag: 'Add to Bag', buy: 'Buy Now' },
    escrow_protected_cta: { bag: 'Add to Bag', buy: 'Buy Protected', buyShield: true },
    instant_order_cta: { bag: 'Save to Bag', buy: 'Order Now' },
    risk_free_cta: { bag: 'Add to Bag', buy: 'Buy Risk-Free', buyShield: true },
    secure_bag_cta: { bag: 'Add to Bag Securely', buy: 'Buy Now', bagShield: true },
  };
  const ctaCopy = CTA_COPY[ctaVariant] || CTA_COPY.control;
  const bagCtaLabel = ctaCopy.bag;
  const buyCtaLabel = isOutOfStock ? 'Out of Stock' : ctaCopy.buy;

  useEffect(() => {
    if (currentProduct?.id) {
      trackExperimentEvent('product_detail_viewed', {
        product_id: currentProduct.id,
        cta_variant: ctaVariant,
      });
    }
  }, [currentProduct?.id, ctaVariant]);

  const handleAddToCartWithFeedback = () => {
    trackExperimentEvent('add_to_bag_clicked', {
      product_id: currentProduct.id,
      cta_variant: ctaVariant,
    });
    onAddToCart({
      selectedSize: selectedSize || undefined,
      selectedColor: selectedColor || undefined,
      selectedVariants: Object.keys(selectedVariants).length > 0 ? selectedVariants : undefined
    });
    setCartSuccessFeedback(true);
    setTimeout(() => setCartSuccessFeedback(false), 2000);
  };

  const handleTriggerCheckoutWithOptions = () => {
    trackExperimentEvent('checkout_initiated', {
      product_id: currentProduct.id,
      cta_variant: ctaVariant,
    });
    onTriggerCheckout({
      selectedSize: selectedSize || undefined,
      selectedColor: selectedColor || undefined,
      selectedVariants: Object.keys(selectedVariants).length > 0 ? selectedVariants : undefined
    });
  };

  const handleAddToCartRec = (p: Product) => {
    if (p.stock === 0) return;
    if (onAddToCartForProduct) {
      onAddToCartForProduct(p);
      setRecentlyAddedRecId(p.id);
      setTimeout(() => {
        setRecentlyAddedRecId((curr) => (curr === p.id ? null : curr));
      }, 1500);
    } else {
      onSelectProduct?.(p);
    }
  };

  const isPssProduct = currentProduct.productType === 'pss' || currentProduct.isPss || !!currentProduct.pssPrice;

  return (
    <div id="product-details-panel" data-pd-theme={theme} className="absolute inset-0 z-40 flex flex-col justify-between overflow-hidden select-none bg-[#0B0B0E] text-white">
      
      {/* Scrollable content */}
      <div id="product-details-scroll-container" className="flex-1 overflow-y-auto pb-28 lg:pb-16 w-full no-scrollbar">
        
        {/* Obsidian Glassmorphic Top Navigation Bar */}
        <div className="h-14 px-4 sm:px-6 lg:px-8 border-b border-white/[0.08] flex justify-between items-center z-20 sticky top-0 bg-[#0B0B0E]/85 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto w-full flex justify-between items-center">
            <div className="flex items-center gap-3 min-w-0">
              <button 
                onClick={onClose}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer active:scale-95 transition-all bg-white/[0.06] hover:bg-white/[0.12] text-white border border-white/10 shrink-0"
                title="Go back"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
              </button>
              
              <div className="flex items-center gap-2 text-xs text-neutral-400 min-w-0 truncate">
                <span className="hidden sm:inline hover:text-white cursor-pointer transition-colors" onClick={onClose}>Explore</span>
                <span className="hidden sm:inline text-neutral-600">/</span>
                <span
                  className="hidden sm:inline hover:text-white cursor-pointer transition-colors truncate"
                  onClick={() => {
                    if (onSelectCategory) {
                      onSelectCategory(currentProduct.category || 'All');
                    } else {
                      onClose();
                    }
                  }}
                >
                  {currentProduct.category || 'Products'}
                </span>
                <span className="hidden sm:inline text-neutral-600">/</span>
                <span className="font-bold text-white truncate">{currentProduct.name}</span>
                {hasLiveSynced && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 shadow-xs shadow-emerald-400/50" title="Connected to Physical Market DB" />
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={onToggleSave}
                className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-90 ${
                  isSaved 
                    ? 'bg-red-500/15 text-red-500 border border-red-500/30' 
                    : 'bg-white/[0.06] text-neutral-300 border border-white/10 hover:bg-white/[0.12]'
                }`}
                title={isSaved ? "Saved to Wishlist" : "Save to Wishlist"}
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-red-500' : ''}`} />
              </button>
              <button 
                onClick={() => {
                  if (onOpenShare) {
                    onOpenShare(currentProduct);
                  } else {
                    copyToClipboard(`${window.location.origin}/product/${getProductSlug(currentProduct)}`);
                  }
                }}
                className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all active:scale-90 bg-white/[0.06] text-neutral-300 border border-white/10 hover:bg-white/[0.12]"
                title="Share Product"
              >
                <Share2 className="w-4 h-4" />
              </button>
              {getTaxonomyExperimentVariant() === 'taxonomy_plus_whatsapp' && (
                <button
                  onClick={() => {
                    const url = `${window.location.origin}/product/${getProductSlug(currentProduct)}`;
                    const text = buildWhatsAppQuickShareText({
                      title: currentProduct.name,
                      priceNaira: Number(currentProduct.price || 0),
                      productUrl: url,
                      sellerName: currentProduct.sellerName,
                    });
                    trackExperimentEvent('whatsapp_quick_share_clicked', { product_id: currentProduct.id });
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
                  }}
                  className="px-2.5 h-9 rounded-full flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 text-xs font-semibold"
                  title="Share to WhatsApp Status or DM"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">WhatsApp</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 2-Column Responsive Body for Large Screens & Fluid Mobile Stack */}
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            
            {/* Left Column: Media Gallery, Trust Badges & Seller Profile */}
            <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
              {/* Hero Image / Video Gallery */}
              <div 
                onClick={() => {
                  if (isPlayingVideo && productVideoUrl) return;
                  const idx = galleryImages.findIndex(img => img === activeImage);
                  setViewerImageIndex(idx !== -1 ? idx : 0);
                  setZoomScale(1);
                  setIsImageViewerOpen(true);
                }}
                className={`relative aspect-square w-full rounded-2xl sm:rounded-3xl border border-white/[0.08] overflow-hidden group bg-[#121217] shadow-xl ${isPlayingVideo && productVideoUrl ? '' : 'cursor-zoom-in'}`}
              >
                {isPlayingVideo && productVideoUrl ? (
                  <video
                    src={resolveProductImageUrl(productVideoUrl) || productVideoUrl}
                    poster={resolveProductImageUrl(activeImage) || activeImage || getProductFallbackImage(currentProduct.category, currentProduct.name)}
                    controls
                    autoPlay
                    playsInline
                    loop
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <img 
                    src={resolveProductImageUrl(activeImage) || activeImage || getProductFallbackImage(currentProduct.category, currentProduct.name)} 
                    alt={currentProduct.name} 
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getProductFallbackImage(currentProduct.category, currentProduct.name);
                    }}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                )}

                {productVideoUrl && !isPlayingVideo && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsPlayingVideo(true);
                    }}
                    className="absolute bottom-4 right-4 z-10 px-3 py-1.5 rounded-full bg-black/80 hover:bg-[#FF6B00] text-white border border-white/20 text-[11px] font-bold flex items-center gap-1.5 backdrop-blur-md shadow-lg transition-all cursor-pointer active:scale-95"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Watch Video</span>
                  </button>
                )}

                {/* Soft Transparent Marketplaza Watermark */}
                <MarketplazaWatermark opacity="opacity-30" />

                {/* Fullscreen Zoom Trigger Button */}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    const idx = galleryImages.findIndex(img => img === activeImage);
                    setViewerImageIndex(idx !== -1 ? idx : 0);
                    setZoomScale(1);
                    setIsImageViewerOpen(true);
                  }}
                  className="absolute top-4 right-4 bg-black/60 hover:bg-black/80 backdrop-blur-md text-white p-2 rounded-full border border-white/20 transition-all cursor-pointer z-10 flex items-center justify-center shadow-lg active:scale-95"
                  title="Inspect Image Fullscreen"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>

                {/* Badges container */}
                <div className="absolute top-4 left-4 flex flex-col gap-1.5 z-10">
                  <div className="bg-emerald-950/90 border border-emerald-500/40 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1.5 shadow-md w-fit">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span className="text-[10px] text-emerald-200 font-black tracking-widest uppercase">
                      {getTaxonomyExperimentVariant() !== 'legacy_flat' && currentProduct.storeType === 'online_home_vendor'
                        ? 'WhatsApp / Home Vendor'
                        : getTaxonomyExperimentVariant() !== 'legacy_flat' && currentProduct.storeType === 'preorder_dropshipper'
                          ? 'Pre-Order Vendor'
                          : getTaxonomyExperimentVariant() !== 'legacy_flat' && currentProduct.storeType === 'digital_creator'
                            ? 'Digital Creator'
                            : 'Shop Verified'}
                    </span>
                  </div>

                  {getTaxonomyExperimentVariant() !== 'legacy_flat' && currentProduct.availabilityStatus && currentProduct.availabilityStatus !== 'in_stock' && (
                    <div className="bg-orange-600/90 border border-orange-400/40 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1.5 shadow-md w-fit">
                      <Clock className="w-3.5 h-3.5 text-white" />
                      <span className="text-[10px] text-white font-black tracking-wider uppercase">
                        {currentProduct.availabilityStatus === 'preorder'
                          ? `Pre-Order${currentProduct.leadTimeDays ? ` (${currentProduct.leadTimeDays}d)` : ''}`
                          : 'Made-to-Order'}
                      </span>
                    </div>
                  )}

                  {isPremiumSellerEffective && (
                    <div className="bg-black/80 border border-amber-500/30 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1.5 shadow-md w-fit">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span className="text-[10px] text-white font-black tracking-widest uppercase">Top Merchant</span>
                    </div>
                  )}

                  {isOutOfStock ? (
                    <div className="bg-red-600/90 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1.5 shadow-lg border border-red-500/20 w-fit">
                      <span className="text-[10px] text-white font-black tracking-wider uppercase">OUT OF STOCK</span>
                    </div>
                  ) : currentProduct.stock && currentProduct.stock <= 5 ? (
                    <div className="bg-amber-600/90 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1.5 shadow-lg border border-amber-500/20 w-fit">
                      <span className="text-[10px] text-white font-black tracking-wider uppercase">Only {currentProduct.stock} {currentProduct.unitOfMeasure && currentProduct.unitOfMeasure !== 'piece' ? currentProduct.unitOfMeasure : ''} Left</span>
                    </div>
                  ) : currentProduct.stock && currentProduct.stock > 5 ? (
                    <div className="bg-emerald-600/90 backdrop-blur-md px-3 py-1 rounded-full flex items-center gap-1.5 shadow-lg border border-emerald-500/20 w-fit">
                      <span className="text-[10px] text-white font-black tracking-wider uppercase">{currentProduct.stock} {currentProduct.unitOfMeasure ? (currentProduct.unitOfMeasure === 'kg' || currentProduct.unitOfMeasure === 'litre' ? currentProduct.unitOfMeasure : currentProduct.unitOfMeasure + 's') : 'In Stock'}</span>
                    </div>
                  ) : null}
                </div>

                {/* Orders Fulfilled Tag from Backend */}
                <div className="absolute bottom-4 left-4 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-md border border-white/10 text-[10px] text-white font-bold font-mono">
                  {currentProduct.unitsSold !== undefined && currentProduct.unitsSold > 0 ? (
                    <>
                      <Flame className="w-3.5 h-3.5 text-orange-400 fill-orange-400" />
                      <span>{currentProduct.unitsSold >= 1000 ? (currentProduct.unitsSold / 1000).toFixed(1).replace(/\.0$/, '') + 'K' : currentProduct.unitsSold} orders fulfilled</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Verified Fresh Market Stock</span>
                    </>
                  )}
                </div>
              </div>

              {/* Mini Image & Video Gallery Switcher */}
              {(galleryImages.length > 1 || Boolean(productVideoUrl)) && (
                <div className="py-1 flex gap-2 overflow-x-auto no-scrollbar">
                  {productVideoUrl && (
                    <button
                      type="button"
                      onClick={() => setIsPlayingVideo(true)}
                      className={`w-16 h-16 rounded-xl border-2 overflow-hidden shrink-0 transition-all cursor-pointer relative bg-black flex flex-col items-center justify-center gap-0.5 ${
                        isPlayingVideo ? 'border-[#FF6B00] scale-95 shadow-md shadow-orange-500/20' : 'border-white/[0.08] opacity-80 hover:opacity-100'
                      }`}
                      title="Play Product Video"
                    >
                      <Play className="w-5 h-5 text-[#FF6B00] fill-[#FF6B00]" />
                      <span className="text-[9px] font-bold text-white uppercase tracking-wider">Video</span>
                    </button>
                  )}
                  {galleryImages.map((img, index) => {
                    const isActive = !isPlayingVideo && activeImage === img;
                    return (
                      <button
                        key={index}
                        onClick={() => {
                          setIsPlayingVideo(false);
                          setActiveImage(img);
                        }}
                        className={`w-16 h-16 rounded-xl border-2 overflow-hidden shrink-0 transition-all cursor-pointer ${
                          isActive ? 'border-[#FF6B00] scale-95 shadow-md shadow-orange-500/20' : 'border-white/[0.08] opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img 
                          src={resolveProductImageUrl(img) || img} 
                          alt={`view-${index}`} 
                          className="w-full h-full object-cover" 
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getProductFallbackImage(currentProduct.category, currentProduct.name);
                          }}
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Obsidian Luxe Buyer Protection Card */}
              <div className="rounded-2xl p-4 flex gap-3.5 border bg-gradient-to-br from-emerald-950/40 via-neutral-900/60 to-orange-950/30 border-emerald-500/30 text-white shadow-lg shadow-black/40 text-left">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-emerald-400 stroke-[2.2]" />
                </div>
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-emerald-400 font-display">
                      Marketplaza Buyer Protection
                    </h4>
                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      100% Protected
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-neutral-300">
                    Your payment is safely held in escrow. The physical market vendor only receives payout after you receive and inspect your order.
                  </p>
                </div>
              </div>

              {/* Badges list */}
              <div className="grid grid-cols-2 gap-2 text-left">
                <div className="rounded-xl p-3 flex items-center gap-2.5 bg-[#141418] border border-white/[0.06]">
                  <Truck className="w-5 h-5 text-neutral-300" />
                  <div>
                    <span className="text-[10px] font-bold text-neutral-500 block uppercase">Dispatch</span>
                    <span className="text-xs font-bold text-neutral-200">24-Hour Delivery</span>
                  </div>
                </div>
                <div className="rounded-xl p-3 flex items-center gap-2.5 bg-[#141418] border border-white/[0.06]">
                  <Sparkles className="w-5 h-5 text-amber-400" />
                  <div>
                    <span className="text-[10px] font-bold text-neutral-500 block uppercase">Authentic</span>
                    <span className="text-xs font-bold text-neutral-200">Physical Shop Stock</span>
                  </div>
                </div>
              </div>

              {/* Seller profile info */}
              {(() => {
                const respTime = liveSellerMetrics?.average_response_time || '~ 15 Mins';
                const repeatRate = liveSellerMetrics?.repeat_rate ?? sellerStats.repeatBuyerRate ?? 0;
                const completedCount = liveSellerMetrics?.completed_orders ?? (currentProduct.unitsSold !== undefined ? currentProduct.unitsSold : (sellerStats.completedOrdersCount ?? 0));
                const disputesCount = liveSellerMetrics?.disputes_count ?? 0;
                const completedText = completedCount >= 100 ? `${Math.floor(completedCount / 10) * 10}+` : `${completedCount}`;

                return (
                  <div className="border border-white/[0.08] rounded-2xl p-4 space-y-3 bg-[#141418] text-left">
                    <div className="flex items-center justify-between gap-2">
                      <div 
                        onClick={() => {
                          if (onViewUserProfile) {
                            onViewUserProfile({
                              name: currentProduct.sellerName,
                              id: currentProduct.sellerId,
                              avatar: displaySellerAvatar,
                              isVerified: currentProduct.isVerified,
                              isBusinessVerified: isVerifiedBiz,
                              sellerRole: isPremiumSellerEffective ? 'premium' : 'regular'
                            });
                          }
                        }}
                        className="flex items-center gap-3 cursor-pointer hover:opacity-95 transition-opacity min-w-0"
                      >
                        <div className="w-10 h-10 rounded-full overflow-hidden bg-neutral-800 shrink-0 border border-neutral-700">
                          <img 
                            src={displaySellerAvatar} 
                            alt={currentProduct.sellerName}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const fallback = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentProduct.sellerName || 'Merchant')}&backgroundColor=FF6B00,0ea5e9,10b981&textColor=ffffff`;
                              if (e.currentTarget.src !== fallback) {
                                e.currentTarget.src = fallback;
                              }
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] text-neutral-400 block">Listed by Merchant</span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold truncate hover:underline text-white">
                              {currentProduct.sellerName}
                            </span>
                            
                            {/* TikTok Follow Button (hidden on your own listing) */}
                            {onToggleFollowSeller && !(currentUserId && (currentProduct.sellerId === currentUserId || currentProduct.sellerId === 'current_user')) && (
                              <TikTokFollowButton
                                isFollowing={isFollowingSeller ? isFollowingSeller(currentProduct.sellerName) : false}
                                onToggleFollow={(e) => {
                                  e?.stopPropagation();
                                  onToggleFollowSeller(currentProduct.sellerName, currentProduct.sellerId);
                                }}
                                size="xs"
                              />
                            )}

                            {isPremiumSellerEffective && (
                              <span 
                                title="On a paid seller plan (Plus, Pro or Premium)"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500/15 via-yellow-500/20 to-amber-500/15 text-amber-400 border border-amber-400/40 text-[9px] font-black tracking-tight shrink-0 shadow-2xs"
                              >
                                <Crown className="w-2.5 h-2.5 text-amber-500 fill-amber-500 shrink-0" />
                                <span>Premium</span>
                              </span>
                            )}

                            <GenesisShieldBadge sellerId={currentProduct.sellerId} sellerName={currentProduct.sellerName} isGenesisMember={currentProduct.isGenesisMember} />
                            {isVerifiedBiz && (
                              <span className="bg-emerald-950/60 text-emerald-400 border border-emerald-800 text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Check className="w-2.5 h-2.5 text-emerald-500 stroke-[3]" />
                                <span>Trusted seller</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <button 
                        id="product-chat-seller-btn"
                        onClick={() => {
                          if (onOpenChat) {
                            onOpenChat({
                              name: currentProduct.sellerName,
                              id: currentProduct.sellerId,
                              avatar: displaySellerAvatar,
                              isVerified: currentProduct.isVerified,
                              isBusinessVerified: isVerifiedBiz,
                              isGenesisMember: currentProduct.isGenesisMember,
                              sellerRole: isPremiumSellerEffective ? 'premium' : 'regular'
                            }, currentProduct);
                          } else {
                            setShowChatDrawer(true);
                          }
                        }}
                        className="text-xs font-bold text-[#FF6B00] border border-orange-900/50 hover:bg-orange-950/40 px-3 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Chat Seller
                      </button>
                    </div>

                    {/* Seller Trust Details Pill Bar */}
                    <div 
                      onClick={() => {
                        if (onViewUserProfile) {
                          onViewUserProfile({
                            name: currentProduct.sellerName,
                            id: currentProduct.sellerId,
                            avatar: displaySellerAvatar,
                            isVerified: currentProduct.isVerified,
                            sellerRole: currentProduct.isPremiumSeller ? 'premium' : 'regular'
                          });
                        }
                      }}
                      className="p-2.5 rounded-xl border flex items-center justify-between gap-2 text-[10.5px] cursor-pointer hover:border-[#FF6B00]/40 transition-colors bg-neutral-900/60 border-neutral-800 text-neutral-300"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Clock className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                        <span className="font-bold text-white">
                          {respTime} Response
                        </span>
                      </div>
                      <span className="text-neutral-700">•</span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <RotateCcw className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                        <span className="font-bold text-white">
                          {completedCount === 0 ? 'New Seller' : `${repeatRate}% Repeat`}
                        </span>
                      </div>
                      <span className="text-neutral-700">•</span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span className="font-bold text-white">
                          {completedText} Orders ({disputesCount} Disputes)
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Right Column: Title, Pricing, PSS, Variants, Desktop CTAs, Specs, Reviews, Careers */}
            <div className="lg:col-span-7 space-y-5 text-left">
              
              {/* Market & Location Banner */}
              <div className="flex items-center gap-1.5 text-xs text-neutral-400 font-semibold">
                <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <span className="truncate">
                  {getProductLocationDisplay(currentProduct).text}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-black tracking-tight leading-snug text-white">
                {currentProduct.name}
              </h1>

              {/* Pricing Row */}
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-black text-[#FF6B00] font-display">
                  {formatPrice(currentProduct.price, currencySymbol)}
                </span>
                {currentProduct.originalPrice && currentProduct.originalPrice > currentProduct.price && (
                  <span className="text-sm text-neutral-500 line-through">
                    {formatPrice(currentProduct.originalPrice, currencySymbol)}
                  </span>
                )}
                {((currentProduct.discountPercent && currentProduct.discountPercent > 0) || (currentProduct.originalPrice && currentProduct.originalPrice > currentProduct.price)) && (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-0.5 rounded-md">
                    {currentProduct.discountPercent || Math.round(((currentProduct.originalPrice! - currentProduct.price) / currentProduct.originalPrice!) * 100)}% OFF
                  </span>
                )}
              </div>

              {/* Flagsmith pss_nudge_experiment A/B/C Micro-Banner */}
              {(() => {
                const pssNudge = getPssNudgeVariant();
                if (pssNudge === 'highlight_daily_installment') {
                  return (
                    <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Or Pay Small Small • Lock this market price today with flexible installments</span>
                    </div>
                  );
                }
                if (pssNudge === 'escrow_zero_risk_nudge') {
                  return (
                    <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold flex items-center gap-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>100% Buyer Protection • Inspect your package on delivery before funds are released</span>
                    </div>
                  );
                }
                return null;
              })()}

              {/* PSS (Pay Small Small) Information Banner & Deposit Breakdown */}
              {isPssProduct && (
                <div className="p-4 rounded-2xl border bg-neutral-900/90 border-[#FF6B00]/30 text-white shadow-xl shadow-black/30">
                  <div className="flex items-center justify-between pb-2.5 border-b border-white/[0.08]">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#FF6B00] animate-pulse" />
                      <span className="text-xs font-black text-[#FF6B00] uppercase tracking-wider">Pay Small Small (PSS)</span>
                    </div>
                    <span className="text-[10px] font-bold bg-neutral-800 px-2.5 py-0.5 rounded-full border border-neutral-700 text-[#FF6B00]">
                      0% Interest Guaranteed
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3">
                    <div className="bg-neutral-800/80 p-2.5 rounded-xl border border-neutral-700/60">
                      <span className="text-[9px] font-bold uppercase text-neutral-400 block">Initial Deposit (Min. {currentProduct.pssDepositPercent || 10}%)</span>
                      <span className="text-sm font-black text-[#FF6B00]">
                        {currencySymbol}{Math.round(currentProduct.price * ((currentProduct.pssDepositPercent || 10) / 100)).toLocaleString()}
                      </span>
                    </div>

                    <div className="bg-neutral-800/80 p-2.5 rounded-xl border border-neutral-700/60">
                      <span className="text-[9px] font-bold uppercase text-neutral-400 block">Payment Window</span>
                      <span className="text-sm font-black text-neutral-100">
                        {currentProduct.pssPeriodDays || 30} Days
                      </span>
                    </div>

                    <div className="bg-neutral-800/80 p-2.5 rounded-xl border border-neutral-700/60 col-span-2 sm:col-span-1">
                      <span className="text-[9px] font-bold uppercase text-neutral-400 block">Daily Installment</span>
                      <span className="text-sm font-black text-emerald-400">
                        {currencySymbol}{Math.max(500, Math.ceil((currentProduct.price * (1 - ((currentProduct.pssDepositPercent || 10) / 100))) / (currentProduct.pssPeriodDays || 30))).toLocaleString()}/day
                      </span>
                    </div>
                  </div>

                  <p className="text-[10px] text-neutral-400 mt-2.5 leading-snug">
                    Lock in your order price today with the initial deposit. Pay installments flexibly anytime within the window. Physical dispatch is released once completed.
                  </p>
                </div>
              )}

              {/* Product Variant / Option Selector (Sizes, Colors, Storage, etc.) */}
              {((currentProduct.sizes && currentProduct.sizes.length > 0) || 
                (currentProduct.colors && currentProduct.colors.length > 0) || 
                (currentProduct.variants && currentProduct.variants.length > 0)) && (
                <div className="pt-3.5 border-t border-white/[0.08] space-y-3.5 text-left">
                  
                  {/* Sizes Selector */}
                  {currentProduct.sizes && currentProduct.sizes.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-neutral-400 font-medium">
                          Size: <strong className="text-[#FF6B00] font-bold ml-1">{selectedSize || 'Select'}</strong>
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {currentProduct.sizes.map((size) => {
                          const isSelected = selectedSize === size;
                          return (
                            <button
                              key={size}
                              type="button"
                              onClick={() => setSelectedSize(size)}
                              className={`min-w-[38px] h-8 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center border ${
                                isSelected
                                  ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-xs shadow-orange-500/25 scale-[0.98]'
                                  : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-[#FF6B00]/40'
                              }`}
                            >
                              {size}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Colors Selector */}
                  {currentProduct.colors && currentProduct.colors.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-neutral-400 font-medium">
                          Color: <strong className="text-[#FF6B00] font-bold ml-1">{selectedColor || 'Select'}</strong>
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {currentProduct.colors.map((color) => {
                          const isSelected = selectedColor === color;
                          const swatch = getColorSwatch(color);
                          return (
                            <button
                              key={color}
                              type="button"
                              onClick={() => setSelectedColor(color)}
                              className={`h-8 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border ${
                                isSelected
                                  ? 'bg-orange-950/60 border-[#FF6B00] text-orange-400 font-bold ring-2 ring-[#FF6B00]/25'
                                  : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-[#FF6B00]/40'
                              }`}
                            >
                              <span 
                                className="w-3 h-3 rounded-full shrink-0 border border-black/25" 
                                style={{ 
                                  backgroundColor: swatch.bg, 
                                  borderColor: swatch.border || 'rgba(0,0,0,0.25)' 
                                }} 
                              />
                              <span>{color}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Custom Variants Selector (e.g. Storage, Material, Style) */}
                  {currentProduct.variants && currentProduct.variants.map((v) => (
                    <div key={v.name}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-neutral-400 font-medium">
                          {v.name}: <strong className="text-[#FF6B00] font-bold ml-1">{selectedVariants[v.name] || 'Select'}</strong>
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {v.values.map((val) => {
                          const isSelected = selectedVariants[v.name] === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setSelectedVariants(prev => ({ ...prev, [v.name]: val }))}
                              className={`h-8 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center border ${
                                isSelected
                                  ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-xs shadow-orange-500/25 scale-[0.98]'
                                  : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-[#FF6B00]/40'
                              }`}
                            >
                              {val}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Reseller commission micro-banner */}
              {currentProduct.allowResellers && currentProduct.resellerProfit && (
                <div className="p-3 rounded-xl bg-purple-950/30 border border-purple-800/40 text-purple-300 text-xs flex items-center justify-between">
                  <span>Resell this item & earn instant commission</span>
                  <span className="font-extrabold font-mono text-purple-200">{currencySymbol}{(currentProduct.resellerProfit ?? 0).toLocaleString()}</span>
                </div>
              )}

              {/* Desktop Direct Action Hub (Inline with Product Options) */}
              <div className="hidden lg:flex flex-col gap-3 p-4.5 rounded-2xl bg-[#141418] border border-white/[0.08] shadow-xl">
                <div className="flex items-center gap-3">
                  {isPssProduct ? (
                    <button 
                      onClick={() => {
                        if (onTriggerPss) {
                          onTriggerPss(currentProduct);
                        } else {
                          handleTriggerCheckoutWithOptions();
                        }
                      }}
                      className="flex-1 h-12 rounded-xl font-display font-black text-xs flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r from-[#FF5B00] to-[#FF7518] hover:from-[#E55200] hover:to-[#FF6800] text-white shadow-xl shadow-orange-500/25 active:scale-98 transition-all"
                    >
                      <Sparkles className="w-4.5 h-4.5 text-white" />
                      <span>Pay Small Small • Start Plan (Min. {currentProduct.pssDepositPercent || 10}% Deposit)</span>
                    </button>
                  ) : (
                    <>
                      <button 
                        onClick={isOutOfStock ? undefined : handleAddToCartWithFeedback}
                        disabled={isOutOfStock}
                        className={`flex-1 h-12 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 border ${
                          isOutOfStock
                            ? 'bg-neutral-800 text-neutral-500 border-neutral-700 cursor-not-allowed'
                            : 'bg-white/10 hover:bg-white/15 text-white border-white/10'
                        }`}
                      >
                        {ctaCopy.bagShield ? <ShieldCheck className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                        <span>{bagCtaLabel}</span>
                      </button>

                      <button 
                        onClick={isOutOfStock ? undefined : handleTriggerCheckoutWithOptions}
                        disabled={isOutOfStock}
                        className={`flex-1 h-12 rounded-xl font-display font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xl transition-all active:scale-98 ${
                          isOutOfStock
                            ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                            : 'bg-gradient-to-r from-[#FF5B00] to-[#FF7518] hover:from-[#E55200] hover:to-[#FF6800] text-white shadow-orange-500/25'
                        }`}
                      >
                        {ctaCopy.buyShield ? <ShieldCheck className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                        <span>{buyCtaLabel}</span>
                      </button>

                      {currentProduct.allowResellers && (
                        <button 
                          onClick={isOutOfStock ? undefined : onTriggerResell}
                          disabled={isOutOfStock}
                          className={`h-12 px-4 rounded-xl flex items-center justify-center gap-1.5 border shrink-0 cursor-pointer transition-all active:scale-95 ${
                            isOutOfStock
                              ? 'bg-neutral-800 text-neutral-500 border-neutral-700 cursor-not-allowed'
                              : 'bg-blue-950/40 hover:bg-blue-900/50 text-blue-400 border-blue-800/40 font-bold text-xs'
                          }`}
                          title="Resell Product"
                        >
                          <Repeat className="w-4 h-4" />
                          <span>Resell</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Product Specifications & Details Card */}
              <div className="p-3.5 rounded-2xl bg-neutral-900/60 border border-white/[0.08] space-y-2.5 text-left">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Product Specifications
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-neutral-800/60 p-2 rounded-xl border border-white/[0.05]">
                    <span className="text-[9px] font-bold uppercase text-neutral-400 block">Inventory</span>
                    <span className="text-xs font-black text-white">
                      {currentProduct.stock !== undefined ? `${currentProduct.stock} ${currentProduct.unitOfMeasure ? (currentProduct.unitOfMeasure === 'kg' || currentProduct.unitOfMeasure === 'litre' ? currentProduct.unitOfMeasure : (currentProduct.stock === 1 ? currentProduct.unitOfMeasure : currentProduct.unitOfMeasure + 's')) : 'units'}` : 'In Stock'}
                    </span>
                  </div>

                  <div className="bg-neutral-800/60 p-2 rounded-xl border border-white/[0.05]">
                    <span className="text-[9px] font-bold uppercase text-neutral-400 block">Unit</span>
                    <span className="text-xs font-black text-white capitalize">
                      {currentProduct.unitOfMeasure || 'Piece'}
                    </span>
                  </div>

                  <div className="bg-neutral-800/60 p-2 rounded-xl border border-white/[0.05]">
                    <span className="text-[9px] font-bold uppercase text-neutral-400 block">Condition</span>
                    <span className="text-xs font-black text-white">
                      {currentProduct.condition || 'New'}
                    </span>
                  </div>

                  {currentProduct.warrantyType && currentProduct.warrantyType !== 'none' && (
                    <div className="bg-blue-950/30 p-2 rounded-xl border border-blue-800/40 col-span-2 sm:col-span-1">
                      <span className="text-[9px] font-bold uppercase text-blue-400 block">Warranty</span>
                      <span className="text-xs font-black text-blue-200">
                        {currentProduct.warrantyDurationDays ? `${currentProduct.warrantyDurationDays} Days` : 'Included'} ({currentProduct.warrantyType.replace('_', ' ')})
                      </span>
                    </div>
                  )}

                  {currentProduct.isPerishable && (
                    <div className="bg-emerald-950/30 p-2 rounded-xl border border-emerald-800/40 col-span-2 sm:col-span-1">
                      <span className="text-[9px] font-bold uppercase text-emerald-400 block">Freshness</span>
                      <span className="text-xs font-black text-emerald-200">
                        Perishable ({currentProduct.inspectionWindowHours || 3}h Window)
                      </span>
                    </div>
                  )}

                  {currentProduct.isWholesaleEnabled && (
                    <div className="bg-amber-950/30 p-2 rounded-xl border border-amber-800/40 col-span-2 sm:col-span-1">
                      <span className="text-[9px] font-bold uppercase text-amber-400 block">Wholesale MOQ</span>
                      <span className="text-xs font-black text-amber-200">
                        Min. {currentProduct.minOrderQuantity || 1} {currentProduct.unitOfMeasure || 'units'}
                      </span>
                    </div>
                  )}

                  {currentProduct.isStudentClearance && currentProduct.campusName && (
                    <div className="bg-purple-950/30 p-2 rounded-xl border border-purple-800/40 col-span-2">
                      <span className="text-[9px] font-bold uppercase text-purple-400 block">Student Clearance</span>
                      <span className="text-xs font-black text-purple-200">
                        {currentProduct.campusName} {currentProduct.hostelName ? `• ${currentProduct.hostelName}` : ''}
                      </span>
                    </div>
                  )}

                  {currentProduct.allowInStorePickup && currentProduct.stallLocationDetails && (
                    <div className="bg-teal-950/30 p-2 rounded-xl border border-teal-800/40 col-span-2 sm:col-span-3">
                      <span className="text-[9px] font-bold uppercase text-teal-400 block">Shop Pickup Location</span>
                      <span className="text-xs font-black text-teal-200">
                        {currentProduct.stallLocationDetails}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Description details */}
              <div className="space-y-1.5 pt-2">
                <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Description</h4>
                <p className="text-xs leading-relaxed font-sans text-neutral-300 whitespace-pre-wrap">
                  {currentProduct.description}
                </p>
              </div>

              {/* Product Reviews Display */}
              <div className="border-t border-white/[0.08] pt-4 mt-4 space-y-3 text-left">
                {(() => {
                  const totalRating = liveReviews.reduce((sum, r) => sum + r.rating, 0);
                  const avgRating = liveReviews.length > 0 ? (totalRating / liveReviews.length).toFixed(1) : null;

                  return (
                    <>
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Product Reviews</h4>
                          {avgRating && (
                            <div className="flex items-center gap-1 bg-amber-950/40 border border-amber-900/40 px-2 py-0.5 rounded-lg">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400 inline shrink-0" />
                              <span className="text-xs font-black text-amber-400">{avgRating}</span>
                              <span className="text-[10px] text-amber-500 font-medium font-sans">({liveReviews.length})</span>
                            </div>
                          )}
                        </div>
                        {canLeaveReview && (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewSubmitMessage(null);
                              setShowReviewModal(true);
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#FF6B00] border border-[#FF6B00]/40 hover:bg-[#FF6B00]/10 transition-colors cursor-pointer"
                          >
                            <Star className="w-3 h-3" />
                            <span>Leave a Review</span>
                          </button>
                        )}
                      </div>

                      {liveReviews.length === 0 ? (
                        <p className="text-xs text-neutral-400 italic">No reviews yet for this product. Purchase and be the first to leave verified feedback!</p>
                      ) : (
                        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                          {liveReviews.map((rev) => (
                            <div key={rev.id} className="rounded-xl p-3 text-left space-y-1.5 border bg-[#141418] border-white/[0.06]">
                              <div className="flex justify-between items-center">
                                <span className="text-[11px] font-black flex items-center gap-1 text-white">
                                  {rev.buyerName}
                                  <span className="text-[8px] bg-emerald-950 text-emerald-300 border border-emerald-800 px-1.5 py-0.5 rounded-full font-black uppercase">Verified Buyer</span>
                                </span>
                                <span className="text-[9px] text-neutral-400">{rev.date}</span>
                              </div>
                              
                              <div className="flex items-center gap-0.5 text-xs text-amber-400">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star key={i} className={`w-3 h-3 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'fill-neutral-700 text-neutral-700'}`} />
                                ))}
                              </div>

                              <p className="text-xs leading-relaxed font-sans text-neutral-300">{rev.text}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* Careers / Opportunities Section */}
              <div className="border-t border-white/[0.08] pt-4 mt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Marketplaza Careers</h4>
                  <span className="text-[10px] font-bold text-orange-400">Earn with us</span>
                </div>
                
                {/* 1. Delivery Partner Career Card */}
                {deliveryRole === 'none' && isDeliveryAgentOnboardingEnabled() && (
                  <div className="border rounded-xl p-3 flex justify-between items-center gap-3 bg-blue-950/20 border-blue-900/40">
                    <div className="flex gap-2.5">
                      <Truck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                      <div>
                        <h5 className="text-xs font-bold text-white">Become a Delivery Partner</h5>
                        <p className="text-[10px] mt-0.5 text-neutral-400">Earn competitive pay delivering orders locally.</p>
                      </div>
                    </div>
                    <button 
                      onClick={onTriggerDeliveryPartner}
                      className="text-[10px] font-extrabold text-blue-300 bg-blue-900/50 hover:bg-blue-900/70 px-3 py-1.5 rounded-lg shrink-0 cursor-pointer transition-colors"
                    >
                      Apply
                    </button>
                  </div>
                )}

                {/* 2. Marketplaza Partner Career Card */}
                {!isPartner ? (
                  <div className="border rounded-xl p-3 flex justify-between items-center gap-3 bg-orange-950/20 border-orange-900/40">
                    <div className="flex gap-2.5">
                      <Building2 className="w-5 h-5 text-orange-400 shrink-0 mt-0.5" />
                      <div>
                        <h5 className="text-xs font-bold text-white">Become a Marketplaza Partner</h5>
                        <p className="text-[10px] mt-0.5 text-neutral-400">Build seller networks, drive GMV & earn recurring commissions.</p>
                      </div>
                    </div>
                    <button 
                      onClick={onTriggerPartner}
                      className="text-[10px] font-extrabold text-white bg-[#FF6B00] hover:bg-[#E56000] px-3 py-1.5 rounded-lg shrink-0 cursor-pointer transition-colors shadow-xs"
                    >
                      Activate
                    </button>
                  </div>
                ) : null}

                {/* 3. Reseller Career Card */}
                <div className={`border rounded-xl p-3 flex justify-between items-center gap-3 ${isReseller ? 'bg-emerald-950/20 border-emerald-800/40' : 'bg-purple-950/20 border-purple-900/40'}`}>
                  <div className="flex gap-2.5">
                    <Repeat className={`w-5 h-5 shrink-0 mt-0.5 ${isReseller ? 'text-emerald-400' : 'text-purple-400'}`} />
                    <div>
                      <h5 className="text-xs font-bold text-white">Become a Reseller</h5>
                      <p className="text-[10px] mt-0.5 text-neutral-400">
                        {isReseller ? 'Your Reseller account is active. Open your Reseller Hub.' : 'Sell products with zero capital & earn instant commissions.'}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={onTriggerResellerActivation}
                    className={`text-[10px] font-extrabold px-3 py-1.5 rounded-lg shrink-0 cursor-pointer transition-colors ${isReseller ? 'text-emerald-300 bg-emerald-900/50 hover:bg-emerald-900/70' : 'text-purple-300 bg-purple-900/50 hover:bg-purple-900/70'}`}
                  >
                    {isReseller ? 'Activated' : 'Activate'}
                  </button>
                </div>
              </div>

            </div>
          </div>

          {/* More from this Shop Section (Full Width across bottom on Desktop) */}
          {shopProducts.length > 0 && (
            <div className="border-t border-white/[0.08] pt-8 mt-10 space-y-4 text-left">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-neutral-300 uppercase tracking-wider">More from this Shop</h4>
                  <p className="text-xs font-semibold mt-0.5 text-neutral-400">
                    Other products listed by <span className="text-[#FF6B00] font-bold">{currentProduct.sellerName}</span>
                  </p>
                </div>
                <span className="text-xs font-bold text-neutral-400 bg-neutral-900 border border-white/10 px-3 py-1 rounded-full">
                  {shopProducts.length} {shopProducts.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5 pt-1">
                {shopProducts.map(p => {
                  const pIsSaved = savedProductIds.includes(p.id);
                  const prodReviews = reviews.filter(r => r.productId === p.id);
                  const avgRating = prodReviews.length > 0 ? (prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length).toFixed(1) : null;

                  return (
                    <div 
                      key={p.id}
                      className="group rounded-2xl border border-white/[0.08] bg-[#141418] flex flex-col justify-between overflow-hidden transition-all duration-300 transform-gpu hover:-translate-y-1 hover:border-[#FF6B00]/40 shadow-md"
                    >
                      {/* Image Container */}
                      <div 
                        onClick={() => onSelectProduct?.(p)}
                        className="relative aspect-square w-full overflow-hidden bg-neutral-900 cursor-pointer"
                      >
                        <img 
                          src={resolveProductImageUrl(p.image) || p.image || getProductFallbackImage(p.category, p.name)} 
                          alt={p.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getProductFallbackImage(p.category, p.name);
                          }}
                        />

                        {/* Save button */}
                        {onToggleSaveProduct && (
                          <div className="absolute right-2 top-2 z-10">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleSaveProduct(p.id);
                              }}
                              className={`w-7 h-7 rounded-full flex items-center justify-center backdrop-blur-md shadow-xs transition-all active:scale-90 cursor-pointer ${
                                pIsSaved 
                                  ? 'bg-red-950/60 text-red-400 border border-red-500/30' 
                                  : 'bg-black/60 text-neutral-300 border border-white/10 hover:bg-black/80'
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${pIsSaved ? 'fill-red-500' : ''}`} />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Card Body */}
                      <div className="p-3 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-1 text-[9.5px] text-neutral-400 font-medium mb-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <MapPin className="w-3 h-3 text-[#FF6B00] shrink-0" />
                              <span className="truncate">
                                {getProductLocationDisplay(p).text}
                              </span>
                            </div>
                            {avgRating && (
                              <div className="flex items-center gap-0.5 text-amber-400 shrink-0 font-bold bg-amber-500/10 px-1 py-0.2 rounded border border-amber-500/20 text-[8.5px]">
                                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400 inline shrink-0" />
                                <span className="text-neutral-300 font-mono">{avgRating}</span>
                              </div>
                            )}
                          </div>
                          <h4 
                            onClick={() => onSelectProduct?.(p)}
                            className="text-xs font-bold line-clamp-2 text-neutral-100 group-hover:text-[#FF6B00] transition-colors cursor-pointer min-h-[32px] leading-snug"
                          >
                            {p.name}
                          </h4>
                        </div>

                        <div className="mt-2.5 pt-2 border-t border-white/[0.06]">
                          <span className="text-xs sm:text-sm font-black font-display block text-white">
                            {formatPrice(p.price, currencySymbol)}
                          </span>

                          <div className="mt-2 grid grid-cols-2 gap-1.5">
                            <button 
                              onClick={() => onTriggerCheckoutForProduct ? onTriggerCheckoutForProduct(p) : onSelectProduct?.(p)}
                              className="text-[10px] py-1.5 px-1 rounded-lg font-bold text-center transition-all cursor-pointer truncate bg-neutral-800 hover:bg-neutral-700 text-white"
                            >
                              Buy Now
                            </button>

                            <button
                              onClick={() => handleAddToCartRec(p)}
                              disabled={p.stock === 0}
                              className={`text-[10px] py-1.5 px-1 rounded-lg font-bold text-center transition-all cursor-pointer flex items-center justify-center gap-1 border ${
                                p.stock === 0
                                  ? 'bg-neutral-800 text-neutral-500 border-neutral-700 cursor-not-allowed'
                                  : recentlyAddedRecId === p.id
                                    ? 'bg-emerald-600 text-white border-emerald-600'
                                    : 'bg-neutral-800 hover:bg-neutral-700 text-white border-neutral-700'
                              }`}
                              title="Add to Cart"
                            >
                              {recentlyAddedRecId === p.id ? (
                                <>
                                  <Check className="w-3 h-3 text-white stroke-[3] shrink-0" />
                                  <span className="truncate">Added!</span>
                                </>
                              ) : (
                                <>
                                  <ShoppingCart className="w-3 h-3 shrink-0" />
                                  <span className="truncate">Add</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Cart success banner notification overlay */}
      <AnimatePresence>
        {cartSuccessFeedback && (
          <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="absolute bottom-24 left-4 right-4 bg-neutral-900 border border-white/20 text-white p-3.5 rounded-2xl flex items-center justify-between shadow-2xl z-50 text-xs font-bold"
          >
            <span>Added {currentProduct.name.slice(0, 22)}... to Bag</span>
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
              <Check className="w-3.5 h-3.5 text-emerald-400 stroke-[3]" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Leave a Review Modal */}
      <AnimatePresence>
        {showReviewModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fadeIn">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-[#16161b] border border-white/10 rounded-2xl p-5 text-left space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-white">Leave a Product Review</h3>
                  <p className="text-[11px] text-neutral-400 mt-0.5 truncate max-w-[280px]">{currentProduct.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Star Rating Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300 block">Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewReviewRating(star)}
                      className="p-1 rounded-md hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <Star 
                        className={`w-6 h-6 transition-colors ${
                          star <= newReviewRating 
                            ? 'fill-amber-400 text-amber-400' 
                            : 'fill-neutral-800 text-neutral-600'
                        }`} 
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-amber-400 ml-2">{newReviewRating} / 5</span>
                </div>
              </div>

              {/* Review Text */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300 block">Your Feedback</label>
                <textarea
                  value={newReviewText}
                  onChange={(e) => setNewReviewText(e.target.value)}
                  placeholder="Share details about item quality, accuracy, packaging, or delivery..."
                  rows={4}
                  className="w-full p-3 rounded-xl bg-neutral-900 border border-white/10 text-white placeholder-neutral-500 text-xs focus:outline-hidden focus:border-[#FF6B00] resize-none"
                />
              </div>

              {reviewSubmitMessage && (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
                  {reviewSubmitMessage}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSubmittingReview || !newReviewText.trim()}
                  onClick={handleSubmitReview}
                  className="flex-1 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e05e00] text-white text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-neutral-300 text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bottom Fixed Action bar on mobile only (hidden on lg: screens since inline desktop action hub handles it) */}
      <div className="lg:hidden absolute bottom-0 left-0 right-0 border-t border-white/[0.08] backdrop-blur-2xl bg-[#0B0B0E]/95 pb-safe z-30 shadow-2xl">
        <div className="max-w-3xl mx-auto h-20 px-4 flex items-center gap-3">
          {isPssProduct ? (
            /* Dedicated PSS Action CTA */
            <button 
              onClick={() => {
                if (onTriggerPss) {
                  onTriggerPss(currentProduct);
                } else {
                  handleTriggerCheckoutWithOptions();
                }
              }}
              className="flex-1 h-12 rounded-2xl font-display font-black text-xs flex items-center justify-center gap-2 cursor-pointer bg-gradient-to-r from-[#FF5B00] to-[#FF7518] hover:from-[#E55200] hover:to-[#FF6800] text-white shadow-xl shadow-orange-500/25 active:scale-98 transition-all"
            >
              <Sparkles className="w-4.5 h-4.5 text-white" />
              <span>Pay Small Small • Start Plan (Min. {currentProduct.pssDepositPercent || 10}% Deposit)</span>
            </button>
          ) : (
            <>
              <button 
                onClick={isOutOfStock ? undefined : handleAddToCartWithFeedback}
                disabled={isOutOfStock}
                className={`flex-1 h-12 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95 border ${
                  isOutOfStock
                    ? 'bg-neutral-800 text-neutral-500 border-neutral-700 cursor-not-allowed'
                    : 'bg-white/10 hover:bg-white/15 text-white border-white/10'
                }`}
              >
                {ctaCopy.bagShield ? <ShieldCheck className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                <span>{bagCtaLabel}</span>
              </button>

              <button 
                onClick={isOutOfStock ? undefined : handleTriggerCheckoutWithOptions}
                disabled={isOutOfStock}
                className={`flex-1 h-12 rounded-2xl font-display font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xl transition-all active:scale-98 ${
                  isOutOfStock
                    ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed'
                    : 'bg-gradient-to-r from-[#FF5B00] to-[#FF7518] hover:from-[#E55200] hover:to-[#FF6800] text-white shadow-orange-500/25'
                }`}
              >
                {ctaCopy.buyShield ? <ShieldCheck className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
                <span>{buyCtaLabel}</span>
              </button>

              {currentProduct.allowResellers && (
                <button 
                  onClick={isOutOfStock ? undefined : onTriggerResell}
                  disabled={isOutOfStock}
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center border shrink-0 cursor-pointer transition-all active:scale-95 ${
                    isOutOfStock
                      ? 'bg-neutral-800 text-neutral-500 border-neutral-700 cursor-not-allowed'
                      : 'bg-blue-950/40 hover:bg-blue-900/50 text-blue-400 border-blue-800/40'
                  }`}
                  title={isOutOfStock ? 'Out of Stock' : 'Resell Product'}
                >
                  <Repeat className="w-5 h-5" />
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Unified Communication Drawer */}
      <CommunicationDrawer
        isOpen={showChatDrawer}
        onClose={() => setShowChatDrawer(false)}
        user={{
          id: currentProduct.sellerId,
          name: currentProduct.sellerName,
          avatar: displaySellerAvatar,
          isVerified: currentProduct.isVerified,
          isBusinessVerified: isVerifiedBiz,
          isGenesisMember: currentProduct.isGenesisMember,
          sellerRole: isPremiumSellerEffective ? 'premium' : 'regular'
        }}
        product={currentProduct}
        currencySymbol={currencySymbol}
        theme="dark"
      />

      {/* Fullscreen Image Viewer Modal */}
      <AnimatePresence>
        {isImageViewerOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col justify-between select-none overflow-hidden"
          >
            {/* Top Bar */}
            <div className="h-16 px-4 flex items-center justify-between text-white border-b border-white/10 bg-black/40 z-20">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold bg-white/10 px-2.5 py-1 rounded-full text-neutral-300">
                  {viewerImageIndex + 1} / {galleryImages.length}
                </span>
                <span className="text-xs font-bold truncate max-w-[180px] sm:max-w-xs text-neutral-200">
                  {currentProduct.name}
                </span>
              </div>
              <button
                onClick={() => {
                  setIsImageViewerOpen(false);
                  setZoomScale(1);
                }}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all cursor-pointer"
                title="Close Viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Main Image Area with Pinch & Double Tap support */}
            <div
              className="relative flex-1 flex items-center justify-center p-4 overflow-hidden cursor-grab active:cursor-grabbing"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onDoubleClick={() => setZoomScale(prev => (prev > 1 ? 1 : 2.5))}
            >
              {/* Prev Image Button */}
              {galleryImages.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setViewerImageIndex(prev => (prev > 0 ? prev - 1 : galleryImages.length - 1));
                    setZoomScale(1);
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer"
                  title="Previous Image"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              {/* Image element with zoom scale transform */}
              <div className="relative max-w-full max-h-full flex items-center justify-center overflow-auto no-scrollbar">
                <motion.img
                  key={viewerImageIndex}
                  src={galleryImages[viewerImageIndex]}
                  alt="Full view"
                  className="max-w-full max-h-[75vh] object-contain transition-transform duration-150 ease-out rounded-lg shadow-2xl"
                  style={{ transform: `scale(${zoomScale})` }}
                  referrerPolicy="no-referrer"
                />
                <MarketplazaWatermark opacity="opacity-25" />
              </div>

              {/* Next Image Button */}
              {galleryImages.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setViewerImageIndex(prev => (prev < galleryImages.length - 1 ? prev + 1 : 0));
                    setZoomScale(1);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center border border-white/20 transition-all cursor-pointer"
                  title="Next Image"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>

            {/* Floating Zoom & Controls Bar */}
            <div className="pb-6 px-4 flex flex-col gap-2.5 items-center z-20">
              <div className="flex items-center gap-2 bg-black/80 backdrop-blur-md px-3.5 py-2 rounded-full border border-white/20 shadow-xl">
                <button
                  onClick={() => setZoomScale(s => Math.max(s - 0.5, 1))}
                  disabled={zoomScale <= 1}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-all ${
                    zoomScale <= 1 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-white/20 cursor-pointer'
                  }`}
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>

                <span className="text-xs font-mono font-bold text-amber-400 w-12 text-center">
                  {Math.round(zoomScale * 100)}%
                </span>

                <button
                  onClick={() => setZoomScale(s => Math.min(s + 0.5, 3.5))}
                  disabled={zoomScale >= 3.5}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition-all ${
                    zoomScale >= 3.5 ? 'opacity-40 cursor-not-allowed' : 'hover:bg-white/20 cursor-pointer'
                  }`}
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                {zoomScale !== 1 && (
                  <button
                    onClick={() => setZoomScale(1)}
                    className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center text-white transition-all cursor-pointer border-l border-white/20 pl-1 ml-1"
                    title="Reset Zoom"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Thumbnails row */}
              <div className="flex gap-2 max-w-full overflow-x-auto no-scrollbar py-1">
                {galleryImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setViewerImageIndex(idx);
                      setZoomScale(1);
                    }}
                    className={`w-12 h-12 rounded-lg border-2 overflow-hidden shrink-0 transition-all cursor-pointer ${
                      idx === viewerImageIndex ? 'border-[#FF6B00] scale-105' : 'border-white/20 opacity-50 hover:opacity-80'
                    }`}
                  >
                    <img 
                      src={resolveProductImageUrl(img) || img} 
                      alt={`thumb-${idx}`} 
                      className="w-full h-full object-cover" 
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getProductFallbackImage(currentProduct.category, currentProduct.name);
                      }}
                    />
                  </button>
                ))}
              </div>

              <span className="text-[10px] text-neutral-400 font-medium">
                Pinch to zoom • Double-tap to toggle scale
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Leave a Review Modal */}
      <AnimatePresence>
        {showReviewModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fadeIn">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-[#16161b] border border-white/10 rounded-2xl p-5 text-left space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-sm font-bold text-white">Leave a Product Review</h3>
                  <p className="text-[11px] text-neutral-400 mt-0.5 truncate max-w-[280px]">{currentProduct.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Star Rating Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300 block">Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewReviewRating(star)}
                      className="p-1 rounded-md hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <Star 
                        className={`w-6 h-6 transition-colors ${
                          star <= newReviewRating 
                            ? 'fill-amber-400 text-amber-400' 
                            : 'fill-neutral-800 text-neutral-600'
                        }`} 
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-amber-400 ml-2">{newReviewRating} / 5</span>
                </div>
              </div>

              {/* Review Text */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-neutral-300 block">Your Feedback</label>
                <textarea
                  value={newReviewText}
                  onChange={(e) => setNewReviewText(e.target.value)}
                  placeholder="Share details about item quality, accuracy, packaging, or delivery..."
                  rows={4}
                  className="w-full p-3 rounded-xl bg-neutral-900 border border-white/10 text-white placeholder-neutral-500 text-xs focus:outline-hidden focus:border-[#FF6B00] resize-none"
                />
              </div>

              {reviewSubmitMessage && (
                <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs">
                  {reviewSubmitMessage}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={isSubmittingReview || !newReviewText.trim()}
                  onClick={handleSubmitReview}
                  className="flex-1 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e05e00] text-white text-xs font-bold transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isSubmittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowReviewModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-neutral-300 text-xs font-bold transition-all cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}

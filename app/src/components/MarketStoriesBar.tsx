import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, X, ChevronRight, ChevronLeft, MapPin, Store, 
  ShieldCheck, ShoppingBag, Eye, Star, Sparkles, Flame, CheckCircle2, ArrowRight
} from 'lucide-react';
import { Market, Product, SponsoredProductCampaign } from '../types';
import { formatPrice } from '../utils/currency';
import { hasSellerAccess } from '../utils/marketplaceBugRules';

interface MarketStoriesBarProps {
  /** Live markets from the server */
  markets?: Market[];
  onSelectMarket?: (market: Market) => void;
  onSelectProduct?: (product: Product) => void;
  onTriggerCheckout?: (product: Product) => void;
  products?: Product[];
  sponsoredCampaigns?: SponsoredProductCampaign[];
  currencySymbol?: string;
  theme?: 'light' | 'dark';
  currentUser?: any;
  onOpenSell?: () => void;
}

const DEFAULT_MARKET_PRODUCT_FALLBACKS: Record<string, { name: string; price: number; image: string; sellerName: string; category: string }> = {
  m1: {
    name: 'Handcrafted Ankara Silk Kaftan',
    price: 34500,
    image: 'https://images.unsplash.com/photo-1590736969955-71cc94801759?auto=format&fit=crop&w=600&q=80',
    sellerName: 'Balogun Luxury Couture',
    category: 'Fashion & Textiles'
  },
  m2: {
    name: 'Heritage Coral Royal Bead Choker',
    price: 48000,
    image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=600&q=80',
    sellerName: 'Benin Royal Crafts Shop 14',
    category: 'Jewelry & Crafts'
  },
  m3: {
    name: 'Pro Wireless Acoustic Studio Headphones',
    price: 65000,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80',
    sellerName: 'Alaba Sound Direct',
    category: 'Electronics'
  },
  m4: {
    name: 'Artisanal Kano Woven Indigo Throw',
    price: 22000,
    image: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=600&q=80',
    sellerName: 'Kurmi Heritage Weavers',
    category: 'Textiles'
  },
  m5: {
    name: 'Organic Sun-Dried Seasoning Blend (3kg)',
    price: 18500,
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=600&q=80',
    sellerName: 'Bodija Organic Agro Hub',
    category: 'Food & Spices'
  },
  m6: {
    name: 'All-Terrain Performance Running Shoes',
    price: 42000,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80',
    sellerName: 'Onitsha Direct Footwear',
    category: 'Footwear'
  },
  m7: {
    name: 'Sapphire Edition Minimalist Chrono Watch',
    price: 78000,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
    sellerName: 'Wuse Luxury Timepieces',
    category: 'Accessories'
  },
  m8: {
    name: 'Ultra Retina 5G Unlocked Flagship',
    price: 295000,
    image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80',
    sellerName: 'Tech Village Hub Plaza',
    category: 'Phones & Gadgets'
  },
  m9: {
    name: 'Fast-Charging USB-C Power Station 65W',
    price: 24000,
    image: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=600&q=80',
    sellerName: 'Ikeja Tech Direct',
    category: 'Electronics'
  },
  m10: {
    name: 'Pure Cold-Pressed Palm Oil Jerrycan (5L)',
    price: 16500,
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=600&q=80',
    sellerName: 'Ogida Agro Farms',
    category: 'Food & Spices'
  }
};

export function MarketStoriesBar({
  onSelectMarket,
  onSelectProduct,
  onTriggerCheckout,
  products = [],
  sponsoredCampaigns = [],
  currencySymbol = '₦',
  theme = 'dark',
  currentUser,
  onOpenSell,
  markets = [],
}: MarketStoriesBarProps) {
  const isDark = theme === 'dark';
  
  // Active story market index & active product slide index within that market
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [activeProductIndex, setActiveProductIndex] = useState(0);
  const [storyProgress, setStoryProgress] = useState(0);

  // Construct market stories with prioritized Boosted & Promoted products
  const stories = markets.map((market) => {
    const marketKeyword = market.name.toLowerCase().replace(' market', '').trim();
    const marketNameLower = market.name.toLowerCase();

    // 1. Find active sponsored campaigns for this market
    const matchingCampaigns = sponsoredCampaigns.filter(c => 
      c.status === 'active' && 
      (c.productMarketName?.toLowerCase().includes(marketKeyword) || 
       c.productMarketName?.toLowerCase().includes(marketNameLower))
    );

    // 2. Find all products belonging to this market
    const marketProducts = products.filter(p => {
      const pMarket = (p.marketName || '').toLowerCase();
      return pMarket.includes(marketKeyword) || p.marketId === market.id;
    });

    // 3. Prioritize boosted/sponsored products first, followed by top verified products
    const explicitBoosted = marketProducts.filter(p => 
      matchingCampaigns.some(c => c.productId === p.id) || (p as any).isSponsored || (p as any).isBoosted
    );
    // Include active approved campaigns even if their listing wasn't in the initial products slice
    matchingCampaigns.forEach(c => {
      if (!explicitBoosted.some(p => p.id === c.productId)) {
        explicitBoosted.unshift({
          id: c.productId,
          name: c.productName,
          price: Number(c.productPrice) || 0,
          image: c.productImage || DEFAULT_MARKET_PRODUCT_FALLBACKS[market.id]?.image || '',
          sellerName: c.productSellerName || c.userName || 'Verified Merchant',
          sellerId: c.userId || `vendor_${market.id}`,
          marketId: market.id,
          marketName: c.productMarketName || market.name,
          category: c.productCategory || 'Sponsored',
          unitsSold: 0,
          isVerified: true,
          isSponsored: true,
        } as Product);
      }
    });
    const standardProducts = marketProducts.filter(p => 
      !matchingCampaigns.some(c => c.productId === p.id) && !(p as any).isSponsored && !(p as any).isBoosted
    );

    // Build the boosted products array; if empty, use fallback curated product for this market
    const fallbackInfo = DEFAULT_MARKET_PRODUCT_FALLBACKS[market.id] || DEFAULT_MARKET_PRODUCT_FALLBACKS['m1'];

    // Only real listings and campaigns: a market with none gets no story (no invented products)
    const combinedProducts = explicitBoosted.concat(standardProducts);

    const boostedProducts = combinedProducts.slice(0, 5);

    const hasPromotedItems = explicitBoosted.length > 0 || matchingCampaigns.length > 0 || combinedProducts.length > 0;
    // Featured photo is ALWAYS crisp product photography, NEVER a crowded street banner
    const displayThumbnail = boostedProducts[0]?.image || fallbackInfo.image;

    return {
      id: market.id,
      name: market.name.replace(' Market', ''),
      fullName: market.name,
      location: `${market.location}, ${market.city}`,
      marketImage: displayThumbnail,
      thumbnailImage: displayThumbnail,
      sellersCount: market.sellersCount,
      rating: market.rating,
      market,
      hasPromotedItems,
      promotedProducts: boostedProducts
    };
  }).filter(story => story.promotedProducts.length > 0);

  const activeStory = activeStoryIndex !== null ? stories[activeStoryIndex] : null;
  const currentBoostedProduct = activeStory && activeStory.promotedProducts.length > 0
    ? activeStory.promotedProducts[activeProductIndex] || activeStory.promotedProducts[0]
    : null;

  // Reset product index when active story changes
  useEffect(() => {
    setActiveProductIndex(0);
    setStoryProgress(0);
  }, [activeStoryIndex]);

  // Story progress timer for each boosted product slide
  useEffect(() => {
    if (activeStoryIndex === null || !activeStory) {
      setStoryProgress(0);
      return;
    }

    setStoryProgress(0);
    const interval = 50; // Update every 50ms
    const duration = 5000; // 5 seconds per boosted product
    const step = (interval / duration) * 100;

    const timer = setInterval(() => {
      setStoryProgress((prev) => {
        if (prev >= 100) {
          const totalSlides = activeStory.promotedProducts.length || 1;
          if (activeProductIndex < totalSlides - 1) {
            // Next product in same market
            setActiveProductIndex(idx => idx + 1);
            return 0;
          } else if (activeStoryIndex < stories.length - 1) {
            // Advance to next market
            setActiveStoryIndex(activeStoryIndex + 1);
            setActiveProductIndex(0);
            return 0;
          } else {
            // Finish all stories
            setActiveStoryIndex(null);
            return 0;
          }
        }
        return prev + step;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [activeStoryIndex, activeProductIndex, activeStory, stories.length]);

  const handleNextSlide = () => {
    if (!activeStory) return;
    const totalSlides = activeStory.promotedProducts.length || 1;
    if (activeProductIndex < totalSlides - 1) {
      setActiveProductIndex(prev => prev + 1);
      setStoryProgress(0);
    } else if (activeStoryIndex !== null && activeStoryIndex < stories.length - 1) {
      setActiveStoryIndex(activeStoryIndex + 1);
      setActiveProductIndex(0);
      setStoryProgress(0);
    } else {
      setActiveStoryIndex(null);
    }
  };

  const handlePrevSlide = () => {
    if (!activeStory) return;
    if (activeProductIndex > 0) {
      setActiveProductIndex(prev => prev - 1);
      setStoryProgress(0);
    } else if (activeStoryIndex !== null && activeStoryIndex > 0) {
      setActiveStoryIndex(activeStoryIndex - 1);
      const prevMarket = stories[activeStoryIndex - 1];
      setActiveProductIndex(Math.max(0, (prevMarket.promotedProducts.length || 1) - 1));
      setStoryProgress(0);
    }
  };

  return (
    <>
      {/* Horizontal Stories Carousel */}
      <div className={`w-full py-2.5 border-b select-none shrink-0 transition-colors ${
        isDark ? 'bg-[#0f0f12] border-neutral-800/80 text-white' : 'bg-white border-neutral-100 text-neutral-900'
      }`}>
        <div className="max-w-7xl mx-auto w-full px-3 sm:px-6 flex items-center md:justify-center gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar">
        
        {/* Your Shop / Ads & Growth Action (Only visible if user actually has a shop) */}
        {Boolean(
          currentUser &&
          !currentUser.isGuest &&
          (
            currentUser.has_shop ||
            currentUser.shop_id ||
            currentUser.sellerRole === 'regular' ||
            currentUser.sellerRole === 'premium' ||
            String(currentUser.role || '').toLowerCase() === 'seller'
          )
        ) && (
          <button
            type="button"
            onClick={() => onOpenSell && onOpenSell()}
            className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer"
          >
            <div className="relative w-15 h-15 rounded-full p-0.5 border-2 border-dashed border-[#FF6B00]/70 flex items-center justify-center transition-transform group-hover:scale-105 group-active:scale-95">
              <div className={`w-full h-full rounded-full flex items-center justify-center ${
                isDark ? 'bg-neutral-900 text-neutral-300' : 'bg-orange-50 text-[#FF6B00]'
              }`}>
                <Store className="w-5 h-5 text-[#FF6B00]" />
              </div>
              <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-[#FF6B00] text-white rounded-full flex items-center justify-center shadow-md border-2 border-white dark:border-[#0f0f12]">
                <Plus className="w-3 h-3 stroke-[3]" />
              </div>
            </div>
            <span className="text-[10px] font-bold tracking-tight truncate max-w-[62px]">
              Your Shop
            </span>
          </button>
        )}

        {/* Boosted Market Stories List */}
        {stories.map((story, index) => {
          return (
            <button
              type="button"
              key={story.id}
              onClick={() => {
                setActiveStoryIndex(index);
                setActiveProductIndex(0);
              }}
              className="flex flex-col items-center gap-1 shrink-0 group cursor-pointer"
            >
              {/* Animated Gradient Ring for Promoted/Boosted Markets */}
              <div className="relative w-15 h-15 rounded-full p-[2.5px] bg-gradient-to-tr from-[#FF5B00] via-[#FF8533] to-amber-400 shadow-md transition-transform group-hover:scale-105 group-active:scale-95">
                <div className={`w-full h-full rounded-full overflow-hidden p-0.5 ${isDark ? 'bg-[#0f0f12]' : 'bg-white'}`}>
                  <img
                    src={story.thumbnailImage}
                    alt={story.fullName}
                    className="w-full h-full rounded-full object-cover"
                    loading="lazy"
                  />
                </div>

                {/* Subtle Boosted Signal Dot */}
                {story.hasPromotedItems && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-amber-400 text-black rounded-full flex items-center justify-center shadow-md border-2 border-[#0f0f12]" title="Boosted vendor listings available">
                    <Sparkles className="w-2.5 h-2.5 stroke-[2.5]" />
                  </div>
                )}
              </div>
              <span className="text-[10px] font-bold tracking-tight truncate max-w-[64px]">
                {story.name}
              </span>
            </button>
          );
        })}
        </div>
      </div>

      {/* Full-Screen Instagram/WhatsApp Status Style Boosted Story Modal */}
      <AnimatePresence>
        {activeStory && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl flex items-center justify-center p-0 sm:p-4 select-none"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="relative w-full h-full sm:max-w-md sm:h-[780px] sm:rounded-3xl overflow-hidden bg-neutral-950 flex flex-col justify-between shadow-2xl border border-white/10"
            >
              {/* Background Media: Boosted Product Image (or Market Image fallback) */}
              <div className="absolute inset-0">
                <img
                  src={currentBoostedProduct ? currentBoostedProduct.image : activeStory.marketImage}
                  alt={currentBoostedProduct ? currentBoostedProduct.name : activeStory.fullName}
                  className="w-full h-full object-cover transition-all duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-black/75" />
              </div>

              {/* Top Controls & Segmented Progress Bar */}
              <div className="relative z-20 pt-4 px-4 space-y-3">
                {/* Progress Indicators for Boosted Products */}
                <div className="flex items-center gap-1.5 w-full">
                  {(activeStory.promotedProducts.length > 0 ? activeStory.promotedProducts : [null]).map((_, idx) => (
                    <div
                      key={idx}
                      className="flex-1 h-1 rounded-full overflow-hidden bg-white/25 backdrop-blur-md"
                    >
                      <div
                        className="h-full bg-white transition-all duration-75"
                        style={{
                          width:
                            idx < activeProductIndex
                              ? '100%'
                              : idx === activeProductIndex
                              ? `${storyProgress}%`
                              : '0%',
                        }}
                      />
                    </div>
                  ))}
                </div>

                {/* Header: Market Name + Boosted Badge + Close */}
                <div className="flex items-center justify-between text-white pt-1">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={activeStory.marketImage}
                      alt={activeStory.fullName}
                      className="w-9 h-9 rounded-full object-cover border-2 border-[#FF6B00]"
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-display font-black text-sm tracking-tight text-white">
                          {activeStory.fullName}
                        </span>
                        <span className="bg-amber-400 text-black text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full flex items-center gap-0.5 shadow-sm">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>Boosted</span>
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-white/80">
                        <MapPin className="w-3 h-3 text-[#FF6B00]" />
                        <span>{activeStory.location}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveStoryIndex(null)}
                    className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white backdrop-blur-md transition-all active:scale-90 cursor-pointer"
                    aria-label="Close story"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Story Tap Zones for previous / next navigation */}
              <div className="absolute inset-0 z-10 flex">
                <div
                  className="w-1/3 h-full cursor-pointer"
                  onClick={handlePrevSlide}
                  title="Previous boosted listing"
                />
                <div
                  className="w-2/3 h-full cursor-pointer"
                  onClick={handleNextSlide}
                  title="Next boosted listing"
                />
              </div>

              {/* Bottom Boosted Product Card & Direct CTAs */}
              <div className="relative z-20 p-4 sm:p-5 space-y-3 text-white">
                {currentBoostedProduct ? (
                  <div className="bg-black/80 backdrop-blur-xl p-3.5 rounded-2xl border border-white/15 space-y-2.5 shadow-2xl">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#FF8533] font-bold text-[11px] flex items-center gap-1">
                        <Store className="w-3.5 h-3.5 text-[#FF6B00]" />
                        <span className="truncate max-w-[180px]">{currentBoostedProduct.sellerName}</span>
                      </span>
                      <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Verified Shop</span>
                      </span>
                    </div>

                    <h3 className="font-display font-black text-sm text-white line-clamp-1">
                      {currentBoostedProduct.name}
                    </h3>

                    <div className="flex items-baseline justify-between border-t border-white/10 pt-2">
                      <div>
                        <span className="text-[9px] uppercase font-bold text-neutral-400 block">Promoted Price</span>
                        <span className="text-lg font-display font-black text-[#FF6B00]">
                          {formatPrice(currentBoostedProduct.price, currencySymbol)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (onSelectProduct) {
                              onSelectProduct(currentBoostedProduct);
                              setActiveStoryIndex(null);
                            }
                          }}
                          className="py-2 px-3 rounded-xl font-display font-bold text-[11px] bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-all cursor-pointer active:scale-95"
                        >
                          Details
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (onTriggerCheckout) {
                              onTriggerCheckout(currentBoostedProduct);
                              setActiveStoryIndex(null);
                            } else if (onSelectProduct) {
                              onSelectProduct(currentBoostedProduct);
                              setActiveStoryIndex(null);
                            }
                          }}
                          className="py-2 px-3.5 rounded-xl font-display font-black text-[11px] bg-gradient-to-r from-[#FF5B00] to-[#FF8533] text-white shadow-lg shadow-orange-500/25 flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Buy Now</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-black/70 backdrop-blur-xl p-3.5 rounded-2xl border border-white/15 space-y-2">
                    <p className="text-xs text-white/90 leading-relaxed">
                      {activeStory.market.description}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (onSelectMarket) {
                          onSelectMarket(activeStory.market);
                          setActiveStoryIndex(null);
                        }
                      }}
                      className="w-full py-2.5 rounded-xl font-display font-black text-xs uppercase tracking-wider bg-gradient-to-r from-[#FF5B00] to-[#FF7518] text-white shadow-lg shadow-orange-500/25 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Enter {activeStory.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

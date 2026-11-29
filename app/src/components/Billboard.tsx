import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronLeft, ChevronRight, Sparkles, ExternalLink, ShoppingBag, 
  Store, Star, ArrowRight, Plus, Megaphone, Tag
} from 'lucide-react';
import { BillboardCampaign, Product } from '../types';
import { formatPrice } from '../utils/currency';

interface BillboardProps {
  campaigns: BillboardCampaign[];
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onOpenCreateAd: () => void;
  onRecordImpression: (campaignId: string) => void;
  onRecordClick: (campaignId: string) => void;
  currencySymbol: string;
  rotationIntervalSeconds?: number;
  maxActiveAds?: number;
  theme?: 'light' | 'dark';
  onShowToast?: (msg: string) => void;
}

export function Billboard({
  campaigns,
  products,
  onSelectProduct,
  onOpenCreateAd,
  onRecordImpression,
  onRecordClick,
  currencySymbol,
  rotationIntervalSeconds = 5,
  maxActiveAds = 10,
  theme = 'light',
  onShowToast
}: BillboardProps) {
  // Filter active campaigns, limited to maxActiveAds (default 10), sorted by orderIndex
  const activeAds = campaigns
    .filter(c => c.status === 'active')
    .sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0))
    .slice(0, maxActiveAds);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Reset index if activeAds count shrinks
  useEffect(() => {
    if (activeAds.length > 0 && currentIndex >= activeAds.length) {
      setCurrentIndex(0);
    }
  }, [activeAds.length, currentIndex]);

  // Track impression for current active ad
  useEffect(() => {
    if (activeAds.length > 0) {
      const currentAd = activeAds[currentIndex];
      if (currentAd) {
        onRecordImpression(currentAd.id);
      }
    }
  }, [currentIndex, activeAds.length]);

  // Slideshow auto-rotation timer (default 5s)
  useEffect(() => {
    if (activeAds.length <= 1 || isPaused) return;

    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % activeAds.length);
    }, (rotationIntervalSeconds || 5) * 1000);

    return () => clearInterval(interval);
  }, [activeAds.length, isPaused, rotationIntervalSeconds]);

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeAds.length <= 1) return;
    setCurrentIndex(prev => (prev - 1 + activeAds.length) % activeAds.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeAds.length <= 1) return;
    setCurrentIndex(prev => (prev + 1) % activeAds.length);
  };

  // When user clicks the billboard ad
  const handleAdClick = (ad: BillboardCampaign) => {
    onRecordClick(ad.id);

    if (ad.type === 'product' && ad.productId) {
      const targetProduct = products.find(p => p.id === ad.productId);
      if (targetProduct) {
        onSelectProduct(targetProduct);
      } else {
        // Fallback product object if deleted or mock
        const fallbackProduct: Product = {
          id: ad.productId,
          name: ad.productName || 'Featured Product',
          price: ad.productPrice || 0,
          category: ad.productCategory || 'General',
          image: ad.productImage || '',
          marketId: 'm1',
          marketName: ad.productMarketName || 'Marketplaza',
          sellerName: ad.productSellerName || ad.userName,
          sellerId: ad.userId,
          unitsSold: 42,
          isVerified: true,
          description: 'Featured Billboard Promotion on Marketplaza.'
        };
        onSelectProduct(fallbackProduct);
      }
    } else if (ad.type === 'brand') {
      if (ad.destinationUrl) {
        if (ad.destinationUrl.startsWith('http')) {
          if (onShowToast) {
            onShowToast(`Opening ${ad.brandName || 'Brand'} destination: ${ad.destinationUrl}`);
          }
          try {
            window.open(ad.destinationUrl, '_blank', 'noopener,noreferrer');
          } catch {
            // iframe safety fallback
          }
        } else {
          if (onShowToast) {
            onShowToast(`Exploring ${ad.brandName || 'Brand'} Hub`);
          }
        }
      } else {
        if (onShowToast) {
          onShowToast(`Exploring ${ad.brandName || 'Brand'} on Marketplaza`);
        }
      }
    }
  };

  const currentAd = activeAds[currentIndex];

  if (activeAds.length === 0) {
    return null;
  }

  return (
    <div 
      id="marketplaza-billboard"
      className="w-full max-w-7xl mx-auto px-4 pt-2.5 pb-2 shrink-0 select-none font-sans"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {/* Sleek Editorial Billboard Card Frame */}
      <div 
        className={`relative overflow-hidden rounded-2xl border border-[#FF6B00]/80 dark:border-[#FF6B00]/70 transition-all duration-300 shadow-xs ${
          theme === 'dark' 
            ? 'bg-[#161616] text-white' 
            : 'bg-neutral-50/90 text-neutral-900'
        }`}
      >
        {/* Editorial Top Bar: Subtle label + Sponsor/Advertise action */}
        <div className={`flex items-center justify-between px-2.5 sm:px-3 py-1.5 border-b text-xs ${
          theme === 'dark' ? 'border-neutral-800/80 text-neutral-400' : 'border-neutral-200/60 text-neutral-500'
        }`}>
          <div className="flex items-center gap-1.5">
            <span className="flex h-1.5 w-1.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6B00] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#FF6B00]"></span>
            </span>
            <span className={`text-[8.5px] font-extrabold tracking-widest uppercase ${
              theme === 'dark' ? 'text-neutral-300' : 'text-neutral-700'
            }`}>
              Promoted
            </span>
          </div>

          <button
            onClick={onOpenCreateAd}
            className={`flex items-center gap-1 text-[9.5px] font-bold px-1.5 py-0.5 rounded-md transition-all cursor-pointer ${
              theme === 'dark'
                ? 'text-neutral-300 hover:text-white hover:bg-neutral-800'
                : 'text-neutral-600 hover:text-black hover:bg-neutral-200/60'
            }`}
            title="Create Billboard Advertisement"
          >
            <Plus className="w-3 h-3 text-[#FF6B00]" />
            <span>Advertise</span>
          </button>
        </div>

        {/* Billboard Content Area */}
        {activeAds.length === 0 ? (
          /* Empty State */
          <div 
            onClick={onOpenCreateAd}
            className={`p-6 sm:p-7 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
              theme === 'dark' ? 'hover:bg-neutral-850/50' : 'hover:bg-neutral-100/60'
            }`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-2.5 ${
              theme === 'dark' ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-200/70 text-neutral-700'
            }`}>
              <Megaphone className="w-5 h-5 text-[#FF6B00]" />
            </div>

            <h4 className="font-display font-extrabold text-sm sm:text-base tracking-tight text-inherit">
              Your brand could be here
            </h4>
            
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm leading-relaxed">
              Reach verified buyers and merchants across Africa’s leading street markets.
            </p>

            <button 
              onClick={(e) => {
                e.stopPropagation();
                onOpenCreateAd();
              }}
              className="mt-3 px-3.5 py-1.5 bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <span>Advertise on Marketplaza</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          /* Active Ads Slideshow */
          <div 
            onClick={() => currentAd && handleAdClick(currentAd)}
            className="relative cursor-pointer group min-h-[135px] sm:min-h-[150px] flex flex-col justify-between overflow-hidden"
          >
            <AnimatePresence mode="wait">
              {currentAd && (
                <motion.div
                  key={currentAd.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="w-full h-full p-3 sm:p-4 flex flex-col justify-between"
                >
                  {currentAd.type === 'product' ? (
                    /* ️ PRODUCT AD SLIDE */
                    <div className="flex gap-3.5 sm:gap-4 items-center">
                      {/* Product Thumbnail */}
                      <div className={`relative w-22 h-22 sm:w-26 sm:h-26 rounded-xl overflow-hidden shrink-0 border ${
                        theme === 'dark' ? 'bg-neutral-800 border-neutral-700/60' : 'bg-white border-neutral-200 shadow-xs'
                      }`}>
                        <img 
                          src={currentAd.productImage || 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=800&q=80'} 
                          alt={currentAd.productName || 'Product'} 
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute top-1 left-1 bg-black/75 backdrop-blur-xs px-1.5 py-0.5 rounded text-[8px] font-bold text-white flex items-center gap-0.5 z-10">
                          <Tag className="w-2.5 h-2.5 text-[#FF6B00]" />
                          <span>DEAL</span>
                        </div>
                      </div>

                      {/* Product Metadata & Action */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-0.5">
                        <div>
                          <div className="flex items-center gap-1.5 text-[10px] text-neutral-400 dark:text-neutral-500 mb-0.5">
                            <span className="font-semibold truncate max-w-[130px] text-neutral-600 dark:text-neutral-300">
                              {currentAd.productSellerName || currentAd.userName}
                            </span>
                            <span>•</span>
                            <span className="truncate">{currentAd.productMarketName || 'Street Market'}</span>
                          </div>

                          <h3 className="font-display font-bold text-xs sm:text-sm leading-snug line-clamp-2 text-inherit group-hover:text-[#FF6B00] transition-colors">
                            {currentAd.productName}
                          </h3>
                        </div>

                        <div className={`flex items-center justify-between gap-2 mt-2 pt-1.5 border-t ${
                          theme === 'dark' ? 'border-neutral-800' : 'border-neutral-200/70'
                        }`}>
                          <div>
                            <span className="text-[9px] text-neutral-400 dark:text-neutral-500 block font-mono">FEATURED</span>
                            <span className="font-display font-extrabold text-sm sm:text-base text-[#FF6B00]">
                              {formatPrice(currentAd.productPrice || 0, currencySymbol)}
                            </span>
                          </div>

                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAdClick(currentAd);
                            }}
                            className="px-3.5 py-1.5 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 shadow-xs active:scale-95 transition-all cursor-pointer"
                          >
                            <span>Shop Now</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /*  BRAND AD SLIDE - HERO EDITORIAL BANNER */
                    <div className="relative w-full rounded-xl overflow-hidden aspect-[2.4/1] sm:aspect-[3/1] md:aspect-[3.4/1] min-h-[135px] sm:min-h-[150px] flex flex-col justify-end text-white group shadow-inner">
                      {/* Hero Creative Artwork */}
                      {currentAd.creativeUrl ? (
                        <div className="absolute inset-0 z-0 bg-neutral-950">
                          <img 
                            src={currentAd.creativeUrl} 
                            alt={currentAd.brandName || currentAd.headline || 'Brand Creative'} 
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover object-center group-hover:scale-[1.01] transition-transform duration-500"
                          />
                          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/90 via-black/40 to-transparent pointer-events-none" />
                        </div>
                      ) : (
                        <div className="absolute inset-0 bg-neutral-900" />
                      )}

                      {/* Floating Partner Badge */}
                      <div className="absolute top-2 right-2 z-10">
                        <div className="bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-md flex items-center gap-1 border border-white/10 text-white">
                          <Sparkles className="w-2.5 h-2.5 text-[#FF6B00]" />
                          <span className="text-[8.5px] font-bold tracking-wider uppercase">PARTNER</span>
                        </div>
                      </div>

                      {/* Bottom Editorial Dock */}
                      <div className="relative z-10 p-2.5 sm:p-3 flex items-end justify-between gap-2">
                        <div className="min-w-0 flex-1 pr-1">
                          <h3 className="font-display font-black text-xs sm:text-sm md:text-base text-white tracking-tight leading-tight drop-shadow-xs truncate">
                            {currentAd.headline || currentAd.brandName}
                          </h3>

                          {currentAd.tagline && (
                            <p className="text-[9px] sm:text-[10.5px] text-neutral-200 line-clamp-1 leading-tight drop-shadow-xs font-medium mt-0.5 opacity-90">
                              {currentAd.tagline}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center shrink-0">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAdClick(currentAd);
                            }}
                            className="px-3 py-1.5 sm:px-3.5 sm:py-1.5 bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white rounded-lg text-[10.5px] sm:text-xs font-bold flex items-center gap-1 shadow-sm transition-all cursor-pointer"
                          >
                            <span>{currentAd.callToAction || 'Learn More'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Subtle Prev / Next Navigation Controls */}
            {activeAds.length > 1 && (
              <>
                <button
                  onClick={handlePrev}
                  className="absolute left-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/50 hover:bg-black text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer z-20 backdrop-blur-xs"
                  title="Previous Advertisement"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={handleNext}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/50 hover:bg-black text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 cursor-pointer z-20 backdrop-blur-xs"
                  title="Next Advertisement"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {/* Bottom Progress Indicators */}
            {activeAds.length > 1 && (
              <div className="flex items-center justify-center gap-1 pb-2 pt-0.5 z-20">
                {activeAds.map((ad, idx) => (
                  <button
                    key={ad.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setCurrentIndex(idx);
                    }}
                    className={`h-1 rounded-full transition-all cursor-pointer ${
                      idx === currentIndex 
                        ? 'w-4 bg-[#FF6B00]' 
                        : 'w-1 bg-neutral-300 dark:bg-neutral-700 hover:bg-neutral-400'
                    }`}
                    title={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}



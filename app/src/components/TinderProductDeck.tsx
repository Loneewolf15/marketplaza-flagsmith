import React, { useState, useRef } from 'react';
import { motion, useMotionValue, useTransform, AnimatePresence } from 'motion/react';
import { 
  Heart, X, RotateCcw, ShoppingBag, ShieldCheck, MapPin, 
  Sparkles, Star, Store, Info, ChevronRight, CheckCircle2, Flame, Tag, Repeat
} from 'lucide-react';
import { Product, ProductReview } from '../types';
import { getProductLocationDisplay } from '../data/locations';
import { formatPrice } from '../utils/currency';
import { GenesisShieldBadge } from './GenesisShieldBadge';

interface TinderProductDeckProps {
  products: Product[];
  savedProductIds: string[];
  onToggleSave: (productId: string) => void;
  onSelectProduct: (product: Product) => void;
  onTriggerCheckout: (product: Product) => void;
  onTriggerResell: (product: Product) => void;
  onTriggerPss?: (product: Product) => void;
  currencySymbol: string;
  theme?: 'light' | 'dark';
  reviews?: ProductReview[];
}

export function TinderProductDeck({
  products,
  savedProductIds,
  onToggleSave,
  onSelectProduct,
  onTriggerCheckout,
  onTriggerResell,
  onTriggerPss,
  currencySymbol,
  theme = 'light',
  reviews = [],
}: TinderProductDeckProps) {
  const isDark = theme === 'dark';
  const [currentIndex, setCurrentIndex] = useState(0);
  const [history, setHistory] = useState<number[]>([]);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null);

  // Motion values for smooth drag physics
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-18, 18]);
  const opacity = useTransform(x, [-200, -100, 0, 100, 200], [0.6, 0.9, 1, 0.9, 0.6]);
  
  // Stamp opacity badges
  const likeOpacity = useTransform(x, [20, 100], [0, 1]);
  const passOpacity = useTransform(x, [-100, -20], [1, 0]);

  const activeProduct = products[currentIndex];
  const nextProduct = products[currentIndex + 1];
  const thirdProduct = products[currentIndex + 2];

  const handleSwipe = (direction: 'left' | 'right') => {
    if (!activeProduct) return;
    setSwipeDirection(direction);
    setHistory((prev) => [...prev, currentIndex]);

    if (direction === 'right') {
      // Swiped Right = Like & Save
      if (!savedProductIds.includes(activeProduct.id)) {
        onToggleSave(activeProduct.id);
      }
    }

    setTimeout(() => {
      setCurrentIndex((prev) => prev + 1);
      setSwipeDirection(null);
      x.set(0);
    }, 220);
  };

  const handleRewind = () => {
    if (history.length === 0) return;
    const lastIndex = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setCurrentIndex(lastIndex);
    x.set(0);
  };

  if (!activeProduct) {
    return (
      <div className={`flex-1 flex flex-col items-center justify-center p-6 text-center select-none ${
        isDark ? 'bg-neutral-950 text-white' : 'bg-neutral-50 text-neutral-900'
      }`}>
        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#FF5B00] to-amber-500 flex items-center justify-center text-white mb-4 shadow-xl">
          <Sparkles className="w-8 h-8" />
        </div>
        <h3 className="font-display font-black text-xl mb-1">You've Discovered Everything!</h3>
        <p className="text-xs text-neutral-400 max-w-xs mb-5">
          You have swiped through all available marketplace listings in this batch.
        </p>
        <button
          onClick={() => {
            setCurrentIndex(0);
            setHistory([]);
          }}
          className="px-6 py-2.5 rounded-xl font-display font-bold text-xs uppercase tracking-wider bg-[#FF6B00] text-white shadow-lg shadow-orange-500/20 active:scale-95 transition-transform cursor-pointer"
        >
          Start Over
        </button>
      </div>
    );
  }

  const isSaved = savedProductIds.includes(activeProduct.id);
  const locationInfo = getProductLocationDisplay(activeProduct);
  const prodReviews = reviews.filter((r) => r.productId === activeProduct.id);
  const avgRating = prodReviews.length > 0 
    ? (prodReviews.reduce((sum, r) => sum + r.rating, 0) / prodReviews.length).toFixed(1)
    : '4.9';

  return (
    <div className={`flex-1 flex flex-col justify-between items-center px-3 pt-2 pb-3 sm:pb-4 overflow-hidden select-none relative w-full h-full ${
      isDark ? 'bg-[#0a0a0c]' : 'bg-neutral-50'
    }`}>
      {/* Top Deck Header Stats */}
      <div className="w-full max-w-sm flex items-center justify-between text-xs font-semibold px-2 mb-1.5 z-10 shrink-0">
        <div className="flex items-center gap-1.5 text-neutral-400">
          <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
          <span>Swipe Mode</span>
        </div>
        <div className="text-[11px] font-mono font-bold bg-neutral-900/60 dark:bg-white/10 px-2.5 py-0.5 rounded-full border border-white/10 text-neutral-300">
          {currentIndex + 1} / {products.length}
        </div>
      </div>

      {/* Card Stack Container - Fluid responsive height leaving full room for dock */}
      <div className="relative w-full max-w-sm flex-1 min-h-0 max-h-[520px] sm:max-h-[600px] flex items-center justify-center">
        {/* Background Card 2 (Bottom depth) */}
        {thirdProduct && (
          <div 
            className={`absolute inset-0 rounded-3xl border scale-90 translate-y-6 opacity-40 shadow-md pointer-events-none transition-all ${
              isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200'
            }`}
          />
        )}

        {/* Background Card 1 (Middle depth) */}
        {nextProduct && (
          <div 
            className={`absolute inset-0 rounded-3xl border scale-95 translate-y-3 opacity-70 shadow-lg pointer-events-none transition-all overflow-hidden ${
              isDark ? 'bg-[#121216] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-black'
            }`}
          >
            <img 
              src={nextProduct.image} 
              alt={nextProduct.name} 
              className="w-full h-full object-cover opacity-50"
            />
          </div>
        )}

        {/* Active Top Card with Drag Gestures */}
        <motion.div
          key={activeProduct.id}
          style={{ x, rotate, opacity }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.9}
          onDragEnd={(_e, info) => {
            if (info.offset.x > 110) {
              handleSwipe('right');
            } else if (info.offset.x < -110) {
              handleSwipe('left');
            }
          }}
          className={`absolute inset-0 rounded-3xl overflow-hidden border shadow-2xl flex flex-col justify-between cursor-grab active:cursor-grabbing ${
            isDark 
              ? 'bg-[#121216] border-white/10 text-white shadow-black/80' 
              : 'bg-white border-neutral-200 text-black shadow-neutral-300/60'
          }`}
        >
          {/* Swipe Like / Pass Stamps */}
          <motion.div
            style={{ opacity: likeOpacity }}
            className="absolute top-6 left-6 z-30 pointer-events-none border-4 border-emerald-500 text-emerald-500 font-display font-black text-2xl px-4 py-1.5 rounded-2xl -rotate-12 bg-black/40 backdrop-blur-md tracking-wider flex items-center gap-1.5"
          >
            <Heart className="w-6 h-6 fill-emerald-500" />
            <span>SAVE</span>
          </motion.div>

          <motion.div
            style={{ opacity: passOpacity }}
            className="absolute top-6 right-6 z-30 pointer-events-none border-4 border-rose-500 text-rose-500 font-display font-black text-2xl px-4 py-1.5 rounded-2xl rotate-12 bg-black/40 backdrop-blur-md tracking-wider flex items-center gap-1.5"
          >
            <X className="w-6 h-6 stroke-[3]" />
            <span>PASS</span>
          </motion.div>

          {/* Product Media Cover */}
          <div className="relative w-full h-[54%] sm:h-[58%] overflow-hidden bg-neutral-900">
            <img
              src={activeProduct.image}
              alt={activeProduct.name}
              className="w-full h-full object-cover"
              draggable={false}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121216] via-transparent to-black/30" />

            {/* Badges Overlay */}
            <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 z-20">
              <span className="bg-emerald-500/90 backdrop-blur-md text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                <CheckCircle2 className="w-3 h-3" />
                <span>Protected</span>
              </span>
              {activeProduct.isVerified && (
                <span className="bg-blue-600/90 backdrop-blur-md text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Shop Verified</span>
                </span>
              )}
            </div>

            {/* Rating & Sold Indicator */}
            <div className="absolute bottom-3 right-3 flex items-center gap-2 z-20">
              <div className="bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10 text-[10px] font-bold text-amber-400 flex items-center gap-1">
                <Star className="w-3 h-3 fill-amber-400" />
                <span>{avgRating}</span>
              </div>
            </div>
          </div>

          {/* Product Info Section */}
          <div className="p-4 flex-1 flex flex-col justify-between">
            <div>
              {/* Market Location Tag */}
              <div className="flex items-center gap-1 text-[11px] font-bold text-[#FF6B00] mb-1">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{locationInfo.text}</span>
              </div>

              {/* Title */}
              <h2 className="font-display font-black text-base line-clamp-2 leading-snug">
                {activeProduct.name}
              </h2>

              {/* Seller info */}
              <div className="flex items-center gap-1 text-[11px] text-neutral-400 mt-1">
                <Store className="w-3 h-3" />
                <span>Shop: <strong className="text-neutral-200">{activeProduct.sellerName}</strong></span>
              </div>
            </div>

            {/* Pricing & Escrow Guarantee */}
            <div className="flex items-end justify-between pt-2 border-t border-white/10">
              <div>
                <span className="text-[10px] uppercase font-bold text-neutral-400 block">Verified Price</span>
                <span className="text-xl font-display font-black text-[#FF6B00]">
                  {formatPrice(activeProduct.price, currencySymbol)}
                </span>
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectProduct(activeProduct);
                }}
                className="flex items-center gap-1 text-xs font-bold text-neutral-300 hover:text-white bg-white/5 hover:bg-white/10 px-2.5 py-1.5 rounded-xl border border-white/10 cursor-pointer active:scale-95 transition-all"
              >
                <span>Details</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#FF6B00]" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Action Controls Bar (Tinder Buttons) */}
      <div className="w-full max-w-sm flex items-center justify-center gap-3 sm:gap-3.5 my-1.5 px-4 z-20 shrink-0">
        {/* Rewind */}
        <button
          onClick={handleRewind}
          disabled={history.length === 0}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 border ${
            history.length === 0
              ? 'opacity-30 cursor-not-allowed border-neutral-700 text-neutral-600'
              : 'border-amber-500/40 text-amber-500 hover:bg-amber-500/10 shadow-md'
          }`}
          title="Rewind previous card"
        >
          <RotateCcw className="w-5 h-5" />
        </button>

        {/* Pass (Left) */}
        <button
          onClick={() => handleSwipe('left')}
          className="w-13 h-13 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 shadow-lg"
          title="Pass"
        >
          <X className="w-6 h-6 stroke-[2.5]" />
        </button>

        {/* Instant Buy */}
        <button
          onClick={() => onTriggerCheckout(activeProduct)}
          className="w-15 h-15 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 bg-gradient-to-tr from-[#FF5B00] to-[#FF7518] text-white shadow-xl shadow-orange-500/30 glow-orange-sm"
          title="Buy Now"
        >
          <ShoppingBag className="w-6 h-6 stroke-[2.2]" />
        </button>

        {/* Like / Wishlist (Right) */}
        <button
          onClick={() => handleSwipe('right')}
          className={`w-13 h-13 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 border ${
            isSaved
              ? 'border-emerald-500 bg-emerald-500 text-white shadow-lg'
              : 'border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10 shadow-lg'
          }`}
          title="Like and Save"
        >
          <Heart className={`w-6 h-6 ${isSaved ? 'fill-white' : ''}`} />
        </button>

        {/* Pay Small Small (PSS) or Resell */}
        {activeProduct.allowResellers ? (
          <button
            onClick={() => onTriggerResell(activeProduct)}
            className="w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 border border-blue-500/40 text-blue-400 hover:bg-blue-500/10 shadow-md"
            title="Resell this product"
          >
            <Repeat className="w-5 h-5 text-blue-400" />
          </button>
        ) : (
          <button
            onClick={() => onTriggerPss ? onTriggerPss(activeProduct) : onTriggerCheckout(activeProduct)}
            className="w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 border border-purple-500/40 text-purple-400 hover:bg-purple-500/10 shadow-md"
            title="Pay Small Small (PSS)"
          >
            <Sparkles className="w-5 h-5 text-purple-400" />
          </button>
        )}
      </div>
    </div>
  );
}


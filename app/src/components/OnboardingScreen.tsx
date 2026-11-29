import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ChevronRight, Sparkles, ShieldCheck, ShoppingBag, Zap, DollarSign, Store, Video, Percent, Calendar, Lock, Flame, Share2, Landmark } from 'lucide-react';
import { MarketMascot } from './MarketMascot';
// @ts-ignore
import shieldLogoImg from '../assets/images/marketplaza_shield_logo.png';

interface OnboardingScreenProps {
  onComplete: () => void;
  onBrowseGuest: () => void;
  theme?: 'dark' | 'light';
}

interface OnboardingSlide {
  id: number;
  mood: 'explore' | 'pss' | 'earn';
  badge: {
    icon: React.ReactNode;
    text: string;
    color: string;
  };
  headlinePrefix: string;
  headlineHighlight: string;
  headlineSuffix: string;
  description: string;
  features: Array<{ icon: React.ReactNode; title: string; desc: string }>;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 0,
    mood: 'explore',
    badge: {
      icon: <ShoppingBag className="w-3.5 h-3.5 text-[#FF6B00]" />,
      text: 'Physical Commerce Made Digital',
      color: 'border-[#FF6B00]/30 bg-[#FF6B00]/10 text-[#FF8533]'
    },
    headlinePrefix: 'Shop Nigeria’s Real',
    headlineHighlight: 'Street Markets',
    headlineSuffix: 'From Your Phone',
    description: 'Explore live shops in Balogun, Alaba, Onitsha, Kurmi and Ariaria. Watch real vendor videos and discover authentic products without traffic.',
    features: [
      { icon: <Store className="w-4 h-4 text-[#FF6B00]" />, title: '7 Mega Markets', desc: 'Direct physical shop pricing' },
      { icon: <Video className="w-4 h-4 text-[#FF8533]" />, title: 'Video Feed', desc: 'See products unboxed in real life' },
      { icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />, title: 'Buyer Protection', desc: 'Vendors paid only after delivery' }
    ]
  },
  {
    id: 1,
    mood: 'pss',
    badge: {
      icon: <Zap className="w-3.5 h-3.5 text-emerald-400" />,
      text: 'Pay Small Small (PSS)',
      color: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
    },
    headlinePrefix: 'Buy What You Love,',
    headlineHighlight: 'Pay Small Small',
    headlineSuffix: 'Zero Interest',
    description: 'Lock verified market prices and spread your payment across flexible daily, weekly, or monthly installments. Your items stay reserved for you.',
    features: [
      { icon: <Percent className="w-4 h-4 text-emerald-400" />, title: '0% Extra Fees', desc: 'No interest, pure street price' },
      { icon: <Calendar className="w-4 h-4 text-emerald-400" />, title: 'Flexible Tenures', desc: '30 to 90-day custom milestones' },
      { icon: <Lock className="w-4 h-4 text-emerald-400" />, title: 'Safe Payout Lock', desc: 'Zero price surges while you pay' }
    ]
  },
  {
    id: 2,
    mood: 'earn',
    badge: {
      icon: <DollarSign className="w-3.5 h-3.5 text-amber-400" />,
      text: 'Social Commerce & Earning',
      color: 'border-amber-500/30 bg-amber-500/10 text-amber-400'
    },
    headlinePrefix: 'Swipe Products &',
    headlineHighlight: 'Earn Real Cash',
    headlineSuffix: 'Paid Every Day',
    description: 'Discover trending items by swiping reels and card decks. Become a reseller in one tap, share product flyers, and withdraw commissions straight to your bank.',
    features: [
      { icon: <Flame className="w-4 h-4 text-amber-400" />, title: 'Swipe Discovery', desc: 'Save, pass, or buy with a swipe' },
      { icon: <Share2 className="w-4 h-4 text-amber-400" />, title: '1-Tap Reselling', desc: 'Sell without owning any inventory' },
      { icon: <Landmark className="w-4 h-4 text-amber-400" />, title: 'Daily Payouts', desc: 'Direct to your Nigerian bank' }
    ]
  }
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  onComplete,
  onBrowseGuest,
  theme = 'dark'
}) => {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const slide = SLIDES[currentSlideIndex];
  const isLast = currentSlideIndex === SLIDES.length - 1;

  const handleNext = () => {
    if (isLast) {
      onComplete();
    } else {
      setCurrentSlideIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex((prev) => prev - 1);
    }
  };

  return (
    <div className="w-full h-full flex-1 min-h-[100dvh] flex flex-col justify-between select-none relative overflow-y-auto bg-[#0B0B0E] text-white p-5 sm:p-6 pt-safe pb-safe">
      
      {/* Background Ambient Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-gradient-to-tr from-[#FF6B00]/20 via-[#FF8533]/15 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* 1. TOP HEADER (Brand Logo + Skip Button) */}
      <div className="relative z-20 flex items-center justify-between pt-2">
        <div className="flex items-center gap-2">
          <img 
            src={shieldLogoImg} 
            alt="Marketplaza Logo" 
            className="w-8 h-8 rounded-xl object-contain bg-black border border-white/20 shadow-md"
            referrerPolicy="no-referrer"
          />
          <div className="flex flex-col">
            <span className="font-display font-black text-lg tracking-tight leading-none text-white">
              Market<span className="text-[#FF6B00]">plaza</span>
            </span>
            <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-widest">
              Digital Street Hub
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="text-xs font-bold text-neutral-400 hover:text-white px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer active:scale-95"
        >
          Skip
        </button>
      </div>

      {/* 2. CENTER CONTENT (Mascot + Dynamic Slide Content) */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-center py-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0, y: 15, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.96 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="w-full flex flex-col items-center text-center"
          >
            {/* Mascot Container */}
            <div className="my-2 relative">
              <MarketMascot mood={slide.mood} size={190} />
            </div>

            {/* Pill Badge */}
            <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-extrabold tracking-wide uppercase mb-3 shadow-sm ${slide.badge.color}`}>
              {slide.badge.icon}
              <span>{slide.badge.text}</span>
            </div>

            {/* Dynamic Headline */}
            <h1 className="font-display font-black text-2xl sm:text-3xl tracking-tight text-white leading-tight max-w-xs mb-2">
              {slide.headlinePrefix}{' '}
              <span className="text-[#FF6B00] italic">{slide.headlineHighlight}</span>{' '}
              {slide.headlineSuffix}
            </h1>

            {/* Subtitle Description */}
            <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed max-w-sm px-2 mb-4 font-normal">
              {slide.description}
            </p>

            {/* 3 Value Pillars */}
            <div className="w-full max-w-sm grid grid-cols-3 gap-2 px-1">
              {slide.features.map((feat, idx) => (
                <div 
                  key={idx}
                  className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-2 flex flex-col items-center text-center backdrop-blur-sm"
                >
                  <span className="text-base mb-1">{feat.icon}</span>
                  <span className="text-[10px] font-bold text-white leading-tight block truncate w-full">{feat.title}</span>
                  <span className="text-[8.5px] text-neutral-400 leading-tight block mt-0.5 line-clamp-1">{feat.desc}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 3. BOTTOM CONTROLS (Dots + Next/Get Started Button + Guest Link) */}
      <div className="relative z-20 flex flex-col items-center gap-4 pt-2 pb-1">
        
        {/* Animated Stepper Dots */}
        <div className="flex items-center gap-2">
          {SLIDES.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => setCurrentSlideIndex(idx)}
              className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                idx === currentSlideIndex
                  ? 'w-7 bg-gradient-to-r from-[#FF5B00] to-[#FF8533] shadow-md shadow-orange-500/40'
                  : 'w-2 bg-neutral-700 hover:bg-neutral-600'
              }`}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>

        {/* CTA Buttons */}
        <div className="w-full max-w-sm flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleNext}
            className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#FF5B00] via-[#FF6B00] to-[#FF8533] text-white font-display font-black text-sm tracking-wide flex items-center justify-center gap-2 shadow-xl shadow-orange-500/25 active:scale-[0.98] transition-all cursor-pointer glow-orange-sm"
          >
            <span>{isLast ? 'Get Started' : 'Continue'}</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>

          <button
            type="button"
            onClick={onBrowseGuest}
            className="w-full py-2 text-center text-xs font-bold text-neutral-400 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>Explore as Guest first</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

      </div>

    </div>
  );
};


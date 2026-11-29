import React from 'react';
import { motion } from 'motion/react';
import { Store, ShieldCheck, TrendingUp, Sparkles, Zap, Lock } from 'lucide-react';
// @ts-ignore
import shieldLogoImg from '../assets/images/marketplaza_shield_logo_transparent.png';

interface MarketMascotProps {
  mood?: 'explore' | 'pss' | 'earn' | 'welcome';
  size?: number;
  className?: string;
}

/**
 * Marketplaza Luxury 3D Core Emblem
 * Enterprise-grade 3D brand visual for onboarding & auth.
 * Features the official Marketplaza Shield with orbital light rings
 * and mood-adaptive holographic elements.
 */
export const MarketMascot: React.FC<MarketMascotProps> = ({
  mood = 'explore',
  size = 180,
  className = ''
}) => {
  return (
    <div 
      className={`relative flex items-center justify-center select-none ${className}`} 
      style={{ width: size, height: size }}
    >
      {/* 1. Ambient multi-layer background radiance */}
      <motion.div 
        animate={{ 
          scale: [1, 1.12, 1],
          opacity: [0.35, 0.65, 0.35]
        }}
        transition={{ 
          duration: 3.5, 
          repeat: Infinity, 
          ease: 'easeInOut' 
        }}
        className={`absolute inset-0 rounded-full blur-3xl pointer-events-none transition-colors duration-700 ${
          mood === 'pss' 
            ? 'bg-gradient-to-tr from-emerald-500/30 via-emerald-400/20 to-transparent' 
            : mood === 'earn'
            ? 'bg-gradient-to-tr from-amber-500/35 via-orange-500/20 to-transparent'
            : 'bg-gradient-to-tr from-[#FF6B00]/40 via-[#FF8533]/25 to-transparent'
        }`}
      />

      {/* 2. Outer segmented orbital ring with data nodes */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        className="absolute w-[92%] h-[92%] rounded-full border border-dashed border-white/15 pointer-events-none"
      >
        <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#FF6B00] shadow-[0_0_8px_#FF6B00]" />
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
      </motion.div>

      {/* 3. Middle glowing energy disc */}
      <div className="absolute w-[78%] h-[78%] rounded-3xl bg-gradient-to-b from-white/[0.08] to-white/[0.02] border border-white/15 backdrop-blur-xl shadow-2xl flex items-center justify-center">
        <div className="w-[88%] h-[88%] rounded-2xl bg-[#0e0e12]/90 border border-white/10 flex items-center justify-center overflow-hidden relative shadow-inner">
          {/* Subtle grid pattern */}
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#FF6B00_1px,transparent_1px)] [background-size:12px_12px]" />
          
          {/* Central 3D Shield Logo with float animation */}
          <motion.div
            animate={{ 
              y: [0, -6, 0],
              scale: [1, 1.02, 1]
            }}
            transition={{ 
              duration: 3, 
              repeat: Infinity, 
              ease: 'easeInOut' 
            }}
            className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center p-2"
          >
            <img 
              src={shieldLogoImg} 
              alt="Marketplaza Official 3D Shield" 
              className="w-full h-full object-contain filter drop-shadow-[0_8px_20px_rgba(255,107,0,0.45)] select-none"
              referrerPolicy="no-referrer"
            />
          </motion.div>
        </div>
      </div>

      {/* 4. Floating Holographic Satellite Badges */}
      {mood === 'explore' && (
        <motion.div
          animate={{ y: [-4, 4, -4] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-1 -right-1 bg-black/85 backdrop-blur-md border border-[#FF6B00]/40 text-white px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-xl flex items-center gap-1.5 z-20"
        >
          <Store className="w-3 h-3 text-[#FF6B00]" />
          <span>7 Markets</span>
        </motion.div>
      )}

      {mood === 'pss' && (
        <motion.div
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-1 -left-1 bg-emerald-950/90 backdrop-blur-md border border-emerald-500/40 text-emerald-300 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-xl flex items-center gap-1.5 z-20"
        >
          <Lock className="w-3 h-3 text-emerald-400" />
          <span>0% Interest</span>
        </motion.div>
      )}

      {mood === 'earn' && (
        <motion.div
          animate={{ y: [4, -4, 4] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -bottom-1 -right-1 bg-amber-950/90 backdrop-blur-md border border-amber-500/40 text-amber-300 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-xl flex items-center gap-1.5 z-20"
        >
          <TrendingUp className="w-3 h-3 text-amber-400" />
          <span>Daily Payouts</span>
        </motion.div>
      )}
    </div>
  );
};

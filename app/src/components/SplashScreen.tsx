import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import marketplazaShieldLogoPng from '../assets/images/marketplaza_shield_logo.png';

interface SplashScreenProps {
  onFinish: () => void;
  durationMs?: number;
}

/**
 * Marketplaza Official Splash Screen
 * Features the authentic brand shield logo, obsidian backdrop,
 * subtle warm ambient glow, and smooth exit transition.
 * Strictly zero emojis.
 */
export function SplashScreen({ onFinish, durationMs = 2200 }: SplashScreenProps) {
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExiting(true);
      const exitTimer = setTimeout(onFinish, 450);
      return () => clearTimeout(exitTimer);
    }, durationMs);

    return () => clearTimeout(timer);
  }, [onFinish, durationMs]);

  const handleSkip = () => {
    setIsExiting(true);
    setTimeout(onFinish, 200);
  };

  return (
    <AnimatePresence>
      {!isExiting && (
        <motion.div
          id="marketplaza-splash-screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.4, ease: 'easeInOut' }}
          className="fixed inset-0 z-[99999] flex flex-col items-center justify-center bg-[#0B0B0E] text-white select-none overflow-hidden px-6"
        >
          {/* Ambient luminous glow circles */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] h-[380px] sm:w-[480px] sm:h-[480px] bg-gradient-to-tr from-[#FF5B00]/25 via-[#FF6B00]/15 to-transparent rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 right-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -top-16 left-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Central Logo & Brand Identity */}
          <motion.div
            initial={{ scale: 0.88, opacity: 0, y: 10 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className="relative z-10 flex flex-col items-center text-center max-w-sm"
          >
            {/* Glowing Logo Frame */}
            <div className="mb-6 relative flex items-center justify-center">
              <motion.div
                animate={{ scale: [1, 1.08, 1], opacity: [0.35, 0.65, 0.35] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-3xl bg-[#FF6B00]/30 blur-xl"
              />
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-black/90 p-4 border border-white/20 shadow-2xl flex items-center justify-center">
                <img
                  src={marketplazaShieldLogoPng}
                  alt="Marketplaza Shield Logo"
                  className="w-full h-full object-contain drop-shadow-xl select-none"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            {/* Typography */}
            <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-white mb-2 drop-shadow-sm">
              Market<span className="text-[#FF6B00]">plaza</span>
            </h1>

            <p className="text-neutral-300 text-xs sm:text-sm tracking-wide font-medium mb-4">
              Physical Markets • Social Commerce • Daily Payouts
            </p>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 text-[10px] font-bold text-amber-400 uppercase tracking-wider">
              <span>Nigeria's Digital Street Economy</span>
            </div>
          </motion.div>

          {/* Bottom Loading Progress & Skip Action */}
          <div className="absolute bottom-10 z-10 flex flex-col items-center gap-2.5">
            <div className="w-5 h-5 border-2 border-[#FF6B00]/30 border-t-[#FF6B00] rounded-full animate-spin" />
            <button
              onClick={handleSkip}
              className="mt-2 text-xs text-neutral-400 hover:text-white underline cursor-pointer transition-colors font-medium select-none"
            >
              Skip Intro
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}


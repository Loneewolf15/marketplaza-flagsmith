import React from 'react';
import { Store, ShieldCheck, Star, Sparkles } from 'lucide-react';
import { GenesisShieldBadge } from './GenesisShieldBadge';

interface ShopStorefrontBannerProps {
  shopName: string;
  shopNumber?: string | number;
  category?: string;
  isPremium?: boolean;
  isVerified?: boolean;
  sellerId?: string;
  marketName?: string;
  variant?: 'card' | 'hero';
  className?: string;
}

export const ShopStorefrontBanner: React.FC<ShopStorefrontBannerProps> = ({
  shopName,
  shopNumber,
  category = 'GENERAL',
  isPremium = false,
  isVerified = true,
  sellerId,
  marketName,
  variant = 'card',
  className = '',
}) => {
  const isHero = variant === 'hero';
  const displayShopNumber = shopNumber ? String(shopNumber).padStart(2, '0') : undefined;

  return (
    <div
      className={`relative w-full overflow-hidden select-none flex flex-col justify-between ${
        isHero
          ? 'rounded-[28px] min-h-[170px] sm:min-h-[195px] shadow-xl border border-neutral-800/80 bg-[#12161A]'
          : 'rounded-t-3xl min-h-[108px] sm:min-h-[120px] shadow-sm bg-[#161B22]'
      } ${className}`}
    >
      {/* 3D Facade Wall Background (Boutique Building Structure) */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#202938] via-[#1A222D] to-[#12161E] pointer-events-none" />

      {/* Subtle Wall Texture / Brickline lines */}
      <div 
        className="absolute inset-0 opacity-[0.07] pointer-events-none"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 18px, rgba(255,255,255,0.4) 19px, transparent 20px)'
        }}
      />

      {/* 3D FLOATING SIGNBOARD (Mounted on Facade) */}
      <div className={`relative z-10 w-full flex flex-col items-center justify-center ${isHero ? 'pt-4 px-4' : 'pt-2.5 px-3'}`}>
        
        {/* Mounting Brackets / Pegs holding the signboard */}
        <div className="flex justify-between w-32 sm:w-44 mb-[-3px] px-3 pointer-events-none">
          <div className="w-2.5 h-2 rounded-t-sm bg-neutral-400/80 shadow-xs border border-black/30" />
          <div className="w-2.5 h-2 rounded-t-sm bg-neutral-400/80 shadow-xs border border-black/30" />
        </div>

        {/* The 3D Signboard Plaque */}
        <div className={`relative max-w-[92%] sm:max-w-[85%] rounded-xl sm:rounded-2xl border-2 border-[#FFFFFF] shadow-[0_4px_12px_rgba(0,0,0,0.45)] px-3.5 sm:px-5 py-1.5 sm:py-2 flex items-center justify-center gap-2 text-center bg-gradient-to-b from-[#FFFFFF] via-[#F8FAFC] to-[#EDF2F7] ${
          isHero ? 'min-w-[220px]' : 'min-w-[170px]'
        }`}>
          {/* Signboard Inner Bevel */}
          <div className="absolute inset-0 rounded-[10px] sm:rounded-[14px] border border-white pointer-events-none" />

          {/* Shop Tag Pill Left */}
          {displayShopNumber && (
            <span className="hidden sm:inline-block px-1.5 py-0.5 rounded-md bg-[#FF6B00] text-white text-[8.5px] font-black tracking-widest uppercase shadow-xs">
              #{displayShopNumber}
            </span>
          )}

          {/* Upright & High-Legibility Straight Shop Name Text */}
          <span
            className={`font-sans font-black tracking-wide uppercase truncate not-italic text-[#FF6B00] ${
              isHero
                ? 'text-sm sm:text-base md:text-lg'
                : 'text-xs sm:text-sm'
            }`}
            style={{
              textShadow: '0 1px 1px rgba(0,0,0,0.12)',
            }}
          >
            {shopName}
          </span>

          {sellerId && <GenesisShieldBadge sellerId={sellerId} sellerName={shopName} />}
        </div>
      </div>

      {/* 3D SCALLOPED AWNING / CANOPY (Orange & White Striped Store Canopy) */}
      <div className="relative z-10 w-full mt-auto pt-1">
        {/* Main Angled Awning Roof Slope */}
        <div 
          className="relative w-full h-8 sm:h-10 flex overflow-hidden shadow-[0_4px_12px_rgba(0,0,0,0.6)]"
          style={{
            transform: 'perspective(400px) rotateX(12deg)',
            transformOrigin: 'top center'
          }}
        >
          {/* Repeating 3D Orange & Cream-White Canopy Stripes */}
          {Array.from({ length: 14 }).map((_, i) => {
            const isOrange = i % 2 === 0;
            return (
              <div
                key={i}
                className={`flex-1 h-full relative ${
                  isOrange
                    ? 'bg-gradient-to-b from-[#FFA048] via-[#FF6B00] to-[#D95500]'
                    : 'bg-gradient-to-b from-[#FFFFFF] via-[#F4F4F6] to-[#D5D8DC]'
                }`}
              >
                {/* 3D Slit Depth Shadow between stripes */}
                <div className="absolute inset-y-0 right-0 w-[1px] bg-black/20" />
                <div className="absolute inset-y-0 left-0 w-[1px] bg-white/25" />
                {/* Top Sunlight Highlight */}
                <div className="absolute top-0 inset-x-0 h-1.5 bg-white/35" />
              </div>
            );
          })}
        </div>

        {/* 3D Scalloped Canopy Bottom Trim (Wavy Ruffle Overhang) */}
        <div className="relative w-full flex h-3 sm:h-3.5 -mt-[1px] overflow-hidden">
          {Array.from({ length: 14 }).map((_, i) => {
            const isOrange = i % 2 === 0;
            return (
              <div
                key={i}
                className={`flex-1 h-full rounded-b-full shadow-[0_3px_5px_rgba(0,0,0,0.45)] relative ${
                  isOrange
                    ? 'bg-gradient-to-b from-[#FF6B00] to-[#B84500]'
                    : 'bg-gradient-to-b from-[#FFFFFF] to-[#BCC2C9]'
                }`}
              >
                <div className="absolute inset-x-0 bottom-0 h-1 bg-black/20 rounded-b-full" />
              </div>
            );
          })}
        </div>

        {/* Canopy Drop Shadow on Storefront Window / Entry */}
        <div className="w-full h-3 bg-gradient-to-b from-black/70 to-transparent pointer-events-none" />
      </div>

      {/* Bottom Storefront Glass / Threshold Details (For Hero View) */}
      {isHero && (
        <div className="relative z-10 bg-gradient-to-r from-black/90 via-black/80 to-black/90 px-4 py-2 flex items-center justify-between border-t border-white/10 text-white">
          <div className="flex items-center gap-2 text-[10px] font-bold">
            <span className="px-2 py-0.5 rounded-md bg-[#FF6B00] text-white font-black uppercase text-[8px] tracking-wider">
              {category}
            </span>
            {marketName ? (
              <span className="text-neutral-300">
                Shop in <strong className="text-white">{marketName}</strong>
              </span>
            ) : (
              <span className="text-neutral-300">Independent Street Merchant</span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {isVerified && (
              <span className="inline-flex items-center gap-1 text-[9px] font-black text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3" />
                <span>Verified Shop</span>
              </span>
            )}
            {isPremium && (
              <span className="inline-flex items-center gap-1 text-[9px] font-black text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full">
                <Star className="w-2.5 h-2.5 fill-amber-400" />
                <span>Subscribed Seller</span>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

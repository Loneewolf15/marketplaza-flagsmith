import React from 'react';
import shieldLogo from '../assets/images/marketplaza_shield_logo_transparent.png';

interface MarketplazaWatermarkProps {
  className?: string;
  opacity?: string; // e.g. 'opacity-30'
}

export const MarketplazaWatermark: React.FC<MarketplazaWatermarkProps> = ({
  className = '',
  opacity = 'opacity-30'
}) => {
  return (
    <div
      className={`absolute inset-0 pointer-events-none select-none overflow-hidden flex flex-col justify-between p-2.5 z-10 ${opacity} ${className}`}
      aria-hidden="true"
    >
      {/* Top Bar: Market Plaza logo at Top Right */}
      <div className="flex items-center justify-end w-full">
        <div className="flex items-center gap-1 bg-black/20 backdrop-blur-[2px] px-1.5 py-0.5 rounded-md border border-white/10 shadow-xs">
          <img
            src={shieldLogo}
            alt=""
            className="w-4 h-4 object-contain filter drop-shadow"
          />
          <span className="text-[8px] font-black uppercase tracking-wider text-white/90">
            Marketplaza
          </span>
        </div>
      </div>

      {/* Middle: Logo and Market Plaza centered watermark */}
      <div className="flex flex-col items-center justify-center -my-auto">
        <div className="flex items-center gap-1.5 px-3 py-1 bg-black/25 backdrop-blur-[2px] rounded-xl border border-white/15 shadow-sm transform -rotate-6">
          <img
            src={shieldLogo}
            alt=""
            className="w-6 h-6 object-contain filter drop-shadow-md"
          />
          <span className="text-xs sm:text-sm font-black tracking-widest text-white uppercase drop-shadow-md font-mono">
            MARKET<span className="text-[#FF6B00]">PLAZA</span>
          </span>
        </div>
      </div>

      {/* Bottom Bar: Market Plaza logo at Left Bottom */}
      <div className="flex items-center justify-start w-full">
        <div className="flex items-center gap-1 bg-black/20 backdrop-blur-[2px] px-1.5 py-0.5 rounded-md border border-white/10 shadow-xs">
          <img
            src={shieldLogo}
            alt=""
            className="w-4 h-4 object-contain filter drop-shadow"
          />
          <span className="text-[8px] font-black uppercase tracking-wider text-white/90">
            Marketplaza
          </span>
        </div>
      </div>
    </div>
  );
};

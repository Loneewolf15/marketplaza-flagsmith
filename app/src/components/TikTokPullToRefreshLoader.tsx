import React from 'react';

interface TikTokPullToRefreshLoaderProps {
  pullDistance: number;
  isRefreshing: boolean;
  threshold?: number;
}

export const TikTokPullToRefreshLoader: React.FC<TikTokPullToRefreshLoaderProps> = ({
  pullDistance,
  isRefreshing,
  threshold = 20,
}) => {
  if (pullDistance <= 0 && !isRefreshing) return null;

  // Normalized pull progress [0, 1]
  const pullProgress = Math.min(pullDistance / threshold, 1);

  // Synchronized translation matching the product card's elastic pull (pullDistance * 0.45)
  // When refreshing, stays at an optimal hovering offset so the orbit and ground shadow are fully visible
  const translateY = pullDistance > 0 ? pullDistance * 0.45 : (isRefreshing ? 14 : 0);

  // Rotation and spread during pull gesture
  const pullRotation = pullProgress * 180;
  const dotSpread = isRefreshing ? 13 : 3 + pullProgress * 9;

  return (
    <div
      className="absolute top-[126px] left-1/2 z-40 pointer-events-none select-none"
      style={{
        transform: `translate3d(-50%, ${translateY}px, 0)`,
        transition: pullDistance === 0 ? 'transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none',
      }}
    >
      {/* Inline styles for complete 3D orbit with 3 brand colors (Orange, White, and Black acting as the shadow) */}
      <style>{`
        /* Dot 1: Marketplaza Electric Orange - Full 3D Elliptical Orbit */
        @keyframes tiktok-orbit-orange {
          0% {
            transform: translate3d(-14px, 0px, 0) scale(0.95);
            z-index: 20;
            box-shadow: 0 0 10px rgba(255, 107, 0, 0.9), 0 2px 5px rgba(0, 0, 0, 0.7);
          }
          25% {
            transform: translate3d(0px, -2.5px, 0) scale(1.28);
            z-index: 30;
            box-shadow: 0 0 16px rgba(255, 107, 0, 1), 0 4px 8px rgba(0, 0, 0, 0.85);
          }
          50% {
            transform: translate3d(14px, 0px, 0) scale(0.95);
            z-index: 20;
            box-shadow: 0 0 10px rgba(255, 107, 0, 0.8), 0 2px 5px rgba(0, 0, 0, 0.7);
          }
          75% {
            transform: translate3d(0px, 2.5px, 0) scale(0.72);
            z-index: 10;
            box-shadow: 0 0 6px rgba(255, 107, 0, 0.6), 0 1px 3px rgba(0, 0, 0, 0.5);
          }
          100% {
            transform: translate3d(-14px, 0px, 0) scale(0.95);
            z-index: 20;
            box-shadow: 0 0 10px rgba(255, 107, 0, 0.9), 0 2px 5px rgba(0, 0, 0, 0.7);
          }
        }

        /* Dot 2: Crisp Studio White - Full 3D Elliptical Orbit (Counter-Phase) */
        @keyframes tiktok-orbit-white {
          0% {
            transform: translate3d(14px, 0px, 0) scale(0.95);
            z-index: 10;
            box-shadow: 0 0 8px rgba(255, 255, 255, 0.85), 0 2px 5px rgba(0, 0, 0, 0.7);
          }
          25% {
            transform: translate3d(0px, 2.5px, 0) scale(0.72);
            z-index: 10;
            box-shadow: 0 0 5px rgba(255, 255, 255, 0.6), 0 1px 3px rgba(0, 0, 0, 0.5);
          }
          50% {
            transform: translate3d(-14px, 0px, 0) scale(0.95);
            z-index: 20;
            box-shadow: 0 0 8px rgba(255, 255, 255, 0.85), 0 2px 5px rgba(0, 0, 0, 0.7);
          }
          75% {
            transform: translate3d(0px, -2.5px, 0) scale(1.28);
            z-index: 30;
            box-shadow: 0 0 14px rgba(255, 255, 255, 1), 0 4px 8px rgba(0, 0, 0, 0.85);
          }
          100% {
            transform: translate3d(14px, 0px, 0) scale(0.95);
            z-index: 10;
            box-shadow: 0 0 8px rgba(255, 255, 255, 0.85), 0 2px 5px rgba(0, 0, 0, 0.7);
          }
        }

        /* Brand Color 3: Deep Black Shadow tracking Orange Orb */
        @keyframes tiktok-shadow-orange {
          0% {
            transform: translate3d(-14px, 11px, 0) scale(1, 0.45);
            opacity: 0.85;
          }
          25% {
            transform: translate3d(0px, 11.5px, 0) scale(1.35, 0.6);
            opacity: 1;
          }
          50% {
            transform: translate3d(14px, 11px, 0) scale(1, 0.45);
            opacity: 0.85;
          }
          75% {
            transform: translate3d(0px, 10.5px, 0) scale(0.65, 0.35);
            opacity: 0.55;
          }
          100% {
            transform: translate3d(-14px, 11px, 0) scale(1, 0.45);
            opacity: 0.85;
          }
        }

        /* Brand Color 3: Deep Black Shadow tracking White Orb */
        @keyframes tiktok-shadow-white {
          0% {
            transform: translate3d(14px, 11px, 0) scale(1, 0.45);
            opacity: 0.85;
          }
          25% {
            transform: translate3d(0px, 10.5px, 0) scale(0.65, 0.35);
            opacity: 0.55;
          }
          50% {
            transform: translate3d(-14px, 11px, 0) scale(1, 0.45);
            opacity: 0.85;
          }
          75% {
            transform: translate3d(0px, 11.5px, 0) scale(1.35, 0.6);
            opacity: 1;
          }
          100% {
            transform: translate3d(14px, 11px, 0) scale(1, 0.45);
            opacity: 0.85;
          }
        }

        /* Brand Color 3: Central Black Shadow Base / Ground Anchor */
        @keyframes tiktok-shadow-base {
          0%, 50%, 100% {
            transform: translate3d(0px, 11px, 0) scale(1.25, 0.5);
            opacity: 0.8;
          }
          25%, 75% {
            transform: translate3d(0px, 11px, 0) scale(0.95, 0.65);
            opacity: 0.95;
          }
        }
      `}</style>

      {/* Floating TikTok Brand Orbit with Marketplaza Triad: Orange • White • Black Shadow */}
      <div className="relative w-12 h-6 flex items-center justify-center">
        {isRefreshing ? (
          /* Running TikTok Authentic Complete Orbit with All 3 Brand Colors */
          <>
            {/* 3rd Brand Color: Deep Black Shadow Base */}
            <div
              className="absolute w-8 h-2 rounded-full bg-black/90 border border-white/20 shadow-[0_0_6px_rgba(0,0,0,0.9)] pointer-events-none"
              style={{
                animation: 'tiktok-shadow-base 0.75s cubic-bezier(0.45, 0, 0.55, 1) infinite',
              }}
            />

            {/* 3rd Brand Color: Black Shadow tracking Orange Orb */}
            <div
              className="absolute w-3.5 h-1.5 rounded-full bg-black border border-white/25 shadow-[0_0_5px_rgba(0,0,0,0.95)] pointer-events-none"
              style={{
                animation: 'tiktok-shadow-orange 0.75s cubic-bezier(0.45, 0, 0.55, 1) infinite',
              }}
            />

            {/* 3rd Brand Color: Black Shadow tracking White Orb */}
            <div
              className="absolute w-3.5 h-1.5 rounded-full bg-black border border-white/25 shadow-[0_0_5px_rgba(0,0,0,0.95)] pointer-events-none"
              style={{
                animation: 'tiktok-shadow-white 0.75s cubic-bezier(0.45, 0, 0.55, 1) infinite',
              }}
            />

            {/* 1st Brand Color: Marketplaza Electric Orange Orb */}
            <div
              className="absolute w-3.5 h-3.5 rounded-full bg-[#FF6B00]"
              style={{
                animation: 'tiktok-orbit-orange 0.75s cubic-bezier(0.45, 0, 0.55, 1) infinite',
              }}
            />

            {/* 2nd Brand Color: Crisp Studio White Orb */}
            <div
              className="absolute w-3.5 h-3.5 rounded-full bg-white"
              style={{
                animation: 'tiktok-orbit-white 0.75s cubic-bezier(0.45, 0, 0.55, 1) infinite',
              }}
            />
          </>
        ) : (
          /* Interactive Pull Gestural State with All 3 Brand Colors */
          <div
            className="relative w-full h-full flex items-center justify-center"
            style={{
              transform: `rotate(${pullRotation}deg)`,
              transition: 'transform 0.08s ease-out',
            }}
          >
            {/* 3rd Brand Color: Black Shadow Base during Pull */}
            <div
              className="absolute w-8 h-2 rounded-full bg-black/90 border border-white/20 shadow-[0_0_6px_rgba(0,0,0,0.85)] pointer-events-none"
              style={{
                transform: `translate3d(0, 10px, 0) scale(${0.7 + pullProgress * 0.5}, 0.5)`,
                opacity: 0.5 + pullProgress * 0.45,
                transition: 'transform 0.05s ease-out',
              }}
            />

            {/* 3rd Brand Color: Black Shadow tracking Orange Orb */}
            <div
              className="absolute w-3.5 h-1.5 rounded-full bg-black border border-white/25 shadow-[0_0_4px_rgba(0,0,0,0.9)] pointer-events-none"
              style={{
                transform: `translate3d(-${dotSpread}px, 10px, 0) scale(${0.7 + pullProgress * 0.3}, 0.45)`,
                transition: 'transform 0.05s ease-out',
              }}
            />

            {/* 3rd Brand Color: Black Shadow tracking White Orb */}
            <div
              className="absolute w-3.5 h-1.5 rounded-full bg-black border border-white/25 shadow-[0_0_4px_rgba(0,0,0,0.9)] pointer-events-none"
              style={{
                transform: `translate3d(${dotSpread}px, 10px, 0) scale(${0.7 + pullProgress * 0.3}, 0.45)`,
                transition: 'transform 0.05s ease-out',
              }}
            />

            {/* 1st Brand Color: Marketplaza Electric Orange Orb */}
            <div
              className="absolute w-3.5 h-3.5 rounded-full bg-[#FF6B00] shadow-[0_0_12px_#FF6B00,0_3px_6px_rgba(0,0,0,0.85)] z-20"
              style={{
                transform: `translate3d(-${dotSpread}px, 0, 0) scale(${0.75 + pullProgress * 0.35})`,
                transition: 'transform 0.05s ease-out',
              }}
            />

            {/* 2nd Brand Color: Crisp Studio White Orb */}
            <div
              className="absolute w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.95),0_3px_6px_rgba(0,0,0,0.85)] z-10"
              style={{
                transform: `translate3d(${dotSpread}px, 0, 0) scale(${0.75 + pullProgress * 0.35})`,
                transition: 'transform 0.05s ease-out',
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};


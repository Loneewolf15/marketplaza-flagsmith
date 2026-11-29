import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Volume2, VolumeX, Play, Pause, Maximize2, Minimize2, X, ShoppingBag } from 'lucide-react';
import { Product } from '../types';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { resolveProductImageUrl, getProductFallbackImage } from '../utils/imageUrl';

interface ProductCarouselMediaProps {
  product: Product;
  onSelectProduct?: (product: Product) => void;
  aspectRatio?: 'full' | 'square';
  className?: string;
  isActive?: boolean;
}

export const ProductCarouselMedia: React.FC<ProductCarouselMediaProps> = ({
  product,
  onSelectProduct,
  aspectRatio = 'full',
  className = '',
  isActive = false
}) => {
  const rawImages = (product.images && product.images.length > 0)
    ? product.images 
    : [product.image];

  const videoUrl = product.video || product.videoUrl;
  const mediaItems: Array<{ type: 'video' | 'image'; url: string }> = [
    ...(videoUrl ? [{ type: 'video' as const, url: videoUrl }] : []),
    ...rawImages.map(rawUrl => {
      const resolved = resolveProductImageUrl(rawUrl);
      return {
        type: 'image' as const,
        url: resolved || rawUrl || getProductFallbackImage(product.category, product.name)
      };
    })
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const [isFullScreenVideoOpen, setIsFullScreenVideoOpen] = useState(false);
  const [isFullScreenPlaying, setIsFullScreenPlaying] = useState(true);
  const [videoDuration, setVideoDuration] = useState<number | null>(null);
  const [currentTime, setCurrentTime] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fullScreenVideoRef = useRef<HTMLVideoElement>(null);

  const handleLoadedMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const dur = e.currentTarget.duration;
    if (dur && !isNaN(dur) && isFinite(dur)) {
      setVideoDuration(Math.min(Math.floor(dur), 30));
    } else {
      setVideoDuration(30);
    }
  };

  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const time = e.currentTarget.currentTime;
    const maxDur = videoDuration ? Math.min(Math.floor(videoDuration), 30) : 30;
    if (time >= maxDur || time >= 30) {
      e.currentTarget.currentTime = 0;
      setCurrentTime(0);
    } else {
      setCurrentTime(time);
    }
  };

  const formatCountdown = (): string => {
    const maxDur = videoDuration ? Math.min(videoDuration, 30) : 30;
    const remaining = Math.max(0, maxDur - currentTime);
    const mins = Math.floor(remaining / 60);
    const remainingSecs = Math.floor(remaining % 60);
    return `${mins}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  const maxDur = videoDuration ? Math.min(videoDuration, 30) : 30;
  const progressPercent = maxDur > 0 ? Math.min(100, Math.max(0, (currentTime / maxDur) * 100)) : 0;
  
  const isDownRef = useRef(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const scrollLeftRef = useRef(0);
  const hasMovedRef = useRef(false);

  const touchStartXRef = useRef(0);
  const touchStartYRef = useRef(0);
  const touchStartScrollLeftRef = useRef(0);
  const touchHasSwipedRef = useRef(false);

  // Auto-play/pause video when active in scroll feed
  useEffect(() => {
    if (videoRef.current && mediaItems[currentIndex]?.type === 'video' && !videoError) {
      if (isActive && !isFullScreenVideoOpen) {
        const playPromise = videoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {
            // Autoplay policy fallback
          });
        }
      } else {
        videoRef.current.pause();
      }
    }
  }, [isActive, currentIndex, videoError, isFullScreenVideoOpen]);

  // Manage Fullscreen Video Play/Pause state when full screen opens/closes
  useEffect(() => {
    if (isFullScreenVideoOpen) {
      setIsFullScreenPlaying(true);
      if (videoRef.current) {
        videoRef.current.pause();
      }
      if (fullScreenVideoRef.current) {
        fullScreenVideoRef.current.currentTime = videoRef.current ? videoRef.current.currentTime : 0;
        const playPromise = fullScreenVideoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {});
        }
      }
    } else {
      if (fullScreenVideoRef.current) {
        fullScreenVideoRef.current.pause();
      }
      if (isActive && videoRef.current && mediaItems[currentIndex]?.type === 'video') {
        const playPromise = videoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {});
        }
      }
    }
  }, [isFullScreenVideoOpen, isActive, currentIndex]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    if (container.clientWidth > 0) {
      const idx = Math.round(container.scrollLeft / container.clientWidth);
      if (idx !== currentIndex && idx >= 0 && idx < mediaItems.length) {
        setCurrentIndex(idx);
      }
    }
  };

  const scrollToIndex = (index: number, behavior: ScrollBehavior = 'smooth') => {
    if (containerRef.current && containerRef.current.clientWidth > 0) {
      const targetLeft = index * containerRef.current.clientWidth;
      containerRef.current.scrollTo({
        left: targetLeft,
        behavior
      });
      setCurrentIndex(index);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (videoRef.current) {
      videoRef.current.muted = newMuted;
    }
    if (fullScreenVideoRef.current) {
      fullScreenVideoRef.current.muted = newMuted;
    }
  };

  const toggleFullScreenPlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (fullScreenVideoRef.current) {
      if (isFullScreenPlaying) {
        fullScreenVideoRef.current.pause();
        setIsFullScreenPlaying(false);
      } else {
        const playPromise = fullScreenVideoRef.current.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {});
        }
        setIsFullScreenPlaying(true);
      }
    }
  };

  // --- Mouse Drag Handler (Desktop) ---
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
    isDownRef.current = true;
    hasMovedRef.current = false;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    scrollLeftRef.current = containerRef.current.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDownRef.current || !containerRef.current) return;
    const walkX = e.clientX - startXRef.current;
    const walkY = e.clientY - startYRef.current;
    
    if (Math.abs(walkX) > 5 || Math.abs(walkY) > 5) {
      hasMovedRef.current = true;
    }
    
    containerRef.current.scrollLeft = scrollLeftRef.current - walkX;
  };

  const handleMouseUp = () => {
    if (!isDownRef.current) return;
    isDownRef.current = false;
    
    if (containerRef.current && containerRef.current.clientWidth > 0) {
      const targetIndex = Math.round(containerRef.current.scrollLeft / containerRef.current.clientWidth);
      const clampedIndex = Math.max(0, Math.min(mediaItems.length - 1, targetIndex));
      scrollToIndex(clampedIndex, 'auto');
    }

    setTimeout(() => {
      hasMovedRef.current = false;
    }, 150);
  };

  const handleMouseLeave = () => {
    if (isDownRef.current) {
      isDownRef.current = false;
      if (containerRef.current && containerRef.current.clientWidth > 0) {
        const targetIndex = Math.round(containerRef.current.scrollLeft / containerRef.current.clientWidth);
        const clampedIndex = Math.max(0, Math.min(mediaItems.length - 1, targetIndex));
        scrollToIndex(clampedIndex, 'auto');
      }
      setTimeout(() => {
        hasMovedRef.current = false;
      }, 150);
    }
  };

  // --- Touch Swipe Handler (Mobile) ---
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1 || !containerRef.current) return;
    touchStartXRef.current = e.touches[0].clientX;
    touchStartYRef.current = e.touches[0].clientY;
    touchStartScrollLeftRef.current = containerRef.current.scrollLeft;
    touchHasSwipedRef.current = false;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 1 || !containerRef.current) return;
    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const diffX = currentX - touchStartXRef.current;
    const diffY = currentY - touchStartYRef.current;

    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 6) {
      e.stopPropagation();
      touchHasSwipedRef.current = true;
    }
  };

  const handleTouchEnd = () => {
    if (!containerRef.current) return;
    if (touchHasSwipedRef.current) {
      const containerWidth = containerRef.current.clientWidth;
      if (containerWidth > 0) {
        const targetIndex = Math.round(containerRef.current.scrollLeft / containerWidth);
        const clampedIndex = Math.max(0, Math.min(mediaItems.length - 1, targetIndex));
        scrollToIndex(clampedIndex, 'auto');
      }
      setTimeout(() => {
        touchHasSwipedRef.current = false;
      }, 150);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (hasMovedRef.current || touchHasSwipedRef.current) {
      e.stopPropagation();
      e.preventDefault();
      return;
    }
    const currentMedia = mediaItems[currentIndex];
    if (currentMedia?.type === 'video' && !videoError) {
      e.stopPropagation();
      setIsFullScreenVideoOpen(true);
      return;
    }
    if (onSelectProduct) {
      onSelectProduct(product);
    }
  };

  const activeMedia = mediaItems[currentIndex];

  // Render full screen video modal overlay if open
  const renderFullScreenModal = () => {
    if (!isFullScreenVideoOpen || !videoUrl) return null;
    return createPortal(
      <div 
        className="fixed inset-0 z-[99999] bg-black flex flex-col justify-between overflow-hidden animate-fadeIn select-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Full Screen Header */}
        <div className="absolute top-0 left-0 right-0 z-30 p-4 bg-gradient-to-b from-black/90 via-black/50 to-transparent flex items-center justify-between pointer-events-auto">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <button
              type="button"
              onClick={() => setIsFullScreenVideoOpen(false)}
              className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-white/20 transition-all shrink-0 active:scale-95 cursor-pointer"
              title="Exit full screen"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-white truncate">{product.name}</h4>
              <p className="text-[11px] text-neutral-300 truncate flex items-center gap-1">
                <span>{product.sellerName || 'Verified Seller'} {product.marketName ? `• ${product.marketName}` : ''}</span>
                <GenesisShieldBadge sellerId={product.sellerId} sellerName={product.sellerName} isGenesisMember={product.isGenesisMember} size="xs" />
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleMute}
              className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-white/20 transition-all active:scale-95 cursor-pointer"
              title={isMuted ? 'Unmute video' : 'Mute video'}
            >
              {isMuted ? <VolumeX className="w-5 h-5 text-neutral-300" /> : <Volume2 className="w-5 h-5 text-orange-400" />}
            </button>
            <button
              type="button"
              onClick={() => setIsFullScreenVideoOpen(false)}
              className="w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-white/20 transition-all active:scale-95 cursor-pointer"
              title="Exit full screen"
            >
              <Minimize2 className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Fullscreen Video Viewport */}
        <div 
          className="relative w-full h-full flex items-center justify-center cursor-pointer bg-black"
          onClick={toggleFullScreenPlay}
        >
          <video
            ref={fullScreenVideoRef}
            src={videoUrl}
            poster={product.image}
            autoPlay
            loop
            muted={isMuted}
            playsInline
            preload="auto"
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            className="w-full h-full max-h-screen object-contain"
          />

          {/* Pause Indicator overlay */}
          {!isFullScreenPlaying && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[2px]">
              <div className="w-16 h-16 rounded-full bg-[#FF6B00]/90 text-white flex items-center justify-center shadow-2xl animate-pulse">
                <Play className="w-8 h-8 fill-white ml-1" />
              </div>
            </div>
          )}

          {/* Real-time Video Progress Bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/40 z-20 overflow-hidden pointer-events-none">
            <div
              className="h-full bg-[#FF6B00] transition-all duration-100 ease-linear"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Full Screen Footer */}
        <div className="absolute bottom-0 left-0 right-0 z-30 p-5 bg-gradient-to-t from-black via-black/80 to-transparent flex flex-col sm:flex-row sm:items-center justify-between gap-3 pointer-events-auto">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-extrabold text-[#FF6B00]">
                ₦{(product.price ?? 0).toLocaleString()}
              </span>
              {product.condition && (
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white/20 text-white">
                  {product.condition}
                </span>
              )}
            </div>
            <p className="text-xs text-neutral-200 mt-1 line-clamp-2 max-w-xl">
              {product.description}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onSelectProduct && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsFullScreenVideoOpen(false);
                  onSelectProduct(product);
                }}
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#e05e00] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>View Details</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsFullScreenVideoOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 active:scale-95 transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // Single Item Display
  if (mediaItems.length === 1) {
    const single = mediaItems[0];
    if (single.type === 'video' && !videoError) {
      return (
        <div className={`absolute inset-0 w-full h-full ${className}`}>
          <video
            ref={videoRef}
            src={single.url}
            poster={product.image}
            autoPlay={isActive && !isFullScreenVideoOpen}
            loop
            muted={isMuted}
            playsInline
            preload="auto"
            onClick={handleClick}
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onError={() => setVideoError(true)}
            className="w-full h-full object-cover select-none cursor-pointer"
          />

          {/* Video Duration Countdown Number on Progress Bar line */}
          <span className="absolute bottom-1.5 right-2.5 z-20 text-[10px] font-mono font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] pointer-events-none select-none">
            {formatCountdown()}
          </span>

          {/* Real-time Video Progress Bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/40 z-20 overflow-hidden pointer-events-none">
            <div
              className="h-full bg-[#FF6B00] transition-all duration-100 ease-linear"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Top Video Action Controls - Positioned lower to avoid top nav overlap */}
          <div className="absolute top-20 right-3 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsFullScreenVideoOpen(true);
              }}
              className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer shadow-md hover:scale-105 active:scale-95 transition-all"
              title="Expand video full screen"
            >
              <Maximize2 className="w-4 h-4 text-orange-400" />
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer shadow-md hover:scale-105 active:scale-95 transition-all"
              title={isMuted ? 'Unmute video' : 'Mute video'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-orange-400" />}
            </button>
          </div>

          {renderFullScreenModal()}
        </div>
      );
    }

    return (
      <img
        src={single.url}
        alt={product.name}
        onClick={() => onSelectProduct && onSelectProduct(product)}
        onError={(e) => {
          e.currentTarget.onerror = null;
          e.currentTarget.src = getProductFallbackImage(product.category, product.name);
        }}
        loading="eager"
        decoding="async"
        referrerPolicy="no-referrer"
        className={`absolute inset-0 w-full h-full object-cover select-none ${onSelectProduct ? 'cursor-pointer' : ''} ${className}`}
      />
    );
  }

  return (
    <div className={`absolute inset-0 w-full h-full group ${className}`}>
      {/* Horizontal Scrollable Carousel Container */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="w-full h-full flex overflow-x-auto snap-x snap-mandatory no-scrollbar touch-pan-x"
        style={{ scrollSnapType: 'x mandatory', touchAction: 'pan-x pan-y' }}
      >
        {mediaItems.map((item, idx) => (
          <div
            key={idx}
            className="w-full h-full shrink-0 snap-start relative cursor-pointer overflow-hidden"
            onClick={handleClick}
          >
            {item.type === 'video' && !videoError ? (
              <video
                ref={idx === currentIndex ? videoRef : null}
                src={item.url}
                poster={resolveProductImageUrl(product.image) || product.image || getProductFallbackImage(product.category, product.name)}
                autoPlay={isActive && !isFullScreenVideoOpen}
                loop
                muted={isMuted}
                playsInline
                preload="auto"
                onLoadedMetadata={handleLoadedMetadata}
                onTimeUpdate={handleTimeUpdate}
                onError={() => setVideoError(true)}
                className="w-full h-full object-cover select-none pointer-events-none"
              />
            ) : (
              <img
                src={item.url}
                alt={`${product.name} - media ${idx + 1}`}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = getProductFallbackImage(product.category, product.name);
                }}
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover select-none pointer-events-none"
              />
            )}
          </div>
        ))}
      </div>

      {/* Video Overlay Action Controls if active slide is video */}
      {activeMedia?.type === 'video' && !videoError && (
        <>
          {/* Video Duration Countdown Number on Progress Bar line */}
          <span className="absolute bottom-1.5 right-2.5 z-20 text-[10px] font-mono font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] pointer-events-none select-none">
            {formatCountdown()}
          </span>

          {/* Real-time Video Progress Bar */}
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/40 z-20 overflow-hidden pointer-events-none">
            <div
              className="h-full bg-[#FF6B00] transition-all duration-100 ease-linear"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="absolute top-20 right-3 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsFullScreenVideoOpen(true);
              }}
              className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer shadow-md hover:scale-105 active:scale-95 transition-all"
              title="Expand video full screen"
            >
              <Maximize2 className="w-4 h-4 text-orange-400" />
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center cursor-pointer shadow-md hover:scale-105 active:scale-95 transition-all"
              title={isMuted ? 'Unmute video' : 'Mute video'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-orange-400" />}
            </button>
          </div>
        </>
      )}

      {/* Top Media Count & Dot Indicator - Positioned lower so it does not collide with top nav */}
      <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/20 shadow-md pointer-events-auto">
        <div className="flex gap-1 items-center">
          {mediaItems.map((item, i) => (
            <div
              key={i}
              onClick={(e) => {
                e.stopPropagation();
                scrollToIndex(i);
              }}
              className={`h-1.5 rounded-full transition-all cursor-pointer flex items-center justify-center ${
                i === currentIndex ? 'w-4 bg-[#FF6B00]' : 'w-1.5 bg-white/60 hover:bg-white'
              }`}
            >
              {item.type === 'video' && i !== currentIndex && (
                <span className="w-1 h-1 bg-white rounded-full"></span>
              )}
            </div>
          ))}
        </div>
        <span className="text-[10px] font-black text-white/90 font-mono tracking-wider ml-0.5 flex items-center gap-0.5">
          {activeMedia?.type === 'video' && <Play className="w-2.5 h-2.5 fill-white text-white inline" />}
          {currentIndex + 1}/{mediaItems.length}
        </span>
      </div>

      {renderFullScreenModal()}
    </div>
  );
};


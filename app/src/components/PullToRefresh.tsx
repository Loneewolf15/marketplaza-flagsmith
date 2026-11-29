import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RotateCw, ArrowDown, Check } from 'lucide-react';

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
  children: React.ReactNode;
  theme?: 'light' | 'dark';
  disabled?: boolean;
}

const PULL_THRESHOLD = 70;
const DEEP_RELOAD_THRESHOLD = 135;
const MAX_PULL_DISTANCE = 150;

/**
 * Universal Mobile & Desktop Pull-to-Refresh Container
 * Provides an authentic, tactile iOS/Android rubber-band pull experience across all Marketplaza tabs.
 * Strict No Emoji Rule enforced.
 */
export const PullToRefresh: React.FC<PullToRefreshProps> = ({
  onRefresh,
  children,
  theme = 'light',
  disabled = false
}) => {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshSuccess, setRefreshSuccess] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const isPullingRef = useRef(false);
  const startYRef = useRef(0);
  const startXRef = useRef(0);
  const currentPullDistanceRef = useRef(0);
  const isRefreshingRef = useRef(false);

  // Keep ref synchronized
  useEffect(() => {
    isRefreshingRef.current = isRefreshing;
  }, [isRefreshing]);

  // Helper to determine if an element or any of its scrollable parents is scrolled down
  const isScrolledToTop = useCallback((target: EventTarget | null): boolean => {
    if (!target || !(target instanceof HTMLElement)) {
      return (containerRef.current?.scrollTop || 0) <= 0;
    }

    let el: HTMLElement | null = target;
    while (el && el !== containerRef.current && el !== document.body) {
      if (el.scrollTop > 0) {
        return false;
      }
      el = el.parentElement;
    }

    if (containerRef.current && containerRef.current.scrollTop > 0) {
      return false;
    }

    return true;
  }, []);

  const triggerRefresh = useCallback(async (isDeepReload = false) => {
    if (isRefreshingRef.current) return;
    setIsRefreshing(true);
    isRefreshingRef.current = true;
    setPullDistance(PULL_THRESHOLD);
    currentPullDistanceRef.current = PULL_THRESHOLD;

    if (isDeepReload && typeof window !== 'undefined') {
      setTimeout(() => {
        window.location.reload();
      }, 350);
      return;
    }

    const minSpinnerTime = new Promise((resolve) => setTimeout(resolve, 800));

    try {
      await Promise.all([
        Promise.resolve(onRefresh()),
        minSpinnerTime
      ]);
      setRefreshSuccess(true);
      setTimeout(() => {
        setRefreshSuccess(false);
        setPullDistance(0);
        currentPullDistanceRef.current = 0;
        setIsRefreshing(false);
        isRefreshingRef.current = false;
      }, 500);
    } catch (err) {
      console.error('Pull to refresh failed', err);
      setPullDistance(0);
      currentPullDistanceRef.current = 0;
      setIsRefreshing(false);
      isRefreshingRef.current = false;
    }
  }, [onRefresh]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || disabled) return;

    // --- 1. Touch Events (Mobile Phones & Tablets) ---
    const handleTouchStart = (e: TouchEvent) => {
      if (isRefreshingRef.current || e.touches.length !== 1) return;

      if (isScrolledToTop(e.target)) {
        isPullingRef.current = true;
        startYRef.current = e.touches[0].clientY;
        startXRef.current = e.touches[0].clientX;
        currentPullDistanceRef.current = 0;
      } else {
        isPullingRef.current = false;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isRefreshingRef.current || e.touches.length !== 1) return;

      const currentY = e.touches[0].clientY;
      const currentX = e.touches[0].clientX;
      const diffY = currentY - startYRef.current;
      const diffX = Math.abs(currentX - startXRef.current);

      if (!isPullingRef.current) {
        if (diffY > 8 && diffY > diffX && isScrolledToTop(e.target)) {
          isPullingRef.current = true;
          startYRef.current = currentY;
          startXRef.current = currentX;
          currentPullDistanceRef.current = 0;
        } else {
          return;
        }
      }

      if (isPullingRef.current) {
        const currentDiffY = currentY - startYRef.current;
        // Verify dominant vertical swipe and that user is at top
        if (currentDiffY > 0 && isScrolledToTop(e.target)) {
          // Elastic logarithmic damping curve
          const dampened = Math.min(MAX_PULL_DISTANCE, currentDiffY * 0.45);
          currentPullDistanceRef.current = dampened;
          setPullDistance(dampened);

          // Prevent native browser jitter when actively dragging down
          if (e.cancelable && currentDiffY > 6) {
            e.preventDefault();
          }
        } else if (currentDiffY < 0) {
          isPullingRef.current = false;
          currentPullDistanceRef.current = 0;
          setPullDistance(0);
        }
      }
    };

    const handleTouchEnd = () => {
      if (!isPullingRef.current) return;
      isPullingRef.current = false;

      const finalDistance = currentPullDistanceRef.current;
      if (finalDistance >= DEEP_RELOAD_THRESHOLD) {
        triggerRefresh(true);
      } else if (finalDistance >= PULL_THRESHOLD) {
        triggerRefresh(false);
      } else {
        setPullDistance(0);
        currentPullDistanceRef.current = 0;
      }
    };

    // --- 2. Mouse Drag Events (Desktop Browser Testing) ---
    let isMouseDown = false;

    const handleMouseDown = (e: MouseEvent) => {
      if (isRefreshingRef.current || e.button !== 0) return;
      if (isScrolledToTop(e.target)) {
        isMouseDown = true;
        startYRef.current = e.clientY;
        startXRef.current = e.clientX;
        currentPullDistanceRef.current = 0;
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isMouseDown || isRefreshingRef.current) return;
      const diffY = e.clientY - startYRef.current;
      const diffX = Math.abs(e.clientX - startXRef.current);

      if (diffY > 8 && diffY > diffX && isScrolledToTop(e.target)) {
        isPullingRef.current = true;
        const dampened = Math.min(MAX_PULL_DISTANCE, diffY * 0.42);
        currentPullDistanceRef.current = dampened;
        setPullDistance(dampened);
      } else if (diffY < 0) {
        isMouseDown = false;
        isPullingRef.current = false;
        setPullDistance(0);
      }
    };

    const handleMouseUp = () => {
      if (isMouseDown) {
        isMouseDown = false;
        handleTouchEnd();
      }
    };

    // --- 3. Wheel / Trackpad Gesture (Desktop Pull Down at Top) ---
    let wheelTimeout: any = null;
    let accumulatedWheel = 0;

    const handleWheel = (e: WheelEvent) => {
      if (isRefreshingRef.current) return;

      if (e.deltaY < 0 && isScrolledToTop(e.target)) {
        accumulatedWheel += Math.abs(e.deltaY) * 0.25;
        const dampened = Math.min(MAX_PULL_DISTANCE, accumulatedWheel);
        setPullDistance(dampened);
        currentPullDistanceRef.current = dampened;

        clearTimeout(wheelTimeout);
        wheelTimeout = setTimeout(() => {
          if (accumulatedWheel >= PULL_THRESHOLD) {
            triggerRefresh(accumulatedWheel >= DEEP_RELOAD_THRESHOLD);
          } else {
            setPullDistance(0);
            currentPullDistanceRef.current = 0;
          }
          accumulatedWheel = 0;
        }, 180);
      } else if (e.deltaY > 0) {
        accumulatedWheel = 0;
        setPullDistance(0);
        currentPullDistanceRef.current = 0;
      }
    };

    // Attach passive: false to allow preventDefault during vertical pull-down
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    container.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    container.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    container.addEventListener('wheel', handleWheel, { passive: true });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchEnd);

      container.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      container.removeEventListener('wheel', handleWheel);
      clearTimeout(wheelTimeout);
    };
  }, [disabled, isScrolledToTop, triggerRefresh]);

  const progress = Math.min(pullDistance / PULL_THRESHOLD, 1);
  const isDeepReload = pullDistance >= DEEP_RELOAD_THRESHOLD;
  const isReady = pullDistance >= PULL_THRESHOLD && !isRefreshing;

  const isDark = theme === 'dark';

  return (
    <div
      ref={containerRef}
      className="relative flex-1 flex flex-col w-full h-full overflow-y-auto overscroll-y-contain select-none"
      id="pull-to-refresh-container"
    >
      {/* Visual Pull Indicator Banner */}
      <div
        className="pointer-events-none absolute left-0 right-0 top-0 z-50 flex items-center justify-center transition-all"
        style={{
          transform: `translateY(${Math.max(0, pullDistance * 0.75 - 46)}px)`,
          opacity: pullDistance > 12 ? Math.min(1, pullDistance / 35) : 0,
          transition: isPullingRef.current ? 'none' : 'transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 0.2s ease'
        }}
        aria-live="polite"
      >
        <div
          className={`px-3.5 py-1.5 rounded-full border shadow-lg flex items-center gap-2 backdrop-blur-md transition-colors ${
            isDark
              ? 'bg-neutral-900/95 border-orange-500/40 text-white shadow-black/60'
              : 'bg-white/95 border-orange-400/50 text-neutral-900 shadow-orange-500/10'
          }`}
        >
          {refreshSuccess ? (
            <Check className="w-4 h-4 text-emerald-500 stroke-[2.5]" />
          ) : isRefreshing ? (
            <RotateCw className="w-4 h-4 text-[#FF6B00] animate-spin stroke-[2.5]" />
          ) : (
            <div
              style={{
                transform: `rotate(${progress * 180}deg)`,
                transition: isPullingRef.current ? 'none' : 'transform 0.2s ease'
              }}
            >
              <ArrowDown
                className={`w-4 h-4 transition-colors ${
                  isReady ? 'text-[#FF6B00] stroke-[2.5]' : 'text-neutral-400 stroke-[2]'
                }`}
              />
            </div>
          )}

          <span className="text-xs font-bold tracking-tight">
            {refreshSuccess
              ? 'Page Refreshed'
              : isRefreshing
              ? 'Refreshing Page...'
              : isDeepReload
              ? 'Release to Reload Full Page'
              : isReady
              ? 'Release to Refresh'
              : 'Slide Down to Refresh'}
          </span>
        </div>
      </div>

      {/* Main Content with Elastic Resistance Translation */}
      <div
        className="flex-1 flex flex-col w-full h-full"
        style={{
          transform: pullDistance > 0 ? `translateY(${pullDistance * 0.42}px)` : undefined,
          transition: isPullingRef.current ? 'none' : 'transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)'
        }}
      >
        {children}
      </div>
    </div>
  );
};

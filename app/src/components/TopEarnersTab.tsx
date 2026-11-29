import React, { useState, useMemo, useEffect } from 'react';
import { Trophy, Award, ChevronDown, Sparkles, TrendingUp } from 'lucide-react';
import { getLiveTopEarners, RankedEarner } from '../data/topEarnersData';
import { TikTokFollowButton } from './TikTokFollowButton';
import { api } from '../services/apiClient';

interface TopEarnersTabProps {
  currentUser?: {
    name?: string;
    id?: string;
    email?: string;
    marketplazaId?: string;
    isGuest?: boolean;
  } | null;
  totalEarned: number;
  currencySymbol?: string;
  theme?: 'light' | 'dark';
  isFollowingSeller?: (sellerName: string) => boolean;
  onToggleFollowSeller?: (sellerName: string, sellerId?: string) => void;
  onViewUserProfile?: (user: { id?: string; name: string; avatar?: string; marketplazaId?: string; isVerified?: boolean; sellerRole?: string }) => void;
}

const PAGE_SIZE = 50;

export const TopEarnersTab: React.FC<TopEarnersTabProps> = ({
  currentUser,
  totalEarned,
  currencySymbol = '₦',
  theme = 'light',
  isFollowingSeller,
  onToggleFollowSeller,
  onViewUserProfile
}) => {
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [backendEarners, setBackendEarners] = useState<RankedEarner[] | null>(null);

  useEffect(() => {
    api.leaderboard?.topEarners?.()
      .then((res: any) => {
        const list = res?.data?.earners || res?.data?.leaderboard || res?.data;
        if (Array.isArray(list) && list.length > 0) {
          setBackendEarners(
            list.map((row: any, idx: number) => ({
              rank: Number(row.rank || idx + 1),
              id: row.user_id || row.id || `earner_${idx}`,
              name: row.name || row.seller_name || 'Marketplaza Partner',
              marketplazaId: row.marketplaza_id || row.user_id || '',
              avatar: row.profile_pic_url || row.avatar || '',
              // Server sends total_earnings; the list renders allTimeEarnings (missing it crashed the page)
              allTimeEarnings: Number(row.total_earnings ?? row.total_earned ?? row.earnings ?? 0) || 0,
              totalEarned: Number(row.total_earnings ?? row.total_earned ?? row.earnings ?? 0) || 0,
              badge: row.badge || row.tier || 'Top Earner',
              isVerified: Boolean(row.is_verified),
            }))
          );
        }
      })
      .catch(() => {});
  }, []);

  // Live universal leaderboard computed strictly using the user's live Earnings Card cumulative earnings > ₦0
  const { 
    rankedList, 
    currentUserRank, 
    currentUserEarner, 
    isCurrentUserRanked 
  } = useMemo(() => {
    const base = getLiveTopEarners(currentUser, totalEarned);
    if (backendEarners && backendEarners.length > 0) {
      return { ...base, rankedList: backendEarners };
    }
    return base;
  }, [currentUser, totalEarned, backendEarners]);

  const visibleEarners = useMemo(() => {
    return rankedList.slice(0, visibleCount);
  }, [rankedList, visibleCount]);

  const hasMore = visibleCount < rankedList.length;

  const handleLoadMore = () => {
    setVisibleCount(prev => prev + PAGE_SIZE);
  };

  // Determine if the viewer is ranked but outside the currently loaded rankings
  const isViewerRankedOutsideVisible = 
    isCurrentUserRanked && currentUserRank !== null && currentUserRank > visibleCount;

  const isDark = theme === 'dark';

  return (
    <div 
      id="top-earners-leaderboard-container"
      className={`flex-1 flex flex-col h-full overflow-hidden select-none relative ${
        isDark ? 'bg-[#111111] text-white' : 'bg-neutral-50 text-neutral-900'
      }`}
    >
      {/* Header bar */}
      <div 
        id="top-earners-header"
        className={`px-4 py-3 border-b shrink-0 flex items-center justify-between ${
          isDark ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200/80 shadow-xs'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-500/10 flex items-center justify-center text-[#FF6B00] shrink-0">
            <Trophy className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display font-black text-sm tracking-tight leading-tight">Top Earners</h2>
            <p className={`text-[10px] ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
              Cumulative payouts
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-[9px] font-mono px-2 py-0.5 rounded font-bold tracking-wider uppercase ${
            isDark ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-100 text-neutral-600'
          }`}>
            Live
          </span>
        </div>
      </div>

      {/* Concise Milestone Ticker */}
      <div className={`px-4 py-1.5 text-[10.5px] flex items-center justify-between border-b shrink-0 ${
        isDark ? 'bg-neutral-900/80 border-neutral-800 text-neutral-300' : 'bg-neutral-100/90 border-neutral-200 text-neutral-700'
      }`}>
        <div className="flex items-center gap-1.5 min-w-0">
          <TrendingUp className="w-3.5 h-3.5 shrink-0 text-[#FF6B00]" />
          <span className="truncate text-[10.5px] font-medium">Follow top earners to track their activities</span>
        </div>
        <span className={`text-[9.5px] font-semibold shrink-0 ml-2 ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
          Payday
        </span>
      </div>

      {/* Main Scrollable Leaderboard List */}
      <div 
        id="top-earners-scroll-area"
        className="flex-1 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800/60 pb-20"
      >
        {rankedList.length === 0 ? (
          <div className="py-16 px-6 text-center flex flex-col items-center justify-center">
            <div className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-2.5 ${
              isDark ? 'bg-neutral-800 text-neutral-400' : 'bg-neutral-100 text-neutral-500'
            }`}>
              <Trophy className="w-5 h-5" />
            </div>
            <p className={`text-xs font-bold ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
              No ranked earners yet
            </p>
            <p className={`text-[11px] mt-0.5 ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
              Earn from Marketplaza to appear here.
            </p>
          </div>
        ) : (
          visibleEarners.map((earner) => {
            const isUserRow = earner.isCurrentUser;
            const isTopOne = earner.rank === 1;
            const isTopTwo = earner.rank === 2;
            const isTopThree = earner.rank === 3;
            const isFollowing = isFollowingSeller ? isFollowingSeller(earner.name) : false;

            return (
              <div
                key={earner.id}
                id={`earner-row-rank-${earner.rank}`}
                onClick={() => {
                  if (!isUserRow && onViewUserProfile) {
                    onViewUserProfile({ name: earner.name, id: earner.id });
                  }
                }}
                className={`flex items-center justify-between px-4 py-3 transition-colors ${
                  !isUserRow && onViewUserProfile ? 'cursor-pointer' : ''
                } ${
                  isUserRow
                    ? isDark
                      ? 'bg-orange-950/20 hover:bg-orange-950/30'
                      : 'bg-orange-50/70 hover:bg-orange-50'
                    : isDark
                    ? 'bg-[#141414] hover:bg-[#1a1a1a]'
                    : 'bg-white hover:bg-neutral-50/80'
                }`}
              >
                {/* Left Column: Rank + Name + Follow Action */}
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  {/* Rank Badge */}
                  <div className="w-7 shrink-0 flex items-center justify-center">
                    {isTopOne ? (
                      <span className="text-xs font-black text-amber-400">#1</span>
                    ) : isTopTwo ? (
                      <span className="text-xs font-black text-zinc-300">#2</span>
                    ) : isTopThree ? (
                      <span className="text-xs font-black text-amber-600">#3</span>
                    ) : (
                      <span className={`text-xs font-mono font-bold ${
                        isDark ? 'text-neutral-400' : 'text-neutral-500'
                      }`}>
                        #{earner.rank}
                      </span>
                    )}
                  </div>

                  {/* Earner Name & Follow */}
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`text-xs font-bold truncate max-w-[120px] sm:max-w-[200px] ${
                      isUserRow 
                        ? 'text-[#FF6B00]' 
                        : isDark ? 'text-neutral-100' : 'text-neutral-900'
                    }`}>
                      {earner.name}
                    </span>

                    {isUserRow ? (
                      <span className="shrink-0 text-[8.5px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-[#FF6B00] text-white">
                        You
                      </span>
                    ) : onToggleFollowSeller ? (
                      <div className="shrink-0 flex items-center" onClick={(e) => e.stopPropagation()}>
                        <TikTokFollowButton
                          isFollowing={isFollowing}
                          onToggleFollow={() => onToggleFollowSeller(earner.name, earner.id)}
                          theme={isDark ? 'dark' : 'light'}
                          size="sm"
                        />
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Right Column: Earnings */}
                <div className="shrink-0 text-right pl-2">
                  <span className={`font-mono font-extrabold text-xs tracking-tight ${
                    isTopOne 
                      ? 'text-amber-500' 
                      : isUserRow 
                      ? 'text-[#FF6B00]' 
                      : isDark ? 'text-neutral-200' : 'text-neutral-900'
                  }`}>
                    {currencySymbol}{Number(earner.allTimeEarnings || 0).toLocaleString()}
                  </span>
                </div>
              </div>
            );
          })
        )}

        {/* Load More Button */}
        {hasMore && (
          <div className="p-4 flex flex-col items-center justify-center">
            <button
              id="btn-load-more-top-earners"
              onClick={handleLoadMore}
              className={`w-full max-w-xs py-2.5 px-4 rounded-xl text-xs font-bold transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer shadow-xs ${
                isDark
                  ? 'bg-neutral-800 hover:bg-neutral-700 text-white border border-neutral-700'
                  : 'bg-white hover:bg-neutral-100 text-neutral-800 border border-neutral-200'
              }`}
            >
              <span>Load More</span>
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
            </button>
            <p className={`text-[10px] mt-1.5 text-center ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
              Showing {visibleCount} of {rankedList.length}
            </p>
          </div>
        )}
      </div>

      {/* Sticky Bottom Bar */}
      {/* State A: Viewer is ranked outside currently visible list */}
      {isViewerRankedOutsideVisible && currentUserRank !== null && currentUserEarner && (
        <div 
          id="top-earners-sticky-user-rank"
          className={`absolute bottom-0 left-0 right-0 z-30 px-4 py-2.5 border-t backdrop-blur-md transition-all shadow-lg flex items-center justify-between ${
            isDark 
              ? 'bg-[#181818]/95 border-orange-500/30 text-white shadow-black/60' 
              : 'bg-white/95 border-orange-500/30 text-neutral-900 shadow-neutral-900/10'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 pr-2">
            <div className="w-7 h-7 rounded-full bg-[#FF6B00]/15 text-[#FF6B00] border border-[#FF6B00]/30 flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div className="truncate">
              <div className="flex items-center gap-1.5 leading-none">
                <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-[#FF6B00]">
                  Your Rank
                </span>
                <span className={`text-xs font-mono font-black ${
                  isDark ? 'text-white' : 'text-neutral-900'
                }`}>
                  #{currentUserRank.toLocaleString()}
                </span>
              </div>
              <span className={`text-[10.5px] truncate font-medium block mt-0.5 ${
                isDark ? 'text-neutral-300' : 'text-neutral-600'
              }`}>
                {currentUserEarner.name}
              </span>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <span className="text-[8.5px] uppercase tracking-wider block font-bold text-neutral-400 leading-none">
              Earnings
            </span>
            <span className="font-mono font-black text-xs text-[#FF6B00] tracking-tight block mt-0.5">
              {currencySymbol}{totalEarned.toLocaleString()}
            </span>
          </div>
        </div>
      )}

      {/* State B: Viewer has ₦0 earnings / not ranked yet */}
      {!isCurrentUserRanked && (
        <div 
          id="top-earners-unranked-status"
          className={`absolute bottom-0 left-0 right-0 z-30 px-4 py-2.5 border-t backdrop-blur-md transition-all shadow-lg flex items-center justify-between ${
            isDark 
              ? 'bg-[#181818]/95 border-neutral-800 text-white shadow-black/60' 
              : 'bg-white/95 border-neutral-200 text-neutral-900 shadow-neutral-900/10'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 pr-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
              isDark ? 'bg-neutral-800 text-neutral-400' : 'bg-neutral-100 text-neutral-500'
            }`}>
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <div className="truncate">
              <p className="text-xs font-bold leading-tight">
                Not ranked yet
              </p>
              <p className={`text-[10px] truncate ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Start earning to join the leaderboard
              </p>
            </div>
          </div>

          <div className="shrink-0 text-right pl-2">
            <span className="text-[8.5px] uppercase tracking-wider block font-bold text-neutral-400 leading-none">
              Earnings
            </span>
            <span className={`font-mono font-bold text-xs block mt-0.5 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
              {currencySymbol}0
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

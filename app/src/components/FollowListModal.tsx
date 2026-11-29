import React, { useState, useEffect } from 'react';
import { X, Search, Store, Users, UserCheck } from 'lucide-react';
import { TikTokFollowButton } from './TikTokFollowButton';
import { GenesisShieldBadge } from './GenesisShieldBadge';

export interface FollowUserData {
  id: string;
  name: string;
  avatar: string;
  marketplazaId?: string;
  isVerified?: boolean;
  sellerRole?: 'none' | 'regular' | 'premium';
  isGenesisMember?: boolean;
  location?: string;
  followersCount?: number;
  productsCount?: number;
}

interface FollowListModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'followers' | 'following';
  userName: string;
  followers: FollowUserData[];
  following: FollowUserData[];
  followersCount?: number;
  followingCount?: number;
  followingNames: string[];
  onToggleFollow: (targetName: string, targetId?: string) => void;
  onSelectUser: (user: FollowUserData) => void;
  currentLoggedInUserName?: string;
  theme?: 'light' | 'dark';
}

export function FollowListModal({
  isOpen,
  onClose,
  initialTab = 'followers',
  userName,
  followers,
  following,
  followersCount,
  followingCount,
  followingNames,
  onToggleFollow,
  onSelectUser,
  currentLoggedInUserName,
  theme = 'light'
}: FollowListModalProps) {
  const [activeTab, setActiveTab] = useState<'followers' | 'following'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setSearchQuery('');
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const currentList = activeTab === 'followers' ? followers : following;

  const displayFollowersCount = followersCount !== undefined ? followersCount : followers.length;
  const displayFollowingCount = followingCount !== undefined ? followingCount : following.length;

  const filteredList = currentList.filter(u => 
    u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.marketplazaId && u.marketplazaId.toLowerCase().includes(searchQuery.toLowerCase())) ||
    (u.location && u.location.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none">
      <div className={`w-full max-w-md h-[560px] max-h-[85vh] rounded-3xl border flex flex-col overflow-hidden shadow-2xl transition-all duration-200 ${
        theme === 'dark' ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-slate-900'
      }`}>
        {/* Modal Header */}
        <div className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
          theme === 'dark' ? 'border-neutral-800 bg-[#141414]' : 'border-neutral-100 bg-neutral-50/50'
        }`}>
          <div>
            <h3 className="font-display font-extrabold text-sm tracking-tight truncate max-w-[260px]">
              {userName}
            </h3>
            <p className="text-[10px] text-neutral-400 font-medium">
              Community & Network
            </p>
          </div>
          <button
            onClick={onClose}
            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
              theme === 'dark' ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300' : 'bg-neutral-200 hover:bg-neutral-300 text-neutral-700'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className={`grid grid-cols-2 border-b text-xs font-bold shrink-0 ${
          theme === 'dark' ? 'border-neutral-800 bg-[#161616]' : 'border-neutral-100 bg-neutral-50'
        }`}>
          <button
            onClick={() => setActiveTab('followers')}
            className={`py-3 flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'followers'
                ? 'border-[#FF6B00] text-[#FF6B00]'
                : theme === 'dark' ? 'border-transparent text-neutral-400 hover:text-neutral-200' : 'border-transparent text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Followers ({displayFollowersCount.toLocaleString()})</span>
          </button>
          <button
            onClick={() => setActiveTab('following')}
            className={`py-3 flex items-center justify-center gap-1.5 transition-colors cursor-pointer border-b-2 ${
              activeTab === 'following'
                ? 'border-[#FF6B00] text-[#FF6B00]'
                : theme === 'dark' ? 'border-transparent text-neutral-400 hover:text-neutral-200' : 'border-transparent text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Following ({displayFollowingCount.toLocaleString()})</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className={`p-3 border-b shrink-0 ${
          theme === 'dark' ? 'border-neutral-800 bg-[#181818]' : 'border-neutral-100 bg-white'
        }`}>
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs ${
            theme === 'dark' ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-neutral-50 border-neutral-200 text-slate-900'
          }`}>
            <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${activeTab}...`}
              className="bg-transparent border-none outline-none w-full text-xs placeholder:text-neutral-400"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-neutral-400 hover:text-neutral-200">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* User List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {filteredList.length === 0 ? (
            <div className="text-center py-12 px-4 space-y-2">
              <Users className="w-8 h-8 text-neutral-400 mx-auto stroke-1" />
              <p className={`text-xs font-bold ${theme === 'dark' ? 'text-neutral-300' : 'text-neutral-700'}`}>
                {searchQuery ? 'No matching users found' : `No ${activeTab} yet`}
              </p>
              <p className="text-[10px] text-neutral-500 max-w-xs mx-auto">
                {activeTab === 'followers' 
                  ? 'When buyers or sellers follow this profile, they will appear here.' 
                  : 'Followed merchants, creators, and buyers will be listed here.'}
              </p>
            </div>
          ) : (
            filteredList.map((item) => {
              const isSelf = currentLoggedInUserName && (
                item.name.toLowerCase() === currentLoggedInUserName.toLowerCase() ||
                item.id === 'current_user'
              );
              const isFollowingItem = followingNames.some(fn => fn.toLowerCase() === item.name.toLowerCase());

              return (
                <div
                  key={item.id || item.name}
                  onClick={() => {
                    onSelectUser(item);
                  }}
                  className={`p-2.5 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-all duration-150 active:scale-[0.99] ${
                    theme === 'dark'
                      ? 'bg-[#1e1e1e] border-neutral-800 hover:border-neutral-700'
                      : 'bg-white border-neutral-200 hover:border-neutral-300 shadow-2xs'
                  }`}
                >
                  {/* Left: Avatar + Info */}
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-full overflow-hidden bg-neutral-200 shrink-0 relative">
                      <img
                        src={item.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80'}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-xs font-bold truncate leading-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                          {item.name}
                        </span>
                        <GenesisShieldBadge sellerName={item.name} isGenesisMember={item.isGenesisMember} size="xs" />
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-neutral-400 mt-0.5 font-medium">
                        {item.marketplazaId && (
                          <span className="font-mono text-neutral-500">{item.marketplazaId}</span>
                        )}
                        {item.location && (
                          <span className="truncate">• {item.location}</span>
                        )}
                        {item.productsCount !== undefined && item.productsCount > 0 && (
                          <span className="text-[#FF6B00] font-semibold">• {item.productsCount} items</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: TikTok Follow Button beside user if not self */}
                  {!isSelf && (
                    <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <TikTokFollowButton
                        isFollowing={isFollowingItem}
                        onToggleFollow={() => onToggleFollow(item.name, item.id)}
                        theme={theme}
                        size="sm"
                      />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

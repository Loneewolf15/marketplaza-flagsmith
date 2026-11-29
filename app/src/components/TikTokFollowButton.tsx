import React from 'react';
import { Plus, Check } from 'lucide-react';

interface TikTokFollowButtonProps {
  isFollowing: boolean;
  onToggleFollow: (e?: React.MouseEvent) => void;
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'xs';
  className?: string;
  disabled?: boolean;
}

export function TikTokFollowButton({
  isFollowing,
  onToggleFollow,
  theme = 'light',
  size = 'sm',
  className = '',
  disabled = false
}: TikTokFollowButtonProps) {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!disabled) {
      onToggleFollow(e);
    }
  };

  const sizeClasses = {
    xs: 'w-4.5 h-4.5 min-w-[18px]',
    sm: 'w-5.5 h-5.5 min-w-[22px]',
    md: 'w-6.5 h-6.5 min-w-[26px]'
  };

  const iconSizes = {
    xs: 'w-3 h-3',
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4'
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-label={isFollowing ? 'Unfollow' : 'Follow'}
      title={isFollowing ? 'Following (Tap to unfollow)' : 'Follow'}
      className={`rounded-full flex items-center justify-center transition-all duration-200 active:scale-85 cursor-pointer shrink-0 select-none shadow-xs ${
        sizeClasses[size]
      } ${
        isFollowing
          ? theme === 'dark'
            ? 'bg-neutral-800 text-neutral-300 border border-neutral-700 hover:bg-neutral-700 hover:text-white'
            : 'bg-neutral-150 text-neutral-700 border border-neutral-300 hover:bg-neutral-200 hover:text-black'
          : 'bg-[#FF6B00] text-white hover:bg-[#e05e00] shadow-orange-500/20'
      } ${className}`}
    >
      {isFollowing ? (
        <Check className={`${iconSizes[size]} stroke-[2.8]`} />
      ) : (
        <Plus className={`${iconSizes[size]} stroke-[2.8]`} />
      )}
    </button>
  );
}

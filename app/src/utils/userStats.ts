import { FollowUserData } from '../components/FollowListModal';

export interface UserStats {
  followersCount: number;
  followingCount: number;
  marketplazaId: string;
  location?: string;
  avatar: string;
  isVerified: boolean;
  sellerRole: 'none' | 'regular' | 'premium';
  isGenesisMember: boolean;
  responseTimeMinutes?: number;
  repeatBuyerRate?: number;
  completedOrdersCount?: number;
  disputeCount?: number;
}

// Stable deterministic 32-bit hash for strings
export function stableHash(str: string): number {
  if (!str) return 42;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

// Predefined known merchants/users for absolute realism and consistency
export const KNOWN_USER_STATS: Record<string, Partial<UserStats>> = {
  'amina couture & ankara': {
    followersCount: 1280,
    followingCount: 34,
    marketplazaId: 'MP-88219-LG',
    avatar: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'premium',
    isGenesisMember: true
  },
  'amina textiles & co.': {
    followersCount: 1280,
    followingCount: 34,
    marketplazaId: 'MP-88219-LG',
    avatar: 'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'premium',
    isGenesisMember: true
  },
  'balogun urban wear': {
    followersCount: 842,
    followingCount: 28,
    marketplazaId: 'MP-33012-BG',
    avatar: 'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'premium',
    isGenesisMember: true
  },
  'alaba tech pioneer': {
    followersCount: 1640,
    followingCount: 45,
    marketplazaId: 'MP-55902-AL',
    avatar: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'premium',
    isGenesisMember: true
  },
  'kano leather crafters': {
    followersCount: 512,
    followingCount: 19,
    marketplazaId: 'MP-12890-KN',
    avatar: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: false
  },
  'computer village tech direct': {
    followersCount: 1150,
    followingCount: 39,
    marketplazaId: 'MP-29014-IK',
    avatar: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'premium',
    isGenesisMember: true
  },
  'ariaria denim hub': {
    followersCount: 680,
    followingCount: 24,
    marketplazaId: 'MP-44120-AB',
    avatar: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: true
  },
  'peak kicks store': {
    followersCount: 920,
    followingCount: 31,
    marketplazaId: 'MP-77103-LG',
    avatar: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: false
  },
  'chidi digital hub': {
    followersCount: 430,
    followingCount: 16,
    marketplazaId: 'MP-66291-EN',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: false
  },
  'gadget shield nigeria': {
    followersCount: 780,
    followingCount: 22,
    marketplazaId: 'MP-81204-IK',
    avatar: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'premium',
    isGenesisMember: true
  },
  'onitsha kitchenware mart': {
    followersCount: 650,
    followingCount: 20,
    marketplazaId: 'MP-91023-ON',
    avatar: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: true
  },
  'abuja home appliance hub': {
    followersCount: 890,
    followingCount: 27,
    marketplazaId: 'MP-30912-AB',
    avatar: 'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'premium',
    isGenesisMember: true
  },
  'arewa grain merchants': {
    followersCount: 540,
    followingCount: 15,
    marketplazaId: 'MP-11902-KN',
    avatar: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: false
  },
  'kano grain depot': {
    followersCount: 490,
    followingCount: 14,
    marketplazaId: 'MP-22819-KN',
    avatar: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: false
  },
  'ijebu processing hub': {
    followersCount: 620,
    followingCount: 18,
    marketplazaId: 'MP-49102-OG',
    avatar: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: false
  },
  'nnewi oil processing co.': {
    followersCount: 710,
    followingCount: 21,
    marketplazaId: 'MP-67201-AN',
    avatar: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: true
  },
  'jos farmers co-op': {
    followersCount: 580,
    followingCount: 17,
    marketplazaId: 'MP-83912-PL',
    avatar: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: false
  },
  'mama chinedu fresh produce': {
    followersCount: 460,
    followingCount: 12,
    marketplazaId: 'MP-55109-MI',
    avatar: 'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=150&q=80',
    isVerified: true,
    sellerRole: 'regular',
    isGenesisMember: false
  }
};

/**
 * Returns a stable, deterministic set of statistics for any merchant or user.
 * Guarantees that follower counts and following counts never randomly mutate or fluctuate.
 */
export function getUserStats(name: string, id?: string): UserStats {
  const cleanName = (name || '').trim().toLowerCase();

  // 1. Direct match in known directory
  if (cleanName && KNOWN_USER_STATS[cleanName]) {
    const known = KNOWN_USER_STATS[cleanName];
    const seed = stableHash(cleanName);
    return {
      followersCount: known.followersCount ?? 480,
      followingCount: known.followingCount ?? 24,
      marketplazaId: known.marketplazaId ?? `MP-${(seed % 90000 + 10000)}-WA`,
      location: known.location,
      avatar: known.avatar ?? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
      isVerified: known.isVerified ?? true,
      sellerRole: known.sellerRole ?? 'regular',
      isGenesisMember: known.isGenesisMember ?? false,
      responseTimeMinutes: (seed % 35) + 15, // 15 to 50 mins fast response
      repeatBuyerRate: (seed % 19) + 28,     // 28% to 47% repeat buyers
      completedOrdersCount: (seed % 280) + 110, // 110 to 390 completed orders
      disputeCount: 0                        // 0 disputes (Dispute-Free)
    };
  }

  // 2. Deterministic generator for dynamically added or other sellers
  const seed = stableHash(cleanName || id || 'market_merchant');
  const followersCount = (seed % 850) + 180; // 180 - 1,030
  const followingCount = (seed % 30) + 14;   // 14 - 44
  const idNum = (seed % 90000) + 10000;
  const regionCodes = ['LG', 'IK', 'AB', 'KN', 'ON', 'EN', 'OG', 'WA'];
  const regionCode = regionCodes[seed % regionCodes.length];

  const avatars = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=150&q=80',
    'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=150&q=80'
  ];

  return {
    followersCount,
    followingCount,
    marketplazaId: `MP-${idNum}-${regionCode}`,
    avatar: avatars[seed % avatars.length],
    isVerified: seed % 3 !== 0,
    sellerRole: seed % 4 === 0 ? 'premium' : 'regular',
    isGenesisMember: seed % 5 === 0,
    responseTimeMinutes: (seed % 45) + 12, // 12 to 57 mins
    repeatBuyerRate: (seed % 22) + 24,     // 24% to 46% repeat buyers
    completedOrdersCount: (seed % 190) + 65, // 65 to 255 completed orders
    disputeCount: 0                        // 0 disputes
  };
}

/**
 * Helper to build a FollowUserData item from a seller/user name
 */
export function buildFollowUserData(name: string, id?: string): FollowUserData {
  const stats = getUserStats(name, id);
  return {
    id: id || `usr-${stableHash(name)}`,
    name,
    avatar: stats.avatar,
    marketplazaId: stats.marketplazaId,
    sellerRole: stats.sellerRole,
    isVerified: stats.isVerified,
    isGenesisMember: stats.isGenesisMember,
    location: stats.location,
    productsCount: (stableHash(name) % 12) + 2
  };
}

/**
 * Standard community followers list that guarantees realistic profiles
 */
export const COMMUNITY_FOLLOWERS_LIST: FollowUserData[] = [
  {
    id: 'f1',
    name: 'Chioma Adeyemi',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80',
    marketplazaId: 'MP-11029-LG',
    isVerified: true
  },
  {
    id: 'f2',
    name: 'Emeka Nwosu',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&q=80',
    marketplazaId: 'MP-88320-IK',
    sellerRole: 'regular',
    isVerified: true,
    productsCount: 4
  },
  {
    id: 'f3',
    name: 'Hauwa Bello',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=120&q=80',
    marketplazaId: 'MP-44910-KN'
  },
  {
    id: 'f4',
    name: 'Tunde Bakare',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
    marketplazaId: 'MP-90214-AB',
    sellerRole: 'premium',
    isVerified: true,
    productsCount: 12
  },
  {
    id: 'f5',
    name: 'Ngozi Okonjo',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=120&q=80',
    marketplazaId: 'MP-77215-ON'
  },
  {
    id: 'f6',
    name: 'Babajide Alao',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
    marketplazaId: 'MP-99014-AL',
    sellerRole: 'regular',
    isVerified: true,
    productsCount: 8
  }
];

/**
 * Get deterministic followers list for any profile
 */
export function getUserFollowersList(
  targetName: string, 
  isFollowing?: boolean, 
  currentLoggedInUser?: { name: string; id?: string; avatar?: string; marketplazaId?: string } | null
): FollowUserData[] {
  const seed = stableHash(targetName || 'user');
  const baseList = [...COMMUNITY_FOLLOWERS_LIST];
  
  // Deterministic shuffle
  const result: FollowUserData[] = [];
  for (let i = 0; i < baseList.length; i++) {
    const idx = (seed + i) % baseList.length;
    if (!result.some(item => item.id === baseList[idx].id)) {
      result.push(baseList[idx]);
    }
  }

  // If the logged-in user is following this profile, prepend the logged-in user
  if (isFollowing && currentLoggedInUser && currentLoggedInUser.name) {
    if (!result.some(u => u.name.toLowerCase() === currentLoggedInUser.name.toLowerCase())) {
      result.unshift({
        id: currentLoggedInUser.id || 'current_user',
        name: currentLoggedInUser.name,
        avatar: currentLoggedInUser.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80',
        marketplazaId: currentLoggedInUser.marketplazaId || 'MP-52901-WA',
        isVerified: true
      });
    }
  }

  return result;
}

/**
 * Get deterministic following list for any profile
 */
export function getUserFollowingList(
  targetName: string, 
  customFollowingNames?: string[]
): FollowUserData[] {
  if (customFollowingNames && customFollowingNames.length > 0) {
    return customFollowingNames.map((name, idx) => {
      const item = buildFollowUserData(name, `fol-${idx}-${stableHash(name)}`);
      return item;
    });
  }

  const defaultNames = [
    'Balogun Urban Wear',
    'Alaba Tech Pioneer',
    'Amina Couture & Ankara',
    'Kano Leather Crafters',
    'Ariaria Denim Hub'
  ];

  const seed = stableHash(targetName || 'user');
  const count = (seed % 3) + 3; // 3 to 5 following
  const result: FollowUserData[] = [];

  for (let i = 0; i < count; i++) {
    const name = defaultNames[(seed + i) % defaultNames.length];
    if (name.toLowerCase() !== targetName.toLowerCase() && !result.some(r => r.name === name)) {
      result.push(buildFollowUserData(name, `fl-${i}-${stableHash(name)}`));
    }
  }

  return result;
}



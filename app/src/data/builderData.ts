import { BuilderSeller, BuilderTeamMember, BuilderNotification, PartnerAccount, PartnerRankDefinition, MilestoneReward } from '../types';

export const INITIAL_BUILDER_SELLERS: BuilderSeller[] = [
  {
    id: 'bs-1',
    sellerName: 'Amina Bello',
    shopName: 'Amina Textile & Lace Co.',
    sellerType: 'Premium Seller',
    category: 'Fashion',
    location: 'Abuja',
    status: 'active',
    marketName: 'Wuse Market, Abuja',
    gmvGenerated: 2450000,
    joinedDate: '12 Jan 2026',
    itemsCount: 42,
    overrideCommissionEarned: 12250
  },
  {
    id: 'bs-2',
    sellerName: 'Emeka Nwosu',
    shopName: 'Emeka Quality Gadgets & Electronics',
    sellerType: 'Premium Seller',
    category: 'Electronics',
    location: 'Lagos',
    status: 'active',
    marketName: 'Alaba International Market, Lagos',
    gmvGenerated: 1850000,
    joinedDate: '28 Jan 2026',
    itemsCount: 38,
    overrideCommissionEarned: 9250
  },
  {
    id: 'bs-3',
    sellerName: 'Kofi Mensah',
    shopName: 'Kofi African Print Boutique',
    sellerType: 'Regular Seller',
    category: 'Fashion',
    location: 'Kumasi',
    status: 'active',
    marketName: 'Kejetia Market, Kumasi',
    gmvGenerated: 980000,
    joinedDate: '05 Feb 2026',
    itemsCount: 15,
    overrideCommissionEarned: 4900
  },
  {
    id: 'bs-4',
    sellerName: 'Sani Adamu',
    shopName: 'Sani Genuine Leather & Footwear',
    sellerType: 'Regular Seller',
    category: 'Fashion',
    location: 'Kano',
    status: 'active',
    marketName: 'Kano Central Market, Kano',
    gmvGenerated: 1220000,
    joinedDate: '14 Feb 2026',
    itemsCount: 22,
    overrideCommissionEarned: 6100
  },
  {
    id: 'bs-5',
    sellerName: 'Fatima Aliyu',
    shopName: 'Mama Buka Spice & Grain Hub',
    sellerType: 'Regular Seller',
    category: 'Grocery',
    location: 'Ibadan',
    status: 'inactive',
    marketName: 'Bodija Market, Ibadan',
    gmvGenerated: 750000,
    joinedDate: '20 Feb 2026',
    itemsCount: 18,
    overrideCommissionEarned: 3750
  },
  {
    id: 'bs-6',
    sellerName: 'Chioma Eze',
    shopName: 'Chioma Organic Beauty & Oils',
    sellerType: 'Premium Seller',
    category: 'Beauty',
    location: 'Lagos',
    status: 'active',
    marketName: 'Balogun Market, Lagos',
    gmvGenerated: 1650000,
    joinedDate: '02 Mar 2026',
    itemsCount: 29,
    overrideCommissionEarned: 8250
  },
  {
    id: 'bs-7',
    sellerName: 'Tunde Bakare',
    shopName: 'Tunde Smart Phones & Accessories',
    sellerType: 'Regular Seller',
    category: 'Phones & Accessories',
    location: 'Lagos',
    status: 'active',
    marketName: 'Computer Village, Ikeja',
    gmvGenerated: 3100000,
    joinedDate: '10 Mar 2026',
    itemsCount: 54,
    overrideCommissionEarned: 15500
  },
  {
    id: 'bs-8',
    sellerName: 'Grace Okafor',
    shopName: 'Grace Home Comfort & Living',
    sellerType: 'Premium Seller',
    category: 'Home & Living',
    location: 'Port Harcourt',
    status: 'active',
    marketName: 'Oil Mill Market, Port Harcourt',
    gmvGenerated: 1420000,
    joinedDate: '18 Mar 2026',
    itemsCount: 31,
    overrideCommissionEarned: 7100
  }
];

export const INITIAL_BUILDER_TEAM: BuilderTeamMember[] = [
  {
    id: 'bt-1',
    name: 'David Ojo',
    marketplazaId: 'MP-44120-LA',
    rank: 'Bronze Builder',
    status: 'active',
    teamSellersCount: 8,
    teamGmv: 4200000,
    joinedDate: '18 Jan 2026',
    referralOverrideEarned: 21000
  },
  {
    id: 'bt-2',
    name: 'Bisi Adebayo',
    marketplazaId: 'MP-99312-OG',
    rank: 'Bronze Builder',
    status: 'active',
    teamSellersCount: 6,
    teamGmv: 3100000,
    joinedDate: '02 Feb 2026',
    referralOverrideEarned: 15500
  },
  {
    id: 'bt-3',
    name: 'Ibrahim Hassan',
    marketplazaId: 'MP-33109-KN',
    rank: 'Bronze Builder',
    status: 'active',
    teamSellersCount: 10,
    teamGmv: 5100000,
    joinedDate: '15 Feb 2026',
    referralOverrideEarned: 25500
  },
  {
    id: 'bt-4',
    name: 'Blessing Kalu',
    marketplazaId: 'MP-77218-PH',
    rank: 'Bronze Builder',
    status: 'pending',
    teamSellersCount: 0,
    teamGmv: 0,
    joinedDate: '01 Mar 2026',
    referralOverrideEarned: 0
  }
];

export const INITIAL_BUILDER_NOTIFICATIONS: BuilderNotification[] = [
  {
    id: 'bn-1',
    title: 'Premium Seller Upgrade',
    body: 'Amina Bello upgraded to Premium Seller! Higher overriding commission rate now active on her shop orders.',
    time: '2 hours ago',
    type: 'seller',
    read: false
  },
  {
    id: 'bn-2',
    title: 'Builder Team Activation',
    body: 'David Ojo activated Growth Partner Hub status! 8 connected sellers added to your Team GMV pipeline.',
    time: '1 day ago',
    type: 'builder',
    read: false
  },
  {
    id: 'bn-3',
    title: 'Rank Progression Update',
    body: 'You have completed 65% of requirements for Silver Builder rank. Onboard 3 more sellers to rank up!',
    time: '2 days ago',
    type: 'rank',
    read: true
  },
  {
    id: 'bn-4',
    title: 'Builder Commissions Credited',
    body: '₦12,250 commissions credited from direct seller sales in Balogun & Wuse markets.',
    time: '4 days ago',
    type: 'earnings',
    read: true
  }
];

export const RANK_TIERS: PartnerRankDefinition[] = [
  {
    tier: 1,
    rank: 'Bronze Partner',
    badge: 'Tier 1',
    targetGmv: 20000000, // 20M GMV (Initial Base Rank)
    targetSellers: 5,
    targetBuilders: 1,
    targetPersonalGmv: 5000000,
    targetTeamGmv: 15000000,
    overridePercent: '0.5%',
    commissionPercent: '0.5%',
    milestoneReward: 'Official Partner Starter Kit & ₦25,000 Activation Bonus',
    rewardValue: '₦25,000 + Welcome Kit',
    cashIncentive: 25000,
    perks: ['0.5% Overriding GMV Commission', 'Official Partner Workspace', 'Seller Network Tracking', 'Milestone Activation Grant']
  },
  {
    tier: 2,
    rank: 'Silver Partner',
    badge: 'Tier 2',
    targetGmv: 60000000, // 60M GMV (20M * 3)
    targetSellers: 15,
    targetBuilders: 5,
    targetPersonalGmv: 15000000,
    targetTeamGmv: 45000000,
    overridePercent: '0.5%',
    commissionPercent: '0.5%',
    milestoneReward: '4G Business Tablet / Smartphone + ₦100,000 Growth Milestone Grant',
    rewardValue: '₦100,000 + 4G Smart Device',
    cashIncentive: 100000,
    perks: ['0.5% Overriding GMV Commission', 'Priority Merchant Support', 'Quarterly Growth Bonus Pool', 'Sub-Partner Team Overrides']
  },
  {
    tier: 3,
    rank: 'Gold Master',
    badge: 'Tier 3',
    targetGmv: 180000000, // 180M GMV (60M * 3)
    targetSellers: 35,
    targetBuilders: 12,
    targetPersonalGmv: 45000000,
    targetTeamGmv: 135000000,
    overridePercent: '0.5%',
    commissionPercent: '0.5%',
    milestoneReward: 'Apple MacBook Air / Core i7 Workstation + ₦350,000 Regional Expansion Grant',
    rewardValue: '₦350,000 + MacBook / Laptop',
    cashIncentive: 350000,
    perks: ['0.5% Overriding GMV Commission', 'Dedicated Account Manager', 'Marketplaza Partner Council Seat', 'Regional Seller Onboarding Rights']
  },
  {
    tier: 4,
    rank: 'Platinum Director',
    badge: 'Tier 4',
    targetGmv: 540000000, // 540M GMV (180M * 3)
    targetSellers: 60,
    targetBuilders: 20,
    targetPersonalGmv: 135000000,
    targetTeamGmv: 405000000,
    overridePercent: '0.5%',
    commissionPercent: '0.5%',
    milestoneReward: 'All-Expense Paid Executive Leadership Retreat + ₦1,000,000 Milestone Bonus',
    rewardValue: '₦1,000,000 + 5-Star VIP Retreat',
    cashIncentive: 1000000,
    perks: ['0.5% Overriding GMV Commission', 'VIP Executive Concierge', 'State-Level Exclusive Expansion', 'Bi-Annual Leadership Summit Access']
  },
  {
    tier: 5,
    rank: 'Diamond Executive',
    badge: 'Tier 5',
    targetGmv: 1620000000, // 1.62B GMV (540M * 3)
    targetSellers: 100,
    targetBuilders: 35,
    targetPersonalGmv: 405000000,
    targetTeamGmv: 1215000000,
    overridePercent: '0.5%',
    commissionPercent: '0.5%',
    milestoneReward: 'Brand New SUV / Car Incentive + VIP Marketplaza Ambassador Plaque',
    rewardValue: 'Brand New Car Incentive (₦22,000,000)',
    cashIncentive: 22000000,
    perks: ['0.5% Overriding GMV Commission', 'Automobile Grant Allocation', 'Regional Franchise Rights', 'Special Board Advisory Seat']
  },
  {
    tier: 6,
    rank: 'Crown Ambassador',
    badge: 'Tier 6',
    targetGmv: 4860000000, // 4.86B GMV (1.62B * 3)
    targetSellers: 175,
    targetBuilders: 60,
    targetPersonalGmv: 1215000000,
    targetTeamGmv: 3645000000,
    overridePercent: '0.5%',
    commissionPercent: '0.5%',
    milestoneReward: 'Regional Hub Office Setup Fund (₦10,000,000) + International Trade Summit VIP',
    rewardValue: '₦10,000,000 Office Fund + Global Summit',
    cashIncentive: 10000000,
    perks: ['0.5% Overriding GMV Commission', 'Physical Hub Sponsorship', 'Global Trade Delegation Access', 'Continental Growth Dividend']
  },
  {
    tier: 7,
    rank: 'Grand Council Chairman',
    badge: 'Apex',
    targetGmv: 14580000000, // 14.58B GMV (4.86B * 3)
    targetSellers: 300,
    targetBuilders: 100,
    targetPersonalGmv: 3645000000,
    targetTeamGmv: 10935000000,
    overridePercent: '0.5%',
    commissionPercent: '0.5%',
    milestoneReward: 'Marketplaza Equity Shares & Profit-Share Allocation + Property Endowment (₦35,000,000)',
    rewardValue: 'Equity Allocation + ₦35,000,000 Endowment',
    cashIncentive: 35000000,
    perks: ['0.5% Overriding GMV Commission', 'Lifetime Executive Equity Stake', 'National Governance Council', 'Generational Profit-Share Pool']
  }
];

export function getRewardCashIncentive(reward: { rankTier: number; cashAmount?: number; rewardValue?: string; rewardTitle?: string }): number {
  if (reward.cashAmount && typeof reward.cashAmount === 'number' && reward.cashAmount > 0) {
    return reward.cashAmount;
  }
  const tier = reward.rankTier;
  switch (tier) {
    case 1: return 25000;
    case 2: return 100000;
    case 3: return 350000;
    case 4: return 1000000;
    case 5: return 22000000;
    case 6: return 10000000;
    case 7: return 35000000;
    default: return 0;
  }
}

export function formatCompactGmv(amount: number, symbol: string = '₦'): string {
  if (amount >= 1_000_000_000) {
    const b = amount / 1_000_000_000;
    return `${symbol}${b % 1 === 0 ? b.toFixed(0) : b.toFixed(2).replace(/0$/, '')}B`;
  }
  if (amount >= 1_000_000) {
    const m = amount / 1_000_000;
    return `${symbol}${m % 1 === 0 ? m.toFixed(0) : m.toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `${symbol}${(amount / 1_000).toFixed(0)}k`;
  }
  return `${symbol}${amount.toLocaleString()}`;
}

export function getPartnerRankByGmv(gmv: number, tiers: PartnerRankDefinition[] = RANK_TIERS) {
  let achievedIndex = -1;
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (gmv >= tiers[i].targetGmv) {
      achievedIndex = i;
      break;
    }
  }

  const isBelowFirst = achievedIndex === -1;
  const currentTier = isBelowFirst ? tiers[0] : tiers[achievedIndex];
  const nextTier = isBelowFirst ? tiers[0] : (achievedIndex < tiers.length - 1 ? tiers[achievedIndex + 1] : null);

  let progressPercent = 100;
  let remainingGmv = 0;

  if (isBelowFirst) {
    progressPercent = Math.min(100, Math.max(0, (gmv / tiers[0].targetGmv) * 100));
    remainingGmv = Math.max(0, tiers[0].targetGmv - gmv);
  } else if (nextTier) {
    const range = nextTier.targetGmv - currentTier.targetGmv;
    const gained = gmv - currentTier.targetGmv;
    progressPercent = Math.min(100, Math.max(0, (gained / range) * 100));
    remainingGmv = Math.max(0, nextTier.targetGmv - gmv);
  }

  return {
    tier: isBelowFirst ? 1 : currentTier.tier,
    currentRankTier: isBelowFirst ? 1 : currentTier.tier,
    currentRankName: isBelowFirst ? `${currentTier.rank} (In Progress)` : currentTier.rank,
    badge: currentTier.badge,
    currentTier,
    nextTier,
    progressPercent: Math.round(progressPercent),
    remainingGmv,
    isTopTier: !nextTier
  };
}

export const INITIAL_PARTNERS: PartnerAccount[] = [
  {
    id: 'pt-1',
    name: 'David Ojo',
    email: 'david.ojo@marketplaza.org',
    phone: '+234 803 441 2001',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
    marketplazaId: 'MP-44120-LA',
    region: 'Lagos & South-West',
    status: 'active',
    joinedDate: 'Jan 18, 2026',
    currentRankTier: 3,
    currentRankName: 'Gold Master',
    directSellersCount: 38,
    subPartnersCount: 14,
    personalGmv: 48000000,
    teamGmv: 145000000,
    totalCommissionsEarned: 965000,
    pendingCommissions: 42500,
    progressToNextRank: 36, // progress to Platinum Director (540M GMV)
    milestoneRewards: [
      {
        id: 'mr-1-1',
        rankTier: 1,
        rankName: 'Bronze Partner',
        rewardTitle: 'Official Partner Starter Kit & ₦25,000 Activation Bonus',
        rewardValue: '₦25,000 + Welcome Kit',
        cashAmount: 25000,
        description: 'Physical onboarding kit, banner, NFC badges and activation cash bonus.',
        category: 'kit',
        status: 'awarded',
        creditedToPayday: true,
        awardedDate: 'Jan 28, 2026',
        awardedBy: 'Admin (System)'
      },
      {
        id: 'mr-1-2',
        rankTier: 2,
        rankName: 'Silver Partner',
        rewardTitle: '4G Business Tablet / Smartphone + ₦100,000 Growth Milestone Grant',
        rewardValue: '₦100,000 + 4G Smart Device',
        cashAmount: 100000,
        description: 'Samsung Galaxy Tab A9 + ₦100,000 cash grant transferred to Escrow Wallet.',
        category: 'gadget',
        status: 'awarded',
        creditedToPayday: true,
        awardedDate: 'Feb 15, 2026',
        awardedBy: 'Admin (Emeka)'
      },
      {
        id: 'mr-1-3',
        rankTier: 3,
        rankName: 'Gold Master',
        rewardTitle: 'Apple MacBook Air / Core i7 Workstation + ₦350,000 Regional Expansion Grant',
        rewardValue: '₦350,000 + MacBook / Laptop',
        cashAmount: 350000,
        description: 'Apple MacBook Air M2 13-inch and ₦350,000 expansion logistics disbursement.',
        category: 'tech',
        status: 'qualified',
        notes: 'Target completed! Total network GMV (₦193M / ₦180M Gold threshold) achieved. Awaiting admin approval to disburse ₦350,000 to Earning Card for Payday.'
      },
      {
        id: 'mr-1-4',
        rankTier: 4,
        rankName: 'Platinum Director',
        rewardTitle: 'All-Expense Paid Executive Leadership Retreat + ₦1,000,000 Milestone Bonus',
        rewardValue: '₦1,000,000 + VIP Retreat',
        cashAmount: 1000000,
        description: '5-star executive retreat for 2 in Zanzibar + ₦1,000,000 performance milestone credit.',
        category: 'retreat',
        status: 'in_progress'
      },
      {
        id: 'mr-1-5',
        rankTier: 5,
        rankName: 'Diamond Executive',
        rewardTitle: 'Brand New SUV / Car Incentive + VIP Marketplaza Ambassador Plaque',
        rewardValue: 'Brand New Car Incentive (₦22,000,000)',
        cashAmount: 22000000,
        description: 'Zero-mileage crossover SUV vehicle handover with official car title papers.',
        category: 'car',
        status: 'locked'
      },
      {
        id: 'mr-1-6',
        rankTier: 6,
        rankName: 'Crown Ambassador',
        rewardTitle: 'Regional Hub Office Setup Fund (₦10,000,000) + International Trade Summit VIP',
        rewardValue: '₦10,000,000 Office Fund + Global Summit',
        cashAmount: 10000000,
        description: 'Complete physical hub setup in commercial district plus return flight to GITEX.',
        category: 'office',
        status: 'locked'
      },
      {
        id: 'mr-1-7',
        rankTier: 7,
        rankName: 'Grand Council Chairman',
        rewardTitle: 'Marketplaza Equity Shares & Profit-Share Allocation + Property Endowment (₦35,000,000)',
        rewardValue: 'Equity Allocation + ₦35,000,000 Endowment',
        cashAmount: 35000000,
        description: '0.25% class-A equity ownership certificate and residential parcel endowment.',
        category: 'equity',
        status: 'locked'
      }
    ]
  },
  {
    id: 'pt-2',
    name: 'Bisi Adebayo',
    email: 'bisi.adebayo@marketplaza.org',
    phone: '+234 802 993 1204',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
    marketplazaId: 'MP-99312-OG',
    region: 'Ogun & Ibadan Axis',
    status: 'active',
    joinedDate: 'Feb 02, 2026',
    currentRankTier: 2,
    currentRankName: 'Silver Partner',
    directSellersCount: 19,
    subPartnersCount: 7,
    personalGmv: 18500000,
    teamGmv: 46500000,
    totalCommissionsEarned: 325000,
    pendingCommissions: 18200,
    progressToNextRank: 36, // progress to Gold Master (180M GMV)
    milestoneRewards: [
      {
        id: 'mr-2-1',
        rankTier: 1,
        rankName: 'Bronze Partner',
        rewardTitle: 'Official Partner Starter Kit & ₦25,000 Activation Bonus',
        rewardValue: '₦25,000 + Welcome Kit',
        description: 'Physical onboarding kit, banner, NFC badges and activation cash bonus.',
        category: 'kit',
        status: 'awarded',
        awardedDate: 'Feb 08, 2026',
        awardedBy: 'Admin (System)'
      },
      {
        id: 'mr-2-2',
        rankTier: 2,
        rankName: 'Silver Partner',
        rewardTitle: '4G Business Tablet / Smartphone + ₦100,000 Growth Milestone Grant',
        rewardValue: '₦100,000 + 4G Smart Device',
        description: 'Samsung Galaxy Tab A9 + ₦100,000 cash grant transferred to Escrow Wallet.',
        category: 'gadget',
        status: 'qualified',
        notes: 'Target completed! Total network GMV (₦65M / ₦60M Silver threshold) fulfilled. Ready for disbursement.'
      },
      {
        id: 'mr-2-3',
        rankTier: 3,
        rankName: 'Gold Master',
        rewardTitle: 'Apple MacBook Air / Core i7 Workstation + ₦350,000 Regional Expansion Grant',
        rewardValue: '₦350,000 + MacBook / Laptop',
        description: 'Apple MacBook Air M2 13-inch and ₦350,000 expansion logistics disbursement.',
        category: 'tech',
        status: 'in_progress'
      },
      {
        id: 'mr-2-4',
        rankTier: 4,
        rankName: 'Platinum Director',
        rewardTitle: 'All-Expense Paid Executive Leadership Retreat + ₦1,000,000 Milestone Bonus',
        rewardValue: '₦1,000,000 + VIP Retreat',
        description: '5-star executive retreat for 2 in Zanzibar + ₦1,000,000 performance milestone credit.',
        category: 'retreat',
        status: 'locked'
      },
      {
        id: 'mr-2-5',
        rankTier: 5,
        rankName: 'Diamond Executive',
        rewardTitle: 'Brand New SUV / Car Incentive + VIP Marketplaza Ambassador Plaque',
        rewardValue: 'Brand New Car Incentive (₦22,000,000)',
        description: 'Zero-mileage crossover SUV vehicle handover with official car title papers.',
        category: 'car',
        status: 'locked'
      },
      {
        id: 'mr-2-6',
        rankTier: 6,
        rankName: 'Crown Ambassador',
        rewardTitle: 'Regional Hub Office Setup Fund (₦10,000,000) + International Trade Summit VIP',
        rewardValue: '₦10,000,000 Office Fund + Global Summit',
        description: 'Complete physical hub setup in commercial district plus return flight to GITEX.',
        category: 'office',
        status: 'locked'
      },
      {
        id: 'mr-2-7',
        rankTier: 7,
        rankName: 'Grand Council Chairman',
        rewardTitle: 'Marketplaza Equity Shares & Profit-Share Allocation + Property Endowment (₦35,000,000)',
        rewardValue: 'Equity Allocation + ₦35,000,000 Endowment',
        description: '0.25% class-A equity ownership certificate and residential parcel endowment.',
        category: 'equity',
        status: 'locked'
      }
    ]
  },
  {
    id: 'pt-3',
    name: 'Ibrahim Hassan',
    email: 'ibrahim.h@marketplaza.org',
    phone: '+234 813 331 0922',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
    marketplazaId: 'MP-33109-KN',
    region: 'Kano & Northern Hub',
    status: 'active',
    joinedDate: 'Feb 15, 2026',
    currentRankTier: 4,
    currentRankName: 'Platinum Director',
    directSellersCount: 68,
    subPartnersCount: 23,
    personalGmv: 145000000,
    teamGmv: 435000000,
    totalCommissionsEarned: 2900000,
    pendingCommissions: 78400,
    progressToNextRank: 36, // progress to Diamond Executive (1.62B GMV)
    milestoneRewards: [
      {
        id: 'mr-3-1',
        rankTier: 1,
        rankName: 'Bronze Partner',
        rewardTitle: 'Official Partner Starter Kit & ₦25,000 Activation Bonus',
        rewardValue: '₦25,000 + Welcome Kit',
        description: 'Physical onboarding kit, banner, NFC badges and activation cash bonus.',
        category: 'kit',
        status: 'awarded',
        awardedDate: 'Feb 20, 2026',
        awardedBy: 'Admin (System)'
      },
      {
        id: 'mr-3-2',
        rankTier: 2,
        rankName: 'Silver Partner',
        rewardTitle: '4G Business Tablet / Smartphone + ₦100,000 Growth Milestone Grant',
        rewardValue: '₦100,000 + 4G Smart Device',
        description: 'Samsung Galaxy Tab A9 + ₦100,000 cash grant transferred to Escrow Wallet.',
        category: 'gadget',
        status: 'awarded',
        awardedDate: 'Mar 08, 2026',
        awardedBy: 'Admin (Executive)'
      },
      {
        id: 'mr-3-3',
        rankTier: 3,
        rankName: 'Gold Master',
        rewardTitle: 'Apple MacBook Air / Core i7 Workstation + ₦350,000 Regional Expansion Grant',
        rewardValue: '₦350,000 + MacBook / Laptop',
        description: 'Apple MacBook Air M2 13-inch and ₦350,000 expansion logistics disbursement.',
        category: 'tech',
        status: 'awarded',
        awardedDate: 'Apr 02, 2026',
        awardedBy: 'Admin (Executive)'
      },
      {
        id: 'mr-3-4',
        rankTier: 4,
        rankName: 'Platinum Director',
        rewardTitle: 'All-Expense Paid Executive Leadership Retreat + ₦1,000,000 Milestone Bonus',
        rewardValue: '₦1,000,000 + VIP Retreat',
        description: '5-star executive retreat for 2 in Zanzibar + ₦1,000,000 performance milestone credit.',
        category: 'retreat',
        status: 'awarded',
        awardedDate: 'May 12, 2026',
        awardedBy: 'Marketplaza Board'
      },
      {
        id: 'mr-3-5',
        rankTier: 5,
        rankName: 'Diamond Executive',
        rewardTitle: 'Brand New SUV / Car Incentive + VIP Marketplaza Ambassador Plaque',
        rewardValue: 'Brand New Car Incentive (₦22,000,000)',
        description: 'Zero-mileage crossover SUV vehicle handover with official car title papers.',
        category: 'car',
        status: 'in_progress',
        notes: 'Currently on track for Diamond Executive (Total network GMV: ₦580M / ₦1.62B required).'
      },
      {
        id: 'mr-3-6',
        rankTier: 6,
        rankName: 'Crown Ambassador',
        rewardTitle: 'Regional Hub Office Setup Fund (₦10,000,000) + International Trade Summit VIP',
        rewardValue: '₦10,000,000 Office Fund + Global Summit',
        description: 'Complete physical hub setup in commercial district plus return flight to GITEX.',
        category: 'office',
        status: 'locked'
      },
      {
        id: 'mr-3-7',
        rankTier: 7,
        rankName: 'Grand Council Chairman',
        rewardTitle: 'Marketplaza Equity Shares & Profit-Share Allocation + Property Endowment (₦35,000,000)',
        rewardValue: 'Equity Allocation + ₦35,000,000 Endowment',
        description: '0.25% class-A equity ownership certificate and residential parcel endowment.',
        category: 'equity',
        status: 'locked'
      }
    ]
  },
  {
    id: 'pt-4',
    name: 'Fatima Al-Mansur',
    email: 'fatima.almansur@marketplaza.org',
    phone: '+234 809 883 0199',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
    marketplazaId: 'MP-88301-ABJ',
    region: 'Abuja & Federal Capital',
    status: 'active',
    joinedDate: 'Jan 10, 2026',
    currentRankTier: 5,
    currentRankName: 'Diamond Executive',
    directSellersCount: 106,
    subPartnersCount: 39,
    personalGmv: 420000000,
    teamGmv: 1260000000,
    totalCommissionsEarned: 8400000,
    pendingCommissions: 145000,
    progressToNextRank: 35, // progress to Crown Ambassador (4.86B GMV)
    milestoneRewards: [
      {
        id: 'mr-4-1',
        rankTier: 1,
        rankName: 'Bronze Partner',
        rewardTitle: 'Official Partner Starter Kit & ₦25,000 Activation Bonus',
        rewardValue: '₦25,000 + Welcome Kit',
        description: 'Physical onboarding kit, banner, NFC badges and activation cash bonus.',
        category: 'kit',
        status: 'awarded',
        awardedDate: 'Jan 16, 2026',
        awardedBy: 'Admin (System)'
      },
      {
        id: 'mr-4-2',
        rankTier: 2,
        rankName: 'Silver Partner',
        rewardTitle: '4G Business Tablet / Smartphone + ₦100,000 Growth Milestone Grant',
        rewardValue: '₦100,000 + 4G Smart Device',
        description: 'Samsung Galaxy Tab A9 + ₦100,000 cash grant transferred to Escrow Wallet.',
        category: 'gadget',
        status: 'awarded',
        awardedDate: 'Feb 01, 2026',
        awardedBy: 'Admin (System)'
      },
      {
        id: 'mr-4-3',
        rankTier: 3,
        rankName: 'Gold Master',
        rewardTitle: 'Apple MacBook Air / Core i7 Workstation + ₦350,000 Regional Expansion Grant',
        rewardValue: '₦350,000 + MacBook / Laptop',
        description: 'Apple MacBook Air M2 13-inch and ₦350,000 expansion logistics disbursement.',
        category: 'tech',
        status: 'awarded',
        awardedDate: 'Mar 10, 2026',
        awardedBy: 'Admin (Executive)'
      },
      {
        id: 'mr-4-4',
        rankTier: 4,
        rankName: 'Platinum Director',
        rewardTitle: 'All-Expense Paid Executive Leadership Retreat + ₦1,000,000 Milestone Bonus',
        rewardValue: '₦1,000,000 + VIP Retreat',
        description: '5-star executive retreat for 2 in Zanzibar + ₦1,000,000 performance milestone credit.',
        category: 'retreat',
        status: 'awarded',
        awardedDate: 'Apr 25, 2026',
        awardedBy: 'Marketplaza Board'
      },
      {
        id: 'mr-4-5',
        rankTier: 5,
        rankName: 'Diamond Executive',
        rewardTitle: 'Brand New SUV / Car Incentive + VIP Marketplaza Ambassador Plaque',
        rewardValue: 'Brand New Car Incentive (₦22,000,000)',
        description: 'Zero-mileage crossover SUV vehicle handover with official car title papers.',
        category: 'car',
        status: 'qualified',
        notes: 'QUALIFIED FOR CAR REWARD! Total network GMV achieved ₦1.68B (exceeded ₦1.62B Diamond Executive requirement). Action required: Admin approval & vehicle dispatch schedule.'
      },
      {
        id: 'mr-4-6',
        rankTier: 6,
        rankName: 'Crown Ambassador',
        rewardTitle: 'Regional Hub Office Setup Fund (₦10,000,000) + International Trade Summit VIP',
        rewardValue: '₦10,000,000 Office Fund + Global Summit',
        description: 'Complete physical hub setup in commercial district plus return flight to GITEX.',
        category: 'office',
        status: 'in_progress'
      },
      {
        id: 'mr-4-7',
        rankTier: 7,
        rankName: 'Grand Council Chairman',
        rewardTitle: 'Marketplaza Equity Shares & Profit-Share Allocation + Property Endowment (₦35,000,000)',
        rewardValue: 'Equity Allocation + ₦35,000,000 Endowment',
        description: '0.25% class-A equity ownership certificate and residential parcel endowment.',
        category: 'equity',
        status: 'locked'
      }
    ]
  },
  {
    id: 'pt-5',
    name: 'Chief Emmanuel Chukwuma',
    email: 'e.chukwuma@marketplaza.org',
    phone: '+234 803 118 0211',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80',
    marketplazaId: 'MP-11802-AN',
    region: 'Onitsha & South-East',
    status: 'active',
    joinedDate: 'Jan 05, 2026',
    currentRankTier: 6,
    currentRankName: 'Crown Ambassador',
    directSellersCount: 184,
    subPartnersCount: 66,
    personalGmv: 1300000000,
    teamGmv: 3700000000,
    totalCommissionsEarned: 25000000,
    pendingCommissions: 285000,
    progressToNextRank: 34, // progress to Grand Council Chairman (14.58B GMV)
    milestoneRewards: [
      {
        id: 'mr-5-1',
        rankTier: 1,
        rankName: 'Bronze Partner',
        rewardTitle: 'Official Partner Starter Kit & ₦25,000 Activation Bonus',
        rewardValue: '₦25,000 + Welcome Kit',
        description: 'Physical onboarding kit, banner, NFC badges and activation cash bonus.',
        category: 'kit',
        status: 'awarded',
        awardedDate: 'Jan 12, 2026',
        awardedBy: 'Admin (System)'
      },
      {
        id: 'mr-5-2',
        rankTier: 2,
        rankName: 'Silver Partner',
        rewardTitle: '4G Business Tablet / Smartphone + ₦100,000 Growth Milestone Grant',
        rewardValue: '₦100,000 + 4G Smart Device',
        description: 'Samsung Galaxy Tab A9 + ₦100,000 cash grant transferred to Escrow Wallet.',
        category: 'gadget',
        status: 'awarded',
        awardedDate: 'Jan 28, 2026',
        awardedBy: 'Admin (System)'
      },
      {
        id: 'mr-5-3',
        rankTier: 3,
        rankName: 'Gold Master',
        rewardTitle: 'Apple MacBook Air / Core i7 Workstation + ₦350,000 Regional Expansion Grant',
        rewardValue: '₦350,000 + MacBook / Laptop',
        description: 'Apple MacBook Air M2 13-inch and ₦350,000 expansion logistics disbursement.',
        category: 'tech',
        status: 'awarded',
        awardedDate: 'Feb 22, 2026',
        awardedBy: 'Admin (Executive)'
      },
      {
        id: 'mr-5-4',
        rankTier: 4,
        rankName: 'Platinum Director',
        rewardTitle: 'All-Expense Paid Executive Leadership Retreat + ₦1,000,000 Milestone Bonus',
        rewardValue: '₦1,000,000 + VIP Retreat',
        description: '5-star executive retreat for 2 in Zanzibar + ₦1,000,000 performance milestone credit.',
        category: 'retreat',
        status: 'awarded',
        awardedDate: 'Mar 30, 2026',
        awardedBy: 'Marketplaza Board'
      },
      {
        id: 'mr-5-5',
        rankTier: 5,
        rankName: 'Diamond Executive',
        rewardTitle: 'Brand New SUV / Car Incentive + VIP Marketplaza Ambassador Plaque',
        rewardValue: 'Brand New Car Incentive (₦22,000,000)',
        description: 'Zero-mileage crossover SUV vehicle handover with official car title papers.',
        category: 'car',
        status: 'awarded',
        awardedDate: 'May 05, 2026',
        awardedBy: 'Marketplaza Board of Directors'
      },
      {
        id: 'mr-5-6',
        rankTier: 6,
        rankName: 'Crown Ambassador',
        rewardTitle: 'Regional Hub Office Setup Fund (₦10,000,000) + International Trade Summit VIP',
        rewardValue: '₦10,000,000 Office Fund + Global Summit',
        description: 'Complete physical hub setup in commercial district plus return flight to GITEX.',
        category: 'office',
        status: 'qualified',
        notes: 'QUALIFIED FOR CROWN HUB GRANT! Total network GMV achieved ₦5.0B (exceeded ₦4.86B Crown Ambassador requirement). Awaiting admin approval to release ₦10,000,000 hub setup fund.'
      },
      {
        id: 'mr-5-7',
        rankTier: 7,
        rankName: 'Grand Council Chairman',
        rewardTitle: 'Marketplaza Equity Shares & Profit-Share Allocation + Property Endowment (₦35,000,000)',
        rewardValue: 'Equity Allocation + ₦35,000,000 Endowment',
        description: '0.25% class-A equity ownership certificate and residential parcel endowment.',
        category: 'equity',
        status: 'in_progress',
        notes: 'On track for Rank 7 Grand Council Chairman (Total network GMV: ₦5.0B / ₦14.58B).'
      }
    ]
  },
  {
    id: 'pt-6',
    name: 'Blessing Kalu',
    email: 'blessing.k@marketplaza.org',
    phone: '+234 807 721 8901',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    marketplazaId: 'MP-77218-PH',
    region: 'Port Harcourt & Niger Delta',
    status: 'active',
    joinedDate: 'Mar 01, 2026',
    currentRankTier: 1,
    currentRankName: 'Bronze Partner',
    directSellersCount: 8,
    subPartnersCount: 2,
    personalGmv: 1650000,
    teamGmv: 2950000,
    totalCommissionsEarned: 14750,
    pendingCommissions: 6800,
    progressToNextRank: 38, // progress to Silver Partner
    milestoneRewards: [
      {
        id: 'mr-6-1',
        rankTier: 1,
        rankName: 'Bronze Partner',
        rewardTitle: 'Official Partner Starter Kit & ₦25,000 Activation Bonus',
        rewardValue: '₦25,000 + Welcome Kit',
        description: 'Physical onboarding kit, banner, NFC badges and activation cash bonus.',
        category: 'kit',
        status: 'qualified',
        notes: 'Target completed! 8/5 Direct Sellers & ₦2.95M/₦2M Team GMV. Ready for admin activation bonus approval.'
      },
      {
        id: 'mr-6-2',
        rankTier: 2,
        rankName: 'Silver Partner',
        rewardTitle: '4G Business Tablet / Smartphone + ₦100,000 Growth Milestone Grant',
        rewardValue: '₦100,000 + 4G Smart Device',
        description: 'Samsung Galaxy Tab A9 + ₦100,000 cash grant transferred to Escrow Wallet.',
        category: 'gadget',
        status: 'in_progress'
      },
      {
        id: 'mr-6-3',
        rankTier: 3,
        rankName: 'Gold Master',
        rewardTitle: 'Apple MacBook Air / Core i7 Workstation + ₦350,000 Regional Expansion Grant',
        rewardValue: '₦350,000 + MacBook / Laptop',
        description: 'Apple MacBook Air M2 13-inch and ₦350,000 expansion logistics disbursement.',
        category: 'tech',
        status: 'locked'
      },
      {
        id: 'mr-6-4',
        rankTier: 4,
        rankName: 'Platinum Director',
        rewardTitle: 'All-Expense Paid Executive Leadership Retreat + ₦1,000,000 Milestone Bonus',
        rewardValue: '₦1,000,000 + VIP Retreat',
        description: '5-star executive retreat for 2 in Zanzibar + ₦1,000,000 performance milestone credit.',
        category: 'retreat',
        status: 'locked'
      },
      {
        id: 'mr-6-5',
        rankTier: 5,
        rankName: 'Diamond Executive',
        rewardTitle: 'Brand New SUV / Car Incentive + VIP Marketplaza Ambassador Plaque',
        rewardValue: 'Brand New Car Incentive (₦22,000,000)',
        description: 'Zero-mileage crossover SUV vehicle handover with official car title papers.',
        category: 'car',
        status: 'locked'
      },
      {
        id: 'mr-6-6',
        rankTier: 6,
        rankName: 'Crown Ambassador',
        rewardTitle: 'Regional Hub Office Setup Fund (₦10,000,000) + International Trade Summit VIP',
        rewardValue: '₦10,000,000 Office Fund + Global Summit',
        description: 'Complete physical hub setup in commercial district plus return flight to GITEX.',
        category: 'office',
        status: 'locked'
      },
      {
        id: 'mr-6-7',
        rankTier: 7,
        rankName: 'Grand Council Chairman',
        rewardTitle: 'Marketplaza Equity Shares & Profit-Share Allocation + Property Endowment (₦35,000,000)',
        rewardValue: 'Equity Allocation + ₦35,000,000 Endowment',
        description: '0.25% class-A equity ownership certificate and residential parcel endowment.',
        category: 'equity',
        status: 'locked'
      }
    ]
  },
  {
    id: 'pt-7',
    name: 'Kofi Mensah-Addo',
    email: 'kofi.m@marketplaza.gh',
    phone: '+233 24 552 0918',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&q=80',
    marketplazaId: 'MP-55209-GH',
    region: 'Ghana (Kumasi & Accra)',
    status: 'active',
    joinedDate: 'Jan 22, 2026',
    currentRankTier: 2,
    currentRankName: 'Silver Partner',
    directSellersCount: 22,
    subPartnersCount: 8,
    personalGmv: 8100000,
    teamGmv: 23800000,
    totalCommissionsEarned: 119000,
    pendingCommissions: 24500,
    progressToNextRank: 52, // progress to Gold Master
    milestoneRewards: [
      {
        id: 'mr-7-1',
        rankTier: 1,
        rankName: 'Bronze Partner',
        rewardTitle: 'Official Partner Starter Kit & ₦25,000 Activation Bonus',
        rewardValue: '₦25,000 + Welcome Kit',
        description: 'Physical onboarding kit, banner, NFC badges and activation cash bonus.',
        category: 'kit',
        status: 'awarded',
        awardedDate: 'Feb 04, 2026',
        awardedBy: 'Admin (System)'
      },
      {
        id: 'mr-7-2',
        rankTier: 2,
        rankName: 'Silver Partner',
        rewardTitle: '4G Business Tablet / Smartphone + ₦100,000 Growth Milestone Grant',
        rewardValue: '₦100,000 + 4G Smart Device',
        description: 'Samsung Galaxy Tab A9 + ₦100,000 cash grant transferred to Escrow Wallet.',
        category: 'gadget',
        status: 'awarded',
        awardedDate: 'Mar 15, 2026',
        awardedBy: 'Admin (Executive)'
      },
      {
        id: 'mr-7-3',
        rankTier: 3,
        rankName: 'Gold Master',
        rewardTitle: 'Apple MacBook Air / Core i7 Workstation + ₦350,000 Regional Expansion Grant',
        rewardValue: '₦350,000 + MacBook / Laptop',
        description: 'Apple MacBook Air M2 13-inch and ₦350,000 expansion logistics disbursement.',
        category: 'tech',
        status: 'in_progress'
      },
      {
        id: 'mr-7-4',
        rankTier: 4,
        rankName: 'Platinum Director',
        rewardTitle: 'All-Expense Paid Executive Leadership Retreat + ₦1,000,000 Milestone Bonus',
        rewardValue: '₦1,000,000 + VIP Retreat',
        description: '5-star executive retreat for 2 in Zanzibar + ₦1,000,000 performance milestone credit.',
        category: 'retreat',
        status: 'locked'
      },
      {
        id: 'mr-7-5',
        rankTier: 5,
        rankName: 'Diamond Executive',
        rewardTitle: 'Brand New SUV / Car Incentive + VIP Marketplaza Ambassador Plaque',
        rewardValue: 'Brand New Car Incentive (₦22,000,000)',
        description: 'Zero-mileage crossover SUV vehicle handover with official car title papers.',
        category: 'car',
        status: 'locked'
      },
      {
        id: 'mr-7-6',
        rankTier: 6,
        rankName: 'Crown Ambassador',
        rewardTitle: 'Regional Hub Office Setup Fund (₦10,000,000) + International Trade Summit VIP',
        rewardValue: '₦10,000,000 Office Fund + Global Summit',
        description: 'Complete physical hub setup in commercial district plus return flight to GITEX.',
        category: 'office',
        status: 'locked'
      },
      {
        id: 'mr-7-7',
        rankTier: 7,
        rankName: 'Grand Council Chairman',
        rewardTitle: 'Marketplaza Equity Shares & Profit-Share Allocation + Property Endowment (₦35,000,000)',
        rewardValue: 'Equity Allocation + ₦35,000,000 Endowment',
        description: '0.25% class-A equity ownership certificate and residential parcel endowment.',
        category: 'equity',
        status: 'locked'
      }
    ]
  },
  {
    id: 'pt-8',
    name: 'Aisha Garba',
    email: 'aisha.garba@marketplaza.org',
    phone: '+234 808 664 1290',
    avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=150&q=80',
    marketplazaId: 'MP-66412-KD',
    region: 'Kaduna & North-Central',
    status: 'active',
    joinedDate: 'Mar 12, 2026',
    currentRankTier: 1,
    currentRankName: 'Bronze Partner',
    directSellersCount: 4,
    subPartnersCount: 1,
    personalGmv: 890000,
    teamGmv: 1750000,
    totalCommissionsEarned: 8750,
    pendingCommissions: 4200,
    progressToNextRank: 84, // progress to Bronze completion
    milestoneRewards: [
      {
        id: 'mr-8-1',
        rankTier: 1,
        rankName: 'Bronze Partner',
        rewardTitle: 'Official Partner Starter Kit & ₦25,000 Activation Bonus',
        rewardValue: '₦25,000 + Welcome Kit',
        description: 'Physical onboarding kit, banner, NFC badges and activation cash bonus.',
        category: 'kit',
        status: 'in_progress',
        notes: 'Needs 1 more direct seller (4/5) and ₦110,000 more Personal GMV (₦890k/₦1M) to qualify.'
      },
      {
        id: 'mr-8-2',
        rankTier: 2,
        rankName: 'Silver Partner',
        rewardTitle: '4G Business Tablet / Smartphone + ₦100,000 Growth Milestone Grant',
        rewardValue: '₦100,000 + 4G Smart Device',
        description: 'Samsung Galaxy Tab A9 + ₦100,000 cash grant transferred to Escrow Wallet.',
        category: 'gadget',
        status: 'locked'
      },
      {
        id: 'mr-8-3',
        rankTier: 3,
        rankName: 'Gold Master',
        rewardTitle: 'Apple MacBook Air / Core i7 Workstation + ₦350,000 Regional Expansion Grant',
        rewardValue: '₦350,000 + MacBook / Laptop',
        description: 'Apple MacBook Air M2 13-inch and ₦350,000 expansion logistics disbursement.',
        category: 'tech',
        status: 'locked'
      },
      {
        id: 'mr-8-4',
        rankTier: 4,
        rankName: 'Platinum Director',
        rewardTitle: 'All-Expense Paid Executive Leadership Retreat + ₦1,000,000 Milestone Bonus',
        rewardValue: '₦1,000,000 + VIP Retreat',
        description: '5-star executive retreat for 2 in Zanzibar + ₦1,000,000 performance milestone credit.',
        category: 'retreat',
        status: 'locked'
      },
      {
        id: 'mr-8-5',
        rankTier: 5,
        rankName: 'Diamond Executive',
        rewardTitle: 'Brand New SUV / Car Incentive + VIP Marketplaza Ambassador Plaque',
        rewardValue: 'Brand New Car Incentive (₦22,000,000)',
        description: 'Zero-mileage crossover SUV vehicle handover with official car title papers.',
        category: 'car',
        status: 'locked'
      },
      {
        id: 'mr-8-6',
        rankTier: 6,
        rankName: 'Crown Ambassador',
        rewardTitle: 'Regional Hub Office Setup Fund (₦10,000,000) + International Trade Summit VIP',
        rewardValue: '₦10,000,000 Office Fund + Global Summit',
        description: 'Complete physical hub setup in commercial district plus return flight to GITEX.',
        category: 'office',
        status: 'locked'
      },
      {
        id: 'mr-8-7',
        rankTier: 7,
        rankName: 'Grand Council Chairman',
        rewardTitle: 'Marketplaza Equity Shares & Profit-Share Allocation + Property Endowment (₦35,000,000)',
        rewardValue: 'Equity Allocation + ₦35,000,000 Endowment',
        description: '0.25% class-A equity ownership certificate and residential parcel endowment.',
        category: 'equity',
        status: 'locked'
      }
    ]
  }
];

export const GMV_MONTHLY_TRENDS = [
  { month: 'Oct', personalGmv: 850000, teamGmv: 1200000 },
  { month: 'Nov', personalGmv: 1400000, teamGmv: 2300000 },
  { month: 'Dec', personalGmv: 2100000, teamGmv: 3900000 },
  { month: 'Jan', personalGmv: 2900000, teamGmv: 5800000 },
  { month: 'Feb', personalGmv: 3800000, teamGmv: 8900000 },
  { month: 'Mar', personalGmv: 4850000, teamGmv: 12400000 }
];

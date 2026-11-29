import { Product } from '../types';

export interface CategoryInteractionMeta {
  lastInteractedAt: number;
  interactionCount: number;
  recentScore: number;
}

export interface UserAffinityProfile {
  categories: Record<string, number>;
  markets: Record<string, number>;
  sellers: Record<string, number>;
  priceTiers: {
    budget: number;   // < 15,000
    midRange: number; // 15,000 - 50,000
    premium: number;  // > 50,000
  };
  totalInteractions: number;
  lastUpdated: number;
  categoryMeta?: Record<string, CategoryInteractionMeta>;
  sellerMeta?: Record<string, { lastInteractedAt: number; interactionCount: number }>;
}

const STORAGE_KEY = 'marketplaza_user_affinity_profile';

const DEFAULT_PROFILE: UserAffinityProfile = {
  categories: {},
  markets: {},
  sellers: {},
  priceTiers: {
    budget: 0,
    midRange: 0,
    premium: 0,
  },
  totalInteractions: 0,
  lastUpdated: Date.now(),
  categoryMeta: {},
  sellerMeta: {}
};

/**
 * Retrieves the stored user affinity profile from localStorage
 */
export function getUserAffinityProfile(): UserAffinityProfile {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...DEFAULT_PROFILE,
        ...parsed,
        categories: parsed.categories || {},
        markets: parsed.markets || {},
        sellers: parsed.sellers || {},
        priceTiers: {
          budget: parsed.priceTiers?.budget || 0,
          midRange: parsed.priceTiers?.midRange || 0,
          premium: parsed.priceTiers?.premium || 0,
        },
        categoryMeta: parsed.categoryMeta || {},
        sellerMeta: parsed.sellerMeta || {}
      };
    }
  } catch {
    // Fallback to default on error
  }
  return { ...DEFAULT_PROFILE };
}

/**
 * Saves the user affinity profile to localStorage
 */
export function saveUserAffinityProfile(profile: UserAffinityProfile): void {
  try {
    profile.lastUpdated = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Determines the price tier bucket of a product
 */
export function getPriceTier(price: number): 'budget' | 'midRange' | 'premium' {
  if (price < 15000) return 'budget';
  if (price <= 50000) return 'midRange';
  return 'premium';
}

export type InteractionType = 
  | 'dwell' 
  | 'view' 
  | 'like' 
  | 'unlike' 
  | 'comment' 
  | 'share' 
  | 'buy' 
  | 'resell'
  | 'search';

/**
 * Records a user behavioral interaction on a product and updates the affinity score
 */
export function recordProductInteraction(
  product: Product, 
  interaction: InteractionType, 
  dwellSeconds?: number
): UserAffinityProfile {
  const profile = getUserAffinityProfile();
  
  let categoryWeight = 0;
  let marketWeight = 0;
  let sellerWeight = 0;
  let priceTierWeight = 0;

  switch (interaction) {
    case 'dwell': {
      const seconds = dwellSeconds ?? 0;
      if (seconds >= 6) {
        categoryWeight = 4.0;
        marketWeight = 2.5;
        sellerWeight = 1.5;
        priceTierWeight = 1.5;
      } else if (seconds >= 2.5) {
        categoryWeight = 2.0;
        marketWeight = 1.2;
        sellerWeight = 0.8;
        priceTierWeight = 0.8;
      } else if (seconds < 1.0 && seconds > 0) {
        // Fast swipe down (skip)
        categoryWeight = -0.4;
        marketWeight = -0.2;
      }
      break;
    }
    case 'view':
      categoryWeight = 3.0;
      marketWeight = 2.0;
      sellerWeight = 1.5;
      priceTierWeight = 1.0;
      break;
    case 'like':
      categoryWeight = 6.0;
      marketWeight = 4.0;
      sellerWeight = 3.0;
      priceTierWeight = 2.0;
      break;
    case 'unlike':
      categoryWeight = -3.0;
      marketWeight = -1.5;
      break;
    case 'comment':
      categoryWeight = 4.5;
      marketWeight = 2.5;
      sellerWeight = 2.5;
      priceTierWeight = 1.5;
      break;
    case 'share':
      categoryWeight = 5.5;
      marketWeight = 3.5;
      sellerWeight = 3.0;
      priceTierWeight = 2.0;
      break;
    case 'buy':
      categoryWeight = 10.0;
      marketWeight = 7.0;
      sellerWeight = 6.0;
      priceTierWeight = 5.0;
      break;
    case 'resell':
      categoryWeight = 8.0;
      marketWeight = 5.0;
      sellerWeight = 4.0;
      priceTierWeight = 3.0;
      break;
    case 'search':
      categoryWeight = 3.5;
      marketWeight = 2.5;
      break;
  }

  const now = Date.now();

  // Update Category Score & Recency Meta (Additive Continuous Personalization)
  if (product.category) {
    const currentCatScore = profile.categories[product.category] || 0;
    profile.categories[product.category] = Math.max(0, Math.min(100, currentCatScore + categoryWeight));
    
    if (!profile.categoryMeta) profile.categoryMeta = {};
    const existingMeta = profile.categoryMeta[product.category] || { lastInteractedAt: now, interactionCount: 0, recentScore: 0 };
    profile.categoryMeta[product.category] = {
      lastInteractedAt: now,
      interactionCount: existingMeta.interactionCount + 1,
      recentScore: Math.max(0, existingMeta.recentScore + categoryWeight)
    };
  }

  // Update Market Score
  if (product.marketName) {
    const currentMarketScore = profile.markets[product.marketName] || 0;
    profile.markets[product.marketName] = Math.max(0, Math.min(100, currentMarketScore + marketWeight));
  }

  // Update Seller Score & Recency Meta
  if (product.sellerId || product.sellerName) {
    const sellerKey = product.sellerId || product.sellerName;
    const currentSellerScore = profile.sellers[sellerKey] || 0;
    profile.sellers[sellerKey] = Math.max(0, Math.min(100, currentSellerScore + sellerWeight));

    if (!profile.sellerMeta) profile.sellerMeta = {};
    const existingSellerMeta = profile.sellerMeta[sellerKey] || { lastInteractedAt: now, interactionCount: 0 };
    profile.sellerMeta[sellerKey] = {
      lastInteractedAt: now,
      interactionCount: existingSellerMeta.interactionCount + 1
    };
  }

  // Update Price Tier Score
  const tier = getPriceTier(product.price);
  if (priceTierWeight > 0) {
    profile.priceTiers[tier] = Math.min(100, (profile.priceTiers[tier] || 0) + priceTierWeight);
  }

  profile.totalInteractions += 1;
  saveUserAffinityProfile(profile);

  return profile;
}

/**
 * Records search query intent on matching categories and markets
 */
export function recordSearchQueryInteraction(query: string, allProducts: Product[]): UserAffinityProfile {
  const q = query.trim().toLowerCase();
  if (!q || q.length < 2) return getUserAffinityProfile();

  const profile = getUserAffinityProfile();
  const matchingCategories = new Set<string>();
  const matchingMarkets = new Set<string>();

  for (const p of allProducts) {
    if (p.category && p.category.toLowerCase().includes(q)) {
      matchingCategories.add(p.category);
    } else if (p.name.toLowerCase().includes(q) && p.category) {
      matchingCategories.add(p.category);
    }
    if (p.marketName && p.marketName.toLowerCase().includes(q)) {
      matchingMarkets.add(p.marketName);
    }
  }

  const now = Date.now();
  if (!profile.categoryMeta) profile.categoryMeta = {};

  matchingCategories.forEach(cat => {
    const current = profile.categories[cat] || 0;
    profile.categories[cat] = Math.min(100, current + 3.5);
    const existing = profile.categoryMeta![cat] || { lastInteractedAt: now, interactionCount: 0, recentScore: 0 };
    profile.categoryMeta![cat] = {
      lastInteractedAt: now,
      interactionCount: existing.interactionCount + 1,
      recentScore: existing.recentScore + 3.5
    };
  });

  matchingMarkets.forEach(mkt => {
    const current = profile.markets[mkt] || 0;
    profile.markets[mkt] = Math.min(100, current + 2.5);
  });

  if (matchingCategories.size > 0 || matchingMarkets.size > 0) {
    profile.totalInteractions += 1;
    saveUserAffinityProfile(profile);
  }

  return profile;
}

/**
 * Calculates the Category Reinforcement Multiplier (between 1.0x and 4.0x).
 * When a user shows strong & recent category signals, products/shops from that category
 * receive an additive 2x to 4x exposure boost.
 * Includes continuous recency weighting so shifts in interests adapt dynamically without permanent lock-in.
 */
export function getCategoryReinforcementMultiplier(
  category: string | undefined,
  profile: UserAffinityProfile
): number {
  if (!category || profile.totalInteractions === 0) return 1.0;

  const rawScore = profile.categories[category] || 0;
  if (rawScore <= 0) return 1.0;

  const catValues = Object.values(profile.categories);
  const maxScore = catValues.length > 0 ? Math.max(...catValues, 1) : 1;
  const normalizedDominance = Math.min(1.0, Math.max(0, rawScore / maxScore)); // 0.0 to 1.0

  // Continuous Personalization Recency Factor:
  let recencyFactor = 1.0;
  const meta = profile.categoryMeta?.[category];
  if (meta?.lastInteractedAt) {
    const elapsedMinutes = (Date.now() - meta.lastInteractedAt) / (1000 * 60);
    if (elapsedMinutes < 30) {
      recencyFactor = 1.5; // Active / Immediate session focus
    } else if (elapsedMinutes < 180) {
      recencyFactor = 1.3; // Very recent focus
    } else if (elapsedMinutes < 1440) {
      recencyFactor = 1.1; // Today's focus
    } else {
      recencyFactor = 0.9; // Older focus naturally softens to give space to new interests
    }
  }

  // Multiplier scales dynamically to provide 2x–4x exposure for preferred categories
  const calculatedBoost = 1.0 + (normalizedDominance * 2.0 * recencyFactor);
  return Math.min(4.0, Math.max(1.0, calculatedBoost));
}

/**
 * Calculates a personalized affinity score for a product given a user's affinity profile.
 * Preserves the exact Product Scoring Formula:
 * (1.5 * Category Aff) + (1.2 * Market Aff) + (1.0 * Seller Aff) + (0.6 * Price Tier Aff) + Trust Multipliers
 */
export function calculatePersonalizationScore(product: Product, profile: UserAffinityProfile): number {
  let score = 0;

  // 1. Category affinity match (highest weighting)
  if (product.category && profile.categories[product.category]) {
    score += profile.categories[product.category] * 1.5;
  }

  // 2. Market affinity match
  if (product.marketName && profile.markets[product.marketName]) {
    score += profile.markets[product.marketName] * 1.2;
  }

  // 3. Seller affinity match
  const sellerKey = product.sellerId || product.sellerName;
  if (sellerKey && profile.sellers[sellerKey]) {
    score += profile.sellers[sellerKey] * 1.0;
  }

  // 4. Price tier match
  const tier = getPriceTier(product.price);
  if (profile.priceTiers[tier]) {
    score += profile.priceTiers[tier] * 0.6;
  }

  // 5. Merchant trust baseline multipliers
  if (product.isGenesisMember) score += 2.0;
  if (product.isPremiumSeller) score += 1.5;
  if (product.isVerified) score += 1.0;
  if (product.unitsSold && product.unitsSold > 50) score += 1.0;

  return score;
}

/**
 * Re-ranks organic products based on user behavioral personalization and Category Reinforcement
 * while keeping active sponsored products on top.
 * When shuffleSeed is provided, performs a real-time reshuffle across all products.
 * Guarantees that lastViewedProductId does not stay at index 0 so a brand new product takes over.
 */
export function sortProductsWithPersonalization(
  products: Product[],
  profile: UserAffinityProfile,
  activeSponsoredIds: Set<string>,
  shuffleSeed?: number,
  lastViewedProductId?: string | null
): Product[] {
  // Deterministic pseudo-random seed generator
  const seededRandom = (seed: number, i: number) => {
    const x = Math.sin(seed * 9999 + i * 7823) * 10000;
    return x - Math.floor(x);
  };

  // True full reshuffle across all products when shuffleSeed is provided
  if (shuffleSeed !== undefined && shuffleSeed > 0) {
    const sponsoredItems = products.filter(p => activeSponsoredIds.has(p.id) || (p as any).isSponsored);
    const organicItems = products.filter(p => !activeSponsoredIds.has(p.id) && !(p as any).isSponsored);

    // Shuffle sponsored items with seed
    const shuffledSponsored = [...sponsoredItems];
    for (let i = shuffledSponsored.length - 1; i > 0; i--) {
      const j = Math.floor(seededRandom(shuffleSeed, i * 13) * (i + 1));
      [shuffledSponsored[i], shuffledSponsored[j]] = [shuffledSponsored[j], shuffledSponsored[i]];
    }

    // Shuffle organic items with seed
    const shuffledOrganic = [...organicItems];
    for (let i = shuffledOrganic.length - 1; i > 0; i--) {
      const j = Math.floor(seededRandom(shuffleSeed, i * 29 + 17) * (i + 1));
      [shuffledOrganic[i], shuffledOrganic[j]] = [shuffledOrganic[j], shuffledOrganic[i]];
    }

    const shuffledResult = [...shuffledSponsored, ...shuffledOrganic];

    // Ensure that the product that was active right before pulling down disappears from index 0
    if (lastViewedProductId && shuffledResult.length > 1 && shuffledResult[0].id === lastViewedProductId) {
      // Swap the first item with a different item so a fresh product takes over the top screen
      const swapIndex = 1 + Math.floor(seededRandom(shuffleSeed, 99) * (shuffledResult.length - 1));
      [shuffledResult[0], shuffledResult[swapIndex]] = [shuffledResult[swapIndex], shuffledResult[0]];
    }

    return shuffledResult;
  }

  // If user has zero interactions
  if (profile.totalInteractions === 0) {
    const sponsoredItems = products.filter(p => activeSponsoredIds.has(p.id) || (p as any).isSponsored);
    const regularItems = products.filter(p => !activeSponsoredIds.has(p.id) && !(p as any).isSponsored);
    return [...sponsoredItems, ...regularItems];
  }

  const sponsoredItemsWithScores: { product: Product; score: number }[] = [];
  const organicItemsWithScores: { product: Product; score: number }[] = [];

  for (const product of products) {
    if (activeSponsoredIds.has(product.id) || (product as any).isSponsored) {
      sponsoredItemsWithScores.push({ product, score: 0 });
    } else {
      // 1. Calculate base personalized score
      const baseScore = calculatePersonalizationScore(product, profile);
      
      // 2. Apply Category Reinforcement Multiplier (2x - 4x exposure boost for preferred categories)
      const categoryMultiplier = getCategoryReinforcementMultiplier(product.category, profile);
      const finalScore = baseScore * categoryMultiplier;

      organicItemsWithScores.push({ product, score: finalScore });
    }
  }

  // Sort organic items descending by personalized score
  organicItemsWithScores.sort((a, b) => b.score - a.score);

  const sortedSponsored = sponsoredItemsWithScores.map(item => item.product);
  const sortedOrganic = organicItemsWithScores.map(item => item.product);

  return [...sortedSponsored, ...sortedOrganic];
}

// -----------------------------------------------------------------
// DYNAMIC MARKET SHOPS PERSONALIZATION & RANKING
// -----------------------------------------------------------------

export interface DynamicShopEntity {
  sellerId: string;
  sellerName: string;
  isPremiumSeller?: boolean;
  description?: string;
  category?: string;
  rating?: number;
  marketId?: string | null;
  marketName?: string | null;
  location?: string;
  locationDisplay?: string;
  productsCount?: number;
  previewProducts?: Product[];
}

/**
 * Calculates a personalized affinity score for a Shop using the existing
 * Marketplaza behavioral personalization and ranking logic (Category affinity,
 * Market affinity, Seller affinity, Price tier affinity, Trust multipliers, and Category Reinforcement).
 */
export function calculateShopPersonalizationScore(
  shop: DynamicShopEntity,
  allProducts: Product[],
  profile: UserAffinityProfile
): number {
  let score = 0;

  // 1. Seller affinity match
  const sellerKey = shop.sellerId || shop.sellerName;
  if (sellerKey && profile.sellers[sellerKey]) {
    score += profile.sellers[sellerKey] * 1.0;
  }

  // 2. Category affinity match (from shop's explicit category or its products)
  const shopCategory = shop.category;
  if (shopCategory && profile.categories[shopCategory]) {
    score += profile.categories[shopCategory] * 1.5;
  }

  // 3. Market affinity match
  if (shop.marketName && profile.markets[shop.marketName]) {
    score += profile.markets[shop.marketName] * 1.2;
  }

  // 4. Products within shop: evaluate category, price tier, and seller signals
  const shopProducts = allProducts.filter(p => 
    !p.isPaused && (
      p.sellerId === shop.sellerId || 
      (p.sellerName && shop.sellerName && p.sellerName.toLowerCase().trim() === shop.sellerName.toLowerCase().trim())
    )
  );

  if (shopProducts.length > 0) {
    // Additional category boost from shop catalog items
    for (const p of shopProducts) {
      if (p.category && profile.categories[p.category] && p.category !== shopCategory) {
        score += (profile.categories[p.category] * 0.5) / shopProducts.length;
      }
    }

    // Price tier affinity based on shop's products
    const avgPrice = shopProducts.reduce((sum, p) => sum + p.price, 0) / shopProducts.length;
    const tier = getPriceTier(avgPrice);
    if (profile.priceTiers[tier]) {
      score += profile.priceTiers[tier] * 0.6;
    }

    // Trust multipliers from product offerings
    if (shopProducts.some(p => p.isGenesisMember)) score += 2.0;
    if (shopProducts.some(p => p.isVerified)) score += 1.0;
    if (shopProducts.some(p => p.unitsSold && p.unitsSold > 50)) score += 1.0;
  }

  // 5. Merchant trust baseline multipliers
  if (shop.isPremiumSeller) score += 1.5;
  if (shop.rating && shop.rating >= 4.8) score += 1.0;

  // 6. Recency Boost for this specific seller
  const sellerMeta = profile.sellerMeta?.[sellerKey];
  if (sellerMeta?.lastInteractedAt) {
    const elapsedMinutes = (Date.now() - sellerMeta.lastInteractedAt) / (1000 * 60);
    if (elapsedMinutes < 60) {
      score += 3.0; // Recently interacted merchant
    }
  }

  // 7. Additive Category Reinforcement Multiplier (2x–4x boost for shops in preferred categories)
  const categoryToReinforce = shopCategory || (shopProducts[0]?.category);
  const catMultiplier = getCategoryReinforcementMultiplier(categoryToReinforce, profile);
  score = score * catMultiplier;

  return score;
}

/**
 * Re-ranks shops dynamically using the behavioral personalization algorithm
 * so different users see different shop rankings based on their individual behavior.
 */
export function sortShopsWithPersonalization<T extends DynamicShopEntity>(
  shops: T[],
  allProducts: Product[],
  profile: UserAffinityProfile
): T[] {
  if (profile.totalInteractions === 0) {
    return [...shops];
  }

  const scoredShops = shops.map(shop => ({
    shop,
    score: calculateShopPersonalizationScore(shop, allProducts, profile)
  }));

  // Sort descending by personalized score
  scoredShops.sort((a, b) => b.score - a.score);

  return scoredShops.map(item => item.shop);
}


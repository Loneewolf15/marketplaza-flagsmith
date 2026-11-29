import { api } from './apiClient';
import { Product, ProductReview, ProductVariantOption } from '../types';
import { INITIAL_PRODUCTS } from '../data';
import { resolveProductImageUrl, getProductFallbackImage } from '../utils/imageUrl';
import { normalizeCategoryLabel } from '../utils/marketplaceBugRules';

function resolveMediaUrl(rawUrl: string, category = '', title = ''): string {
  const resolved = resolveProductImageUrl(rawUrl);
  if (!resolved) {
    return getProductFallbackImage(category, title);
  }
  return resolved;
}

export function transformListingToProduct(listing: any): Product {
  const genericParents = ['PRODUCTS (Physical & Digital)', 'GIGS (Plaza Hustle Finder)', 'SERVICES (Professional & Skilled)'];
  const rawCategory =
    (listing.item_name && !genericParents.includes(listing.item_name))
      ? listing.item_name
      : (listing.category_name && !genericParents.includes(listing.category_name))
        ? listing.category_name
        : (listing.category_id || listing.category_name || 'Physical Market');
  const categoryName = normalizeCategoryLabel(rawCategory);
  const title = listing.title || listing.name || 'Authentic Market Item';
  
  // Media handling: separate video URLs from image URLs
  const isVideoEntry = (url: string, explicitType?: string): boolean => {
    if (explicitType === 'video') return true;
    return /^data:video\//i.test(url) || /\.(mp4|mov|webm|m4v)(\?.*)?$/i.test(url);
  };

  const rawImageUrls: string[] = [];
  let rawVideoUrl: string | undefined = listing.video_url || listing.videoUrl || listing.video || undefined;

  if (Array.isArray(listing.media_urls)) {
    listing.media_urls.forEach((m: any) => {
      const url = typeof m === 'string' ? m : (m?.url || m?.media_url || '');
      const mType = typeof m === 'object' && m !== null ? (m.type || m.media_type) : undefined;
      if (!url) return;
      if (isVideoEntry(url, mType)) {
        if (!rawVideoUrl) rawVideoUrl = url;
      } else {
        rawImageUrls.push(url);
      }
    });
  } else if (typeof listing.media_urls === 'string' && listing.media_urls.trim()) {
    listing.media_urls.split(',').map((s: string) => s.trim()).filter(Boolean).forEach((url: string) => {
      if (isVideoEntry(url)) {
        if (!rawVideoUrl) rawVideoUrl = url;
      } else {
        rawImageUrls.push(url);
      }
    });
  }

  const resolvedVideoUrl = rawVideoUrl ? (resolveProductImageUrl(rawVideoUrl) || rawVideoUrl) : undefined;
  const resolvedImages = Array.from(new Set(rawImageUrls.map(url => resolveMediaUrl(url, categoryName, title)).filter(Boolean)));
  const mainImage = resolvedImages.length > 0 ? resolvedImages[0] : resolveMediaUrl('', categoryName, title);

  // Variant options
  const variants: ProductVariantOption[] = [];
  const sizes: string[] = [];
  const colors: string[] = [];

  if (Array.isArray(listing.variants) && listing.variants.length > 0) {
    // Each row carries attributes like {"Size":"M"}; Size and Color feed the dedicated pickers
    const attributeMap: Record<string, Set<string>> = {};
    listing.variants.forEach((v: any) => {
      let attrs = v.attributes;
      if (!attrs && typeof v.attributes_json === 'string') {
        try { attrs = JSON.parse(v.attributes_json); } catch { attrs = null; }
      }
      if (attrs && typeof attrs === 'object') {
        Object.entries(attrs).forEach(([attrKey, attrVal]) => {
          const key = attrKey.trim();
          const lower = key.toLowerCase();
          if (lower === 'size') sizes.push(String(attrVal));
          else if (lower === 'color' || lower === 'colour') colors.push(String(attrVal));
          else {
            if (!attributeMap[key]) attributeMap[key] = new Set();
            attributeMap[key].add(String(attrVal));
          }
        });
      }
    });

    Object.entries(attributeMap).forEach(([name, valSet]) => {
      variants.push({
        name,
        values: Array.from(valSet),
      });
    });
  }

  const priceVal = parseFloat(listing.price || listing.unit_price || '0');
  const isPssListing = Boolean(Number(listing.is_pss_eligible || 0));
  const allowResellers = Boolean(Number(listing.is_resellable || 0));
  const resellerCommission = parseFloat(listing.reseller_commission_percent || '0') || 0;
  const ratingVal = parseFloat(listing.average_rating || listing.rating || '4.8');

  return {
    id: String(listing.listing_id || listing.id),
    name: listing.title || listing.name || 'Authentic Market Item',
    price: isNaN(priceVal) ? 0 : priceVal,
    category: categoryName,
    image: mainImage,
    images: resolvedImages,
    video: resolvedVideoUrl,
    videoUrl: resolvedVideoUrl,
    marketId: listing.market_id || '',
    marketName: listing.market_name || listing.market || listing.location || 'Independent Shop',
    sellerName: listing.seller_name || listing.shop_name || 'Market Merchant',
    sellerId: listing.user_id || listing.seller_id || '',
    sellerAvatar: listing.seller_profile_pic || listing.seller_avatar || listing.sellerAvatar || '',
    seller_profile_pic: listing.seller_profile_pic || listing.seller_avatar || listing.sellerAvatar || '',
    unitsSold: typeof listing.orders_count === 'number' 
      ? listing.orders_count 
      : (listing.orders_count !== undefined && listing.orders_count !== null && listing.orders_count !== '' ? parseInt(listing.orders_count, 10) : 0),
    isVerified: Boolean(listing.is_verified),
    isBusinessVerified: Boolean(
      listing.is_business_verified ||
      ['tier_2_nin', 'tier_3_cac_verified'].includes(String(listing.verification_tier || ''))
    ),
    description: listing.description || 'Verified physical market stock inspected by Marketplaza logistics agents.',
    condition: 'New',
    slug: listing.slug || undefined,
    sizes: sizes.length > 0 ? Array.from(new Set(sizes)) : undefined,
    colors: colors.length > 0 ? Array.from(new Set(colors)) : undefined,
    variants: variants.length > 0 ? variants : undefined,
    stock: (listing.status === 'sold' || listing.status === 'out_of_stock')
      ? 0
      : (listing.stock !== undefined && listing.stock !== null && listing.stock !== ''
          ? Math.max(0, parseInt(String(listing.stock), 10))
          : 1),
    isPaused: ['draft', 'suspended', 'paused'].includes(String(listing.status || '').toLowerCase()),
    unitOfMeasure: listing.unit_of_measure || listing.unitOfMeasure || 'piece',
    unit_of_measure: listing.unit_of_measure || listing.unitOfMeasure || 'piece',
    minOrderQuantity: listing.min_order_quantity ? parseInt(String(listing.min_order_quantity), 10) : 1,
    min_order_quantity: listing.min_order_quantity ? parseInt(String(listing.min_order_quantity), 10) : 1,
    verticalType: listing.vertical_type || 'general',
    vertical_type: listing.vertical_type || 'general',
    itemCondition: listing.item_condition || 'brand_new',
    item_condition: listing.item_condition || 'brand_new',
    warrantyType: listing.warranty_type || 'none',
    warranty_type: listing.warranty_type || 'none',
    warrantyDurationDays: listing.warranty_duration_days ? parseInt(String(listing.warranty_duration_days), 10) : 0,
    warranty_duration_days: listing.warranty_duration_days ? parseInt(String(listing.warranty_duration_days), 10) : 0,
    isWholesaleEnabled: Boolean(listing.is_wholesale_enabled),
    is_wholesale_enabled: Boolean(listing.is_wholesale_enabled),
    isPerishable: Boolean(listing.is_perishable),
    is_perishable: Boolean(listing.is_perishable),
    inspectionWindowHours: listing.inspection_window_hours ? parseInt(String(listing.inspection_window_hours), 10) : (listing.is_perishable ? 3 : 24),
    inspection_window_hours: listing.inspection_window_hours ? parseInt(String(listing.inspection_window_hours), 10) : (listing.is_perishable ? 3 : 24),
    isStudentClearance: Boolean(listing.is_student_clearance),
    is_student_clearance: Boolean(listing.is_student_clearance),
    campusName: listing.campus_name || undefined,
    campus_name: listing.campus_name || undefined,
    hostelName: listing.hostel_name || undefined,
    hostel_name: listing.hostel_name || undefined,
    isBundle: Boolean(listing.is_bundle),
    is_bundle: Boolean(listing.is_bundle),
    bundleItemsSummary: listing.bundle_items_summary || undefined,
    bundle_items_summary: listing.bundle_items_summary || undefined,
    stallLocationDetails: listing.stall_location_details || undefined,
    stall_location_details: listing.stall_location_details || undefined,
    allowInStorePickup: listing.allow_in_store_pickup !== undefined ? Boolean(listing.allow_in_store_pickup) : true,
    allow_in_store_pickup: listing.allow_in_store_pickup !== undefined ? Boolean(listing.allow_in_store_pickup) : true,
    includeDeliveryFee: Boolean(listing.include_delivery_fee),
    estimatedDeliveryFee: listing.estimated_delivery_fee ? parseFloat(listing.estimated_delivery_fee) : 0,
    storeType: listing.store_type || 'verified_physical_shop',
    store_type: listing.store_type || 'verified_physical_shop',
    availabilityStatus: listing.availability_status || 'in_stock',
    availability_status: listing.availability_status || 'in_stock',
    fulfillmentType: listing.fulfillment_type || 'physical_delivery',
    fulfillment_type: listing.fulfillment_type || 'physical_delivery',
    leadTimeDays: listing.lead_time_days ? parseInt(String(listing.lead_time_days), 10) : 0,
    lead_time_days: listing.lead_time_days ? parseInt(String(listing.lead_time_days), 10) : 0,
    state: listing.state || listing.seller_state || listing.shop_state || '',
    lga: listing.lga || listing.seller_lga || listing.shop_lga || '',
    streetName: listing.street_name || listing.address || '',
    location: listing.location || listing.seller_location || '',
    originalPrice: listing.original_price ? parseFloat(listing.original_price) : (listing.originalPrice ? parseFloat(listing.originalPrice) : undefined),
    discountPercent: listing.discount_percent ? parseFloat(listing.discount_percent) : (listing.discountPercent ? parseFloat(listing.discountPercent) : undefined),
    productType: isPssListing ? 'pss' : 'regular',
    isPss: isPssListing,
    pssPrice: isPssListing && !isNaN(priceVal) ? priceVal : undefined,
    allowResellers,
    resellerCommission: allowResellers ? resellerCommission : undefined,
    resellerProfit: allowResellers && !isNaN(priceVal) ? Math.round((priceVal * resellerCommission) / 100) : undefined,
  };
}

export async function checkListingStock(listingId: string): Promise<{ inStock: boolean; availableStock: number; listing: Product | null }> {
  try {
    const product = await fetchListingById(listingId);
    if (!product) {
      return { inStock: false, availableStock: 0, listing: null };
    }
    const stock = typeof product.stock === 'number' ? product.stock : 0;
    return {
      inStock: stock > 0,
      availableStock: stock,
      listing: product
    };
  } catch {
    return { inStock: false, availableStock: 0, listing: null };
  }
}

export async function fetchListingById(listingId: string): Promise<Product | null> {
  try {
    const res = await api.get('listings/getListing', { listing_id: listingId });
    if (res.status && res.data?.listing) {
      return transformListingToProduct(res.data.listing);
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchAllListings(page = 1, pageSize = 500): Promise<Product[]> {
  try {
    const res = await api.get('listings/getAllListings', { page, page_size: pageSize });
    if (res.status && Array.isArray(res.data?.listings)) {
      return res.data.listings.map((item: any) => transformListingToProduct(item));
    }
    return [];
  } catch {
    return [];
  }
}

export async function fetchMyListings(): Promise<Product[] | null> {
  try {
    const res = await api.listings.myListings();
    const listings = res.data?.listings;
    if (!res.status || !Array.isArray(listings)) return null;
    return listings.map((item: any) => transformListingToProduct(item));
  } catch {
    return null;
  }
}

export async function fetchListingReviews(listingId: string): Promise<ProductReview[]> {
  if (/^p\d+$/i.test(listingId)) {
    return [];
  }
  try {
    const res = await api.get('reviews/getListingReviews', { listing_id: listingId });
    if (res.status && Array.isArray(res.data?.reviews)) {
      return res.data.reviews.map((r: any, idx: number) => ({
        id: r.review_id || `rev_${idx}`,
        productId: listingId,
        buyerName: r.reviewer_name || 'Verified Buyer',
        rating: parseInt(r.rating) || 5,
        text: r.comment || '',
        date: r.created_at ? new Date(r.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently'
      }));
    }
    return [];
  } catch {
    return [];
  }
}

export async function searchListingsOnline(query: string): Promise<Product[]> {
  try {
    const res = await api.get('listings/searchListings', { q: query });
    const items = res.data?.results || res.data?.listings || res.data;
    if (res.status && Array.isArray(items)) {
      return items.map((item: any) => transformListingToProduct(item));
    }
    return [];
  } catch {
    return [];
  }
}

export async function fetchFoodstuffsListings(): Promise<Product[]> {
  try {
    const res = await api.get('listings/foodstuffsMarket');
    const items = res.data?.listings || res.data;
    if (res.status && Array.isArray(items)) {
      return items.map((item: any) => transformListingToProduct(item));
    }
    return [];
  } catch {
    return [];
  }
}

export async function fetchWholesaleListings(): Promise<Product[]> {
  try {
    const res = await api.get('listings/wholesaleCatalog');
    const items = res.data?.listings || res.data;
    if (res.status && Array.isArray(items)) {
      return items.map((item: any) => transformListingToProduct(item));
    }
    return [];
  } catch {
    return [];
  }
}

export async function fetchCampusClearanceListings(): Promise<Product[]> {
  try {
    const res = await api.get('listings/campusClearance');
    const items = res.data?.listings || res.data;
    if (res.status && Array.isArray(items)) {
      return items.map((item: any) => transformListingToProduct(item));
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Fetch aggregate rating and reviews for a vendor or customer
 */
export async function fetchUserRating(userId: string, targetType?: 'vendor' | 'customer') {
  try {
    const params: Record<string, string> = { user_id: userId };
    if (targetType) params.type = targetType;
    const res = await api.get('reviews/getUserRating', params);
    if (res.status && res.data) {
      return res.data;
    }
    return null;
  } catch {
    return null;
  }
}

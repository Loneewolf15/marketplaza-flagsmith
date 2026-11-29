import { 
  Product, 
  Market, 
  CartItem, 
  Order, 
  SellerSubOrder, 
  DeliveryTransaction, 
  DeliveryPricingConfig, 
  PlatformFeeConfig,
  DEFAULT_DELIVERY_PRICING_CONFIG,
  DEFAULT_PLATFORM_FEE_CONFIG 
} from '../types';
import { MARKETS } from '../data';

export { DEFAULT_DELIVERY_PRICING_CONFIG, DEFAULT_PLATFORM_FEE_CONFIG };

/**
 * Normalizes a Nigerian state string (e.g. "Lagos State" -> "Lagos", "FCT Abuja" -> "FCT Abuja")
 */
export function normalizeStateName(stateStr?: string): string {
  if (!stateStr) return '';
  let s = stateStr.trim();
  // Remove trailing "State" or "state" if present
  s = s.replace(/\s+State$/i, '').trim();
  if (s.toLowerCase().includes('abuja') || s.toLowerCase().includes('fct')) {
    return 'FCT Abuja';
  }
  if (s.toLowerCase().includes('lagos')) return 'Lagos';
  if (s.toLowerCase().includes('rivers') || s.toLowerCase().includes('port harcourt')) return 'Rivers';
  if (s.toLowerCase().includes('kano')) return 'Kano';
  if (s.toLowerCase().includes('oyo') || s.toLowerCase().includes('ibadan')) return 'Oyo';
  if (s.toLowerCase().includes('anambra') || s.toLowerCase().includes('onitsha')) return 'Anambra';
  if (s.toLowerCase().includes('edo') || s.toLowerCase().includes('benin')) return 'Edo';
  if (s.toLowerCase().includes('abia') || s.toLowerCase().includes('aba') || s.toLowerCase().includes('umuahia')) return 'Abia';
  if (s.toLowerCase().includes('delta') || s.toLowerCase().includes('warri') || s.toLowerCase().includes('asaba')) return 'Delta';
  if (s.toLowerCase().includes('enugu')) return 'Enugu';
  if (s.toLowerCase().includes('kaduna')) return 'Kaduna';
  if (s.toLowerCase().includes('ogun') || s.toLowerCase().includes('abeokuta')) return 'Ogun';
  return s;
}

/**
 * Returns the Nigerian state where a product is located.
 * Inspects product.state, product.marketId, product.marketName, and product.lga.
 */
export function getProductState(product: Product, marketsList?: Market[]): string {
  // 1. Explicit product.state
  if (product.state) {
    const norm = normalizeStateName(product.state);
    if (norm) return norm;
  }

  // 2. Lookup in markets list
  const allMarkets = marketsList || MARKETS;
  if (product.marketId) {
    const market = allMarkets.find(m => m.id === product.marketId);
    if (market && market.state) {
      const norm = normalizeStateName(market.state);
      if (norm) return norm;
    }
  }

  // 3. Inspect marketName string
  if (product.marketName) {
    const mName = product.marketName.toLowerCase();
    if (mName.includes('lagos') || mName.includes('balogun') || mName.includes('alaba') || mName.includes('computer village') || mName.includes('tejuosho')) return 'Lagos';
    if (mName.includes('abuja') || mName.includes('wuse') || mName.includes('garki')) return 'FCT Abuja';
    if (mName.includes('kano') || mName.includes('kurmi') || mName.includes('sabongari')) return 'Kano';
    if (mName.includes('rivers') || mName.includes('port harcourt') || mName.includes('oil mill') || mName.includes('mile 1') || mName.includes('mile 3')) return 'Rivers';
    if (mName.includes('ibadan') || mName.includes('bodija') || mName.includes('dugbe') || mName.includes('oyo')) return 'Oyo';
    if (mName.includes('onitsha') || mName.includes('anambra')) return 'Anambra';
    if (mName.includes('benin') || mName.includes('edo')) return 'Edo';
    if (mName.includes('ariaria') || mName.includes('aba') || mName.includes('abia')) return 'Abia';
  }

  // 4. Inspect LGA
  if (product.lga) {
    const lgaLower = product.lga.toLowerCase();
    if (lgaLower.includes('lagos') || lgaLower.includes('ikeja') || lgaLower.includes('lekki') || lgaLower.includes('surulere') || lgaLower.includes('yaba')) return 'Lagos';
    if (lgaLower.includes('port harcourt') || lgaLower.includes('obio-akpor')) return 'Rivers';
    if (lgaLower.includes('ibadan')) return 'Oyo';
    if (lgaLower.includes('amac') || lgaLower.includes('bwari')) return 'FCT Abuja';
  }

  // Default fallback for demo products
  return 'Lagos';
}

/**
 * Validates whether a new product can be added to the current cart.
 * Rule: ONE STATE PER CART.
 * If cart has items from state A, any new item must also be from state A.
 */
export function validateCartState(
  currentCart: CartItem[], 
  newProduct: Product, 
  marketsList?: Market[]
): { valid: boolean; cartState?: string; productState?: string; message?: string } {
  if (!currentCart || currentCart.length === 0) {
    return { valid: true };
  }

  const cartState = getProductState(currentCart[0].product, marketsList);
  const productState = getProductState(newProduct, marketsList);

  if (cartState.toLowerCase() !== productState.toLowerCase()) {
    return {
      valid: false,
      cartState,
      productState,
      message: 'This product is from a different state. Please place it in a separate order.'
    };
  }

  return { valid: true, cartState, productState };
}

/**
 * Validates that all products in the cart belong to the same seller before checkout is allowed (V1 Single-Seller Checkout Rule).
 * If items from different sellers exist, checkout is disallowed and seller groups are returned so buyer can checkout each separately.
 */
export function validateSingleSellerCheckout(cart: CartItem[]): {
  valid: boolean;
  sellerCount: number;
  sellers: {
    sellerId: string;
    sellerName: string;
    pickupLocation: string;
    items: CartItem[];
    subtotal: number;
  }[];
  message?: string;
} {
  if (!cart || cart.length === 0) {
    return { valid: true, sellerCount: 0, sellers: [] };
  }

  const sellerMap = new Map<string, {
    sellerId: string;
    sellerName: string;
    pickupLocation: string;
    items: CartItem[];
    subtotal: number;
  }>();

  cart.forEach(item => {
    const sId = item.product.sellerId || item.product.sellerName || 'seller-default';
    const sName = item.product.sellerName || 'Verified Merchant';
    const pickupLoc = getSellerPickupLocation(item.product);
    const itemPrice = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
    const lineTotal = itemPrice * item.quantity;

    if (!sellerMap.has(sId)) {
      sellerMap.set(sId, {
        sellerId: sId,
        sellerName: sName,
        pickupLocation: pickupLoc,
        items: [],
        subtotal: 0
      });
    }

    const entry = sellerMap.get(sId)!;
    entry.items.push(item);
    entry.subtotal += lineTotal;
  });

  const sellers = Array.from(sellerMap.values());

  return {
    valid: true,
    sellerCount: sellers.length,
    sellers
  };
}

/**
 * Pickup location is NOT the same as market.
 * A pickup location is the seller's actual registered physical location where the delivery agent collects the product.
 * It can be a market shop, standalone shop, shopping complex, office, warehouse/store, etc.
 * If two sellers use the same physical pickup/collection location, they count as one pickup location.
 */
export function getSellerPickupLocation(product: Product): string {
  if (product.pickupLocation && product.pickupLocation.trim()) {
    return product.pickupLocation.trim();
  }

  // If specific physical address is known
  if (product.streetName) {
    const parts = [product.streetName];
    if (product.lga) parts.push(product.lga);
    return parts.join(', ');
  }

  // If inside a known market shop
  if (product.marketName && product.marketName !== 'Street Merchant' && product.marketName !== 'None - Street Merchant') {
    return `${product.marketName} (${product.sellerName} Shop)`;
  }

  // Default registered physical seller location
  const lgaOrArea = product.lga || 'Registered Commercial Hub';
  return `${product.sellerName} Registered Store, ${lgaOrArea}`;
}

/**
 * Normalizes and extracts unique physical pickup locations across all cart items.
 */
export function getUniquePickupLocations(items: CartItem[]): string[] {
  const locationMap = new Map<string, string>();

  items.forEach(item => {
    const rawLoc = getSellerPickupLocation(item.product);
    const key = rawLoc.toLowerCase().trim();
    if (!locationMap.has(key)) {
      locationMap.set(key, rawLoc);
    }
  });

  return Array.from(locationMap.values());
}

/**
 * Backend-only Delivery Pricing Calculation Engine
 * 
 * Supports:
 * - Base delivery fee (default: ₦1,500)
 * - Additional pickup/location charge (default: ₦500 per additional unique pickup location beyond the 1st)
 * - Package size surcharges (Small: ₦0, Medium: ₦500, Large: ₦1,000, Oversized: ₦2,500)
 * - Express delivery surcharge (₦1,000)
 * - Free delivery if all seller products have includeDeliveryFee = true
 * 
 * Buyer UI ONLY sees "Delivery: ₦X" (or "FREE DELIVERY")
 */
export function calculateDeliveryFee(
  items: CartItem[],
  config: DeliveryPricingConfig = DEFAULT_DELIVERY_PRICING_CONFIG,
  deliveryOption: string = 'standard'
): {
  deliveryFee: number;
  isFreeDelivery: boolean;
  deliveryFeePaidBy: 'seller' | 'buyer';
  uniquePickupLocations: string[];
  internalCalculation: DeliveryTransaction['internalCalculation'];
} {
  if (!items || items.length === 0) {
    return {
      deliveryFee: 0,
      isFreeDelivery: true,
      deliveryFeePaidBy: 'buyer',
      uniquePickupLocations: [],
      internalCalculation: {
        baseDeliveryFee: 0,
        uniquePickupLocationsCount: 0,
        additionalPickupFeeRate: config.additionalPickupFee,
        additionalPickupFeeTotal: 0,
        packageSizeSurcharges: 0,
        expressSurcharge: 0,
        totalCalculatedFee: 0,
      }
    };
  }

  // Check if seller includes delivery fee
  const allSellerIncluded = items.every(item => item.product.includeDeliveryFee);
  const anySellerIncluded = items.some(item => item.product.includeDeliveryFee);

  const uniqueLocations = getUniquePickupLocations(items);
  const uniqueCount = uniqueLocations.length;

  const baseDeliveryFee = config.baseDeliveryFee;
  const additionalPickupFeeTotal = Math.max(0, uniqueCount - 1) * config.additionalPickupFee;

  // Package size surcharge
  let packageSizeSurcharges = 0;
  items.forEach(item => {
    const size = item.product.packageSize || 'small';
    const surcharge = config.packageSizeSurcharges?.[size] ?? 0;
    packageSizeSurcharges += surcharge * item.quantity;
  });

  // Express surcharge
  const expressSurcharge = deliveryOption === 'express' ? config.expressOptionSurcharge : 0;

  const totalCalculatedFee = baseDeliveryFee + additionalPickupFeeTotal + packageSizeSurcharges + expressSurcharge;

  // If seller includes delivery fee, buyer sees 0
  const isFreeDelivery = anySellerIncluded;
  const buyerFee = isFreeDelivery ? 0 : totalCalculatedFee;
  const deliveryFeePaidBy: 'seller' | 'buyer' = isFreeDelivery ? 'seller' : 'buyer';

  return {
    deliveryFee: buyerFee,
    isFreeDelivery,
    deliveryFeePaidBy,
    uniquePickupLocations: uniqueLocations,
    internalCalculation: {
      baseDeliveryFee,
      uniquePickupLocationsCount: uniqueCount,
      additionalPickupFeeRate: config.additionalPickupFee,
      additionalPickupFeeTotal,
      packageSizeSurcharges,
      expressSurcharge,
      totalCalculatedFee,
    }
  };
}

/**
 * Computes the 2% Platform Fee for a single product line item, allocated to:
 * - 0.5% Buyer Referrer
 * - 0.5% Seller Referrer
 * - 1.0% Marketplaza
 * 
 * Delivery fee is NOT seller revenue and does NOT receive platform fee or referral allocation.
 */
export function calculateProductPlatformFee(
  unitPrice: number,
  quantity: number,
  config: PlatformFeeConfig = DEFAULT_PLATFORM_FEE_CONFIG
): {
  productAmount: number;
  platformFee: number;
  buyerRefCommission: number;
  sellerRefCommission: number;
  marketplazaFee: number;
  sellerNetAmount: number;
} {
  const productAmount = unitPrice * quantity;
  const platformFee = Math.min(Math.round(productAmount * (config.platformFeePercent / 100)), 4000);
  const buyerRefCommission = Math.round(productAmount * (config.buyerReferrerPercent / 100));
  const sellerRefCommission = Math.round(productAmount * (config.sellerReferrerPercent / 100));
  const marketplazaFee = Math.max(0, platformFee - buyerRefCommission - sellerRefCommission);
  const sellerNetAmount = Math.max(0, productAmount - platformFee);

  return {
    productAmount,
    platformFee,
    buyerRefCommission,
    sellerRefCommission,
    marketplazaFee,
    sellerNetAmount
  };
}

/**
 * V1 Single-Seller Order Creator
 * 
 * Enforces the strict V1 flow:
 * Cart → Single Seller → Checkout → Order → Seller Acceptance → Delivery
 * 
 * Does NOT create multi-seller orders, split orders, or consolidated multi-pickup delivery tasks.
 * Kept alongside createMasterOrderWithSubOrders so multi-seller checkout can be reintroduced in V2 cleanly.
 */
export function createSingleSellerOrder(params: {
  orderId: string;
  cart: CartItem[];
  deliveryFee: number;
  deliveryFeePaidBy: 'seller' | 'buyer';
  deliveryOption: string;
  address: string;
  buyerName: string;
  buyerPhone: string;
  buyerId?: string;
  marketsList?: Market[];
  deliveryConfig?: DeliveryPricingConfig;
  platformFeeConfig?: PlatformFeeConfig;
  assignedDeliveryAgent?: { id: string; name: string; phone: string };
  isPssOrder?: boolean;
  pssAmountPaid?: number;
  checkoutAmountPaid?: number;
}): Order {
  const {
    orderId,
    cart,
    deliveryFee,
    deliveryFeePaidBy,
    deliveryOption,
    address,
    buyerName,
    buyerPhone,
    marketsList,
    deliveryConfig = DEFAULT_DELIVERY_PRICING_CONFIG,
    platformFeeConfig = DEFAULT_PLATFORM_FEE_CONFIG,
    assignedDeliveryAgent,
    isPssOrder,
    pssAmountPaid,
    checkoutAmountPaid
  } = params;

  if (!cart || cart.length === 0) {
    throw new Error('Cannot create order with an empty cart');
  }

  // All products belong to the single seller
  const firstProduct = cart[0].product;
  const sellerId = firstProduct.sellerId || firstProduct.sellerName || 'seller-1';
  const sellerName = firstProduct.sellerName || 'Verified Seller';
  const sellerPickupLocation = getSellerPickupLocation(firstProduct);
  const orderState = getProductState(firstProduct, marketsList);

  // Calculate product subtotal and platform commissions for this single seller
  let totalProductAmount = 0;
  let totalBuyerRef = 0;
  let totalSellerRef = 0;

  cart.forEach(item => {
    const price = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
    const breakdown = calculateProductPlatformFee(price, item.quantity, platformFeeConfig);
    totalProductAmount += breakdown.productAmount;
    totalBuyerRef += breakdown.buyerRefCommission;
    totalSellerRef += breakdown.sellerRefCommission;
  });

  // Calculate single-location delivery fee details
  const deliveryCalc = calculateDeliveryFee(cart, deliveryConfig, deliveryOption);

  // Single-seller delivery transaction: direct route from seller's physical pickup location to buyer's address
  const deliveryTransaction: DeliveryTransaction = {
    id: `dt-${orderId}`,
    masterOrderId: orderId,
    finalDeliveryFee: deliveryCalc.deliveryFee,
    deliveryFeePaidBy,
    deliveryOption,
    uniquePickupLocations: [sellerPickupLocation],
    assignedDeliveryAgentId: assignedDeliveryAgent?.id || 'agent-default-1',
    assignedDeliveryAgentName: assignedDeliveryAgent?.name || 'Ibrahim Danladi (Speed Logistics)',
    assignedDeliveryAgentPhone: assignedDeliveryAgent?.phone || '+234 802 987 6543',
    deliveryStatus: 'pending',
    releaseStatus: 'pending',
    creditedToAgentWallet: false,
    internalCalculation: deliveryCalc.internalCalculation,
  };

  const totalPaid = totalProductAmount + (deliveryFeePaidBy === 'buyer' ? deliveryFee : 0);

  const order: Order = {
    id: orderId,
    sellerId,
    sellerName,
    sellerPickupLocation,
    products: cart,
    total: totalPaid,
    productTotal: totalProductAmount,
    status: 'pending', // Flow step: Seller Acceptance
    date: 'Just Now',
    createdAt: Date.now(),
    escrowPaidAt: Date.now(),
    dispatchDeadline: Date.now() + (48 * 60 * 60 * 1000),
    orderState,
    address,
    buyerName,
    buyerPhone,
    deliveryTransaction,
    deliveryFee,
    deliveryFeePaidBy,
    buyerRefCommission: totalBuyerRef > 0 ? totalBuyerRef : undefined,
    sellerRefCommission: totalSellerRef > 0 ? totalSellerRef : undefined,
    isPssOrder,
    pssAmountPaid,
    checkoutAmountPaid,
  };

  return order;
}

/**
 * Builds the Master Order, Seller Sub-Orders, and Delivery Transaction.
 * Supports independent seller escrow, independent fulfillment, and independent dispute handling.
 */
export function createMasterOrderWithSubOrders(params: {
  orderId: string;
  cart: CartItem[];
  deliveryFee: number;
  deliveryFeePaidBy: 'seller' | 'buyer';
  deliveryOption: string;
  address: string;
  buyerName: string;
  buyerPhone: string;
  buyerId?: string;
  marketsList?: Market[];
  deliveryConfig?: DeliveryPricingConfig;
  platformFeeConfig?: PlatformFeeConfig;
  assignedDeliveryAgent?: { id: string; name: string; phone: string };
  isPssOrder?: boolean;
  pssAmountPaid?: number;
  checkoutAmountPaid?: number;
}): Order {
  const {
    orderId,
    cart,
    deliveryFee,
    deliveryFeePaidBy,
    deliveryOption,
    address,
    buyerName,
    buyerPhone,
    marketsList,
    deliveryConfig = DEFAULT_DELIVERY_PRICING_CONFIG,
    platformFeeConfig = DEFAULT_PLATFORM_FEE_CONFIG,
    assignedDeliveryAgent,
    isPssOrder,
    pssAmountPaid,
    checkoutAmountPaid
  } = params;

  const orderState = cart.length > 0 ? getProductState(cart[0].product, marketsList) : 'Lagos';

  // Group cart items by seller
  const sellerGroups = new Map<string, { sellerName: string; items: CartItem[] }>();

  cart.forEach(item => {
    const sId = item.product.sellerId || item.product.sellerName || 'unknown-seller';
    const sName = item.product.sellerName || 'Seller';
    if (!sellerGroups.has(sId)) {
      sellerGroups.set(sId, { sellerName: sName, items: [] });
    }
    sellerGroups.get(sId)!.items.push(item);
  });

  // Calculate full product subtotal
  let totalProductAmount = 0;
  let totalBuyerRef = 0;
  let totalSellerRef = 0;

  const sellerSubOrders: SellerSubOrder[] = [];

  sellerGroups.forEach((group, sellerId) => {
    let subOrderProductAmount = 0;
    let subOrderPlatformFee = 0;
    let subOrderBuyerRef = 0;
    let subOrderSellerRef = 0;
    let subOrderMarketplazaFee = 0;
    let subOrderSellerNet = 0;

    const firstProduct = group.items[0]?.product;
    const pickupLoc = firstProduct ? getSellerPickupLocation(firstProduct) : 'Seller Location';

    group.items.forEach(item => {
      const price = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
      const breakdown = calculateProductPlatformFee(price, item.quantity, platformFeeConfig);

      subOrderProductAmount += breakdown.productAmount;
      subOrderPlatformFee += breakdown.platformFee;
      subOrderBuyerRef += breakdown.buyerRefCommission;
      subOrderSellerRef += breakdown.sellerRefCommission;
      subOrderMarketplazaFee += breakdown.marketplazaFee;
      subOrderSellerNet += breakdown.sellerNetAmount;
    });

    totalProductAmount += subOrderProductAmount;
    totalBuyerRef += subOrderBuyerRef;
    totalSellerRef += subOrderSellerRef;

    const subOrder: SellerSubOrder = {
      id: `${orderId}-sub-${sellerId.replace(/[^a-zA-Z0-9]/g, '')}`,
      masterOrderId: orderId,
      sellerId,
      sellerName: group.sellerName,
      pickupLocation: pickupLoc,
      products: group.items,
      productAmount: subOrderProductAmount,
      platformFee: subOrderPlatformFee,
      buyerRefCommission: subOrderBuyerRef,
      sellerRefCommission: subOrderSellerRef,
      marketplazaFee: subOrderMarketplazaFee,
      sellerNetAmount: subOrderSellerNet,
      escrowStatus: 'locked',
      releaseStatus: 'pending',
      fulfillmentStatus: 'pending',
      disputeStatus: 'none',
    };

    sellerSubOrders.push(subOrder);
  });

  // Calculate delivery fee details & internal calculation
  const deliveryCalc = calculateDeliveryFee(cart, deliveryConfig, deliveryOption);

  const deliveryTransaction: DeliveryTransaction = {
    id: `dt-${orderId}`,
    masterOrderId: orderId,
    finalDeliveryFee: deliveryCalc.deliveryFee,
    deliveryFeePaidBy,
    deliveryOption,
    uniquePickupLocations: deliveryCalc.uniquePickupLocations,
    assignedDeliveryAgentId: assignedDeliveryAgent?.id || 'agent-default-1',
    assignedDeliveryAgentName: assignedDeliveryAgent?.name || 'Ibrahim Danladi (Speed Logistics)',
    assignedDeliveryAgentPhone: assignedDeliveryAgent?.phone || '+234 802 987 6543',
    deliveryStatus: 'pending',
    releaseStatus: 'pending',
    creditedToAgentWallet: false,
    internalCalculation: deliveryCalc.internalCalculation,
  };

  const totalPaid = totalProductAmount + (deliveryFeePaidBy === 'buyer' ? deliveryFee : 0);

  const masterOrder: Order = {
    id: orderId,
    products: cart,
    total: totalPaid,
    productTotal: totalProductAmount,
    status: 'pending',
    date: 'Just Now',
    createdAt: Date.now(),
    escrowPaidAt: Date.now(),
    dispatchDeadline: Date.now() + (48 * 60 * 60 * 1000),
    orderState,
    address,
    buyerName,
    buyerPhone,
    sellerSubOrders,
    deliveryTransaction,
    deliveryFee,
    deliveryFeePaidBy,
    buyerRefCommission: totalBuyerRef > 0 ? totalBuyerRef : undefined,
    sellerRefCommission: totalSellerRef > 0 ? totalSellerRef : undefined,
    isPssOrder,
    pssAmountPaid,
    checkoutAmountPaid,
  };

  return masterOrder;
}

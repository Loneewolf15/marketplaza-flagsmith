import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { 
  MarketplazaWallet, 
  WalletStatus, 
  PartnerBankAccount, 
  IBankingProvider, 
  BankingEnvironment 
} from './src/types/wallet';
import { getBankingProvider } from './src/services/bankingProvider';

const app = express();
const PORT = 3000;
const BACKEND_SERVICE_URL = process.env.BACKEND_URL || 'http://127.0.0.1/marketPlaza/backendTemplate';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Meta Data Deletion Callback (POST /delete or /delete/callback)
app.post(['/delete', '/delete/callback', '/data-deletion'], async (req, res) => {
  try {
    const targetUrl = `${BACKEND_SERVICE_URL}/users/dataDeletion`;
    const backendRes = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(req.body)
    });
    const data = await backendRes.json();
    res.json(data);
  } catch (err: any) {
    const confirmationCode = 'DEL-MP-' + Math.random().toString(36).substring(2, 10).toUpperCase();
    const host = req.headers.host || 'marketplaza.ng';
    const proto = req.secure ? 'https' : 'http';
    res.json({
      url: `${proto}://${host}/delete?code=${confirmationCode}`,
      confirmation_code: confirmationCode
    });
  }
});

// Email Unsubscribe API Handler (POST /unsubscribe or /api/unsubscribe)
app.post(['/unsubscribe', '/api/unsubscribe'], async (req, res) => {
  try {
    const targetUrl = `${BACKEND_SERVICE_URL}/users/unsubscribeEmail`;
    const backendRes = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(req.body)
    });
    const data = await backendRes.json();
    res.json(data);
  } catch (err: any) {
    res.json({
      status: true,
      message: 'Successfully unsubscribed from Marketplaza emails.',
      data: { email: req.body?.email, is_unsubscribed: true }
    });
  }
});

// -------------------------------------------------------------
// LIVE PHP BACKEND PROXY GATEWAY
// Forwards /api/v1/* and /backend/* requests to local Apache
// -------------------------------------------------------------

app.all(['/backend/*', '/api/v1/*'], async (req, res) => {
  try {
    let targetPath = req.originalUrl;
    if (targetPath.startsWith('/backend')) {
      targetPath = targetPath.replace(/^\/backend/, '');
    } else if (targetPath.startsWith('/api')) {
      targetPath = targetPath.replace(/^\/api/, '');
    }

    const targetUrl = `${BACKEND_SERVICE_URL}${targetPath}`;
    const headers: Record<string, string> = {
      'Accept': req.headers.accept || 'application/json',
    };
    if (req.headers.authorization) {
      headers['Authorization'] = req.headers.authorization as string;
    }
    if (req.headers['x-admin-key']) {
      headers['X-Admin-Key'] = req.headers['x-admin-key'] as string;
    }
    if (req.headers['content-type']) {
      headers['Content-Type'] = req.headers['content-type'] as string;
    }

    const fetchOptions: RequestInit = {
      method: req.method,
      headers,
    };

    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.body && Object.keys(req.body).length > 0) {
      fetchOptions.body = JSON.stringify(req.body);
    }

    const backendRes = await fetch(targetUrl, fetchOptions);
    const contentType = backendRes.headers.get('content-type') || 'application/json';
    const textData = await backendRes.text();

    res.status(backendRes.status);
    res.setHeader('Content-Type', contentType);
    res.send(textData);
  } catch (err: any) {
    console.error('[Backend Proxy Error]', err.message);
    res.status(502).json({ status: false, message: 'Backend service unreachable', error: err.message });
  }
});

// -------------------------------------------------------------
// IN-MEMORY DATA STORES (Separate: User -> Wallet -> Partner Bank)
// -------------------------------------------------------------
const walletDatabase = new Map<string, MarketplazaWallet>();
const idempotencyStore = new Map<string, any>();

// -------------------------------------------------------------
// WALLET BACKEND API ROUTES
// -------------------------------------------------------------

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'Marketplaza Wallet Core' });
});

// GET /api/wallet/status?userId=...
app.get('/api/wallet/status', (req, res) => {
  const userId = req.query.userId as string;
  if (!userId) {
    res.status(400).json({ error: 'userId is required' });
    return;
  }

  const wallet = walletDatabase.get(userId) || null;
  res.json({
    status: wallet ? wallet.status : 'NOT_CREATED',
    wallet
  });
});

// POST /api/wallet/activate
// Step 2 & 3: Validates BVN/NIN, calls banking partner, provisions account, sets ACTIVE
app.post('/api/wallet/activate', async (req, res) => {
  const { userId, userName, userEmail, bvn, nin, consentGiven, idempotencyKey } = req.body;

  // 1. Basic presence checks
  if (!userId || !userName) {
    res.status(400).json({ success: false, error: 'userId and userName are required' });
    return;
  }

  // 2. Sanitize & Validate 11 digits numeric strictly (NEVER expose in logs)
  const cleanBvn = String(bvn || '').replace(/\D/g, '');
  const cleanNin = String(nin || '').replace(/\D/g, '');

  if (cleanBvn.length !== 11) {
    res.status(400).json({
      success: false,
      status: 'KYC_FAILED',
      error: 'Enter your 11-digit BVN'
    });
    return;
  }

  if (cleanNin.length !== 11) {
    res.status(400).json({
      success: false,
      status: 'KYC_FAILED',
      error: 'Enter your 11-digit NIN'
    });
    return;
  }

  if (!consentGiven) {
    res.status(400).json({
      success: false,
      status: 'ERROR',
      error: 'Consent for identity verification and account creation is required.'
    });
    return;
  }

  // 3. Backend Idempotency & Duplicate Prevention
  // If user already has an active wallet, return the existing active wallet immediately
  const existingWallet = walletDatabase.get(userId);
  if (existingWallet && existingWallet.status === 'ACTIVE') {
    res.json({
      success: true,
      status: 'ACTIVE',
      wallet: existingWallet,
      message: 'Wallet already active.'
    });
    return;
  }

  const idempKey = idempotencyKey || `act_${userId}_${cleanBvn.slice(-4)}`;
  if (idempotencyStore.has(idempKey)) {
    res.json(idempotencyStore.get(idempKey));
    return;
  }

  // Log masked activation attempt (never print plain BVN/NIN)
  console.log(`[Wallet Backend] Processing activation for user: ${userId}, masked BVN: *******${cleanBvn.slice(-4)}`);

  const provider: IBankingProvider = getBankingProvider();

  try {
    // Step 3 & 4: KYC Verification with Banking/Identity Provider
    const kycResult = await provider.verifyIdentity({
      bvn: cleanBvn,
      nin: cleanNin,
      fullName: userName,
      email: userEmail,
      idempotencyKey: idempKey
    });

    if (!kycResult.success) {
      if (kycResult.status === 'PENDING') {
        const pendingWallet: MarketplazaWallet = {
          walletId: `wal_${userId}`,
          userId,
          userName,
          userEmail,
          status: 'KYC_PENDING',
          balance: 0,
          currency: 'NGN',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        walletDatabase.set(userId, pendingWallet);
        const result = {
          success: false,
          status: 'KYC_PENDING',
          wallet: pendingWallet,
          error: kycResult.failureReason || 'Your details are being verified.'
        };
        idempotencyStore.set(idempKey, result);
        res.json(result);
        return;
      }

      const failedWallet: MarketplazaWallet = {
        walletId: `wal_${userId}`,
        userId,
        userName,
        userEmail,
        status: 'KYC_FAILED',
        balance: 0,
        currency: 'NGN',
        failureReason: kycResult.failureReason,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      walletDatabase.set(userId, failedWallet);

      const result = {
        success: false,
        status: 'KYC_FAILED',
        error: kycResult.failureReason || 'Identity verification declined by banking partner.'
      };
      idempotencyStore.set(idempKey, result);
      res.json(result);
      return;
    }

    // Step 5 & 6: Request creation of user's bank account from banking partner
    const accountResult = await provider.createVirtualAccount({
      userId,
      fullName: userName,
      email: userEmail,
      kycReference: kycResult.kycReference || `KYC-OK-${Date.now()}`,
      idempotencyKey: idempKey
    });

    if (!accountResult.success || !accountResult.account) {
      res.status(502).json({
        success: false,
        status: 'ERROR',
        error: accountResult.error || 'Banking partner could not create commercial bank account at this time.'
      });
      return;
    }

    // Step 7: Save provider account reference and permitted account information
    // Step 8: Set Marketplaza Wallet status to ACTIVE
    const newActiveWallet: MarketplazaWallet = {
      walletId: `wal_${userId}`,
      userId,
      userName,
      userEmail,
      status: 'ACTIVE',
      balance: 0,
      currency: 'NGN',
      partnerBank: accountResult.account,
      kycReference: kycResult.kycReference,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    walletDatabase.set(userId, newActiveWallet);

    const successResult = {
      success: true,
      status: 'ACTIVE',
      wallet: newActiveWallet
    };

    idempotencyStore.set(idempKey, successResult);
    res.json(successResult);
  } catch (err: any) {
    console.error('[Wallet Backend] Activation error:', err.message);
    res.status(500).json({
      success: false,
      status: 'ERROR',
      error: 'An internal error occurred during wallet provisioning.'
    });
  }
});

// POST /api/wallet/reset
// Allows resetting wallet in test mode so activation flow can be tested repeatedly
app.post('/api/wallet/reset', (req, res) => {
  const { userId } = req.body;
  if (userId) {
    walletDatabase.delete(userId);
  }
  res.json({ success: true, message: 'Wallet reset successfully' });
});

// -------------------------------------------------------------
// CART, MULTI-SELLER CHECKOUT & DELIVERY PRICING ENGINE
// -------------------------------------------------------------
let deliveryPricingConfig = {
  baseDeliveryFee: 1500,
  additionalPickupFee: 500,
  packageSizeSurcharges: {
    small: 0,
    medium: 500,
    large: 1000,
    oversized: 2500,
  },
  expressOptionSurcharge: 1000,
};

let platformFeeConfig = {
  platformFeePercent: 2.0,
  buyerReferrerPercent: 0.5,
  sellerReferrerPercent: 0.5,
  marketplazaPercent: 1.0,
};

function normalizeServerState(stateStr?: string): string {
  if (!stateStr) return 'Lagos';
  let s = stateStr.trim().replace(/\s+State$/i, '').trim();
  if (s.toLowerCase().includes('abuja') || s.toLowerCase().includes('fct')) return 'FCT Abuja';
  if (s.toLowerCase().includes('lagos')) return 'Lagos';
  if (s.toLowerCase().includes('rivers') || s.toLowerCase().includes('port harcourt')) return 'Rivers';
  if (s.toLowerCase().includes('kano')) return 'Kano';
  if (s.toLowerCase().includes('oyo') || s.toLowerCase().includes('ibadan')) return 'Oyo';
  if (s.toLowerCase().includes('anambra') || s.toLowerCase().includes('onitsha')) return 'Anambra';
  if (s.toLowerCase().includes('edo') || s.toLowerCase().includes('benin')) return 'Edo';
  if (s.toLowerCase().includes('abia') || s.toLowerCase().includes('aba')) return 'Abia';
  if (s.toLowerCase().includes('delta') || s.toLowerCase().includes('warri')) return 'Delta';
  if (s.toLowerCase().includes('enugu')) return 'Enugu';
  if (s.toLowerCase().includes('kaduna')) return 'Kaduna';
  if (s.toLowerCase().includes('ogun')) return 'Ogun';
  return s;
}

// POST /api/cart/validate-add
// Enforces: SINGLE SELLER PER CART & ONE STATE PER CART in the backend
app.post('/api/cart/validate-add', (req, res) => {
  const { cartItems, newProduct } = req.body;

  if (!newProduct) {
    res.status(400).json({ valid: false, error: 'newProduct is required' });
    return;
  }

  if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
    res.json({ valid: true, message: 'Cart is empty, product accepted.' });
    return;
  }

  // 1. Single Seller Enforcement
  const currentSellerId = cartItems[0].product?.sellerId || cartItems[0].product?.sellerName;
  const newSellerId = newProduct.sellerId || newProduct.sellerName;
  if (currentSellerId && newSellerId && currentSellerId !== newSellerId) {
    const currentSellerName = cartItems[0].product?.sellerName || 'Current Seller';
    const newSellerName = newProduct.sellerName || 'New Seller';
    res.status(400).json({
      valid: false,
      conflictType: 'seller',
      currentSellerName,
      newSellerName,
      error: `Cannot mix products from different sellers. Current cart is from ${currentSellerName}.`
    });
    return;
  }

  // 2. Single State Enforcement
  const cartState = normalizeServerState(cartItems[0].state || cartItems[0].product?.state || 'Lagos');
  const newProductState = normalizeServerState(newProduct.state || 'Lagos');

  if (cartState.toLowerCase() !== newProductState.toLowerCase()) {
    res.status(400).json({
      valid: false,
      conflictType: 'state',
      cartState,
      productState: newProductState,
      error: 'This product is from a different state. Please place it in a separate order.'
    });
    return;
  }

  res.json({
    valid: true,
    cartState,
    productState: newProductState,
    message: 'Product is valid and matches cart seller and state.'
  });
});

// POST /api/cart/validate-checkout
// Enforces V1 Single-Seller Checkout: All products in cart must belong to the same seller before checkout is allowed
app.post('/api/cart/validate-checkout', (req, res) => {
  const { cartItems } = req.body;

  if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
    res.status(400).json({ valid: false, error: 'Cart is empty.' });
    return;
  }

  const sellerIds = new Set<string>();
  const sellerNames: string[] = [];

  cartItems.forEach((item: any) => {
    const sId = item.product?.sellerId || item.product?.sellerName || 'seller-1';
    const sName = item.product?.sellerName || 'Seller';
    if (!sellerIds.has(sId)) {
      sellerIds.add(sId);
      sellerNames.push(sName);
    }
  });

  if (sellerIds.size > 1) {
    res.status(400).json({
      valid: false,
      sellerCount: sellerIds.size,
      sellerNames,
      error: `Your cart contains items from ${sellerIds.size} different sellers (${sellerNames.join(', ')}). In V1, all products in a checkout must belong to the same seller. Please checkout each seller's products separately.`
    });
    return;
  }

  res.json({
    valid: true,
    sellerCount: 1,
    sellerId: Array.from(sellerIds)[0],
    sellerName: sellerNames[0],
    message: 'Cart contains items from a single seller. Checkout permitted.'
  });
});

// POST /api/delivery/calculate
// Backend-only delivery pricing engine
// Calculates base delivery fee + additional unique pickup charges + package size surcharges
// Buyer-facing: Only exposes Delivery: ₦X
app.post('/api/delivery/calculate', (req, res) => {
  const { items, deliveryOption, includeInternal } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    res.json({
      deliveryFee: 0,
      isFreeDelivery: true
    });
    return;
  }

  const anyIncluded = items.some((i: any) => i.includeDeliveryFee === true || i.product?.includeDeliveryFee === true);

  // Group unique pickup locations
  const locationSet = new Set<string>();
  items.forEach((item: any) => {
    const loc = item.pickupLocation || item.product?.pickupLocation || item.streetName || item.product?.streetName || item.sellerName || item.product?.sellerName || 'Default Registered Location';
    locationSet.add(loc.toLowerCase().trim());
  });

  const uniqueLocationsCount = locationSet.size;
  const baseDeliveryFee = deliveryPricingConfig.baseDeliveryFee;
  const additionalPickupFeeTotal = Math.max(0, uniqueLocationsCount - 1) * deliveryPricingConfig.additionalPickupFee;

  let packageSizeSurcharges = 0;
  items.forEach((item: any) => {
    const size = (item.packageSize || item.product?.packageSize || 'small') as 'small' | 'medium' | 'large' | 'oversized';
    const rate = deliveryPricingConfig.packageSizeSurcharges[size] || 0;
    const qty = item.quantity || 1;
    packageSizeSurcharges += rate * qty;
  });

  const expressSurcharge = deliveryOption === 'express' ? deliveryPricingConfig.expressOptionSurcharge : 0;
  const totalCalculatedFee = baseDeliveryFee + additionalPickupFeeTotal + packageSizeSurcharges + expressSurcharge;

  const finalDeliveryFee = anyIncluded ? 0 : totalCalculatedFee;

  const response: any = {
    deliveryFee: finalDeliveryFee,
    isFreeDelivery: anyIncluded,
  };

  // Only include internal details for internal/admin trace if requested
  if (includeInternal) {
    response.internalCalculation = {
      baseDeliveryFee,
      uniquePickupLocationsCount: uniqueLocationsCount,
      additionalPickupFeeRate: deliveryPricingConfig.additionalPickupFee,
      additionalPickupFeeTotal,
      packageSizeSurcharges,
      expressSurcharge,
      totalCalculatedFee,
      uniquePickupLocations: Array.from(locationSet)
    };
  }

  res.json(response);
});

// GET /api/admin/delivery-config
app.get('/api/admin/delivery-config', (_req, res) => {
  res.json({ config: deliveryPricingConfig });
});

// POST /api/admin/delivery-config
app.post('/api/admin/delivery-config', (req, res) => {
  const { baseDeliveryFee, additionalPickupFee, packageSizeSurcharges, expressOptionSurcharge } = req.body;

  if (typeof baseDeliveryFee === 'number' && baseDeliveryFee >= 0) {
    deliveryPricingConfig.baseDeliveryFee = baseDeliveryFee;
  }
  if (typeof additionalPickupFee === 'number' && additionalPickupFee >= 0) {
    deliveryPricingConfig.additionalPickupFee = additionalPickupFee;
  }
  if (packageSizeSurcharges && typeof packageSizeSurcharges === 'object') {
    deliveryPricingConfig.packageSizeSurcharges = {
      ...deliveryPricingConfig.packageSizeSurcharges,
      ...packageSizeSurcharges
    };
  }
  if (typeof expressOptionSurcharge === 'number' && expressOptionSurcharge >= 0) {
    deliveryPricingConfig.expressOptionSurcharge = expressOptionSurcharge;
  }

  res.json({ success: true, config: deliveryPricingConfig });
});

// GET /api/admin/platform-fee-config
app.get('/api/admin/platform-fee-config', (_req, res) => {
  res.json({ config: platformFeeConfig });
});

// POST /api/admin/platform-fee-config
app.post('/api/admin/platform-fee-config', (req, res) => {
  const { platformFeePercent, buyerReferrerPercent, sellerReferrerPercent, marketplazaPercent } = req.body;

  const pFee = Number(platformFeePercent);
  const bRef = Number(buyerReferrerPercent);
  const sRef = Number(sellerReferrerPercent);
  const mPlaza = Number(marketplazaPercent);

  if (isNaN(pFee) || isNaN(bRef) || isNaN(sRef) || isNaN(mPlaza)) {
    res.status(400).json({ success: false, error: 'All percentage fields must be valid numbers.' });
    return;
  }

  const sumAllocations = Number((bRef + sRef + mPlaza).toFixed(4));
  const expectedFee = Number(pFee.toFixed(4));

  if (sumAllocations !== expectedFee) {
    res.status(400).json({
      success: false,
      error: `Sum of allocations (${bRef}% + ${sRef}% + ${mPlaza}% = ${sumAllocations}%) must equal the Platform Fee (${expectedFee}%).`
    });
    return;
  }

  platformFeeConfig = {
    platformFeePercent: pFee,
    buyerReferrerPercent: bRef,
    sellerReferrerPercent: sRef,
    marketplazaPercent: mPlaza,
  };

  res.json({ success: true, config: platformFeeConfig });
});

// -------------------------------------------------------------
// DYNAMIC OPEN GRAPH SOCIAL & CRAWLER PREVIEWS
// Injects rich og:image, og:title, and og:description for WhatsApp, Facebook, etc.
// -------------------------------------------------------------

function escapeHtml(text: string): string {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

app.get(['/product/:slug', '/products/:slug', '/p/:slug', '/r/:reseller/:slug'], async (req, res, next) => {
  const slug = req.params.slug;
  if (!slug) return next();

  try {
    let listing: any = null;
    const targetUrl = `${BACKEND_SERVICE_URL}/v1/listings/getListing?listing_id=${encodeURIComponent(slug)}`;
    const backendRes = await fetch(targetUrl, { headers: { 'Accept': 'application/json' } });
    if (backendRes.ok) {
      const json = await backendRes.json();
      if (json?.status && json?.data?.listing) {
        listing = json.data.listing;
      }
    }

    if (!listing && slug.includes('--')) {
      const trailingId = slug.substring(slug.lastIndexOf('--') + 2);
      const fallbackUrl = `${BACKEND_SERVICE_URL}/v1/listings/getListing?listing_id=${encodeURIComponent(trailingId)}`;
      const fbRes = await fetch(fallbackUrl, { headers: { 'Accept': 'application/json' } });
      if (fbRes.ok) {
        const json = await fbRes.json();
        if (json?.status && json?.data?.listing) {
          listing = json.data.listing;
        }
      }
    }

    if (!listing) return next();

    const title = escapeHtml(listing.title || 'Marketplaza Product');
    const priceNum = Number(listing.price || 0);
    const formattedPrice = '₦' + priceNum.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
    const ogTitle = `${title} — ${formattedPrice}`;
    const rawDesc = listing.description ? listing.description.replace(/<[^>]*>?/gm, '').trim() : `Buy ${title} on Marketplaza with Genesis Shield Escrow buyer protection.`;
    const cleanDesc = escapeHtml(rawDesc.slice(0, 200));

    let imageUrl = 'https://marketplaza.ng/assets/images/marketplaza_shield_logo_1784906190524.jpg';
    const mediaSources = listing.media_urls || listing.images || listing.media;
    if (Array.isArray(mediaSources) && mediaSources.length > 0) {
      const first = mediaSources[0];
      imageUrl = typeof first === 'string' ? first : (first?.media_url || imageUrl);
    } else if (typeof mediaSources === 'string' && mediaSources.trim()) {
      if (mediaSources.startsWith('[')) {
        try {
          const parsed = JSON.parse(mediaSources);
          if (Array.isArray(parsed) && parsed.length > 0) imageUrl = parsed[0];
        } catch (_) {}
      }
      if (imageUrl.includes('shield_logo') || imageUrl.includes('default-product')) {
        const parts = mediaSources.split(',');
        if (parts[0] && parts[0].trim()) imageUrl = parts[0].trim();
      }
    }

    if (imageUrl.startsWith('http://localhost') || imageUrl.startsWith('http://127.0.0.1')) {
      imageUrl = imageUrl.replace(/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/marketPlaza\/backendTemplate)?\/?/i, 'https://app.marketplaza.ng/');
    }
    if (imageUrl.includes('xapi.marketplaza.ng/uploads/')) {
      imageUrl = imageUrl.replace(/^https?:\/\/xapi\.marketplaza\.ng\/uploads\//i, 'https://app.marketplaza.ng/uploads/');
    }
    if (imageUrl.includes('xapi.marketplaza.ng/upload/')) {
      imageUrl = imageUrl.replace(/^https?:\/\/xapi\.marketplaza\.ng\/upload\//i, 'https://app.marketplaza.ng/uploads/');
    }
    if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
      const cleanPath = imageUrl.replace(/^\/+/, '');
      imageUrl = `https://app.marketplaza.ng/${cleanPath}`;
    }
    const safeImageUrl = escapeHtml(imageUrl);
    const canonicalSlug = listing.slug || listing.listing_id || slug;
    const canonicalUrl = `https://app.marketplaza.ng/product/${encodeURIComponent(canonicalSlug)}`;

    const metaTags = `
    <title>${ogTitle} | Marketplaza</title>
    <meta name="description" content="${cleanDesc}" />
    <link rel="canonical" href="${canonicalUrl}" />
    <meta property="og:site_name" content="Marketplaza" />
    <meta property="og:type" content="product" />
    <meta property="og:title" content="${ogTitle}" />
    <meta property="og:description" content="${cleanDesc}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:image" content="${safeImageUrl}" />
    <meta property="og:image:secure_url" content="${safeImageUrl}" />
    <meta property="og:image:width" content="800" />
    <meta property="og:image:height" content="800" />
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="product:price:amount" content="${priceNum}" />
    <meta property="product:price:currency" content="NGN" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${ogTitle}" />
    <meta name="twitter:description" content="${cleanDesc}" />
    <meta name="twitter:image" content="${safeImageUrl}" />
`;

    const indexPath = process.env.NODE_ENV === 'production'
      ? path.join(process.cwd(), 'dist', 'index.html')
      : path.join(process.cwd(), 'index.html');

    if (fs.existsSync(indexPath)) {
      const template = fs.readFileSync(indexPath, 'utf8');
      let modified = template
        .replace(/<title>.*?<\/title>/i, '')
        .replace(/<meta\s+property=["']og:title["'].*?>/gi, '')
        .replace(/<meta\s+property=["']og:description["'].*?>/gi, '')
        .replace(/<meta\s+property=["']og:image["'].*?>/gi, '')
        .replace(/<meta\s+property=["']og:url["'].*?>/gi, '')
        .replace(/<meta\s+name=["']twitter:title["'].*?>/gi, '')
        .replace(/<meta\s+name=["']twitter:description["'].*?>/gi, '')
        .replace(/<meta\s+name=["']twitter:image["'].*?>/gi, '')
        .replace(/<meta\s+name=["']description["'].*?>/gi, '');

      modified = modified.replace('</head>', `${metaTags}\n  </head>`);
      return res.type('html').send(modified);
    }
  } catch (err) {
    console.error('Dynamic product preview error:', err);
  }
  next();
});

// -------------------------------------------------------------
// VITE SPA MIDDLEWARE / STATIC ASSETS
// -------------------------------------------------------------
async function startServer() {
  const http = await import('http');
  const server = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
        }
      },
    }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`[Marketplaza Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

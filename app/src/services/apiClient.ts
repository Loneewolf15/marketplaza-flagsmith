import type { ArtisanProfile, ArtisanApplicationPayload, ArtisansSearchResponse } from '../types';

/**
 * Marketplaza Unified API Client
 * Connects the React SPA to the PHP TraversyMVC backend API.
 * Strict No Emoji Compliance: Only clean typographic labels.
 */

export interface ApiResponse<T = any> {
  status: boolean;
  message?: string;
  data?: T;
  errors?: any;
  timestamp?: number;
  [key: string]: any;
}

const PRODUCTION_HOSTS = [
  'app.marketplaza.ng',
  'app.marketplaza.app',
  'marketplazapwa.vercel.app',
  'marketplaza.ng',
  'www.marketplaza.ng',
];

const LIVE_API = 'https://xapi.marketplaza.ng/v1';
const LOCAL_API = '/api/v1';

/**
 * Resolve the API base URL lazily at call-time — never at module-load time.
 *
 * Production hostnames  ->  https://xapi.marketplaza.ng/v1
 * localhost / other     ->  /api/v1  (proxied by Vite dev server to XAMPP)
 *
 * Evaluated per-request so SSR module initialisation never caches a stale
 * "/api/v1" value that then persists inside the browser singleton.
 */
function resolveBaseUrl(): string {
  // Guard: if window is not yet available (SSR pre-render), do NOT cache.
  if (typeof window === 'undefined' || !window.location) {
    return LOCAL_API;
  }

  const hostname = window.location.hostname;

  // On localhost, Vite dev server proxies /api/v1 -> local backend.
  // On app.marketplaza.ng and Vercel deployments, Vercel rewrites /api/v1 -> https://xapi.marketplaza.ng/v1.
  // Using same-origin /api/v1 eliminates cross-origin browser CORS preflights and WAF challenges completely.
  if (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === 'app.marketplaza.ng' ||
    hostname.endsWith('.vercel.app') ||
    hostname.endsWith('.marketplaza.app')
  ) {
    return LOCAL_API;
  }

  const isProduction = PRODUCTION_HOSTS.some(
    (h) => hostname === h || hostname.endsWith(`.${h}`)
  );

  return isProduction ? LIVE_API : LOCAL_API;
}

export class ApiClient {
  /**
   * Base URL is resolved lazily on every request so a module that was
   * pre-evaluated during SSR/build never caches the wrong origin.
   * No constructor assignment — getter always reads window.location live.
   */
  private get baseUrl(): string {
    return resolveBaseUrl();
  }

  /** Expose which API root is active — useful for debugging */
  public getBaseUrl(): string {
    return resolveBaseUrl();
  }

  public getAuthToken(): string | null {
    try {
      const direct = localStorage.getItem('marketplaza_auth_token') || sessionStorage.getItem('marketplaza_auth_token');
      if (direct) return direct;

      const altToken = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (altToken) return altToken;

      const savedAuth = localStorage.getItem('marketplaza_auth_state');
      if (savedAuth) {
        const parsed = JSON.parse(savedAuth);
        if (parsed?.token) return parsed.token;
        if (parsed?.user?.token) return parsed.user.token;
        if (parsed?.user?.access_token) return parsed.user.access_token;
      }
      return null;
    } catch {
      return null;
    }
  }

  public setAuthToken(token: string, persist: boolean = true): void {
    try {
      if (persist) {
        localStorage.setItem('marketplaza_auth_token', token);
      } else {
        sessionStorage.setItem('marketplaza_auth_token', token);
      }
    } catch {
      // Storage access blocked or unavailable
    }
  }

  public clearAuthToken(): void {
    try {
      localStorage.removeItem('marketplaza_auth_token');
      sessionStorage.removeItem('marketplaza_auth_token');
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      localStorage.removeItem('marketplaza_auth_state');
      sessionStorage.removeItem('marketplaza_auth_state');
      localStorage.removeItem('marketplaza_user_session');
      sessionStorage.removeItem('marketplaza_user_session');
      localStorage.removeItem('marketplaza_active_user');
      sessionStorage.removeItem('marketplaza_active_user');
    } catch {
      // Storage access blocked or unavailable
    }
  }

  private getAuthHeader(): Record<string, string> {
    const token = this.getAuthToken();
    if (token) {
      return { 'Authorization': `Bearer ${token}` };
    }
    return {};
  }

  public async request<T = any>(
    endpoint: string, 
    options: RequestInit & { timeoutMs?: number } = {}
  ): Promise<ApiResponse<T>> {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${this.baseUrl}${cleanEndpoint}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      ...this.getAuthHeader(),
      ...((options.headers as Record<string, string>) || {})
    };

    const timeoutMs = options.timeoutMs ?? 60000; // Default 60 seconds (1 minute) timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: options.signal || controller.signal
      });

      clearTimeout(timeoutId);

      let data: any;
      const rawText = await response.text();
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      if (!data || typeof data !== 'object') {
        const preview = rawText ? rawText.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140) : '';
        return {
          status: false,
          message: preview
            ? `Server returned non-JSON (HTTP ${response.status}): ${preview}`
            : `Empty or invalid server response (HTTP ${response.status}). Please try again.`,
          data: undefined
        };
      }

      // Handle TraversyMVC response normalization
      if (typeof data.status === 'undefined') {
        data.status = response.ok;
      } else if (typeof data.status === 'string') {
        data.status = data.status.toLowerCase() === 'success' || data.status === '200' || data.status === 'true';
      }

      if (!data.status && !data.message && data.errors) {
        data.message = Array.isArray(data.errors) ? data.errors.join(', ') : String(data.errors);
      }

      return data as ApiResponse<T>;
    } catch (err: any) {
      clearTimeout(timeoutId);
      const isTimeout = err.name === 'AbortError' || err.message?.includes('aborted');
      return {
        status: false,
        message: isTimeout 
          ? 'Something unable occurred. Please try again later.' 
          : (err.message || 'Network error connecting to Marketplaza API'),
        data: undefined
      };
    }
  }

  public get<T = any>(endpoint: string, params?: Record<string, any>, options?: RequestInit & { timeoutMs?: number }): Promise<ApiResponse<T>> {
    let url = endpoint;
    if (params) {
      const query = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) query.append(k, String(v));
      });
      const qStr = query.toString();
      if (qStr) url += (url.includes('?') ? '&' : '?') + qStr;
    }
    return this.request<T>(url, { ...(options || {}), method: 'GET' });
  }

  public post<T = any>(endpoint: string, data?: any, options?: RequestInit & { timeoutMs?: number }): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...(options || {}),
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined
    });
  }

  public put<T = any>(endpoint: string, data?: any, options?: RequestInit & { timeoutMs?: number }): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, {
      ...(options || {}),
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined
    });
  }

  public delete<T = any>(endpoint: string, options?: RequestInit & { timeoutMs?: number }): Promise<ApiResponse<T>> {
    return this.request<T>(endpoint, { ...(options || {}), method: 'DELETE' });
  }

  // --- Auth & Profile ---
  public auth = {
    login: (usernameOrEmail: string, password: string) => 
      this.post('/users/loginfunc', { username: usernameOrEmail, email: usernameOrEmail, password }),
    register: (payload: { name: string; email: string; phone: string; password: string; role?: string; referral_code?: string }) =>
      this.post('/users/registerUser', { ...payload, confirm_password: payload.password }),
    verifyEmail: (token: string, email?: string) =>
      this.post('/users/verifyEmail', { token, otp: token, email }),
    resendVerificationOtp: (email: string) =>
      this.post('/users/resendVerificationOtp', { email }),
    heartbeat: () => this.post('/users/heartbeat', {}),
    getUser: () => this.get('/users/getUser'),
    changePassword: (currentPassword: string, newPassword: string, confirmPassword?: string) =>
      this.post('/users/changePassword', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword ?? newPassword
      }),
    logout: () => this.post('/users/logout'),
    socialLogin: (payload: { provider: string; id_token?: string; provider_user_id?: string; email?: string; name?: string }) =>
      this.post('/users/socialLogin', payload),
    linkSocialAccount: (payload: { provider: string; id_token?: string; access_token?: string; social_id?: string; provider_user_id?: string; email?: string; name?: string }) =>
      this.post('/users/linkSocialAccount', payload),
    updateProfile: (data: { name?: string; phone?: string; profile_pic_url?: string }) =>
      this.post('/users/updateProfile', data),
    updateLocation: (data: { state: string; local_government_area: string; location?: string }) =>
      this.post('/users/updateLocation', data),
    getReferralMonetizationStatus: () =>
      this.get('/users/getReferralMonetizationStatus'),
    updateDateOfBirth: (dateOfBirth: string) =>
      this.post('/users/updateDateOfBirth', { date_of_birth: dateOfBirth })
  };

  // --- Physical Markets & Bazaars ---
  public markets = {
    getAllMarkets: () => this.get('/markets/getAllMarkets'),
    all: () => this.get('/markets/getAllMarkets'),
    getMarketsByState: (state: string) => this.get('/markets/getMarketsByState', { state }),
    getLocations: () => this.get('/markets/getLocations'),
    getMarket: (id: string) => this.get(`/markets/getMarketById`, { id }),
    requestMarket: (data: { market_name: string; market_type?: string; state: string; lga?: string; address?: string; landmark_details?: string; estimated_stalls?: number; reason?: string }) =>
      this.post('/markets/requestMarket', data),
    search: (query: string) => this.get('/markets/getAllMarkets', { q: query })
  };

  public shops = {
    getAllShops: (marketId?: string) => this.get('/shops/getAllShops', marketId ? { market_id: marketId } : undefined),
    createShop: (data: { shop_name: string; store_type?: 'physical' | 'online'; market_id?: string; stall_number?: string; operating_address?: string; locations?: unknown[]; description?: string }) =>
      this.post('/shops/createShop', data),
    editShop: (data: { shop_id: string; shop_name?: string; store_type?: 'physical' | 'online'; market_id?: string; stall_number?: string; operating_address?: string; locations?: unknown[] }) =>
      this.post('/shops/editShop', data),
    myShops: () => this.get('/shops/myShops'),
    publicProfile: (params: { user_id?: string; shop_id?: string; name?: string; viewer_id?: string }) =>
      this.get('/shops/publicProfile', params)
  };

  public social = {
    followUser: (followingId: string, followerId?: string) =>
      this.post('/social/followUser', { following_id: followingId, follower_id: followerId }),
    unfollowUser: (followingId: string, followerId?: string) =>
      this.post('/social/unfollowUser', { following_id: followingId, follower_id: followerId }),
    getFollowers: (userId: string, page = 1, limit = 20) =>
      this.get('/social/getFollowers', { user_id: userId, page, limit }),
    getFollowing: (userId: string, page = 1, limit = 20) =>
      this.get('/social/getFollowing', { user_id: userId, page, limit }),
    getUserProfile: (userId: string) =>
      this.get('/social/getUserProfile', { user_id: userId })
  };

  // --- Product Catalog, Search & Categories ---
  public listings = {
    getAllListings: (params?: { page?: number; limit?: number; category_id?: string; state?: string }) =>
      this.get('/listings/getAllListings', params),
    getListing: (id: string) => this.get('/listings/getListing', { id }),
    myListings: () => this.get('/listings/myListings'),
    getAllCategories: () => this.get('/listings/getAllCategories'),
    searchListings: (query: string, filters?: Record<string, any>) =>
      this.get('/listings/searchListings', { q: query, ...(filters || {}) }),
    foodstuffsMarket: (params?: any) => this.get('/listings/foodstuffsMarket', params),
    wholesaleCatalog: (params?: any) => this.get('/listings/wholesaleCatalog', params),
    campusClearance: (params?: any) => this.get('/listings/campusClearance', params),
    createListing: (data: any, options?: RequestInit & { timeoutMs?: number }) =>
      this.post('/listings/createListing', data, { timeoutMs: 60000, ...(options || {}) }),
    editListing: (data: any) => this.post('/listings/editListing', data),
    deleteListing: (id: string) => this.post('/listings/deleteListing', { listing_id: id })
  };

  public wishlists = {
    all: () => this.get('/wishlists/getAllWishlisted'),
    add: (listingId: string) => this.post('/wishlists/addToWishlist', { listing_id: listingId }),
    remove: (listingId: string) => this.post('/wishlists/removeFromWishlist', { listing_id: listingId })
  };

  // --- Digital Wallet ---
  public wallet = {
    getWallet: () => this.get('/wallets/getWallet'),
    fundWallet: (amount: number, reference?: string, method: string = 'card') =>
      this.post('/wallets/fundWallet', { 
        amount, 
        reference: reference || `FW_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        payment_method: method 
      }),
    getTransactions: (limit?: number) => this.get('/wallets/getTransactions', limit ? { limit } : undefined),
    settlementAccounts: () => this.get('/wallets/settlementAccounts'),
    addSettlementAccount: (data: { bank_code: string; account_number: string; account_name: string }) =>
      this.post('/wallets/addSettlementAccount', data),
    withdrawalFeePreview: (amount: number) =>
      this.get('/wallets/withdrawalFeePreview', { amount }),
    setPin: (pin: string, currentPin?: string, password?: string) =>
      this.post('/wallets/setPin', { pin, current_pin: currentPin, password }),
    verifyPin: (pin: string) =>
      this.post('/wallets/verifyPin', { pin }),
    pinStatus: () =>
      this.get('/wallets/pinStatus'),
    resolveAccount: (data: { bank_code: string; account_number: string }) =>
      this.post('/wallets/resolveAccount', data),
    withdraw: (data: { amount: number; bank_code: string; account_number: string; account_name?: string; pin?: string }) =>
      this.post('/wallets/withdraw', data)
  };

  // --- Payments (Bachs & External Gateways) ---
  public payments = {
    initialize: (data: { provider: string; amount: number; currency?: string; description?: string; callback_url?: string; metadata?: any }) =>
      this.post('/payments/initialize', { currency: 'NGN', ...data }),
    verify: (reference: string) => this.get(`/payments/verify/${encodeURIComponent(reference)}`)
  };

  // --- Business Verification (Feature-flagged for testers) ---
  public verifications = {
    submit: (data: Record<string, any>) => this.post('/verifications/submit', data),
    submitNin: (nin: string) => this.post('/verifications/submitNin', { nin_number: nin }),
    submitIdentity: (data: { bvn?: string; nin?: string }) => this.post('/verifications/submitIdentity', data),
    identityStatus: () => this.get('/verifications/identityStatus'),
    status: () => this.get('/verifications/status')
  };

  // --- Orders, Checkout & Escrow ---
  public orders = {
    checkout: (data: {
      listing_id?: string;
      variant_id?: string;
      quantity?: number;
      total_price?: number;
      delivery_address?: string;
      delivery_method?: string;
      payment_method?: string;
      cart_items?: any[];
      reseller_id?: string;
      client_order_id?: string;
      order_id?: string;
      buyer_name?: string;
      buyer_email?: string;
      buyer_phone?: string;
    }) => this.post('/orders/checkout', data),
    buyer: () => this.get('/orders/buyer'),
    seller: (params?: { page?: number; page_size?: number; status?: string; start_date?: string; end_date?: string }) => {
      const qs = new URLSearchParams();
      if (params?.page) qs.set('page', String(params.page));
      if (params?.page_size) qs.set('page_size', String(params.page_size));
      if (params?.status) qs.set('status', params.status);
      if (params?.start_date) qs.set('start_date', params.start_date);
      if (params?.end_date) qs.set('end_date', params.end_date);
      const q = qs.toString();
      return this.get(`/orders/seller${q ? '?' + q : ''}`);
    },
    emailSalesHistoryPdf: (payload: { preset?: 'last_30_days' | 'custom'; start_date?: string; end_date?: string }) =>
      this.post('/orders/emailSalesHistoryPdf', payload),
    updateStatus: (orderId: string, status: string) =>
      this.post(`/orders/updateOrderStatus/${encodeURIComponent(orderId)}`, { status }),
    claimExpiredDispatchRefund: (orderId: string) =>
      this.post('/orders/claimExpiredDispatchRefund', { order_id: orderId }),
    confirmDelivery: (orderId: string, otp?: string) =>
      this.post('/orders/confirmDelivery', { order_id: orderId, pickup_otp: otp }),
    verifyPickupOtp: (orderId: string, otp: string) =>
      this.post('/orders/verifyPickupOtp', { order_id: orderId, pickup_otp: otp }),
    getPickupQr: (orderId: string) =>
      this.get('/orders/pickupQr', { order_id: orderId }),
    verifyPickupQr: (orderId: string, code: string) =>
      this.post('/orders/verifyPickupQr', { order_id: orderId, code })
  };

  // --- Pay Small Small (PSS) ---
  public pss = {
    createPlan: (data: {
      listing_id: string;
      total_amount?: number;
      deposit_percent?: number;
      period_days?: number;
      plan_type?: string;
      total_installments?: number;
      installment_frequency?: string;
    }) => this.post('/pss/createPlan', {
      plan_type: 'solo',
      total_installments: 4,
      installment_frequency: 'weekly',
      ...data
    }),
    myPlans: () => this.get('/pss/myPlans'),
    getPlan: (planId: string) => this.get('/pss/getPlan', { pss_id: planId, plan_id: planId, id: planId }),
    payInstallment: (planId: string, amount: number) =>
      this.post('/pss/payInstallment', { pss_id: planId, plan_id: planId, amount, payment_method: 'wallet' })
  };

  // --- Messaging & Chat ---
  public chats = {
    startChat: (recipientId: string, listingId?: string) =>
      this.post('/chats/startChat', { recipient_id: recipientId, listing_id: listingId }),
    sendMessage: (chatId: string, message: string, metadata?: any) =>
      this.post('/chats/sendMessage', { chat_id: chatId, message, metadata_json: metadata ? JSON.stringify(metadata) : undefined }),
    getMessages: (chatId: string, limit?: number) =>
      this.get('/chats/getMessages', { chat_id: chatId, ...(limit ? { limit } : {}) }),
    myConversations: () => this.get('/chats/myConversations'),
    presence: (chatId: string, partnerId?: string) =>
      this.get('/chats/presence', { chat_id: chatId, ...(partnerId ? { partner_id: partnerId } : {}) }),
    getAutoReplySettings: () => this.get('/chats/getAutoReplySettings'),
    saveAutoReplySettings: (data: { enabled: boolean; away_message?: string; rules: Array<{ keywords: string[]; reply: string }> }) =>
      this.post('/chats/saveAutoReplySettings', data)
  };

  // --- Delivery Logistics ---
  public deliveries = {
    getNearbyAgents: (state?: string, lga?: string) =>
      this.get('/deliveries/getNearbyAgents', { ...(state ? { state } : {}), ...(lga ? { lga } : {}) }),
    estimateFee: (params: { pickup_state?: string; delivery_state?: string; pickup_lga?: string; delivery_lga?: string }) =>
      this.get('/deliveries/estimateFee', params),
    request: (data: { order_id: string; pickup_address: string; dropoff_address: string; delivery_fee?: number }) =>
      this.post('/deliveries/request', data),
    updateStatus: (data: { delivery_id: string; status: string; handoff_pin?: string }) =>
      this.post('/deliveries/updateStatus', data),
    registerAgent: (data: { vehicle_type: string; vehicle_plate_number: string; coverage_state?: string; coverage_lga?: string }) =>
      this.post('/deliveries/registerAgent', data)
  };

  // --- Billboard Ads ---
  public billboards = {
    active: () => this.get('/billboards/active'),
    myBillboards: () => this.get('/billboards/myBillboards'),
    adminApprove: (billboardId: string, decision: 'active' | 'rejected') =>
      this.post('/billboards/adminApprove', { billboard_id: billboardId, decision }),
    create: (data: {
      title: string;
      banner_url: string;
      destination_url?: string;
      duration_seconds?: number;
      budget: number;
    }) => this.post('/billboards/create', data)
  };

  // --- In-App Feedback & Telemetry ---
  public telemetry = {
    submitFeedback: (data: { category?: string; message?: string; comment?: string; rating?: number; contact_email?: string }) =>
      this.post('/feedback/submit', { 
        category: 'general',
        comment: data.comment || data.message || '',
        message: data.message || data.comment || '',
        rating: data.rating || 5,
        ...data 
      }),
    reportCrash: (data: { error_message: string; stack_trace?: string; app_version?: string; device_info?: string }) =>
      this.post('/crashes/report', data)
  };

  // --- Ratings & Reviews ---
  public reviews = {
    rateProduct: (data: { order_id: string; rating: number; review?: string }) =>
      this.post('/reviews/rateProduct', data),
    rateVendor: (data: { order_id: string; rating: number; review?: string }) =>
      this.post('/reviews/rateVendor', data),
    rateCustomer: (data: { order_id: string; rating: number; review?: string }) =>
      this.post('/reviews/rateCustomer', data),
    getUserRating: (userId: string, type?: 'vendor' | 'customer') =>
      this.get('/reviews/getUserRating', { user_id: userId, ...(type ? { type } : {}) }),
    getSellerReviews: (sellerId: string) =>
      this.get(`/reviews/getSellerReviews/${encodeURIComponent(sellerId)}`),
    getOrderRatings: (orderId: string) =>
      this.get(`/reviews/getOrderRatings/${encodeURIComponent(orderId)}`),
    reportReview: (reviewId: string, reason: string) =>
      this.post(`/reviews/reportReview/${encodeURIComponent(reviewId)}`, { reason }),
    // Seller reply to a rating (backend: reviews/replyRating)
    replyReview: (reviewId: string, reply: string) =>
      this.post('/reviews/replyRating', { rating_id: reviewId, reply }),
    getReviewStats: (targetType: string, targetId: string) =>
      this.get('/reviews/getReviewStats', { target_type: targetType, target_id: targetId })
  };


  // --- Notifications ---
  public notifications = {
    myNotifications: () => this.get('/notifications/myNotifications'),
    markAsRead: (id: string) => this.post('/notifications/markAsRead', { notification_id: id }),
    markAllAsRead: () => this.post('/notifications/markAsRead'),
    clearNotifications: (id?: string) => this.post('/notifications/clearNotifications', id ? { notification_id: id } : {}),
    getVapidPublicKey: () => this.get('/notifications/getVapidPublicKey'),
    subscribe: (subscription: any) => this.post('/notifications/subscribe', subscription),
    unsubscribe: (endpoint: string) => this.post('/notifications/unsubscribe', { endpoint })
  };

  // --- Resellers ---
  public resellers = {
    overview: () => this.get('/resellers/analytics'),
    analytics: () => this.get('/resellers/analytics'),
    allListings: () => this.get('/resellers/allListings'),
    activate: () => this.post('/resellers/activate'),
    earnings: () => this.get('/resellers/analytics'),
    trackClick: (listingId: string, resellerId: string) =>
      this.post('/resellers/trackClick', { listing_id: listingId, reseller_id: resellerId })
  };

  // --- Sponsored Ads (CPC) & Off-Site Social Ads ---
  public ads = {
    createCpcCampaign: (data: { listing_id: string; budget: number; cpc_rate?: number; daily_cap?: number }) =>
      this.post('/ads/createCpcCampaign', data),
    recordClick: (adId: string) => this.post('/ads/recordClick', { ad_id: adId }),
    myAds: () => this.get('/ads/myAds'),
    activeAds: () => this.get('/ads/activeAds'),
    createOffSite: (data: Record<string, any>) => this.post('/ads/createOffSite', data),
    myOffSite: () => this.get('/ads/myOffSite')
  };

  // --- WebRTC Voice Calls ---
  public calls = {
    initiate: (data: { recipient_id: string; chat_id?: string | null; offer_sdp: string; ice_candidates?: any[] }) =>
      this.post('/calls/initiate', data),
    incoming: () => this.get('/calls/incoming'),
    status: (callId: string) => this.get('/calls/status', { call_id: callId }),
    answer: (data: { call_id: string; answer_sdp: string; ice_candidates?: any[] }) =>
      this.post('/calls/answer', data),
    reject: (callId: string) => this.post('/calls/reject', { call_id: callId }),
    end: (callId: string) => this.post('/calls/end', { call_id: callId }),
    addIce: (callId: string, candidate: any) => this.post('/calls/addIce', { call_id: callId, candidate }),
    iceServers: () => this.get('/calls/iceServers')
  };

  // --- Leaderboard & Payday ---
  public leaderboard = {
    topEarners: (limit = 50) => this.get('/leaderboard/topEarners', { limit })
  };

  public payday = {
    status: () => this.get('/payday/status'),
    toggle: (enabled: boolean) => this.post('/payday/toggle', { enabled }),
    execute: () => this.post('/payday/execute')
  };

  // --- Artisan Service Bookings ---
  public serviceBookings = {
    create: (data: { artisan_id: string; service_title: string; description?: string; scheduled_date?: string; agreed_price?: number }) =>
      this.post('/serviceBookings/createBooking', data),
    myBookings: () => this.get('/serviceBookings/myBookings')
  };

  // --- Persistent Cart ---
  public cart = {
    getCart: () => this.get('/carts/getCart'),
    syncCart: (items: Array<{ listing_id: string; quantity: number; selected_options?: any }>) =>
      this.post('/carts/syncCart', { items }),
    clearCart: () => this.post('/carts/clearCart', {})
  };

  // --- Recommendations & Search ---
  public recommendations = {
    products: (limit = 20) => this.get('/recommendations/products', { page_size: limit, limit }),
    similar: (listingId: string, limit = 10) => this.get('/recommendations/similar', { listing_id: listingId, limit }),
    trackEvent: (listingId: string, eventType: string) =>
      this.post('/recommendations/trackEvent', { listing_id: listingId, event_type: eventType })
  };

  public search = {
    suggestions: (q: string) => this.get('/search/suggestions', { q }),
    popular: () => this.get('/search/popular'),
    history: () => this.get('/search/history')
  };

  // --- Partners ---
  public partners = {
    activate: () => this.post('/partners/activate'),
    dashboard: () => this.get('/partners/dashboard'),
    myMerchants: () => this.get('/partners/myMerchants')
  };

  // --- Product & Item Requests (Demands & Bids) ---
  public requests = {
    create: (data: {
      title: string;
      category?: string;
      budget?: number;
      target_market?: string;
      state?: string;
      lga?: string;
      urgency?: string;
      description?: string;
      media_urls?: string[];
      user_name?: string;
      user_phone?: string;
      user_email?: string;
    }) => this.post('/requests/create', data),
    all: (params?: { category?: string; state?: string; q?: string; status?: string; page?: number; limit?: number; seller_view?: number }) =>
      this.get('/requests/all', params),
    myRequests: () => this.get('/requests/myRequests'),
    submitQuote: (data: { request_id: string; quoted_price: number; delivery_timeline?: string; message?: string }) =>
      this.post('/requests/submitQuote', data),
    submitBid: (data: { request_id: string; quoted_price: number; delivery_timeline?: string; message?: string }) =>
      this.post('/requests/submitBid', data),
    getQuotes: (requestId: string) => this.get('/requests/getQuotes', { request_id: requestId }),
    getBids: (requestId: string) => this.get('/requests/bids', { request_id: requestId }),
    fulfill: (requestId: string) => this.post('/requests/fulfill', { request_id: requestId })
  };

  // --- Subscriptions & Quotas ---
  public subscriptions = {
    getPlans: () => this.get('/subscriptions/getPlans'),
    mySubscription: () => this.get('/subscriptions/mySubscription'),
    calculateRenewal: (planId?: string) => this.get('/subscriptions/calculateRenewal', { plan_id: planId }),
    upgrade: (planId: string, options?: { payment_method?: 'wallet' | 'bachs' | 'voucher'; payment_reference?: string; voucher_code?: string; auto_renew?: boolean; duration?: '1m' | '3m' | '6m' | '1y' }) =>
      this.post('/subscriptions/upgrade', { plan_id: planId, ...(options || {}) }),
    setAutoRenew: (autoRenew: boolean) => this.post('/subscriptions/setAutoRenew', { auto_renew: autoRenew })
  };

  public admin = {
    getAds: () => this.get('/admin/getAds'),
    reviewAd: (adId: string, decision: 'approved' | 'rejected', reason?: string) =>
      this.post('/admin/reviewAd', { ad_id: adId, decision, reason }),
    getBillboards: () => this.get('/admin/getBillboards'),
    getOffSiteAds: () => this.get('/admin/getOffSiteAds'),
    reviewOffSiteAd: (requestId: string, decision: 'processing' | 'completed' | 'rejected', notesOrReason?: string) =>
      this.post('/admin/reviewOffSiteAd', { request_id: requestId, decision, notes: notesOrReason, reason: notesOrReason }),
    addCategory: (data: { name: string; parent_id?: string; icon_url?: string }) =>
      this.post('/admin/addCategory', data),
    deleteCategory: (data: { category_id?: string; name?: string }) =>
      this.post('/admin/deleteCategory', data),
    dashboardStats: () => this.get('/admin/dashboardStats'),
    getReferralSettings: () => this.get('/admin/getReferralSettings'),
    updateReferralSettings: (payload: Record<string, any>) =>
      this.post('/admin/updateReferralSettings', payload),
    runReferralRetentionCheck: () =>
      this.post('/admin/runReferralRetentionCheck', {}),
    getWithdrawalSettings: () => this.get('/admin/getWithdrawalSettings'),
    updateWithdrawalSettings: (payload: {
      early_withdrawal_fee_enabled?: boolean;
      early_withdrawal_fee_type?: 'percent' | 'fixed';
      early_withdrawal_fee_value?: number;
      payout_day_of_month?: number;
    }) => this.post('/admin/updateWithdrawalSettings', payload),
    getCommissionSettings: () => this.get('/admin/getCommissionSettings'),
    updateCommissionSettings: (payload: {
      marketplaza_absorbs_processor_fee?: boolean;
      seller_referrer_commission_percent?: number;
      buyer_referrer_commission_percent?: number;
      subscription_referral_commission_percent?: number;
    }) => this.post('/admin/updateCommissionSettings', payload),
    saveSubscriptionPlan: (payload: {
      plan_id: string;
      name: string;
      price: number;
      platform_fee_percent: number;
      max_listings: number;
      is_coming_soon?: boolean;
      tagline?: string;
      features?: string[];
      price_3m?: number;
      price_6m?: number;
      price_1y?: number;
      discount_1m?: number;
      discount_3m?: number;
      discount_6m?: number;
      discount_1y?: number;
    }) => this.post('/admin/saveSubscriptionPlan', payload),
    updateFeatureFlags: (payload: {
      enable_testing_voucher?: boolean;
      require_business_verification?: boolean;
      whatsapp_bot_enabled?: boolean;
      delivery_handoff_pin_required?: boolean;
      bypass_delivery_otp_pin?: boolean;
      enable_delivery_agent_onboarding?: boolean;
    }) => this.post('/admin/updateFeatureFlags', payload)
  };

  public settings = {
    getPublicSettings: () => this.get('/settings/publicSettings'),
    getFeatureFlags: () => this.get('/settings/featureFlags'),
    allSettings: () => this.get('/settings/allSettings'),
    update: (data: any) => this.post('/settings/update', data)
  };

  // --- Artisans & Skilled Service Providers ---
  public artisans = {
    apply: (payload: ArtisanApplicationPayload) =>
      this.post<{ artisan_id: string; status: string }>('/artisans/apply', payload),
    myApplication: () =>
      this.get<ArtisanProfile>('/artisans/myApplication'),
    search: (params?: { q?: string; trade?: string; category?: string; state?: string; lga?: string }) =>
      this.get<ArtisansSearchResponse>('/artisans/search', params),
    getProfile: (artisanId: string) =>
      this.get<{ profile: ArtisanProfile }>('/artisans/getProfile', { artisan_id: artisanId })
  };

  // --- Disputes & Order Issues ---
  public disputes = {
    submitIssue: (payload: {
      orderID: string;
      userID?: string;
      sellerID?: string;
      reason?: string;
      description: string;
      image?: string;
      video?: string;
      evidence_photos?: string[];
    }) => this.post<{ dispute_id: string }>('/disputes/submitIssue', payload),
    myDisputes: () => this.get('/disputes/myDisputes'),
    getDispute: (disputeId: string) => this.get('/disputes/getDispute', { dispute_id: disputeId })
  };

  // --- Social Auto-Publishing (Meta / WhatsApp) ---
  public socialPublishing = {
    metaStatus: () => this.get('/socialPublishing/metaStatus'),
    // Facebook Login token -> the seller's Pages (no tokens come back)
    metaPages: (accessToken: string) => this.post('/socialPublishing/metaPages', { access_token: accessToken }),
    connectMeta: (data: { access_token: string; page_id: string }) =>
      this.post('/socialPublishing/connectMeta', data),
    disconnectMeta: () => this.post('/socialPublishing/disconnectMeta', {}),
    whatsappShareCard: (listingId: string) =>
      this.get('/socialPublishing/whatsappShareCard', { listing_id: listingId }),
  };

  // --- Engagement Analytics ---
  public analytics = {
    sessionStart: (data?: Record<string, any>) => this.post('/analytics/sessionStart', data || {}),
    heartbeat: (sessionId: string, data?: Record<string, any>) =>
      this.post('/analytics/heartbeat', { session_id: sessionId, ...(data || {}) }),
  };

  // --- User & Financial Data Exports ---
  public exports = {
    create: (data: { type: 'user_data' | 'payments' | 'transactions' | 'uploads'; format?: 'csv' | 'json'; filters?: Record<string, any> }) =>
      this.post('/exports/create', data),
    list: (limit = 20) => this.get('/exports/index', { limit }),
  };

  // --- WhatsApp & Telegram Bot Account Linking ---
  public bots = {
    linkAccount: (data: { channel: 'whatsapp' | 'telegram'; chat_id: string; identifier: string }) =>
      this.post('/bots/linkAccount', data),
    verifyOtp: (data: { channel: 'whatsapp' | 'telegram'; chat_id: string; otp: string }) =>
      this.post('/bots/verifyOtp', data),
  };

  // --- Personalized Feed ---
  public feed = {
    forYou: (params?: { page?: number; limit?: number }) => this.get('/feed/forYou', params),
  };
}

export const api = new ApiClient();

export const applyArtisan = (payload: ArtisanApplicationPayload) => api.artisans.apply(payload);
export const getMyArtisanApplication = () => api.artisans.myApplication();
export const searchArtisans = (params?: { q?: string; trade?: string; category?: string; state?: string; lga?: string }) => api.artisans.search(params);
export const getArtisanProfile = (id: string) => api.artisans.getProfile(id);

export default api;

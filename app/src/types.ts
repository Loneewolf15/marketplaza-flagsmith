export interface ProductVariantOption {
  name: string;
  values: string[];
}

export interface Product {
  id: string;
  name: string;
  slug?: string;
  /** Set when this pseudo-product represents a vendor quote on a buyer request */
  quoteId?: string;
  requestId?: string;
  price: number;
  category: string;
  image: string;
  images?: string[];
  video?: string;
  videoUrl?: string;
  marketId: string;
  marketName: string;
  sellerName: string;
  sellerId: string;
  sellerAvatar?: string;
  seller_profile_pic?: string;
  unitsSold: number;
  isVerified: boolean;
  isBusinessVerified?: boolean;
  isPremiumSeller?: boolean;
  isGenesisMember?: boolean;
  description: string;
  isSaved?: boolean;
  isPaused?: boolean;
  condition?: 'New' | 'Used - Like New' | 'Used - Good' | 'Refurbished';
  stock?: number;
  unitOfMeasure?: string;
  unit_of_measure?: string;
  minOrderQuantity?: number;
  min_order_quantity?: number;
  verticalType?: string;
  vertical_type?: string;
  itemCondition?: string;
  item_condition?: string;
  warrantyType?: string;
  warranty_type?: string;
  warrantyDurationDays?: number;
  warranty_duration_days?: number;
  isWholesaleEnabled?: boolean;
  post_to_facebook?: number | boolean;
  post_to_instagram?: number | boolean;
  is_wholesale_enabled?: boolean;
  isPerishable?: boolean;
  is_perishable?: boolean;
  inspectionWindowHours?: number;
  inspection_window_hours?: number;
  isStudentClearance?: boolean;
  is_student_clearance?: boolean;
  campusName?: string;
  campus_name?: string;
  hostelName?: string;
  hostel_name?: string;
  isBundle?: boolean;
  is_bundle?: boolean;
  bundleItemsSummary?: string;
  bundle_items_summary?: string;
  stallLocationDetails?: string;
  stall_location_details?: string;
  allowInStorePickup?: boolean;
  allow_in_store_pickup?: boolean;
  storeType?: 'verified_physical_shop' | 'online_home_vendor' | 'preorder_dropshipper' | 'digital_creator';
  store_type?: 'verified_physical_shop' | 'online_home_vendor' | 'preorder_dropshipper' | 'digital_creator';
  availabilityStatus?: 'in_stock' | 'preorder' | 'made_to_order';
  availability_status?: 'in_stock' | 'preorder' | 'made_to_order';
  fulfillmentType?: 'physical_delivery' | 'digital_download' | 'service_booking';
  fulfillment_type?: 'physical_delivery' | 'digital_download' | 'service_booking';
  leadTimeDays?: number;
  lead_time_days?: number;
  sizes?: string[];
  colors?: string[];
  variants?: ProductVariantOption[];
  allowResellers?: boolean;
  resellerCommission?: number;
  resellerProfit?: number;
  originalPrice?: number;
  discountPercent?: number;
  includeDeliveryFee?: boolean;
  estimatedDeliveryFee?: number;
  streetName?: string;
  location?: string;
  lga?: string;
  state?: string;
  packageSize?: 'small' | 'medium' | 'large' | 'oversized';
  weightKg?: number;
  dimensions?: { length?: number; width?: number; height?: number };
  pickupLocation?: string;
  createdAt?: number | string;
  // PSS (Pay Small Small) Attributes
  productType?: 'regular' | 'pss';
  isPss?: boolean;
  pssPrice?: number;
  pssDepositPercent?: 10 | 20 | 30 | 50 | number;
  pssPaymentPeriodDays?: 14 | 30 | 60 | number;
  pssPeriodDays?: number;
  allowBuyWithOthers?: boolean;
  bundleItems?: { name: string; quantity: string }[];
  activeCommunityCount?: number;
  categoryTag?: string;
  subtitle?: string;
  dailyRateText?: string;
  pssInstallmentFrequency?: 'daily' | 'weekly' | 'flexible' | string;
  allowDailyInstallments?: boolean;
}

// -------------------------------------------------------------
// PSS (PAY SMALL SMALL) SPECIFICATION TYPES
// -------------------------------------------------------------
export interface CommunityPssGroup {
  id: string;
  productId: string;
  product?: Product;
  productName?: string;
  productImage?: string;
  sellerName?: string;
  sellerId?: string;
  totalPrice?: number;
  depositPercent?: number;
  paymentPeriodDays?: number;
  title?: string;
  description?: string;
  creatorId?: string;
  creatorName?: string;
  creatorAvatar?: string;
  startDate?: string;
  finishDate?: string;
  participantsCount: number;
  status?: 'active' | 'completed' | 'expired';
  createdAt: number;
  totalContributed?: number;
  isUserJoined?: boolean;
  chatMessages?: {
    id: string;
    senderName: string;
    senderAvatar?: string;
    text: string;
    timestamp: string;
    isSystem?: boolean;
  }[];
}

export interface PssPaymentInstallment {
  id: string;
  amount: number;
  date: string;
  reference: string;
}

export interface UserPssPlan {
  id: string;
  userId?: string;
  userName?: string;
  productId: string;
  product?: Product;
  productName?: string;
  productImage?: string;
  sellerName?: string;
  sellerId?: string;
  type?: 'alone' | 'community';
  isCommunity?: boolean;
  communityGroupId?: string;
  totalPrice: number;
  depositPercent: number;
  depositAmount: number;
  amountPaid?: number;
  totalPaid?: number;
  installmentAmount?: number;
  installmentsPaidCount?: number;
  paymentFrequency?: string;
  paymentPeriodDays?: number;
  periodDays?: number;
  startDate: string;
  dueDate?: string;
  targetCompletionDate?: string;
  status?: 'active' | 'completed' | 'cancelled';
  isCheckoutUnlocked?: boolean;
  isCheckoutCompleted?: boolean;
  orderId?: string;
  payments?: PssPaymentInstallment[];
  createdAt: number;
}

export interface Market {
  id: string;
  name: string;
  location: string;
  city: string;
  state: string;
  image: string;
  description: string;
  rating: number;
  sellersCount: number;
  marketType?: 'physical' | 'virtual';
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariants?: Record<string, string>;
  selectedSize?: string;
  selectedColor?: string;
  isPssCleared?: boolean;
  pssClearedPrice?: number;
  pssPlanId?: string;
}

export interface Transaction {
  id: string;
  type: 'deposit' | 'withdraw' | 'payment' | 'earning';
  amount: number;
  date: string;
  reference: string;
  description: string;
}

export interface SellerSubOrder {
  id: string;
  masterOrderId: string;
  sellerId: string;
  sellerName: string;
  pickupLocation: string;
  products: CartItem[];
  productAmount: number;
  platformFee: number;
  buyerRefCommission: number;
  sellerRefCommission: number;
  marketplazaFee: number;
  sellerNetAmount: number;
  escrowStatus: 'locked' | 'released' | 'refunded' | 'released_to_seller' | 'refunded_to_buyer' | 'disputed';
  releaseStatus: 'pending' | 'released' | 'refunded';
  fulfillmentStatus: 'pending' | 'accepted' | 'dispatched' | 'delivered' | 'completed' | 'cancelled' | 'rejected';
  disputeStatus: 'none' | 'disputed' | 'resolved' | 'resolved_seller' | 'resolved_buyer';
  disputeReason?: string;
  disputeDescription?: string;
  disputeImage?: string;
  disputeResolution?: 'keep_product' | 'refund';
  releasedAt?: number;
  acceptedAt?: number;
  dispatchedAt?: number;
  completedAt?: number;
}

export interface DeliveryTransaction {
  id: string;
  masterOrderId: string;
  finalDeliveryFee: number;
  deliveryFeePaidBy: 'seller' | 'buyer';
  deliveryOption: string;
  uniquePickupLocations: string[];
  assignedDeliveryAgentId?: string;
  assignedDeliveryAgentName?: string;
  assignedDeliveryAgentPhone?: string;
  deliveryStatus: 'pending' | 'assigned' | 'in_transit' | 'delivered' | 'completed' | 'cancelled';
  releaseStatus: 'pending' | 'released';
  creditedToAgentWallet: boolean;
  agentWalletCreditedAt?: number;
  internalCalculation?: {
    baseDeliveryFee: number;
    uniquePickupLocationsCount: number;
    additionalPickupFeeRate: number;
    additionalPickupFeeTotal: number;
    packageSizeSurcharges: number;
    expressSurcharge: number;
    totalCalculatedFee: number;
  };
}

export interface DeliveryPricingConfig {
  baseDeliveryFee: number;
  additionalPickupFee: number;
  packageSizeSurcharges: {
    small: number;
    medium: number;
    large: number;
    oversized: number;
  };
  expressOptionSurcharge: number;
}

export const DEFAULT_DELIVERY_PRICING_CONFIG: DeliveryPricingConfig = {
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

export interface PlatformFeeConfig {
  platformFeePercent: number; // e.g. 2.0
  buyerReferrerPercent: number; // e.g. 0.5
  sellerReferrerPercent: number; // e.g. 0.5
  marketplazaPercent: number; // e.g. 1.0
}

export const DEFAULT_PLATFORM_FEE_CONFIG: PlatformFeeConfig = {
  platformFeePercent: 2.0,
  buyerReferrerPercent: 0.5,
  sellerReferrerPercent: 0.5,
  marketplazaPercent: 1.0,
};

export interface Order {
  id: string;
  products: CartItem[];
  total: number;
    totalPrice?: number;
  productTotal?: number;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled' | 'processing' | 'delivered' | 'completed' | 'disputed' | 'dispute_resolved';
  date: string;
    orderDate?: string;
    deliveryAddress?: string;
    trackingId?: string;
    escrowStatus?: string;
    deliveryOtp?: string;
  orderState?: string;
  sellerId?: string;
  sellerName?: string;
  sellerPickupLocation?: string;
  sellerSubOrders?: SellerSubOrder[];
  deliveryTransaction?: DeliveryTransaction;
  createdAt?: number | string;
  escrowPaidAt?: number;
  acceptedAt?: number;
  escrowReleasedAt?: number;
  dispatchDeadline?: number;
  address: string;
  buyerName?: string;
  buyerPhone?: string;
  disputeReason?: string;
  disputeDescription?: string;
  disputeImage?: string;
  disputeResolution?: 'keep_product' | 'refund';
  resellerId?: string;
  resellerName?: string;
  commissionAmount?: number;
  commissionStatus?: 'pending' | 'released' | 'cancelled';
  commissionsCredited?: boolean;
  buyerRefCommission?: number;
  sellerRefCommission?: number;
  deliveryFee?: number;
  deliveryFeePaidBy?: 'seller' | 'buyer';
  isPssOrder?: boolean;
  pssAmountPaid?: number;
  checkoutAmountPaid?: number;
  isSellerOrder?: boolean;
}

export interface AuthState {
  isAuthenticated: boolean;
  token?: string;
  user: {
    id: string;
    userId: string;
    marketplazaId: string;
    name: string;
    email: string;
    avatar: string;
    isVerified: boolean;
    isBusinessVerified?: boolean;
    sellerRole?: 'none' | 'regular' | 'premium';
    role?: string;
    isSeller?: boolean;
    isReseller?: boolean;
    /** Monthly reseller membership expiry from the server (null/undefined when never activated) */
    resellerExpiresAt?: string | null;
    isBuilder?: boolean;
    isBusinessPartner?: boolean;
    businessCategory?: string;
    businessLocation?: string;
    builderRank?: string;
    pendingBuilderEarnings?: number;
    availableBuilderEarnings?: number;
    deliveryRole?: 'none' | 'pending' | 'approved' | 'rejected';
    isGuest?: boolean;
    referredBy?: string;
    totalReferredCount?: number;
    phone?: string;
    location?: string;
    state?: string;
    local_government_area?: string;
    lga?: string;
  } | null;
  step: 'splash' | 'onboarding' | 'welcome' | 'signup' | 'login' | 'verification' | 'forgot_password' | 'reset_password' | 'authenticated';
}

export interface ReferralRecord {
  id: string;
  referrerUserId: string;
  referredUserId: string;
  referredUserName: string;
  registrationDate: string;
  active: boolean;
}

export interface ProductReview {
  id: string;
  productId: string;
  buyerName: string;
  rating: number;
  text: string;
  date: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'Buyer' | 'Seller' | 'Reseller' | 'Delivery Agent' | 'Partner' | 'buyer' | 'seller' | 'reseller' | 'delivery_agent' | 'partner' | 'artisan';
  status: 'active' | 'suspended';
  joinedDate: string;
  avatar?: string;
  ordersCount?: number;
  totalOrders?: number;
  walletBalance?: number;
  isPartner?: boolean;
  isBuilder?: boolean;
  partnerRank?: string;
  artisanRole?: 'none' | 'pending' | 'approved' | 'rejected';
}

export interface DeliveryAgentAccount {
  id: string;
  name: string;
  location: string;
  phone: string;
  email?: string;
  vehicle?: string;
  vehicleType?: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  market?: string;
  assignedMarket?: string;
  completedDeliveries?: number;
  rating?: number;
  joinedDate?: string;
  selfieUrl?: string;
  governmentIdUrls?: string[];
  governmentIdType?: string;
  verificationStatus?: 'pending' | 'approved' | 'rejected';
  approvalDate?: string;
}

export interface BusinessVerificationRequest {
  id: string;
  sellerId: string;
  sellerName: string;
  businessLocation: string;
  businessPhone: string;
  shopPhotoUrl: string;
  selfieUrl: string;
  cacCertificateUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
  rejectionReason?: string;
}

export interface BuilderSeller {
  id: string;
  sellerName: string;
  shopName: string;
  sellerType: 'Regular Seller' | 'Premium Seller';
  category?: string;
  location?: string;
  status?: 'active' | 'inactive';
  marketName: string;
  gmvGenerated: number;
  joinedDate: string;
  itemsCount: number;
  overrideCommissionEarned: number;
}

export interface BuilderTeamMember {
  id: string;
  name: string;
  marketplazaId: string;
  rank: 'Bronze Builder' | 'Silver Builder' | 'Gold Master' | 'Market Director' | string;
  status: 'active' | 'pending';
  teamSellersCount: number;
  teamGmv: number;
  joinedDate: string;
  referralOverrideEarned: number;
}

export interface BuilderNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  type: 'builder' | 'seller' | 'rank' | 'earnings' | 'gmv';
  read: boolean;
}

// 7-TIER PARTNER & MILESTONE REWARD TYPES
export type PartnerRankTier = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface MilestoneReward {
  id: string;
  rankTier: PartnerRankTier;
  rankName: string;
  rewardTitle: string;
  rewardValue: string;
  cashAmount?: number; // Cash grant sent to payday earning card upon admin approval
  description: string;
  category: 'kit' | 'gadget' | 'tech' | 'retreat' | 'car' | 'office' | 'equity';
  status: 'locked' | 'in_progress' | 'qualified' | 'awarded';
  awardedDate?: string;
  awardedBy?: string;
  notes?: string;
  creditedToPayday?: boolean;
}

export interface PartnerRankDefinition {
  tier: PartnerRankTier;
  rank: string;
  badge: string;
  targetGmv: number;
  targetSellers: number;
  targetBuilders: number;
  targetPersonalGmv: number;
  targetTeamGmv: number;
  overridePercent: string;
  commissionPercent: string;
  milestoneReward: string;
  rewardValue: string;
  cashIncentive?: number; // Cash grant credited to payday earning card
  perks: string[];
}

export interface PartnerAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar?: string;
  marketplazaId: string;
  region: string;
  status: 'active' | 'suspended' | 'pending';
  joinedDate: string;
  currentRankTier: PartnerRankTier;
  currentRankName: string;
  directSellersCount: number;
  subPartnersCount: number;
  personalGmv: number;
  teamGmv: number;
  totalCommissionsEarned: number;
  pendingCommissions: number;
  progressToNextRank: number; // 0 - 100
  milestoneRewards: MilestoneReward[];
}

// Billboard MVP Types
export type BillboardAdType = 'product' | 'brand';
export type BillboardAdDuration = 7 | 14 | 30;
export type BillboardAdStatus = 'draft' | 'pending_review' | 'approved' | 'scheduled' | 'active' | 'paused' | 'completed' | 'rejected';

export interface BillboardCampaign {
  id: string;
  type: BillboardAdType;
  userId: string;
  userName: string;
  userEmail?: string;
  status: BillboardAdStatus;
  createdAt: string;
  durationDays: BillboardAdDuration;
  price: number; // in NGN / platform currency
  
  // Product Ad specific
  productId?: string;
  productName?: string;
  productPrice?: number;
  productImage?: string;
  productCategory?: string;
  productMarketName?: string;
  productSellerName?: string;

  // Brand Ad specific
  brandName?: string;
  headline?: string;
  tagline?: string;
  creativeUrl?: string;
  destinationUrl?: string;
  callToAction?: string;

  // Scheduling & Rotation
  orderIndex: number;
  startDate?: string;
  endDate?: string;
  rejectionReason?: string;

  // Real Analytics Foundation
  analytics: {
    impressions: number;
    clicks: number;
    spend: number;
  };
}

export interface BillboardPricingConfig {
  sevenDays: number;
  fourteenDays: number;
  thirtyDays: number;
  maxActiveAds: number;
  rotationIntervalSeconds: number;
}

// -------------------------------------------------------------
// SPONSORED PRODUCT (SELL) TYPES
// -------------------------------------------------------------
export type SponsoredProductStatus = 'draft' | 'pending_review' | 'approved' | 'active' | 'paused' | 'completed' | 'rejected';

export interface SponsoredProductAnalytics {
  impressions: number;
  validClicks: number;
  invalidClicks: number;
  ctr: number;
  spend: number;
  remainingBudget: number;
  salesAttributedCount?: number;
  salesAttributedRevenue?: number;
}

export interface SponsoredProductCampaign {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  productId: string;
  productName: string;
  productPrice: number;
  productImage: string;
  productCategory: string;
  productMarketName?: string;
  productSellerName?: string;
  budget: number; // e.g. 10,000 NGN
  cpc: number; // Default: 20 NGN
  status: SponsoredProductStatus;
  createdAt: string;
  startDate?: string;
  endDate?: string;
  rejectionReason?: string;
  analytics: SponsoredProductAnalytics;
}

// -------------------------------------------------------------
// OFF-SITE ADVERTISING (REACH) TYPES
// -------------------------------------------------------------
export type OffSiteAdType = 'product_post' | 'content_feature';
export type OffSiteAdStatus = 'draft' | 'submitted' | 'processing' | 'completed' | 'rejected';

export interface OffSiteAdRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  type: OffSiteAdType;
  packageName: string;
  price: number; // e.g. 50,000 or 100,000 NGN
  
  // Details collected
  productId?: string;
  productName?: string;
  businessName?: string;
  description: string;
  preferredChannels: string[]; // e.g. ['Instagram', 'TikTok', 'WhatsApp', 'Facebook']
  contactPhone?: string;
  contactEmail?: string;
  supportingMediaUrls?: string[];
  additionalInstructions?: string;
  
  status: OffSiteAdStatus;
  createdAt: string;
  approvedAt?: string;
  completedAt?: string;
  rejectionReason?: string;
  adminNotes?: string;
}

export interface OffSitePricingConfig {
  productPostPrice: number; // default 50,000 NGN
  contentFeaturePrice: number; // default 100,000 NGN
}

export interface SponsoredProductPricingConfig {
  defaultCpc: number; // default 20 NGN
  minBudget: number; // default 2,000 NGN
}

/** Live pricing from the server: admin settings + the Plus seller plan. Defaults apply only until it loads. */
export interface SubscriptionPricingConfig {
  premiumSellerMonthlyFee: number; // Plus seller plan monthly price (subscriptionplans.plan_plus.price_1m)
  resellerMonthlyFee: number;       // Reseller fee per membership term (setting reseller_activation_fee)
  partnerActivationFee: number;     // Partner activation fee (setting partner_activation_fee)
  resellerTermMonths: number;       // Reseller membership term (setting reseller_membership_months)
}

// -------------------------------------------------------------
// PRODUCT SHARE & ATTRIBUTION TYPES
// -------------------------------------------------------------
export type ShareDestination = 'whatsapp' | 'tiktok' | 'instagram' | 'facebook' | 'x' | 'telegram' | 'copy_link' | 'native_share' | 'download_media';

export interface ProductShareRecord {
  id: string;
  productId: string;
  productName: string;
  sellerId?: string;
  userId?: string;
  userName?: string;
  isReseller: boolean;
  resellerAttributed: boolean;
  resellerId?: string;
  destination: ShareDestination;
  shareUrl: string;
  hasVideo: boolean;
  mediaType: 'video' | 'image_card';
  timestamp: string;
}

// -------------------------------------------------------------
// USER PUBLIC PROFILE & FOLLOW TYPES
// -------------------------------------------------------------
export interface UserProfileInfo {
  id?: string;
  name: string;
  email?: string;
  marketplazaId?: string;
  avatar?: string;
  isVerified?: boolean;
  isBusinessVerified?: boolean;
  sellerRole?: 'none' | 'regular' | 'premium';
  isReseller?: boolean;
  isBuilder?: boolean;
  isBusinessPartner?: boolean;
  isGenesisMember?: boolean;
  location?: string;
  bio?: string;
  joinedDate?: string;
  followersCount?: number;
  followingCount?: number;
  artisanRole?: 'none' | 'pending' | 'approved' | 'rejected';
  storeType?: 'physical' | 'online';
  marketName?: string;
  stallNumber?: string;
  operatingAddress?: string;
  locationsCount?: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  type?: 'general' | 'seller_activity' | 'product' | 'restock' | 'order' | 'commission' | 'delivery' | 'ad_approval' | 'verification' | 'chat_message' | string;
  url?: string;
  data?: any;
  targetProductId?: string;
  targetSellerName?: string;
  targetUserId?: string;
  createdAt?: number;
}

export interface ProductRequest {
  request_id: string;
  user_id?: string;
  user_name: string;
  user_phone?: string;
  user_email?: string;
  title: string;
  category: string;
  budget: number;
  target_market?: string;
  state: string;
  lga?: string;
  urgency: 'immediate' | 'few_days' | 'flexible';
  description?: string;
  media_urls?: string[];
  status: 'open' | 'quoted' | 'fulfilled' | 'cancelled';
  bids_count: number;
  active_quotes?: number;
  created_at: string;
}

export interface RequestQuote {
  quote_id: string;
  request_id: string;
  vendor_id: string;
  vendor_name: string;
  quoted_price: number;
  delivery_timeline: string;
  message?: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
  vendor_phone?: string;
  vendor_avatar?: string;
}

export * from './types/wallet';

// -------------------------------------------------------------
// ARTISAN & SERVICE PROVIDER TYPES
// -------------------------------------------------------------

export type TradeCategory = 
  | 'carpenter'
  | 'baker'
  | 'electrician'
  | 'plumber'
  | 'tailor'
  | 'painter'
  | 'welder'
  | 'mechanic'
  | 'caterer'
  | 'other';

export interface ArtisanProfile {
  artisan_id: string;
  user_id: string;
  artisan_name?: string;
  artisan_email?: string;
  artisan_phone?: string;
  user_name?: string;
  user_email?: string;
  user_phone?: string;
  verification_tier?: string;
  trade_category: TradeCategory | string;
  service_title: string;
  business_name: string;
  bio?: string;
  skills?: string;
  callout_fee: number;
  hourly_rate?: number;
  coverage_state: string;
  coverage_lga?: string;
  service_address?: string;
  experience_years: number;
  rating?: number;
  reviews_count?: number;
  jobs_completed?: number;
  status: 'pending' | 'active' | 'inactive' | 'rejected' | 'suspended';
  admin_notes?: string | null;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ArtisanApplicationPayload {
  trade_category: string;
  service_title: string;
  business_name: string;
  bio?: string;
  skills?: string;
  callout_fee: number;
  hourly_rate?: number;
  coverage_state: string;
  coverage_lga?: string;
  service_address?: string;
  experience_years?: number;
}

export interface AdminArtisanReviewPayload {
  artisan_id: string;
  decision: 'approved' | 'rejected';
  notes?: string;
}

export interface ArtisansSearchResponse {
  total: number;
  artisans: ArtisanProfile[];
}

export interface ArtisansAdminListResponse {
  total: number;
  page: number;
  limit: number;
  data: (ArtisanProfile & { user_name?: string; user_email?: string; user_phone?: string })[];
}




import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Tag, Megaphone, Globe, Check, 
  ArrowRight, Search, Wallet, CheckCircle, AlertCircle,
  Play, Pause, ChevronRight, ShieldCheck, Sparkles,
  Layers, BarChart2, Radio, Send, Clock, RefreshCw, ExternalLink,
  Package
} from 'lucide-react';
import { 
  Product, 
  SponsoredProductCampaign, 
  OffSiteAdRequest, 
  BillboardCampaign, 
  BillboardPricingConfig,
  OffSitePricingConfig,
  SponsoredProductPricingConfig,
  AuthState,
  BillboardAdType,
  BillboardAdDuration
} from '../types';
import { formatPrice } from '../utils/currency';
import { ProcessingOverlay } from './ProcessingOverlay';
import { AdConfirmationModal } from './AdConfirmationModal';
import { ImageUploader } from './ImageUploader';
import { TransactionPinModal } from './TransactionPinModal';

interface MarketplazaAdsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'sell' | 'brand' | 'reach' | 'manager';
  products: Product[];
  walletBalance: number;
  currencySymbol: string;
  user: AuthState['user'];
  
  // Sponsored Product Props
  sponsoredCampaigns: SponsoredProductCampaign[];
  sponsoredPricingConfig: SponsoredProductPricingConfig;
  onCreateSponsoredCampaign: (campaign: {
    productId: string;
    productName: string;
    productPrice: number;
    productImage: string;
    productCategory: string;
    productMarketName?: string;
    productSellerName?: string;
    budget: number;
  }) => boolean;
  onPauseSponsoredCampaign?: (id: string) => void;
  onResumeSponsoredCampaign?: (id: string) => void;
  
  // Billboard Props
  billboardCampaigns: BillboardCampaign[];
  billboardPricingConfig: BillboardPricingConfig;
  onCreateBillboardCampaign: (campaign: {
    type: BillboardAdType;
    durationDays: BillboardAdDuration;
    price: number;
    productId?: string;
    productName?: string;
    productPrice?: number;
    productImage?: string;
    productCategory?: string;
    productMarketName?: string;
    productSellerName?: string;
    brandName?: string;
    headline?: string;
    tagline?: string;
    creativeUrl?: string;
    destinationUrl?: string;
    callToAction?: string;
  }) => boolean;
  onPauseBillboardCampaign?: (id: string) => void;
  onResumeBillboardCampaign?: (id: string) => void;
  
  // Off-Site Props
  offSiteRequests: OffSiteAdRequest[];
  offSitePricingConfig: OffSitePricingConfig;
  onCreateOffSiteRequest: (request: {
    type: 'product_post' | 'content_feature';
    packageName: string;
    price: number;
    productId?: string;
    productName?: string;
    businessName?: string;
    description: string;
    preferredChannels: string[];
    contactPhone?: string;
    contactEmail?: string;
    supportingMediaUrls?: string[];
    additionalInstructions?: string;
  }) => boolean;
  
  onNavigateToWalletDeposit?: () => void;
  showToast?: (msg: string) => void;
  theme?: 'light' | 'dark';
  isWalletActive?: boolean;
  onActivateWallet?: () => void;
}

export function MarketplazaAdsModal({
  isOpen,
  onClose,
  initialTab = 'sell',
  products,
  walletBalance,
  currencySymbol,
  user,
  sponsoredCampaigns,
  sponsoredPricingConfig,
  onCreateSponsoredCampaign,
  onPauseSponsoredCampaign,
  onResumeSponsoredCampaign,
  billboardCampaigns,
  billboardPricingConfig,
  onCreateBillboardCampaign,
  onPauseBillboardCampaign,
  onResumeBillboardCampaign,
  offSiteRequests,
  offSitePricingConfig,
  onCreateOffSiteRequest,
  onNavigateToWalletDeposit,
  showToast,
  theme = 'light',
  isWalletActive = true,
  onActivateWallet
}: MarketplazaAdsModalProps) {
  const [activeTab, setActiveTab] = useState<'sell' | 'brand' | 'reach' | 'manager'>(initialTab);

  // Safe user identification
  const currentUserId = (user as any)?.id || (user as any)?.marketplazaId || 'u2';

  // -------------------------------------------------------------
  // SPONSORED PRODUCT (SELL) STATE
  // -------------------------------------------------------------
  const [spStep, setSpStep] = useState<'select' | 'budget' | 'preview'>('select');
  const [spSelectedProductId, setSpSelectedProductId] = useState<string>('');
  const [spSearchQuery, setSpSearchQuery] = useState<string>('');
  const [spBudget, setSpBudget] = useState<number>(10000);
  const [spCustomBudget, setSpCustomBudget] = useState<string>('10000');

  // Only show products that belong to the seller for him to select and promote
  const sellerProducts = useMemo(() => {
    const rawUserId = (user as any)?.id ? String((user as any).id).trim() : '';
    const rawMpId = (user as any)?.marketplazaId ? String((user as any).marketplazaId).trim() : '';
    const rawUserName = user?.name ? user.name.trim().toLowerCase() : '';

    return products.filter(p => {
      if (p.isPaused) return false;

      // 1. Listings created by the seller or guest merchant in Seller Studio
      if (p.sellerId === 'guest' || p.sellerId === 'current_user' || p.sellerName === 'Guest Merchant (You)') {
        return true;
      }

      // 2. Direct ID or Marketplaza ID match with logged-in user
      if (rawUserId && p.sellerId && (p.sellerId.trim() === rawUserId || p.sellerId.trim() === `seller-${rawUserId}`)) {
        return true;
      }
      if (rawMpId && p.sellerId && p.sellerId.trim() === rawMpId) {
        return true;
      }

      // 3. Name match with logged-in user
      if (rawUserName && p.sellerName && p.sellerName.trim().toLowerCase() === rawUserName) {
        return true;
      }

      // 4. If the seller is in default SellTab merchant mode (Amina Textiles & Co. / Arewa Grain Merchants / s1 inventory)
      const isDefaultSellTabMerchant = !rawUserId || rawUserId === 'u2' || rawUserId === 'current_user' || 
        rawUserId === 'guest' || rawUserId === 's1' || rawUserId === 'seller-1' ||
        rawUserName === 'guest merchant' || rawUserName === 'guest' || 
        rawUserName === 'amina textiles' || rawUserName === 'amina textiles & co.' || 
        rawUserName === 'arewa grain merchants' || (user as any)?.isGuest;

      if (isDefaultSellTabMerchant && (p.sellerId === 's1' || p.sellerName === 'Arewa Grain Merchants' || p.sellerName === 'Amina Textiles & Co.')) {
        return true;
      }

      return false;
    });
  }, [products, user]);

  const filteredSellerProducts = sellerProducts.filter(p => 
    p.name.toLowerCase().includes(spSearchQuery.toLowerCase()) ||
    p.category.toLowerCase().includes(spSearchQuery.toLowerCase())
  );
  const spSelectedProduct = sellerProducts.find(p => p.id === spSelectedProductId) || products.find(p => p.id === spSelectedProductId);

  // -------------------------------------------------------------
  // BILLBOARD (BRAND) STATE
  // -------------------------------------------------------------
  const [bbDuration, setBbDuration] = useState<BillboardAdDuration>(7);
  const [bbBrandName, setBbBrandName] = useState<string>(user?.name || 'Heritage Wares');
  const [bbHeadline, setBbHeadline] = useState<string>('Premium Quality Direct From African Street Markets');
  const [bbTagline, setBbTagline] = useState<string>('Explore verified authentic craft & fashion with 100% Escrow Guarantee.');
  const [bbCta, setBbCta] = useState<string>('Shop Now');
  const [bbDestinationUrl, setBbDestinationUrl] = useState<string>('https://marketplaza.ng');
  const [bbCreativeUrl, setBbCreativeUrl] = useState<string>('');

  const bbPrice = bbDuration === 7 
    ? billboardPricingConfig.sevenDays 
    : bbDuration === 14 
      ? billboardPricingConfig.fourteenDays 
      : billboardPricingConfig.thirtyDays;

  // -------------------------------------------------------------
  // OFF-SITE ADVERTISING (REACH) STATE
  // -------------------------------------------------------------
  const [reachPackage, setReachPackage] = useState<'product_post' | 'content_feature'>('product_post');
  const [reachFeatureTarget, setReachFeatureTarget] = useState<'brand' | 'product'>('brand');
  const [reachProductId, setReachProductId] = useState<string>(sellerProducts[0]?.id || products[0]?.id || '');
  const [reachBusinessName, setReachBusinessName] = useState<string>(user?.name || 'Amina Textiles & Co.');
  const [reachDescription, setReachDescription] = useState<string>('');
  const [reachChannels, setReachChannels] = useState<string[]>(['Instagram', 'TikTok']);
  const [reachInstructions, setReachInstructions] = useState<string>('');

  // Keep reachProductId in sync with seller products
  useEffect(() => {
    if (sellerProducts.length > 0 && !sellerProducts.some(p => p.id === reachProductId)) {
      setReachProductId(sellerProducts[0].id);
    }
  }, [sellerProducts, reachProductId]);

  const reachSelectedProduct = sellerProducts.find(p => p.id === reachProductId) || products.find(p => p.id === reachProductId);
  const reachPrice = reachPackage === 'product_post' 
    ? offSitePricingConfig.productPostPrice 
    : offSitePricingConfig.contentFeaturePrice;

  // Filter campaigns belonging to the current user for "My Ads" tab
  const mySponsored = sponsoredCampaigns.filter(c => c.userId === currentUserId || c.userId === 'current_user' || c.userId === 'u2');
  const myBillboards = billboardCampaigns.filter(c => c.userId === currentUserId || c.userId === 'current_user' || c.userId === 'u2');
  const myOffSite = offSiteRequests.filter(r => r.userId === currentUserId || r.userId === 'current_user' || r.userId === 'u2');

  // Frictionless Publishing Flow States (Review -> Processing -> Success)
  const [pendingConfirmation, setPendingConfirmation] = useState<{
    adType: string;
    campaignBudget: string;
    cpc: string;
    keyDetails: string;
    totalAmount: number;
    onPublish: () => void;
  } | null>(null);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingPinAction, setPendingPinAction] = useState<{
    amount: number;
    description: string;
    execute: () => void;
  } | null>(null);

  const [processingState, setProcessingState] = useState<{
    isOpen: boolean;
    status: 'processing' | 'success' | 'error';
    title: string;
    subtitle?: string;
    successTitle?: string;
    successSubtitle?: string;
    errorMessage?: string;
    actionButtonText?: string;
    onSuccessAction?: () => void;
  } | null>(null);

  // Execute Sponsored Product Campaign
  const executeSubmitSponsored = () => {
    setProcessingState({
      isOpen: true,
      status: 'processing',
      title: 'Submitting Sponsored Ad...',
      subtitle: 'Securing escrow budget and queuing campaign for admin review...'
    });

    setTimeout(() => {
      const success = onCreateSponsoredCampaign({
        productId: spSelectedProduct!.id,
        productName: spSelectedProduct!.name,
        productPrice: spSelectedProduct!.price,
        productImage: spSelectedProduct!.image || spSelectedProduct!.images?.[0] || '',
        productCategory: spSelectedProduct!.category,
        productMarketName: spSelectedProduct!.marketName,
        productSellerName: spSelectedProduct!.sellerName || user?.name,
        budget: spBudget
      });

      if (success) {
        setProcessingState({
          isOpen: true,
          status: 'success',
          title: 'Ad Submitted for Review!',
          successTitle: 'Sponsored Ad Submitted',
          successSubtitle: `Payment of ${formatPrice(spBudget, currencySymbol)} is secured in escrow. Admin will review and approve your ad shortly before it goes live across feeds.`,
          actionButtonText: 'Go to Ads Manager',
          onSuccessAction: () => {
            setProcessingState(null);
            setActiveTab('manager');
            setSpStep('select');
            setSpSelectedProductId('');
          }
        });
      } else {
        setProcessingState({
          isOpen: true,
          status: 'error',
          title: 'Submission Failed',
          errorMessage: 'Could not submit ad. Please check your wallet balance.'
        });
      }
    }, 900);
  };

  // Submit Sponsored Product Campaign
  const handleSubmitSponsored = () => {
    if (!isWalletActive) {
      showToast?.('Marketplaza Wallet activation required (add BVN/NIN) before running ads.');
      onActivateWallet?.();
      return;
    }
    if (!spSelectedProduct) {
      showToast?.('Please select a product to sponsor.');
      return;
    }
    if (walletBalance < spBudget) {
      showToast?.('Insufficient wallet balance. Please fund your wallet.');
      return;
    }

    setPendingConfirmation({
      adType: 'Sponsored Product Ad',
      campaignBudget: `${currencySymbol}${spBudget.toLocaleString()}`,
      cpc: `₦${sponsoredPricingConfig.defaultCpc} / valid click (Zero-fee invalid clicks)`,
      keyDetails: `${spSelectedProduct.name} • Feeds & Search Placement (Est. ${Math.floor(spBudget / sponsoredPricingConfig.defaultCpc)} valid clicks)`,
      totalAmount: spBudget,
      onPublish: () => {
        setPendingConfirmation(null);
        setPendingPinAction({
          amount: spBudget,
          description: `Sponsored Ad: ${spSelectedProduct.name}`,
          execute: executeSubmitSponsored
        });
        setShowPinModal(true);
      }
    });
  };

  // Execute Billboard Campaign
  const executeSubmitBillboard = () => {
    setProcessingState({
      isOpen: true,
      status: 'processing',
      title: 'Submitting Billboard Ad...',
      subtitle: 'Securing advertising escrow and queuing banner for admin review...'
    });

    setTimeout(() => {
      const success = onCreateBillboardCampaign({
        type: 'brand',
        durationDays: bbDuration,
        price: bbPrice,
        brandName: bbBrandName.trim(),
        headline: bbHeadline.trim(),
        tagline: bbTagline.trim(),
        creativeUrl: bbCreativeUrl.trim(),
        destinationUrl: bbDestinationUrl.trim(),
        callToAction: bbCta.trim()
      });

      if (success) {
        setProcessingState({
          isOpen: true,
          status: 'success',
          title: 'Ad Submitted for Review!',
          successTitle: 'Billboard Ad in Review',
          successSubtitle: `Payment of ${formatPrice(bbPrice, currencySymbol)} is held in advertising escrow. Admin will review and approve your banner before it goes live on the Explore page billboard.`,
          actionButtonText: 'Go to Ads Manager',
          onSuccessAction: () => {
            setProcessingState(null);
            setActiveTab('manager');
          }
        });
      } else {
        setProcessingState({
          isOpen: true,
          status: 'error',
          title: 'Submission Failed',
          errorMessage: 'Could not submit billboard ad. Please check your wallet balance.'
        });
      }
    }, 800);
  };

  // Submit Billboard Campaign (Brand Ad)
  const handleSubmitBillboard = () => {
    if (!isWalletActive) {
      showToast?.('Marketplaza Wallet activation required (add BVN/NIN) before booking billboard ads.');
      onActivateWallet?.();
      return;
    }
    if (!bbBrandName.trim()) {
      showToast?.('Please enter your brand or business name.');
      return;
    }
    if (!bbHeadline.trim()) {
      showToast?.('Please enter a headline for your Billboard ad.');
      return;
    }
    if (!bbCta.trim()) {
      showToast?.('Please specify a call to action button.');
      return;
    }
    if (!bbCreativeUrl.trim()) {
      showToast?.('Please select or upload a banner image.');
      return;
    }
    if (walletBalance < bbPrice) {
      showToast?.('Insufficient wallet balance. Please fund your wallet.');
      return;
    }

    const detailText = `${bbBrandName.trim()} • Top Header Carousel • ${bbDestinationUrl.trim()}`;

    setPendingConfirmation({
      adType: 'Billboard Brand Ad',
      campaignBudget: `${bbDuration} Days Duration`,
      cpc: 'Flat Package Booking',
      keyDetails: `${detailText} • 5s Rotation`,
      totalAmount: bbPrice,
      onPublish: () => {
        setPendingConfirmation(null);
        setPendingPinAction({
          amount: bbPrice,
          description: `Billboard Ad: ${bbBrandName.trim()}`,
          execute: executeSubmitBillboard
        });
        setShowPinModal(true);
      }
    });
  };

  // Execute Off-Site Request
  const executeSubmitOffSite = () => {
    setProcessingState({
      isOpen: true,
      status: 'processing',
      title: 'Submitting Ad Request...',
      subtitle: 'Deducting escrow fee and dispatching details to marketing video team...'
    });

    setTimeout(() => {
      const isContentFeature = reachPackage === 'content_feature';
      const shouldAttachProduct = reachPackage === 'product_post' || (isContentFeature && reachFeatureTarget === 'product');
      
      const success = onCreateOffSiteRequest({
        type: reachPackage,
        packageName: isContentFeature ? 'Video Shout-out Feature' : 'Product Post Campaign',
        price: reachPrice,
        productId: shouldAttachProduct ? reachSelectedProduct?.id : undefined,
        productName: shouldAttachProduct ? reachSelectedProduct?.name : undefined,
        businessName: reachBusinessName,
        description: reachDescription,
        preferredChannels: reachChannels.length > 0 ? reachChannels : ['Instagram', 'TikTok'],
        supportingMediaUrls: shouldAttachProduct && reachSelectedProduct?.image ? [reachSelectedProduct.image] : undefined,
        additionalInstructions: reachInstructions
      });

      if (success) {
        setProcessingState({
          isOpen: true,
          status: 'success',
          title: 'Request Submitted!',
          successTitle: isContentFeature ? 'Video Shout-out in Review' : 'Product Post in Review',
          successSubtitle: `Payment of ${formatPrice(reachPrice, currencySymbol)} is held in escrow. Admin will review your request and confirm scheduling with the media team.`,
          actionButtonText: 'Go to Ads Manager',
          onSuccessAction: () => {
            setProcessingState(null);
            setActiveTab('manager');
            setReachDescription('');
            setReachInstructions('');
          }
        });
      } else {
        setProcessingState({
          isOpen: true,
          status: 'error',
          title: 'Submission Failed',
          errorMessage: 'Could not submit request. Please try again.'
        });
      }
    }, 900);
  };

  // Submit Off-Site Request
  const handleSubmitOffSite = () => {
    if (!isWalletActive) {
      showToast?.('Marketplaza Wallet activation required (add BVN/NIN) before booking marketing reach.');
      onActivateWallet?.();
      return;
    }
    if (!reachDescription.trim()) {
      showToast?.(
        reachPackage === 'content_feature' 
          ? 'Please specify what you want mentioned in the marketing video.'
          : 'Please provide highlights for the product post.'
      );
      return;
    }
    if (walletBalance < reachPrice) {
      showToast?.('Insufficient wallet balance. Please fund your wallet.');
      return;
    }

    const pkgName = reachPackage === 'product_post' ? 'Social Product Post' : 'Video Shout-out Feature';

    setPendingConfirmation({
      adType: `Marketplaza Ads (${pkgName})`,
      campaignBudget: `${currencySymbol}${reachPrice.toLocaleString()}`,
      cpc: 'Fixed Package Rate',
      keyDetails: `${reachChannels.join(', ') || 'Instagram, TikTok'} • Video Mention`,
      totalAmount: reachPrice,
      onPublish: () => {
        setPendingConfirmation(null);
        setPendingPinAction({
          amount: reachPrice,
          description: `Off-Site Campaign (${pkgName})`,
          execute: executeSubmitOffSite
        });
        setShowPinModal(true);
      }
    });
  };

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm select-none overflow-y-auto font-sans">
      <motion.div 
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className={`w-full max-w-2xl rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh] border ${
          isDark ? 'bg-[#181818] text-white border-neutral-800' : 'bg-white text-slate-900 border-slate-200'
        }`}
      >
        {/* Header */}
        <div className={`p-4 sm:p-5 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'border-neutral-800 bg-[#161616]' : 'border-slate-200 bg-slate-50'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF6B00] to-amber-500 flex items-center justify-center text-white shadow-md">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className={`font-display font-black text-lg leading-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  Marketplaza Ads
                </h3>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-orange-500/10 text-[#FF6B00] border border-orange-500/20">
                  Seller Growth
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`text-xs ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                  Wallet:
                </span>
                {isWalletActive ? (
                  <span className={`text-xs font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {currencySymbol}{walletBalance.toLocaleString()}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onActivateWallet?.()}
                    className="text-[10px] font-bold text-amber-500 hover:text-amber-400 underline cursor-pointer"
                  >
                    BVN/NIN Required (Activate)
                  </button>
                )}
              </div>
            </div>
          </div>

          <button 
            onClick={onClose}
            className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
              isDark 
                ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white' 
                : 'bg-slate-200/80 hover:bg-slate-300 text-slate-700 hover:text-slate-900'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Segmented Navigation Tabs */}
        <div className={`px-4 pt-3 pb-2 border-b flex items-center justify-between gap-1 overflow-x-auto shrink-0 ${
          isDark ? 'border-neutral-800 bg-[#141414]' : 'border-slate-200 bg-slate-100/80'
        }`}>
          <div className="flex items-center gap-1.5 min-w-max">
            {/* Tab 1: SELL */}
            <button
              onClick={() => setActiveTab('sell')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'sell'
                  ? 'bg-[#FF6B00] text-white shadow-xs'
                  : isDark 
                    ? 'bg-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-700' 
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/60 shadow-2xs'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              <span>SELL • Sponsored</span>
            </button>

            {/* Tab 2: BRAND */}
            <button
              onClick={() => setActiveTab('brand')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'brand'
                  ? 'bg-[#FF6B00] text-white shadow-xs'
                  : isDark 
                    ? 'bg-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-700' 
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/60 shadow-2xs'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>BRAND • Billboard</span>
            </button>

            {/* Tab 3: REACH */}
            <button
              onClick={() => setActiveTab('reach')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'reach'
                  ? 'bg-[#FF6B00] text-white shadow-xs'
                  : isDark 
                    ? 'bg-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-700' 
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/60 shadow-2xs'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>REACH • Off-Site</span>
            </button>
          </div>

          {/* Right: My Campaigns Manager */}
          <button
            onClick={() => setActiveTab('manager')}
            className={`px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              activeTab === 'manager'
                ? isDark 
                  ? 'bg-white text-slate-900 shadow-xs' 
                  : 'bg-slate-900 text-white shadow-xs'
                : isDark 
                  ? 'bg-neutral-800/80 text-neutral-400 hover:text-white hover:bg-neutral-700' 
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/60 shadow-2xs'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>My Ads ({mySponsored.length + myBillboards.length + myOffSite.length})</span>
          </button>
        </div>

        {/* Modal Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* ========================================================= */}
          {/* TAB 1: SELL — SPONSORED PRODUCT (CPC ₦20)                 */}
          {/* ========================================================= */}
          {activeTab === 'sell' && (
            <div className="space-y-4">
              {/* Feature Pill Banner */}
              <div className={`p-3.5 rounded-2xl border flex items-center justify-between ${
                isDark ? 'bg-gradient-to-r from-orange-500/15 via-amber-500/10 to-transparent border-orange-500/30' : 'bg-orange-50/80 border-orange-200'
              }`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>Sponsored Product</span>
                    <span className="text-[10px] font-bold text-[#FF6B00] bg-orange-500/20 px-2 py-0.5 rounded-full border border-orange-500/30">
                      ₦{sponsoredPricingConfig.defaultCpc} / Valid Click
                    </span>
                  </div>
                  <p className={`text-[11px] mt-1 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                    Promote your product across Home, Search, Categories, Markets & Explore Page. Invalid clicks are ₦0.
                  </p>
                </div>
              </div>

              {/* Step Flow */}
              {spStep === 'select' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-extrabold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                      Step 1: Select Product
                    </span>
                    <span className={`text-xs font-semibold ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                      {filteredSellerProducts.length} items
                    </span>
                  </div>

                  {/* Search Filter */}
                  <div className="relative">
                    <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-neutral-400' : 'text-slate-400'}`} />
                    <input
                      type="text"
                      value={spSearchQuery}
                      onChange={e => setSpSearchQuery(e.target.value)}
                      placeholder="Search your inventory..."
                      className={`w-full pl-9 pr-4 py-2.5 rounded-xl border text-xs font-medium focus:outline-hidden focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00] transition-colors ${
                        isDark 
                          ? 'border-neutral-700 bg-[#141414] text-white placeholder-neutral-500' 
                          : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400'
                      }`}
                    />
                  </div>

                  {/* Product Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
                    {filteredSellerProducts.length === 0 ? (
                      <div className={`col-span-full py-8 px-4 text-center rounded-2xl border border-dashed ${
                        isDark ? 'border-neutral-800 bg-[#161616]' : 'border-slate-200 bg-slate-50/50'
                      }`}>
                        <Package className={`w-8 h-8 mx-auto mb-2 ${isDark ? 'text-neutral-600' : 'text-slate-400'}`} />
                        <p className={`text-xs font-bold ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                          {sellerProducts.length === 0 
                            ? "No products found in your seller inventory" 
                            : "No products matched your search"}
                        </p>
                        <p className={`text-[11px] mt-1 ${isDark ? 'text-neutral-500' : 'text-slate-500'}`}>
                          {sellerProducts.length === 0 
                            ? "You can only promote products that belong to your shop. Create or activate a listing first." 
                            : "Try searching with a different name or category."}
                        </p>
                      </div>
                    ) : (
                      filteredSellerProducts.map(p => {
                        const isSelected = spSelectedProductId === p.id;
                        return (
                          <div
                            key={p.id}
                            onClick={() => setSpSelectedProductId(p.id)}
                            className={`p-2.5 rounded-2xl border flex items-center gap-3 cursor-pointer transition-all ${
                              isSelected
                                ? 'border-[#FF6B00] bg-orange-500/10 shadow-sm ring-2 ring-orange-500/20'
                                : isDark 
                                  ? 'border-neutral-800 bg-[#161616] hover:border-neutral-700' 
                                  : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                            }`}
                          >
                            <img 
                              src={p.image || p.images?.[0] || 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=400&q=80'} 
                              alt={p.name}
                              referrerPolicy="no-referrer"
                              className="w-14 h-14 rounded-xl object-cover shrink-0 bg-slate-100 dark:bg-neutral-800"
                            />
                            <div className="flex-1 min-w-0 text-left">
                              <h4 className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{p.name}</h4>
                              <p className="text-xs font-extrabold text-[#FF6B00] mt-0.5">{currencySymbol}{(p.price ?? 0).toLocaleString()}</p>
                              <span className={`text-[10px] truncate block ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>{p.marketName || p.category}</span>
                            </div>
                            <div className={`w-5 h-5 rounded-full flex items-center justify-center border shrink-0 ${
                              isSelected 
                                ? 'bg-[#FF6B00] border-[#FF6B00] text-white' 
                                : isDark 
                                  ? 'border-neutral-700 bg-neutral-800' 
                                  : 'border-slate-300 bg-white'
                            }`}>
                              {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      disabled={!spSelectedProductId}
                      onClick={() => setSpStep('budget')}
                      className="px-5 py-2.5 bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all shadow-xs"
                    >
                      <span>Set Budget</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {spStep === 'budget' && spSelectedProduct && (
                <div className="space-y-4 text-left">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-extrabold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                      Step 2: Choose Campaign Budget
                    </span>
                    <button onClick={() => setSpStep('select')} className="text-xs font-bold text-[#FF6B00] hover:underline">Change Product</button>
                  </div>

                  {/* Selected Product Pill */}
                  <div className={`p-3 rounded-2xl flex items-center gap-3 border ${
                    isDark ? 'bg-[#161616] border-neutral-800' : 'bg-slate-50 border-slate-200 shadow-2xs'
                  }`}>
                    <img 
                      src={spSelectedProduct.image || spSelectedProduct.images?.[0]} 
                      alt="" 
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-100 dark:bg-neutral-800" 
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{spSelectedProduct.name}</h4>
                      <p className="text-xs font-extrabold text-[#FF6B00] mt-0.5">{currencySymbol}{(spSelectedProduct.price ?? 0).toLocaleString()}</p>
                    </div>
                  </div>

                  {/* Budget Presets */}
                  <div className="space-y-2">
                    <label className={`text-xs font-bold block ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>Select Budget Amount</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[5000, 10000, 20000].map(amt => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => {
                            setSpBudget(amt);
                            setSpCustomBudget(String(amt));
                          }}
                          className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                            spBudget === amt
                              ? 'border-[#FF6B00] bg-orange-500/10 ring-1 ring-[#FF6B00]'
                              : isDark
                                ? 'border-neutral-800 bg-[#161616] hover:border-neutral-700'
                                : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                          }`}
                        >
                          <span className={`text-sm font-black block ${isDark ? 'text-white' : 'text-slate-900'}`}>{currencySymbol}{amt.toLocaleString()}</span>
                          <span className={`text-[10px] font-bold block mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                            Up to {Math.floor(amt / sponsoredPricingConfig.defaultCpc)} clicks
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Custom Budget Input */}
                  <div className="space-y-1.5">
                    <label className={`text-xs font-bold block ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                      Or enter custom budget (Min ₦{(sponsoredPricingConfig.minBudget ?? 0).toLocaleString()})
                    </label>
                    <div className="relative">
                      <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold ${isDark ? 'text-neutral-400' : 'text-slate-400'}`}>₦</span>
                      <input
                        type="number"
                        min={sponsoredPricingConfig.minBudget}
                        step={500}
                        value={spCustomBudget}
                        onChange={e => {
                          setSpCustomBudget(e.target.value);
                          const val = Number(e.target.value);
                          if (val >= sponsoredPricingConfig.minBudget) {
                            setSpBudget(val);
                          }
                        }}
                        className={`w-full pl-8 pr-4 py-2.5 rounded-xl border text-xs font-bold focus:outline-hidden focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00] transition-colors ${
                          isDark 
                            ? 'border-neutral-700 bg-[#141414] text-white placeholder-neutral-500' 
                            : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Pricing Breakdown Summary */}
                  <div className={`p-4 rounded-2xl border space-y-2.5 text-xs ${
                    isDark ? 'bg-[#161616] border-neutral-800' : 'bg-slate-50 border-slate-200 shadow-2xs'
                  }`}>
                    <div className={`flex justify-between ${isDark ? 'text-neutral-300' : 'text-slate-600'}`}>
                      <span>Cost Per Valid Click (CPC)</span>
                      <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>₦{sponsoredPricingConfig.defaultCpc}</span>
                    </div>
                    <div className={`flex justify-between ${isDark ? 'text-neutral-300' : 'text-slate-600'}`}>
                      <span>Maximum Valid Clicks</span>
                      <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{Math.floor(spBudget / sponsoredPricingConfig.defaultCpc)} Clicks</span>
                    </div>
                    <div className={`flex justify-between ${isDark ? 'text-neutral-300' : 'text-slate-600'}`}>
                      <span>Invalid Click Charge</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">₦0 (Protected)</span>
                    </div>
                    <div className={`pt-2 border-t flex justify-between font-black text-sm ${
                      isDark ? 'border-neutral-800 text-white' : 'border-slate-200 text-slate-900'
                    }`}>
                      <span>Total Campaign Budget</span>
                      <span className="text-[#FF6B00]">{currencySymbol}{spBudget.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Navigation */}
                  <div className="pt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setSpStep('select')}
                      className={`px-4 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                        isDark 
                          ? 'border-neutral-700 bg-neutral-800 text-neutral-300 hover:text-white' 
                          : 'border-slate-300 bg-slate-100 text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setSpStep('preview')}
                      className="px-5 py-2.5 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-all shadow-xs"
                    >
                      <span>Preview Ad</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {spStep === 'preview' && spSelectedProduct && (
                <div className="space-y-4 text-left">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-extrabold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                      Step 3: Preview & Submit
                    </span>
                    <button onClick={() => setSpStep('budget')} className="text-xs font-bold text-[#FF6B00] hover:underline">Edit Budget</button>
                  </div>

                  {/* Simulated Product Card in Feed */}
                  <div className={`p-4 rounded-2xl border space-y-2.5 ${
                    isDark ? 'bg-[#141414] border-neutral-800' : 'bg-slate-100 border-slate-200'
                  }`}>
                    <span className={`text-[10px] uppercase font-black tracking-wider block ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                      How it appears in feeds:
                    </span>
                    
                    <div className={`max-w-xs mx-auto rounded-2xl border overflow-hidden shadow-md ${
                      isDark ? 'bg-[#1c1c1c] border-neutral-800' : 'bg-white border-slate-200'
                    }`}>
                      <div className="relative aspect-square">
                        <img 
                          src={spSelectedProduct.image || spSelectedProduct.images?.[0]} 
                          alt="" 
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover" 
                        />
                        {/* Subtle Sponsored Label */}
                        <div className="absolute top-2 left-2 bg-black/80 backdrop-blur-md px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/20 z-10">
                          <Tag className="w-2.5 h-2.5 text-amber-400" />
                          <span className="text-[8px] text-white font-black uppercase tracking-wider">Sponsored</span>
                        </div>
                      </div>
                      <div className="p-3 text-left">
                        <h5 className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{spSelectedProduct.name}</h5>
                        <p className="text-xs font-extrabold text-[#FF6B00] mt-0.5">{currencySymbol}{(spSelectedProduct.price ?? 0).toLocaleString()}</p>
                        <span className={`text-[10px] block mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>{spSelectedProduct.marketName || 'Marketplaza Verified'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Wallet Check & Submit */}
                  {!isWalletActive ? (
                    <div className="p-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-amber-600 dark:text-amber-400 block">Wallet Activation Required</span>
                        <span className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                          Add your 11-digit BVN and NIN to activate wallet ad billing
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onActivateWallet?.()}
                        className="px-3.5 py-1.5 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-2xs"
                      >
                        Create your Marketplaza Wallet →
                      </button>
                    </div>
                  ) : walletBalance < spBudget ? (
                    <div className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${
                      isDark ? 'bg-red-950/30 border-red-800/50' : 'bg-red-50 border-red-200'
                    }`}>
                      <div>
                        <span className="font-bold text-red-600 dark:text-red-400 block">Insufficient Wallet Balance</span>
                        <span className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                          Need {currencySymbol}{(spBudget - walletBalance).toLocaleString()} more
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={onNavigateToWalletDeposit}
                        className="px-3 py-1.5 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-2xs"
                      >
                        Fund Wallet
                      </button>
                    </div>
                  ) : null}

                  <div className="pt-2 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setSpStep('budget')}
                      className={`px-4 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                        isDark 
                          ? 'border-neutral-700 bg-neutral-800 text-neutral-300 hover:text-white' 
                          : 'border-slate-300 bg-slate-100 text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={!isWalletActive || walletBalance < spBudget}
                      onClick={handleSubmitSponsored}
                      className="px-6 py-2.5 bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md transition-all active:scale-[0.98]"
                    >
                      <Sparkles className="w-4 h-4 fill-white" />
                      <span>Publish Ad ({currencySymbol}{spBudget.toLocaleString()})</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 2: BRAND — BILLBOARD BRAND AD                          */}
          {/* ========================================================= */}
          {activeTab === 'brand' && (
            <div className="space-y-5 text-left">
              {/* Header Context Banner */}
              <div className={`p-4 rounded-2xl border ${
                isDark ? 'bg-gradient-to-r from-orange-500/15 via-amber-500/10 to-transparent border-orange-500/30' : 'bg-orange-50/90 border-orange-200'
              }`}>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>Marketplaza Billboard Brand Ad</span>
                  <span className="text-[10px] font-bold text-[#FF6B00] bg-orange-500/20 px-2 py-0.5 rounded-full border border-orange-500/30">
                    Explore Page Top Header
                  </span>
                </div>
                <p className={`text-[11px] mt-1 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                  High-impact rotating banner showcased at the very top of Marketplaza Explore Page. Promotes your brand or store with guaranteed escrow protection.
                </p>
              </div>

              {/* Brand Name & Headline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className={`text-xs font-bold block mb-1.5 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                    Brand / Business Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Amina Textiles & Co."
                    value={bbBrandName}
                    onChange={e => setBbBrandName(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium focus:outline-hidden focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00] transition-colors ${
                      isDark 
                        ? 'border-neutral-700 bg-[#141414] text-white placeholder-neutral-500' 
                        : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400'
                    }`}
                  />
                </div>

                <div>
                  <label className={`text-xs font-bold block mb-1.5 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                    Call-to-Action Button Text <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Shop Now, Explore, Visit"
                    value={bbCta}
                    onChange={e => setBbCta(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium focus:outline-hidden focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00] transition-colors ${
                      isDark 
                        ? 'border-neutral-700 bg-[#141414] text-white placeholder-neutral-500' 
                        : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400'
                    }`}
                  />
                  {/* Quick Suggestions */}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {['Shop Now', 'Explore Collection', 'Visit Website', 'Learn More', 'Order Today'].map(chip => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => setBbCta(chip)}
                        className={`text-[10px] px-2 py-0.5 rounded-md border font-medium cursor-pointer transition-colors ${
                          bbCta === chip 
                            ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                            : isDark 
                              ? 'bg-neutral-800 border-neutral-700 text-neutral-400 hover:text-white' 
                              : 'bg-slate-100 border-slate-200 text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Main Headline */}
              <div>
                <label className={`text-xs font-bold block mb-1.5 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                  Main Headline / Hook <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Premium Artisan Crafts Direct from Lagos"
                  value={bbHeadline}
                  onChange={e => setBbHeadline(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium focus:outline-hidden focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00] transition-colors ${
                    isDark 
                      ? 'border-neutral-700 bg-[#141414] text-white placeholder-neutral-500' 
                      : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>

              {/* Tagline / Subtext (Optional) */}
              <div>
                <label className={`text-xs font-bold block mb-1.5 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                  Tagline / Subtext <span className="text-[10px] font-normal text-neutral-400">(Optional)</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Authentic handmade wares with 100% Escrow Delivery Guarantee."
                  value={bbTagline}
                  onChange={e => setBbTagline(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium focus:outline-hidden focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00] transition-colors ${
                    isDark 
                      ? 'border-neutral-700 bg-[#141414] text-white placeholder-neutral-500' 
                      : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>

              {/* Destination URL */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={`text-xs font-bold ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                    Destination URL / Link <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                    External websites supported • Subject to Admin approval
                  </span>
                </div>
                <input
                  type="url"
                  required
                  placeholder="https://yourbrand.com or https://marketplaza.ng/store"
                  value={bbDestinationUrl}
                  onChange={e => setBbDestinationUrl(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-medium focus:outline-hidden focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00] transition-colors ${
                    isDark 
                      ? 'border-neutral-700 bg-[#141414] text-white placeholder-neutral-500' 
                      : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400'
                  }`}
                />
              </div>

              {/* Banner Creative / Image Selection */}
              <div className="space-y-2">
                <ImageUploader
                  images={bbCreativeUrl ? [bbCreativeUrl] : []}
                  onChange={(imgs) => {
                    setBbCreativeUrl(imgs[imgs.length - 1] || '');
                  }}
                  label="Banner Creative / Ad Image"
                  description="Upload a high-resolution banner image (16:9 or banner format) directly from your device."
                  required
                  aspectRatio="video"
                  maxImages={1}
                  theme={theme}
                />
              </div>

              {/* Campaign Duration Selector */}
              <div className="space-y-2">
                <label className={`text-xs font-bold block ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                  Campaign Duration
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { days: 7 as BillboardAdDuration, price: billboardPricingConfig.sevenDays },
                    { days: 14 as BillboardAdDuration, price: billboardPricingConfig.fourteenDays },
                    { days: 30 as BillboardAdDuration, price: billboardPricingConfig.thirtyDays }
                  ].map(opt => (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => setBbDuration(opt.days)}
                      className={`p-3.5 rounded-2xl border text-center cursor-pointer transition-all ${
                        bbDuration === opt.days
                          ? 'border-[#FF6B00] bg-orange-500/10 ring-1 ring-[#FF6B00]'
                          : isDark
                            ? 'border-neutral-800 bg-[#161616] hover:border-neutral-700'
                            : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                      }`}
                    >
                      <span className={`text-xs font-black block ${isDark ? 'text-white' : 'text-slate-900'}`}>{opt.days} Days Run</span>
                      <span className="text-xs font-extrabold text-[#FF6B00] block mt-0.5">{currencySymbol}{(opt.price ?? 0).toLocaleString()}</span>
                      <span className={`text-[10px] block mt-0.5 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                        {formatPrice(Math.round(opt.price / opt.days), currencySymbol)}/day
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Real-time Billboard Live Preview */}
              <div className="space-y-2">
                <span className={`text-[10px] uppercase font-black tracking-wider block ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                  Live Billboard Preview (How shoppers see it on the Explore Page):
                </span>
                <div className="relative rounded-2xl overflow-hidden aspect-[2.2/1] sm:aspect-[2.8/1] min-h-[140px] sm:min-h-[155px] flex flex-col justify-end text-white shadow-lg group">
                  {/* Full-Bleed Hero Creative Image */}
                  {bbCreativeUrl ? (
                    <div className="absolute inset-0 z-0 bg-neutral-950">
                      <img
                        src={bbCreativeUrl}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none" />
                    </div>
                  ) : (
                    <div className="absolute inset-0 bg-neutral-900" />
                  )}

                  {/* Bottom Edge Dock */}
                  <div className="relative z-10 p-2.5 sm:p-3 flex items-end justify-between gap-2">
                    <div className="min-w-0 flex-1 pr-1">
                      <h4 className="text-xs sm:text-sm font-black text-white line-clamp-1 tracking-tight leading-tight drop-shadow-md">
                        {bbHeadline || 'Your Billboard Headline Here'}
                      </h4>
                      {bbTagline && (
                        <p className="text-[9px] sm:text-[10px] text-neutral-200 line-clamp-1 leading-tight drop-shadow-xs font-medium mt-0.5 opacity-90">
                          {bbTagline}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0">
                      <span className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-[#FF6B00] text-white rounded-xl text-[10px] sm:text-[11px] font-black tracking-wide shadow-lg flex items-center gap-1">
                        <span>{bbCta || 'Shop Now'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Escrow Protection Notice */}
              <div className={`p-3.5 rounded-2xl border flex items-start gap-3 text-xs ${
                isDark ? 'bg-neutral-900/60 border-neutral-800 text-neutral-300' : 'bg-slate-50 border-slate-200 text-slate-700'
              }`}>
                <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className={`font-bold block ${isDark ? 'text-white' : 'text-slate-900'}`}>100% Escrow-Protected Campaign</span>
                  <p className="text-[11px] leading-relaxed">
                    Your {currencySymbol}{bbPrice.toLocaleString()} is held securely in Advertising Escrow. If your ad is rejected or cancelled before launch, funds are refunded immediately to your wallet.
                  </p>
                </div>
              </div>

              {/* Wallet Check & Submit */}
              {!isWalletActive ? (
                <div className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-amber-600 dark:text-amber-400 block">Wallet Activation Required</span>
                    <span className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                      Add your 11-digit BVN and NIN to activate wallet ad billing
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onActivateWallet?.()}
                    className="px-3.5 py-2 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-2xs"
                  >
                    Create your Marketplaza Wallet →
                  </button>
                </div>
              ) : walletBalance < bbPrice ? (
                <div className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${
                  isDark ? 'bg-red-950/30 border-red-800/50' : 'bg-red-50 border-red-200'
                }`}>
                  <div>
                    <span className="font-bold text-red-600 dark:text-red-400 block">Insufficient Wallet Balance</span>
                    <span className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                      Need {currencySymbol}{(bbPrice - walletBalance).toLocaleString()} more to commit this campaign.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateToWalletDeposit}
                    className="px-3.5 py-2 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-2xs"
                  >
                    Fund Wallet
                  </button>
                </div>
              ) : null}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={!isWalletActive || walletBalance < bbPrice}
                  onClick={handleSubmitBillboard}
                  className="px-6 py-2.5 bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md transition-all active:scale-[0.98]"
                >
                  <Sparkles className="w-4 h-4 fill-white" />
                  <span>Publish Brand Ad ({currencySymbol}{bbPrice.toLocaleString()})</span>
                </button>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 3: REACH — OFF-SITE ADVERTISING                       */}
          {/* ========================================================= */}
          {activeTab === 'reach' && (
            <div className="space-y-4 text-left">
              <div className={`p-3.5 rounded-2xl border ${
                isDark ? 'bg-gradient-to-r from-orange-500/15 via-amber-500/10 to-transparent border-orange-500/30' : 'bg-orange-50/80 border-orange-200'
              }`}>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>Marketplaza Marketing & Social Ads</span>
                  <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    Official Channels
                  </span>
                </div>
                <p className={`text-[11px] mt-1 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                  Get your brand, shop, or products featured on Marketplaza's social media pages and official marketing videos.
                </p>
              </div>

              {/* Package Selector */}
              <div className="grid grid-cols-2 gap-3">
                <div
                  onClick={() => setReachPackage('product_post')}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    reachPackage === 'product_post'
                      ? 'border-[#FF6B00] bg-orange-500/10 ring-2 ring-orange-500/20'
                      : isDark
                        ? 'border-neutral-800 bg-[#161616] hover:border-neutral-700'
                        : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>Product Post</span>
                    <span className="text-xs font-extrabold text-[#FF6B00]">
                      {currencySymbol}{(offSitePricingConfig.productPostPrice ?? 0).toLocaleString()}
                    </span>
                  </div>
                  <p className={`text-[10px] leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                    Dedicated post and reel showcasing your selected product across Marketplaza social channels.
                  </p>
                </div>

                <div
                  onClick={() => setReachPackage('content_feature')}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                    reachPackage === 'content_feature'
                      ? 'border-[#FF6B00] bg-orange-500/10 ring-2 ring-orange-500/20'
                      : isDark
                        ? 'border-neutral-800 bg-[#161616] hover:border-neutral-700'
                        : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-xs font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>Video Shout-out</span>
                    <span className="text-xs font-extrabold text-[#FF6B00]">
                      {currencySymbol}{(offSitePricingConfig.contentFeaturePrice ?? 0).toLocaleString()}
                    </span>
                  </div>
                  <p className={`text-[10px] leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                    Shout-out in Marketplaza's marketing videos. Your brand, shop, or product will be mentioned and highlighted.
                  </p>
                </div>
              </div>

              {/* Short Request Form */}
              <div className="space-y-3">
                {reachPackage === 'content_feature' && (
                  <div>
                    <label className={`text-[11px] font-bold block mb-1.5 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                      What do you want featured in the video?
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setReachFeatureTarget('brand')}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          reachFeatureTarget === 'brand'
                            ? 'bg-[#FF6B00] text-white shadow-2xs'
                            : isDark 
                              ? 'bg-neutral-800 text-neutral-400 border border-neutral-700 hover:text-white' 
                              : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        Brand or Shop Shout-out
                      </button>
                      <button
                        type="button"
                        onClick={() => setReachFeatureTarget('product')}
                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                          reachFeatureTarget === 'product'
                            ? 'bg-[#FF6B00] text-white shadow-2xs'
                            : isDark 
                              ? 'bg-neutral-800 text-neutral-400 border border-neutral-700 hover:text-white' 
                              : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        Specific Product Shout-out
                      </button>
                    </div>
                  </div>
                )}

                {(reachPackage === 'product_post' || (reachPackage === 'content_feature' && reachFeatureTarget === 'product')) && (
                  <div>
                    <label className={`text-[11px] font-bold block ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>Select Product to Feature</label>
                    <select
                      value={reachProductId}
                      onChange={e => setReachProductId(e.target.value)}
                      className={`w-full px-3 py-2 rounded-xl border text-xs mt-1 focus:outline-hidden focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00] transition-colors ${
                        isDark 
                          ? 'border-neutral-700 bg-[#141414] text-white' 
                          : 'border-slate-300 bg-white text-slate-900'
                      }`}
                    >
                      {sellerProducts.map(p => (
                        <option key={p.id} value={p.id} className={isDark ? 'bg-[#181818] text-white' : 'bg-white text-slate-900'}>
                          {p.name} ({currencySymbol}{(p.price ?? 0).toLocaleString()})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className={`text-[11px] font-bold block ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>Shop / Brand Name</label>
                  <input
                    type="text"
                    value={reachBusinessName}
                    onChange={e => setReachBusinessName(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs mt-1 focus:outline-hidden focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00] transition-colors ${
                      isDark 
                        ? 'border-neutral-700 bg-[#141414] text-white placeholder-neutral-500' 
                        : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400'
                    }`}
                  />
                </div>

                <div>
                  <label className={`text-[11px] font-bold block ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
                    {reachPackage === 'content_feature' 
                      ? 'What should we mention in the marketing video? *' 
                      : 'Key Highlights & Description for the Post *'}
                  </label>
                  <textarea
                    rows={3}
                    value={reachDescription}
                    onChange={e => setReachDescription(e.target.value)}
                    placeholder={
                      reachPackage === 'content_feature'
                        ? 'E.g. Mention that our brand provides genuine luxury leather bags, 1-day dispatch in Lagos, and 10% off for first-time buyers...'
                        : 'E.g. Highlight authentic cotton fabric, available sizes, fast delivery, and discount code...'
                    }
                    className={`w-full px-3 py-2 rounded-xl border text-xs mt-1 focus:outline-hidden focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00] transition-colors ${
                      isDark 
                        ? 'border-neutral-700 bg-[#141414] text-white placeholder-neutral-500' 
                        : 'border-slate-300 bg-white text-slate-900 placeholder-slate-400'
                    }`}
                  />
                </div>

                {/* Preferred Channels Multi-Select */}
                <div>
                  <label className={`text-[11px] font-bold block mb-1.5 ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>Preferred Channels</label>
                  <div className="flex flex-wrap gap-1.5">
                    {['Instagram', 'TikTok', 'WhatsApp Channels', 'Facebook', 'YouTube'].map(ch => {
                      const isChecked = reachChannels.includes(ch);
                      return (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => {
                            setReachChannels(prev => 
                              isChecked ? prev.filter(c => c !== ch) : [...prev, ch]
                            );
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                            isChecked 
                              ? isDark
                                ? 'bg-white text-slate-900 shadow-xs font-black' 
                                : 'bg-slate-900 text-white shadow-xs font-black'
                              : isDark
                                ? 'bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-700'
                                : 'bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200'
                          }`}
                        >
                          {isChecked ? '' : '+ '}{ch}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Wallet Escrow Payment Note */}
              <div className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                isDark ? 'bg-[#161616] border-neutral-800' : 'bg-slate-50 border-slate-200 shadow-2xs'
              }`}>
                <div className={`flex justify-between font-black ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  <span>Package Fee</span>
                  <span className="text-[#FF6B00]">{currencySymbol}{reachPrice.toLocaleString()}</span>
                </div>
                <p className={`text-[10px] leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                  Fee is deducted from your wallet and held in Advertising Escrow. If rejected by Admin, you receive an immediate 100% refund.
                </p>
              </div>

              {/* Wallet Check & Submit */}
              {!isWalletActive ? (
                <div className="p-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-amber-600 dark:text-amber-400 block">Wallet Activation Required</span>
                    <span className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                      Add your 11-digit BVN and NIN to activate wallet ad billing
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onActivateWallet?.()}
                    className="px-3.5 py-1.5 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-2xs"
                  >
                    Create your Marketplaza Wallet →
                  </button>
                </div>
              ) : walletBalance < reachPrice ? (
                <div className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${
                  isDark ? 'bg-red-950/30 border-red-800/50' : 'bg-red-50 border-red-200'
                }`}>
                  <div>
                    <span className="font-bold text-red-600 dark:text-red-400 block">Insufficient Wallet Balance</span>
                    <span className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                      Need {currencySymbol}{(reachPrice - walletBalance).toLocaleString()} more
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onNavigateToWalletDeposit}
                    className="px-3 py-1.5 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl text-xs font-bold cursor-pointer transition-all shadow-2xs"
                  >
                    Fund Wallet
                  </button>
                </div>
              ) : null}

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  disabled={!isWalletActive || walletBalance < reachPrice || !reachDescription.trim()}
                  onClick={handleSubmitOffSite}
                  className="px-6 py-2.5 bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer shadow-md transition-all active:scale-[0.98]"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {reachPackage === 'content_feature' 
                      ? `Book Video Shout-out (${currencySymbol}${reachPrice.toLocaleString()})`
                      : `Publish Product Post (${currencySymbol}${reachPrice.toLocaleString()})`
                    }
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* TAB 4: MY ADS MANAGER (LIVE CAMPAIGNS & REAL ANALYTICS)    */}
          {/* ========================================================= */}
          {activeTab === 'manager' && (
            <div className="space-y-4 text-left">
              {/* Summary Metrics */}
              <div className="grid grid-cols-3 gap-2 text-left">
                <div className={`p-3 rounded-2xl border ${
                  isDark ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200 shadow-2xs'
                }`}>
                  <span className={`text-[10px] font-extrabold uppercase block ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                    Active Campaigns
                  </span>
                  <span className={`text-base font-extrabold mt-0.5 block ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {mySponsored.filter(c => c.status === 'active').length + myBillboards.filter(c => c.status === 'active').length}
                  </span>
                </div>
                <div className={`p-3 rounded-2xl border ${
                  isDark ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200 shadow-2xs'
                }`}>
                  <span className={`text-[10px] font-extrabold uppercase block ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                    Total Valid Clicks
                  </span>
                  <span className="text-base font-extrabold text-[#FF6B00] mt-0.5 block">
                    {mySponsored.reduce((sum, c) => sum + (c.analytics?.validClicks || 0), 0) + 
                     myBillboards.reduce((sum, c) => sum + (c.analytics?.clicks || 0), 0)}
                  </span>
                </div>
                <div className={`p-3 rounded-2xl border ${
                  isDark ? 'bg-[#181818] border-neutral-800' : 'bg-white border-slate-200 shadow-2xs'
                }`}>
                  <span className={`text-[10px] font-extrabold uppercase block ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                    Total Ad Spend
                  </span>
                  <span className={`text-base font-extrabold mt-0.5 block ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                    {currencySymbol}{(
                      mySponsored.reduce((sum, c) => sum + (c.analytics?.spend || 0), 0) +
                      myBillboards.reduce((sum, c) => sum + (c.price || 0), 0) +
                      myOffSite.reduce((sum, r) => sum + (r.price || 0), 0)
                    ).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Section 1: Sponsored Products */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                    Sponsored Products (SELL)
                  </h4>
                  <button onClick={() => { setActiveTab('sell'); setSpStep('select'); }} className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer">
                    + New Sponsored Ad
                  </button>
                </div>

                {mySponsored.length === 0 ? (
                  <div className={`p-4 rounded-2xl border border-dashed text-center text-xs ${
                    isDark ? 'border-neutral-800 text-neutral-500' : 'border-slate-300 text-slate-500'
                  }`}>
                    No sponsored product campaigns running.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {mySponsored.map(c => (
                      <div key={c.id} className={`p-3.5 rounded-2xl border space-y-2.5 ${
                        isDark ? 'border-neutral-800 bg-[#1a1a1a]' : 'border-slate-200 bg-white shadow-2xs'
                      }`}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img src={c.productImage} alt="" referrerPolicy="no-referrer" className="w-10 h-10 rounded-xl object-cover shrink-0 bg-slate-100 dark:bg-neutral-800" />
                            <div className="min-w-0">
                              <h5 className={`text-xs font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{c.productName}</h5>
                              <span className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                                Budget: {currencySymbol}{(c.budget ?? 0).toLocaleString()} • CPC: ₦{c.cpc}
                              </span>
                            </div>
                          </div>
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md shrink-0 ${
                            c.status === 'active' ? (isDark ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/50' : 'bg-emerald-50 text-emerald-700 border border-emerald-200') :
                            c.status === 'paused' ? (isDark ? 'bg-amber-950/50 text-amber-400 border border-amber-800/50' : 'bg-amber-50 text-amber-700 border border-amber-200') :
                            c.status === 'completed' ? (isDark ? 'bg-neutral-800 text-neutral-400 border border-neutral-700' : 'bg-slate-100 text-slate-600 border border-slate-200') :
                            (isDark ? 'bg-blue-950/50 text-blue-400 border border-blue-800/50' : 'bg-blue-50 text-blue-700 border border-blue-200')
                          }`}>
                            {c.status === 'pending_review' ? 'In Review' : c.status}
                          </span>
                        </div>

                        {/* Performance Strip */}
                        <div className={`grid grid-cols-4 gap-2 pt-2 border-t text-center text-[11px] ${
                          isDark ? 'border-neutral-800/80' : 'border-slate-100'
                        }`}>
                          <div>
                            <span className={`text-[9px] block ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>Impressions</span>
                            <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{c.analytics?.impressions?.toLocaleString() || 0}</span>
                          </div>
                          <div>
                            <span className={`text-[9px] block ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>Valid Clicks</span>
                            <span className="font-bold text-[#FF6B00]">{c.analytics?.validClicks || 0}</span>
                          </div>
                          <div>
                            <span className={`text-[9px] block ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>Spend</span>
                            <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{currencySymbol}{(c.analytics?.spend || 0).toLocaleString()}</span>
                          </div>
                          <div>
                            <span className={`text-[9px] block ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>Remaining</span>
                            <span className={`font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                              {currencySymbol}{(c.analytics?.remainingBudget ?? (c.budget - (c.analytics?.spend || 0))).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {/* Pause / Resume Controls */}
                        {c.status === 'active' && onPauseSponsoredCampaign && (
                          <div className="flex justify-end pt-1">
                            <button
                              onClick={() => onPauseSponsoredCampaign(c.id)}
                              className={`px-2.5 py-1 text-[10px] font-bold rounded-lg flex items-center gap-1 cursor-pointer transition-colors ${
                                isDark 
                                  ? 'bg-neutral-800 text-neutral-300 hover:text-white border border-neutral-700' 
                                  : 'bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-300'
                              }`}
                            >
                              <Pause className="w-3 h-3" />
                              <span>Pause Campaign</span>
                            </button>
                          </div>
                        )}
                        {c.status === 'paused' && onResumeSponsoredCampaign && (
                          <div className="flex justify-end pt-1">
                            <button
                              onClick={() => onResumeSponsoredCampaign(c.id)}
                              className="px-2.5 py-1 text-[10px] font-bold bg-[#FF6B00] hover:bg-orange-600 text-white rounded-lg flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                            >
                              <Play className="w-3 h-3" />
                              <span>Resume Campaign</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 2: Billboard Ads */}
              <div className={`space-y-2 pt-3 border-t ${isDark ? 'border-neutral-800' : 'border-slate-200'}`}>
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                    Billboard Ads (BRAND)
                  </h4>
                  <button onClick={() => setActiveTab('brand')} className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer">
                    + New Billboard
                  </button>
                </div>

                {myBillboards.length === 0 ? (
                  <div className={`p-4 rounded-2xl border border-dashed text-center text-xs ${
                    isDark ? 'border-neutral-800 text-neutral-500' : 'border-slate-300 text-slate-500'
                  }`}>
                    No Billboard campaigns booked.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {myBillboards.map(b => (
                      <div key={b.id} className={`p-3 rounded-2xl border flex items-center justify-between text-xs ${
                        isDark ? 'border-neutral-800 bg-[#1a1a1a]' : 'border-slate-200 bg-white shadow-2xs'
                      }`}>
                        <div>
                          <h5 className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{b.productName || b.brandName}</h5>
                          <span className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                            {b.durationDays} Days • {currencySymbol}{(b.price ?? 0).toLocaleString()}
                          </span>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                          b.status === 'active' ? (isDark ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/50' : 'bg-emerald-50 text-emerald-700 border border-emerald-200') :
                          b.status === 'pending_review' ? (isDark ? 'bg-amber-950/50 text-amber-400 border border-amber-800/50' : 'bg-amber-50 text-amber-700 border border-amber-200') : 
                          (isDark ? 'bg-neutral-800 text-neutral-400 border border-neutral-700' : 'bg-slate-100 text-slate-600 border border-slate-200')
                        }`}>
                          {b.status === 'pending_review' ? 'In Review' : b.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Section 3: Off-Site Requests */}
              <div className={`space-y-2 pt-3 border-t ${isDark ? 'border-neutral-800' : 'border-slate-200'}`}>
                <div className="flex items-center justify-between">
                  <h4 className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                    Off-Site Managed Ads (REACH)
                  </h4>
                  <button onClick={() => setActiveTab('reach')} className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer">
                    + New Off-Site
                  </button>
                </div>

                {myOffSite.length === 0 ? (
                  <div className={`p-4 rounded-2xl border border-dashed text-center text-xs ${
                    isDark ? 'border-neutral-800 text-neutral-500' : 'border-slate-300 text-slate-500'
                  }`}>
                    No off-site advertising requests submitted.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {myOffSite.map(r => (
                      <div key={r.id} className={`p-3.5 rounded-2xl border space-y-2 ${
                        isDark ? 'border-neutral-800 bg-[#1a1a1a]' : 'border-slate-200 bg-white shadow-2xs'
                      }`}>
                        <div className="flex items-center justify-between">
                          <div>
                            <h5 className={`font-bold text-xs ${isDark ? 'text-white' : 'text-slate-900'}`}>{r.packageName}</h5>
                            <span className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-slate-600'}`}>
                              {r.preferredChannels.join(', ')} • {currencySymbol}{(r.price ?? 0).toLocaleString()}
                            </span>
                          </div>
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                            r.status === 'completed' ? (isDark ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-800/50' : 'bg-emerald-50 text-emerald-700 border border-emerald-200') :
                            r.status === 'processing' ? (isDark ? 'bg-blue-950/50 text-blue-400 border border-blue-800/50' : 'bg-blue-50 text-blue-700 border border-blue-200') :
                            r.status === 'rejected' ? (isDark ? 'bg-rose-950/50 text-rose-400 border border-rose-800/50' : 'bg-rose-50 text-rose-700 border border-rose-200') :
                            (isDark ? 'bg-amber-950/50 text-amber-400 border border-amber-800/50' : 'bg-amber-50 text-amber-700 border border-amber-200')
                          }`}>
                            {r.status}
                          </span>
                        </div>
                        {r.adminNotes && (
                          <div className={`p-2.5 rounded-xl text-[10px] border ${
                            isDark 
                              ? 'bg-blue-950/30 border-blue-800/40 text-blue-300' 
                              : 'bg-blue-50 border-blue-200 text-blue-800'
                          }`}>
                            <strong>Admin Note:</strong> {r.adminNotes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Frictionless Ad Review & Confirmation Component */}
      {pendingConfirmation && (
        <AdConfirmationModal
          isOpen={!!pendingConfirmation}
          onClose={() => setPendingConfirmation(null)}
          onConfirm={pendingConfirmation.onPublish}
          adType={pendingConfirmation.adType}
          campaignBudget={pendingConfirmation.campaignBudget}
          cpc={pendingConfirmation.cpc}
          keyDetails={pendingConfirmation.keyDetails}
          totalAmount={pendingConfirmation.totalAmount}
          currencySymbol={currencySymbol}
          theme={theme}
        />
      )}

      {/* Frictionless Processing & Success Overlay */}
      {processingState && (
        <ProcessingOverlay
          isOpen={processingState.isOpen}
          status={processingState.status}
          title={processingState.title}
          subtitle={processingState.subtitle}
          successTitle={processingState.successTitle}
          successSubtitle={processingState.successSubtitle}
          errorMessage={processingState.errorMessage}
          actionButtonText={processingState.actionButtonText || 'View Ad / Ads Manager'}
          onSuccessAction={processingState.onSuccessAction}
          onRetry={() => {
            setProcessingState(null);
          }}
          onCancel={() => {
            setProcessingState(null);
          }}
          theme={theme}
        />
      )}

      {/* 4-Digit Unified Transaction PIN Modal for Ads Payment */}
      <TransactionPinModal
        isOpen={showPinModal}
        onClose={() => {
          setShowPinModal(false);
          setPendingPinAction(null);
        }}
        onSuccess={() => {
          setShowPinModal(false);
          if (pendingPinAction) {
            pendingPinAction.execute();
            setPendingPinAction(null);
          }
        }}
        title="Authorize Ad Payment"
        amount={pendingPinAction?.amount || 0}
        currencySymbol={currencySymbol}
        description={pendingPinAction?.description || "Marketplaza Advertising"}
        theme={theme}
      />
    </div>
  );
}

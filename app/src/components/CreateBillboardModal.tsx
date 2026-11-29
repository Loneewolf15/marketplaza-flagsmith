import React, { useState } from 'react';
import { 
  X, Sparkles, ShieldCheck, 
  ArrowRight, Upload, AlertCircle, Wallet
} from 'lucide-react';
import { Product, BillboardAdType, BillboardAdDuration, BillboardPricingConfig, AuthState } from '../types';
import { formatPrice } from '../utils/currency';
import { ImageUploader } from './ImageUploader';
import { AdConfirmationModal } from './AdConfirmationModal';
import { ProcessingOverlay } from './ProcessingOverlay';
import { TransactionPinModal } from './TransactionPinModal';

interface CreateBillboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  products?: Product[];
  walletBalance: number;
  currencySymbol: string;
  pricingConfig: BillboardPricingConfig;
  user: AuthState['user'];
  onSubmitCampaign: (campaignData: {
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
  onNavigateToWalletDeposit?: () => void;
  theme?: 'light' | 'dark';
  isWalletActive?: boolean;
  onActivateWallet?: () => void;
}

export function CreateBillboardModal({
  isOpen,
  onClose,
  walletBalance,
  currencySymbol,
  pricingConfig,
  user,
  onSubmitCampaign,
  onNavigateToWalletDeposit,
  theme = 'light',
  isWalletActive = true,
  onActivateWallet
}: CreateBillboardModalProps) {
  const [durationDays, setDurationDays] = useState<BillboardAdDuration>(7);
  
  // Brand Ad state (Richer Brand Ad form)
  const [brandName, setBrandName] = useState(user?.name || 'Heritage Wares');
  const [headline, setHeadline] = useState('Premium Quality Direct From African Street Markets');
  const [tagline, setTagline] = useState('Explore verified authentic craft & fashion with 100% Escrow Guarantee.');
  const [callToAction, setCallToAction] = useState('Shop Now');
  const [destinationUrl, setDestinationUrl] = useState('https://marketplaza.ng');
  const [creativeUrl, setCreativeUrl] = useState<string>('');

  const [activeStep, setActiveStep] = useState<'configure' | 'preview_pay'>('configure');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Calculate dynamic price based on durationDays and pricingConfig
  const getPriceForDuration = (days: BillboardAdDuration): number => {
    if (days === 7) return pricingConfig.sevenDays;
    if (days === 14) return pricingConfig.fourteenDays;
    if (days === 30) return pricingConfig.thirtyDays;
    return pricingConfig.sevenDays;
  };

  const currentPrice = getPriceForDuration(durationDays);
  const hasSufficientBalance = walletBalance >= currentPrice;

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
  const [pendingCampaignPayload, setPendingCampaignPayload] = useState<any>(null);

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

  // Early return only after every hook has run (React error #310)
  if (!isOpen) return null;

  const executePublishCampaign = (payload: any) => {
    setProcessingState({
      isOpen: true,
      status: 'processing',
      title: 'Submitting Billboard Ad...',
      subtitle: 'Securing advertising escrow and queuing banner for admin review...'
    });

    setTimeout(() => {
      setIsSubmitting(true);
      const success = onSubmitCampaign(payload);
      setIsSubmitting(false);

      if (success) {
        setProcessingState({
          isOpen: true,
          status: 'success',
          title: 'Ad Submitted for Review!',
          successTitle: 'Billboard Ad in Review',
          successSubtitle: `Payment of ${formatPrice(currentPrice, currencySymbol)} is held in advertising escrow. Admin will review and approve your campaign before it goes live on the Explore page billboard.`,
          actionButtonText: 'Go to Ads Manager',
          onSuccessAction: () => {
            setProcessingState(null);
            onClose();
          }
        });
      } else {
        setProcessingState({
          isOpen: true,
          status: 'error',
          title: 'Submission Failed',
          errorMessage: 'Could not book Billboard campaign. Please ensure your wallet has sufficient balance.'
        });
      }
    }, 800);
  };

  const handleQuickCtaSelect = (cta: string) => {
    setCallToAction(cta);
  };

  const handleImageUploaded = (imageUrl: string) => {
    setCreativeUrl(imageUrl);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!isWalletActive) {
      setErrorMsg('Wallet activation required (add BVN/NIN) before publishing ads.');
      onActivateWallet?.();
      return;
    }

    if (!brandName.trim()) {
      setErrorMsg('Please enter your Brand or Business name.');
      return;
    }
    if (!headline.trim()) {
      setErrorMsg('Please enter a main headline for your Billboard ad.');
      return;
    }
    if (!callToAction.trim()) {
      setErrorMsg('Please specify a call to action button text.');
      return;
    }
    if (!creativeUrl.trim()) {
      setErrorMsg('Please select or upload a Billboard banner image.');
      return;
    }

    if (!hasSufficientBalance) {
      setErrorMsg(`Insufficient Wallet balance. You need ${formatPrice(currentPrice, currencySymbol)}.`);
      return;
    }

    const campaignPayload = {
      type: 'brand' as BillboardAdType,
      durationDays,
      price: currentPrice,
      brandName: brandName.trim(),
      headline: headline.trim(),
      tagline: tagline.trim(),
      creativeUrl: creativeUrl.trim(),
      destinationUrl: destinationUrl.trim(),
      callToAction: callToAction.trim()
    };

    setPendingConfirmation({
      adType: 'Billboard Brand Ad',
      campaignBudget: `${durationDays} Days Duration`,
      cpc: 'Flat Package Booking',
      keyDetails: `${brandName.trim()} • Top Header Carousel • ${destinationUrl.trim()}`,
      totalAmount: currentPrice,
      onPublish: () => {
        setPendingConfirmation(null);
        setPendingCampaignPayload(campaignPayload);
        setShowPinModal(true);
      }
    });
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-sans">
      <div 
        className={`w-full max-w-lg rounded-3xl p-5 sm:p-6 shadow-2xl border my-auto transition-all relative ${
          theme === 'dark' 
            ? 'bg-neutral-900 border-neutral-800 text-white' 
            : 'bg-white border-neutral-100 text-neutral-900'
        }`}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-inherit/40 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-[#FF6B00]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-display font-black text-base sm:text-lg tracking-tight text-inherit">
                  Billboard Brand Ad
                </h3>
                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#FF6B00]/15 text-[#FF6B00] border border-[#FF6B00]/30">
                  TOP BANNER
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                High-visibility billboard carousel for brands, businesses & organizations
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              theme === 'dark' 
                ? 'bg-neutral-800/80 hover:bg-neutral-700 text-neutral-400 hover:text-white' 
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          {activeStep === 'configure' ? (
            <>
              {/* BRAND AD DETAILS */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-neutral-400 block mb-1">
                      Brand / Business Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="e.g. Heritage Wares Aba"
                      className={`w-full text-xs px-3 py-2 rounded-xl border focus:outline-none focus:border-[#FF6B00] ${
                        theme === 'dark' ? 'bg-neutral-950 border-neutral-800 text-white' : 'bg-neutral-50 border-neutral-200 text-black'
                      }`}
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-neutral-400 block mb-1">
                      Call to Action Button <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={callToAction}
                      onChange={(e) => setCallToAction(e.target.value)}
                      placeholder="e.g. Shop Now"
                      className={`w-full text-xs px-3 py-2 rounded-xl border focus:outline-none focus:border-[#FF6B00] ${
                        theme === 'dark' ? 'bg-neutral-950 border-neutral-800 text-white' : 'bg-neutral-50 border-neutral-200 text-black'
                      }`}
                    />
                  </div>
                </div>

                {/* Quick CTA Suggestions */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-neutral-400 font-medium">Quick CTA:</span>
                  {['Shop Now', 'Explore Collection', 'Visit Website', 'Learn More', 'Order Today'].map((cta) => (
                    <button
                      key={cta}
                      type="button"
                      onClick={() => handleQuickCtaSelect(cta)}
                      className={`text-[10px] px-2 py-0.5 rounded-lg border transition-all cursor-pointer ${
                        callToAction === cta
                          ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                          : theme === 'dark'
                            ? 'bg-neutral-950 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                            : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:border-neutral-300'
                      }`}
                    >
                      {cta}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-400 block mb-1">
                    Main Headline <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. West Africa's Premier Handcrafted Leather Goods"
                    className={`w-full text-xs px-3 py-2 rounded-xl border focus:outline-none focus:border-[#FF6B00] ${
                      theme === 'dark' ? 'bg-neutral-950 border-neutral-800 text-white' : 'bg-neutral-50 border-neutral-200 text-black'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-neutral-400 block mb-1">
                    Tagline / Subtext (Optional)
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="e.g. Direct factory wholesale pricing with 100% Escrow guarantee."
                    className={`w-full text-xs px-3 py-2 rounded-xl border focus:outline-none focus:border-[#FF6B00] ${
                      theme === 'dark' ? 'bg-neutral-950 border-neutral-800 text-white' : 'bg-neutral-50 border-neutral-200 text-black'
                    }`}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-neutral-400 block">
                      Destination URL / Link <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[9px] text-[#FF6B00] font-bold">External Websites Supported</span>
                  </div>
                  <input
                    type="text"
                    required
                    value={destinationUrl}
                    onChange={(e) => setDestinationUrl(e.target.value)}
                    placeholder="https://yourbrand.com or https://marketplaza.ng/..."
                    className={`w-full text-xs px-3 py-2 rounded-xl border focus:outline-none focus:border-[#FF6B00] ${
                      theme === 'dark' ? 'bg-neutral-950 border-neutral-800 text-white' : 'bg-neutral-50 border-neutral-200 text-black'
                    }`}
                  />
                  <span className="text-[9.5px] text-neutral-400 mt-1 block">
                    Shoppers will be directed here upon tapping your Billboard ad (subject to Admin approval).
                  </span>
                </div>

                {/* Creative Banner Selection & Upload */}
                <div className="space-y-2 pt-1">
                  <ImageUploader
                    images={creativeUrl ? [creativeUrl] : []}
                    onChange={(imgs) => {
                      if (imgs.length > 0) handleImageUploaded(imgs[imgs.length - 1]);
                      else setCreativeUrl('');
                    }}
                    aspectRatio="video"
                    maxImages={1}
                    theme={theme}
                    required
                    label="Ad Image / Banner Creative"
                    description="Upload a high-resolution banner photo or graphic directly from your device"
                  />
                </div>
              </div>

              {/* DURATION & PRICING SELECTION */}
              <div className="space-y-1.5 pt-2 border-t border-inherit/30">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                    Duration Package
                  </label>
                  <span className="text-[10px] font-mono text-[#FF6B00]">Admin Configured Pricing</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { days: 7 as const, price: pricingConfig.sevenDays, badge: 'Starter' },
                    { days: 14 as const, price: pricingConfig.fourteenDays, badge: 'Popular' },
                    { days: 30 as const, price: pricingConfig.thirtyDays, badge: 'Best Value' }
                  ].map((tier) => {
                    const isSelected = durationDays === tier.days;
                    return (
                      <button
                        key={tier.days}
                        type="button"
                        onClick={() => setDurationDays(tier.days)}
                        className={`p-2.5 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-between ${
                          isSelected
                            ? 'bg-orange-500/10 border-[#FF6B00] text-[#FF6B00] shadow-sm scale-[1.02]'
                            : theme === 'dark'
                              ? 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:border-neutral-700'
                              : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:border-neutral-300'
                        }`}
                      >
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-neutral-500/10">
                          {tier.badge}
                        </span>
                        <span className="font-display font-black text-xs sm:text-sm my-1 text-inherit">
                          {tier.days} Days
                        </span>
                        <span className="text-xs font-black font-mono">
                          {formatPrice(tier.price, currencySymbol)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Action Button: Proceed to Preview */}
              <button
                type="button"
                onClick={() => setActiveStep('preview_pay')}
                className="w-full py-3 bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 transition-all cursor-pointer mt-2"
              >
                <span>Preview Ad & Review Payment</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : (
            /* STEP 2: LIVE PREVIEW & ESCROW PAYMENT CHECKOUT */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-neutral-400 uppercase tracking-wider block">
                  Live Billboard Preview
                </label>
                <button
                  type="button"
                  onClick={() => setActiveStep('configure')}
                  className="text-xs font-bold text-[#FF6B00] hover:underline"
                >
                  Edit Configuration
                </button>
              </div>

              {/* LIVE PREVIEW COMPONENT CONTAINER */}
              <div className={`p-3 rounded-2xl border shadow-inner ${
                theme === 'dark' ? 'bg-black border-neutral-800' : 'bg-neutral-100 border-neutral-200'
              }`}>
                <div className="text-[9px] font-mono font-bold text-neutral-400 mb-1.5 flex items-center justify-between">
                  <span>BILLBOARD PREVIEW • {durationDays} DAYS RUN</span>
                  <span className="text-[#FF6B00]">TOP ROTATING CAROUSEL</span>
                </div>

                <div className="relative rounded-2xl overflow-hidden aspect-[2.2/1] sm:aspect-[2.8/1] min-h-[140px] sm:min-h-[155px] flex flex-col justify-end text-white shadow-md group">
                  {/* Full-Bleed Hero Creative Image */}
                  {creativeUrl ? (
                    <div className="absolute inset-0 z-0 bg-neutral-950">
                      <img src={creativeUrl} alt={brandName} className="w-full h-full object-cover object-center" referrerPolicy="no-referrer" />
                      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/90 via-black/45 to-transparent pointer-events-none" />
                    </div>
                  ) : (
                    <div className="absolute inset-0 bg-neutral-900" />
                  )}

                  {/* Bottom Edge Dock */}
                  <div className="relative z-10 p-2.5 sm:p-3 flex items-end justify-between gap-2">
                    <div className="min-w-0 flex-1 pr-1">
                      <h4 className="font-display font-black text-xs sm:text-sm text-white tracking-tight leading-tight drop-shadow-md truncate">
                        {headline || brandName || 'Your Ad Headline'}
                      </h4>
                      {tagline && (
                        <p className="text-[9px] sm:text-[10px] text-neutral-200 line-clamp-1 leading-tight drop-shadow-xs font-medium mt-0.5 opacity-90">
                          {tagline}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0">
                      <span className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-[#FF6B00] text-white font-bold text-[10px] sm:text-[11px] rounded-xl shadow-lg flex items-center gap-1">
                        <span>{callToAction || 'Shop'}</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ESCROW PAYMENT BREAKDOWN */}
              <div className={`p-4 rounded-2xl border space-y-3 ${
                theme === 'dark' ? 'bg-neutral-950 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
              }`}>
                <div className="flex items-center justify-between border-b border-inherit/40 pb-2">
                  <div>
                    <span className="text-xs font-bold text-inherit block">Advertising Campaign Escrow</span>
                    <span className="text-[10px] text-neutral-400 font-mono">{durationDays} Days Billboard Run</span>
                  </div>
                  <span className="font-display font-black text-base text-[#FF6B00]">
                    {formatPrice(currentPrice, currencySymbol)}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-neutral-400">Your Current Wallet Balance:</span>
                  <span className={`font-mono font-bold ${walletBalance >= currentPrice ? 'text-emerald-500' : 'text-red-400'}`}>
                    {formatPrice(walletBalance, currencySymbol)}
                  </span>
                </div>

                {/* ESCROW GUARANTEE CALLOUT */}
                <div className="p-2.5 rounded-xl bg-orange-500/5 border border-orange-500/20 text-[11px] text-neutral-400 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-[#FF6B00]">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Marketplaza Advertising Escrow Protection</span>
                  </div>
                  <p className="leading-relaxed">
                    Your payment of <strong className="text-inherit">{formatPrice(currentPrice, currencySymbol)}</strong> is debited from your Wallet and held safely in Advertising Escrow. 
                    Funds only release to Advertising Revenue upon Admin approval. 
                    If rejected, <strong>100% of funds are automatically refunded to your Wallet</strong>.
                  </p>
                </div>
              </div>

              {/* Action Buttons: Submit / Deposit / Activation */}
              {!isWalletActive ? (
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Marketplaza Wallet activation (BVN & NIN verification) is required before booking ads.</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onActivateWallet?.();
                    }}
                    className="w-full py-3 bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 transition-all cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Create your Marketplaza Wallet →</span>
                  </button>
                </div>
              ) : hasSufficientBalance ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveStep('configure')}
                    className={`w-1/3 py-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                      theme === 'dark' 
                        ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300' 
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                    }`}
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-3 bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 fill-white" />
                    <span>Publish Ad ({formatPrice(currentPrice, currencySymbol)})</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Insufficient wallet balance. Please fund your wallet to continue.</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onNavigateToWalletDeposit) onNavigateToWalletDeposit();
                    }}
                    className="w-full py-3 bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 transition-all cursor-pointer"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>Top Up Wallet ({formatPrice(currentPrice - walletBalance, currencySymbol)} needed)</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </form>
      </div>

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

      {/* 4-Digit Transaction PIN Modal for Billboard Ad Payment */}
      <TransactionPinModal
        isOpen={showPinModal}
        onClose={() => {
          setShowPinModal(false);
          setPendingCampaignPayload(null);
        }}
        onSuccess={() => {
          setShowPinModal(false);
          if (pendingCampaignPayload) {
            executePublishCampaign(pendingCampaignPayload);
            setPendingCampaignPayload(null);
          }
        }}
        title="Authorize Ad Payment"
        amount={currentPrice}
        currencySymbol={currencySymbol}
        description="Marketplaza Billboard Ad Placement"
        theme={theme}
      />
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import {
  X, Store, Check, ShieldCheck, ArrowRight, ArrowLeft,
  Wallet, CreditCard, Ticket, MapPin, Plus, Trash2, Loader2
} from 'lucide-react';
import { api } from '../services/apiClient';
import { isTestingVoucherEnabled } from '../services/flagsmithService';
import { NIGERIAN_STATES_AND_LGAS } from '../data/locations';
import { BachsPaymentModal } from './BachsPaymentModal';

export interface SellerPlanOption {
  plan_id: string;
  name: string;
  price: number;
  platform_fee_percent: number;
  max_shops: number;
  is_coming_soon: boolean;
  tagline: string;
  badge?: string;
  features: string[];
  /** Server quote per billing period: price after the admin-set discount */
  periods?: Partial<Record<BillingPeriod, PeriodQuote>>;
}

export type BillingPeriod = '1m' | '3m' | '6m' | '1y';
interface PeriodQuote { months: number; list_price: number; discount_percent: number; final_price: number }
const BILLING_PERIODS: Array<{ id: BillingPeriod; label: string; months: number }> = [
  { id: '1m', label: '1 month', months: 1 },
  { id: '3m', label: '3 months', months: 3 },
  { id: '6m', label: '6 months', months: 6 },
  { id: '1y', label: '12 months', months: 12 },
];

const DEFAULT_SELLER_PLANS: SellerPlanOption[] = [
  {
    plan_id: 'plan_free',
    name: 'Regular',
    price: 0,
    platform_fee_percent: 3.5,
    max_shops: 1,
    is_coming_soon: false,
    badge: 'FREE',
    tagline: 'For individuals and small businesses getting started on Marketplaza.',
    features: [
      'Up to 10 active product listings',
      'Standard marketplace features',
      'Basic sales overview',
    ],
  },
  {
    plan_id: 'plan_plus',
    name: 'Plus',
    price: 4999,
    platform_fee_percent: 3.0,
    max_shops: 2,
    is_coming_soon: false,
    badge: 'GROWTH',
    tagline: 'For businesses looking to grow their sales.',
    features: [
      'Up to 50 active product listings',
      'Respond to 20 Buyer Product Requests monthly',
      'Business verification eligibility',
      'Verified seller badge after approval',
      'Advanced sales analytics and reports',
      'Create customer discount codes for checkout',
    ],
  },
  {
    plan_id: 'plan_pro',
    name: 'Pro',
    price: 9999,
    platform_fee_percent: 2.75,
    max_shops: 5,
    is_coming_soon: false,
    badge: 'RECOMMENDED',
    tagline: 'For businesses ready to expand their reach and sales.',
    features: [
      'Up to 150 active product listings',
      'Respond to 50 Buyer Product Requests monthly',
      'Business verification eligibility',
      'Verified seller badge after approval',
      'Advanced sales analytics and reports',
      'Create customer discount codes for checkout',
      'Pay Small Small product listings',
      'Wholesale product listings and bulk pricing',
      'Priority marketplace visibility',
      'Allow resellers to sell your products and earn commissions',
    ],
  },
  {
    plan_id: 'plan_premium',
    name: 'Premium',
    price: 49999,
    platform_fee_percent: 2.5,
    max_shops: 15,
    is_coming_soon: true,
    badge: 'COMING SOON',
    tagline: 'For established businesses managing large-scale operations.',
    features: [
      'Unlimited active product listings',
      'Unlimited responses to Buyer Product Requests',
      'Dedicated business storefront',
      'Business verification eligibility',
      'Verified seller badge after approval',
      'Pay Small Small product listings',
      'Wholesale product listings',
      'Bulk product uploads',
      'Minimum order quantity settings',
      'Wholesale and volume-based pricing',
      'Advanced inventory and order management',
      'Multiple staff accounts',
      'Multiple business branches',
      'Downloadable business reports',
      'Priority business support',
    ],
  },
];

interface PhysicalLocationEntry {
  marketId: string;
  customMarketName: string;
  stallNumber: string;
}

interface BecomeSellerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleteSetup: (params: {
    planId: string;
    planName: string;
    fee: number;
    shopName: string;
    storeType: 'verified_physical_shop' | 'online_home_vendor' | 'preorder_dropshipper' | 'digital_creator';
    marketId?: string;
    customMarketName?: string;
    stallNumber?: string;
    locations?: PhysicalLocationEntry[];
    state?: string;
    lga?: string;
    address?: string;
  }) => Promise<void> | void;
  onUpgradeComplete?: (params: { planId: string; planName: string }) => Promise<void> | void;
  theme?: 'light' | 'dark';
  walletBalance?: number;
  userProfile?: {
    name?: string;
    state?: string;
    lga?: string;
    location?: string;
    isSeller?: boolean;
    sellerRole?: string;
  } | null;
}

export const BecomeSellerModal: React.FC<BecomeSellerModalProps> = ({
  isOpen,
  onClose,
  onCompleteSetup,
  onUpgradeComplete,
  theme = 'dark',
  walletBalance = 0,
  userProfile,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [hasExistingShop, setHasExistingShop] = useState<boolean>(false);
  const [plans, setPlans] = useState<SellerPlanOption[]>(DEFAULT_SELLER_PLANS);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan_free');
  const [currentActivePlanId, setCurrentActivePlanId] = useState<string>('plan_free');
  const [currentExpiresAt, setCurrentExpiresAt] = useState<string | null>(null);
  const [autoRenew, setAutoRenew] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'bachs' | 'voucher'>('wallet');
  const [voucherCode, setVoucherCode] = useState<string>('');
  const [paymentConfirmedRef, setPaymentConfirmedRef] = useState<string>('');
  const [isPaying, setIsPaying] = useState<boolean>(false);
  const [duration, setDuration] = useState<BillingPeriod>('1m');
  const [bachsSession, setBachsSession] = useState<{ reference: string; url: string; amount: number } | null>(null);

  // Step 2: Shop Setup
  const [shopName, setShopName] = useState<string>(userProfile?.name ? `${userProfile.name} Shop` : '');
  const [storeType, setStoreType] = useState<'verified_physical_shop' | 'online_home_vendor' | 'preorder_dropshipper' | 'digital_creator'>('verified_physical_shop');
  const [marketsList, setMarketsList] = useState<Array<{ market_id: string; name: string; state?: string; lga?: string }>>([]);
  const [marketStateFilter, setMarketStateFilter] = useState<string>('All');
  const [physicalLocations, setPhysicalLocations] = useState<PhysicalLocationEntry[]>([
    { marketId: '', customMarketName: '', stallNumber: '' },
  ]);

  const filteredMarkets = marketStateFilter === 'All'
    ? marketsList
    : marketsList.filter(m => (m.state || '').toLowerCase() === marketStateFilter.toLowerCase());

  // Online / Pre-order user physical address fallback (when missing on profile)
  const hasSavedProfileAddress = Boolean(userProfile?.state && userProfile?.lga && userProfile?.location);
  const [addressState, setAddressState] = useState<string>(userProfile?.state || '');
  const [addressLga, setAddressLga] = useState<string>(userProfile?.lga || '');
  const [addressLine, setAddressLine] = useState<string>(userProfile?.location || '');

  const selectedStateLgas = NIGERIAN_STATES_AND_LGAS.find(
    s => s.state.toLowerCase() === addressState.toLowerCase()
  )?.lgas || [];

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [hasUsedTestingVoucher, setHasUsedTestingVoucher] = useState<boolean>(false);
  const voucherFeatureOn = isTestingVoucherEnabled() && !hasUsedTestingVoucher;
  const errorRef = useRef<HTMLParagraphElement>(null);

  const clearFieldError = (key: string) => {
    setFieldErrors(prev => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  // Auto-scroll error message into view whenever it changes
  useEffect(() => {
    if (errorMsg && errorRef.current) {
      errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [errorMsg]);

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setErrorMsg('');
    setFieldErrors({});
    setPaymentConfirmedRef('');
    setHasUsedTestingVoucher(false);
    setHasExistingShop(Boolean(userProfile?.isSeller || userProfile?.sellerRole === 'regular' || userProfile?.sellerRole === 'premium'));

    api.shops?.myShops?.()
      .then((res: any) => {
        const shops = res?.data?.shops || res?.data;
        if (res?.status && Array.isArray(shops) && shops.length > 0) {
          setHasExistingShop(true);
        }
      })
      .catch(() => {});

    api.subscriptions?.mySubscription?.()
      .then((res: any) => {
        const used = Boolean(res?.data?.has_used_testing_voucher);
        setHasUsedTestingVoucher(used);
        if (used && paymentMethod === 'voucher') {
          setPaymentMethod('wallet');
        }
        const sub = res?.data?.subscription;
        const subPlanId = sub?.plan_id || 'plan_free';
        const subExpiresAt = sub?.expires_at || null;
        const subStillActive =
          subPlanId !== 'plan_free' &&
          (!subExpiresAt || new Date(String(subExpiresAt).replace(' ', 'T')).getTime() > Date.now());
        const effectivePlanId = subStillActive ? subPlanId : 'plan_free';
        setCurrentActivePlanId(effectivePlanId);
        setCurrentExpiresAt(subStillActive ? subExpiresAt : null);
        setAutoRenew(Boolean(Number(sub?.auto_renew)));
        if (effectivePlanId === 'plan_plus') {
          setSelectedPlanId('plan_pro');
        } else if (effectivePlanId === 'plan_free') {
          setSelectedPlanId('plan_plus');
        }
      })
      .catch(() => {});

    api.subscriptions?.getPlans?.()
      .then((res: any) => {
        const rows = res?.data?.plans || res?.data;
        if (Array.isArray(rows) && rows.length > 0) {
          const mapped: SellerPlanOption[] = rows
            .filter((r: any) => ['plan_free', 'plan_plus', 'plan_pro', 'plan_premium'].includes(r.plan_id))
            .map((r: any) => {
              let parsedFeatures: string[] = [];
              try {
                parsedFeatures = typeof r.features_json === 'string' ? JSON.parse(r.features_json) : (Array.isArray(r.features) ? r.features : []);
              } catch {
                parsedFeatures = [];
              }
              const fallback = DEFAULT_SELLER_PLANS.find(d => d.plan_id === r.plan_id);
              return {
                plan_id: r.plan_id,
                name: r.name || fallback?.name || 'Regular',
                price: Number(r.price ?? fallback?.price ?? 0),
                platform_fee_percent: Number(r.platform_fee_percent ?? fallback?.platform_fee_percent ?? 3.5),
                max_shops: fallback?.max_shops || 1,
                is_coming_soon: Boolean(Number(r.is_coming_soon ?? (r.plan_id === 'plan_premium' ? 1 : 0))),
                tagline: r.tagline || fallback?.tagline || '',
                badge: Boolean(Number(r.is_coming_soon)) ? 'COMING SOON' : fallback?.badge,
                features: parsedFeatures.length > 0 ? parsedFeatures : (fallback?.features || []),
                periods: r.periods && typeof r.periods === 'object' ? r.periods : undefined,
              };
            });
          if (mapped.length >= 3) setPlans(mapped);
        }
      })
      .catch(() => {});

    api.markets?.getAllMarkets?.()
      .then((res: any) => {
        const list = res?.data?.markets || res?.data || [];
        if (Array.isArray(list)) {
          setMarketsList(list);
          if (list.length > 0) {
            setPhysicalLocations(prev => prev.map((loc, idx) => idx === 0 && !loc.marketId ? { ...loc, marketId: list[0].market_id } : loc));
          }
        }
      })
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;
  const isDark = theme === 'dark';
  const activePlan = plans.find(p => p.plan_id === selectedPlanId) || plans[0];
  const periodMonths = BILLING_PERIODS.find(b => b.id === duration)?.months || 1;
  const activeQuote: PeriodQuote = activePlan.periods?.[duration] || {
    months: periodMonths,
    list_price: activePlan.price * periodMonths,
    discount_percent: 0,
    final_price: activePlan.price * periodMonths,
  };
  const payPrice = Number(activeQuote.final_price) || 0;
  const periodLabel = BILLING_PERIODS.find(b => b.id === duration)?.label || '1 month';

  const PLAN_RANKS: Record<string, number> = {
    plan_free: 0,
    plan_plus: 1,
    plan_pro: 2,
    plan_premium: 3,
  };
  const currentPlanRank = PLAN_RANKS[currentActivePlanId] ?? 0;
  const isCurrentPaidPlanActive =
    currentPlanRank > 0 &&
    (!currentExpiresAt || new Date(String(currentExpiresAt).replace(' ', 'T')).getTime() > Date.now());
  const selectedPlanRank = PLAN_RANKS[activePlan.plan_id] ?? 0;
  const isSelectedPlanAlreadyActive =
    hasExistingShop &&
    activePlan.plan_id === currentActivePlanId &&
    (currentActivePlanId === 'plan_free' || isCurrentPaidPlanActive);
  const isSelectedPlanBlockedDowngrade =
    hasExistingShop && isCurrentPaidPlanActive && selectedPlanRank < currentPlanRank;
  const formattedExpiry = currentExpiresAt
    ? new Date(String(currentExpiresAt).replace(' ', 'T')).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  const proceedAfterPlanPayment = async (ref?: string) => {
    if (ref) setPaymentConfirmedRef(ref);
    if (hasExistingShop) {
      await Promise.resolve(onUpgradeComplete?.({ planId: activePlan.plan_id, planName: activePlan.name }));
      onClose();
      return;
    }
    setStep(3);
  };

  const handleStep1Confirm = async () => {
    if (activePlan.is_coming_soon) {
      setErrorMsg(`${activePlan.name} is coming soon. Please choose another plan.`);
      return;
    }
    if (isSelectedPlanAlreadyActive) {
      setErrorMsg(`Your ${activePlan.name} plan is already active. Please upgrade to a higher plan.`);
      return;
    }
    if (isSelectedPlanBlockedDowngrade) {
      setErrorMsg(`You cannot downgrade to a lower plan until your current plan expires${formattedExpiry ? ` (${formattedExpiry})` : ''}.`);
      return;
    }
    setErrorMsg('');

    // Free plan skips payment and proceeds directly to Shop Setup (or finishes if shop exists)
    if (activePlan.price <= 0) {
      const res = await api.subscriptions.upgrade(activePlan.plan_id).catch(() => null);
      if (res && res.status === false) {
        setErrorMsg(res.message || 'Unable to activate Regular plan.');
        return;
      }
      await proceedAfterPlanPayment();
      return;
    }

    setIsPaying(true);
    try {
      if (paymentMethod === 'voucher') {
        if (!voucherFeatureOn) {
          setErrorMsg('Testing voucher is currently disabled.');
          return;
        }
        if (!voucherCode.trim()) {
          setFieldErrors({ voucherCode: 'Please enter a voucher code.' });
          setErrorMsg('Please enter your testing voucher code.');
          return;
        }
        const res = await api.subscriptions.upgrade(activePlan.plan_id, {
          payment_method: 'voucher',
          voucher_code: voucherCode.trim(),
          auto_renew: autoRenew,
          duration,
        });
        if (!res?.status) {
          setErrorMsg(res?.message || 'Invalid testing voucher code.');
          return;
        }
        setHasUsedTestingVoucher(true);
        await proceedAfterPlanPayment(`VOUCHER-${voucherCode.trim()}`);
      } else if (paymentMethod === 'bachs') {
        // Open the Bachs checkout; the plan activates only after the server confirms the payment
        const initRes: any = await api.payments.initialize({
          provider: 'bachs',
          amount: payPrice,
          description: `Marketplaza ${activePlan.name} (${periodLabel})`,
          metadata: { type: 'subscription_upgrade', plan_id: activePlan.plan_id, duration },
        });
        const ref = initRes?.data?.reference;
        const url = initRes?.data?.checkout_url || initRes?.data?.authorization_url;
        if (!initRes?.status || !ref || !url) {
          setErrorMsg(initRes?.message || 'Could not start the Bachs checkout. Please try again.');
          return;
        }
        setBachsSession({ reference: ref, url, amount: payPrice });
      } else {
        if (walletBalance < payPrice) {
          setErrorMsg(`Insufficient wallet balance (NGN ${walletBalance.toLocaleString()}). Fund your wallet or pay via Bachs Gateway.`);
          return;
        }
        const upgRes = await api.subscriptions.upgrade(activePlan.plan_id, {
          payment_method: 'wallet',
          auto_renew: autoRenew,
          duration,
        });
        if (!upgRes?.status) {
          setErrorMsg(upgRes?.message || 'Wallet payment failed.');
          return;
        }
        await proceedAfterPlanPayment(`WALLET-${Date.now()}`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Payment confirmation failed. Please try again.');
    } finally {
      setIsPaying(false);
    }
  };

  const handleBachsPaid = async (ref: string) => {
    setBachsSession(null);
    setIsPaying(true);
    try {
      const upgRes = await api.subscriptions.upgrade(activePlan.plan_id, {
        payment_method: 'bachs',
        payment_reference: ref,
        auto_renew: autoRenew,
        duration,
      });
      if (!upgRes?.status) {
        setErrorMsg(upgRes?.message || 'Bachs payment confirmation failed.');
        return;
      }
      await proceedAfterPlanPayment(ref);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Payment confirmation failed. Please try again.');
    } finally {
      setIsPaying(false);
    }
  };

  const handleStep2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    const trimmedShopName = shopName.trim();

    if (!trimmedShopName) {
      errors.shopName = 'Shop name is required.';
    } else if (trimmedShopName.length < 3) {
      errors.shopName = 'Shop name must be at least 3 characters.';
    } else if (trimmedShopName.length > 150) {
      errors.shopName = 'Shop name must be 150 characters or fewer.';
    }

    if (storeType === 'verified_physical_shop') {
      const seenLocations = new Set<string>();
      physicalLocations.forEach((loc, idx) => {
        if (!loc.marketId) {
          errors[`loc_${idx}_marketId`] = 'Please select a physical market or choose Other.';
        } else if (loc.marketId === 'OTHER' && loc.customMarketName.trim().length < 2) {
          errors[`loc_${idx}_customMarketName`] = 'Enter your physical market name (min 2 chars).';
        }

        if (!loc.stallNumber.trim()) {
          errors[`loc_${idx}_stallNumber`] = 'Shop / Suite No. is required.';
        }

        const marketKey = loc.marketId === 'OTHER'
          ? `other:${loc.customMarketName.trim().toLowerCase()}`
          : loc.marketId;
        const suiteKey = loc.stallNumber.trim().toLowerCase();
        if (marketKey && suiteKey) {
          const combo = `${marketKey}|${suiteKey}`;
          if (seenLocations.has(combo)) {
            errors[`loc_${idx}_stallNumber`] = 'Duplicate market and shop number.';
          } else {
            seenLocations.add(combo);
          }
        }
      });
    } else if (storeType === 'online_home_vendor' || storeType === 'preorder_dropshipper') {
      if (!addressState.trim()) {
        errors.addressState = 'Please select your State.';
      }
      if (!addressLga.trim() || addressLga.trim().length < 2) {
        errors.addressLga = 'Please provide your Local Government (LGA).';
      }
      if (!addressLine.trim() || addressLine.trim().length < 5) {
        errors.addressLine = 'Please enter a valid street address (min 5 chars).';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstErr = Object.values(errors)[0];
      setErrorMsg(firstErr || 'Please fix the highlighted fields.');
      return;
    }

    setFieldErrors({});
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const firstLoc = physicalLocations[0];
      await onCompleteSetup({
        planId: activePlan.plan_id,
        planName: activePlan.name,
        fee: payPrice,
        shopName: trimmedShopName,
        storeType,
        marketId: storeType === 'verified_physical_shop' ? firstLoc?.marketId : undefined,
        customMarketName: storeType === 'verified_physical_shop' && firstLoc?.marketId === 'OTHER' ? firstLoc.customMarketName.trim() : undefined,
        stallNumber: storeType === 'verified_physical_shop' ? firstLoc?.stallNumber.trim() : undefined,
        locations: storeType === 'verified_physical_shop' ? physicalLocations : undefined,
        state: addressState.trim() || undefined,
        lga: addressLga.trim() || undefined,
        address: addressLine.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not save your shop.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`fixed inset-0 z-[80] overflow-y-auto ${
      isDark ? 'bg-[#0B0B0E] text-white' : 'bg-[#F6F7F9] text-neutral-900'
    }`}>
      {/* Sticky Full-Page Header */}
      <div className={`sticky top-0 z-20 border-b backdrop-blur-md ${
        isDark ? 'bg-[#111115]/90 border-neutral-800' : 'bg-white/90 border-neutral-200'
      }`}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (step === 2) {
                  setErrorMsg('');
                  setStep(1);
                } else if (step === 3) {
                  setErrorMsg('');
                  setStep(2);
                } else {
                  onClose();
                }
              }}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                isDark ? 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800 text-neutral-300' : 'border-neutral-200 bg-neutral-50 hover:bg-neutral-100 text-neutral-700'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-9 h-9 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center shadow-sm shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-tight">
                {step === 1
                  ? 'Choose Your Seller Plan'
                  : step === 2
                    ? `${activePlan.name} Plan Breakdown & Payment`
                    : 'Set Up Your Marketplaza Shop'}
              </h2>
              <p className="text-[11px] text-neutral-400">
                {step === 1
                  ? 'Select a plan to view full benefits and proceed to activation'
                  : step === 2
                    ? 'Review all plan inclusions and choose how you want to pay'
                    : `${activePlan.name} Plan Active (${activePlan.max_shops} physical location${activePlan.max_shops > 1 ? 's' : ''} allowed)`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-bold">
              {[
                { id: 1, label: '1. Plan' },
                { id: 2, label: '2. Review & Pay' },
                { id: 3, label: '3. Shop Setup' },
              ].map((s) => (
                <span
                  key={s.id}
                  className={`px-2.5 py-1 rounded-full border ${
                    step === s.id
                      ? 'bg-[#FF6B00]/15 border-[#FF6B00]/40 text-[#FF6B00]'
                      : step > s.id
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : isDark
                          ? 'border-neutral-800 text-neutral-500'
                          : 'border-neutral-200 text-neutral-400'
                  }`}
                >
                  {s.label}
                </span>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300' : 'bg-neutral-200 hover:bg-neutral-300 text-neutral-700'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* STEP 1: CHOOSE PLAN */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {plans.map((plan) => {
                const isSelected = selectedPlanId === plan.plan_id;
                const planRank = PLAN_RANKS[plan.plan_id] ?? 0;
                const isActiveCurrent =
                  hasExistingShop &&
                  plan.plan_id === currentActivePlanId &&
                  (currentActivePlanId === 'plan_free' || isCurrentPaidPlanActive);
                const isBlockedDowngrade =
                  hasExistingShop && isCurrentPaidPlanActive && planRank < currentPlanRank;
                const isDisabledPlan = Boolean(plan.is_coming_soon || isActiveCurrent || isBlockedDowngrade);
                return (
                  <div
                    key={plan.plan_id}
                    onClick={() => {
                      if (!isDisabledPlan) {
                        setSelectedPlanId(plan.plan_id);
                        setErrorMsg('');
                      } else if (isActiveCurrent) {
                        setErrorMsg(`Your ${plan.name} plan is already active. Upgrade to a higher plan instead.`);
                      } else if (isBlockedDowngrade) {
                        setErrorMsg(`Downgrading is locked until your current plan expires${formattedExpiry ? ` on ${formattedExpiry}` : ''}.`);
                      }
                    }}
                    className={`p-5 rounded-2xl border text-left flex flex-col justify-between transition-all ${
                      plan.is_coming_soon
                        ? 'opacity-65 cursor-not-allowed border-purple-500/30 bg-purple-950/10'
                        : isActiveCurrent
                          ? 'border-emerald-500/50 bg-emerald-500/10 cursor-not-allowed'
                          : isBlockedDowngrade
                            ? 'opacity-60 cursor-not-allowed border-neutral-800/60 bg-neutral-900/30'
                            : isSelected
                              ? 'border-[#FF6B00] bg-[#FF6B00]/10 ring-1 ring-[#FF6B00] cursor-pointer'
                              : isDark
                                ? 'border-neutral-800 bg-[#141418] hover:border-neutral-700 cursor-pointer'
                                : 'border-neutral-200 bg-white hover:border-neutral-300 cursor-pointer shadow-xs'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-black uppercase tracking-wider">{plan.name}</span>
                        {isActiveCurrent ? (
                          <span className="text-[9px] font-black px-2 py-0.5 rounded-full uppercase bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            Active Plan
                          </span>
                        ) : plan.badge && (
                          <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                            plan.is_coming_soon
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : plan.plan_id === 'plan_pro'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : 'bg-neutral-800 text-neutral-300'
                          }`}>
                            {plan.badge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-1 mb-1.5">
                        <span className="text-2xl font-black">NGN {(plan.price ?? 0).toLocaleString()}</span>
                        <span className="text-[11px] text-neutral-400">/ month</span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mb-4 leading-snug">{plan.tagline}</p>
                      <ul className="space-y-1.5 mb-4">
                        {plan.features.map((feat, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-[11px]">
                            <Check className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                            <span className={isDark ? 'text-neutral-200' : 'text-neutral-700'}>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-3">
                      <div className={`pt-2.5 border-t text-[11px] font-bold ${
                        isDark ? 'border-neutral-800 text-neutral-300' : 'border-neutral-200 text-neutral-700'
                      }`}>
                        {plan.platform_fee_percent}% platform fee per sale
                      </div>
                      {!plan.is_coming_soon && (
                        <button
                          type="button"
                          disabled={isActiveCurrent || isBlockedDowngrade}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isActiveCurrent || isBlockedDowngrade) return;
                            setSelectedPlanId(plan.plan_id);
                            setErrorMsg('');
                            setStep(2);
                          }}
                          className={`w-full py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-colors ${
                            isActiveCurrent
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 cursor-not-allowed'
                              : isBlockedDowngrade
                                ? 'bg-neutral-800/60 text-neutral-500 cursor-not-allowed'
                                : isSelected
                                  ? 'bg-[#FF6B00] hover:bg-orange-600 text-white cursor-pointer'
                                  : isDark
                                    ? 'bg-neutral-800 hover:bg-neutral-700 text-white cursor-pointer'
                                    : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900 cursor-pointer'
                          }`}
                        >
                          {isActiveCurrent
                            ? 'Active — Upgrade Higher'
                            : isBlockedDowngrade
                              ? `Locked until ${formattedExpiry || 'Expiry'}`
                              : `Select ${plan.name}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {errorMsg && <p className="text-xs font-semibold text-red-500">{errorMsg}</p>}

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-neutral-800/40">
              <div className="flex items-center gap-1.5 text-xs text-neutral-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Paid plans run for 31 days. Downgrades unlock after expiry.</span>
              </div>
              <button
                type="button"
                disabled={activePlan.is_coming_soon || isSelectedPlanAlreadyActive || isSelectedPlanBlockedDowngrade}
                onClick={() => {
                  setErrorMsg('');
                  setStep(2);
                }}
                className="px-6 py-3 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>View {activePlan.name} Breakdown</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: DETAILED PLAN BREAKDOWN & PAYMENT */}
        {step === 2 && (
          <div className="max-w-3xl mx-auto space-y-5">
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setStep(1);
              }}
              className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                isDark ? 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800 text-neutral-200' : 'border-neutral-200 bg-white hover:bg-neutral-100 text-neutral-700'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to All Plans
            </button>

            <div className={`p-6 rounded-3xl border space-y-5 ${
              isDark ? 'bg-[#141418] border-neutral-800' : 'bg-white border-neutral-200 shadow-xs'
            }`}>
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-neutral-800/50">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black">{activePlan.name}</span>
                    {activePlan.badge && (
                      <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-[#FF6B00]/15 text-[#FF6B00] uppercase">
                        {activePlan.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-400 mt-1">{activePlan.tagline}</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-black text-[#FF6B00]">NGN {payPrice.toLocaleString()}</div>
                  <div className="text-[11px] text-neutral-400">for {periodLabel}</div>
                  {activeQuote.discount_percent > 0 && (
                    <div className="text-[11px] text-emerald-500 font-bold">
                      <span className="line-through text-neutral-400 font-normal mr-1">NGN {Number(activeQuote.list_price).toLocaleString()}</span>
                      {activeQuote.discount_percent}% off
                    </div>
                  )}
                </div>
              </div>

              {activePlan.price > 0 && (
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold mb-2">Billing period</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {BILLING_PERIODS.map(b => {
                      const q = activePlan.periods?.[b.id];
                      const price = Number(q?.final_price ?? activePlan.price * b.months);
                      const selected = duration === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setDuration(b.id)}
                          className={`p-2.5 rounded-xl border text-left cursor-pointer ${
                            selected ? 'border-[#FF6B00] bg-[#FF6B00]/10' : (isDark ? 'border-neutral-700/60' : 'border-neutral-300')
                          }`}
                        >
                          <div className={`text-xs font-black ${selected ? 'text-[#FF6B00]' : ''}`}>{b.label}</div>
                          <div className="text-[11px] text-neutral-400">NGN {price.toLocaleString()}</div>
                          {Number(q?.discount_percent || 0) > 0 && (
                            <div className="text-[10px] font-bold text-emerald-500">{Number(q?.discount_percent)}% off</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-neutral-900/70 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                  <div className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold">Platform Fee</div>
                  <div className="text-sm font-black mt-0.5">{activePlan.platform_fee_percent}% per sale</div>
                </div>
                <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-neutral-900/70 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                  <div className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold">Physical Locations</div>
                  <div className="text-sm font-black mt-0.5">Up to {activePlan.max_shops} shop{activePlan.max_shops > 1 ? 's' : ''}</div>
                </div>
                <div className={`p-3.5 rounded-2xl border ${isDark ? 'bg-neutral-900/70 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                  <div className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold">Escrow Protection</div>
                  <div className="text-sm font-black mt-0.5 text-emerald-500">Included</div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-black uppercase tracking-wider mb-3">Everything Included in {activePlan.name}</h4>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {activePlan.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs">
                      <Check className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
                      <span className={isDark ? 'text-neutral-200' : 'text-neutral-700'}>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {activePlan.price > 0 && (
              <div className={`p-5 rounded-3xl border space-y-3.5 ${
                isDark ? 'bg-[#141418] border-neutral-800' : 'bg-white border-neutral-200 shadow-xs'
              }`}>
                <span className="text-xs font-black uppercase tracking-wider block">Proceed to Pay</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('wallet')}
                    className={`p-3.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2.5 cursor-pointer ${
                      paymentMethod === 'wallet' ? 'border-[#FF6B00] bg-[#FF6B00]/10 text-[#FF6B00]' : 'border-neutral-700/60'
                    }`}
                  >
                    <Wallet className="w-4 h-4 shrink-0" />
                    <div>
                      <div>Marketplaza Wallet</div>
                      <div className="text-[10px] text-neutral-400 font-normal">Bal: NGN {walletBalance.toLocaleString()}</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bachs')}
                    className={`p-3.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2.5 cursor-pointer ${
                      paymentMethod === 'bachs' ? 'border-[#FF6B00] bg-[#FF6B00]/10 text-[#FF6B00]' : 'border-neutral-700/60'
                    }`}
                  >
                    <CreditCard className="w-4 h-4 shrink-0" />
                    <div>
                      <div>Bachs Gateway</div>
                      <div className="text-[10px] text-neutral-400 font-normal">Card / Transfer / USSD</div>
                    </div>
                  </button>
                  {isTestingVoucherEnabled() && (
                    <button
                      type="button"
                      disabled={hasUsedTestingVoucher}
                      onClick={() => !hasUsedTestingVoucher && setPaymentMethod('voucher')}
                      className={`p-3.5 rounded-xl border text-left text-xs font-bold flex items-center gap-2.5 ${
                        hasUsedTestingVoucher
                          ? 'border-neutral-800 opacity-50 cursor-not-allowed'
                          : paymentMethod === 'voucher'
                            ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400 cursor-pointer'
                            : 'border-neutral-700/60 cursor-pointer'
                      }`}
                    >
                      <Ticket className="w-4 h-4 shrink-0" />
                      <div>
                        <div>Testing Voucher</div>
                        <div className="text-[10px] text-neutral-400 font-normal">
                          {hasUsedTestingVoucher ? 'Already used on this account' : 'Phase Testing Code'}
                        </div>
                      </div>
                    </button>
                  )}
                </div>

                {paymentMethod === 'voucher' && voucherFeatureOn && (
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => setVoucherCode(e.target.value)}
                    placeholder="Enter testing voucher (e.g. MPZ-TEST-2026)"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono ${
                      isDark ? 'bg-neutral-950 border-neutral-700 text-white' : 'bg-white border-neutral-300 text-neutral-900'
                    }`}
                  />
                )}

                <label className={`flex items-start gap-2.5 pt-2 cursor-pointer text-xs ${
                  isDark ? 'text-neutral-300' : 'text-neutral-700'
                }`}>
                  <input
                    type="checkbox"
                    checked={autoRenew}
                    onChange={(e) => setAutoRenew(e.target.checked)}
                    className="mt-0.5 rounded border-neutral-500 text-[#FF6B00] focus:ring-[#FF6B00]"
                  />
                  <span>
                    <strong className={isDark ? 'text-white' : 'text-neutral-900'}>Auto-resubscribe after 31 days</strong>
                    <span className="block text-[11px] text-neutral-400">
                      Automatically renew this plan from your wallet when the 31-day cycle expires, instead of downgrading to Regular.
                    </span>
                  </span>
                </label>
              </div>
            )}

            {errorMsg && <p className="text-xs font-semibold text-red-500">{errorMsg}</p>}

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg('');
                  setStep(1);
                }}
                className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                  isDark ? 'border-neutral-700 hover:bg-neutral-800' : 'border-neutral-300 hover:bg-neutral-100'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Change Plan
              </button>
              <button
                type="button"
                disabled={isPaying}
                onClick={handleStep1Confirm}
                className="px-6 py-3 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>
                  {isPaying
                    ? 'Confirming Payment...'
                    : activePlan.price === 0
                      ? 'Activate Regular & Set Up Shop'
                      : `Proceed to Pay NGN ${payPrice.toLocaleString()}`}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: SHOP SETUP */}
        {step === 3 && (
          <form noValidate onSubmit={handleStep2Submit} className={`max-w-3xl mx-auto p-6 rounded-3xl border space-y-4 ${
            isDark ? 'bg-[#141418] border-neutral-800' : 'bg-white border-neutral-200 shadow-xs'
          }`}>
            {paymentConfirmedRef && (
              <div className="px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                Payment confirmed ({paymentConfirmedRef}). Now set up your shop details below.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">Shop Name *</label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={shopName}
                  onChange={(e) => {
                    setShopName(e.target.value);
                    clearFieldError('shopName');
                  }}
                  placeholder="e.g. Chidi Electronics Hub"
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs font-semibold outline-none focus:ring-2 ${
                    fieldErrors.shopName
                      ? 'border-red-500 focus:ring-red-500'
                      : 'focus:ring-[#FF6B00] ' + (isDark ? 'border-neutral-700' : 'border-neutral-200')
                  } ${
                    isDark ? 'bg-neutral-900 text-white' : 'bg-neutral-50 text-neutral-900'
                  }`}
                />
                {fieldErrors.shopName && (
                  <p className="text-[11px] font-semibold text-red-500 mt-1">{fieldErrors.shopName}</p>
                )}
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">Store Type *</label>
                <select
                  value={storeType}
                  onChange={(e) => {
                    setStoreType(e.target.value as any);
                    setFieldErrors({});
                    setErrorMsg('');
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl border text-xs font-semibold outline-none focus:ring-2 focus:ring-[#FF6B00] ${
                    isDark ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                  }`}
                >
                  <option value="verified_physical_shop">Physical Market Shop</option>
                  <option value="online_home_vendor">Online / WhatsApp Vendor</option>
                  <option value="preorder_dropshipper">Pre-Order / Dropshipper</option>
                  <option value="digital_creator">Digital Creator / Service</option>
                </select>
              </div>
            </div>

            {storeType === 'verified_physical_shop' ? (
              <div className={`p-4 rounded-2xl border space-y-3 ${
                isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
              }`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-wider">Physical Market Locations</h4>
                    <p className="text-[11px] text-neutral-400">
                      Your {activePlan.name} plan allows up to {activePlan.max_shops} physical location{activePlan.max_shops > 1 ? 's' : ''}.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={marketStateFilter}
                      onChange={(e) => setMarketStateFilter(e.target.value)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold ${
                        isDark ? 'bg-neutral-950 border-neutral-700 text-white' : 'bg-white border-neutral-300 text-neutral-900'
                      }`}
                    >
                      <option value="All">All Nigerian States ({marketsList.length})</option>
                      {NIGERIAN_STATES_AND_LGAS.map(s => (
                        <option key={s.state} value={s.state}>{s.state}</option>
                      ))}
                    </select>
                    {physicalLocations.length < activePlan.max_shops && (
                      <button
                        type="button"
                        onClick={() => setPhysicalLocations(prev => [...prev, { marketId: filteredMarkets[0]?.market_id || marketsList[0]?.market_id || 'OTHER', customMarketName: '', stallNumber: '' }])}
                        className="px-2.5 py-1.5 rounded-lg bg-[#FF6B00]/15 text-[#FF6B00] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Location
                      </button>
                    )}
                  </div>
                </div>

                {physicalLocations.map((loc, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start">
                    <div className="sm:col-span-5">
                      <select
                        value={loc.marketId}
                        onChange={(e) => {
                          setPhysicalLocations(prev => prev.map((l, i) => i === idx ? { ...l, marketId: e.target.value } : l));
                          clearFieldError(`loc_${idx}_marketId`);
                          clearFieldError(`loc_${idx}_customMarketName`);
                        }}
                        className={`w-full px-3 py-2 rounded-xl border text-xs font-semibold ${
                          fieldErrors[`loc_${idx}_marketId`]
                            ? 'border-red-500'
                            : isDark ? 'border-neutral-700' : 'border-neutral-300'
                        } ${
                          isDark ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-900'
                        }`}
                      >
                        <option value="">Select Physical Market *</option>
                        {filteredMarkets.map(m => (
                          <option key={m.market_id} value={m.market_id}>
                            {m.name}{m.state ? ` (${m.state})` : ''}
                          </option>
                        ))}
                        <option value="OTHER">Other (Enter market name)</option>
                      </select>
                      {fieldErrors[`loc_${idx}_marketId`] && (
                        <p className="text-[11px] font-semibold text-red-500 mt-1">{fieldErrors[`loc_${idx}_marketId`]}</p>
                      )}
                    </div>
                    {loc.marketId === 'OTHER' && (
                      <div className="sm:col-span-4">
                        <input
                          type="text"
                          value={loc.customMarketName}
                          onChange={(e) => {
                            setPhysicalLocations(prev => prev.map((l, i) => i === idx ? { ...l, customMarketName: e.target.value } : l));
                            clearFieldError(`loc_${idx}_customMarketName`);
                          }}
                          placeholder="Enter your physical market name *"
                          className={`w-full px-3 py-2 rounded-xl border text-xs ${
                            fieldErrors[`loc_${idx}_customMarketName`]
                              ? 'border-red-500'
                              : isDark ? 'border-neutral-700' : 'border-neutral-300'
                          } ${
                            isDark ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-900'
                          }`}
                        />
                        {fieldErrors[`loc_${idx}_customMarketName`] && (
                          <p className="text-[11px] font-semibold text-red-500 mt-1">{fieldErrors[`loc_${idx}_customMarketName`]}</p>
                        )}
                      </div>
                    )}
                    <div className={loc.marketId === 'OTHER' ? 'sm:col-span-2' : 'sm:col-span-6'}>
                      <input
                        type="text"
                        value={loc.stallNumber}
                        onChange={(e) => {
                          setPhysicalLocations(prev => prev.map((l, i) => i === idx ? { ...l, stallNumber: e.target.value } : l));
                          clearFieldError(`loc_${idx}_stallNumber`);
                        }}
                        placeholder="Shop / Suite No. *"
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${
                          fieldErrors[`loc_${idx}_stallNumber`]
                            ? 'border-red-500'
                            : isDark ? 'border-neutral-700' : 'border-neutral-300'
                        } ${
                          isDark ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-900'
                        }`}
                      />
                      {fieldErrors[`loc_${idx}_stallNumber`] && (
                        <p className="text-[11px] font-semibold text-red-500 mt-1">{fieldErrors[`loc_${idx}_stallNumber`]}</p>
                      )}
                    </div>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhysicalLocations(prev => prev.filter((_, i) => i !== idx));
                          setFieldErrors({});
                        }}
                        className="sm:col-span-1 p-2 text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : storeType === 'online_home_vendor' || storeType === 'preorder_dropshipper' ? (
              <div className={`p-4 rounded-2xl border space-y-3 ${
                isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
              }`}>
                <div className="flex items-center gap-2 text-xs font-bold">
                  <MapPin className="w-4 h-4 text-[#FF6B00]" />
                  <span>
                    {hasSavedProfileAddress
                      ? 'Using your saved profile location (you can adjust if needed)'
                      : 'Enter your physical location for dispatch pickup & trust verification'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <select
                      required
                      value={addressState}
                      onChange={(e) => {
                        setAddressState(e.target.value);
                        setAddressLga('');
                        clearFieldError('addressState');
                        clearFieldError('addressLga');
                      }}
                      className={`w-full px-3 py-2 rounded-xl border text-xs ${
                        fieldErrors.addressState
                          ? 'border-red-500'
                          : isDark ? 'border-neutral-700' : 'border-neutral-300'
                      } ${
                        isDark ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-900'
                      }`}
                    >
                      <option value="">Select State *</option>
                      {NIGERIAN_STATES_AND_LGAS.map(s => (
                        <option key={s.state} value={s.state}>{s.state}</option>
                      ))}
                    </select>
                    {fieldErrors.addressState && (
                      <p className="text-[11px] font-semibold text-red-500 mt-1">{fieldErrors.addressState}</p>
                    )}
                  </div>
                  <div>
                    {selectedStateLgas.length > 0 ? (
                      <select
                        required
                        value={addressLga}
                        onChange={(e) => {
                          setAddressLga(e.target.value);
                          clearFieldError('addressLga');
                        }}
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${
                          fieldErrors.addressLga
                            ? 'border-red-500'
                            : isDark ? 'border-neutral-700' : 'border-neutral-300'
                        } ${
                          isDark ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-900'
                        }`}
                      >
                        <option value="">Select LGA *</option>
                        {selectedStateLgas.map(lga => (
                          <option key={lga} value={lga}>{lga}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        required
                        value={addressLga}
                        onChange={(e) => {
                          setAddressLga(e.target.value);
                          clearFieldError('addressLga');
                        }}
                        placeholder="Local Government (LGA) *"
                        className={`w-full px-3 py-2 rounded-xl border text-xs ${
                          fieldErrors.addressLga
                            ? 'border-red-500'
                            : isDark ? 'border-neutral-700' : 'border-neutral-300'
                        } ${
                          isDark ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-900'
                        }`}
                      />
                    )}
                    {fieldErrors.addressLga && (
                      <p className="text-[11px] font-semibold text-red-500 mt-1">{fieldErrors.addressLga}</p>
                    )}
                  </div>
                  <div>
                    <input
                      type="text"
                      required
                      value={addressLine}
                      onChange={(e) => {
                        setAddressLine(e.target.value);
                        clearFieldError('addressLine');
                      }}
                      placeholder="Street Address *"
                      className={`w-full px-3 py-2 rounded-xl border text-xs ${
                        fieldErrors.addressLine
                          ? 'border-red-500'
                          : isDark ? 'border-neutral-700' : 'border-neutral-300'
                      } ${
                        isDark ? 'bg-neutral-950 text-white' : 'bg-white text-neutral-900'
                      }`}
                    />
                    {fieldErrors.addressLine && (
                      <p className="text-[11px] font-semibold text-red-500 mt-1">{fieldErrors.addressLine}</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className={`p-3.5 rounded-xl border text-xs ${
                isDark ? 'bg-neutral-900/60 border-neutral-800 text-neutral-300' : 'bg-neutral-50 border-neutral-200 text-neutral-600'
              }`}>
                Digital Creator / Service shop selected — instant digital downloads &amp; remote service bookings enabled.
              </div>
            )}

            {errorMsg && <p ref={errorRef} className="text-xs font-semibold text-red-500 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2">{errorMsg}</p>}

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-neutral-800/50">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2 rounded-xl border border-neutral-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Shop...</span>
                  </>
                ) : (
                  <>
                    <span>Complete Shop Setup</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
      <BachsPaymentModal
        isOpen={Boolean(bachsSession)}
        onClose={() => setBachsSession(null)}
        amount={bachsSession?.amount || 0}
        currencySymbol="NGN "
        customerName={userProfile?.name || 'Marketplaza User'}
        orderReference={bachsSession?.reference || ''}
        authorizationUrl={bachsSession?.url}
        paymentPurpose="subscription_upgrade"
        paymentMetadata={{ plan_id: activePlan.plan_id, duration }}
        theme={isDark ? 'dark' : 'light'}
        onPaymentSuccess={(ref) => { handleBachsPaid(ref); }}
      />
    </div>
  );
};

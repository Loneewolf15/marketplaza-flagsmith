import { useState, useRef, useMemo, useEffect } from 'react';
import { 
  X, MapPin, Truck, Wallet, ShieldCheck, ArrowRight, CheckCircle2, Sparkles, ShoppingBag, ChevronDown, ChevronUp, AlertCircle, Store, Check, CreditCard, Lock
} from 'lucide-react';
import { CartItem, DeliveryPricingConfig } from '../types';
import { ProcessingOverlay } from './ProcessingOverlay';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { VariantBadges } from './VariantBadges';
import { TransactionPinModal } from './TransactionPinModal';
import { ChangePinModal } from './ChangePinModal';
import { BachsPaymentModal } from './BachsPaymentModal';
import { calculateDeliveryFee, getSellerPickupLocation, DEFAULT_DELIVERY_PRICING_CONFIG } from '../utils/deliveryAndEscrow';
import { getSafeProductImageUrl, getProductFallbackImage, resolveProductImageUrl } from '../utils/imageUrl';
import { api } from '../services/apiClient';
import { getCheckoutTrustVariant, trackExperimentEvent } from '../services/flagsmithService';

interface CheckoutOverlayProps {
  cart: CartItem[];
  user?: any;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  onClose: () => void;
  onOrderSuccess: (
    address: string,
    deliveryFee: number,
    deliveryFeePaidBy: 'seller' | 'buyer',
    deliveryOption: string,
    buyerName?: string,
    buyerPhone?: string,
    paymentMethod?: 'bachs' | 'wallet',
    couponCode?: string
  ) => Promise<boolean | void> | boolean | void;
  currencySymbol: string;
  walletBalance: number;
  theme?: 'light' | 'dark';
  onNavigateToWallet?: () => void;
  isWalletActive?: boolean;
  walletStatus?: string;
  onActivateWallet?: () => void;
  deliveryPricingConfig?: DeliveryPricingConfig;
}

export function CheckoutOverlay({
  cart,
  user,
  isAuthenticated = false,
  onRequireAuth,
  onClose,
  onOrderSuccess,
  currencySymbol,
  walletBalance,
  theme = 'light',
  onNavigateToWallet,
  isWalletActive = true,
  walletStatus,
  onActivateWallet,
  deliveryPricingConfig = DEFAULT_DELIVERY_PRICING_CONFIG
}: CheckoutOverlayProps) {
  const isDark = theme === 'dark';
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  
  // Checkout data fields
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState(user?.location || '');
  const [city, setCity] = useState(user?.state ? `${user.state}, Nigeria` : 'Lagos, Nigeria');
  const [deliveryOption, setDeliveryOption] = useState('standard');
  const [paymentMethod, setPaymentMethod] = useState<'wallet' | 'bachs'>('wallet');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount_amount: number; discount_type: string; discount_value: number } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.name && !name) setName(user.name);
      if (user.phone && !phone) setPhone(user.phone);
      if (user.location && !address) setAddress(user.location);
      if (user.state && (!city || city === 'Lagos, Nigeria')) setCity(`${user.state}, Nigeria`);
    }
  }, [user]);

  // Helper to detect if an item has been 100% paid via Pay Small Small (PSS) installments
  const isPssClearedItem = (item: CartItem) => {
    return (
      item.isPssCleared === true ||
      item.product.name.includes('(PSS 100% Cleared)') ||
      (item.product.isPss && item.product.price === 0 && ((item.product.pssPrice || 0) > 0 || (item.pssClearedPrice || 0) > 0))
    );
  };

  // The actual product retail / agreed price (what the product originally costs)
  const getItemActualPrice = (item: CartItem) => {
    if (isPssClearedItem(item)) {
      return item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
    }
    return item.product.price || 0;
  };

  // Total retail price of all products in cart
  const totalRetailProductValue = cart.reduce((acc, item) => acc + (getItemActualPrice(item) * item.quantity), 0);

  // Total PSS installment credits (already paid in full)
  const totalPssClearedCredit = cart.reduce((acc, item) => {
    if (isPssClearedItem(item)) {
      return acc + (getItemActualPrice(item) * item.quantity);
    }
    return acc;
  }, 0);

  const hasPssClearedItems = totalPssClearedCredit > 0;

  // Product balance due now at checkout (excluding items already 100% paid via PSS installments)
  const subtotal = cart.reduce((acc, item) => {
    if (isPssClearedItem(item)) {
      return acc;
    }
    return acc + (item.product.price * item.quantity);
  }, 0);
  
  // Checkout does not charge platform delivery fees; if seller included a delivery fee in listed price,
  // deduct it when the buyer selects Shop Pickup (Collect In-Store).
  const deliveryCost = 0;
  const hasIncludedDelivery = false;
  const attachedDeliveryFee = 0;
  const deliveryFeePaidBy: 'seller' | 'buyer' = 'seller';

  const pickupDeliverySavings = useMemo(() => {
    if (deliveryOption !== 'pickup') return 0;
    return cart.reduce((acc, item) => {
      if (item.product.includeDeliveryFee && (item.product.estimatedDeliveryFee || 0) > 0) {
        const fee = Number(item.product.estimatedDeliveryFee || 0);
        const maxDeduct = Math.max(0, (item.product.price || 0) - 1);
        return acc + Math.min(fee, maxDeduct) * item.quantity;
      }
      return acc;
    }, 0);
  }, [cart, deliveryOption]);

  const effectiveSubtotal = Math.max(0, subtotal - pickupDeliverySavings);
  const couponDiscount = appliedCoupon ? Math.min(effectiveSubtotal, appliedCoupon.discount_amount) : 0;
  const totalCost = Math.max(0, effectiveSubtotal - couponDiscount);

  // Group items by seller for clean multi-seller checkout display
  const sellerGroups = useMemo(() => {
    const groups: { sellerId: string; sellerName: string; pickupLocation: string; isGenesisMember?: boolean; items: CartItem[] }[] = [];
    cart.forEach(item => {
      const sId = item.product.sellerId || item.product.sellerName || 'seller';
      const sName = item.product.sellerName || 'Marketplace Seller';
      let group = groups.find(g => g.sellerId === sId);
      if (!group) {
        group = {
          sellerId: sId,
          sellerName: sName,
          pickupLocation: getSellerPickupLocation(item.product),
          isGenesisMember: item.product.isGenesisMember,
          items: []
        };
        groups.push(group);
      }
      group.items.push(item);
    });
    return groups;
  }, [cart]);

  const handleNextStep = () => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    if (step < 4) {
      setStep((prev) => (prev + 1) as any);
    }
  };

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [processingError, setProcessingError] = useState('');
  const [showPinModal, setShowPinModal] = useState(false);
  const [showChangePinModal, setShowChangePinModal] = useState(false);
  const [showBachsGatewayModal, setShowBachsGatewayModal] = useState(false);
  const [activeBachsRef, setActiveBachsRef] = useState('');
  const [activeBachsUrl, setActiveBachsUrl] = useState('');
  const isSubmittingOrderRef = useRef(false);

  const handlePrevStep = () => {
    if (step > 1) {
      setStep((prev) => (prev - 1) as any);
    }
  };

  const trustVariant = getCheckoutTrustVariant();

  const executeOrderSubmission = async () => {
    if (isSubmittingOrderRef.current) return;
    isSubmittingOrderRef.current = true;
    setIsProcessing(true);
    setProcessingStatus('processing');
    setProcessingError('');

    try {
      const ok = await onOrderSuccess(`${address}, ${city}`, attachedDeliveryFee, deliveryFeePaidBy, deliveryOption, name, phone, paymentMethod, appliedCoupon?.code);
      if (ok !== false) {
        trackExperimentEvent('checkout_completed', {
          trust_variant: trustVariant,
          payment_method: paymentMethod,
          total_cost: totalCost,
        });
      }
    } finally {
      setIsProcessing(false);
      isSubmittingOrderRef.current = false;
    }
  };

  const handleSubmitOrder = async () => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    if (isSubmittingOrderRef.current || isProcessing) return;

    if (paymentMethod === 'bachs') {
      setIsProcessing(true);
      setProcessingStatus('processing');
      try {
        const initRes = await api.post('payments/initialize', {
          provider: 'bachs',
          amount: totalCost,
          currency: 'NGN',
          email: user?.email || 'customer@marketplaza.ng',
          customer_name: name || user?.name || 'Customer',
          description: `Marketplaza Escrow Order for ${cart.length} items`,
          metadata: {
            customer_name: name || user?.name || 'Customer',
            customer_phone: phone || user?.phone || '',
            delivery_address: `${address}, ${city}`,
            delivery_option: deliveryOption
          }
        });

        if (initRes.status && initRes.data) {
          // Prefer checkout_url (live Bachs session slug) over authorization_url
          const authUrl = initRes.data.checkout_url || initRes.data.authorization_url;
          const bachsRef = initRes.data.reference || `chk_mpz_${Date.now()}`;
          if (authUrl) {
            setActiveBachsRef(bachsRef);
            setActiveBachsUrl(authUrl);
            setIsProcessing(false);
            setShowBachsGatewayModal(true);
            return;
          }
        }

        // Real API failed or returned an error message
        setIsProcessing(false);
        setProcessingStatus('error');
        setProcessingError(initRes.message || 'Unable to initialize Bachs payment session. Please try again.');
        return;
      } catch (err: any) {
        setIsProcessing(false);
        setProcessingStatus('error');
        setProcessingError(err?.message || 'Network error connecting to Bachs gateway. Please try again.');
        return;
      }
    }

    if (paymentMethod === 'wallet') {
      if (walletBalance < totalCost) {
        setIsProcessing(true);
        setProcessingStatus('error');
        setProcessingError(`Insufficient wallet balance (${currencySymbol}${walletBalance.toLocaleString()}) to authorize payment of ${currencySymbol}${totalCost.toLocaleString()}. Please fund your wallet.`);
        return;
      }
      // Trigger 4-digit PIN verification modal
      setShowPinModal(true);
      return;
    }

    executeOrderSubmission();
  };

  return (
    <div id="checkout-overlay-panel" className={`fixed inset-0 z-[100] flex flex-col justify-between overflow-hidden select-none ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-white text-black'}`}>
      
      {/* Obsidian Luxe Checkout Header */}
      <div className={`h-14 px-4 border-b flex items-center shrink-0 backdrop-blur-xl ${
        theme === 'dark' ? 'bg-[#0f0f13]/90 border-white/[0.08] text-white' : 'bg-white/90 border-neutral-200/80 text-black'
      }`}>
        <div className="max-w-2xl mx-auto w-full flex justify-between items-center">
          <button 
            onClick={step === 1 ? onClose : handlePrevStep}
            className={`text-xs font-bold cursor-pointer transition-colors ${
              theme === 'dark' ? 'text-neutral-400 hover:text-white' : 'text-neutral-600 hover:text-black'
            }`}
          >
            {step === 1 ? 'Cancel' : 'Back'}
          </button>
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span className="font-display font-black text-sm tracking-tight">Secure Checkout</span>
          </div>
          <span className="text-[10px] font-mono text-neutral-400 font-bold px-2 py-0.5 rounded-full bg-white/5 border border-white/10">
            {step}/4
          </span>
        </div>
      </div>

      {/* Steps Visualizer Indicator Bar */}
      <div className={`px-6 py-2.5 border-b flex justify-between items-center shrink-0 ${
        theme === 'dark' ? 'bg-[#121216] border-white/[0.06]' : 'bg-neutral-50 border-neutral-200/60'
      }`}>
        {[
          { num: 1, label: 'Address' },
          { num: 2, label: 'Dispatch' },
          { num: 3, label: 'Payment' },
          { num: 4, label: 'Confirm' }
        ].map((s) => (
          <div key={s.num} className="flex items-center gap-1.5">
            <div className={`w-5.5 h-5.5 rounded-full flex items-center justify-center text-[10px] font-black transition-all ${
              step === s.num 
                ? 'bg-[#FF6B00] text-white shadow-md glow-orange-sm scale-105' 
                : step > s.num 
                  ? 'bg-emerald-600 text-white' 
                  : 'bg-neutral-200 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-500'
            }`}>
              {step > s.num ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : s.num}
            </div>
            <span className={`text-[10px] font-bold ${
              step === s.num ? (theme === 'dark' ? 'text-white' : 'text-black') : 'text-neutral-400'
            }`}>
              {s.label}
            </span>
            {s.num < 4 && <span className="text-neutral-300 dark:text-neutral-800 text-xs">→</span>}
          </div>
        ))}
      </div>

      {/* Main Content Areas based on active Step */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-2xl mx-auto w-full">
        
        {/* PSS Cleared Celebratory Banner */}
        {hasPssClearedItems && (
          <div className={`p-3.5 rounded-2xl border flex items-start gap-3 transition-all ${
            isDark 
              ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300' 
              : 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
          }`}>
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
              <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h5 className="font-extrabold text-xs tracking-tight flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                  <span>Pay Small Small 100% Cleared</span>
                  <span className="text-[9.5px] px-2 py-0.5 rounded-full bg-emerald-600 text-white font-mono font-black">
                    {currencySymbol}{totalPssClearedCredit.toLocaleString()} Paid
                  </span>
                </h5>
              </div>
              <p className={`text-[11px] leading-relaxed ${isDark ? 'text-emerald-300/80' : 'text-emerald-800/90'}`}>
                The full retail price of <strong className="font-bold">{currencySymbol}{totalRetailProductValue.toLocaleString()}</strong> has been 100% cleared via installments. Only your dispatch delivery fee is payable at checkout!
              </p>
            </div>
          </div>
        )}

        {/* Top Order Items & Variants Banner (Visible on Steps 1, 2, 3 so buyer confirms what is being ordered) */}
        {step < 4 && cart.length > 0 && (
          <div className={`rounded-2xl border p-3 text-left space-y-2.5 transition-all ${
            theme === 'dark' ? 'bg-[#141414] border-neutral-800' : 'bg-white border-neutral-200'
          }`}>
            <div className="flex items-center justify-between">
              <span className={`text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 ${
                theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'
              }`}>
                <ShoppingBag className="w-3.5 h-3.5 text-[#FF6B00]" />
                Items In This Order ({cart.length})
              </span>
              <div className="text-right">
                {hasPssClearedItems ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold text-neutral-400 line-through font-mono">
                      {currencySymbol}{totalRetailProductValue.toLocaleString()}
                    </span>
                    <span className="text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.2 rounded border border-emerald-500/20">
                      100% Paid (PSS)
                    </span>
                  </div>
                ) : (
                  <span className="text-[10px] font-bold text-[#FF6B00] font-mono">
                    {currencySymbol}{subtotal.toLocaleString()}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {cart.map((item, idx) => {
                const isCleared = isPssClearedItem(item);
                const actualPrice = getItemActualPrice(item);

                return (
                  <div 
                    key={idx} 
                    className={`p-2.5 rounded-xl border flex gap-3 items-center ${
                      theme === 'dark' ? 'bg-black border-neutral-800' : 'bg-white border-neutral-200/70'
                    }`}
                  >
                    <img 
                      src={getSafeProductImageUrl(item.product) || resolveProductImageUrl(item.product.image) || (Array.isArray(item.product.images) && item.product.images[0]) || getProductFallbackImage(item.product.category, item.product.name)} 
                      alt={item.product.name} 
                      className={`w-12 h-12 rounded-lg object-cover shrink-0 border ${
                        theme === 'dark' ? 'border-neutral-800 bg-neutral-900' : 'border-neutral-200/50 bg-neutral-100'
                      }`}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getProductFallbackImage(item.product.category, item.product.name);
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1.5">
                        <h5 className={`text-xs font-bold truncate ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                          {item.product.name}
                        </h5>
                        {isCleared && (
                          <span className="text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.2 rounded border border-emerald-500/20 shrink-0">
                            100% Cleared
                          </span>
                        )}
                      </div>

                      {/* Prominent Variant Badges */}
                      <div className="mt-1">
                        <VariantBadges 
                          selectedSize={item.selectedSize}
                          selectedColor={item.selectedColor}
                          selectedVariants={item.selectedVariants}
                          size="xs"
                        />
                      </div>

                      {/* Live Inventory & Low Stock Alerts */}
                      {typeof item.product.stock === 'number' && (
                        <div className="mt-1">
                          {item.product.stock === 0 && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-500 bg-red-500/10 border border-red-500/20 px-1.5 py-0.5 rounded-md">
                              Out of Stock
                            </span>
                          )}
                          {item.product.stock === 1 && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded-md">
                              Only 1 left in stock - order soon
                            </span>
                          )}
                          {item.product.stock > 1 && item.product.stock <= 3 && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded-md">
                              Only {item.product.stock} left in stock
                            </span>
                          )}
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[11px] mt-1 font-semibold">
                        <span className="text-neutral-500">Qty: {item.quantity}</span>
                        {isCleared ? (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-neutral-400 font-normal">Price:</span>
                            <span className="font-extrabold text-xs font-mono text-neutral-900 dark:text-white">
                              {currencySymbol}{(actualPrice * item.quantity).toLocaleString()}
                            </span>
                            <span className="text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                              (Paid)
                            </span>
                          </div>
                        ) : (
                          <span className="font-bold text-[#FF6B00] font-mono">
                            {currencySymbol}{(item.product.price * item.quantity).toLocaleString()}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 1: Address Details */}
        {step === 1 && (
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Delivery Details</h4>

            <div>
              <label className={`block text-[10px] font-bold uppercase mb-1.5 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Recipient Name</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`w-full px-3.5 py-2.5 border rounded-xl text-xs transition-colors ${
                  isDark ? 'bg-white/[0.04] border-white/10 text-white placeholder-neutral-500 focus:border-[#FF6B00] focus:outline-none' : 'bg-neutral-50 border-neutral-200 text-black focus:border-[#FF6B00] focus:outline-none'
                }`}
                required
              />
            </div>

            <div>
              <label className={`block text-[10px] font-bold uppercase mb-1.5 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Recipient Phone</label>
              <input 
                type="text" 
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`w-full px-3.5 py-2.5 border rounded-xl text-xs transition-colors ${
                  isDark ? 'bg-white/[0.04] border-white/10 text-white placeholder-neutral-500 focus:border-[#FF6B00] focus:outline-none' : 'bg-neutral-50 border-neutral-200 text-black focus:border-[#FF6B00] focus:outline-none'
                }`}
                required
              />
            </div>

            <div>
              <label className={`block text-[10px] font-bold uppercase mb-1.5 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Street Address</label>
              <input 
                type="text" 
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Apartment, street name, house number"
                className={`w-full px-3.5 py-2.5 border rounded-xl text-xs transition-colors ${
                  isDark ? 'bg-white/[0.04] border-white/10 text-white placeholder-neutral-500 focus:border-[#FF6B00] focus:outline-none' : 'bg-neutral-50 border-neutral-200 text-black placeholder-neutral-400 focus:border-[#FF6B00] focus:outline-none'
                }`}
                required
              />
            </div>

            <div>
              <label className={`block text-[10px] font-bold uppercase mb-1.5 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>City & State</label>
              <input 
                type="text" 
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={`w-full px-3.5 py-2.5 border rounded-xl text-xs transition-colors ${
                  isDark ? 'bg-white/[0.04] border-white/10 text-white placeholder-neutral-500 focus:border-[#FF6B00] focus:outline-none' : 'bg-neutral-50 border-neutral-200 text-black focus:border-[#FF6B00] focus:outline-none'
                }`}
                required
              />
            </div>
          </div>
        )}

        {/* Step 2: Fulfillment Method (No checkout delivery fee) */}
        {step === 2 && (
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Fulfillment Method</h4>

            <button 
              type="button" 
              onClick={() => setDeliveryOption('standard')}
              className={`w-full p-4 rounded-xl border text-left flex gap-3 transition-all cursor-pointer ${
                deliveryOption === 'standard' 
                  ? 'border-[#FF6B00] bg-orange-500/10' 
                  : isDark ? 'border-neutral-800 bg-[#141414]' : 'border-neutral-200 bg-white'
              }`}
            >
              <Truck className={`w-5 h-5 mt-0.5 ${deliveryOption === 'standard' ? 'text-[#FF6B00]' : isDark ? 'text-neutral-400' : 'text-neutral-600'}`} />
              <div>
                <span className={`text-xs font-bold block ${isDark ? 'text-white' : 'text-black'}`}>Seller-Arranged Delivery</span>
                <span className={`text-[10px] mt-0.5 block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Each seller coordinates delivery directly with you</span>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-1 block">
                  No delivery fee at checkout
                </span>
              </div>
            </button>

            <button 
              type="button" 
              onClick={() => setDeliveryOption('pickup')}
              className={`w-full p-4 rounded-xl border text-left flex gap-3 transition-all cursor-pointer ${
                deliveryOption === 'pickup' 
                  ? 'border-[#FF6B00] bg-orange-500/10' 
                  : isDark ? 'border-neutral-800 bg-[#141414]' : 'border-neutral-200 bg-white'
              }`}
            >
              <Store className={`w-5 h-5 mt-0.5 ${deliveryOption === 'pickup' ? 'text-[#FF6B00]' : isDark ? 'text-neutral-400' : 'text-neutral-600'}`} />
              <div>
                <span className={`text-xs font-bold block ${isDark ? 'text-white' : 'text-black'}`}>Shop Pickup (Collect In-Store)</span>
                <span className={`text-[10px] mt-0.5 block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Collect from the seller&apos;s shop using a 4-digit Pickup OTP</span>
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-1 block">
                  {currencySymbol}0 at checkout
                </span>
              </div>
            </button>
          </div>
        )}

        {/* Step 3: Payment Options */}
        {step === 3 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Payment Options</h4>
              <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Genesis Shield Escrow
              </span>
            </div>

            {/* Option 1: Marketplaza In-App Wallet (Recommended) */}
            <button 
              type="button" 
              onClick={() => setPaymentMethod('wallet')}
              className={`w-full p-4 rounded-xl border text-left flex gap-3 transition-all cursor-pointer relative ${
                paymentMethod === 'wallet' 
                  ? 'border-[#FF6B00] bg-orange-500/10 ring-1 ring-[#FF6B00]' 
                  : isDark ? 'border-neutral-800 bg-[#141414] hover:border-neutral-700' : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                paymentMethod === 'wallet' 
                  ? 'bg-[#FF6B00] text-white shadow-sm' 
                  : isDark ? 'bg-neutral-800 text-neutral-400' : 'bg-neutral-100 text-neutral-600'
              }`}>
                <Wallet className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-xs font-bold block truncate ${isDark ? 'text-white' : 'text-black'}`}>Marketplaza Wallet</span>
                  <span className="text-[9px] px-2 py-0.5 rounded-full font-black bg-[#FF6B00]/15 text-[#FF6B00] border border-[#FF6B00]/25 whitespace-nowrap">
                    Instant &amp; Recommended
                  </span>
                </div>
                <span className={`text-[10.5px] mt-1 block leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  Available Balance: {currencySymbol}{walletBalance.toLocaleString()}
                </span>
                {walletBalance < totalCost ? (
                  <div className="mt-1 flex items-center justify-between">
                    <span className="text-[9px] text-red-500 font-bold block">Insufficient Balance</span>
                    <span 
                      onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                        onNavigateToWallet?.();
                      }}
                      className="text-[9px] text-[#FF6B00] font-bold hover:underline cursor-pointer"
                    >
                      Fund Wallet →
                    </span>
                  </div>
                ) : (
                  <span className="text-[9px] text-emerald-500 font-bold block mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Safe Secure Balance Active
                  </span>
                )}
              </div>
            </button>

            {/* Option 2: Bachs Payment Gateway */}
            <button 
              type="button" 
              onClick={() => setPaymentMethod('bachs')}
              className={`w-full p-4 rounded-xl border text-left flex gap-3 transition-all cursor-pointer relative ${
                paymentMethod === 'bachs' 
                  ? 'border-[#FF6B00] bg-orange-500/10 ring-1 ring-[#FF6B00]' 
                  : isDark ? 'border-neutral-800 bg-[#141414] hover:border-neutral-700' : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                paymentMethod === 'bachs' 
                  ? 'bg-[#FF6B00] text-white shadow-sm' 
                  : isDark ? 'bg-neutral-800 text-neutral-400' : 'bg-neutral-100 text-neutral-600'
              }`}>
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className={`text-xs font-bold block truncate ${isDark ? 'text-white' : 'text-black'}`}>
                    Bachs Gateway
                  </span>
                  <span className="text-[9px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/15 text-emerald-600 border border-emerald-500/20 whitespace-nowrap">
                    Card / Bank Transfer
                  </span>
                </div>
                <span className={`text-[10.5px] mt-1 block leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  Pay securely via the Bachs checkout session
                </span>
                <div className="mt-2 flex items-center gap-1.5 text-[9.5px] text-emerald-600 dark:text-emerald-400 font-bold">
                  <Lock className="w-3 h-3" />
                  <span>Secured in Genesis Shield Escrow until order delivery is confirmed</span>
                </div>
              </div>
            </button>
          </div>
        )}

        {/* Step 4: Final Confirmation */}
        {step === 4 && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h4 className={`text-[11px] font-black uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                Review Your Order
              </h4>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                isDark 
                  ? 'bg-[#FF6B00]/15 text-[#FF6B00] border border-[#FF6B00]/30' 
                  : 'bg-orange-50 text-[#FF6B00] border border-orange-200'
              }`}>
                Step 4 of 4
              </span>
            </div>

            {/* 1. Ordered Products List Card - Grouped by Seller */}
            <div className="space-y-3">
              {sellerGroups.map((group, groupIdx) => (
                <div 
                  key={group.sellerId || groupIdx}
                  className={`rounded-2xl p-3 space-y-2.5 border transition-all ${
                    isDark 
                      ? 'bg-[#181818] border-neutral-800 text-white' 
                      : 'bg-white border-neutral-200 text-neutral-900'
                  }`}
                >
                  {/* Seller Header */}
                  <div className={`flex items-center justify-between pb-2 border-b text-xs ${
                    isDark ? 'border-neutral-800' : 'border-neutral-100'
                  }`}>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Store className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                      <span className="font-extrabold truncate">{group.sellerName}</span>
                      <GenesisShieldBadge 
                        sellerId={group.sellerId} 
                        sellerName={group.sellerName} 
                        isGenesisMember={group.isGenesisMember} 
                        size="xs" 
                      />
                    </div>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full ${
                      isDark ? 'bg-neutral-800 text-neutral-400' : 'bg-neutral-100 text-neutral-600'
                    }`}>
                      {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {/* Items from this seller */}
                  <div className="space-y-2.5">
                    {group.items.map((item, index) => {
                      const itemKey = `${item.product.id}-${item.selectedSize || ''}-${item.selectedColor || ''}-${index}`;
                      const isCleared = isPssClearedItem(item);
                      const actualPrice = getItemActualPrice(item);
                      const totalItemActualPrice = actualPrice * item.quantity;

                      return (
                        <div 
                          key={itemKey} 
                          className={`rounded-xl p-2.5 space-y-2.5 border ${
                            isDark 
                              ? 'bg-neutral-900/60 border-neutral-800' 
                              : 'bg-neutral-50/70 border-neutral-100'
                          }`}
                        >
                          <div className="flex gap-2.5 items-start">
                            <div className="relative shrink-0">
                              <img 
                                src={getSafeProductImageUrl(item.product) || resolveProductImageUrl(item.product.image) || (Array.isArray(item.product.images) && item.product.images[0]) || getProductFallbackImage(item.product.category, item.product.name)} 
                                alt={item.product.name} 
                                className={`w-14 h-14 rounded-lg object-cover border ${
                                  isDark ? 'border-neutral-700 bg-neutral-800' : 'border-neutral-200 bg-white'
                                }`} 
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = getProductFallbackImage(item.product.category, item.product.name);
                                }}
                              />
                              <span className="absolute -bottom-1 -right-1 bg-[#FF6B00] text-white text-[9px] font-black px-1.5 py-0.2 rounded-md shadow-sm">
                                x{item.quantity}
                              </span>
                            </div>
                            
                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex items-start justify-between gap-1.5">
                                <h5 className={`font-bold text-xs truncate leading-snug ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                                  {item.product.name}
                                </h5>
                                <span className={`font-black font-mono text-xs whitespace-nowrap ${
                                  isCleared ? 'text-neutral-900 dark:text-white' : 'text-[#FF6B00]'
                                }`}>
                                  {currencySymbol}{totalItemActualPrice.toLocaleString()}
                                </span>
                              </div>

                              {isCleared && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.2 rounded border border-emerald-500/20">
                                  <CheckCircle2 className="w-2.5 h-2.5" /> 100% Paid via PSS
                                </span>
                              )}
                              
                              <VariantBadges 
                                selectedSize={item.selectedSize}
                                selectedColor={item.selectedColor}
                                selectedVariants={item.selectedVariants}
                                size="xs"
                              />
                            </div>
                          </div>

                          <div className={`flex justify-between items-center pt-1.5 border-t text-[11px] ${
                            isDark ? 'border-neutral-800 text-neutral-400' : 'border-neutral-200/70 text-neutral-600'
                          }`}>
                            {isCleared ? (
                              <>
                                <span>PSS Installments: <strong className="text-emerald-600 dark:text-emerald-400 font-bold">100% Cleared</strong></span>
                                <span className="text-emerald-600 dark:text-emerald-400 font-black text-xs font-mono">{currencySymbol}0.00 Due</span>
                              </>
                            ) : (
                              <>
                                <span>Unit: <strong className={isDark ? 'text-neutral-200' : 'text-neutral-800'}>{currencySymbol}{(item.product.price || 0).toLocaleString()}</strong></span>
                                <span>Subtotal: <strong className="text-[#FF6B00] font-black">{currencySymbol}{((item.product.price || 0) * item.quantity).toLocaleString()}</strong></span>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* 2. Pricing & Settlement Breakdown Card */}
            <div className={`rounded-2xl p-4 space-y-2.5 border transition-all ${
              isDark 
                ? 'bg-[#181818] border-neutral-800 text-white shadow-sm' 
                : 'bg-white border-orange-100 text-neutral-900 shadow-sm'
            }`}>
              <div className={`flex items-center justify-between pb-2 border-b ${isDark ? 'border-neutral-800' : 'border-orange-100/80'}`}>
                <span className={`text-[10px] font-black uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                  Payment Breakdown
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isDark ? 'bg-[#FF6B00]/15 text-[#FF6B00] border border-[#FF6B00]/30' : 'bg-orange-50 text-[#FF6B00] border border-orange-200'
                }`}>
                  {paymentMethod === 'bachs' ? 'Bachs Gateway' : 'Marketplaza Wallet'}
                </span>
              </div>

              {/* Total Retail Product Price */}
              <div className="flex justify-between items-center text-xs">
                <span className={isDark ? 'text-neutral-400 font-medium' : 'text-neutral-600 font-medium'}>
                  Total Product Price ({cart.reduce((a, c) => a + c.quantity, 0)} {cart.reduce((a, c) => a + c.quantity, 0) === 1 ? 'item' : 'items'}):
                </span>
                <span className={`font-bold font-mono ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  {currencySymbol}{totalRetailProductValue.toLocaleString()}
                </span>
              </div>

              {/* PSS Installment Deduction */}
              {hasPssClearedItems && (
                <div className="flex justify-between items-center text-xs">
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    PSS Installments (100% Cleared):
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                    -{currencySymbol}{totalPssClearedCredit.toLocaleString()}
                  </span>
                </div>
              )}

              {/* Product Balance Due */}
              {hasPssClearedItems && (
                <div className="flex justify-between items-center text-xs">
                  <span className={isDark ? 'text-neutral-400 font-medium' : 'text-neutral-500 font-medium'}>
                    Product Balance Due Now:
                  </span>
                  <span className={`font-bold font-mono ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
                    {currencySymbol}{subtotal.toLocaleString()}
                  </span>
                </div>
              )}

              {/* Fulfillment */}
              <div className="flex justify-between items-center text-xs">
                <span className={isDark ? 'text-neutral-400 font-medium' : 'text-neutral-600 font-medium'}>Fulfillment:</span>
                <span className={`font-semibold text-[11px] ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
                  {deliveryOption === 'pickup' ? 'Shop Pickup (Rotating QR/TOTP)' : 'Arranged with seller'}
                </span>
              </div>
              {pickupDeliverySavings > 0 && (
                <div className="flex justify-between items-center text-xs">
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">Shop Pickup Deduction (Seller Delivery Removed):</span>
                  <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400">
                    -{currencySymbol}{pickupDeliverySavings.toLocaleString()}
                  </span>
                </div>
              )}

              {/* Promo / Coupon Code */}
              <div className={`pt-2 border-t space-y-1.5 ${isDark ? 'border-neutral-800' : 'border-orange-100/80'}`}>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    disabled={Boolean(appliedCoupon)}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError('');
                    }}
                    placeholder="Have a promo / coupon code?"
                    className={`flex-1 min-w-0 px-3 py-2 rounded-xl border text-xs font-mono uppercase ${
                      isDark ? 'bg-neutral-900 border-neutral-700 text-white placeholder-neutral-500' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                    }`}
                  />
                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                        setCouponError('');
                      }}
                      className="px-3 py-2 rounded-xl border border-neutral-700 text-xs font-bold text-red-400 hover:bg-red-500/10 cursor-pointer shrink-0"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isValidatingCoupon || !couponInput.trim()}
                      onClick={async () => {
                        setCouponError('');
                        setIsValidatingCoupon(true);
                        try {
                          const res = await api.post('orders/validateCoupon', {
                            code: couponInput.trim(),
                            subtotal: subtotal + deliveryCost,
                          });
                          if (res?.status && res?.data?.valid) {
                            setAppliedCoupon(res.data);
                          } else {
                            setCouponError(res?.message || 'Invalid or expired coupon.');
                          }
                        } catch (err: any) {
                          setCouponError(err?.message || 'Unable to validate coupon.');
                        } finally {
                          setIsValidatingCoupon(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      {isValidatingCoupon ? 'Checking...' : 'Apply'}
                    </button>
                  )}
                </div>
                {couponError && <p className="text-[11px] font-semibold text-red-500">{couponError}</p>}
                {appliedCoupon && (
                  <div className="flex justify-between items-center text-xs text-emerald-500 font-bold">
                    <span>Coupon ({appliedCoupon.code})</span>
                    <span className="font-mono">-{currencySymbol}{couponDiscount.toLocaleString()}</span>
                  </div>
                )}
              </div>

              {/* Total Cost */}
              <div className={`border-t my-1 pt-2.5 flex justify-between items-center ${
                isDark ? 'border-neutral-800' : 'border-orange-100/80'
              }`}>
                <div>
                  <span className={`text-xs font-black block ${isDark ? 'text-white' : 'text-neutral-900'}`}>Total:</span>
                  <span className={`text-[9.5px] ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    Guaranteed delivery
                  </span>
                </div>
                <span className="font-black text-[#FF6B00] font-display text-lg tracking-tight">
                  {currencySymbol}{totalCost.toLocaleString()}
                </span>
              </div>
            </div>

            {/* 3. Buyer Protection Trust Card (Flagsmith checkout_trust_experiment A/B/C) */}
            <div className={`p-4 rounded-2xl border flex gap-3.5 items-start transition-all ${
              trustVariant === 'escrow_shield_highlight'
                ? isDark
                  ? 'bg-gradient-to-br from-emerald-950/60 via-[#122018] to-[#161616] border-emerald-500/40 text-white shadow-sm'
                  : 'bg-gradient-to-br from-emerald-50 via-teal-50/40 to-white border-emerald-200 text-neutral-900 shadow-sm'
                : isDark
                  ? 'bg-gradient-to-br from-[#241508] via-[#1c1208] to-[#161616] border-[#FF6B00]/40 text-white shadow-sm'
                  : 'bg-gradient-to-br from-orange-50 via-amber-50/40 to-white border-orange-200 text-neutral-900 shadow-sm'
            }`}>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border shadow-sm ${
                trustVariant === 'escrow_shield_highlight'
                  ? isDark ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400' : 'bg-emerald-600 border-emerald-600 text-white'
                  : isDark ? 'bg-[#FF6B00]/20 border-[#FF6B00]/40 text-[#FF6B00]' : 'bg-[#FF6B00] border-[#FF6B00] text-white'
              }`}>
                <ShieldCheck className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h5 className={`text-[11px] font-black uppercase tracking-wider ${
                    trustVariant === 'escrow_shield_highlight'
                      ? isDark ? 'text-emerald-400' : 'text-emerald-700'
                      : isDark ? 'text-[#FF8B38]' : 'text-[#D95B00]'
                  }`}>
                    {trustVariant === 'escrow_shield_highlight'
                      ? 'Genesis Shield Escrow Verified'
                      : trustVariant === 'express_savings_nudge'
                        ? 'Protected Checkout • Instant Order Lock'
                        : 'Buyer Protection Guarantee'}
                  </h5>
                  <span className={`text-[9px] font-extrabold px-1.5 py-0.2 rounded whitespace-nowrap ${
                    trustVariant === 'escrow_shield_highlight'
                      ? isDark ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-100 text-emerald-800'
                      : isDark ? 'bg-[#FF6B00]/20 text-[#FF8B38]' : 'bg-orange-100 text-[#D95B00]'
                  }`}>
                    {trustVariant === 'escrow_shield_highlight'
                      ? '100% Money-Back Until Inspection'
                      : trustVariant === 'express_savings_nudge'
                        ? 'Price & Stock Locked'
                        : '100% Secure'}
                  </span>
                </div>
                <p className={`text-[10.5px] leading-relaxed ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
                  {hasPssClearedItems ? (
                    <>Your PSS product valued at <strong className={isDark ? 'text-white' : 'text-neutral-900'}>{currencySymbol}{totalRetailProductValue.toLocaleString()}</strong> is 100% paid and protected. Your dispatch payment of <strong className={isDark ? 'text-white' : 'text-neutral-900'}>{currencySymbol}{totalCost.toLocaleString()}</strong> is only released after you inspect and accept your delivery.</>
                  ) : trustVariant === 'express_savings_nudge' ? (
                    <>Complete your order now to lock in your market price of <strong className={isDark ? 'text-white' : 'text-neutral-900'}>{currencySymbol}{totalCost.toLocaleString()}</strong> and trigger immediate seller dispatch. Funds stay protected in escrow until you confirm delivery.</>
                  ) : (
                    <>Your payment of <strong className={isDark ? 'text-white' : 'text-neutral-900'}>{currencySymbol}{totalCost.toLocaleString()}</strong> is securely held with 100% Buyer Protection. The seller only gets paid after you receive and accept your package.</>
                  )}
                </p>
              </div>
            </div>

            {/* Inline Processing Error Banner */}
            {processingError && (
              <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1">
                  <span className="font-bold block">Payment Status</span>
                  <p className="text-[11px] leading-relaxed text-red-400">{processingError}</p>
                </div>
              </div>
            )}

            {/* In-view Primary Action CTA inside Step 4 */}
            <div className="pt-1 space-y-2">
              {paymentMethod === 'wallet' && walletBalance < totalCost ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateToWallet?.();
                  }}
                  className="w-full bg-gradient-to-r from-[#FF5B00] to-[#FF7518] hover:from-[#E55200] hover:to-[#FF6800] text-white h-12 rounded-2xl font-display font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xl shadow-orange-500/25 glow-orange-sm transition-all active:scale-[0.98]"
                >
                  <Wallet className="w-4 h-4" />
                  <span>Fund & Pay {currencySymbol}{totalCost.toLocaleString()}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitOrder}
                  disabled={isProcessing}
                  className="w-full bg-gradient-to-r from-[#FF5B00] to-[#FF7518] hover:from-[#E55200] hover:to-[#FF6800] disabled:opacity-50 text-white h-12 rounded-2xl font-display font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xl shadow-orange-500/25 glow-orange-sm transition-all active:scale-[0.98]"
                >
                  {paymentMethod === 'bachs' ? (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>{isProcessing ? 'Connecting to Bachs Gateway...' : `Pay ${currencySymbol}${totalCost.toLocaleString()} with Bachs Gateway`}</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>{isProcessing ? 'Authorizing Payment...' : `Pay ${currencySymbol}${totalCost.toLocaleString()} with Wallet`}</span>
                    </>
                  )}
                </button>
              )}

              {/* In-view Back Button */}
              <button
                type="button"
                onClick={handlePrevStep}
                className={`w-full h-11 rounded-xl font-bold text-xs cursor-pointer transition-all active:scale-[0.98] flex items-center justify-center border ${
                  isDark 
                    ? 'bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border-neutral-800' 
                    : 'bg-orange-50/60 hover:bg-orange-100 text-neutral-700 border-orange-200/60'
                }`}
              >
                ← Back to Payment Options
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Pricing and bottom footer CTA */}
      <div className={`p-4 shrink-0 border-t transition-all ${
        isDark ? 'bg-[#181818] border-neutral-800 text-white' : 'bg-white border-neutral-200/80 text-slate-900'
      }`}>
        <div className="max-w-2xl mx-auto w-full space-y-4">
        
        {/* Total Price summary */}
        <div className="space-y-1">
          {hasPssClearedItems && (
            <div className="flex justify-between items-center text-[11px]">
              <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Product Retail Price (100% Paid):
              </span>
              <span className="font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                {currencySymbol}{totalRetailProductValue.toLocaleString()}
              </span>
            </div>
          )}
          <div className="flex justify-between items-baseline text-xs">
            <span className={`font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
              {hasPssClearedItems ? 'Amount Due:' : 'Total:'}
            </span>
            <span className="text-xl font-black font-display text-[#FF6B00]">
              {currencySymbol}{totalCost.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Footer Next buttons */}
        {step < 4 ? (
          <button 
            type="button"
            onClick={handleNextStep}
            className="w-full bg-gradient-to-r from-[#FF5B00] to-[#FF7518] hover:from-[#E55200] hover:to-[#FF6800] text-white h-12 rounded-2xl font-display font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xl shadow-orange-500/25 glow-orange-sm transition-all active:scale-[0.98]"
          >
            <span>Continue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : paymentMethod === 'wallet' && walletBalance < totalCost ? (
          <div className="space-y-2">
            <div className="text-left py-0.5">
              <span className="text-[10px] text-red-600 dark:text-red-400 font-bold block">Insufficient Wallet Balance</span>
              <p className="text-[9px] text-red-500 dark:text-red-400/90 mt-0.5 leading-relaxed">
                Your wallet balance is {currencySymbol}{walletBalance.toLocaleString()}. You need an additional {currencySymbol}{(totalCost - walletBalance).toLocaleString()} to complete this purchase.
              </p>
            </div>
            <button 
              type="button"
              onClick={() => {
                onClose();
                onNavigateToWallet?.();
              }}
              className="w-full bg-gradient-to-r from-[#FF5B00] to-[#FF7518] hover:from-[#E55200] hover:to-[#FF6800] text-white h-12 rounded-2xl font-display font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xl shadow-orange-500/25 glow-orange-sm transition-all active:scale-[0.98]"
            >
              <Wallet className="w-4 h-4" />
              <span>Fund & Pay {currencySymbol}{totalCost.toLocaleString()}</span>
            </button>
          </div>
        ) : (
          <button 
            type="button"
            onClick={handleSubmitOrder}
            disabled={isProcessing}
            className="w-full bg-gradient-to-r from-[#FF5B00] to-[#FF7518] hover:from-[#E55200] hover:to-[#FF6800] disabled:bg-neutral-800 text-white h-12 rounded-2xl font-display font-black text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xl shadow-orange-500/25 glow-orange-sm transition-all active:scale-[0.98]"
          >
            {paymentMethod === 'bachs' ? (
              <>
                <CreditCard className="w-4.5 h-4.5" />
                <span>{isProcessing ? 'Connecting to Bachs Gateway...' : `Pay ${currencySymbol}${totalCost.toLocaleString()} with Bachs`}</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4.5 h-4.5" />
                <span>{isProcessing ? 'Authorizing Payment...' : `Pay ${currencySymbol}${totalCost.toLocaleString()} with Wallet`}</span>
              </>
            )}
          </button>
        )}
        </div>
      </div>

      <ProcessingOverlay 
        isOpen={isProcessing}
        title="Processing Order & Payment"
        subtitle="Securing order and dispatching to vendor..."
        status={processingStatus}
        errorMessage={processingError}
        onRetry={handleSubmitOrder}
        onCancel={() => setIsProcessing(false)}
        theme={theme}
      />

      {/* Bachs Interactive Payment Modal (Card, Virtual Account, USSD) */}
      <BachsPaymentModal
        isOpen={showBachsGatewayModal}
        onClose={() => setShowBachsGatewayModal(false)}
        amount={totalCost}
        currencySymbol={currencySymbol}
        customerEmail="buyer@marketplaza.ng"
        customerName={name || 'Customer'}
        customerPhone={phone}
        orderReference={activeBachsRef}
        theme={theme}
        authorizationUrl={activeBachsUrl}
        onPaymentSuccess={async (_paymentRef, _channel) => {
          setShowBachsGatewayModal(false);
          setIsProcessing(true);
          setProcessingStatus('processing');
          try {
            await onOrderSuccess(`${address}, ${city}`, attachedDeliveryFee, deliveryFeePaidBy, deliveryOption, name, phone, 'bachs');
          } finally {
            setIsProcessing(false);
          }
        }}
      />

      {/* 4-Digit Transaction PIN Modal for Wallet Payment */}
      <TransactionPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => {
          setShowPinModal(false);
          executeOrderSubmission();
        }}
        title="Authorize Order Payment"
        amount={totalCost}
        currencySymbol={currencySymbol}
        description="Marketplaza Secure Order Payment"
        theme={theme}
        onForgotPin={() => {
          setShowPinModal(false);
          setShowChangePinModal(true);
        }}
      />

      {/* Change / Reset PIN Modal */}
      <ChangePinModal
        isOpen={showChangePinModal}
        onClose={() => setShowChangePinModal(false)}
        initialMode="reset"
        theme={theme}
        userPhone={phone}
      />
    </div>
  );
}

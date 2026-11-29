import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  X, Users, Clock, Share2, Sparkles, CheckCircle2, ShieldCheck, 
  MapPin, Layers, Copy, Check, MessageSquare, ArrowRight, Wallet,
  CreditCard, ChevronRight, CheckCircle, PackageCheck, Lock
} from 'lucide-react';
import { CommunityPssGroup, Product, UserPssPlan } from '../types';
import { getProductLocationDisplay } from '../data/locations';
import { TransactionPinModal } from './TransactionPinModal';
import { ChangePinModal } from './ChangePinModal';
import { copyToClipboard } from '../utils/clipboard';

interface CommunityPssViewModalProps {
  group: CommunityPssGroup;
  isOpen: boolean;
  onClose: () => void;
  currencySymbol: string;
  theme?: 'light' | 'dark';
  walletBalance?: number;
  userPlan?: UserPssPlan | null;
  onFundWallet?: (needed?: number) => void;
  onTriggerJoin?: (group: CommunityPssGroup, chosenDepositAmt?: number) => void;
  onJoinGroup?: (group: CommunityPssGroup, chosenDepositAmt?: number) => void;
  onPayInstallment?: (planId: string, amount: number) => boolean | void;
  onUnlockCheckout?: (plan: UserPssPlan) => void;
  onSendMessage?: (groupId: string, messageText: string) => void;
  onMakePayment?: (amount: number) => void;
  onShowToast?: (msg: string) => void;
  user?: any;
  isWalletActive?: boolean;
  onActivateWallet?: () => void;
}

export function CommunityPssViewModal({
  group,
  isOpen,
  onClose,
  currencySymbol,
  theme = 'light',
  walletBalance = 0,
  userPlan,
  onFundWallet,
  onTriggerJoin,
  onJoinGroup,
  onPayInstallment,
  onUnlockCheckout,
  onSendMessage,
  onMakePayment,
  onShowToast,
  user,
  isWalletActive = true,
  onActivateWallet
}: CommunityPssViewModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [localPlan, setLocalPlan] = useState<UserPssPlan | null>(null);
  const [isProcessingInitial, setIsProcessingInitial] = useState(false);
  const [isProcessingInstallment, setIsProcessingInstallment] = useState(false);

  // 4-Digit Wallet PIN authentication state
  const [showPinModal, setShowPinModal] = useState<boolean>(false);
  const [showChangePinModal, setShowChangePinModal] = useState<boolean>(false);
  const [pendingPayment, setPendingPayment] = useState<{
    type: 'initial_deposit' | 'installment';
    amount: number;
    title: string;
    description: string;
  } | null>(null);

  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number }>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0
  });

  const product = group?.product || {
    id: group?.productId || 'p-pss',
    name: group?.productName || 'PSS Product',
    price: group?.totalPrice || 0,
    image: group?.productImage || '',
    sellerName: group?.sellerName || 'Verified Seller',
    description: group?.description || '',
    pssPrice: group?.totalPrice,
    pssDepositPercent: group?.depositPercent,
    pssPaymentPeriodDays: group?.paymentPeriodDays,
    isBundle: false,
    bundleItems: []
  };

  const pssPrice = group?.totalPrice || product.pssPrice || product.price || 0;
  const depositPercent = group?.depositPercent || product.pssDepositPercent || 10;
  const minDepositPercent = 10;
  const minDepositAmount = Math.round((pssPrice * minDepositPercent) / 100);
  const defaultDepositAmount = minDepositAmount;
  const paymentDays = group?.paymentPeriodDays || product.pssPaymentPeriodDays || 30;

  // Selected initial payment / deposit amount
  const [selectedDepositAmount, setSelectedDepositAmount] = useState<number>(defaultDepositAmount);
  const [customDepositStr, setCustomDepositStr] = useState<string>(String(defaultDepositAmount));

  // Determine the effective active plan for this product
  const activePlan = userPlan || localPlan;
  const isJoined = Boolean(activePlan);

  const totalPaid = activePlan ? (activePlan.amountPaid ?? activePlan.totalPaid ?? activePlan.depositAmount) : 0;
  const remainingBalance = Math.max(0, pssPrice - totalPaid);
  const progressPercent = pssPrice > 0 ? Math.min(100, Math.round((totalPaid / pssPrice) * 100)) : 0;
  const isCompleted = isJoined && (remainingBalance === 0 || activePlan?.status === 'completed');

  // Installment selection state
  const isDailyPlan = activePlan?.paymentFrequency === 'daily' || !activePlan?.paymentFrequency;
  const dailyInstallmentAmount = Math.max(500, Math.ceil(remainingBalance / Math.max(1, paymentDays)));
  const defaultCalculatedInstallment = activePlan?.installmentAmount || (isDailyPlan ? dailyInstallmentAmount : (Math.ceil(remainingBalance / 4) || remainingBalance));
  const [installmentAmount, setInstallmentAmount] = useState<number>(defaultCalculatedInstallment);
  const [customInstallmentStr, setCustomInstallmentStr] = useState<string>(String(defaultCalculatedInstallment));
  const [selectedInstallmentPreset, setSelectedInstallmentPreset] = useState<string>(isDailyPlan ? 'daily' : 'weekly');

  // Sync default deposit when modal opens or group changes
  useEffect(() => {
    setSelectedDepositAmount(defaultDepositAmount);
    setCustomDepositStr(String(defaultDepositAmount));
  }, [defaultDepositAmount, group?.id]);

  // Sync installment amount when remainingBalance updates
  useEffect(() => {
    if (remainingBalance > 0) {
      const initialInst = Math.min(remainingBalance, defaultCalculatedInstallment);
      setInstallmentAmount(initialInst);
      setCustomInstallmentStr(String(initialInst));
      setSelectedInstallmentPreset(isDailyPlan ? 'daily' : 'weekly');
    }
  }, [remainingBalance, defaultCalculatedInstallment, isDailyPlan]);

  // Countdown timer
  useEffect(() => {
    if (!group?.finishDate) return;
    const updateCountdown = () => {
      const finish = new Date(group.finishDate).getTime();
      const now = Date.now();
      const diff = finish - now;

      if (isNaN(finish) || diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);

      setTimeLeft({ days, hours, minutes, seconds });
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [group?.finishDate]);

  if (!isOpen || !group) return null;

  const isDark = theme === 'dark';
  const canAffordDeposit = walletBalance >= selectedDepositAmount;
  const canAffordInstallment = walletBalance >= installmentAmount;

  // Preset initial deposit options (minimum 10%, other deposit percentages valid too)
  const depositPresets = [
    {
      label: `Min. Deposit (10%)`,
      amount: minDepositAmount,
    },
    {
      label: '20% Standard',
      amount: Math.round(pssPrice * 0.2)
    },
    {
      label: '35% Milestone',
      amount: Math.round(pssPrice * 0.35)
    },
    {
      label: '50% Halfway',
      amount: Math.round(pssPrice * 0.5)
    },
    {
      label: '100% Full Lock',
      amount: pssPrice
    }
  ].filter(p => p.amount >= minDepositAmount && p.amount <= pssPrice);

  // Installment preset options
  const defaultWeeklyInstallment = activePlan?.installmentAmount || Math.ceil(remainingBalance / 4) || remainingBalance;
  const installmentPresets = remainingBalance > 0 ? [
    {
      id: 'daily',
      label: 'Daily Due',
      amount: Math.min(remainingBalance, dailyInstallmentAmount)
    },
    {
      id: 'weekly',
      label: 'Weekly Due',
      amount: Math.min(remainingBalance, defaultWeeklyInstallment)
    },
    {
      id: 'half',
      label: '50% Balance',
      amount: Math.min(remainingBalance, Math.round(remainingBalance * 0.5))
    },
    {
      id: 'full',
      label: 'Clear All',
      amount: remainingBalance
    }
  ].filter((item, index, self) => index === self.findIndex(t => t.amount === item.amount)) : [];

  // 1. Request PIN Authentication for Initial Payment
  const handleRequestInitialPayment = () => {
    if (!isWalletActive) {
      onShowToast?.('Marketplaza Wallet activation required (add BVN/NIN) before participating in PSS groups.');
      onActivateWallet?.();
      return;
    }

    const finalDeposit = Math.max(defaultDepositAmount, selectedDepositAmount);
    if (walletBalance < finalDeposit) {
      onShowToast?.(`Insufficient wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Needed: ${currencySymbol}${finalDeposit.toLocaleString()}`);
      onFundWallet?.(finalDeposit - walletBalance);
      return;
    }

    // Trigger Wallet PIN modal for security authentication
    setPendingPayment({
      type: 'initial_deposit',
      amount: finalDeposit,
      title: 'Authorize Initial PSS Deposit',
      description: `${product.name} • ${currencySymbol}${finalDeposit.toLocaleString()} from Marketplaza Wallet`
    });
    setShowPinModal(true);
  };

  // 2. Request PIN Authentication for Installment Payment
  const handleRequestInstallmentPayment = () => {
    if (!activePlan) return;
    if (installmentAmount <= 0) {
      onShowToast?.('Please enter a valid installment amount.');
      return;
    }

    if (!isWalletActive) {
      onShowToast?.('Marketplaza Wallet activation required (add BVN/NIN) before paying installments.');
      onActivateWallet?.();
      return;
    }

    if (walletBalance < installmentAmount) {
      onShowToast?.(`Insufficient wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Needed: ${currencySymbol}${installmentAmount.toLocaleString()}`);
      onFundWallet?.(installmentAmount - walletBalance);
      return;
    }

    const payAmount = Math.min(installmentAmount, remainingBalance);

    // Trigger Wallet PIN modal for security authentication
    setPendingPayment({
      type: 'installment',
      amount: payAmount,
      title: 'Authorize PSS Installment',
      description: `${product.name} • ${currencySymbol}${payAmount.toLocaleString()} to Vendor Escrow`
    });
    setShowPinModal(true);
  };

  // Execute authenticated initial payment after successful PIN verification
  const executeInitialPayment = (finalDeposit: number) => {
    setIsProcessingInitial(true);
    setTimeout(() => {
      const remaining = Math.max(0, pssPrice - finalDeposit);
      const newPlan: UserPssPlan = {
        id: `pss-plan-${Date.now()}`,
        productId: product.id,
        productName: product.name,
        productImage: product.image,
        sellerName: product.sellerName,
        sellerId: (product as any).sellerId,
        totalPrice: pssPrice,
        depositPercent: depositPercent,
        depositAmount: finalDeposit,
        installmentAmount: Math.ceil(remaining / 4) || remaining,
        periodDays: paymentDays,
        paymentPeriodDays: paymentDays,
        paymentFrequency: 'weekly',
        totalPaid: finalDeposit,
        amountPaid: finalDeposit,
        installmentsPaidCount: 1,
        status: finalDeposit >= pssPrice ? 'completed' : 'active',
        isCheckoutUnlocked: finalDeposit >= pssPrice,
        createdAt: Date.now(),
        startDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        targetCompletionDate: new Date(Date.now() + paymentDays * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        isCommunity: true,
        communityGroupId: group.id,
        payments: [
          {
            id: `p-${Date.now()}`,
            amount: finalDeposit,
            date: 'Just Now',
            reference: `PSS-COMM-DEP-${Math.floor(100000 + Math.random() * 900000)}`
          }
        ]
      };

      setLocalPlan(newPlan);
      if (onJoinGroup) {
        onJoinGroup(group, finalDeposit);
      } else if (onTriggerJoin) {
        onTriggerJoin(group, finalDeposit);
      }

      setIsProcessingInitial(false);
      onShowToast?.(`PIN Verified! Debited ${currencySymbol}${finalDeposit.toLocaleString()} from Marketplaza Wallet. Co-Buy plan active!`);
    }, 500);
  };

  // Execute authenticated installment payment after successful PIN verification
  const executeInstallmentPayment = (payAmount: number) => {
    if (!activePlan) return;
    setIsProcessingInstallment(true);
    setTimeout(() => {
      const newTotalPaid = totalPaid + payAmount;
      const isNowCompleted = newTotalPaid >= pssPrice;

      const newPayment = {
        id: `p-${Date.now()}`,
        amount: payAmount,
        date: 'Just Now',
        reference: `PSS-COMM-INST-${Math.floor(100000 + Math.random() * 900000)}`
      };

      const updatedPlan: UserPssPlan = {
        ...activePlan,
        totalPaid: Math.min(newTotalPaid, pssPrice),
        amountPaid: Math.min(newTotalPaid, pssPrice),
        installmentsPaidCount: (activePlan.installmentsPaidCount || 1) + 1,
        status: isNowCompleted ? 'completed' : 'active',
        isCheckoutUnlocked: isNowCompleted,
        payments: [newPayment, ...(activePlan.payments || [])]
      };

      setLocalPlan(updatedPlan);

      if (onPayInstallment) {
        onPayInstallment(activePlan.id, payAmount);
      }

      setIsProcessingInstallment(false);
      onShowToast?.(`PIN Verified! Debited ${currencySymbol}${payAmount.toLocaleString()} from Marketplaza Wallet!`);
    }, 500);
  };

  const handleCopyLink = () => {
    const shareUrl = `https://marketplaza.ng/pss/community/${group.id}`;
    copyToClipboard(shareUrl);
    setCopiedLink(true);
    onShowToast?.('Community PSS link copied to clipboard!');
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleShareWhatsApp = () => {
    const text = ` Join me on Marketplaza Community PSS to buy "${product.name}" over time!\n\nLocked Price: ${currencySymbol}${pssPrice.toLocaleString()}\nJoin here: https://marketplaza.ng/pss/community/${group.id}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const paymentHistoryList = activePlan?.payments || [];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        transition={{ type: 'spring', damping: 25, stiffness: 260 }}
        className={`w-full max-w-[500px] rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl ${
          isDark ? 'bg-[#181818] text-white border border-neutral-800' : 'bg-white text-neutral-900 border border-neutral-200'
        }`}
      >
        {/* Top Header - Strictly Focused on This Group & Product */}
        <div className={`p-3 sm:p-3.5 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'border-neutral-800 bg-[#121212] text-white' : 'border-neutral-100 bg-neutral-50/90 text-neutral-900'
        }`}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
              <Users className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-display font-black text-xs sm:text-sm tracking-tight">
                  {isJoined ? 'Your Active Community PSS' : 'Join Community PSS'}
                </h3>
                <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[8px] font-black uppercase">
                  Co-Buying
                </span>
              </div>
              <span className="text-[10px] text-neutral-500 dark:text-neutral-400 font-medium block mt-0.5">
                {(group?.participantsCount || 1).toLocaleString()} Co-Buyers participating in this group
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isDark ? 'hover:bg-neutral-800 text-neutral-400 hover:text-white' : 'hover:bg-neutral-200 text-neutral-500 hover:text-neutral-900'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Scrollable Content Body - Exclusively Details of This Particular Product */}
        <div className="p-3 sm:p-3.5 space-y-3 overflow-y-auto max-h-[calc(85vh-110px)] text-left">
          
          {/* 1. HERO PRODUCT SECTION - SINGLE SPECIFIC PRODUCT */}
          <div className={`rounded-xl border overflow-hidden p-2.5 sm:p-3 transition-all ${
            isDark ? 'bg-[#141414] border-neutral-800 text-white' : 'bg-neutral-50/80 border-neutral-200 text-neutral-900'
          }`}>
            <div className="flex gap-3 items-start">
              <div className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-lg overflow-hidden bg-neutral-100 dark:bg-neutral-800 shrink-0">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-1 left-1 px-1.5 py-0.2 rounded-md bg-black/70 text-[7.5px] font-bold text-white uppercase">
                  {product.isBundle ? 'Bundle' : 'Single Item'}
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="flex items-center gap-1 text-[9.5px] text-neutral-500 dark:text-neutral-400">
                  <MapPin className="w-2.5 h-2.5 text-[#FF6B00] shrink-0" />
                  <span className="truncate">{getProductLocationDisplay(product as any).text}</span>
                  <span>•</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                    <ShieldCheck className="w-2.5 h-2.5 text-emerald-500" />
                    {product.sellerName}
                  </span>
                </div>

                <h4 className="font-display font-extrabold text-xs sm:text-[13px] leading-snug line-clamp-2">
                  {product.name}
                </h4>

                <div className="pt-1 flex items-baseline justify-between">
                  <div>
                    <span className="text-[8px] uppercase tracking-wider font-bold text-neutral-400 block">
                      Locked Fixed Price
                    </span>
                    <span className="text-xs sm:text-sm font-black font-display text-neutral-900 dark:text-white">
                      {currencySymbol}{pssPrice.toLocaleString()}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[8px] uppercase tracking-wider font-bold text-[#FF6B00] block">
                      Min. Deposit (10%)
                    </span>
                    <span className="text-xs sm:text-xs font-black font-mono text-[#FF6B00]">
                      {currencySymbol}{minDepositAmount.toLocaleString()}
                    </span>
                  </div>
                </div>

                {product.bundleItems && product.bundleItems.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-1">
                    {product.bundleItems.slice(0, 3).map((bItem: any, i: number) => (
                      <span key={i} className="text-[8.5px] font-medium px-1.5 py-0.2 rounded bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 text-neutral-600 dark:text-neutral-300">
                        {bItem.quantity} {bItem.name}
                      </span>
                    ))}
                    {product.bundleItems.length > 3 && (
                      <span className="text-[8.5px] text-[#FF6B00] font-bold self-center">
                        +{product.bundleItems.length - 3} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 2. IF NOT YET JOINED: STEP 1 - PAY INITIAL PAYMENT & DEBIT FROM WALLET */}
          {!isJoined && (
            <div className="space-y-3">
              {/* Group Countdown Bar */}
              <div className={`p-2.5 rounded-xl border ${
                isDark ? 'bg-[#141414] border-neutral-800 text-white' : 'bg-orange-50/50 border-orange-200/80 text-neutral-900'
              }`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[9.5px] uppercase font-bold tracking-wider text-neutral-500 dark:text-neutral-400">
                    Group Lock Timeline
                  </span>
                  <span className="text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Open to all buyers
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  <div className={`p-1 rounded-lg border ${isDark ? 'bg-[#1c1c1c] border-neutral-800' : 'bg-white border-neutral-200 shadow-2xs'}`}>
                    <span className="font-extrabold font-mono text-xs text-[#FF6B00] block">{timeLeft.days}</span>
                    <span className="text-[7px] uppercase font-bold text-neutral-400">Days</span>
                  </div>
                  <div className={`p-1 rounded-lg border ${isDark ? 'bg-[#1c1c1c] border-neutral-800' : 'bg-white border-neutral-200 shadow-2xs'}`}>
                    <span className="font-extrabold font-mono text-xs text-[#FF6B00] block">{timeLeft.hours}</span>
                    <span className="text-[7px] uppercase font-bold text-neutral-400">Hours</span>
                  </div>
                  <div className={`p-1 rounded-lg border ${isDark ? 'bg-[#1c1c1c] border-neutral-800' : 'bg-white border-neutral-200 shadow-2xs'}`}>
                    <span className="font-extrabold font-mono text-xs text-[#FF6B00] block">{timeLeft.minutes}</span>
                    <span className="text-[7px] uppercase font-bold text-neutral-400">Mins</span>
                  </div>
                  <div className={`p-1 rounded-lg border ${isDark ? 'bg-[#1c1c1c] border-neutral-800' : 'bg-white border-neutral-200 shadow-2xs'}`}>
                    <span className="font-extrabold font-mono text-xs text-[#FF6B00] block">{timeLeft.seconds}</span>
                    <span className="text-[7px] uppercase font-bold text-neutral-400">Secs</span>
                  </div>
                </div>
              </div>

              {/* Initial Payment Selection Form */}
              <div className={`p-3 rounded-xl border space-y-2.5 ${
                isDark ? 'bg-[#141414] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900 shadow-2xs'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-[11px] font-black uppercase tracking-wider text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                      <span className="w-4.5 h-4.5 rounded-full bg-[#FF6B00] text-white flex items-center justify-center text-[9px] font-black">
                        1
                      </span>
                      Pay Initial Deposit
                    </h4>
                    <span className="text-[9.5px] text-neutral-500 dark:text-neutral-400">
                      Debited from your Marketplaza Wallet with PIN authorization
                    </span>
                  </div>
                  <span className="text-xs font-black font-display text-[#FF6B00]">
                    {currencySymbol}{selectedDepositAmount.toLocaleString()}
                  </span>
                </div>

                {/* Preset Chips */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {depositPresets.map((opt, idx) => {
                    const isSelected = selectedDepositAmount === opt.amount;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSelectedDepositAmount(opt.amount);
                          setCustomDepositStr(String(opt.amount));
                        }}
                        className={`p-1.5 rounded-lg border text-center transition-all cursor-pointer flex flex-col justify-center items-center active:scale-95 ${
                          isSelected
                            ? isDark
                              ? 'bg-orange-950/40 border-[#FF6B00] text-white ring-1 ring-[#FF6B00]/50'
                              : 'bg-orange-50 border-[#FF6B00] text-[#FF6B00] ring-1 ring-[#FF6B00]/40'
                            : isDark
                              ? 'bg-[#1c1c1c] border-neutral-800 text-neutral-300 hover:border-neutral-700'
                              : 'bg-neutral-50 border-neutral-200 text-neutral-800 hover:bg-neutral-100'
                        }`}
                      >
                        <span className={`text-[7.5px] uppercase font-bold tracking-wider ${
                          isSelected ? 'text-[#FF6B00]' : 'text-neutral-400'
                        }`}>
                          {opt.label}
                        </span>
                        <span className="font-extrabold font-display text-[11px] mt-0.5">
                          {currencySymbol}{(opt.amount ?? 0).toLocaleString()}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Custom Deposit Field */}
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Or Enter Initial Deposit Amount ({currencySymbol})
                  </label>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400">
                      {currencySymbol}
                    </span>
                    <input
                      type="number"
                      value={customDepositStr}
                      onChange={(e) => {
                        setCustomDepositStr(e.target.value);
                        const parsed = parseInt(e.target.value, 10);
                        if (parsed && !isNaN(parsed)) {
                          setSelectedDepositAmount(parsed);
                        }
                      }}
                      min={minDepositAmount}
                      max={pssPrice}
                      className={`w-full h-9 pl-7 pr-3 rounded-lg text-xs font-bold border outline-none transition-colors ${
                        isDark
                          ? 'bg-[#1c1c1c] border-neutral-800 text-white focus:border-[#FF6B00]'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-900 focus:border-[#FF6B00]'
                      }`}
                    />
                  </div>
                  <span className="text-[9px] text-neutral-500 mt-0.5 block">
                    Minimum required initial deposit: <strong>{currencySymbol}{minDepositAmount.toLocaleString()}</strong> (10%) • Other amounts valid
                  </span>
                </div>
              </div>

              {/* Wallet Status Box */}
              <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                !isWalletActive
                  ? isDark ? 'bg-amber-950/20 border-amber-900/40 text-white' : 'bg-amber-50 border-amber-200 text-neutral-900'
                  : canAffordDeposit
                    ? isDark ? 'bg-emerald-950/20 border-emerald-900/40 text-white' : 'bg-emerald-50 border-emerald-200 text-neutral-900'
                    : isDark ? 'bg-amber-950/20 border-amber-900/40 text-white' : 'bg-amber-50 border-amber-200 text-neutral-900'
              }`}>
                <div className="flex items-center gap-2">
                  <Wallet className={`w-4 h-4 ${!isWalletActive ? 'text-amber-500' : canAffordDeposit ? 'text-emerald-500' : 'text-amber-500'}`} />
                  <div>
                    <span className="text-[9px] uppercase font-bold text-neutral-400 block">
                      Marketplaza Wallet {!isWalletActive && '(Activation Required)'}
                    </span>
                    <span className="text-xs font-extrabold font-display">
                      {isWalletActive ? `${currencySymbol}${walletBalance.toLocaleString()}` : 'BVN & NIN Required'}
                    </span>
                  </div>
                </div>

                {!isWalletActive ? (
                  <button
                    type="button"
                    onClick={() => onActivateWallet?.()}
                    className="text-[9.5px] font-bold bg-[#FF6B00] hover:bg-[#e05e00] text-white px-2.5 py-1 rounded-lg shadow-2xs transition-all cursor-pointer"
                  >
                    Activate Wallet →
                  </button>
                ) : !canAffordDeposit && onFundWallet && (
                  <button
                    type="button"
                    onClick={() => onFundWallet(Math.max(0, selectedDepositAmount - walletBalance))}
                    className="text-[9.5px] font-bold bg-[#FF6B00] hover:bg-[#e05e00] text-white px-2.5 py-1 rounded-lg shadow-2xs transition-all cursor-pointer"
                  >
                    Fund +{currencySymbol}{(selectedDepositAmount - walletBalance).toLocaleString()}
                  </button>
                )}
              </div>

              {/* Primary Action Button: Requires Wallet PIN Authentication */}
              {!isWalletActive ? (
                <button
                  type="button"
                  onClick={() => onActivateWallet?.()}
                  className="w-full h-10 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer bg-[#FF6B00] hover:bg-[#e05e00] text-white active:scale-98"
                >
                  <ShieldCheck className="w-4 h-4" />
                  Activate Wallet (Verify BVN/NIN)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestInitialPayment}
                  disabled={!canAffordDeposit || isProcessingInitial}
                  className={`w-full h-10 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer ${
                    canAffordDeposit && !isProcessingInitial
                      ? 'bg-[#FF6B00] hover:bg-[#e05e00] text-white active:scale-98'
                      : 'bg-neutral-300 dark:bg-neutral-800 text-neutral-500 cursor-not-allowed'
                  }`}
                >
                  {isProcessingInitial ? (
                    <span className="animate-pulse">Processing Payment...</span>
                  ) : !canAffordDeposit ? (
                    <>
                      <Wallet className="w-3.5 h-3.5" />
                      Insufficient Wallet Balance • Fund First
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      Authorize Deposit ({currencySymbol}{selectedDepositAmount.toLocaleString()}) with PIN
                    </>
                  )}
                </button>
              )}
              <div className="flex items-center justify-center gap-1.5 text-[9.5px] text-neutral-400">
                <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                <span>Requires 4-digit Wallet PIN verification before debit</span>
              </div>
            </div>
          )}

          {/* 3. IF ALREADY JOINED: STEP 2 - PROGRESS, INSTALLMENTAL PAYMENTS & CHOOSE TO PAY ANY */}
          {isJoined && (
            <div className="space-y-3">
              
              {/* Initial Payment Debited Confirmation Banner */}
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div>
                    <span className="text-xs font-bold block">
                      Initial Deposit of {currencySymbol}{(activePlan?.depositAmount || defaultDepositAmount).toLocaleString()} Paid & Secured
                    </span>
                    <span className="text-[9.5px] text-emerald-700 dark:text-emerald-400">
                      Co-buying price locked for {paymentDays} days. Independent delivery.
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.2 rounded-full bg-emerald-600 text-white text-[8.5px] font-black uppercase">
                  Active
                </span>
              </div>

              {/* Progress Bar & Balance Card */}
              <div className={`p-3 rounded-xl border space-y-2 ${
                isDark ? 'bg-[#141414] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900 shadow-2xs'
              }`}>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 block">
                      Total Paid Towards Product
                    </span>
                    <span className="text-base font-black font-display text-[#FF6B00]">
                      {currencySymbol}{totalPaid.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400 block">
                      Remaining Balance
                    </span>
                    <span className="text-base font-black font-display">
                      {currencySymbol}{remainingBalance.toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Visual Progress Bar */}
                <div className="space-y-1">
                  <div className="w-full h-2.5 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#FF6B00] to-emerald-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${progressPercent}%` }}
                      transition={{ duration: 0.8 }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[9.5px] text-neutral-500 font-bold">
                    <span>{progressPercent}% Complete</span>
                    <span>100% Unlocks Instant Checkout</span>
                  </div>
                </div>
              </div>

              {/* Installmental Payments Section (if balance remains) */}
              {!isCompleted && remainingBalance > 0 ? (
                <div className={`p-3 rounded-xl border space-y-2.5 ${
                  isDark ? 'bg-[#141414] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900 shadow-2xs'
                }`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-[11px] font-black uppercase tracking-wider text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                        <span className="w-4.5 h-4.5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[9px] font-black">
                          2
                        </span>
                        Choose & Pay Installment
                      </h4>
                      <span className="text-[9.5px] text-neutral-500 dark:text-neutral-400">
                        Authorized with your 4-digit Wallet PIN
                      </span>
                    </div>
                    <span className="text-xs font-black font-display text-emerald-600 dark:text-emerald-400">
                      {currencySymbol}{installmentAmount.toLocaleString()}
                    </span>
                  </div>

                  {/* Preset Installment Chips */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {installmentPresets.map((opt) => {
                      const isSelected = installmentAmount === opt.amount;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setInstallmentAmount(opt.amount);
                            setCustomInstallmentStr(String(opt.amount));
                            setSelectedInstallmentPreset(opt.id);
                          }}
                          className={`p-1.5 rounded-lg border text-center transition-all cursor-pointer flex flex-col justify-center items-center active:scale-95 ${
                            isSelected
                              ? isDark
                                ? 'bg-emerald-950/40 border-emerald-500 text-white ring-1 ring-emerald-500/50'
                                : 'bg-emerald-50 border-emerald-600 text-emerald-700 ring-1 ring-emerald-600/30'
                              : isDark
                                ? 'bg-[#1c1c1c] border-neutral-800 text-neutral-300 hover:border-neutral-700'
                                : 'bg-neutral-50 border-neutral-200 text-neutral-800 hover:bg-neutral-100'
                          }`}
                        >
                          <span className={`text-[7.5px] uppercase font-bold tracking-wider ${
                            isSelected ? 'text-emerald-500 font-black' : 'text-neutral-400'
                          }`}>
                            {opt.label}
                          </span>
                          <span className="font-extrabold font-display text-[11px] mt-0.5">
                            {currencySymbol}{(opt.amount ?? 0).toLocaleString()}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Installment Input */}
                  <div>
                    <label className="block text-[9px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                      Or Custom Installment Amount ({currencySymbol})
                    </label>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400">
                        {currencySymbol}
                      </span>
                      <input
                        type="number"
                        value={customInstallmentStr}
                        onChange={(e) => {
                          setCustomInstallmentStr(e.target.value);
                          const parsed = parseInt(e.target.value, 10);
                          if (parsed && !isNaN(parsed)) {
                            setInstallmentAmount(Math.min(remainingBalance, parsed));
                            setSelectedInstallmentPreset('custom');
                          }
                        }}
                        min={1000}
                        max={remainingBalance}
                        className={`w-full h-9 pl-7 pr-3 rounded-lg text-xs font-bold border outline-none transition-colors ${
                          isDark
                            ? 'bg-[#1c1c1c] border-neutral-800 text-white focus:border-emerald-500'
                            : 'bg-neutral-50 border-neutral-200 text-neutral-900 focus:border-emerald-500'
                        }`}
                      />
                    </div>
                    <span className="text-[9px] text-neutral-500 mt-0.5 block">
                      Remaining to clear: <strong>{currencySymbol}{remainingBalance.toLocaleString()}</strong>
                    </span>
                  </div>

                  {/* Wallet Check for Installment */}
                  <div className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${
                    !isWalletActive
                      ? isDark ? 'bg-amber-950/20 border-amber-900/30' : 'bg-amber-50/70 border-amber-200'
                      : canAffordInstallment
                        ? isDark ? 'bg-emerald-950/20 border-emerald-900/30' : 'bg-emerald-50/70 border-emerald-200'
                        : isDark ? 'bg-amber-950/20 border-amber-900/30' : 'bg-amber-50/70 border-amber-200'
                  }`}>
                    <div className="flex items-center gap-2">
                      <Wallet className={`w-3.5 h-3.5 ${!isWalletActive ? 'text-amber-500' : canAffordInstallment ? 'text-emerald-500' : 'text-amber-500'}`} />
                      <span className="text-[10.5px] font-bold">
                        Wallet: {isWalletActive ? `${currencySymbol}${walletBalance.toLocaleString()}` : 'BVN & NIN Required'}
                      </span>
                    </div>

                    {!isWalletActive ? (
                      <button
                        type="button"
                        onClick={() => onActivateWallet?.()}
                        className="text-[9px] font-bold bg-[#FF6B00] text-white px-2 py-0.5 rounded-md hover:bg-[#e05e00] transition-colors cursor-pointer"
                      >
                        Activate Wallet →
                      </button>
                    ) : !canAffordInstallment && onFundWallet && (
                      <button
                        type="button"
                        onClick={() => onFundWallet(Math.max(0, installmentAmount - walletBalance))}
                        className="text-[9px] font-bold bg-[#FF6B00] text-white px-2 py-0.5 rounded-md hover:bg-[#e05e00] transition-colors"
                      >
                        Top Up +{currencySymbol}{(installmentAmount - walletBalance).toLocaleString()}
                      </button>
                    )}
                  </div>

                  {/* Pay Installment Action Button: Requires Wallet PIN */}
                  {!isWalletActive ? (
                    <button
                      type="button"
                      onClick={() => onActivateWallet?.()}
                      className="w-full h-10 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer bg-[#FF6B00] hover:bg-[#e05e00] text-white active:scale-98"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Activate Wallet (Verify BVN/NIN)
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleRequestInstallmentPayment}
                      disabled={!canAffordInstallment || isProcessingInstallment || installmentAmount <= 0}
                      className={`w-full h-10 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-xs transition-all cursor-pointer ${
                        canAffordInstallment && !isProcessingInstallment && installmentAmount > 0
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-98'
                          : 'bg-neutral-300 dark:bg-neutral-800 text-neutral-500 cursor-not-allowed'
                      }`}
                    >
                      {isProcessingInstallment ? (
                        <span className="animate-pulse">Processing Installment...</span>
                      ) : !canAffordInstallment ? (
                        <>
                          <Wallet className="w-3.5 h-3.5" />
                          Insufficient Wallet Balance • Fund First
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Authorize Installment ({currencySymbol}{installmentAmount.toLocaleString()}) with PIN
                        </>
                      )}
                    </button>
                  )}
                  <div className="flex items-center justify-center gap-1.5 text-[9.5px] text-neutral-400">
                    <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span>Requires 4-digit Wallet PIN verification before debit</span>
                  </div>
                </div>
              ) : activePlan?.isCheckoutCompleted ? (
                /* Order Checked Out & In Delivery Banner */
                <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-700 to-teal-800 text-white space-y-2.5 shadow-md text-center">
                  <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-4.5 h-4.5 text-white" />
                  </div>
                  <div>
                    <h4 className="font-display font-black text-sm sm:text-base">
                      Delivery Order Placed!
                    </h4>
                    <p className="text-[11px] text-emerald-100 mt-0.5 max-w-sm mx-auto leading-relaxed">
                      Your 100% cleared PSS order {activePlan.orderId ? `(#${activePlan.orderId}) ` : ''}has been submitted to the seller for acceptance and dispatch.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-[10.5px] font-bold">
                    <span>Order Active • Track in Orders</span>
                  </div>
                </div>
              ) : (
                /* 100% Completed Banner with Checkout Unlocked */
                <div className="p-3.5 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white space-y-2.5 shadow-md text-center">
                  <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center mx-auto">
                    <PackageCheck className="w-4.5 h-4.5 text-white" />
                  </div>
                  <div>
                    <h4 className="font-display font-black text-sm sm:text-base">
                      Plan 100% Paid! Checkout Unlocked
                    </h4>
                    <p className="text-[11px] text-emerald-100 mt-0.5 max-w-sm mx-auto leading-relaxed">
                      You have completed all payments for {product.name}. You can now proceed to input your delivery address and receive your item!
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onUnlockCheckout?.(activePlan)}
                    className="w-full h-10 rounded-xl bg-white text-emerald-800 font-bold text-xs uppercase tracking-wider hover:bg-emerald-50 transition-all shadow-xs active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Proceed to Delivery & Checkout</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Payment History for This Product */}
              {paymentHistoryList.length > 0 && (
                <div className={`p-3 rounded-xl border space-y-2 ${
                  isDark ? 'bg-[#141414] border-neutral-800 text-white' : 'bg-neutral-50/70 border-neutral-200 text-neutral-900'
                }`}>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                    Payment History for this Product ({paymentHistoryList.length})
                  </h4>
                  <div className="divide-y divide-neutral-200/50 dark:divide-neutral-800 text-xs">
                    {paymentHistoryList.map((pay: any, idx: number) => (
                      <div key={pay.id || idx} className="py-1.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <div>
                            <span className="font-bold block text-neutral-800 dark:text-neutral-200 text-[11px]">
                              {idx === paymentHistoryList.length - 1 ? 'Initial Deposit' : `Installment Payment`}
                            </span>
                            <span className="text-[9.5px] text-neutral-400">
                              {pay.date || 'Just now'} • {pay.reference || 'PSS-REF'}
                            </span>
                          </div>
                        </div>
                        <span className="font-extrabold font-mono text-xs text-emerald-600 dark:text-emerald-400">
                          +{currencySymbol}{(pay.amount ?? 0).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* 4. SHARE & CO-BUYER INVITE LOOP */}
          <div className={`p-2.5 rounded-xl border space-y-2 ${
            isDark ? 'bg-[#141414] border-neutral-800 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Share2 className="w-3 h-3 text-[#FF6B00]" />
                <h4 className="text-[10px] font-bold uppercase tracking-wider">
                  Invite Friends to Co-Buy
                </h4>
              </div>
              <span className="text-[9px] text-neutral-400">Each buyer has independent orders</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="py-1.5 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs"
              >
                <MessageSquare className="w-3 h-3 fill-white" />
                <span>Share WhatsApp</span>
              </button>

              <button
                type="button"
                onClick={handleCopyLink}
                className={`py-1.5 px-2.5 rounded-lg border font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-2xs ${
                  copiedLink
                    ? 'bg-green-100 text-green-700 border-green-300'
                    : isDark
                      ? 'bg-neutral-800 border-neutral-700 text-white hover:bg-neutral-700'
                      : 'bg-white border-neutral-300 text-neutral-800 hover:bg-neutral-100'
                }`}
              >
                {copiedLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedLink ? 'Link Copied!' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

        </div>

        {/* 4-Digit Wallet PIN Modal for PSS Payments */}
        <TransactionPinModal
          isOpen={showPinModal}
          onClose={() => {
            setShowPinModal(false);
            setPendingPayment(null);
          }}
          onSuccess={() => {
            setShowPinModal(false);
            if (pendingPayment?.type === 'initial_deposit') {
              executeInitialPayment(pendingPayment.amount);
            } else if (pendingPayment?.type === 'installment') {
              executeInstallmentPayment(pendingPayment.amount);
            }
            setPendingPayment(null);
          }}
          title={pendingPayment?.title || 'Authorize Payment'}
          amount={pendingPayment?.amount || 0}
          currencySymbol={currencySymbol}
          description={pendingPayment?.description || 'Marketplaza PSS Wallet Payment'}
          theme={theme}
          userPhone={user?.phone || '+234 812 345 6789'}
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
          userPhone={user?.phone || '+234 812 345 6789'}
        />

      </motion.div>
    </div>
  );
}

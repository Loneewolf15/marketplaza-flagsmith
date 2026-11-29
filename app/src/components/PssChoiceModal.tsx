import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, User, Users, Sparkles, CheckCircle2, ShieldCheck, Clock, 
  Calendar, Layers, ArrowRight, Wallet, AlertCircle, Share2, Info
} from 'lucide-react';
import { Product, CommunityPssGroup, UserPssPlan } from '../types';
import { formatPrice } from '../utils/currency';
import { TransactionPinModal } from './TransactionPinModal';
import { ChangePinModal } from './ChangePinModal';

interface PssChoiceModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  currencySymbol: string;
  theme?: 'light' | 'dark';
  walletBalance?: number;
  onFundWallet?: (amount: number) => void;
  communityGroups?: CommunityPssGroup[];
  onStartPssPlan?: (plan: Omit<UserPssPlan, 'id' | 'createdAt'>) => void;
  onCreateCommunityGroup?: (group: Omit<CommunityPssGroup, 'id' | 'createdAt'>, initialPlan: Omit<UserPssPlan, 'id' | 'createdAt'>) => void;
  onStartAlone?: (planData: {
    totalPrice: number;
    depositPercent: number;
    depositAmount: number;
    installmentAmount: number;
    periodDays: number;
    paymentFrequency: string;
  }) => void;
  onJoinCommunity?: (group: CommunityPssGroup) => void;
  onCreateCommunity?: (data: { title: string; description: string; depositPercent?: number; depositAmount?: number }) => void;
  onShowToast?: (msg: string) => void;
  isWalletActive?: boolean;
  onActivateWallet?: () => void;
}

export function PssChoiceModal({
  product,
  isOpen,
  onClose,
  currencySymbol,
  theme = 'light',
  walletBalance = 0,
  onFundWallet,
  communityGroups = [],
  onStartPssPlan,
  onCreateCommunityGroup,
  onStartAlone,
  onJoinCommunity,
  onCreateCommunity,
  onShowToast,
  isWalletActive = true,
  onActivateWallet
}: PssChoiceModalProps) {
  const [selectedFlow, setSelectedFlow] = useState<'choice' | 'alone' | 'community_existing' | 'community_new'>('choice');
  
  // Community group creation parameters for Buyer #1
  const [finishPeriodDays, setFinishPeriodDays] = useState<number>(product?.pssPaymentPeriodDays || 30);
  const [paymentFrequency, setPaymentFrequency] = useState<'daily' | 'weekly'>('daily');
  const [isProcessing, setIsProcessing] = useState(false);

  // Allow buyers to deposit as low as 10% (minimum) to start PSS, with other deposit percentages (20%, 30%, 50%) valid too
  const [selectedDepositPercent, setSelectedDepositPercent] = useState<number>(10);

  useEffect(() => {
    if (product) {
      setSelectedDepositPercent(10);
    }
  }, [product?.id]);

  // 4-Digit Wallet PIN authentication state
  const [showPinModal, setShowPinModal] = useState(false);
  const [showChangePinModal, setShowChangePinModal] = useState(false);
  const [pendingAuthFlow, setPendingAuthFlow] = useState<'alone' | 'community_existing' | 'community_new' | null>(null);

  if (!isOpen || !product) return null;

  const pssPrice = product.pssPrice || product.price || 0;
  const depositPercent = selectedDepositPercent;
  const depositAmount = Math.round((pssPrice * depositPercent) / 100);
  const paymentPeriodDays = product.pssPaymentPeriodDays || 30;
  const remainingAfterDeposit = Math.max(0, pssPrice - depositAmount);
  const dailyInstallment = Math.max(500, Math.ceil(remainingAfterDeposit / paymentPeriodDays));
  const weeklyInstallment = Math.ceil(remainingAfterDeposit / Math.max(1, Math.round(paymentPeriodDays / 7)));
  const currentInstallmentAmount = paymentFrequency === 'daily' ? dailyInstallment : weeklyInstallment;

  // Check if there is an active community group for this product
  const safeGroups = Array.isArray(communityGroups) ? communityGroups : [];
  const activeCommunityGroup = safeGroups.find(
    g => g && g.productId === product.id && g.status === 'active'
  );

  const hasEnoughFunds = walletBalance >= depositAmount;
  const balanceShortfall = Math.max(0, depositAmount - walletBalance);

  // Request PIN for Buy Alone
  const handleConfirmBuyAlone = () => {
    if (!isWalletActive) {
      onShowToast?.('Marketplaza Wallet activation required (add BVN/NIN) before participating in PSS.');
      onActivateWallet?.();
      return;
    }

    if (!hasEnoughFunds) {
      onShowToast?.(`Insufficient wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Please fund your wallet to pay deposit.`);
      onFundWallet?.(balanceShortfall);
      return;
    }

    setPendingAuthFlow('alone');
    setShowPinModal(true);
  };

  // Request PIN for Joining Existing Community Group
  const handleConfirmJoinCommunity = () => {
    if (!isWalletActive) {
      onShowToast?.('Marketplaza Wallet activation required (add BVN/NIN) before joining PSS groups.');
      onActivateWallet?.();
      return;
    }

    if (!hasEnoughFunds) {
      onShowToast?.(`Insufficient wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Please fund your wallet to pay deposit.`);
      onFundWallet?.(balanceShortfall);
      return;
    }

    if (!activeCommunityGroup) return;

    setPendingAuthFlow('community_existing');
    setShowPinModal(true);
  };

  // Request PIN for Starting Community Group as Buyer #1
  const handleConfirmCreateCommunity = () => {
    if (!isWalletActive) {
      onShowToast?.('Marketplaza Wallet activation required (add BVN/NIN) before starting PSS groups.');
      onActivateWallet?.();
      return;
    }

    if (!hasEnoughFunds) {
      onShowToast?.(`Insufficient wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Please fund your wallet to pay deposit.`);
      onFundWallet?.(balanceShortfall);
      return;
    }

    setPendingAuthFlow('community_new');
    setShowPinModal(true);
  };

  // Execute authenticated Buy Alone after PIN verification
  const executeVerifiedBuyAlone = () => {
    setIsProcessing(true);
    setTimeout(() => {
      const now = new Date();
      const dueDate = new Date(now.getTime() + paymentPeriodDays * 86400000);

      if (onStartAlone) {
        onStartAlone({
          totalPrice: pssPrice,
          depositPercent,
          depositAmount,
          installmentAmount: currentInstallmentAmount,
          periodDays: paymentPeriodDays,
          paymentFrequency: paymentFrequency
        });
      } else if (onStartPssPlan) {
        onStartPssPlan({
          userId: 'current_user',
          userName: 'Chinedu Eze',
          productId: product.id,
          product: product,
          type: 'alone',
          totalPrice: pssPrice,
          depositPercent: depositPercent,
          depositAmount: depositAmount,
          amountPaid: depositAmount,
          paymentPeriodDays: paymentPeriodDays,
          paymentFrequency: paymentFrequency,
          installmentAmount: currentInstallmentAmount,
          startDate: now.toISOString(),
          dueDate: dueDate.toISOString(),
          status: 'active',
          isCheckoutUnlocked: false,
          isCheckoutCompleted: false,
          payments: [
            {
              id: `p-${Date.now()}`,
              amount: depositAmount,
              date: 'Just Now',
              reference: `PSS-DEP-${Math.floor(1000 + Math.random() * 9000)}`
            }
          ]
        });
      }

      setIsProcessing(false);
      onShowToast?.(`PIN Verified! PSS Plan activated! Deposit of ${currencySymbol}${depositAmount.toLocaleString()} paid.`);
      onClose();
    }, 500);
  };

  // Execute authenticated Join Community after PIN verification
  const executeVerifiedJoinCommunity = () => {
    if (!activeCommunityGroup) return;
    setIsProcessing(true);
    setTimeout(() => {
      const now = new Date();
      const groupFinish = new Date(activeCommunityGroup.finishDate);
      const daysLeft = Math.max(1, Math.ceil((groupFinish.getTime() - now.getTime()) / 86400000));

      if (onJoinCommunity) {
        onJoinCommunity(activeCommunityGroup);
      } else if (onStartPssPlan) {
        onStartPssPlan({
          userId: 'current_user',
          userName: 'Chinedu Eze',
          productId: product.id,
          product: product,
          type: 'community',
          communityGroupId: activeCommunityGroup.id,
          totalPrice: pssPrice,
          depositPercent: depositPercent,
          depositAmount: depositAmount,
          amountPaid: depositAmount,
          paymentPeriodDays: daysLeft,
          startDate: now.toISOString(),
          dueDate: activeCommunityGroup.finishDate,
          status: 'active',
          isCheckoutUnlocked: false,
          isCheckoutCompleted: false,
          payments: [
            {
              id: `p-${Date.now()}`,
              amount: depositAmount,
              date: 'Just Now',
              reference: `PSS-COMM-DEP-${Math.floor(1000 + Math.random() * 9000)}`
            }
          ]
        });
      }

      setIsProcessing(false);
      onShowToast?.(`PIN Verified! Joined Community PSS! Deposit of ${currencySymbol}${depositAmount.toLocaleString()} paid.`);
      onClose();
    }, 500);
  };

  // Execute authenticated Community Create after PIN verification
  const executeVerifiedCreateCommunity = () => {
    setIsProcessing(true);
    setTimeout(() => {
      const now = new Date();
      const finishDate = new Date(now.getTime() + finishPeriodDays * 86400000);

      if (onCreateCommunity) {
        onCreateCommunity({
          title: `${product.name} Community PSS`,
          description: `Let's contribute and complete payments together for ${product.name} over ${finishPeriodDays} days!`,
          depositPercent: depositPercent,
          depositAmount: depositAmount
        });
      } else if (onCreateCommunityGroup) {
        const newGroup: Omit<CommunityPssGroup, 'id' | 'createdAt'> = {
          productId: product.id,
          product: product,
          creatorId: 'current_user',
          creatorName: 'Chinedu Eze (Buyer #1)',
          creatorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
          startDate: now.toISOString(),
          finishDate: finishDate.toISOString(),
          participantsCount: 1,
          status: 'active',
          depositPercent: depositPercent
        };

        const initialPlan: Omit<UserPssPlan, 'id' | 'createdAt'> = {
          userId: 'current_user',
          userName: 'Chinedu Eze',
          productId: product.id,
          product: product,
          type: 'community',
          totalPrice: pssPrice,
          depositPercent: depositPercent,
          depositAmount: depositAmount,
          amountPaid: depositAmount,
          paymentPeriodDays: finishPeriodDays,
          paymentFrequency: paymentFrequency,
          installmentAmount: currentInstallmentAmount,
          startDate: now.toISOString(),
          dueDate: finishDate.toISOString(),
          status: 'active',
          isCheckoutUnlocked: false,
          isCheckoutCompleted: false,
          payments: [
            {
              id: `p-${Date.now()}`,
              amount: depositAmount,
              date: 'Just Now',
              reference: `PSS-COMM-LAUNCH-${Math.floor(1000 + Math.random() * 9000)}`
            }
          ]
        };

        onCreateCommunityGroup(newGroup, initialPlan);
      }

      setIsProcessing(false);
      onShowToast?.(`PIN Verified! Community PSS created as Buyer #1! Share link ready.`);
      onClose();
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        transition={{ type: 'spring', damping: 25, stiffness: 260 }}
        className={`w-full max-w-[390px] sm:max-w-[410px] rounded-t-xl sm:rounded-xl max-h-[82vh] flex flex-col overflow-hidden shadow-2xl ${
          theme === 'dark' ? 'bg-[#181818] text-white border border-neutral-800' : 'bg-white text-neutral-900'
        }`}
      >
        {/* Header */}
        <div className={`p-2.5 sm:p-3 border-b flex items-center justify-between ${
          theme === 'dark' ? 'border-neutral-800 bg-[#121212]' : 'border-neutral-100 bg-neutral-50/80'
        }`}>
          <div className="flex items-center gap-1.5">
            <div className="w-5.5 h-5.5 rounded-lg bg-[#FF6B00]/10 text-[#FF6B00] flex items-center justify-center">
              <Sparkles className="w-3 h-3 fill-[#FF6B00]" />
            </div>
            <div>
              <h3 className="font-display font-black text-xs sm:text-[13px] tracking-tight">
                Pay Small Small (PSS)
              </h3>
              <p className="text-[8.5px] text-neutral-400 font-medium">
                Simple commerce • Pay over time • Zero risk
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`w-6.5 h-6.5 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              theme === 'dark' ? 'hover:bg-neutral-800 text-neutral-400' : 'hover:bg-neutral-200 text-neutral-600'
            }`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-2.5 sm:p-3 space-y-2.5 overflow-y-auto max-h-[calc(82vh-95px)] text-left">
          
          {/* Product Summary Card */}
          <div className={`p-2 rounded-lg border flex items-center gap-2 ${
            theme === 'dark' ? 'bg-neutral-900/70 border-neutral-800' : 'bg-orange-50/40 border-orange-100'
          }`}>
            <img
              src={product.image}
              alt={product.name}
              className="w-10 h-10 rounded-md object-cover shrink-0 border border-black/10"
            />
            <div className="min-w-0 flex-1">
              <span className="text-[7.5px] font-bold text-[#FF6B00] uppercase tracking-wider block">
                {product.isBundle ? 'PSS Product Bundle' : 'PSS Single Product'}
              </span>
              <h4 className="text-[11.5px] font-bold truncate">{product.name}</h4>
              <div className="flex items-center gap-2 mt-0.5 text-[9px]">
                <span className="font-extrabold font-display">
                  {currencySymbol}{pssPrice.toLocaleString()}
                </span>
                <span className="text-neutral-400">•</span>
                <span className="text-neutral-500 font-medium">
                  Deposit: <strong className="text-[#FF6B00]">{depositPercent}% ({currencySymbol}{depositAmount.toLocaleString()})</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Step 1: Flow Selection View */}
          {selectedFlow === 'choice' && (
            <div className="space-y-2">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Select PSS Mode
                </span>
                <p className="text-[10px] text-neutral-500">
                  Choose how you want to purchase this product over time:
                </p>
              </div>

              {/* Option 1: BUY ALONE */}
              <button
                type="button"
                onClick={() => setSelectedFlow('alone')}
                className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2 group relative ${
                  theme === 'dark'
                    ? 'bg-neutral-900/60 border-neutral-800 hover:border-[#FF6B00]/60 hover:bg-neutral-900'
                    : 'bg-white border-neutral-200 hover:border-[#FF6B00]/60 hover:shadow-xs'
                }`}
              >
                <div className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-orange-950/40 text-[#FF6B00] flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-[11px] text-[#FF6B00] uppercase tracking-wider">
                      Buy Alone
                    </h4>
                    <span className="text-[8.5px] font-bold text-neutral-400 bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.2 rounded-full">
                      Private Plan
                    </span>
                  </div>
                  <p className={`text-[10px] font-medium mt-0.5 leading-snug ${
                    theme === 'dark' ? 'text-neutral-300' : 'text-neutral-700'
                  }`}>
                    Start your private PSS plan today. Pay your deposit and complete your payments at your own pace within {paymentPeriodDays} days.
                  </p>
                  <div className="flex items-center gap-1.5 mt-1 text-[8.5px] text-neutral-400">
                    <span>Deposit: {currencySymbol}{depositAmount.toLocaleString()}</span>
                    <span>•</span>
                    <span>Period: {paymentPeriodDays} Days</span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-[#FF6B00] group-hover:translate-x-0.5 transition-all self-center" />
              </button>

              {/* Option 2: BUY WITH OTHERS (COMMUNITY PSS) */}
              {product.allowBuyWithOthers !== false ? (
                <button
                  type="button"
                  onClick={() => {
                    if (activeCommunityGroup) {
                      setSelectedFlow('community_existing');
                    } else {
                      setSelectedFlow('community_new');
                    }
                  }}
                  className={`w-full p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-start gap-2 group relative ${
                    theme === 'dark'
                      ? 'bg-neutral-900/60 border-neutral-800 hover:border-[#FF6B00]/60 hover:bg-neutral-900'
                      : 'bg-white border-neutral-200 hover:border-[#FF6B00]/60 hover:shadow-xs'
                  }`}
                >
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1">
                        <h4 className="font-bold text-[11px] text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                          Buy With Others
                        </h4>
                        <span className="bg-emerald-500 text-white text-[7px] font-black uppercase px-1 py-0.2 rounded-full">
                          Community PSS
                        </span>
                      </div>
                      {activeCommunityGroup && (
                        <span className="text-[8.5px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.2 rounded-full border border-emerald-500/20">
                          {(activeCommunityGroup.participantsCount || 0).toLocaleString()} Buying
                        </span>
                      )}
                    </div>
                    <p className={`text-[10px] font-medium mt-0.5 leading-snug ${
                      theme === 'dark' ? 'text-neutral-300' : 'text-neutral-700'
                    }`}>
                      {activeCommunityGroup
                        ? `Join the active public Community PSS group with ${(activeCommunityGroup.participantsCount || 0).toLocaleString()} other buyers.`
                        : 'Be Buyer #1 and launch a new public Community PSS group. Invite friends and community co-buyers with a shareable link.'}
                    </p>
                    <p className="text-[8.5px] text-neutral-400 mt-1 italic">
                      Every buyer has their own independent order, deposit, and delivery.
                    </p>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-emerald-500 group-hover:translate-x-0.5 transition-all self-center" />
                </button>
              ) : (
                <div className={`p-2 rounded-lg border text-[10px] text-neutral-400 flex items-center gap-1.5 ${
                  theme === 'dark' ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
                }`}>
                  <Info className="w-3 h-3 shrink-0" />
                  <span>The merchant has set this product for <strong>Buy Alone</strong> PSS only.</span>
                </div>
              )}

              {/* Commerce Guarantee Note */}
              <div className={`p-2 rounded-lg border text-[8.5px] leading-relaxed flex items-start gap-1.5 ${
                theme === 'dark' ? 'bg-neutral-900/40 border-neutral-800 text-neutral-400' : 'bg-neutral-50 border-neutral-200 text-neutral-600'
              }`}>
                <ShieldCheck className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
                <span>
                  <strong>Marketplaza Commerce Standard:</strong> PSS is direct commerce over time. There are no communal pots, lending, or interest. Checkout unlocks immediately upon reaching 100% payment.
                </span>
              </div>
            </div>
          )}

          {/* Step 2A: BUY ALONE CONFIRMATION */}
          {selectedFlow === 'alone' && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setSelectedFlow('choice')}
                className="text-[10px] font-bold text-[#FF6B00] hover:underline flex items-center gap-1 cursor-pointer"
              >
                ← Back to Mode Selection
              </button>

              <div className={`p-2.5 rounded-xl border space-y-2 ${
                theme === 'dark' ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200'
              }`}>
                <h4 className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">
                  Buy Alone PSS Plan Summary
                </h4>

                <div className="space-y-1 text-[10.5px] divide-y divide-neutral-100 dark:divide-neutral-800">
                  <div className="flex justify-between py-0.5">
                    <span className="text-neutral-500">Fixed PSS Price</span>
                    <span className="font-extrabold font-display">{currencySymbol}{pssPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-neutral-500">Initial Deposit ({depositPercent}%)</span>
                    <span className="font-extrabold text-[#FF6B00] font-display">{currencySymbol}{depositAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-neutral-500">Payment Period</span>
                    <span className="font-bold">{paymentPeriodDays} Days</span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-neutral-500">Remaining Balance</span>
                    <span className="font-bold">{currencySymbol}{(pssPrice - depositAmount).toLocaleString()}</span>
                  </div>
                </div>

                {/* Initial Deposit Percentage Selector (Min. 10%) */}
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">
                      Initial Deposit (Min. 10%)
                    </span>
                    <span className="text-[10px] font-extrabold text-[#FF6B00]">
                      {depositPercent}% • {currencySymbol}{depositAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[10, 20, 30, 50].map(pct => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setSelectedDepositPercent(pct)}
                        className={`py-1.5 rounded-lg border text-center transition-all cursor-pointer text-[10.5px] font-bold ${
                          depositPercent === pct
                            ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-2xs'
                            : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300'
                        }`}
                      >
                        {pct}%{pct === 10 ? ' (Min)' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Installment Frequency / Daily Schedule Selector */}
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">
                      Installment Schedule
                    </span>
                    <span className="text-[10px] font-extrabold text-[#FF6B00]">
                      {paymentFrequency === 'daily' ? 'Daily Payments' : 'Weekly Payments'}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentFrequency('daily')}
                      className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                        paymentFrequency === 'daily'
                          ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-2xs'
                          : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300'
                      }`}
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wider">Daily</span>
                      <span className="block text-xs font-black font-display mt-0.5">
                        {currencySymbol}{dailyInstallment.toLocaleString()} / day
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentFrequency('weekly')}
                      className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                        paymentFrequency === 'weekly'
                          ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-2xs'
                          : 'bg-neutral-50 dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300'
                      }`}
                    >
                      <span className="block text-[10px] font-bold uppercase tracking-wider">Weekly</span>
                      <span className="block text-xs font-black font-display mt-0.5">
                        {currencySymbol}{weeklyInstallment.toLocaleString()} / wk
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Wallet Status Box */}
              <div className={`p-2 rounded-xl border flex items-center justify-between ${
                !isWalletActive
                  ? theme === 'dark' ? 'bg-amber-950/20 border-amber-900/40 text-white' : 'bg-amber-50 border-amber-200 text-neutral-900'
                  : hasEnoughFunds
                    ? theme === 'dark' ? 'bg-emerald-950/20 border-emerald-900/40 text-white' : 'bg-emerald-50 border-emerald-200 text-neutral-900'
                    : theme === 'dark' ? 'bg-amber-950/20 border-amber-900/40 text-white' : 'bg-amber-50 border-amber-200 text-neutral-900'
              }`}>
                <div className="flex items-center gap-2">
                  <Wallet className={`w-3.5 h-3.5 ${!isWalletActive ? 'text-amber-500' : hasEnoughFunds ? 'text-emerald-500' : 'text-amber-500'}`} />
                  <div>
                    <span className="text-[8.5px] uppercase font-bold text-neutral-400 block">
                      Marketplaza Wallet {!isWalletActive && '(Activation Required)'}
                    </span>
                    <span className="text-[11px] font-extrabold font-display">
                      {isWalletActive ? `${currencySymbol}${walletBalance.toLocaleString()}` : 'BVN & NIN Required'}
                    </span>
                  </div>
                </div>

                {!isWalletActive ? (
                  <button
                    type="button"
                    onClick={() => onActivateWallet?.()}
                    className="text-[9px] font-bold bg-[#FF6B00] hover:bg-[#e05e00] text-white px-2 py-0.5 rounded-lg shadow-2xs transition-all cursor-pointer"
                  >
                    Activate Wallet →
                  </button>
                ) : !hasEnoughFunds && onFundWallet && (
                  <button
                    type="button"
                    onClick={() => onFundWallet(balanceShortfall)}
                    className="text-[9px] font-bold bg-[#FF6B00] hover:bg-[#e05e00] text-white px-2 py-0.5 rounded-lg shadow-2xs transition-all cursor-pointer"
                  >
                    Fund +{currencySymbol}{balanceShortfall.toLocaleString()}
                  </button>
                )}
              </div>

              {/* Action Button */}
              {!isWalletActive ? (
                <button
                  type="button"
                  onClick={() => onActivateWallet?.()}
                  className="w-full h-8.5 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer bg-[#FF6B00] hover:bg-[#e05e00] text-white active:scale-98"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Activate Wallet (Verify BVN/NIN)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmBuyAlone}
                  disabled={!hasEnoughFunds || isProcessing}
                  className={`w-full h-8.5 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer ${
                    hasEnoughFunds && !isProcessing
                      ? 'bg-[#FF6B00] hover:bg-[#e05e00] text-white active:scale-98'
                      : 'bg-neutral-300 dark:bg-neutral-800 text-neutral-500 cursor-not-allowed'
                  }`}
                >
                  {isProcessing ? (
                    <span className="animate-pulse">Activating Plan...</span>
                  ) : !hasEnoughFunds ? (
                    <>
                      <Wallet className="w-3.5 h-3.5" />
                      Insufficient Marketplaza Wallet Balance
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 fill-white" />
                      Debit {currencySymbol}{depositAmount.toLocaleString()} & Start PSS
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Step 2B: JOIN EXISTING COMMUNITY PSS */}
          {selectedFlow === 'community_existing' && activeCommunityGroup && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setSelectedFlow('choice')}
                className="text-[10px] font-bold text-[#FF6B00] hover:underline flex items-center gap-1 cursor-pointer"
              >
                ← Back to Mode Selection
              </button>

              <div className={`p-2.5 rounded-xl border space-y-2 ${
                theme === 'dark' ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Active Community PSS Group
                  </span>
                  <span className="text-[8.5px] font-black text-white bg-emerald-600 px-1.5 py-0.2 rounded-full">
                    {(activeCommunityGroup.participantsCount || 0).toLocaleString()} Co-Buyers
                  </span>
                </div>

                <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs">
                  <img
                    src={activeCommunityGroup.creatorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                    alt="creator"
                    className="w-6 h-6 rounded-full object-cover border border-white/20"
                  />
                  <div>
                    <span className="font-bold text-[10.5px] block">{activeCommunityGroup.creatorName}</span>
                    <span className="text-[8.5px] text-neutral-400">
                      Finishes on {new Date(activeCommunityGroup.finishDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>
                </div>

                <div className="space-y-1 text-[10.5px] divide-y divide-neutral-100 dark:divide-neutral-800">
                  <div className="flex justify-between py-0.5">
                    <span className="text-neutral-500">Fixed PSS Price</span>
                    <span className="font-extrabold font-display">{currencySymbol}{pssPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-neutral-500">Your Deposit ({depositPercent}%)</span>
                    <span className="font-extrabold text-[#FF6B00] font-display">{currencySymbol}{depositAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-neutral-500">Independence Guarantee</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400">Individual order & delivery</span>
                  </div>
                </div>

                {/* Initial Deposit Percentage Selector (Min. 10%) */}
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">
                      Your Initial Deposit (Min. 10%)
                    </span>
                    <span className="text-[10px] font-extrabold text-[#FF6B00]">
                      {depositPercent}% • {currencySymbol}{depositAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[10, 20, 30, 50].map(pct => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setSelectedDepositPercent(pct)}
                        className={`py-1.5 rounded-lg border text-center transition-all cursor-pointer text-[10.5px] font-bold ${
                          depositPercent === pct
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                            : theme === 'dark'
                              ? 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:border-neutral-600'
                              : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:border-neutral-300'
                        }`}
                      >
                        {pct}%{pct === 10 ? ' (Min)' : ''}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Wallet Status Box */}
              <div className={`p-2 rounded-xl border flex items-center justify-between ${
                !isWalletActive
                  ? theme === 'dark' ? 'bg-amber-950/20 border-amber-900/40 text-white' : 'bg-amber-50 border-amber-200 text-neutral-900'
                  : hasEnoughFunds
                    ? theme === 'dark' ? 'bg-emerald-950/20 border-emerald-900/40 text-white' : 'bg-emerald-50 border-emerald-200 text-neutral-900'
                    : theme === 'dark' ? 'bg-amber-950/20 border-amber-900/40 text-white' : 'bg-amber-50 border-amber-200 text-neutral-900'
              }`}>
                <div className="flex items-center gap-2">
                  <Wallet className={`w-3.5 h-3.5 ${!isWalletActive ? 'text-amber-500' : hasEnoughFunds ? 'text-emerald-500' : 'text-amber-500'}`} />
                  <div>
                    <span className="text-[8.5px] uppercase font-bold text-neutral-400 block">
                      Marketplaza Wallet {!isWalletActive && '(Activation Required)'}
                    </span>
                    <span className="text-[11px] font-extrabold font-display">
                      {isWalletActive ? `${currencySymbol}${walletBalance.toLocaleString()}` : 'BVN & NIN Required'}
                    </span>
                  </div>
                </div>

                {!isWalletActive ? (
                  <button
                    type="button"
                    onClick={() => onActivateWallet?.()}
                    className="text-[9px] font-bold bg-[#FF6B00] hover:bg-[#e05e00] text-white px-2 py-0.5 rounded-lg shadow-2xs transition-all cursor-pointer"
                  >
                    Activate Wallet →
                  </button>
                ) : !hasEnoughFunds && onFundWallet && (
                  <button
                    type="button"
                    onClick={() => onFundWallet(balanceShortfall)}
                    className="text-[9px] font-bold bg-[#FF6B00] hover:bg-[#e05e00] text-white px-2 py-0.5 rounded-lg shadow-2xs transition-all cursor-pointer"
                  >
                    Fund +{currencySymbol}{balanceShortfall.toLocaleString()}
                  </button>
                )}
              </div>

              {/* Action Button */}
              {!isWalletActive ? (
                <button
                  type="button"
                  onClick={() => onActivateWallet?.()}
                  className="w-full h-8.5 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer bg-[#FF6B00] hover:bg-[#e05e00] text-white active:scale-98"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Activate Wallet (Verify BVN/NIN)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmJoinCommunity}
                  disabled={!hasEnoughFunds || isProcessing}
                  className={`w-full h-8.5 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer ${
                    hasEnoughFunds && !isProcessing
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-98'
                      : 'bg-neutral-300 dark:bg-neutral-800 text-neutral-500 cursor-not-allowed'
                  }`}
                >
                  {isProcessing ? (
                    <span className="animate-pulse">Joining Group...</span>
                  ) : !hasEnoughFunds ? (
                    <>
                      <Wallet className="w-3.5 h-3.5" />
                      Insufficient Marketplaza Wallet Balance
                    </>
                  ) : (
                    <>
                      <Users className="w-3.5 h-3.5" />
                      Debit {currencySymbol}{depositAmount.toLocaleString()} & Join Group
                    </>
                  )}
                </button>
              )}

              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setSelectedFlow('community_new')}
                  className="text-[9.5px] text-neutral-400 hover:text-neutral-300 font-semibold underline cursor-pointer"
                >
                  Or start a brand new Community PSS group as Buyer #1
                </button>
              </div>
            </div>
          )}

          {/* Step 2C: CREATE NEW COMMUNITY PSS AS BUYER #1 */}
          {selectedFlow === 'community_new' && (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setSelectedFlow('choice')}
                className="text-[10px] font-bold text-[#FF6B00] hover:underline flex items-center gap-1 cursor-pointer"
              >
                ← Back to Mode Selection
              </button>

              <div className={`p-2.5 rounded-xl border space-y-2 ${
                theme === 'dark' ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200'
              }`}>
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.2 rounded-md bg-[#FF6B00] text-white text-[8px] font-black uppercase">
                    Buyer #1
                  </span>
                  <h4 className="text-[11.5px] font-bold">
                    Launch New Community PSS Group
                  </h4>
                </div>

                <p className="text-[10px] text-neutral-500 leading-relaxed">
                  As Buyer #1, you set the finish timeline and rally other buyers. There is <strong>no participant limit</strong>.
                </p>

                {/* Finish Period Selection */}
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Select Community Finish Period
                  </label>
                  <div className="grid grid-cols-4 gap-1">
                    {[14, 30, 60, 90, 120, 150, 180, 365].map(days => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => setFinishPeriodDays(days)}
                        className={`py-1.5 px-1 rounded-lg text-[10px] sm:text-[10.5px] font-bold border transition-all cursor-pointer truncate whitespace-nowrap text-center ${
                          finishPeriodDays === days
                            ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-2xs'
                            : theme === 'dark'
                              ? 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:border-neutral-600'
                              : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:border-neutral-300'
                        }`}
                        title={`${days} Days`}
                      >
                        {days === 14 ? '14 Days' : `${days} Days`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Initial Deposit Percentage Selector (Min. 10%) */}
                <div className="space-y-1.5 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">
                      Initial Deposit (Min. 10%)
                    </span>
                    <span className="text-[10px] font-extrabold text-[#FF6B00]">
                      {depositPercent}% • {currencySymbol}{depositAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[10, 20, 30, 50].map(pct => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setSelectedDepositPercent(pct)}
                        className={`py-1.5 rounded-lg border text-center transition-all cursor-pointer text-[10.5px] font-bold ${
                          depositPercent === pct
                            ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-2xs'
                            : theme === 'dark'
                              ? 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:border-neutral-600'
                              : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:border-neutral-300'
                        }`}
                      >
                        {pct}%{pct === 10 ? ' (Min)' : ''}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1 text-[10.5px] divide-y divide-neutral-100 dark:divide-neutral-800 pt-0.5">
                  <div className="flex justify-between py-0.5">
                    <span className="text-neutral-500">Fixed PSS Price</span>
                    <span className="font-extrabold font-display">{currencySymbol}{pssPrice.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-neutral-500">Your Deposit ({depositPercent}%)</span>
                    <span className="font-extrabold text-[#FF6B00] font-display">{currencySymbol}{depositAmount.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Wallet Status Box */}
              <div className={`p-2 rounded-xl border flex items-center justify-between ${
                !isWalletActive
                  ? theme === 'dark' ? 'bg-amber-950/20 border-amber-900/40 text-white' : 'bg-amber-50 border-amber-200 text-neutral-900'
                  : hasEnoughFunds
                    ? theme === 'dark' ? 'bg-emerald-950/20 border-emerald-900/40 text-white' : 'bg-emerald-50 border-emerald-200 text-neutral-900'
                    : theme === 'dark' ? 'bg-amber-950/20 border-amber-900/40 text-white' : 'bg-amber-50 border-amber-200 text-neutral-900'
              }`}>
                <div className="flex items-center gap-2">
                  <Wallet className={`w-3.5 h-3.5 ${!isWalletActive ? 'text-amber-500' : hasEnoughFunds ? 'text-emerald-500' : 'text-amber-500'}`} />
                  <div>
                    <span className="text-[8.5px] uppercase font-bold text-neutral-400 block">
                      Marketplaza Wallet {!isWalletActive && '(Activation Required)'}
                    </span>
                    <span className="text-[11px] font-extrabold font-display">
                      {isWalletActive ? `${currencySymbol}${walletBalance.toLocaleString()}` : 'BVN & NIN Required'}
                    </span>
                  </div>
                </div>

                {!isWalletActive ? (
                  <button
                    type="button"
                    onClick={() => onActivateWallet?.()}
                    className="text-[9px] font-bold bg-[#FF6B00] hover:bg-[#e05e00] text-white px-2 py-0.5 rounded-lg shadow-2xs transition-all cursor-pointer"
                  >
                    Activate Wallet →
                  </button>
                ) : !hasEnoughFunds && onFundWallet && (
                  <button
                    type="button"
                    onClick={() => onFundWallet(balanceShortfall)}
                    className="text-[9px] font-bold bg-[#FF6B00] hover:bg-[#e05e00] text-white px-2 py-0.5 rounded-lg shadow-2xs transition-all cursor-pointer"
                  >
                    Fund +{currencySymbol}{balanceShortfall.toLocaleString()}
                  </button>
                )}
              </div>

              {/* Action Button */}
              {!isWalletActive ? (
                <button
                  type="button"
                  onClick={() => onActivateWallet?.()}
                  className="w-full h-8.5 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer bg-[#FF6B00] hover:bg-[#e05e00] text-white active:scale-98"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Activate Wallet (Verify BVN/NIN)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmCreateCommunity}
                  disabled={!hasEnoughFunds || isProcessing}
                  className={`w-full h-8.5 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer ${
                    hasEnoughFunds && !isProcessing
                      ? 'bg-[#FF6B00] hover:bg-[#e05e00] text-white active:scale-98'
                      : 'bg-neutral-300 dark:bg-neutral-800 text-neutral-500 cursor-not-allowed'
                  }`}
                >
                  {isProcessing ? (
                    <span className="animate-pulse">Launching Group...</span>
                  ) : !hasEnoughFunds ? (
                    <>
                      <Wallet className="w-3.5 h-3.5" />
                      Insufficient Marketplaza Wallet Balance
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 fill-white" />
                      Debit {currencySymbol}{depositAmount.toLocaleString()} & Launch Group
                    </>
                  )}
                </button>
              )}
            </div>
          )}

        </div>
      </motion.div>

      {/* 4-Digit Wallet PIN Modal for PSS Initial Deposit Payment */}
      <TransactionPinModal
        isOpen={showPinModal}
        onClose={() => {
          setShowPinModal(false);
          setPendingAuthFlow(null);
        }}
        onSuccess={() => {
          setShowPinModal(false);
          if (pendingAuthFlow === 'alone') {
            executeVerifiedBuyAlone();
          } else if (pendingAuthFlow === 'community_existing') {
            executeVerifiedJoinCommunity();
          } else if (pendingAuthFlow === 'community_new') {
            executeVerifiedCreateCommunity();
          }
          setPendingAuthFlow(null);
        }}
        title="Authorize Initial PSS Deposit"
        amount={depositAmount}
        currencySymbol={currencySymbol}
        description={`${product.name} • Initial Deposit (${depositPercent}%)`}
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
      />
    </div>
  );
}

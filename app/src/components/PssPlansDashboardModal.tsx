import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Sparkles, Lock, Unlock, CheckCircle2, AlertCircle, 
  Wallet, Clock, Calendar, ArrowRight, User, Users, ChevronRight, Layers, ShieldCheck, Target
} from 'lucide-react';
import { UserPssPlan, Product } from '../types';
import { formatPrice } from '../utils/currency';
import { TransactionPinModal } from './TransactionPinModal';
import { ChangePinModal } from './ChangePinModal';

interface PssPlansDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  plans?: UserPssPlan[];
  currencySymbol: string;
  theme?: 'light' | 'dark';
  walletBalance?: number;
  onFundWallet?: (amount: number) => void;
  onMakeInstallmentPayment?: (planId: string, amount: number) => void;
  onProceedToDeliveryCheckout?: (plan: UserPssPlan) => void;
  onCancelPlan?: (planId: string) => void;
  onExplorePss?: () => void;
  onShowToast?: (msg: string) => void;
}

export function PssPlansDashboardModal({
  isOpen,
  onClose,
  plans = [],
  currencySymbol,
  theme = 'light',
  walletBalance = 1000000,
  onFundWallet,
  onMakeInstallmentPayment,
  onProceedToDeliveryCheckout,
  onCancelPlan,
  onExplorePss,
  onShowToast
}: PssPlansDashboardModalProps) {
  const isDark = theme === 'dark';
  // Only filter out plans that have actually completed the delivery checkout process into an order
  const safePlans = (Array.isArray(plans) ? plans : []).filter(
    p => p && !p.isCheckoutCompleted && !p.orderId
  );
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(safePlans[0]?.id || null);
  const [customPayAmount, setCustomPayAmount] = useState<string>('');
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  const [isProcessingPay, setIsProcessingPay] = useState(false);

  // 4-Digit Wallet PIN authentication state
  const [showPinModal, setShowPinModal] = useState(false);
  const [showChangePinModal, setShowChangePinModal] = useState(false);
  const [pendingInstallment, setPendingInstallment] = useState<{
    plan: UserPssPlan;
    amount: number;
  } | null>(null);

  const activePlan = safePlans.find(p => p.id === selectedPlanId) || safePlans[0];

  // Keep selectedPlanId valid if the list changes or the selected plan is checked out
  useEffect(() => {
    if (selectedPlanId && !safePlans.some(p => p.id === selectedPlanId)) {
      setSelectedPlanId(safePlans[0]?.id || null);
    } else if (!selectedPlanId && safePlans.length > 0) {
      setSelectedPlanId(safePlans[0]?.id || null);
    }
  }, [safePlans, selectedPlanId]);

  // Initialize or update pay amount with an actual amount whenever activePlan changes
  useEffect(() => {
    if (activePlan) {
      const total = activePlan.totalPrice || 1;
      const paid = activePlan.amountPaid ?? activePlan.totalPaid ?? 0;
      const remaining = Math.max(0, total - paid);
      if (remaining > 0) {
        const isDaily = activePlan.paymentFrequency === 'daily' || !activePlan.paymentFrequency;
        const days = activePlan.paymentPeriodDays || activePlan.periodDays || 30;
        const defaultAmt = Math.min(
          activePlan.installmentAmount || (isDaily ? Math.max(500, Math.ceil(remaining / days)) : Math.ceil(remaining / 4)),
          remaining
        );
        setCustomPayAmount(String(defaultAmt));
        setSelectedPreset(defaultAmt);
      } else {
        setCustomPayAmount('');
        setSelectedPreset(null);
      }
    }
  }, [activePlan?.id]);

  if (!isOpen) return null;

  // Request PIN authentication for installment payment
  const handlePayInstallment = (plan: UserPssPlan, amount: number) => {
    if (walletBalance < amount) {
      onShowToast?.(`Insufficient wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Needed: ${currencySymbol}${amount.toLocaleString()}`);
      onFundWallet?.(amount - walletBalance);
      return;
    }

    setPendingInstallment({ plan, amount });
    setShowPinModal(true);
  };

  // Execute installment payment after PIN verification
  const executeVerifiedInstallment = () => {
    if (!pendingInstallment) return;
    const { plan, amount } = pendingInstallment;

    setIsProcessingPay(true);
    setTimeout(() => {
      onMakeInstallmentPayment?.(plan.id, amount);
      setIsProcessingPay(false);
      setCustomPayAmount('');
      onShowToast?.(`PIN Verified! Paid ${currencySymbol}${amount.toLocaleString()} installment successfully!`);
      setPendingInstallment(null);
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 40 }}
        transition={{ type: 'spring', damping: 25, stiffness: 260 }}
        className={`w-full max-w-xl rounded-t-2xl sm:rounded-2xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl ${
          isDark ? 'dark bg-[#181818] text-white border border-neutral-800' : 'bg-white text-neutral-900 border border-neutral-200'
        }`}
      >
        {/* Clean & Premium PSS Top Header */}
        <div className={`p-3 sm:p-3.5 border-b flex items-center justify-between transition-colors ${
          isDark ? 'border-neutral-800 bg-[#121212] text-white' : 'border-neutral-100 bg-neutral-50/90 text-neutral-900'
        }`}>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#FF6B00] text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-3.5 h-3.5 fill-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className={`font-display font-black text-xs sm:text-sm tracking-tight ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                  PSS Installments Dashboard
                </h3>
                <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase tracking-wider ${isDark ? 'bg-orange-950/60 text-[#FF6B00]' : 'bg-orange-100 text-[#FF6B00]'}`}>
                  Zero Interest
                </span>
              </div>
              <p className={`text-[10px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                {safePlans.length} {safePlans.length === 1 ? 'active plan' : 'active plans'} • Track clearance & unlock delivery
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Marketplaza Wallet Badge */}
            <div className={`hidden sm:flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
              isDark
                ? 'bg-neutral-900 border-neutral-700 text-neutral-300'
                : 'bg-white border-neutral-200 text-neutral-700'
            }`}>
              <Wallet className="w-3 h-3 text-[#FF6B00]" />
              <span className="text-[10px]">Wallet:</span>
              <span className={`font-black font-display text-[11px] ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                {currencySymbol}{walletBalance.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                isDark ? 'hover:bg-neutral-800 text-neutral-400 hover:text-white' : 'hover:bg-neutral-200 text-neutral-500 hover:text-neutral-900'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-3 sm:p-3.5 space-y-3 overflow-y-auto max-h-[calc(85vh-110px)] text-left">
          
          {safePlans.length === 0 ? (
            <div className="py-10 text-center space-y-2.5">
              <div className={`w-10 h-10 rounded-xl text-[#FF6B00] flex items-center justify-center mx-auto ${isDark ? 'bg-orange-950/40' : 'bg-orange-100'}`}>
                <Sparkles className="w-5 h-5" />
              </div>
              <h4 className={`font-bold text-xs ${isDark ? 'text-white' : 'text-neutral-900'}`}>No Active PSS Plans</h4>
              <p className={`text-[11px] max-w-xs mx-auto ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Browse our PSS catalogue and start paying over time for your favorite products and bundles with zero stress.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              
              {/* Plans Sidebar/Selector */}
              <div className="md:col-span-5 space-y-1.5">
                <span className={`text-[9px] font-bold uppercase tracking-wider block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  Select Active Plan
                </span>
                <div className="space-y-2">
                  {safePlans.map(p => {
                    const prodName = p.product?.name || p.productName || 'PSS Bundle';
                    const prodImg = p.product?.image || p.productImage || '';
                    const total = p.totalPrice || 1;
                    const paid = p.amountPaid ?? p.totalPaid ?? 0;
                    const pct = Math.min(100, Math.round((paid / total) * 100));
                    const isSelected = p.id === (activePlan?.id || '');
                    const isUnlocked = pct >= 100;
                    const remaining = Math.max(0, total - paid);

                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlanId(p.id)}
                        className={`w-full p-2 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1.5 relative ${
                          isSelected
                            ? 'border-[#FF6B00] bg-orange-500/5 shadow-2xs ring-1 ring-[#FF6B00]/40'
                            : isDark
                              ? 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700'
                              : 'bg-white border-neutral-200 hover:border-neutral-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 w-full">
                          <img
                            src={prodImg}
                            alt={prodName}
                            className="w-9 h-9 rounded-lg object-cover shrink-0 border border-black/5"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[8px] font-bold text-[#FF6B00] uppercase tracking-wider truncate">
                                {p.type === 'community' ? 'Community' : 'Buy Alone'}
                              </span>
                              {isUnlocked ? (
                                <span className={`text-[8px] font-black uppercase px-1.5 py-0.2 rounded-full border flex items-center gap-0.5 ${
                                  isDark ? 'text-emerald-400 bg-emerald-950/50 border-emerald-500/30' : 'text-emerald-600 bg-emerald-50 border-emerald-500/20'
                                }`}>
                                  <CheckCircle2 className="w-2.5 h-2.5" /> 100%
                                </span>
                              ) : (
                                <span className={`text-[8px] font-mono font-black px-1.5 py-0.2 rounded-full border ${
                                  isDark ? 'text-[#FF6B00] bg-orange-950/50 border-orange-800' : 'text-[#FF6B00] bg-orange-50 border-orange-200'
                                }`}>
                                  {pct}%
                                </span>
                              )}
                            </div>
                            <h5 className={`text-[11px] font-bold truncate mt-0.5 ${isDark ? 'text-white' : 'text-neutral-900'}`}>{prodName}</h5>
                          </div>
                        </div>

                        {/* Visual Progress Bar: Percentage Paid against Total Product Price */}
                        <div className="w-full space-y-0.5 pt-0.5">
                          <div className="flex items-center justify-between text-[9px]">
                            <span className={`font-semibold ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
                              {currencySymbol}{paid.toLocaleString()} <span className={`font-normal ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>of</span> {currencySymbol}{total.toLocaleString()}
                            </span>
                            <span className={`font-mono font-bold text-[9px] ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                              {isUnlocked ? 'Unlocked' : `${currencySymbol}{remaining.toLocaleString()}`}
                            </span>
                          </div>

                          <div className={`w-full h-1.5 rounded-full overflow-hidden relative ${isDark ? 'bg-neutral-800' : 'bg-neutral-200'}`}>
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isUnlocked ? 'bg-emerald-500' : 'bg-[#FF6B00]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                            {/* Milestone Marker Ticks */}
                            <div className="absolute top-0 bottom-0 left-[10%] w-[1px] bg-white/40 pointer-events-none" />
                            <div className="absolute top-0 bottom-0 left-[50%] w-[1px] bg-white/40 pointer-events-none" />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Plan Detail View */}
              {activePlan && (() => {
                const total = activePlan.totalPrice || 1;
                const paid = activePlan.amountPaid ?? activePlan.totalPaid ?? 0;
                const pct = Math.min(100, Math.round((paid / total) * 100));
                const remainingBalance = Math.max(0, total - paid);
                const is100Percent = pct >= 100;
                const prodName = activePlan.product?.name || activePlan.productName || 'PSS Bundle';
                const prodImg = activePlan.product?.image || activePlan.productImage || '';
                const seller = activePlan.product?.sellerName || activePlan.sellerName || 'Verified Seller';
                const dueDateFormatted = activePlan.dueDate 
                  ? new Date(activePlan.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                  : (activePlan.targetCompletionDate || '30 days');

                return (
                  <div className="md:col-span-7 space-y-2.5">
                    
                    {/* Plan Progress Hero */}
                    <div className={`p-3 rounded-xl border space-y-2.5 ${
                      isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200'
                    }`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[8px] font-black uppercase px-2 py-0.2 rounded-full bg-[#FF6B00] text-white">
                              {activePlan.type === 'community' ? 'Community' : 'Buy Alone'}
                            </span>
                            {is100Percent ? (
                              <span className={`text-[8.5px] font-bold flex items-center gap-1 px-1.5 py-0.2 rounded-full border ${
                                isDark ? 'text-emerald-400 bg-emerald-950/40 border-emerald-500/30' : 'text-emerald-600 bg-emerald-50 border-emerald-500/20'
                              }`}>
                                <CheckCircle2 className="w-2.5 h-2.5" /> 100% Cleared
                              </span>
                            ) : (
                              <span className={`text-[9.5px] font-medium ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                                Target: {dueDateFormatted}
                              </span>
                            )}
                          </div>
                          <h4 className={`text-xs sm:text-[13px] font-bold mt-0.5 ${isDark ? 'text-white' : 'text-neutral-900'}`}>{prodName}</h4>
                          <span className={`text-[10px] font-medium block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                            Seller: {seller}
                          </span>
                        </div>

                        <img
                          src={prodImg}
                          alt={prodName}
                          className="w-11 h-11 rounded-lg object-cover shrink-0 border border-black/10 shadow-2xs"
                        />
                      </div>

                      {/* Enhanced Visual Progress Bar: Percentage Paid against Total Product Price */}
                      <div className={`p-2.5 rounded-lg border space-y-2 ${
                        isDark ? 'bg-[#141414] border-neutral-800' : 'bg-neutral-50/90 border-neutral-200/80'
                      }`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <Target className="w-3.5 h-3.5 text-[#FF6B00]" />
                            <span className={`text-[10px] font-black uppercase tracking-wider ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
                              Payment Progress
                            </span>
                          </div>
                          <div className={`px-2 py-0.2 rounded-full text-[10px] font-black font-mono flex items-center gap-1 ${
                            is100Percent
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#FF6B00] text-white'
                          }`}>
                            {is100Percent && <CheckCircle2 className="w-3 h-3" />}
                            <span>{pct}% Paid</span>
                          </div>
                        </div>

                        {/* Ratio comparison against total price */}
                        <div className="flex items-baseline justify-between text-[11px]">
                          <div>
                            <span className={`font-extrabold text-xs sm:text-sm font-display ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                              {currencySymbol}{paid.toLocaleString()}
                            </span>
                            <span className={`font-medium ml-1 text-[10px] ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                              of <strong className={`font-display ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>{currencySymbol}{total.toLocaleString()}</strong>
                            </span>
                          </div>
                          <span className="text-[10px] font-bold text-[#FF6B00] font-display">
                            {is100Percent ? 'Cleared' : `${currencySymbol}{remainingBalance.toLocaleString()} left`}
                          </span>
                        </div>

                        {/* Multi-segment Progress Bar with Milestones */}
                        <div className="space-y-1 pt-0.5">
                          <div className={`w-full h-2 rounded-full overflow-hidden relative shadow-inner ${isDark ? 'bg-neutral-800' : 'bg-neutral-200'}`}>
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                is100Percent ? 'bg-emerald-500' : 'bg-[#FF6B00]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                            {/* Milestone Marker Lines */}
                            <div className="absolute top-0 bottom-0 left-[10%] w-[1px] bg-neutral-400/40 dark:bg-neutral-600/40 pointer-events-none" />
                            <div className="absolute top-0 bottom-0 left-[50%] w-[1px] bg-neutral-400/40 dark:bg-neutral-600/40 pointer-events-none" />
                            <div className="absolute top-0 bottom-0 left-[75%] w-[1px] bg-neutral-400/40 dark:bg-neutral-600/40 pointer-events-none" />
                          </div>

                          {/* Checkpoint Milestones Under Bar */}
                          <div className={`flex justify-between text-[8px] font-bold pt-0.5 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                            <span className={pct >= 10 ? 'text-[#FF6B00]' : ''}>10% (Min)</span>
                            <span className={pct >= 50 ? 'text-[#FF6B00]' : ''}>50%</span>
                            <span className={pct >= 75 ? 'text-[#FF6B00]' : ''}>75%</span>
                            <span className={is100Percent ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : ''}>100%</span>
                          </div>
                        </div>
                      </div>

                      {/* Three High-Contrast Financial Metric Cards */}
                      <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-center">
                        <div className={`p-1.5 rounded-lg border ${isDark ? 'bg-neutral-950 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                          <span className={`text-[8px] uppercase font-bold block tracking-wider ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Total</span>
                          <span className={`text-xs font-black font-display mt-0.5 block ${isDark ? 'text-white' : 'text-neutral-900'}`}>{currencySymbol}{(activePlan.totalPrice || 0).toLocaleString()}</span>
                        </div>
                        <div className={`p-1.5 rounded-lg border ${isDark ? 'bg-neutral-950 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                          <span className={`text-[8px] uppercase font-bold block tracking-wider ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Paid</span>
                          <span className={`text-xs font-black font-display mt-0.5 block ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{currencySymbol}{paid.toLocaleString()}</span>
                        </div>
                        <div className={`p-1.5 rounded-lg border ${isDark ? 'bg-neutral-950 border-neutral-800' : 'bg-neutral-50 border-neutral-200'}`}>
                          <span className="text-[8px] uppercase font-bold text-[#FF6B00] block tracking-wider">Remaining</span>
                          <span className="text-xs font-black font-display text-[#FF6B00] mt-0.5 block">{currencySymbol}{remainingBalance.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>

                    {/* LOCK / UNLOCK STATUS BOX */}
                    <div className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                      is100Percent
                        ? isDark ? 'bg-emerald-950/30 border-emerald-800 text-white' : 'bg-emerald-50 border-emerald-300 text-emerald-950'
                        : isDark ? 'bg-neutral-900 border-neutral-800 text-neutral-300' : 'bg-neutral-50 border-neutral-200 text-neutral-800'
                    }`}>
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          is100Percent
                            ? 'bg-emerald-600 text-white'
                            : isDark ? 'bg-neutral-800 text-neutral-400' : 'bg-neutral-200 text-neutral-600'
                        }`}>
                          {is100Percent ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </div>
                        <div>
                          <h5 className={`font-bold text-[11px] ${is100Percent ? (isDark ? 'text-emerald-300' : 'text-emerald-900') : (isDark ? 'text-white' : 'text-neutral-900')}`}>
                            {is100Percent ? 'CHECKOUT UNLOCKED' : 'CHECKOUT LOCKED'}
                          </h5>
                          <p className={`text-[9.5px] leading-snug ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                            {is100Percent
                              ? '100% paid! Click below to confirm street address & dispatch delivery.'
                              : 'Checkout unlocks automatically once 100% of the price is paid.'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* ACTION BUTTONS BASED ON COMPLETION STATUS */}
                    {is100Percent ? (
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onProceedToDeliveryCheckout(activePlan);
                          }}
                          className="w-full h-10 rounded-xl font-bold text-xs uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2 shadow-xs transition-all active:scale-98 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Proceed to Delivery & Checkout
                        </button>
                      </div>
                    ) : (
                      /* Installment Payment Controls */
                      <div className={`p-3 rounded-xl border space-y-2.5 ${
                        isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-white border-neutral-200'
                      }`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <Wallet className="w-3.5 h-3.5 text-[#FF6B00]" />
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                              Debit from Wallet
                            </span>
                          </div>
                          <span className={`text-[11px] font-black font-display ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                            Wallet: {currencySymbol}{walletBalance.toLocaleString()}
                          </span>
                        </div>

                        {/* Quick Preset Buttons */}
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className={`block text-[9px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                              Installment Presets
                            </label>
                            {selectedPreset && (
                              <span className="text-[9px] font-bold text-[#FF6B00]">
                                {currencySymbol}{selectedPreset.toLocaleString()}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {[
                              activePlan.installmentAmount || ((activePlan.paymentFrequency === 'daily' || !activePlan.paymentFrequency) ? Math.max(500, Math.ceil(remainingBalance / (activePlan.paymentPeriodDays || activePlan.periodDays || 30))) : Math.ceil(remainingBalance / 4)),
                              Math.ceil(remainingBalance / 2),
                              remainingBalance
                            ].map((amt, idx) => {
                              const validAmt = Math.min(amt, remainingBalance);
                              if (validAmt <= 0) return null;
                              const isClearAll = validAmt === remainingBalance;
                              const isSelected = selectedPreset === validAmt || customPayAmount === String(validAmt);
                              const canAfford = walletBalance >= validAmt;
                              const isDailyFreq = activePlan.paymentFrequency === 'daily' || !activePlan.paymentFrequency;

                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setCustomPayAmount(String(validAmt));
                                    setSelectedPreset(validAmt);
                                    if (!canAfford) {
                                      onShowToast?.(`Selected ${currencySymbol}${validAmt.toLocaleString()}. Need ${currencySymbol}${(validAmt - walletBalance).toLocaleString()} more in wallet.`);
                                    }
                                  }}
                                  disabled={isProcessingPay}
                                  className={`py-1.5 px-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer flex flex-col items-center justify-center relative active:scale-95 ${
                                    isSelected
                                      ? isDark
                                        ? 'bg-orange-950/40 border-[#FF6B00] text-white ring-1 ring-[#FF6B00]/50 shadow-2xs'
                                        : 'bg-orange-50 border-[#FF6B00] text-[#FF6B00] ring-1 ring-[#FF6B00]/40 shadow-2xs'
                                      : isClearAll
                                        ? isDark
                                          ? 'bg-neutral-800 border-orange-500/40 text-neutral-100 hover:border-[#FF6B00]'
                                          : 'bg-orange-50/60 border-orange-200 text-neutral-800 hover:border-[#FF6B00]'
                                        : isDark
                                          ? 'bg-neutral-800 border-neutral-700 text-neutral-200 hover:border-neutral-500'
                                          : 'bg-neutral-50 border-neutral-200 text-neutral-800 hover:border-neutral-300 hover:bg-neutral-100'
                                  }`}
                                >
                                  <span className={`text-[8px] uppercase tracking-wider font-semibold ${
                                    isSelected ? 'text-[#FF6B00]' : 'opacity-75'
                                  }`}>
                                    {isClearAll ? 'Clear All' : idx === 0 ? (isDailyFreq ? 'Daily' : 'Weekly') : '50% Balance'}
                                  </span>
                                  <span className="font-extrabold font-display text-[11px] mt-0.5">
                                    {currencySymbol}{validAmt.toLocaleString()}
                                  </span>
                                  {!canAfford && (
                                    <span className="text-[7.5px] text-amber-500 font-bold mt-0.2">
                                      +Top up
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Custom Installment Input */}
                        <div className="pt-0.5">
                          <label className={`block text-[9px] font-bold uppercase tracking-wider mb-1 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                            Installment Amount to Pay
                          </label>
                          <div className="flex gap-1.5">
                            <div className="relative flex-1">
                              <span className={`absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
                                {currencySymbol}
                              </span>
                              <input
                                type="number"
                                placeholder={`Amount (Max ${remainingBalance.toLocaleString()})`}
                                value={customPayAmount}
                                onChange={(e) => {
                                  setCustomPayAmount(e.target.value);
                                  setSelectedPreset(Number(e.target.value) || null);
                                }}
                                min={1000}
                                max={remainingBalance}
                                className={`w-full h-9 pl-7 pr-2.5 rounded-lg text-xs font-bold border transition-colors outline-none ${
                                  isDark
                                    ? 'bg-neutral-800 border-neutral-700 text-white placeholder:text-neutral-500 focus:border-[#FF6B00]'
                                    : 'bg-neutral-50 border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:border-[#FF6B00]'
                                }`}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const parsed = parseInt(customPayAmount, 10);
                                if (!parsed || isNaN(parsed) || parsed <= 0) {
                                  onShowToast?.('Please enter a valid installment amount.');
                                  return;
                                }
                                if (parsed > remainingBalance) {
                                  onShowToast?.(`Amount cannot exceed remaining balance of ${currencySymbol}${remainingBalance.toLocaleString()}`);
                                  return;
                                }
                                if (walletBalance < parsed) {
                                  onShowToast?.(`Insufficient wallet balance (${currencySymbol}${walletBalance.toLocaleString()}). Needed: ${currencySymbol}${parsed.toLocaleString()}`);
                                  onFundWallet?.(parsed - walletBalance);
                                  return;
                                }
                                handlePayInstallment(activePlan, parsed);
                              }}
                              disabled={isProcessingPay || !customPayAmount}
                              className={`h-9 px-3 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-2xs transition-all cursor-pointer ${
                                customPayAmount && !isProcessingPay
                                  ? 'bg-[#FF6B00] hover:bg-[#e05e00] text-white active:scale-95'
                                  : `${isDark ? 'bg-neutral-800 text-neutral-500' : 'bg-neutral-200 text-neutral-400'} cursor-not-allowed`
                              }`}
                            >
                              <Sparkles className="w-3 h-3" />
                              Pay {customPayAmount ? `${currencySymbol}${parseInt(customPayAmount, 10).toLocaleString()}` : ''}
                            </button>
                          </div>
                        </div>

                        {/* Marketplaza Wallet Top Up Notice if Low Balance */}
                        {walletBalance < remainingBalance && onFundWallet && (
                          <div className={`p-2.5 rounded-lg border flex items-center justify-between text-xs ${
                            isDark ? 'bg-orange-950/20 border-orange-900/40 text-neutral-300' : 'bg-orange-50 border-orange-200 text-neutral-800'
                          }`}>
                            <div className="flex items-center gap-1.5">
                              <Wallet className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                              <div>
                                <span className="font-bold text-[10px] text-[#FF6B00] block leading-tight">
                                  Top Up Marketplaza Wallet
                                </span>
                                <span className={`text-[9px] block ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                                  Available: {currencySymbol}{walletBalance.toLocaleString()}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onFundWallet(Math.max(0, remainingBalance - walletBalance))}
                              className="text-[9.5px] font-bold bg-[#FF6B00] hover:bg-[#e05e00] text-white px-2.5 py-1 rounded-lg shadow-2xs transition-all cursor-pointer"
                            >
                              Fund Wallet
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                  </div>
                );
              })()}

            </div>
          )}

        </div>
      </motion.div>

      {/* 4-Digit Wallet PIN Modal for PSS Installment Payments */}
      <TransactionPinModal
        isOpen={showPinModal}
        onClose={() => {
          setShowPinModal(false);
          setPendingInstallment(null);
        }}
        onSuccess={() => {
          setShowPinModal(false);
          executeVerifiedInstallment();
        }}
        title="Authorize Installment Payment"
        amount={pendingInstallment?.amount || 0}
        currencySymbol={currencySymbol}
        description={activePlan ? `${activePlan.productName || 'PSS Product'} • Installment Payment` : 'Marketplaza PSS Installment'}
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

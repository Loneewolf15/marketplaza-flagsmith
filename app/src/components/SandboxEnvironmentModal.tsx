import { useState, useEffect } from 'react';
import { 
  Sparkles, RefreshCw, X, Globe, DollarSign, 
  Trash2, ShieldCheck, CheckCircle2, UserCheck, 
  Calendar, Layers, Truck, AlertTriangle,
  Wallet, Scale, Users, ArrowDownLeft, Check,
  CreditCard, ArrowRight, Clock, AlertCircle, Building2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { WalletService } from '../services/walletService';
import { Order } from '../types';

interface SandboxEnvironmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  currencySymbol: string;
  onSelectCurrency: (symbol: string) => void;
  isPayday?: boolean;
  onTogglePayday?: () => void;
  onSimulateCommission: () => void;
  emptyStatesActive: boolean;
  onToggleEmptyStates: () => void;
  onTriggerSuccess: (type: 'order' | 'published' | 'account' | null) => void;
  onBypassLogin: () => void;
  deliveryRole?: 'none' | 'pending' | 'approved' | 'rejected';
  onAdminApproveDelivery?: (status: 'approved' | 'rejected') => void;
  onResetSandbox: () => void;
  // Transferred Simulator Presets & Tools
  user?: any;
  orders?: Order[];
  onUpdateOrderStatus?: (orderId: string, status: Order['status'], details?: any) => void;
  onSimulateReferredSignup?: (referrerId: string) => void;
  onDepositFunds?: (amount: number, description: string) => void;
  onShowToast?: (msg: string) => void;
  onWalletStatusChanged?: () => void;
}

export function SandboxEnvironmentModal({
  isOpen,
  onClose,
  currencySymbol,
  onSelectCurrency,
  isPayday = false,
  onTogglePayday,
  onSimulateCommission,
  emptyStatesActive,
  onToggleEmptyStates,
  onTriggerSuccess,
  onBypassLogin,
  deliveryRole = 'none',
  onAdminApproveDelivery,
  onResetSandbox,
  user,
  orders = [],
  onUpdateOrderStatus,
  onSimulateReferredSignup,
  onDepositFunds,
  onShowToast,
  onWalletStatusChanged
}: SandboxEnvironmentModalProps) {
  const userId = user?.id || 'current_user';
  const userName = user?.name || 'Sandbox Merchant';
  const userEmail = user?.email || 'sandbox@marketplaza.app';
  
  const [walletStatus, setWalletStatus] = useState<string>('CHECKING');
  const [isProcessingWallet, setIsProcessingWallet] = useState(false);
  const [depositAmountInput, setDepositAmountInput] = useState('5000');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const checkWallet = async () => {
    try {
      const w = await WalletService.getWalletStatus(userId);
      setWalletStatus(w ? w.status : 'NOT_CREATED');
    } catch {
      setWalletStatus('NOT_CREATED');
    }
  };

  useEffect(() => {
    if (isOpen) {
      checkWallet();
    }
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const handleApplyWalletPreset = async (preset: 'success' | 'mismatch' | 'pending') => {
    setIsProcessingWallet(true);
    setFeedbackMsg(null);
    try {
      let bvn = '22345678901';
      let nin = '12345678901';
      if (preset === 'mismatch') {
        bvn = '22345678999';
        nin = '12345678999';
      } else if (preset === 'pending') {
        bvn = '22345678888';
        nin = '12345678888';
      }
      
      const res = await WalletService.activateWallet({
        userId,
        userName,
        userEmail,
        bvn,
        nin,
        consentGiven: true
      });

      setWalletStatus(res.status);
      onWalletStatusChanged?.();
      const msg = preset === 'success' 
        ? 'Wallet provisioned with Providus Bank account!' 
        : preset === 'mismatch' 
          ? 'Simulated KYC Mismatch error triggered.'
          : 'Simulated KYC compliance review pending.';
      setFeedbackMsg(msg);
      if (onShowToast) onShowToast(msg);
    } catch (err: any) {
      setFeedbackMsg(`Error: ${err.message || 'Operation failed'}`);
    } finally {
      setIsProcessingWallet(false);
    }
  };

  const handleResetWallet = async () => {
    setIsProcessingWallet(true);
    try {
      await WalletService.resetWallet(userId);
      setWalletStatus('NOT_CREATED');
      onWalletStatusChanged?.();
      const msg = 'Wallet reset to first-time state. Opening Wallet tab will guide onboarding.';
      setFeedbackMsg(msg);
      if (onShowToast) onShowToast(msg);
    } catch (err: any) {
      setFeedbackMsg(`Error: ${err.message || 'Failed to reset wallet'}`);
    } finally {
      setIsProcessingWallet(false);
    }
  };

  const handleSimulateInboundDeposit = (amount: number) => {
    if (onDepositFunds) {
      onDepositFunds(amount, 'Sandbox Direct Bank Transfer (Providus Bank NIBSS)');
      const msg = `Credited ${currencySymbol}${amount.toLocaleString()} to wallet!`;
      setFeedbackMsg(msg);
      if (onShowToast) onShowToast(msg);
    }
  };

  const disputedOrder = orders.find(o => o.status === 'disputed') || null;
  const recentOrder = orders.length > 0 ? orders[0] : null;

  const handleResolveDispute = (resolution: 'keep_product' | 'refund') => {
    const targetOrder = disputedOrder || recentOrder;
    if (!targetOrder || !onUpdateOrderStatus) {
      if (onShowToast) onShowToast('No order available to resolve escrow dispute.');
      return;
    }
    onUpdateOrderStatus(targetOrder.id, 'dispute_resolved', { disputeResolution: resolution });
    const msg = resolution === 'keep_product'
      ? `Escrow dispute resolved for #${targetOrder.id}: Funds released to seller.`
      : `Escrow dispute resolved for #${targetOrder.id}: Full refund issued to buyer.`;
    setFeedbackMsg(msg);
    if (onShowToast) onShowToast(msg);
  };

  const handleSimulateDispute = () => {
    if (!recentOrder || !onUpdateOrderStatus) {
      if (onShowToast) onShowToast('No order found to place into dispute.');
      return;
    }
    onUpdateOrderStatus(recentOrder.id, 'disputed', {
      disputeReason: 'Item damaged during dispatch',
      disputeDescription: 'Buyer requested escrow dispute mediation. Funds frozen.'
    });
    const msg = `Dispute opened on Order #${recentOrder.id}. Payment frozen in escrow.`;
    setFeedbackMsg(msg);
    if (onShowToast) onShowToast(msg);
  };

  const handleSimulateReferral = () => {
    const refId = user?.marketplazaId || 'MP-52901-WA';
    if (onSimulateReferredSignup) {
      onSimulateReferredSignup(refId);
      const msg = `Simulated referral registration with code ${refId}`;
      setFeedbackMsg(msg);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="bg-neutral-900 border border-neutral-800 text-white rounded-3xl w-full max-w-2xl p-6 sm:p-8 shadow-2xl space-y-6 font-sans my-8"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-neutral-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#FF6B00]/15 border border-[#FF6B00]/30 flex items-center justify-center text-[#FF6B00] shadow-inner">
                <Sparkles className="w-6 h-6 fill-[#FF6B00]/40" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black tracking-tight text-white">SANDBOX ENVIRONMENT</h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-[#FF6B00]/20 text-[#FF6B00] border border-[#FF6B00]/30">
                    Simulator Lab
                  </span>
                </div>
                <p className="text-xs text-neutral-400 mt-0.5">
                  Isolated simulation lab for wallet provisioning, escrow disputes, banking deposits, and network events.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              title="Close Sandbox Environment"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {feedbackMsg && (
            <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-xl flex items-center justify-between text-xs text-amber-400 animate-fadeIn">
              <div className="flex items-center gap-2 truncate">
                <Sparkles className="w-4 h-4 text-[#FF6B00] shrink-0" />
                <span className="truncate">{feedbackMsg}</span>
              </div>
              <button 
                onClick={() => setFeedbackMsg(null)}
                className="text-neutral-500 hover:text-white text-[10px] px-1.5 py-0.5 rounded cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-1">
            
            {/* 1. WALLET & KYC ACTIVATION LAB (PRESETS & BANK ALLOCATION) */}
            <div className="bg-neutral-950/80 border border-orange-500/30 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-orange-400 uppercase tracking-wider">
                  <Wallet className="w-4 h-4 text-orange-400" />
                  <span>Wallet &amp; Partner Bank Account Simulator</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-neutral-400 font-mono">Current Status:</span>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                    walletStatus === 'ACTIVE' 
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                      : walletStatus === 'KYC_PENDING'
                        ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        : walletStatus === 'KYC_FAILED'
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                          : 'bg-neutral-800 text-neutral-400 border border-neutral-700'
                  }`}>
                    {walletStatus}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-neutral-400">
                Execute automated BVN/NIN verification presets, Providus Bank NUBAN allocation, or reset wallet to test first-time onboarding.
              </p>

              {/* Wallet Presets Grid */}
              <div className="space-y-2">
                <div className="text-[10px] font-mono uppercase text-neutral-400 font-bold">
                  Identity Verification (KYC) Presets:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    disabled={isProcessingWallet}
                    onClick={() => handleApplyWalletPreset('success')}
                    className="p-2.5 rounded-xl text-left bg-neutral-900 hover:bg-emerald-950/30 border border-emerald-500/30 text-neutral-200 hover:border-emerald-500/70 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" />
                        Valid Preset
                      </span>
                      <span className="text-[9px] font-mono text-emerald-500 bg-emerald-500/10 px-1.5 py-0.2 rounded">Success</span>
                    </div>
                    <p className="text-[10px] text-neutral-400 mt-1 leading-snug">
                      BVN 22345678901 • Provisions active Providus NUBAN.
                    </p>
                  </button>

                  <button
                    disabled={isProcessingWallet}
                    onClick={() => handleApplyWalletPreset('mismatch')}
                    className="p-2.5 rounded-xl text-left bg-neutral-900 hover:bg-rose-950/30 border border-rose-500/30 text-neutral-200 hover:border-rose-500/70 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-rose-400 flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Mismatch
                      </span>
                      <span className="text-[9px] font-mono text-rose-500 bg-rose-500/10 px-1.5 py-0.2 rounded">Failure</span>
                    </div>
                    <p className="text-[10px] text-neutral-400 mt-1 leading-snug">
                      BVN 22345678999 • Simulates registry mismatch error.
                    </p>
                  </button>

                  <button
                    disabled={isProcessingWallet}
                    onClick={() => handleApplyWalletPreset('pending')}
                    className="p-2.5 rounded-xl text-left bg-neutral-900 hover:bg-amber-950/30 border border-amber-500/30 text-neutral-200 hover:border-amber-500/70 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-amber-400 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        Compliance
                      </span>
                      <span className="text-[9px] font-mono text-amber-500 bg-amber-500/10 px-1.5 py-0.2 rounded">Pending</span>
                    </div>
                    <p className="text-[10px] text-neutral-400 mt-1 leading-snug">
                      BVN 22345678888 • Simulates manual compliance review.
                    </p>
                  </button>
                </div>
              </div>

              {/* Reset to First-Time State */}
              <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-neutral-300 block">First-Time Onboarding State</span>
                  <span className="text-[10px] text-neutral-500 block">Delete existing wallet record to re-experience initial activation screen.</span>
                </div>
                <button
                  type="button"
                  disabled={isProcessingWallet}
                  onClick={handleResetWallet}
                  className="px-3 py-1.5 rounded-xl border border-neutral-700 bg-neutral-900 hover:bg-red-500/20 hover:border-red-500/40 text-neutral-300 hover:text-red-400 text-xs font-bold transition-all cursor-pointer shrink-0"
                >
                  Reset Wallet State
                </button>
              </div>

              {/* Inbound Direct Bank Transfer Simulator */}
              <div className="pt-3 border-t border-neutral-800/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-300">
                    <Building2 className="w-3.5 h-3.5 text-orange-400" />
                    <span>Simulate Inbound Commercial Bank Transfer</span>
                  </div>
                  <span className="text-[10px] font-mono text-neutral-500">NIBSS Instant Payment</span>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[1000, 5000, 20000, 50000].map(amt => (
                    <button
                      key={amt}
                      onClick={() => handleSimulateInboundDeposit(amt)}
                      className="py-1.5 px-2 bg-neutral-900 hover:bg-orange-500/20 hover:border-orange-500/40 border border-neutral-800 rounded-lg text-xs font-bold text-neutral-200 transition-all cursor-pointer text-center"
                    >
                      +{currencySymbol}{amt.toLocaleString()}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={depositAmountInput}
                    onChange={(e) => setDepositAmountInput(e.target.value)}
                    placeholder="Custom amount"
                    className="flex-1 bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-orange-500"
                  />
                  <button
                    onClick={() => {
                      const val = Number(depositAmountInput);
                      if (val > 0) handleSimulateInboundDeposit(val);
                    }}
                    className="px-3 py-1.5 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-bold cursor-pointer transition-colors shadow-xs"
                  >
                    Credit Transfer
                  </button>
                </div>
              </div>
            </div>

            {/* 2. ESCROW DISPUTE & RESOLUTION SIMULATOR */}
            <div className="bg-neutral-950/80 border border-rose-500/30 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-400 uppercase tracking-wider">
                  <Scale className="w-4 h-4 text-rose-400" />
                  <span>Escrow &amp; Dispute Resolution Simulator</span>
                </div>
                {disputedOrder && (
                  <span className="text-[10px] font-mono text-rose-400 bg-rose-500/10 border border-rose-500/30 px-2 py-0.5 rounded-full">
                    Active Dispute: #{disputedOrder.id}
                  </span>
                )}
              </div>

              <p className="text-[11px] text-neutral-400">
                Simulate disputes on marketplace transactions and test escrow arbitration outcomes:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={() => handleResolveDispute('keep_product')}
                  className="p-3 bg-neutral-900 hover:bg-emerald-950/30 border border-emerald-500/30 hover:border-emerald-500/60 rounded-xl text-left cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                    <Check className="w-3.5 h-3.5" />
                    Resolve: Keep Product
                  </div>
                  <p className="text-[10px] text-neutral-400 mt-1">
                    Buyer keeps item. Escrow payment released to seller's wallet.
                  </p>
                </button>

                <button
                  onClick={() => handleResolveDispute('refund')}
                  className="p-3 bg-neutral-900 hover:bg-rose-950/30 border border-rose-500/30 hover:border-rose-500/60 rounded-xl text-left cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-400">
                    <RotateCcwIcon className="w-3.5 h-3.5" />
                    Resolve: Full Refund
                  </div>
                  <p className="text-[10px] text-neutral-400 mt-1">
                    Dispute resolved in buyer favor. 100% refund credited back to buyer.
                  </p>
                </button>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={handleSimulateDispute}
                  className="text-[10px] font-bold text-neutral-400 hover:text-amber-400 underline cursor-pointer"
                >
                  Simulate New Escrow Dispute on Recent Order
                </button>
              </div>
            </div>

            {/* 3. REFERRAL NETWORK SIMULATOR */}
            <div className="bg-neutral-950/80 border border-blue-500/30 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-400 uppercase tracking-wider">
                  <Users className="w-4 h-4 text-blue-400" />
                  <span>Referral Network &amp; Affiliate Simulator</span>
                </div>
                <span className="text-[10px] font-mono text-neutral-400">
                  Referral ID: {user?.marketplazaId || 'MP-52901-WA'}
                </span>
              </div>

              <p className="text-[11px] text-neutral-400">
                Simulate a new downline user joining the marketplace using your referral link, incrementing your network tree and triggering commission alerts.
              </p>

              <button
                onClick={handleSimulateReferral}
                className="w-full text-xs font-bold bg-neutral-900 hover:bg-blue-950/30 border border-blue-500/30 hover:border-blue-500/60 text-blue-300 py-3 px-4 rounded-xl active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
              >
                <Users className="w-4 h-4 text-blue-400" />
                Simulate New Referral Joining Via Link
              </button>
            </div>

            {/* 4. Operating Region & Currency Selection */}
            <div className="bg-neutral-950/80 border border-neutral-800/90 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-neutral-300 uppercase tracking-wider">
                  <Globe className="w-4 h-4 text-[#FF6B00]" />
                  <span>Platform Currency &amp; Region</span>
                </div>
                <span className="text-[10px] font-black text-[#FF6B00] bg-orange-950/70 border border-orange-800/50 px-2.5 py-0.5 rounded-full">
                  Active MVP: NGN Only
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { s: '₦', n: 'Nigeria (NG)', avail: true, desc: 'Active MVP Currency' },
                  { s: 'GH₵', n: 'Ghana (GH)', avail: false, desc: 'v2 Expansion' },
                  { s: 'KSh', n: 'Kenya (KE)', avail: false, desc: 'v2 Expansion' }
                ].map((c) => (
                  <button
                    key={c.s}
                    disabled={!c.avail}
                    onClick={() => c.avail && onSelectCurrency(c.s)}
                    className={`p-3 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center text-center ${
                      !c.avail
                        ? 'opacity-40 cursor-not-allowed bg-neutral-900/60 text-neutral-500 border border-neutral-800'
                        : currencySymbol === c.s
                          ? 'bg-[#FF6B00] text-white shadow-lg shadow-[#FF6B00]/25 cursor-pointer font-black'
                          : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800 border border-neutral-800 cursor-pointer'
                    }`}
                  >
                    <span className="text-base font-extrabold">{c.s}</span>
                    <span className="text-[10px] mt-0.5 font-bold">{c.n}</span>
                    <span className="text-[9px] opacity-70 mt-0.5">{c.desc}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Business Operations Simulation */}
            <div className="bg-neutral-950/80 border border-neutral-800/90 rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-300 uppercase tracking-wider">
                <DollarSign className="w-4 h-4 text-amber-400" />
                <span>Business &amp; Operations Simulations</span>
              </div>

              {/* Payday Switch */}
              {onTogglePayday && (
                <div className="flex items-center justify-between p-3.5 bg-neutral-900 rounded-xl border border-neutral-800">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 mt-0.5">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white flex items-center gap-2">
                        <span>Monthly Payday Simulator</span>
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                          isPayday 
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' 
                            : 'bg-neutral-800 text-neutral-400'
                        }`}>
                          {isPayday ? 'Active (Payday)' : 'Inactive'}
                        </span>
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        Toggles monthly commission payout claims and builder milestone bonus releases.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isPayday}
                    onClick={onTogglePayday}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      isPayday ? 'bg-emerald-500' : 'bg-neutral-700'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                        isPayday ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              )}

              {/* Simulation Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={onSimulateCommission}
                  className="w-full text-xs font-black bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-neutral-950 py-3 px-4 rounded-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-amber-500/20"
                >
                  <Sparkles className="w-4 h-4 fill-neutral-950" />
                  Simulate Earn Resell Commission
                </button>

                <button
                  onClick={onToggleEmptyStates}
                  className={`w-full text-xs font-bold py-3 px-4 rounded-xl active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2 border ${
                    emptyStatesActive
                      ? 'bg-red-500/20 border-red-500/50 text-red-300 hover:bg-red-500/30'
                      : 'bg-neutral-900 border-neutral-700 text-neutral-200 hover:bg-neutral-800'
                  }`}
                >
                  <Trash2 className="w-4 h-4 text-red-400" />
                  {emptyStatesActive ? 'Restore Demo Catalog' : 'Toggle Clean Empty States'}
                </button>
              </div>
            </div>

            {/* 6. Screen Previews & Success Overlays */}
            <div className="bg-neutral-950/80 border border-neutral-800/90 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-300 uppercase tracking-wider">
                <Layers className="w-4 h-4 text-blue-400" />
                <span>Review Success Screens &amp; Overlays</span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Trigger customer-facing confirmation screens instantly without executing real checkout or publishing steps.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  onClick={() => {
                    onTriggerSuccess('order');
                    onClose();
                  }}
                  className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Order Placed
                </button>

                <button
                  onClick={() => {
                    onTriggerSuccess('published');
                    onClose();
                  }}
                  className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Listing Published
                </button>

                <button
                  onClick={() => {
                    onTriggerSuccess('account');
                    onClose();
                  }}
                  className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Account Created
                </button>
              </div>
            </div>

            {/* 7. Delivery Partner Application Simulation */}
            {deliveryRole === 'pending' && (
              <div className="bg-neutral-950/80 border border-amber-500/30 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
                  <Truck className="w-4 h-4 text-amber-400" />
                  <span>Pending Delivery Applicant Review</span>
                </div>
                <p className="text-[11px] text-neutral-300">
                  A rider application is pending review. You can simulate administrator decision:
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => {
                      onAdminApproveDelivery?.('approved');
                      onClose();
                    }}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer text-center"
                  >
                    Approve Application
                  </button>
                  <button
                    onClick={() => {
                      onAdminApproveDelivery?.('rejected');
                      onClose();
                    }}
                    className="bg-red-600 hover:bg-red-500 text-white py-2.5 px-3 rounded-xl text-xs font-black transition-all cursor-pointer text-center"
                  >
                    Decline Application
                  </button>
                </div>
              </div>
            )}

            {/* 8. Authentication Lock & Factory State Reset */}
            <div className="bg-neutral-950/80 border border-neutral-800/90 rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-neutral-300 uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Authentication &amp; State Diagnostics</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={onBypassLogin}
                  className="w-full text-xs font-bold bg-neutral-900 hover:bg-neutral-800 text-white py-3 px-4 rounded-xl border border-neutral-700 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4 text-blue-400" />
                  Toggle Authentication Lock
                </button>

                <button
                  onClick={() => {
                    onResetSandbox();
                    onClose();
                  }}
                  className="w-full text-xs font-bold border border-red-500/40 text-red-400 hover:bg-red-500/10 py-3 px-4 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reset All Sandbox States
                </button>
              </div>
            </div>
          </div>

          {/* Footer note */}
          <div className="border-t border-neutral-800 pt-4 flex items-center justify-between text-[11px] text-neutral-500">
            <span>Marketplaza Prototype Sandbox • Isolated testing environment</span>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

function RotateCcwIcon(props: any) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="14" 
      height="14" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      {...props}
    >
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
      <path d="M3 3v5h5"/>
    </svg>
  );
}

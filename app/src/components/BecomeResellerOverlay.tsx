import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { X, Repeat, Wallet, PlusCircle, CheckCircle, Sparkles, Calendar, AlertCircle, ArrowLeft } from 'lucide-react';
import { Product } from '../types';
import { ProcessingOverlay } from './ProcessingOverlay';
import { TransactionPinModal } from './TransactionPinModal';

interface BecomeResellerOverlayProps {
  product: Product | null;
  walletBalance: number;
  onClose: () => void;
  onFundWallet: (amount: number) => void;
  onActivateReseller: () => Promise<boolean | { ok: boolean; message?: string } | void> | void;
  currencySymbol: string;
  onNavigateToWallet?: () => void;
  resellerFee?: number;
  /** Membership term length from the server (admin setting) */
  resellerTermMonths?: number;
  isWalletActive?: boolean;
  onActivateWallet?: () => void;
  isAlreadyReseller?: boolean;
}

export function BecomeResellerOverlay({
  product,
  walletBalance,
  onClose,
  onFundWallet,
  onActivateReseller,
  currencySymbol,
  onNavigateToWallet,
  resellerFee = 10000,
  resellerTermMonths = 3,
  isWalletActive = true,
  onActivateWallet,
  isAlreadyReseller = false
}: BecomeResellerOverlayProps) {
  const activationFee = resellerFee;
  const termLabel = resellerTermMonths === 1 ? 'month' : `${resellerTermMonths} months`;
  const isBalanceSufficient = walletBalance >= activationFee;
  const neededAmount = activationFee - walletBalance;
  const [fundingAmount, setFundingAmount] = useState(neededAmount);
  const [success, setSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [pendingActionType, setPendingActionType] = useState<'direct' | 'fund'>('direct');
  const [showPinModal, setShowPinModal] = useState(false);
  const [activationError, setActivationError] = useState<string | null>(null);
  const isExecutingRef = useRef(false);

  const handleFundAndActivate = (e: React.FormEvent) => {
    e.preventDefault();
    onClose();
    onNavigateToWallet?.();
  };

  const handleDirectActivate = () => {
    if (activationFee === 0) {
      executeActivation();
      return;
    }
    setPendingActionType('direct');
    setShowPrompt(true);
  };

  const executeActivation = async () => {
    if (isExecutingRef.current) return;
    isExecutingRef.current = true;
    setActivationError(null);
    setIsProcessing(true);
    try {
      if (pendingActionType === 'fund') {
        await Promise.resolve(onFundWallet(fundingAmount));
      }
      const activated = await onActivateReseller();
      const ok = typeof activated === 'object' && activated !== null ? activated.ok : activated !== false;
      if (ok) {
        setSuccess(true);
      } else {
        const msg = typeof activated === 'object' && activated !== null && activated.message
          ? activated.message
          : 'Unable to activate Reseller Hub. Please check your wallet balance and try again.';
        setActivationError(msg);
      }
    } catch (err: any) {
      setActivationError(err?.message || 'Reseller activation failed. Please try again.');
    } finally {
      setIsProcessing(false);
      isExecutingRef.current = false;
    }
  };

  const handleConfirmAndExecute = () => {
    setShowPrompt(false);
    setShowPinModal(true);
  };

  return (
    <div className="fixed inset-0 bg-[#F6F7F9] z-[80] overflow-y-auto text-black select-none">
      {/* Sticky Full-Page Header */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-700 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center">
              <Repeat className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-black tracking-tight text-neutral-900">Resell &amp; Earn</h2>
              <p className="text-[10.5px] text-neutral-500">Zero-capital affiliate &amp; social commerce program</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 bg-neutral-100 hover:bg-neutral-200 rounded-full flex items-center justify-center text-black font-bold cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-6 sm:py-10">
      <motion.div
        initial={{ scale: 0.98, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-3xl border border-neutral-200 shadow-sm w-full p-5 sm:p-6 space-y-4 relative"
      >

        {isAlreadyReseller && !success ? (
          <div className="text-center space-y-4 py-2">
            <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600">
              <CheckCircle className="w-8 h-8 stroke-[2.5]" />
            </div>

            <div className="space-y-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-mono">
                Reseller Network Active
              </span>
              <h3 className="font-display font-black text-lg text-black">Reseller Hub Active</h3>
              <p className="text-xs text-neutral-600 leading-relaxed px-2 font-medium">
                Your reseller membership is active. You can renew in the last 7 days of your {termLabel} term.
              </p>
            </div>

            <div className="bg-neutral-50 rounded-2xl p-4 space-y-2.5 border border-neutral-100 text-left text-xs">
              <div className="flex items-center justify-between text-neutral-600">
                <span>Status:</span>
                <span className="font-extrabold text-emerald-600">Active</span>
              </div>
              <div className="flex items-center justify-between text-neutral-600">
                <span>Commission Rate:</span>
                <span className="font-black text-[#FF6B00]">Up to 20% on Verified Sales</span>
              </div>
              <div className="flex items-center justify-between text-neutral-600">
                <span>Affiliate Links:</span>
                <span className="font-bold text-neutral-800">Enabled across all products</span>
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="w-full bg-[#FF6B00] hover:bg-[#E05E00] text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md"
              >
                <span>Open Reseller Catalog & Share</span>
              </button>
            </div>
          </div>
        ) : !success ? (
          showPrompt ? (
            <div className="text-center space-y-4 py-1">
              <div className="w-12 h-12 bg-gradient-to-tr from-[#FF6B00] to-amber-500 rounded-2xl flex items-center justify-center mx-auto text-white shadow-md">
                <Sparkles className="w-6 h-6 fill-white" />
              </div>
              
              <div className="space-y-1.5">
                <h3 className="font-display font-black text-lg text-black">Activate Reseller Membership</h3>
                <div className="p-4 bg-gradient-to-br from-orange-50/90 to-amber-50/60 border border-orange-200/80 rounded-2xl text-left space-y-2">
                  <div className="flex items-center gap-1.5 text-neutral-900 font-extrabold text-xs">
                    <CheckCircle className="w-4 h-4 text-[#FF6B00] shrink-0" />
                    <span>{resellerTermMonths === 1 ? 'Monthly' : `${resellerTermMonths}-Month`} Membership</span>
                  </div>
                  <p className="text-xs text-neutral-700 font-medium leading-relaxed">
                    You are activating <strong>Reseller status</strong> for {termLabel}. Renew from your profile before it ends to keep your reseller catalog and referral links active.
                  </p>
                  <div className="pt-1 border-t border-orange-200/60 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-700">
                      <CheckCircle className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                      <span>Valid for {termLabel}, renew anytime in the last 7 days</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-700">
                      <CheckCircle className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                      <span>Earn unlimited commission on shared product links</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-neutral-50 rounded-2xl p-3.5 space-y-2 border border-neutral-100 text-xs text-left">
                <div className="flex justify-between items-center text-neutral-600">
                  <span>Membership Plan:</span>
                  <span className="font-bold text-black">Marketplaza Reseller</span>
                </div>
                <div className="flex justify-between items-center text-neutral-600">
                  <span>Subscription Fee:</span>
                  <span className="font-black text-[#FF6B00] text-sm">{currencySymbol}{activationFee.toLocaleString()} / {termLabel}</span>
                </div>
                <div className="flex justify-between items-center text-neutral-600">
                  <span>Billing Schedule:</span>
                  <span className="font-bold text-neutral-800">Every {termLabel}, renewed by you</span>
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowPrompt(false)}
                  className="flex-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 py-3 rounded-xl font-bold text-xs transition-all active:scale-95 cursor-pointer"
                >
                  Go Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAndExecute}
                  className="flex-[2] bg-[#FF6B00] hover:bg-[#E05E00] text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md"
                >
                  <Sparkles className="w-4 h-4 fill-white" />
                  <span>Confirm & Subscribe</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="text-center space-y-1.5">
                <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto text-[#FF6B00]">
                  <Repeat className="w-6 h-6 stroke-[2.5]" />
                </div>
                <h3 className="font-display font-black text-lg text-black">Reseller Hub — Activation</h3>
                <p className="text-[11px] text-neutral-500 leading-relaxed px-2">
                  Join our Reseller network to list, share, and earn commissions on every verified sale.
                </p>
              </div>

              {/* Benefits list */}
              <div className="bg-neutral-50 rounded-xl p-3.5 space-y-2 border border-neutral-100 text-left">
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                  <span className="text-xs font-bold text-neutral-700">Access Hot Selling Products</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                  <span className="text-xs font-bold text-neutral-700">Resell Products</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                  <span className="text-xs font-bold text-neutral-700">Earn Commissions</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                  <span className="text-xs font-bold text-neutral-700">We Handle Product Sourcing</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-3.5 h-3.5 text-[#FF6B00] shrink-0 mt-0.5" />
                  <span className="text-xs font-bold text-neutral-700">We Handle Deliveries</span>
                </div>
              </div>

              {/* Price and Balance details */}
              <div className="border-t border-neutral-100 pt-3.5 flex justify-between items-center">
                <div>
                  <span className="text-[10px] text-neutral-400 block font-bold uppercase">Activation Fee</span>
                  <span className="text-base font-black text-black font-display">{currencySymbol}{activationFee.toLocaleString()}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-neutral-400 block font-bold uppercase">Wallet Balance</span>
                  <span className={`text-sm font-extrabold font-display ${isBalanceSufficient ? 'text-green-600' : 'text-red-500'}`}>
                    {currencySymbol}{walletBalance.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Action flow */}
              {activationError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2 text-left">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <span>{activationError}</span>
                </div>
              )}

              {!isWalletActive ? (
                <div className="space-y-2 pt-1">
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Wallet activation required (BVN/NIN verification) before paying reseller subscription.</span>
                  </div>
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex-1 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 py-3 rounded-xl font-bold text-xs transition-all active:scale-95 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onActivateWallet?.();
                      }}
                      className="flex-[2] bg-[#FF6B00] hover:bg-[#E05E00] text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 fill-white" />
                      <span>Create your Marketplaza Wallet →</span>
                    </button>
                  </div>
                </div>
              ) : isBalanceSufficient ? (
                <div className="flex gap-2.5 pt-1">
                  <button
                    onClick={onClose}
                    disabled={isProcessing}
                    className="flex-1 bg-neutral-100 hover:bg-neutral-200 disabled:opacity-50 text-neutral-700 py-3 rounded-xl font-bold text-xs transition-all active:scale-95 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDirectActivate}
                    disabled={isProcessing}
                    className="flex-[2] bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-50 text-white py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 fill-white" />
                    {isProcessing ? 'Processing...' : 'Activate Reseller'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleFundAndActivate} className="space-y-3 pt-1">
                  <div className="text-left py-0.5">
                    <span className="text-[10px] text-red-600 font-bold block">Insufficient Wallet Balance</span>
                    <p className="text-[9px] text-red-500 mt-0.5">You need to fund an additional {currencySymbol}{neededAmount.toLocaleString()} to activate this role.</p>
                  </div>
                  
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-2.5 text-xs text-neutral-400 font-bold">{currencySymbol}</span>
                      <input 
                        type="number"
                        value={fundingAmount}
                        onChange={(e) => setFundingAmount(Math.max(neededAmount, Number(e.target.value)))}
                        className="w-full pl-7 pr-3 h-10 bg-neutral-100 text-xs rounded-xl focus:outline-none font-bold text-black border border-neutral-200"
                        min={neededAmount}
                        required
                        disabled={isProcessing}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="bg-[#FF6B00] hover:bg-[#E05E00] disabled:opacity-50 text-white px-4 h-10 rounded-xl font-bold text-xs shrink-0 cursor-pointer active:scale-95 transition-all"
                    >
                      {isProcessing ? 'Processing...' : 'Fund & Activate'}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isProcessing}
                    className="w-full bg-neutral-100 hover:bg-neutral-200 disabled:opacity-50 text-neutral-700 py-2.5 rounded-xl font-bold text-xs transition-all active:scale-95 cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              )}
            </>
          )
        ) : (
          <div className="text-center py-6 space-y-4">
            <div className="relative w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto text-green-500 animate-bounce">
              <CheckCircle className="w-10 h-10 stroke-[2.5]" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display font-black text-lg text-black">Congratulations!</h3>
              <p className="text-xs text-neutral-500 leading-relaxed px-4">
                You are now a registered <strong>Marketplaza Reseller</strong>! Share links, recommend products, and start earning.
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-full bg-black text-white py-3 rounded-xl font-bold text-xs cursor-pointer hover:bg-neutral-900 transition-all active:scale-95"
            >
              Start Reselling
            </button>
          </div>
        )}
      </motion.div>
      </div>

      <ProcessingOverlay 
        isOpen={isProcessing}
        title="Processing Reseller Activation"
        subtitle="Provisioning reseller account and configuring affiliate earnings structure..."
        status="processing"
      />

      <TransactionPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => {
          setShowPinModal(false);
          executeActivation();
        }}
        title="Authorize Reseller Fee"
        amount={activationFee}
        currencySymbol={currencySymbol}
        description="Marketplaza Reseller Membership"
      />
    </div>
  );
}

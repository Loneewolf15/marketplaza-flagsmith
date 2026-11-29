import React, { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { X, Building2, Check, Sparkles, ArrowRight, ArrowLeft, Layers, ShieldCheck, CheckCircle } from 'lucide-react';
import { ProcessingOverlay } from './ProcessingOverlay';
import { TransactionPinModal } from './TransactionPinModal';
import { formatPrice } from '../utils/currency';

interface BecomeBuilderOverlayProps {
  walletBalance: number;
  onClose: () => void;
  onFundWallet: (amount: number) => void;
  onActivateBuilder: (category?: string) => void;
  currencySymbol: string;
  pendingBuilderEarnings?: number;
  theme?: 'light' | 'dark';
  onNavigateToWallet?: () => void;
  partnerActivationFee?: number;
  isWalletActive?: boolean;
  onActivateWallet?: () => void;
}

const MARKETPLAZA_CATEGORIES = [
  'Fashion',
  'Fabrics & Textiles',
  'Fashion Accessories',
  'Phones & Tablets',
  'Electronics & Appliances',
  'Phone & Tech Accessories',
  'Generators, Solar & Power',
  'Groceries & Foodstuffs',
  'Fresh Produce & Meat',
  'Beauty, Hair & Skincare',
  'Health & Wellness',
  'Home, Kitchen & Dining',
  'Furniture & Interior Decor',
  'Tools & Electrical Hardware',
  'Building Materials',
  'Auto Parts & Accessories',
  'Baby, Kids & Toys',
  'Stationery, Books & Office',
  'Sports, Fitness & Outdoor',
  'General Merchandise & Packaging'
];

export function BecomeBuilderOverlay({
  walletBalance,
  onClose,
  onFundWallet,
  onActivateBuilder,
  currencySymbol,
  pendingBuilderEarnings = 0,
  theme = 'light',
  onNavigateToWallet,
  partnerActivationFee = 15000,
  isWalletActive = true,
  onActivateWallet
}: BecomeBuilderOverlayProps) {
  const activationFee = partnerActivationFee;
  const isBalanceSufficient = walletBalance >= activationFee;
  const neededAmount = Math.max(0, activationFee - walletBalance);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedCategory, setSelectedCategory] = useState<string>('Fashion');
  const [fundingAmount, setFundingAmount] = useState(neededAmount);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const isActivatingRef = useRef(false);

  const handleFundAndActivate = (e: React.FormEvent) => {
    e.preventDefault();
    onClose();
    onNavigateToWallet?.();
  };

  const executeActivation = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setStep(4);
    }, 1500);
  };

  const handleDirectActivate = () => {
    setShowPinModal(true);
  };

  const handleCompleteActivation = () => {
    if (isActivatingRef.current) return;
    isActivatingRef.current = true;
    onActivateBuilder(selectedCategory);
  };

  return (
    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 text-black select-none overflow-y-auto">
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`rounded-[24px] sm:rounded-[28px] max-w-sm w-full p-4 sm:p-5 space-y-4 my-auto relative overflow-y-auto max-h-[90vh] transition-colors ${
          theme === 'dark' ? 'bg-[#161618] text-white border border-neutral-800' : 'bg-white text-black shadow-xl'
        }`}
      >
        {/* Header Close & Back buttons */}
        <div className="flex items-center justify-between">
          {step > 1 && step < 4 ? (
            <button
              onClick={() => setStep((step - 1) as any)}
              className={`p-1.5 rounded-full flex items-center justify-center cursor-pointer text-xs font-bold transition-colors ${
                theme === 'dark' ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <div />
          )}

          <button 
            onClick={onClose}
            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold cursor-pointer transition-colors ml-auto ${
              theme === 'dark' ? 'bg-neutral-800 hover:bg-neutral-700 text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-black'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* STEP 1: ONBOARDING INTRO */}
        {step === 1 && (
          <div className="space-y-4 text-left">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-orange-500/10 rounded-2xl flex items-center justify-center mx-auto text-orange-500">
                <Building2 className="w-6 h-6 stroke-[2.5]" />
              </div>
              <h3 className="font-display font-black text-xl tracking-tight">
                Become a Marketplaza Partner
              </h3>
              <p className={`text-xs leading-relaxed px-1 font-medium ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`}>
                Build your business, choose your business category and earn from the businesses you help onboard.
              </p>
            </div>

            {/* Simple concept cards */}
            <div className="space-y-2">
              <div className={`p-3 rounded-2xl border flex items-center gap-3 ${
                theme === 'dark' ? 'bg-[#1f1f23] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
              }`}>
                <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold text-xs shrink-0">
                  1
                </div>
                <div>
                  <h4 className="text-xs font-extrabold">Choose Your Category Focus</h4>
                  <p className="text-[10px] text-neutral-400 font-medium">Select a primary business category to build your network around.</p>
                </div>
              </div>

              <div className={`p-3 rounded-2xl border flex items-center gap-3 ${
                theme === 'dark' ? 'bg-[#1f1f23] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
              }`}>
                <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold text-xs shrink-0">
                  2
                </div>
                <div>
                  <h4 className="text-xs font-extrabold">Onboard & Support Sellers</h4>
                  <p className="text-[10px] text-neutral-400 font-medium">Connect merchants and active businesses to Marketplaza.</p>
                </div>
              </div>

              <div className={`p-3 rounded-2xl border flex items-center gap-3 ${
                theme === 'dark' ? 'bg-[#1f1f23] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
              }`}>
                <div className="w-8 h-8 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold text-xs shrink-0">
                  3
                </div>
                <div>
                  <h4 className="text-xs font-extrabold">Earn Seller Commissions</h4>
                  <p className="text-[10px] text-neutral-400 font-medium">Receive continuous commissions on all sales completed by your network.</p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-extrabold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-md mt-2"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 2: CHOOSE CATEGORY */}
        {step === 2 && (
          <div className="space-y-4 text-left">
            <div className="text-center space-y-1.5">
              <h3 className="font-display font-black text-lg tracking-tight">
                Choose Your Business Category
              </h3>
              <p className={`text-xs leading-relaxed px-1 font-medium ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`}>
                Choose the category you want to build your Marketplaza network around.
              </p>
            </div>

            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {MARKETPLAZA_CATEGORIES.map(category => {
                const isSelected = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`w-full p-3 rounded-2xl border text-left text-xs font-extrabold transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-orange-500 text-white border-orange-500 shadow-sm'
                        : theme === 'dark'
                        ? 'bg-[#1f1f23] text-neutral-200 border-neutral-800 hover:bg-neutral-800'
                        : 'bg-neutral-50 text-neutral-800 border-neutral-200 hover:bg-neutral-100'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Layers className={`w-4 h-4 ${isSelected ? 'text-white' : 'text-orange-500'}`} />
                      {category}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setStep(3)}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white font-extrabold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-md"
            >
              <span>Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* STEP 3: CONFIRM ACTIVATION */}
        {step === 3 && (
          <div className="space-y-4 text-left">
            <div className="text-center space-y-1.5">
              <h3 className="font-display font-black text-lg tracking-tight">
                Are you ready to start building your business?
              </h3>
              <p className={`text-xs leading-relaxed px-1 font-medium ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`}>
                Activate your Partner account and start building your Marketplaza network.
              </p>
            </div>

            {/* Selected Category Summary */}
            <div className={`p-3.5 rounded-2xl border flex items-center justify-between ${
              theme === 'dark' ? 'bg-[#1f1f23] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
            }`}>
              <div>
                <span className="text-[10px] font-extrabold text-neutral-400 uppercase tracking-wider block">Selected Category</span>
                <span className="text-sm font-black text-orange-500">{selectedCategory}</span>
              </div>
              <button
                onClick={() => setStep(2)}
                className="text-xs font-extrabold text-orange-500 hover:underline cursor-pointer"
              >
                Change
              </button>
            </div>

            {/* Fee & Wallet Summary */}
            <div className={`p-3.5 rounded-2xl border space-y-2.5 ${
              theme === 'dark' ? 'bg-[#1f1f23] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
            }`}>
              <div className="flex justify-between items-center">
                <span className="text-xs text-neutral-400 font-bold">Partner Activation</span>
                <span className="text-sm font-black font-display">{formatPrice(activationFee, currencySymbol)}</span>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-neutral-800/40">
                <span className="text-xs text-neutral-400 font-bold">Marketplaza Wallet</span>
                <span className={`text-xs font-black font-display ${isBalanceSufficient ? 'text-emerald-500' : 'text-red-500'}`}>
                  {formatPrice(walletBalance, currencySymbol)}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            {!isWalletActive ? (
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 text-xs font-semibold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>Marketplaza Wallet activation (BVN/NIN verification) is required before Partner activation.</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onActivateWallet?.();
                  }}
                  className="w-full bg-orange-500 hover:bg-orange-600 text-white font-extrabold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-md"
                >
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>Create your Marketplaza Wallet →</span>
                </button>
              </div>
            ) : isBalanceSufficient ? (
              <button
                type="button"
                onClick={handleDirectActivate}
                disabled={isProcessing}
                className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white font-extrabold py-3.5 rounded-2xl text-xs flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer shadow-md"
              >
                <Sparkles className="w-4 h-4 text-white" />
                <span>Proceed and Activate</span>
              </button>
            ) : (
              <form onSubmit={handleFundAndActivate} className="space-y-3">
                <div className="text-left py-0.5">
                  <span className="text-[10px] text-red-500 font-extrabold block uppercase tracking-wider">Insufficient Wallet Balance</span>
                  <p className="text-[10px] text-red-500 dark:text-red-400 mt-0.5 font-medium">
                    Your wallet balance is insufficient. Fund an additional <strong className="font-bold">{formatPrice(neededAmount, currencySymbol)}</strong> from your bank account to activate your Partner account.
                  </p>
                </div>
                
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-2.5 text-xs text-neutral-400 font-bold">{currencySymbol}</span>
                    <input 
                      type="number"
                      value={fundingAmount}
                      onChange={(e) => setFundingAmount(Math.max(neededAmount, Number(e.target.value)))}
                      className={`w-full pl-7 pr-3 h-10 text-xs rounded-xl focus:outline-none font-bold border ${
                        theme === 'dark' 
                          ? 'bg-neutral-900 border-neutral-700 text-white' 
                          : 'bg-neutral-100 border-neutral-200 text-black'
                      }`}
                      min={neededAmount}
                      required
                      disabled={isProcessing}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white px-4 h-10 rounded-xl font-black text-xs shrink-0 cursor-pointer active:scale-95 transition-all shadow-xs"
                  >
                    {isProcessing ? 'Funding...' : 'Fund & Activate'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {/* STEP 4: SUCCESS STATE */}
        {step === 4 && (
          <div className="text-center py-4 space-y-4">
            <div className="w-16 h-16 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto text-emerald-500">
              <CheckCircle className="w-10 h-10 stroke-[2.5]" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-display font-black text-xl tracking-tight">
                You're now a Marketplaza Partner
              </h3>
              <p className={`text-xs leading-relaxed px-2 font-medium ${theme === 'dark' ? 'text-neutral-400' : 'text-neutral-600'}`}>
                Your Partner account is active. Start building your network.
              </p>
            </div>

            <div className={`p-3 rounded-2xl border text-center ${
              theme === 'dark' ? 'bg-[#1f1f23] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
            }`}>
              <span className="text-[10px] text-neutral-400 uppercase font-bold block">Business Category</span>
              <span className="text-sm font-black text-orange-500">{selectedCategory}</span>
            </div>

            <button
              onClick={handleCompleteActivation}
              className="w-full bg-orange-500 hover:bg-orange-600 text-white py-3.5 rounded-2xl font-extrabold text-xs cursor-pointer transition-all active:scale-95 flex items-center justify-center gap-2 shadow-md"
            >
              <span>Go to Partner Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </motion.div>

      <ProcessingOverlay 
        isOpen={isProcessing}
        title="Activating Partner..."
        subtitle="Processing activation fee debit & setting up your Partner account..."
        status="processing"
      />

      <TransactionPinModal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        onSuccess={() => {
          setShowPinModal(false);
          executeActivation();
        }}
        title="Authorize Partner Activation"
        amount={activationFee}
        currencySymbol={currencySymbol}
        description={`Marketplaza Partner (${selectedCategory})`}
        theme={theme}
      />
    </div>
  );
}

import { Sparkles, X, ShieldCheck } from 'lucide-react';
import { formatPrice } from '../utils/currency';

export interface AdConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  adType: string;
  campaignBudget: string;
  cpc: string;
  keyDetails: string;
  totalAmount: number;
  currencySymbol: string;
  theme?: 'light' | 'dark';
}

export function AdConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  adType,
  campaignBudget,
  cpc,
  keyDetails,
  totalAmount,
  currencySymbol,
  theme = 'light'
}: AdConfirmationModalProps) {
  if (!isOpen) return null;

  const isDark = theme === 'dark';

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[90] flex items-center justify-center p-4 animate-fade-in select-none">
      <div 
        className={`w-full max-w-sm rounded-3xl p-5 sm:p-6 shadow-2xl space-y-4 border transition-all duration-300 relative ${
          isDark 
            ? 'bg-[#181818] border-neutral-800 text-white' 
            : 'bg-white border-neutral-100 text-slate-900'
        }`}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className={`absolute top-4 right-4 w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
            isDark ? 'bg-neutral-800 text-neutral-400 hover:text-white' : 'bg-slate-100 text-slate-500 hover:text-slate-900'
          }`}
        >
          <X className="w-3.5 h-3.5" />
        </button>

        {/* Header */}
        <div className="text-center space-y-1 pt-1">
          <div className="w-12 h-12 rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center text-[#FF6B00] mx-auto shadow-xs">
            <Sparkles className="w-6 h-6 fill-[#FF6B00]" />
          </div>
          <h3 className={`font-display font-black text-base tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            Review & Confirm Ad
          </h3>
          <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
            Please verify your campaign details before publishing.
          </p>
        </div>

        {/* Compact Essentials Breakdown */}
        <div className={`p-4 rounded-2xl border space-y-2.5 text-xs text-left ${
          isDark ? 'bg-[#141414] border-neutral-800/80' : 'bg-slate-50 border-slate-200/80 shadow-2xs'
        }`}>
          {/* Ad Type */}
          <div className="flex justify-between items-center gap-2">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
              Ad Type
            </span>
            <span className={`font-black text-right ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {adType}
            </span>
          </div>

          {/* Key Details */}
          <div className="flex justify-between items-start gap-2 pt-1 border-t border-inherit/40">
            <span className={`text-[11px] font-bold uppercase tracking-wider shrink-0 ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
              Details
            </span>
            <span className={`font-bold text-right text-[11px] truncate max-w-[200px] ${isDark ? 'text-neutral-300' : 'text-slate-700'}`}>
              {keyDetails}
            </span>
          </div>

          {/* Campaign Budget */}
          <div className="flex justify-between items-center gap-2 pt-1 border-t border-inherit/40">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
              Budget
            </span>
            <span className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-800'}`}>
              {campaignBudget}
            </span>
          </div>

          {/* CPC / Pricing */}
          <div className="flex justify-between items-center gap-2 pt-1 border-t border-inherit/40">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
              CPC / Rate
            </span>
            <span className={`font-bold ${isDark ? 'text-neutral-200' : 'text-slate-800'}`}>
              {cpc}
            </span>
          </div>

          {/* Total Amount Committed */}
          <div className={`pt-2 border-t flex justify-between items-center font-black ${
            isDark ? 'border-neutral-700 text-white' : 'border-slate-300 text-slate-900'
          }`}>
            <span className="text-xs uppercase tracking-wider">Total Committed</span>
            <span className="text-base text-[#FF6B00]">
              {formatPrice(totalAmount, currencySymbol)}
            </span>
          </div>
        </div>

        {/* Escrow badge */}
        <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5 text-[#FF6B00]" />
          <span>Wallet Deduction • Escrow Safe</span>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className={`flex-1 py-3 rounded-xl font-bold text-xs transition-all active:scale-95 cursor-pointer border ${
              isDark 
                ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300 border-neutral-700' 
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
            }`}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-[2] bg-[#FF6B00] hover:bg-orange-600 text-white py-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md"
          >
            <Sparkles className="w-3.5 h-3.5 fill-white" />
            <span>Publish Ad</span>
          </button>
        </div>
      </div>
    </div>
  );
}

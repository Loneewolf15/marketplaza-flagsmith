import React from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { Product } from '../types';
import { resolveProductImageUrl, getProductFallbackImage } from '../utils/imageUrl';

interface PssProductCardProps {
  key?: React.Key;
  product: Product;
  currencySymbol: string;
  theme?: 'light' | 'dark';
  onSelectProduct: (product: Product) => void;
  onTriggerPss: (product: Product) => void;
  isSaved?: boolean;
  onToggleSave?: (productId: string) => void;
  compact?: boolean;
  className?: string;
}

export function PssProductCard({
  product,
  currencySymbol,
  theme = 'light',
  onSelectProduct,
  onTriggerPss,
  isSaved = false,
  onToggleSave,
  className = ''
}: PssProductCardProps) {
  const pssPrice = product.pssPrice || product.price || 0;
  const depositPercent = product.pssDepositPercent || 10;
  const depositAmount = Math.round((pssPrice * depositPercent) / 100);
  const paymentDays = product.pssPaymentPeriodDays || 30;

  const isDark = theme === 'dark';

  // Category Tag badge (top-left of image)
  const categoryTag = product.categoryTag || (
    product.category === 'Food & Household' || product.category === 'Groceries'
      ? 'FOOD'
      : product.category === 'Electronics'
      ? 'PHONES & TABLETS'
      : product.isBundle
      ? 'FOOD'
      : (product.category || 'PSS').toUpperCase()
  );

  // Subtitle / Specs line
  const subtitleText = product.subtitle || (
    product.bundleItems && product.bundleItems.length > 0
      ? `- ${product.bundleItems.map(b => `${b.quantity ? b.quantity + ' ' : ''}${b.name}`).slice(0, 2).join(', ')}...`
      : product.description || 'Verified Pay Small Small item'
  );

  // Daily rate text formatted like "N2k - N3k daily" or "N2k daily"
  let dailyText = product.dailyRateText;
  if (!dailyText) {
    const remaining = Math.max(0, pssPrice - depositAmount);
    const dailyRate = Math.max(1000, Math.round(remaining / paymentDays));
    const dailyK = Math.round(dailyRate / 1000);
    dailyText = dailyK >= 1 ? `${currencySymbol}${dailyK}k daily` : `${currencySymbol}${dailyRate.toLocaleString()} daily`;
  }

  return (
    <div
      id={`pss-card-${product.id}`}
      onClick={() => onSelectProduct(product)}
      className={`group rounded-2xl border transition-all duration-300 ease-out flex flex-col justify-between overflow-hidden relative cursor-pointer select-none transform-gpu hover:-translate-y-1.5 ${
        isDark
          ? 'bg-[#141418] border-white/[0.08] hover:border-[#FF6B00]/60 text-white shadow-[0_4px_20px_-4px_rgba(0,0,0,0.5)] hover:shadow-[0_16px_36px_-8px_rgba(255,107,0,0.2)]'
          : 'bg-white border-neutral-200/90 hover:border-[#FF6B00]/50 text-neutral-900 shadow-[0_2px_12px_-3px_rgba(0,0,0,0.06)] hover:shadow-[0_16px_32px_-6px_rgba(0,0,0,0.12)]'
      } ${className}`}
    >
      {/* Top Square Image Container */}
      <div className="relative aspect-square w-full overflow-hidden bg-neutral-900/40">
        <img
          src={resolveProductImageUrl(product.image) || product.image || getProductFallbackImage(product.category, product.name)}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const target = e.currentTarget;
            const fallback = getProductFallbackImage(product.category, product.name);
            if (target.src !== fallback) {
              target.src = fallback;
            }
          }}
        />

        {/* Top-Left Category Tag */}
        <div className="absolute top-2 left-2 z-10 pointer-events-none">
          <span className="px-1.5 py-0.5 rounded-full bg-black/65 backdrop-blur-xs text-white/90 text-[7px] font-extrabold uppercase tracking-tight shadow-xs leading-none">
            {categoryTag}
          </span>
        </div>

        {/* Optional Save Bookmark */}
        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(product.id);
            }}
            className={`absolute right-2.5 top-2.5 z-10 w-6 h-6 rounded-full flex items-center justify-center shadow-xs transition-all active:scale-90 cursor-pointer ${
              isSaved
                ? 'bg-red-500 text-white'
                : 'bg-black/50 hover:bg-black/75 text-white border border-white/10 backdrop-blur-2xs'
            }`}
            title={isSaved ? 'Remove from Saved' : 'Save for later'}
          >
            <Heart className={`w-3 h-3 ${isSaved ? 'fill-white' : ''}`} />
          </button>
        )}
      </div>

      {/* Card Details Body */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between text-left">
        <div>
          {/* Product Title */}
          <h4
            className={`font-bold text-[12.5px] sm:text-[13px] leading-snug line-clamp-1 transition-colors ${
              isDark ? 'text-white group-hover:text-orange-400' : 'text-neutral-900 group-hover:text-[#FF6B00]'
            }`}
            title={product.name}
          >
            {product.name}
          </h4>

          {/* Subtitle / Spec description */}
          <p
            className="text-[11px] text-neutral-400 line-clamp-2 mt-1 leading-tight min-h-[28px]"
            title={subtitleText}
          >
            {subtitleText}
          </p>
        </div>

        {/* Price & Deposit Breakdown */}
        <div className="mt-2 pt-1.5 border-t border-neutral-100 dark:border-neutral-800/80 flex items-baseline justify-between">
          <div>
            <span className="text-[8.5px] uppercase tracking-wider text-neutral-400 font-semibold block">Price</span>
            <span className={`text-[12px] sm:text-[12.5px] font-black font-display ${isDark ? 'text-white' : 'text-neutral-900'}`}>
              {currencySymbol}{pssPrice.toLocaleString()}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[8.5px] uppercase tracking-wider text-[#FF6B00] font-semibold block">Dep ({depositPercent}%)</span>
            <span className="text-[11px] font-extrabold font-mono text-[#FF6B00]">
              {currencySymbol}{depositAmount.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Branded PSS Button with Daily Rate */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTriggerPss(product);
          }}
          className={`w-full mt-2 py-1.5 px-2 rounded-xl text-[10.5px] font-extrabold uppercase tracking-wider flex items-center justify-between transition-all active:scale-97 cursor-pointer border shadow-2xs ${
            isDark
              ? 'bg-[#FF6B00]/15 hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white border-[#FF6B00]/30 hover:border-[#FF6B00]'
              : 'bg-[#FFF2E8] hover:bg-[#FF6B00] text-[#FF6B00] hover:text-white border-orange-200 hover:border-[#FF6B00]'
          }`}
        >
          <span className="flex items-center gap-1 font-bold">
            <Sparkles className="w-3 h-3 fill-current shrink-0" />
            <span>Pay Small Small</span>
          </span>
          <span className="font-extrabold text-[9.5px] lowercase bg-black/10 dark:bg-white/10 px-1.5 py-0.5 rounded-md">
            {dailyText}
          </span>
        </button>
      </div>
    </div>
  );
}

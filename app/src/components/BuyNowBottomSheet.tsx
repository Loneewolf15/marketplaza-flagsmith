import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Minus, Plus, ShoppingBag, ArrowRight } from 'lucide-react';
import { Product } from '../types';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { getColorSwatch } from '../utils/variantUtils';
import { getSafeProductImageUrl, getProductFallbackImage } from '../utils/imageUrl';

interface BuyNowBottomSheetProps {
  product: Product | null;
  onClose: () => void;
  onContinueToCheckout: (quantity: number, selectedOptions?: { selectedSize?: string; selectedColor?: string; selectedVariants?: Record<string, string> }) => void;
  currencySymbol: string;
  theme?: 'light' | 'dark';
  initialOptions?: { selectedSize?: string; selectedColor?: string; selectedVariants?: Record<string, string> };
}

export function BuyNowBottomSheet({
  product,
  onClose,
  onContinueToCheckout,
  currencySymbol,
  theme = 'light',
  initialOptions
}: BuyNowBottomSheetProps) {
  const [quantity, setQuantity] = useState<number>(1);
  const [inputQuantity, setInputQuantity] = useState<string>('1');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});

  // Reset quantity and options whenever product changes
  useEffect(() => {
    setQuantity(1);
    setInputQuantity('1');
    if (product) {
      setSelectedSize(initialOptions?.selectedSize || product.sizes?.[0] || '');
      setSelectedColor(initialOptions?.selectedColor || product.colors?.[0] || '');
      const initial: Record<string, string> = { ...(initialOptions?.selectedVariants || {}) };
      product.variants?.forEach(v => {
        if (!initial[v.name] && v.values.length > 0) {
          initial[v.name] = v.values[0];
        }
      });
      setSelectedVariants(initial);
    }
  }, [product, initialOptions]);

  if (!product) return null;

  const maxStock = product.stock && product.stock > 0 ? product.stock : 99;
  const unitPrice = product.price;
  const totalPrice = unitPrice * quantity;

  const handleDecrease = () => {
    setQuantity((prev) => {
      const next = Math.max(1, prev - 1);
      setInputQuantity(String(next));
      return next;
    });
  };

  const handleIncrease = () => {
    setQuantity((prev) => {
      const next = Math.min(maxStock, prev + 1);
      setInputQuantity(String(next));
      return next;
    });
  };

  const handleCheckout = () => {
    onContinueToCheckout(quantity, {
      selectedSize: selectedSize || undefined,
      selectedColor: selectedColor || undefined,
      selectedVariants: Object.keys(selectedVariants).length > 0 ? selectedVariants : undefined
    });
  };

  const isDark = theme === 'dark';

  const hasOptions = (product.sizes && product.sizes.length > 0) ||
    (product.colors && product.colors.length > 0) ||
    (product.variants && product.variants.length > 0);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
        {/* Backdrop dismiss */}
        <div 
          className="absolute inset-0 cursor-pointer" 
          onClick={onClose}
        />

        {/* Bottom Sheet Card */}
        <motion.div
          initial={{ y: 40, opacity: 0, scale: 0.98 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 40, opacity: 0, scale: 0.98 }}
          transition={{ type: 'spring', damping: 25, stiffness: 260 }}
          className={`relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border-t sm:border shadow-2xl p-5 space-y-3.5 font-sans select-none max-h-[90vh] overflow-y-auto ${
            isDark ? 'bg-[#181818] text-white border-neutral-800' : 'bg-white text-neutral-900 border-neutral-100'
          }`}
        >
          {/* Top Sheet Drag Line & Close */}
          <div className="flex items-center justify-between pb-1">
            <div className="w-10 h-1 bg-neutral-300 dark:bg-neutral-700 rounded-full mx-auto absolute left-1/2 -translate-x-1/2 top-3" />
            <span className="text-xs font-black uppercase tracking-wider text-neutral-400 dark:text-neutral-500 pt-1">
              Select Quantity & Options
            </span>
            <button
              onClick={onClose}
              className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition-colors cursor-pointer ${
                isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-300' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-600'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Product Thumbnail & Details */}
          <div className={`flex items-center gap-3.5 p-3 rounded-2xl border ${
            isDark ? 'bg-neutral-900/80 border-neutral-800' : 'bg-neutral-50 border-neutral-150/60'
          }`}>
            <div className="w-16 h-16 rounded-xl overflow-hidden bg-neutral-200 dark:bg-neutral-800 shrink-0 border border-black/5 dark:border-white/10">
              <img 
                src={getSafeProductImageUrl(product)} 
                alt={product.name} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = getProductFallbackImage(product.category, product.name);
                }}
              />
            </div>
            <div className="flex-1 min-w-0 text-left">
              <span className="text-[10px] font-bold text-[#FF6B00] uppercase tracking-wider inline-flex items-center gap-1">
                <span>{product.sellerName || 'Verified Merchant'}</span>
                <GenesisShieldBadge sellerId={product.sellerId} sellerName={product.sellerName} isGenesisMember={product.isGenesisMember} size="xs" />
              </span>
              <h3 className={`text-xs font-extrabold truncate mt-0.5 ${
                isDark ? 'text-white' : 'text-neutral-900'
              }`}>
                {product.name}
              </h3>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-xs font-black text-[#FF6B00] font-mono">
                  {currencySymbol}{unitPrice.toLocaleString()}
                </span>
                <span className="text-[10px] text-neutral-400 font-medium">/ unit</span>
              </div>
            </div>
          </div>

          {/* Optional Variants Pickers in Bottom Sheet */}
          {hasOptions && (
            <div className="space-y-3 text-left py-1">
              {/* Sizes */}
              {product.sizes && product.sizes.length > 0 && (
                <div>
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                      Size: <strong className="text-[#FF6B00] font-bold ml-1">{selectedSize}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSelectedSize(s)}
                        className={`h-7.5 min-w-[34px] px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                          selectedSize === s
                            ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-xs shadow-orange-500/25 scale-[0.98]'
                            : isDark 
                              ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-[#FF6B00]/40' 
                              : 'bg-white border-neutral-200 text-neutral-800 hover:border-[#FF6B00]/40 shadow-2xs'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Colors */}
              {product.colors && product.colors.length > 0 && (
                <div>
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                      Color: <strong className="text-[#FF6B00] font-bold ml-1">{selectedColor}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {product.colors.map((c) => {
                      const swatch = getColorSwatch(c);
                      const isSelected = selectedColor === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSelectedColor(c)}
                          className={`h-7.5 px-2.5 rounded-full text-xs font-semibold transition-all cursor-pointer border flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-orange-50/90 border-[#FF6B00] text-[#FF6B00] dark:bg-orange-950/50 dark:border-[#FF6B00] dark:text-orange-400 font-bold ring-2 ring-[#FF6B00]/25 shadow-2xs'
                              : isDark 
                                ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-[#FF6B00]/40' 
                                : 'bg-white border-neutral-200 text-neutral-800 hover:border-[#FF6B00]/40 shadow-2xs'
                          }`}
                        >
                          <span 
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15 shadow-2xs" 
                            style={{ 
                              backgroundColor: swatch.bg,
                              borderColor: swatch.border || 'rgba(0,0,0,0.15)'
                            }} 
                          />
                          <span>{c}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Custom Variants */}
              {product.variants?.map((v) => (
                <div key={v.name}>
                  <div className="flex justify-between items-center text-xs mb-1">
                    <span className="text-neutral-500 dark:text-neutral-400 font-medium">
                      {v.name}: <strong className="text-[#FF6B00] font-bold ml-1">{selectedVariants[v.name]}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {v.values.map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSelectedVariants(prev => ({ ...prev, [v.name]: val }))}
                        className={`h-7.5 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer border ${
                          selectedVariants[v.name] === val
                            ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-xs shadow-orange-500/25 scale-[0.98]'
                            : isDark 
                              ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-[#FF6B00]/40' 
                              : 'bg-white border-neutral-200 text-neutral-800 hover:border-[#FF6B00]/40 shadow-2xs'
                        }`}
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Quantity Controls Row */}
          <div className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
            isDark ? 'bg-neutral-900/50 border-neutral-800' : 'bg-white border-neutral-200/80 shadow-xs'
          }`}>
            <div className="text-left">
              <label className="text-xs font-extrabold block">Quantity</label>
              {product.stock !== undefined && (
                <span className="text-[10px] text-neutral-400 font-medium block mt-0.5">
                  {product.stock} {product.stock === 1 ? 'unit' : 'units'} available in stock
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDecrease}
                disabled={quantity <= 1}
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold transition-all cursor-pointer border ${
                  quantity <= 1
                    ? 'opacity-40 cursor-not-allowed border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-400'
                    : isDark 
                      ? 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-white active:scale-95' 
                      : 'bg-neutral-100 hover:bg-neutral-200 border-neutral-200 text-neutral-900 active:scale-95'
                }`}
                title="Decrease quantity"
                aria-label="Decrease quantity"
              >
                <Minus className="w-4 h-4" />
              </button>

              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={inputQuantity}
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  const clean = e.target.value.replace(/[^0-9]/g, '');
                  setInputQuantity(clean);
                  if (clean !== '') {
                    const num = parseInt(clean, 10);
                    if (num >= 1) {
                      const clamped = Math.min(maxStock, num);
                      setQuantity(clamped);
                    }
                  }
                }}
                onBlur={() => {
                  const clean = inputQuantity.replace(/[^0-9]/g, '');
                  let num = parseInt(clean, 10);
                  if (isNaN(num) || num < 1) {
                    num = 1;
                  } else if (num > maxStock) {
                    num = maxStock;
                  }
                  setInputQuantity(String(num));
                  setQuantity(num);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                className={`w-14 h-9 text-center font-black font-mono text-sm rounded-xl border transition-colors outline-none cursor-text ${
                  isDark 
                    ? 'bg-neutral-800/80 border-neutral-700 text-white focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00]' 
                    : 'bg-neutral-50 border-neutral-200 text-neutral-900 focus:border-[#FF6B00] focus:ring-1 focus:ring-[#FF6B00]'
                }`}
                title="Tap to type quantity directly"
                aria-label="Quantity"
              />

              <button
                type="button"
                onClick={handleIncrease}
                disabled={quantity >= maxStock}
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold transition-all cursor-pointer border ${
                  quantity >= maxStock
                    ? 'opacity-40 cursor-not-allowed border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-900 text-neutral-400'
                    : isDark 
                      ? 'bg-neutral-800 hover:bg-neutral-700 border-neutral-700 text-white active:scale-95' 
                      : 'bg-neutral-100 hover:bg-neutral-200 border-neutral-200 text-neutral-900 active:scale-95'
                }`}
                title="Increase quantity"
                aria-label="Increase quantity"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Pricing Calculation Summary */}
          <div className="space-y-1.5 pt-1 text-xs">
            <div className="flex justify-between items-center text-neutral-500 dark:text-neutral-400">
              <span>Unit Price</span>
              <span className="font-mono font-bold">{currencySymbol}{unitPrice.toLocaleString()} × {quantity}</span>
            </div>
            <div className="flex justify-between items-center pt-1 border-t border-neutral-200/40 dark:border-neutral-800">
              <span className="font-extrabold text-neutral-800 dark:text-neutral-200">Total Price</span>
              <span className="text-base font-black font-mono text-[#FF6B00]">
                {currencySymbol}{totalPrice.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Continue to Checkout CTA */}
          <button
            onClick={handleCheckout}
            className="w-full h-12 bg-[#FF6B00] hover:bg-orange-600 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-95 mt-2"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Continue to Checkout</span>
            <ArrowRight className="w-4 h-4 ml-0.5" />
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

import { useMemo, useState, useEffect } from 'react';
import { CartItem, Order, Product } from '../types';
import { ShoppingCart, Trash2, ShieldCheck, ArrowRight, MapPin, Store, Star } from 'lucide-react';
import { getProductLocationDisplay } from '../data/locations';
import { formatPrice } from '../utils/currency';
import { VariantBadges } from './VariantBadges';
import { calculateDeliveryFee, getProductState, validateSingleSellerCheckout } from '../utils/deliveryAndEscrow';
import { getSafeProductImageUrl, getProductFallbackImage, resolveProductImageUrl } from '../utils/imageUrl';
import { getUserAffinityProfile } from '../utils/personalization';
import api from '../services/apiClient';
import { transformListingToProduct } from '../services/listingService';

interface CartQuantityInputProps {
  quantity: number;
  maxStock: number;
  onCommit: (newQty: number) => void;
  theme: 'light' | 'dark';
}

function CartQuantityInput({ quantity, maxStock, onCommit, theme }: CartQuantityInputProps) {
  const [val, setVal] = useState(String(quantity));

  useEffect(() => {
    setVal(String(quantity));
  }, [quantity]);

  const commit = (newValStr: string) => {
    const clean = newValStr.replace(/[^0-9]/g, '');
    let num = parseInt(clean, 10);
    if (isNaN(num) || num < 1) {
      num = 1;
    } else if (num > maxStock) {
      num = maxStock;
    }
    setVal(String(num));
    if (num !== quantity) {
      onCommit(num);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={val}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const clean = e.target.value.replace(/[^0-9]/g, '');
        setVal(clean);
        if (clean !== '') {
          const num = parseInt(clean, 10);
          if (num >= 1) {
            const clamped = Math.min(maxStock, num);
          if (num > maxStock) setVal(String(maxStock));
            if (clamped !== quantity) {
              onCommit(clamped);
            }
          }
        }
      }}
      onBlur={() => commit(val)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.currentTarget.blur();
        }
      }}
      className={`w-9 h-5 text-center font-bold font-mono text-xs bg-transparent outline-none cursor-text ${
        theme === 'dark' ? 'text-white' : 'text-black'
      }`}
      title="Tap to type quantity directly"
      aria-label="Quantity"
    />
  );
}

interface CartTabProps {
  cart: CartItem[];
  products?: Product[];
  orders?: Order[];
  onUpdateQuantity: (indexOrId: number | string, deltaOrExact: number, isExact?: boolean) => void;
  onRemoveItem: (indexOrId: number | string) => void;
  onTriggerCheckout: (sellerId?: string) => void;
  onExploreProducts: () => void;
  onSelectProduct?: (product: Product) => void;
  onAddToBag?: (product: Product) => void;
  currencySymbol: string;
  theme?: 'light' | 'dark';
}

export function CartTab({
  cart,
  products = [],
  orders = [],
  onUpdateQuantity,
  onRemoveItem,
  onTriggerCheckout,
  onExploreProducts,
  onSelectProduct,
  onAddToBag,
  currencySymbol,
  theme = 'light'
}: CartTabProps) {
  
  // Checkout excludes platform delivery fees; sellers handle delivery or buyer picks up at shop
  const subtotal = cart.reduce((acc, item) => acc + (item.product.price * item.quantity), 0);
  const deliveryFee = 0;
  const total = subtotal;

  // Extract cart state and distinct sellers using V1 validation
  const cartState = cart.length > 0 ? getProductState(cart[0].product) : '';
  const sellerValidation = useMemo(() => {
    return validateSingleSellerCheckout(cart);
  }, [cart]);

  const sellerGroups = sellerValidation.sellers;

  // Personalized recommendations shown in empty bag only after prior orders or product interactions
  const [backendRecommended, setBackendRecommended] = useState<Product[]>([]);
  const affinity = useMemo(() => getUserAffinityProfile(), [cart.length, orders.length]);
  const hasPriorActivity = orders.length > 0 || affinity.totalInteractions > 0;

  useEffect(() => {
    if (cart.length > 0 || !hasPriorActivity) {
      return;
    }
    let isMounted = true;
    api.recommendations.products(10).then((res: any) => {
      if (!isMounted) return;
      const items = res?.data?.items;
      if (res?.status && Array.isArray(items) && items.length > 0) {
        setBackendRecommended(items.map((item: any) => transformListingToProduct(item)));
      }
    }).catch(() => {});
    return () => { isMounted = false; };
  }, [cart.length, hasPriorActivity]);

  const localRecommendedProducts = useMemo(() => {
    if (cart.length > 0 || products.length === 0 || !hasPriorActivity) return [];

    const orderedCategories = new Set<string>();
    const orderedSellers = new Set<string>();
    const orderedProductIds = new Set<string>();

    orders.forEach((order) => {
      order.items?.forEach((item) => {
        if (item.product?.id) orderedProductIds.add(item.product.id);
        if (item.product?.category) orderedCategories.add(item.product.category.toLowerCase());
        if (item.product?.sellerId) orderedSellers.add(item.product.sellerId);
        if (item.product?.sellerName) orderedSellers.add(item.product.sellerName.toLowerCase());
      });
    });

    return products
      .filter((p) => !p.isPaused && (p.stock === undefined || p.stock > 0))
      .map((p) => {
        let score = 0;
        if (p.category) {
          score += (affinity.categories[p.category] || 0) * 3;
          if (orderedCategories.has(p.category.toLowerCase())) score += 8;
        }
        if (p.sellerName) {
          score += (affinity.sellers[p.sellerName] || 0) * 2;
          if (orderedSellers.has(p.sellerName.toLowerCase())) score += 5;
        }
        if (p.sellerId && orderedSellers.has(p.sellerId)) {
          score += 5;
        }
        if (p.marketName) {
          score += affinity.markets[p.marketName] || 0;
        }
        if (orderedProductIds.has(p.id)) {
          score += 2;
        }
        score += Math.min(3, (p.unitsSold || 0) * 0.05);
        return { product: p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map((entry) => entry.product);
  }, [cart.length, products, orders, hasPriorActivity, affinity]);

  const recommendedProducts = backendRecommended.length > 0 ? backendRecommended : localRecommendedProducts;

  return (
    <div id="cart-tab-container" className={`flex-1 flex flex-col overflow-hidden select-none ${theme === 'dark' ? 'bg-[#111111] text-white' : 'bg-neutral-50 text-black'}`}>
      
      {/* Header */}
      <div className={`h-12 border-b px-4 flex items-center justify-between shrink-0 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-100'}`}>
        <span className={`font-display font-extrabold text-base ${theme === 'dark' ? 'text-white' : 'text-black'}`}>Shopping Bag</span>
        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${theme === 'dark' ? 'bg-neutral-800 text-neutral-300' : 'bg-neutral-100 text-neutral-600'}`}>
          {cart.length} {cart.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {/* State Fulfillment Notice */}
      {cart.length > 0 && cartState && (
        <div className={`px-4 py-2 border-b flex items-center justify-between text-xs ${
          theme === 'dark' ? 'bg-[#151515] border-neutral-800 text-neutral-300' : 'bg-orange-50/70 border-orange-100 text-neutral-700'
        }`}>
          <div className="flex items-center gap-1.5 font-bold">
            <MapPin className="w-3.5 h-3.5 text-[#FF6B00]" />
            <span>{cartState} Order Bag</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 truncate max-w-[170px]">
            <Store className="w-3 h-3 text-[#FF6B00] shrink-0" />
            <span className="truncate">{sellerGroups[0]?.sellerName || 'Direct Seller'}</span>
          </div>
        </div>
      )}

      {/* Cart Content */}
      {cart.length === 0 ? (
        
        /* Pristine clean empty state + personalized recommendations */
        <div className={`flex-1 overflow-y-auto px-4 py-8 pb-24 ${theme === 'dark' ? 'bg-[#111111]' : 'bg-neutral-50'}`}>
          <div className="max-w-2xl mx-auto flex flex-col items-center text-center pt-4 pb-6">
            <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${theme === 'dark' ? 'bg-neutral-800' : 'bg-white shadow-xs border border-neutral-100'}`}>
              <ShoppingCart className={`w-8 h-8 ${theme === 'dark' ? 'text-neutral-500' : 'text-[#FF6B00]/70'}`} />
            </div>
            <h3 className={`font-display font-bold text-lg ${theme === 'dark' ? 'text-white' : 'text-black'}`}>Oops! Your Bag is Empty</h3>
            <p className="text-xs text-neutral-500 mt-1.5 max-w-xs leading-relaxed">
              Add items to your bag to see them here.
            </p>
            <button 
              onClick={onExploreProducts}
              className="mt-5 px-7 py-3 bg-[#FF6B00] hover:bg-primary-hover text-white text-xs font-bold rounded-xl active:scale-95 transition-all cursor-pointer shadow-md"
            >
              Go shopping
            </button>
          </div>

          {recommendedProducts.length > 0 && (
            <div className={`max-w-2xl mx-auto mt-2 rounded-2xl border p-4 ${
              theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200/80 shadow-xs'
            }`}>
              <h4 className={`font-display font-extrabold text-sm mb-3 ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}>
                You may also like
              </h4>
              <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
                {recommendedProducts.map((p) => {
                  const hasDiscount = Boolean(
                    (p.discountPercent && p.discountPercent > 0) ||
                    (p.originalPrice && p.originalPrice > p.price)
                  );
                  const discountPct = p.discountPercent && p.discountPercent > 0
                    ? Math.round(p.discountPercent)
                    : (p.originalPrice && p.originalPrice > p.price
                        ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
                        : 0);
                  const imgUrl = resolveProductImageUrl(p.image) || p.image || getProductFallbackImage(p.category, p.name);
                  const ratingVal = typeof p.rating === 'number' && p.rating > 0 ? p.rating.toFixed(1) : '4.8';

                  return (
                    <div
                      key={p.id}
                      onClick={() => onSelectProduct?.(p)}
                      className={`w-40 shrink-0 rounded-xl border p-2 flex flex-col justify-between transition-all cursor-pointer ${
                        theme === 'dark'
                          ? 'bg-neutral-900/70 border-neutral-800 hover:border-[#FF6B00]/50'
                          : 'bg-neutral-50/70 border-neutral-200/80 hover:border-[#FF6B00]/50'
                      }`}
                    >
                      <div>
                        <div className={`relative aspect-square w-full rounded-lg overflow-hidden mb-2 ${
                          theme === 'dark' ? 'bg-neutral-800' : 'bg-white'
                        }`}>
                          <img
                            src={imgUrl}
                            alt={p.name}
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = getProductFallbackImage(p.category, p.name);
                            }}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          {hasDiscount && discountPct > 0 && (
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#FF6B00] text-white text-[9px] font-black">
                              -{discountPct}%
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 text-[10px] mb-1">
                          <span className={`font-bold ${theme === 'dark' ? 'text-neutral-200' : 'text-neutral-800'}`}>
                            {ratingVal}
                          </span>
                          <Star className="w-3 h-3 text-[#FF6B00] fill-[#FF6B00]" />
                          {typeof p.unitsSold === 'number' && p.unitsSold > 0 && (
                            <span className="text-neutral-400">({p.unitsSold})</span>
                          )}
                        </div>

                        <p className={`text-xs font-semibold line-clamp-2 leading-snug ${
                          theme === 'dark' ? 'text-neutral-100' : 'text-neutral-900'
                        }`}>
                          {p.name}
                        </p>
                      </div>

                      <div className="flex items-end justify-between gap-1.5 mt-2 pt-1">
                        <div className="min-w-0">
                          <div className={`text-xs font-extrabold font-mono truncate ${
                            theme === 'dark' ? 'text-white' : 'text-neutral-900'
                          }`}>
                            {formatPrice(p.price, currencySymbol)}
                          </div>
                          {p.originalPrice && p.originalPrice > p.price && (
                            <div className="text-[10px] text-neutral-400 line-through font-mono truncate">
                              {formatPrice(p.originalPrice, currencySymbol)}
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onAddToBag?.(p);
                          }}
                          className="w-8 h-8 rounded-full bg-[#FF6B00] hover:bg-orange-600 text-white flex items-center justify-center shrink-0 active:scale-90 transition-all cursor-pointer shadow-xs"
                          title="Add to bag"
                          aria-label={`Add ${p.name} to bag`}
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        
        /* List with products and summary */
        <div className="flex-1 flex flex-col justify-between overflow-hidden">
          
          {/* Scrollable list grouped by Seller */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 max-w-2xl mx-auto w-full">
            {sellerGroups.map((group) => {
              const groupDeliveryCalc = calculateDeliveryFee(group.items);

              return (
                <div 
                  key={group.sellerId}
                  className={`rounded-2xl p-3 border transition-all space-y-2.5 shadow-xs ${
                    theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200/80'
                  }`}
                >
                  {/* Seller Group Header */}
                  <div className={`flex items-center justify-between pb-2 border-b text-xs ${
                    theme === 'dark' ? 'border-neutral-800' : 'border-neutral-100'
                  }`}>
                    <div className="flex items-center gap-1.5 min-w-0 pr-2">
                      <div className="w-5 h-5 rounded-md bg-[#FF6B00]/10 flex items-center justify-center shrink-0">
                        <Store className="w-3 h-3 text-[#FF6B00]" />
                      </div>
                      <span className="font-extrabold truncate text-left">{group.sellerName}</span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-400 shrink-0 bg-neutral-100 dark:bg-neutral-800 px-2 py-0.5 rounded-full">
                      {group.items.length} {group.items.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {/* Items in this seller group */}
                  <div className="space-y-2.5">
                    {group.items.map((item) => {
                      // Find real index in global cart for quantity / deletion mutations
                      const globalIndex = cart.indexOf(item);
                      const itemKey = `${item.product.id}-${item.selectedSize || ''}-${item.selectedColor || ''}-${globalIndex}`;

                      return (
                        <div 
                          key={itemKey}
                          className={`rounded-xl p-2.5 border flex gap-2.5 ${
                            theme === 'dark' ? 'bg-neutral-900/50 border-neutral-800/80' : 'bg-neutral-50/60 border-neutral-100'
                          }`}
                        >
                          {/* Product image */}
                          <img 
                            src={getSafeProductImageUrl(item.product)} 
                            alt={item.product.name} 
                            className={`w-14 h-14 object-cover rounded-lg shrink-0 ${theme === 'dark' ? 'bg-neutral-800' : 'bg-neutral-100'}`}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.onerror = null;
                              e.currentTarget.src = getProductFallbackImage(item.product.category, item.product.name);
                            }}
                          />

                          {/* Details */}
                          <div className="flex-1 min-w-0 flex flex-col justify-between">
                            <div>
                              <div className="flex justify-between items-start gap-2">
                                <h4 className={`text-xs font-bold truncate text-left ${theme === 'dark' ? 'text-white' : 'text-black'}`}>{item.product.name}</h4>
                                <button 
                                  onClick={() => onRemoveItem(globalIndex >= 0 ? globalIndex : item.product.id)}
                                  className="text-neutral-400 hover:text-red-500 transition-colors cursor-pointer shrink-0 p-0.5"
                                  title="Remove item"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <span className="text-[10px] text-neutral-400 font-semibold flex items-center gap-0.5 mt-0.5 text-left">
                                <MapPin className="w-3 h-3 text-neutral-400 shrink-0" />
                                {getProductLocationDisplay(item.product).text}
                              </span>

                              {/* Variant Options Display */}
                              <div className="mt-1">
                                <VariantBadges 
                                  selectedSize={item.selectedSize}
                                  selectedColor={item.selectedColor}
                                  selectedVariants={item.selectedVariants}
                                  size="xs"
                                />
                              </div>

                              {/* Live Inventory & Stock Alerts */}
                              {typeof item.product.stock === 'number' && (
                                <div className="mt-1">
                                  {item.product.stock === 0 && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-500 bg-red-500/10 border border-red-500/20 px-1.5 py-0.5 rounded-md">
                                      Out of Stock
                                    </span>
                                  )}
                                  {item.product.stock === 1 && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded-md">
                                      Only 1 left in stock
                                    </span>
                                  )}
                                  {item.product.stock > 1 && item.product.stock <= 3 && (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded-md">
                                      Only {item.product.stock} left in stock
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="flex justify-between items-end mt-2">
                              <span className={`text-xs font-extrabold font-mono ${theme === 'dark' ? 'text-white' : 'text-black'}`}>
                                {formatPrice(item.product.price, currencySymbol)}
                              </span>

                              {/* Quantity Selector */}
                              <div className={`flex items-center border rounded-lg p-0.5 ${theme === 'dark' ? 'border-neutral-700 bg-neutral-800' : 'border-neutral-200 bg-white'}`}>
                                <button 
                                  onClick={() => onUpdateQuantity(globalIndex >= 0 ? globalIndex : item.product.id, -1)}
                                  className={`w-5 h-5 flex items-center justify-center text-xs font-bold rounded active:scale-90 cursor-pointer ${theme === 'dark' ? 'hover:bg-neutral-700 text-neutral-300' : 'hover:bg-neutral-200 text-neutral-600'}`}
                                >
                                  -
                                </button>
                                <CartQuantityInput
                                  quantity={item.quantity}
                                  maxStock={typeof item.product.stock === 'number' ? Math.max(1, item.product.stock) : 999}
                                  onCommit={(newQty) => onUpdateQuantity(globalIndex >= 0 ? globalIndex : item.product.id, newQty, true)}
                                  theme={theme}
                                />
                                <button 
                                  onClick={() => onUpdateQuantity(globalIndex >= 0 ? globalIndex : item.product.id, 1)}
                                  disabled={typeof item.product.stock === 'number' && item.quantity >= item.product.stock}
                                  title={typeof item.product.stock === 'number' && item.quantity >= item.product.stock ? `Maximum available stock (${item.product.stock}) reached` : 'Increase quantity'}
                                  className={`w-5 h-5 flex items-center justify-center text-xs font-bold rounded active:scale-90 cursor-pointer ${
                                    typeof item.product.stock === 'number' && item.quantity >= item.product.stock
                                      ? 'opacity-40 cursor-not-allowed text-neutral-500'
                                      : theme === 'dark' ? 'hover:bg-neutral-700 text-neutral-300' : 'hover:bg-neutral-200 text-neutral-600'
                                  }`}
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>

                        </div>
                      );
                    })}
                  </div>

                  {/* Seller Subtotal Summary */}
                  <div className={`pt-2 border-t flex justify-between items-center text-xs ${
                    theme === 'dark' ? 'border-neutral-800' : 'border-neutral-100'
                  }`}>
                    <span className="text-neutral-500 font-medium">
                      Subtotal ({group.items.reduce((sum, i) => sum + i.quantity, 0)} items):
                    </span>
                    <span className="font-extrabold font-mono text-[#FF6B00]">
                      {formatPrice(group.subtotal, currencySymbol)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pricing breakdowns & Checkout trigger */}
          <div className={`border-t p-4 shrink-0 shadow-xl pb-24 ${theme === 'dark' ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-100'}`}>
            <div className="max-w-2xl mx-auto w-full space-y-3.5">
            
            {/* Trust badge */}
            <div className={`border rounded-xl p-2.5 flex gap-2.5 ${theme === 'dark' ? 'bg-orange-950/30 border-orange-900/40 text-neutral-300' : 'bg-orange-50 border-orange-100 text-neutral-600'}`}>
              <ShieldCheck className="w-4.5 h-4.5 text-[#FF6B00] shrink-0 mt-0.5" />
              <span className="text-[10px] leading-relaxed text-left">
                Your payment is safely protected until you receive and verify your order.
              </span>
            </div>

            {/* Price breakdown */}
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-neutral-500">
                <span>Subtotal ({cart.length} {cart.length === 1 ? 'item' : 'items'}):</span>
                <span className={`font-bold font-mono ${theme === 'dark' ? 'text-white' : 'text-black'}`}>{formatPrice(subtotal, currencySymbol)}</span>
              </div>
              
              <div className="flex justify-between text-neutral-500">
                <span>Delivery / Pickup:</span>
                <span className="font-semibold text-[11px] text-neutral-500 dark:text-neutral-400">Arranged with seller</span>
              </div>
              
              <div className={`border-t pt-2 flex justify-between text-sm font-extrabold ${theme === 'dark' ? 'border-neutral-800 text-white' : 'border-neutral-100 text-black'}`}>
                <span>Total:</span>
                <span className="text-[#FF6B00] font-display">
                  {formatPrice(total, currencySymbol)}
                </span>
              </div>
            </div>

            {/* Checkout Action Area */}
            <button 
              id="cart-btn-checkout"
              onClick={() => onTriggerCheckout()}
              className="w-full bg-[#FF6B00] hover:bg-primary-hover text-white h-12 rounded-xl font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.98] transition-all"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}

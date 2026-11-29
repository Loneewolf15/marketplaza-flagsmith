import React, { useState } from 'react';
import { Package, ShieldCheck, ChevronDown, Check, X, ArrowRight, Truck, Star, QrCode } from 'lucide-react';
import { Order } from '../types';
import { VariantBadges } from './VariantBadges';
import { RatingModal } from './RatingModal';
import { SellerPickupQrModal } from './ShopPickupQrModal';
import { isShopPickupQrTotpEnabled } from '../services/flagsmithService';

export type OrderStatusFilter = 'pending' | 'accepted' | 'processing' | 'completed' | 'rejected' | 'disputed';

export interface SellerCustomerOrdersProps {
  filteredOrders: Order[];
  orderFilter: OrderStatusFilter;
  setOrderFilter: (filter: OrderStatusFilter) => void;
  countNew: number;
  countAccepted: number;
  countInDelivery: number;
  countCompleted: number;
  countRejected: number;
  countDisputed: number;
  theme?: 'light' | 'dark';
  currencySymbol: string;
  setRejectingOrderId: (id: string) => void;
  setAcceptConfirmingOrder: (order: Order) => void;
  setDeliveryArrangingOrder: (order: Order) => void;
  /** Off until in-house riders launch: sellers ship with their own rider and mark the order shipped */
  inHouseDeliveryEnabled?: boolean;
  onMarkShipped?: (order: Order) => void;
}

export function SellerCustomerOrders({
  filteredOrders,
  orderFilter,
  setOrderFilter,
  countNew,
  countAccepted,
  countInDelivery,
  countCompleted,
  countRejected,
  countDisputed,
  theme = 'light',
  currencySymbol,
  setRejectingOrderId,
  setAcceptConfirmingOrder,
  setDeliveryArrangingOrder,
  inHouseDeliveryEnabled = false,
  onMarkShipped,
}: SellerCustomerOrdersProps) {
  const isDark = theme === 'dark';
  const [ratingCustomerOrder, setRatingCustomerOrder] = useState<Order | null>(null);
  const [pickupQrOrderId, setPickupQrOrderId] = useState<string | null>(null);

  const filterOptions = [
    { value: 'pending', label: 'New Orders (Pending Response)', count: countNew },
    { value: 'accepted', label: 'Accepted & Packing', count: countAccepted },
    { value: 'processing', label: 'In Delivery / Transit', count: countInDelivery },
    { value: 'completed', label: 'Completed & Paid Out', count: countCompleted },
    { value: 'rejected', label: 'Rejected Orders', count: countRejected },
    { value: 'disputed', label: 'Disputed Claims', count: countDisputed },
  ];

  const currentOption = filterOptions.find(opt => opt.value === orderFilter) || filterOptions[0];

  return (
    <div className="space-y-3 pt-1 text-left">
      {/* 1. STATUS FILTER BAR WITH DROPDOWN */}
      <div className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 sm:gap-3 overflow-hidden ${
        isDark ? 'bg-[#141418] border-white/[0.08]' : 'bg-white border-slate-200 shadow-2xs'
      }`}>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 shrink-0">Filter Orders:</span>
          
          {/* Custom Styled Select Dropdown */}
          <div className="relative min-w-0 flex-1 max-w-[210px] sm:max-w-xs">
            <select
              value={orderFilter}
              onChange={(e) => setOrderFilter(e.target.value as OrderStatusFilter)}
              className={`w-full appearance-none text-xs font-bold pl-2.5 pr-7 py-1.5 rounded-lg border cursor-pointer focus:outline-none transition-colors truncate ${
                isDark 
                  ? 'bg-[#1C1C22] border-white/10 text-white hover:border-white/20' 
                  : 'bg-slate-50 border-slate-200 text-slate-900 hover:border-slate-300'
              }`}
            >
              {filterOptions.map((opt) => (
                <option key={opt.value} value={opt.value} className={isDark ? 'bg-[#141418] text-white' : 'bg-white text-slate-900'}>
                  {opt.label} ({opt.count})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Live status badge */}
        <div className="hidden xs:flex items-center gap-1.5 shrink-0">
          <span className={`w-2 h-2 rounded-full ${
            orderFilter === 'pending' && countNew > 0
              ? 'bg-[#FF6B00] animate-pulse'
              : orderFilter === 'completed'
              ? 'bg-emerald-500'
              : 'bg-indigo-400'
          }`} />
          <span className="text-[11px] font-mono font-black text-slate-300">
            {currentOption.count} {currentOption.count === 1 ? 'order' : 'orders'}
          </span>
        </div>
      </div>

      {/* 2. ORDER CARDS LIST */}
      <div className="space-y-2.5">
        {filteredOrders.length === 0 ? (
          <div className={`border rounded-xl p-8 text-center ${
            isDark ? 'bg-[#141418] border-white/[0.08]' : 'bg-white border-slate-200'
          }`}>
            <Package className="w-8 h-8 text-slate-500 mx-auto mb-2 stroke-1" />
            <h5 className="font-bold text-xs text-white">No {currentOption.label}</h5>
            <p className="text-[11px] text-slate-400 mt-1">There are no customer orders matching this status right now.</p>
          </div>
        ) : (
          filteredOrders.map((o) => {
            const myItems = o.products;
            if (myItems.length === 0) return null;

            const isPending = o.status === 'pending';
            const isAccepted = o.status === 'accepted';
            const isDelivery = o.status === 'processing';
            const isCompleted = o.status === 'completed' || o.status === 'dispute_resolved';

            const totalPayout = Math.max(o.total || 0, (o.pssAmountPaid || 0) + (o.checkoutAmountPaid || 0));

            return (
              <div 
                key={o.id} 
                className={`border rounded-xl p-3.5 space-y-3 transition-all ${
                  isDark 
                    ? 'bg-[#141418] border-white/[0.08] hover:border-white/[0.14]' 
                    : 'bg-white border-slate-200 shadow-2xs'
                }`}
              >
                {/* Clean Top Meta Header */}
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-white">#{o.id}</span>
                    <span className="text-[11px] text-slate-400">• {o.date}</span>
                  </div>

                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                    isPending
                      ? 'bg-orange-500/15 text-[#FF8533] border border-orange-500/25'
                      : isAccepted
                      ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/25'
                      : isDelivery
                      ? 'bg-amber-500/15 text-amber-300 border border-amber-500/25'
                      : isCompleted
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                      : 'bg-rose-500/15 text-rose-300 border border-rose-500/25'
                  }`}>
                    {isPending && 'Pending Response'}
                    {isAccepted && 'Accepted'}
                    {isDelivery && 'In Delivery'}
                    {isCompleted && 'Delivered & Paid'}
                    {o.status === 'rejected' && 'Rejected'}
                    {o.status === 'disputed' && 'Disputed'}
                  </span>
                </div>

                {/* Linear progress: New -> Accepted -> Delivery arranged -> Delivered */}
                {(isPending || isAccepted || isDelivery || isCompleted) && (() => {
                  const stepIdx = isPending ? 0 : isAccepted ? 1 : isDelivery ? 2 : 3;
                  const steps = ['New', 'Accepted', 'In Transit', 'Delivered'];
                  return (
                    <div className="flex items-center gap-1" aria-label={`Order stage: ${steps[stepIdx]}`}>
                      {steps.map((label, i) => (
                        <div key={label} className="flex-1 min-w-0">
                          <div className={`h-1 rounded-full ${i <= stepIdx ? 'bg-[#FF6B00]' : isDark ? 'bg-white/10' : 'bg-slate-200'}`} />
                          <span className={`block mt-1 text-[9px] font-bold uppercase tracking-wider truncate ${
                            i === stepIdx ? 'text-[#FF6B00]' : 'text-slate-400'
                          }`}>{label}</span>
                        </div>
                      ))}
                    </div>
                  );
                })()}

                {/* Items Summary (Clean thumb, name, qty, price) */}
                <div className="space-y-2">
                  {myItems.map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-center">
                      <img 
                        src={item.product.image} 
                        alt={item.product.name} 
                        className="w-12 h-12 object-cover rounded-lg shrink-0 border border-white/10"
                      />
                      <div className="flex-1 min-w-0">
                        <h5 className="text-xs font-bold text-white truncate">{item.product.name}</h5>
                        
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] text-slate-300 font-mono">
                            Qty: <strong className="text-white">{item.quantity}</strong>
                          </span>
                          <span className="text-[11px] text-emerald-400 font-mono font-bold">
                            {currencySymbol}{((item.pssClearedPrice || item.product.price || 0) * item.quantity).toLocaleString()}
                          </span>
                        </div>

                        {item.selectedSize || item.selectedColor ? (
                          <div className="mt-1">
                            <VariantBadges 
                              selectedSize={item.selectedSize}
                              selectedColor={item.selectedColor}
                              selectedVariants={item.selectedVariants}
                              size="xs"
                            />
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Payout & Escrow Snapshot */}
                <div className="p-2.5 rounded-lg bg-[#1C1C22] border border-white/[0.06] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">
                      {isCompleted ? 'Payout Credited' : 'Seller Payout (Escrow)'}
                    </span>
                    <span className="text-sm font-black font-display text-emerald-400">
                      {currencySymbol}{totalPayout.toLocaleString()}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Destination</span>
                    <span className="text-xs text-slate-200 font-medium truncate block max-w-[150px]">
                      {o.address ? o.address.split(',').slice(-2).join(',').trim() : 'Lagos, Nigeria'}
                    </span>
                  </div>
                </div>

                {/* Action Controls for Pending Orders (De-cluttered) */}
                {isPending && (
                  <div className="pt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAcceptConfirmingOrder(o)}
                      className="flex-1 py-2 px-3 bg-[#FF6B00] hover:bg-[#E56000] active:scale-95 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-orange-500/20"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      <span>Accept Order</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRejectingOrderId(o.id)}
                      className="py-2 px-3 rounded-xl text-xs font-semibold text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 transition-all cursor-pointer"
                    >
                      <span>Decline</span>
                    </button>
                  </div>
                )}

                {/* Action Controls for Accepted Orders */}
                {isAccepted && (
                  <div className="pt-1 flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => (inHouseDeliveryEnabled ? setDeliveryArrangingOrder(o) : onMarkShipped?.(o))}
                      className="flex-1 py-2 px-3 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>{inHouseDeliveryEnabled ? 'Next: Arrange Delivery' : 'Mark as Shipped'}</span>
                    </button>
                    {isShopPickupQrTotpEnabled() && (
                      <button
                        type="button"
                        onClick={() => setPickupQrOrderId(o.id)}
                        className="py-2 px-3 bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md shadow-orange-500/20"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Pickup QR</span>
                      </button>
                    )}
                  </div>
                )}

                {isDelivery && (
                  <div className="pt-1 flex items-center gap-1.5 text-[11px] text-amber-300 font-medium">
                    <Truck className="w-3.5 h-3.5" />
                    <span>{inHouseDeliveryEnabled ? 'With the delivery agent.' : 'Shipped with your rider.'} Escrow releases when the buyer confirms receipt.</span>
                  </div>
                )}

                {/* Delivered state footnote & Rate Customer */}
                {isCompleted && (
                  <div className="pt-2 flex items-center justify-between gap-2 border-t border-white/[0.06]">
                    <div className="flex items-center gap-1 text-[11px] text-emerald-400 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Escrow released to your seller balance.</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setRatingCustomerOrder(o)}
                      className="py-1.5 px-3 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-[#FF6B00] border border-[#FF6B00]/30 hover:border-[#FF6B00] transition-all flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Star className="w-3.5 h-3.5 fill-[#FF6B00]" />
                      <span>Rate Customer</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {ratingCustomerOrder && (
        <RatingModal
          isOpen={!!ratingCustomerOrder}
          onClose={() => setRatingCustomerOrder(null)}
          orderId={ratingCustomerOrder.id}
          targetType="customer"
          targetName={ratingCustomerOrder.customerName || 'Verified Customer'}
          targetSubtitle={`Order #${ratingCustomerOrder.id.slice(-6).toUpperCase()}`}
          theme={isDark ? 'dark' : 'light'}
        />
      )}

      {pickupQrOrderId && (
        <SellerPickupQrModal
          orderId={pickupQrOrderId}
          onClose={() => setPickupQrOrderId(null)}
          theme={isDark ? 'dark' : 'light'}
        />
      )}
    </div>
  );
}

import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft, Search, Package, Truck, CheckCircle2, ShieldCheck,
  Clock, MapPin, AlertCircle, Loader2, ExternalLink
} from 'lucide-react';
import { Order } from '../types';
import { api } from '../services/apiClient';
import { formatPrice } from '../utils/currency';
import { getSafeProductImageUrl } from '../utils/imageUrl';

interface OrderTrackingPageProps {
  initialOrderId?: string;
  orders: Order[];
  currencySymbol: string;
  theme?: 'light' | 'dark';
  isAuthenticated: boolean;
  onBack: () => void;
  onOpenInOrders: (orderId: string) => void;
  onRequireAuth: () => void;
}

const TIMELINE_STEPS = [
  { key: 'placed', label: 'Order Placed & Escrow Secured', desc: 'Payment is held safely in Marketplaza Escrow.' },
  { key: 'accepted', label: 'Seller Accepted & Preparing', desc: 'Seller confirmed the order and is preparing your item.' },
  { key: 'delivered', label: 'Dispatched / Delivered', desc: 'Item is out for delivery or has arrived for inspection.' },
  { key: 'completed', label: 'Confirmed & Payment Released', desc: 'Buyer confirmed receipt and escrow funds were released.' },
];

function getStepIndex(status: string): number {
  const s = String(status || '').toLowerCase();
  if (s === 'completed' || s === 'dispute_resolved') return 3;
  if (s === 'delivered' || s === 'delivered_pending_inspection') return 2;
  if (s === 'accepted' || s === 'processing' || s === 'in_delivery' || s === 'shipping') return 1;
  return 0;
}

export function OrderTrackingPage({
  initialOrderId = '',
  orders,
  currencySymbol,
  theme = 'dark',
  isAuthenticated,
  onBack,
  onOpenInOrders,
  onRequireAuth,
}: OrderTrackingPageProps) {
  const isDark = theme === 'dark';
  const [queryId, setQueryId] = useState(initialOrderId);
  const [activeOrderId, setActiveOrderId] = useState(initialOrderId);
  const [fetchedOrder, setFetchedOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialOrderId) {
      setQueryId(initialOrderId);
      setActiveOrderId(initialOrderId);
    }
  }, [initialOrderId]);

  const localMatch = useMemo(() => {
    if (!activeOrderId) return null;
    const clean = activeOrderId.trim().toLowerCase();
    return orders.find(
      o => o.id.toLowerCase() === clean || (o.trackingId && o.trackingId.toLowerCase() === clean)
    ) || null;
  }, [orders, activeOrderId]);

  useEffect(() => {
    if (!activeOrderId || localMatch) {
      setFetchedOrder(null);
      setErrorMsg('');
      return;
    }
    if (!isAuthenticated) {
      setErrorMsg('Please sign in to view live tracking details for this order.');
      return;
    }

    let active = true;
    setLoading(true);
    setErrorMsg('');
    api.get(`/orders/getSingleOrder/${encodeURIComponent(activeOrderId.trim())}`)
      .then((res: any) => {
        if (!active) return;
        const raw = res?.data?.order || res?.data;
        if (res?.status && raw?.order_id) {
          setFetchedOrder(raw);
        } else {
          setFetchedOrder(null);
          setErrorMsg(res?.message || 'Order not found or you do not have access to it.');
        }
      })
      .catch(() => {
        if (active) setErrorMsg('Could not load tracking details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [activeOrderId, localMatch, isAuthenticated]);

  const trackedOrder = useMemo(() => {
    if (localMatch) {
      const firstItem = localMatch.products?.[0];
      return {
        orderId: localMatch.id,
        status: localMatch.status,
        total: localMatch.total,
        address: localMatch.deliveryAddress || localMatch.address || 'Registered Delivery Address',
        date: localMatch.date || 'Recent',
        itemTitle: firstItem?.product?.name || 'Marketplaza Order',
        itemImage: getSafeProductImageUrl(firstItem?.product?.image),
        qty: firstItem?.quantity || 1,
        sellerName: localMatch.sellerName || firstItem?.product?.sellerName || 'Marketplaza Seller',
        buyerName: localMatch.buyerName || 'Buyer',
        escrowStatus: localMatch.escrowStatus || 'held',
      };
    }
    if (fetchedOrder) {
      return {
        orderId: fetchedOrder.order_id,
        status: fetchedOrder.order_status || 'pending',
        total: Number(fetchedOrder.total_price || 0),
        address: fetchedOrder.delivery_address || 'Registered Delivery Address',
        date: fetchedOrder.created_at ? new Date(fetchedOrder.created_at).toLocaleDateString() : 'Recent',
        itemTitle: fetchedOrder.listing_title || fetchedOrder.title || 'Marketplaza Order',
        itemImage: getSafeProductImageUrl(fetchedOrder.image_url),
        qty: Number(fetchedOrder.quantity || 1),
        sellerName: fetchedOrder.seller_name || 'Marketplaza Seller',
        buyerName: fetchedOrder.buyer_name || 'Buyer',
        escrowStatus: fetchedOrder.escrow_status || 'held',
      };
    }
    return null;
  }, [localMatch, fetchedOrder]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queryId.trim();
    if (!trimmed) return;
    setActiveOrderId(trimmed);
    try {
      window.history.pushState({ page: 'track' }, '', `/track/${encodeURIComponent(trimmed)}`);
    } catch {}
  };

  const currentStep = trackedOrder ? getStepIndex(trackedOrder.status) : 0;
  const isCancelledOrDisputed = trackedOrder
    ? ['cancelled', 'rejected', 'disputed'].includes(String(trackedOrder.status).toLowerCase())
    : false;

  return (
    <div className={`flex-1 flex flex-col overflow-y-auto pb-24 ${isDark ? 'bg-[#111111] text-white' : 'bg-neutral-50 text-neutral-900'}`}>
      <div className="max-w-3xl mx-auto w-full p-4 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${
                isDark ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800' : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight">Order Delivery Tracking</h1>
              <p className="text-[11px] text-neutral-400">Live escrow & dispatch status for your Marketplaza order</p>
            </div>
          </div>
          <div className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-[10px] font-bold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Escrow Protected</span>
          </div>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearch} className={`p-3 rounded-2xl border flex items-center gap-2 ${
          isDark ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200'
        }`}>
          <Search className="w-4 h-4 text-neutral-400 ml-1 shrink-0" />
          <input
            type="text"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value)}
            placeholder="Enter Order ID (e.g. order_3ae39a...)"
            className="flex-1 min-w-0 bg-transparent text-xs font-mono outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-bold cursor-pointer shrink-0"
          >
            Track
          </button>
        </form>

        {/* Loading / Error */}
        {loading && (
          <div className="p-8 text-center space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#FF6B00] mx-auto" />
            <p className="text-xs text-neutral-400">Fetching live order status...</p>
          </div>
        )}

        {!loading && errorMsg && (
          <div className={`p-4 rounded-2xl border space-y-3 ${isDark ? 'bg-red-500/10 border-red-500/30 text-red-300' : 'bg-red-50 border-red-200 text-red-700'}`}>
            <div className="flex items-center gap-2 text-xs font-bold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-4 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
              >
                Sign In to Track Order
              </button>
            )}
          </div>
        )}

        {/* Active Order Tracking Card */}
        {!loading && trackedOrder && (
          <div className={`rounded-2xl border p-4 sm:p-5 space-y-5 ${
            isDark ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200 shadow-xs'
          }`}>
            {/* Order Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-800/40">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Order ID</span>
                <span className="text-xs font-mono font-bold text-[#FF6B00] break-all">{trackedOrder.orderId}</span>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-black uppercase bg-[#FF6B00]/15 text-[#FF6B00]">
                {String(trackedOrder.status).replace(/_/g, ' ')}
              </span>
            </div>

            {/* Product Snapshot */}
            <div className="flex items-center gap-3">
              <img
                src={trackedOrder.itemImage}
                alt={trackedOrder.itemTitle}
                className="w-14 h-14 rounded-xl object-cover border border-neutral-800 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-bold truncate">{trackedOrder.itemTitle}</h3>
                <p className="text-[11px] text-neutral-400 mt-0.5">
                  Seller: <span className="font-semibold text-neutral-300">{trackedOrder.sellerName}</span> • Qty: {trackedOrder.qty}
                </p>
                <p className="text-xs font-black text-[#FF6B00] mt-0.5">
                  {formatPrice(trackedOrder.total, currencySymbol)}
                </p>
              </div>
            </div>

            {/* Delivery Destination */}
            <div className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs ${
              isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
            }`}>
              <MapPin className="w-4 h-4 text-[#FF6B00] shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Delivery Address</span>
                <span className="font-semibold">{trackedOrder.address}</span>
              </div>
            </div>

            {/* Timeline */}
            {isCancelledOrDisputed ? (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 shrink-0" />
                <span>Order status is currently <strong>{String(trackedOrder.status).toUpperCase()}</strong>. Open in My Orders for details or resolution.</span>
              </div>
            ) : (
              <div className="space-y-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Delivery Progress</span>
                <div className="space-y-3">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const done = idx <= currentStep;
                    const isCurrent = idx === currentStep;
                    return (
                      <div key={step.key} className="flex items-start gap-3">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          done
                            ? 'bg-emerald-500 text-white'
                            : isDark ? 'bg-neutral-800 text-neutral-500' : 'bg-neutral-200 text-neutral-400'
                        }`}>
                          {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Truck className="w-3.5 h-3.5" />}
                        </div>
                        <div className="min-w-0">
                          <p className={`text-xs font-bold ${isCurrent ? 'text-[#FF6B00]' : done ? '' : 'text-neutral-500'}`}>
                            {step.label}
                          </p>
                          <p className="text-[11px] text-neutral-400 leading-snug">{step.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => onOpenInOrders(trackedOrder.orderId)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Open in My Orders</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Recent Orders Quick Picker */}
        {!trackedOrder && !loading && orders.length > 0 && (
          <div className={`rounded-2xl border p-4 space-y-2.5 ${
            isDark ? 'bg-[#181818] border-neutral-800' : 'bg-white border-neutral-200'
          }`}>
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">Your Recent Orders</span>
            {orders.slice(0, 6).map(o => (
              <button
                key={o.id}
                type="button"
                onClick={() => {
                  setQueryId(o.id);
                  setActiveOrderId(o.id);
                }}
                className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                  isDark ? 'bg-neutral-900/60 border-neutral-800 hover:border-[#FF6B00]/40' : 'bg-neutral-50 border-neutral-200 hover:border-[#FF6B00]/40'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Package className="w-4 h-4 text-[#FF6B00] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{o.products?.[0]?.product?.name || o.id}</p>
                    <p className="text-[10px] font-mono text-neutral-400 truncate">{o.id}</p>
                  </div>
                </div>
                <span className="text-[10px] font-black uppercase text-[#FF6B00] shrink-0">{o.status}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

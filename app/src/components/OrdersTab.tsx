import React, { useState, useMemo, useEffect } from 'react';
import { 
  Package, 
  Search, 
  ShieldCheck, 
  Clock, 
  Truck, 
  CheckCircle2, 
  AlertTriangle, 
  ChevronRight, 
  X, 
  ArrowLeft, 
  Copy, 
  Check, 
  Loader2, 
  Store, 
  ShoppingBag, 
  Key, 
  Shield, 
  Star, 
  AlertCircle, 
  CheckCircle,
  QrCode
} from 'lucide-react';
import { Order, Product } from '../types';
import { VariantBadges } from './VariantBadges';
import { isOtpFreeDeliveryEnabled, isBuyerBehaviourRatingEnabled, isShopPickupQrTotpEnabled, trackExperimentEvent } from '../services/flagsmithService';
import { BuyerScanPickupQrModal } from './ShopPickupQrModal';
import { GenesisShieldBadge } from './GenesisShieldBadge';
import { EscrowDispatchTimer } from './EscrowDispatchTimer';
import api from '../services/apiClient';
import { getEscrowViewerRole, hasSellerAccess } from '../utils/marketplaceBugRules';
import { copyToClipboard } from '../utils/clipboard';
import { formatPrice } from '../utils/currency';
import { getSafeProductImageUrl } from '../utils/imageUrl';
import { belongsToSeller } from '../utils/marketplaceBugRules';

export interface OrdersTabProps {
  orders: Order[];
  user: any;
  theme?: 'light' | 'dark';
  currencySymbol: string;
  onUpdateOrderStatus?: (orderId: string, status: Order['status'], details?: any) => void;
  onSelectProduct?: (product: any) => void;
  onSwitchTab?: (tab: any) => void;
  onShowToast?: (msg: string) => void;
  onAddReview?: (productId: string, rating: number, text: string, orderId: string, vendorRating?: number) => void;
  reviewedOrderIds?: string[];
  autoOpenOrderId?: string | null;
  onClearAutoOpenOrder?: () => void;
}

interface ReviewFormProps {
  selectedOrder: Order;
  onAddReview?: (productId: string, rating: number, text: string, orderId: string, vendorRating?: number) => void;
  theme?: 'light' | 'dark';
}

function ReviewForm({ selectedOrder, onAddReview, theme }: ReviewFormProps) {
  const [productRating, setProductRating] = useState(5);
  const [vendorRating, setVendorRating] = useState(5);
  const [hoverProductRating, setHoverProductRating] = useState<number | null>(null);
  const [hoverVendorRating, setHoverVendorRating] = useState<number | null>(null);
  const [text, setText] = useState('');

  const mainProduct = selectedOrder.products[0]?.product;

  const handleSubmit = () => {
    if (!mainProduct) return;
    if (!text.trim()) return;
    if (onAddReview) {
      onAddReview(mainProduct.id, productRating, text, selectedOrder.id, vendorRating);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-neutral-500 leading-relaxed">
        Your transaction was secured by Escrow. Share your authentic experience with <span className="font-extrabold text-neutral-800 dark:text-neutral-200">{mainProduct?.name}</span> and the vendor to help other marketplace members:
      </p>

      {/* Product Star Selector */}
      <div className="flex items-center justify-between py-1 border-b border-neutral-100 dark:border-white/[0.06]">
        <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Product Quality:</span>
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => {
            const starValue = i + 1;
            const isFilled = hoverProductRating !== null ? starValue <= hoverProductRating : starValue <= productRating;
            return (
              <button
                key={i}
                type="button"
                onMouseEnter={() => setHoverProductRating(starValue)}
                onMouseLeave={() => setHoverProductRating(null)}
                onClick={() => setProductRating(starValue)}
                className="p-1 transition-colors cursor-pointer text-amber-500 hover:scale-110 active:scale-95"
              >
                <Star className={`w-4 h-4 ${isFilled ? 'fill-amber-400 text-amber-400' : 'text-neutral-500'}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Vendor Star Selector */}
      <div className="flex items-center justify-between py-1 border-b border-neutral-100 dark:border-white/[0.06]">
        <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Vendor Service:</span>
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => {
            const starValue = i + 1;
            const isFilled = hoverVendorRating !== null ? starValue <= hoverVendorRating : starValue <= vendorRating;
            return (
              <button
                key={i}
                type="button"
                onMouseEnter={() => setHoverVendorRating(starValue)}
                onMouseLeave={() => setHoverVendorRating(null)}
                onClick={() => setVendorRating(starValue)}
                className="p-1 transition-colors cursor-pointer text-[#FF6B00] hover:scale-110 active:scale-95"
              >
                <Star className={`w-4 h-4 ${isFilled ? 'fill-[#FF6B00] text-[#FF6B00]' : 'text-neutral-500'}`} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Review input */}
      <textarea
        placeholder="Type your authentic review here (packaging, delivery speed, item condition)..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={`w-full p-2.5 rounded-xl text-xs font-sans min-h-16 outline-none transition-all resize-none border ${
          theme === 'dark'
            ? 'bg-[#181818] border-neutral-800 text-white focus:border-orange-500'
            : 'bg-white border-neutral-200 text-neutral-800 focus:border-[#FF6B00]'
        }`}
      />

      <button
        onClick={handleSubmit}
        disabled={!text.trim()}
        className={`w-full h-9 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 ${
          text.trim()
            ? 'bg-[#FF6B00] hover:bg-[#E05E00] text-white shadow-xs'
            : 'bg-neutral-200 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-600 cursor-not-allowed'
        }`}
      >
        Submit Review & Rating
      </button>
    </div>
  );
}

function BuyerReviewForm({
  selectedOrder,
  theme,
  onSubmitted,
  onShowToast
}: {
  selectedOrder: Order;
  theme?: 'light' | 'dark';
  onSubmitted: (orderId: string) => void;
  onShowToast?: (msg: string) => void;
}) {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!text.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await api.reviews.rateCustomer({
        order_id: selectedOrder.id,
        rating,
        review: text.trim()
      });
      if (res?.status) {
        onSubmitted(selectedOrder.id);
        onShowToast?.('Buyer behaviour rating submitted!');
      } else {
        onShowToast?.(res?.message || 'Could not submit buyer rating.');
      }
    } catch (e: any) {
      onShowToast?.(e?.message || 'Could not submit buyer rating.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-[11px] text-neutral-500 leading-relaxed">
        Rate <span className="font-extrabold text-neutral-800 dark:text-neutral-200">{selectedOrder.buyerName || 'this buyer'}</span> on communication, delivery cooperation, and prompt escrow release. This contributes to their public Buyer Behaviour Score.
      </p>

      <div className="flex items-center justify-between py-1 border-b border-neutral-100 dark:border-white/[0.06]">
        <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Buyer Behaviour:</span>
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => {
            const starValue = i + 1;
            const isFilled = hoverRating !== null ? starValue <= hoverRating : starValue <= rating;
            return (
              <button
                key={i}
                type="button"
                onMouseEnter={() => setHoverRating(starValue)}
                onMouseLeave={() => setHoverRating(null)}
                onClick={() => setRating(starValue)}
                className="p-1 transition-colors cursor-pointer text-emerald-500 hover:scale-110 active:scale-95"
              >
                <Star className={`w-4 h-4 ${isFilled ? 'fill-emerald-400 text-emerald-400' : 'text-neutral-500'}`} />
              </button>
            );
          })}
        </div>
      </div>

      <textarea
        placeholder="e.g., Polite buyer, smooth delivery handover, released escrow promptly..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={`w-full p-2.5 rounded-xl text-xs font-sans min-h-16 outline-none transition-all resize-none border ${
          theme === 'dark'
            ? 'bg-[#181818] border-neutral-800 text-white focus:border-emerald-500'
            : 'bg-white border-neutral-200 text-neutral-800 focus:border-emerald-600'
        }`}
      />

      <button
        onClick={handleSubmit}
        disabled={!text.trim() || submitting}
        className={`w-full h-9 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 ${
          text.trim() && !submitting
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
            : 'bg-neutral-200 text-neutral-400 dark:bg-neutral-800 dark:text-neutral-600 cursor-not-allowed'
        }`}
      >
        {submitting ? 'Submitting...' : 'Submit Buyer Rating'}
      </button>
    </div>
  );
}

export function OrdersTab({
  orders = [],
  user,
  theme = 'light',
  currencySymbol = '₦',
  onUpdateOrderStatus,
  onSelectProduct,
  onSwitchTab,
  onShowToast,
  onAddReview,
  reviewedOrderIds = [],
  autoOpenOrderId,
  onClearAutoOpenOrder
}: OrdersTabProps) {
  const isDark = theme === 'dark';
  const isSeller = hasSellerAccess(user as any, Boolean(user));

  // Role sub-view for sellers: 'customer_orders' or 'my_purchases'
  const [sellerSubTab, setSellerSubTab] = useState<'customer_orders' | 'my_purchases'>('customer_orders');

  // Filters and search
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [sellerReviewedOrderIds, setSellerReviewedOrderIds] = useState<string[]>([]);

  // Seller sales history limit (25 / 50 / 100) & PDF email export
  const [salesPageSize, setSalesPageSize] = useState<25 | 50 | 100>(25);
  const [pdfStartDate, setPdfStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [pdfEndDate, setPdfEndDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [isEmailingPdf, setIsEmailingPdf] = useState<boolean>(false);
  const [pdfNotice, setPdfNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [sellerOrdersLimitCache, setSellerOrdersLimitCache] = useState<Order[] | null>(null);

  useEffect(() => {
    if (!isSeller || sellerSubTab !== 'customer_orders') return;
    let active = true;
    api.orders.seller({ page: 1, page_size: salesPageSize }).then((res) => {
      if (!active || !res?.status) return;
      const rawOrders = res?.data?.orders;
      if (Array.isArray(rawOrders) && rawOrders.length > 0) {
        const mapped: Order[] = rawOrders.map((o: any) => {
          const rawStatus = String(o.order_status || o.status || 'pending').toLowerCase();
          let normalizedStatus: Order['status'] = 'pending';
          if (['pending', 'created', 'paid', 'new'].includes(rawStatus)) {
            normalizedStatus = 'pending';
          } else if (rawStatus === 'accepted') {
            normalizedStatus = 'accepted';
          } else if (['in_delivery', 'processing'].includes(rawStatus)) {
            normalizedStatus = 'processing';
          } else if (['delivered_pending_inspection', 'delivered'].includes(rawStatus)) {
            normalizedStatus = 'delivered';
          } else if (rawStatus === 'completed') {
            normalizedStatus = 'completed';
          } else if (rawStatus === 'cancelled') {
            normalizedStatus = 'cancelled';
          } else if (['rejected', 'payment_failed'].includes(rawStatus)) {
            normalizedStatus = 'rejected';
          } else if (rawStatus === 'disputed') {
            normalizedStatus = 'disputed';
          } else if (['dispute_resolved', 'dispute_resolved_refunded'].includes(rawStatus)) {
            normalizedStatus = 'dispute_resolved';
          }

          return {
            id: o.order_id || String(o.id),
            date: o.created_at ? String(o.created_at).slice(0, 10) : '',
            createdAt: o.created_at,
            status: normalizedStatus,
            total: Number(o.total_price || 0),
            sellerId: o.seller_id,
            sellerName: o.buyer_name || 'Customer',
            buyerId: o.buyer_id,
            buyerName: o.buyer_name,
            recipientName: o.buyer_name || 'Customer',
            recipientPhone: o.buyer_phone || '',
            deliveryAddress: o.delivery_address || '',
            deliveryMethod: o.delivery_method || 'rider_dispatch',
            paymentMethod: o.payment_method || 'wallet',
            isSellerOrder: true,
            products: [{
              quantity: Number(o.quantity || 1),
              product: {
                id: o.listing_id || '',
                name: o.listing_title || o.title || 'Marketplaza Item',
                price: Number(o.listing_price || o.total_price || 0),
                image: o.image_url || '',
                category: '',
                marketId: '',
                marketName: '',
                sellerName: o.buyer_name || 'Customer',
                sellerId: o.seller_id || '',
                unitsSold: 0,
                isVerified: true,
                description: ''
              }
            }]
          };
        });
        setSellerOrdersLimitCache(mapped);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [isSeller, sellerSubTab, salesPageSize]);

  const handleEmailSalesPdf = async (preset: 'last_30_days' | 'custom') => {
    setPdfNotice(null);
    if (preset === 'custom' && (!pdfStartDate || !pdfEndDate || pdfStartDate > pdfEndDate)) {
      setPdfNotice({ type: 'error', message: 'Please select a valid date range.' });
      return;
    }
    setIsEmailingPdf(true);
    try {
      const payload = preset === 'last_30_days'
        ? { preset: 'last_30_days' as const }
        : { preset: 'custom' as const, start_date: pdfStartDate, end_date: pdfEndDate };
      const res = await api.orders.emailSalesHistoryPdf(payload);
      if (res?.status) {
        const msg = res?.message || 'Sales history PDF emailed to your registered email.';
        setPdfNotice({ type: 'success', message: msg });
        onShowToast?.(msg);
      } else {
        setPdfNotice({ type: 'error', message: res?.message || 'Failed to email sales history PDF.' });
      }
    } catch (err: any) {
      setPdfNotice({ type: 'error', message: err?.message || 'Failed to email sales history PDF.' });
    } finally {
      setIsEmailingPdf(false);
    }
  };

  // Safety release payment confirmation checklist state
  const [showConfirmComplete, setShowConfirmComplete] = useState<boolean>(false);
  const [confirmReceived, setConfirmReceived] = useState<boolean>(false);
  const [confirmIrreversible, setConfirmIrreversible] = useState<boolean>(false);
  const [isReleasingPayment, setIsReleasingPayment] = useState<boolean>(false);

  // Dispute submission state
  const [showDisputeForm, setShowDisputeForm] = useState<boolean>(false);
  const [disputeReason, setDisputeReason] = useState<string>('Order not delivered');
  const [disputeDescription, setDisputeDescription] = useState<string>('');
  const [disputeImage, setDisputeImage] = useState<string | null>(null);
  const [isDraggingDispute, setIsDraggingDispute] = useState<boolean>(false);
  const [isSubmittingDispute, setIsSubmittingDispute] = useState<boolean>(false);
  const [disputesByOrderId, setDisputesByOrderId] = useState<Record<string, any>>({});
  const [isRequestingRider, setIsRequestingRider] = useState<boolean>(false);
  const [pickupQrVerifyOrderId, setPickupQrVerifyOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!api.getAuthToken()) return;
    api.disputes?.myDisputes?.()
      .then((res: any) => {
        const list = res?.data?.disputes || res?.data || [];
        if (Array.isArray(list)) {
          const map: Record<string, any> = {};
          list.forEach((d: any) => {
            if (d.order_id) map[d.order_id] = d;
          });
          setDisputesByOrderId(map);
        }
      })
      .catch(() => {});
  }, []);

  // Clipboard copy state
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Auto-open order if requested via props
  useEffect(() => {
    if (autoOpenOrderId && orders.length > 0) {
      const match = orders.find(o => o.id === autoOpenOrderId);
      if (match) {
        const currentUserId = user?.id || user?.user_id;
        if (isSeller && (match.sellerId === currentUserId || match.sellerId === 'current_user' || (match as any).isSellerOrder)) {
          setSellerSubTab('customer_orders');
        } else if (isSeller) {
          setSellerSubTab('my_purchases');
        }
        setSelectedOrder(match);
        if (onClearAutoOpenOrder) {
          onClearAutoOpenOrder();
        }
      }
    }
  }, [autoOpenOrderId, orders, onClearAutoOpenOrder, isSeller, user]);

  const handleCopy = (text: string, id: string) => {
    copyToClipboard(text);
    setCopiedId(id);
    if (onShowToast) onShowToast('Copied to clipboard');
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Determine current dataset based on seller mode
  const currentOrders = useMemo(() => {
    if (!isSeller || sellerSubTab === 'my_purchases') {
      return orders;
    }
    const sellerId = user?.id || user?.user_id;
    const localSellerOrders = orders.filter(o => belongsToSeller(o, sellerId));
    if (sellerOrdersLimitCache && sellerOrdersLimitCache.length >= localSellerOrders.length) {
      return sellerOrdersLimitCache.slice(0, salesPageSize);
    }
    return localSellerOrders.slice(0, salesPageSize);
  }, [orders, isSeller, sellerSubTab, user, sellerOrdersLimitCache, salesPageSize]);

  // Filtered orders by status & query
  const filteredOrders = useMemo(() => {
    return currentOrders.filter(o => {
      // 5 Status filter tabs: All, In Escrow, Completed, Disputed, Cancelled
      if (statusFilter !== 'all') {
        if (statusFilter === 'escrow') {
          if (o.status !== 'pending' && o.status !== 'accepted' && o.status !== 'processing' && o.status !== 'in_delivery' && o.status !== 'delivered') return false;
        } else if (statusFilter === 'completed') {
          if (o.status !== 'completed') return false;
        } else if (statusFilter === 'disputed') {
          if (o.status !== 'disputed' && o.status !== 'dispute_resolved') return false;
        } else if (statusFilter === 'cancelled') {
          if (o.status !== 'cancelled' && o.status !== 'rejected') return false;
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesId = o.id.toLowerCase().includes(q);
        const matchesProduct = o.products?.some(p => p.product?.name?.toLowerCase().includes(q));
        const matchesSeller = o.sellerName?.toLowerCase().includes(q) || o.products?.some(p => p.product?.sellerName?.toLowerCase().includes(q));
        if (!matchesId && !matchesProduct && !matchesSeller) return false;
      }

      return true;
    });
  }, [currentOrders, statusFilter, searchQuery]);

  // Keep selectedOrder in sync with orders array updates
  const activeSelectedOrder = useMemo(() => {
    if (!selectedOrder) return null;
    return orders.find(o => o.id === selectedOrder.id) || selectedOrder;
  }, [selectedOrder, orders]);

  // Confirm Delivery / Release Escrow handler
  const handleConfirmDelivery = async (order: Order) => {
    setIsReleasingPayment(true);
    try {
      const result = await api.orders.confirmDelivery(order.id);
      if (!result?.status) throw new Error(result?.message || 'Unable to confirm delivery.');
      if (isOtpFreeDeliveryEnabled()) {
        trackExperimentEvent('otp_free_delivery_completed', { order_id: order.id });
      }
      if (onUpdateOrderStatus) {
        onUpdateOrderStatus(order.id, 'completed');
      }
      setSelectedOrder(prev => prev ? { ...prev, status: 'completed' } : null);
      setShowConfirmComplete(false);
      setConfirmReceived(false);
      setConfirmIrreversible(false);
      if (onShowToast) onShowToast('Delivery confirmed. Escrow payment released to seller.');
    } catch (err: any) {
      if (onShowToast) onShowToast(err?.message || 'Error confirming delivery.');
    } finally {
      setIsReleasingPayment(false);
    }
  };

  // Submit Escrow Dispute handler
  const handleSubmitDispute = async () => {
    if (!activeSelectedOrder) return;
    if (!disputeDescription.trim()) {
      alert('Please describe what happened with your order before submitting.');
      return;
    }

    setIsSubmittingDispute(true);
    try {
      const res = await api.disputes.submitIssue({
        orderID: activeSelectedOrder.id,
        userID: user?.id || user?.user_id,
        sellerID: activeSelectedOrder.sellerId || activeSelectedOrder.products?.[0]?.product?.sellerId,
        reason: disputeReason,
        description: disputeDescription.trim(),
        image: disputeImage || undefined
      });

      if (!res.status) {
        alert(res.message || 'Unable to submit report. Please try again.');
        return;
      }

      if (onUpdateOrderStatus) {
        onUpdateOrderStatus(activeSelectedOrder.id, 'disputed', {
          disputeReason,
          disputeDescription: disputeDescription.trim(),
          disputeImage: disputeImage || undefined
        });
      }

      setSelectedOrder(prev => prev ? {
        ...prev,
        status: 'disputed',
        disputeReason,
        disputeDescription: disputeDescription.trim(),
        disputeImage: disputeImage || undefined
      } : null);

      setShowDisputeForm(false);
      setDisputeDescription('');
      setDisputeImage(null);
      if (onShowToast) onShowToast('Escrow frozen. Dispute ticket registered for mediation.');
    } catch (err: any) {
      alert(err?.message || 'Network error submitting dispute ticket.');
    } finally {
      setIsSubmittingDispute(false);
    }
  };

  // Status Badge Helper for Cards
  const renderStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'completed':
        return (
          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400">
            COMPLETED
          </span>
        );
      case 'delivered':
        return (
          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono bg-teal-50 text-teal-600 dark:bg-teal-950/30 dark:text-teal-400">
            DELIVERED
          </span>
        );
      case 'disputed':
        return (
          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400">
            DISPUTED
          </span>
        );
      case 'dispute_resolved':
        return (
          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono bg-purple-50 text-purple-600 dark:bg-purple-950/30 dark:text-purple-400">
            DISPUTE RESOLVED
          </span>
        );
      case 'rejected':
        return (
          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono bg-rose-50 text-rose-600 dark:bg-rose-950/30 dark:text-rose-400">
            REJECTED
          </span>
        );
      case 'cancelled':
        return (
          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono bg-neutral-100 text-neutral-500 dark:bg-[#111] dark:text-neutral-400">
            CANCELLED
          </span>
        );
      case 'pending':
      case 'accepted':
      case 'processing':
      default:
        return (
          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono bg-orange-50 text-orange-600 dark:bg-orange-950/30 dark:text-orange-400">
            ESCROW HELD
          </span>
        );
    }
  };

  return (
    <div className={`flex-1 h-full w-full flex flex-col overflow-y-auto overflow-x-hidden select-none transition-colors duration-300 ${
      isDark ? 'bg-[#0e0e11] text-white' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* Top Header Bar */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors px-4 sm:px-6 h-16 flex items-center justify-between gap-4 ${
        isDark ? 'bg-[#121216]/95 border-neutral-800' : 'bg-white/95 border-slate-200 shadow-2xs'
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/10 border border-[#FF6B00]/20 flex items-center justify-center text-[#FF6B00]">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-extrabold text-base sm:text-lg leading-tight">
              {isSeller ? (sellerSubTab === 'customer_orders' ? 'Customer Orders' : 'My Purchases') : 'My Orders'}
            </h1>
            <p className={`text-[11px] font-medium ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
              Escrow-protected transactions and order delivery tracking
            </p>
          </div>
        </div>

        {/* Escrow Guarantee Pill */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>100% Escrow Protection</span>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-5 space-y-4 pb-28 sm:pb-24">
        {/* If an order is selected, show the full Order Details View */}
        {activeSelectedOrder ? (
          <div className={`rounded-3xl border overflow-hidden shadow-sm transition-all text-left animate-fadeIn ${
            isDark ? 'bg-[#15151a] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
          }`}>
            {/* Top Sub-Header */}
            <div className={`px-4 sm:px-6 py-3 border-b flex items-center justify-between shrink-0 ${
              isDark ? 'bg-[#18181f] border-neutral-800' : 'bg-neutral-50 border-neutral-200/80'
            }`}>
              <button
                type="button"
                onClick={() => {
                  if (showDisputeForm) {
                    setShowDisputeForm(false);
                  } else if (showConfirmComplete) {
                    setShowConfirmComplete(false);
                  } else {
                    setSelectedOrder(null);
                  }
                }}
                className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer flex items-center gap-1.5 border-0 bg-transparent py-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{showDisputeForm ? 'Back to Order Details' : showConfirmComplete ? 'Cancel Confirmation' : 'Back to Orders'}</span>
              </button>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono font-bold text-neutral-400 truncate max-w-[200px]" title={activeSelectedOrder.id}>
                  ID: {activeSelectedOrder.id}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(activeSelectedOrder.id, activeSelectedOrder.id)}
                  className="text-neutral-400 hover:text-[#FF6B00] transition-colors p-1 cursor-pointer"
                  title="Copy Order ID"
                >
                  {copiedId === activeSelectedOrder.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Dispute Form View */}
            {showDisputeForm ? (
              <div className="p-4 sm:p-6 space-y-4 text-left">
                <div className="space-y-1">
                  <h4 className="text-sm font-black uppercase tracking-wider">Report an Issue</h4>
                  <p className="text-[10px] text-neutral-500 leading-relaxed">
                    Your payment is currently held in escrow. Let us know what went wrong so we can freeze the vendor payout and investigate immediately.
                  </p>
                </div>

                {/* Order Item Summary in Dispute View */}
                <div className={`p-3 rounded-2xl border flex gap-3 items-center ${
                  isDark ? 'bg-black border-neutral-800' : 'bg-white border-neutral-200'
                }`}>
                  {activeSelectedOrder.products[0]?.product && (
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 shrink-0 border border-neutral-200/50 flex items-center justify-center">
                      <img
                        src={getSafeProductImageUrl(activeSelectedOrder.products[0].product)}
                        alt={activeSelectedOrder.products[0].product.name}
                        className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                      />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <h6 className="text-xs font-black truncate">{activeSelectedOrder.products[0]?.product?.name || 'Order Item'}</h6>
                    {activeSelectedOrder.products[0] && (
                      <div className="mt-0.5">
                        <VariantBadges
                          selectedSize={activeSelectedOrder.products[0].selectedSize}
                          selectedColor={activeSelectedOrder.products[0].selectedColor}
                          selectedVariants={activeSelectedOrder.products[0].selectedVariants}
                          size="xs"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Dispute categories */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400">Issue Category</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      'Order not delivered',
                      'Product not as described',
                      'Wrong product received',
                      'Damaged during delivery',
                      'Other issues'
                    ].map((reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => setDisputeReason(reason)}
                        className={`p-3 rounded-xl border text-[11px] font-bold text-left transition-all cursor-pointer ${
                          disputeReason === reason
                            ? 'border-[#FF6B00] bg-[#FF6B00]/5 text-[#FF6B00]'
                            : isDark
                              ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800'
                              : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                        }`}
                      >
                        {reason}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Explanation details */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400">Explain the Issue</label>
                  <textarea
                    value={disputeDescription}
                    onChange={(e) => setDisputeDescription(e.target.value)}
                    placeholder="Please provide details about what went wrong with your delivery or item..."
                    className={`w-full p-3 rounded-xl border text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#FF6B00] min-h-[100px] resize-none ${
                      isDark
                        ? 'bg-neutral-900 border-neutral-800 text-white placeholder-neutral-500'
                        : 'bg-white border-neutral-200 text-black placeholder-neutral-400'
                    }`}
                  />
                </div>

                {/* Evidence drag & drop */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-neutral-400">Optional Evidence Images</label>
                  {!disputeImage ? (
                    <div
                      onDragOver={(e) => { e.preventDefault(); setIsDraggingDispute(true); }}
                      onDragLeave={() => setIsDraggingDispute(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingDispute(false);
                        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                          const file = e.dataTransfer.files[0];
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            if (event.target?.result) setDisputeImage(event.target.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      onClick={() => {
                        const fileInput = document.getElementById('orders-tab-dispute-image-file');
                        fileInput?.click();
                      }}
                      className={`border-2 border-dashed rounded-xl p-5 text-center transition-all cursor-pointer ${
                        isDraggingDispute
                          ? 'border-[#FF6B00] bg-[#FF6B00]/5'
                          : isDark
                            ? 'border-neutral-800 bg-neutral-900 hover:bg-neutral-800 text-neutral-400'
                            : 'border-neutral-300 bg-neutral-50 hover:bg-neutral-100 text-neutral-500'
                      }`}
                    >
                      <input
                        type="file"
                        id="orders-tab-dispute-image-file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files[0]) {
                            const file = e.target.files[0];
                            const reader = new FileReader();
                            reader.onload = (event) => {
                              if (event.target?.result) setDisputeImage(event.target.result as string);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      <div className="flex flex-col items-center justify-center gap-1">
                        <span className="text-xs font-bold">Drag and drop an image here</span>
                        <span className="text-[10px] text-neutral-400">or click to browse from device</span>
                      </div>
                    </div>
                  ) : (
                    <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
                      isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
                    }`}>
                      <div className="flex items-center gap-3">
                        <img
                          src={disputeImage}
                          alt="dispute evidence"
                          className="w-12 h-12 object-cover rounded-lg border border-neutral-200"
                        />
                        <div>
                          <span className="text-[10px] font-bold text-neutral-400 block uppercase tracking-wider text-left">Evidence Attached</span>
                          <span className="text-xs font-bold truncate max-w-[150px] block text-left">Evidence_Photo.png</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDisputeImage(null)}
                        className="w-7 h-7 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-full flex items-center justify-center font-bold text-xs cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Dispute Actions */}
                <div className="pt-2 flex gap-3">
                  <button
                    type="button"
                    disabled={isSubmittingDispute}
                    onClick={handleSubmitDispute}
                    className="flex-1 h-11 bg-rose-600 hover:bg-rose-700 active:scale-[0.99] text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {isSubmittingDispute && <Loader2 className="w-4 h-4 animate-spin" />}
                    {isSubmittingDispute ? 'Freezing Escrow...' : 'Submit Issue & Freeze Escrow'}
                  </button>
                  <button
                    type="button"
                    disabled={isSubmittingDispute}
                    onClick={() => setShowDisputeForm(false)}
                    className={`px-4 h-11 border text-xs font-bold rounded-xl transition-all cursor-pointer ${
                      isDark
                        ? 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:bg-neutral-700'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              /* Standard Order Details View (Image 3) */
              <div className="p-4 sm:p-6 space-y-4">
                {/* 1. Status Badge & Tracker */}
                <div className={`p-4 rounded-2xl border text-center ${
                  isDark ? 'bg-[#121216] border-neutral-800' : 'bg-orange-50/25 border-orange-100/50'
                }`}>
                  <span className="text-[9px] font-mono uppercase tracking-widest text-neutral-400 block mb-1">Current Order Status</span>
                  <span className={`text-sm font-black uppercase tracking-wider ${
                    activeSelectedOrder.status === 'delivered' ? 'text-emerald-500' : 'text-[#FF6B00]'
                  }`}>
                    {activeSelectedOrder.status}
                  </span>
                  <div className="mt-3 flex items-center justify-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${
                      activeSelectedOrder.status === 'completed' ? 'bg-emerald-500' : 'bg-[#FF6B00] animate-pulse'
                    }`}></div>
                    <span className="text-[10px] text-neutral-500">
                      {activeSelectedOrder.status === 'completed'
                        ? 'Order delivery has been completed'
                        : activeSelectedOrder.status === 'disputed'
                          ? 'Resolution in progress'
                          : 'Seller notified about your order'}
                    </span>
                  </div>
                </div>

                {/* 2. Payment Status / Escrow Protection Badge */}
                <div className={`p-3.5 rounded-2xl border flex items-center justify-between text-xs ${
                  isDark ? 'bg-[#141418] border-neutral-800 text-white' : 'bg-[#FAFAFA] border-neutral-200 text-black'
                }`}>
                  <div className="text-left">
                    <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider block mb-0.5">Escrow Protection Status</span>
                    <span className="font-extrabold flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${
                        activeSelectedOrder.status === 'completed'
                          ? 'bg-emerald-500'
                          : activeSelectedOrder.status === 'disputed'
                            ? 'bg-rose-500'
                            : 'bg-[#FF6B00]'
                      }`}></span>
                      {activeSelectedOrder.status === 'completed' ? (
                        <span className="text-emerald-600 dark:text-emerald-400">Payment Released to Seller</span>
                      ) : activeSelectedOrder.status === 'disputed' ? (
                        <span className="text-rose-600 dark:text-rose-400">Payment Status: Frozen in Dispute</span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-500 font-extrabold">Payment Status: Secured in Escrow</span>
                      )}
                    </span>
                  </div>
                  {activeSelectedOrder.status !== 'completed' && activeSelectedOrder.status !== 'disputed' && (
                    <span className="text-[9px] font-extrabold text-emerald-600 bg-emerald-500/10 dark:bg-emerald-500/25 px-2 py-1 rounded-md uppercase tracking-wider">
                      SECURED
                    </span>
                  )}
                </div>

                {/* 3. 48-Hour Escrow Dispatch Countdown Timer */}
                <EscrowDispatchTimer
                  order={activeSelectedOrder}
                  role={getEscrowViewerRole(activeSelectedOrder, user?.id || user?.user_id, isSeller, sellerSubTab)}
                  theme={theme}
                  onRequestAutoRefund={async (orderId) => {
                    try {
                      const result = await api.orders.claimExpiredDispatchRefund(orderId);
                      if (!result?.status) throw new Error(result?.message || 'Unable to claim the escrow refund.');
                      if (onUpdateOrderStatus) {
                        await onUpdateOrderStatus(orderId, 'cancelled', {
                          cancelReason: 'Automated refund: 48-hour seller dispatch deadline expired'
                        });
                      }
                      setSelectedOrder(prev => prev ? { ...prev, status: 'cancelled' } : null);
                      onShowToast?.('Your 100% escrow refund was credited to your wallet.');
                    } catch (error: any) {
                      onShowToast?.(error?.message || 'Unable to claim the escrow refund. Please retry.');
                    }
                  }}
                />

                {/* 4. Products Section */}
                <div className="space-y-2.5">
                  <h5 className="text-[10px] font-black uppercase tracking-widest text-neutral-400 text-left">Order Items</h5>
                  {activeSelectedOrder.products.map((item, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-2xl border flex gap-3 text-left ${
                        isDark ? 'bg-black/60 border-neutral-800' : 'bg-white border-neutral-200'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 shrink-0 border border-neutral-200/40 flex items-center justify-center">
                        <img
                          src={getSafeProductImageUrl(item.product)}
                          alt={item.product.name}
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <h6 className="text-xs font-black truncate">{item.product.name}</h6>
                          <div className="mt-1">
                            <VariantBadges
                              selectedSize={item.selectedSize}
                              selectedColor={item.selectedColor}
                              selectedVariants={item.selectedVariants}
                              size="xs"
                            />
                          </div>
                          <div className="flex items-center gap-1 mt-1">
                            <span className="text-[9px] text-neutral-400">Seller: {item.product.sellerName || 'Market Seller'}</span>
                            <GenesisShieldBadge sellerId={item.product.sellerId} sellerName={item.product.sellerName} isGenesisMember={item.product.isGenesisMember} size="xs" />
                          </div>
                          {(item.isPssCleared || item.product.name.includes('(PSS 100% Cleared)') || activeSelectedOrder.isPssOrder) && (
                            <div className="mt-1">
                              <span className="inline-flex items-center gap-1 text-[9.5px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-1.5 py-0.5 rounded border border-emerald-500/20">
                                <ShieldCheck className="w-3 h-3 shrink-0" />
                                <span>100% Paid via PSS Escrow</span>
                              </span>
                            </div>
                          )}
                        </div>
                        {(() => {
                          const itemPrice = item.pssClearedPrice || item.product.pssPrice || item.product.price || 0;
                          return (
                            <div className="flex justify-between items-end mt-1 text-[11px]">
                              <span className="text-neutral-500">Qty: {item.quantity}</span>
                              <span className="font-extrabold text-[#FF6B00]">{formatPrice(itemPrice * item.quantity, currencySymbol)}</span>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  ))}
                </div>

                {/* 5. Street Dispatch Address Card */}
                <div className={`p-4 rounded-2xl border space-y-2 text-xs text-left ${
                  isDark ? 'bg-[#121216] border-neutral-800' : 'bg-neutral-50 border-neutral-200/80'
                }`}>
                  <h5 className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Street Dispatch Address</h5>
                  <div className="space-y-1.5 pt-1">
                    <p className="font-bold flex justify-between">
                      <span className="text-neutral-400">Recipient Name:</span>
                      <span className={isDark ? 'text-white' : 'text-neutral-900'}>
                        {activeSelectedOrder.recipientName || activeSelectedOrder.buyerName || ((activeSelectedOrder as any).isSellerOrder ? 'Customer' : (user?.name || 'Customer'))}
                      </span>
                    </p>
                    <p className="font-bold flex justify-between">
                      <span className="text-neutral-400">Recipient Phone:</span>
                      <span className={isDark ? 'text-white' : 'text-neutral-900'}>
                        {activeSelectedOrder.recipientPhone || ((activeSelectedOrder as any).isSellerOrder ? 'Not provided' : (user?.phone || 'Not provided'))}
                      </span>
                    </p>
                    <p className="font-bold flex justify-between gap-4">
                      <span className="text-neutral-400 shrink-0">Street Address:</span>
                      <span className={`text-right ${isDark ? 'text-white' : 'text-neutral-900'}`}>{activeSelectedOrder.address || 'Suite 4B, Lekki Phase 1, Lagos, Nigeria'}</span>
                    </p>
                  </div>
                </div>

                {/* 6. Payment Breakdown Card */}
                {(() => {
                  const orderDeliveryFee = activeSelectedOrder.deliveryFee ?? 0;
                  const isSellerPaid = activeSelectedOrder.deliveryFeePaidBy === 'seller';
                  const pssPaid = activeSelectedOrder.pssAmountPaid || 0;
                  const itemsTotal = activeSelectedOrder.products.reduce((acc, it) => {
                    const price = it.pssClearedPrice || it.product.pssPrice || it.product.price || 0;
                    return acc + (price * it.quantity);
                  }, 0);
                  const trueSubtotal = Math.max(itemsTotal, pssPaid);
                  const isPss = activeSelectedOrder.isPssOrder || pssPaid > 0 || activeSelectedOrder.products.some(p => p.isPssCleared || p.product.name.includes('(PSS 100% Cleared)'));
                  const trueTotalEscrow = Math.max(
                    activeSelectedOrder.total || 0,
                    activeSelectedOrder.totalAmount || 0,
                    trueSubtotal + (activeSelectedOrder.deliveryFeePaidBy === 'buyer' ? orderDeliveryFee : 0),
                    pssPaid + (activeSelectedOrder.checkoutAmountPaid ?? (activeSelectedOrder.deliveryFeePaidBy === 'buyer' ? orderDeliveryFee : 0))
                  );

                  return (
                    <div className={`p-4 rounded-2xl border space-y-1.5 text-xs text-left ${
                      isDark ? 'bg-[#121216] border-neutral-800' : 'bg-neutral-50 border-neutral-200/80'
                    }`}>
                      <h5 className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Payment Breakdown</h5>

                      {isPss && (
                        <div className="flex justify-between items-center bg-emerald-50 dark:bg-emerald-950/40 p-2 rounded-lg border border-emerald-200 dark:border-emerald-800/40 my-1">
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1.5 text-[11px]">
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                            Paid into Escrow via PSS:
                          </span>
                          <span className="font-mono font-black text-emerald-700 dark:text-emerald-400 text-xs">
                            {formatPrice(pssPaid || trueSubtotal, currencySymbol)}
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between pt-1">
                        <span className="text-neutral-400">Product Subtotal:</span>
                        <span className="font-bold">{formatPrice(trueSubtotal, currencySymbol)}</span>
                      </div>

                      <div className="flex justify-between">
                        <span className="text-neutral-400">Street Courier Dispatch:</span>
                        <span className="font-bold">
                          {orderDeliveryFee === 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400">FREE / Pick-Up</span>
                          ) : isSellerPaid ? (
                            <span className="text-emerald-600 dark:text-emerald-400">Paid by seller</span>
                          ) : (
                            <span>{formatPrice(orderDeliveryFee, currencySymbol)}</span>
                          )}
                        </span>
                      </div>

                      {activeSelectedOrder.checkoutAmountPaid !== undefined && activeSelectedOrder.checkoutAmountPaid > 0 && isPss && (
                        <div className="flex justify-between text-neutral-400 text-[11px]">
                          <span>Paid at Checkout (Delivery):</span>
                          <span className="font-bold text-neutral-700 dark:text-neutral-200 font-mono">
                            {formatPrice(activeSelectedOrder.checkoutAmountPaid, currencySymbol)}
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between">
                        <span className="text-neutral-400">Escrow Safeguard:</span>
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">100% Secured</span>
                      </div>

                      <div className="border-t border-dashed border-neutral-200 dark:border-neutral-800 my-1 pt-1.5 flex justify-between font-black text-[#FF6B00]">
                        <span>Total Escrow Amount:</span>
                        <span className="text-sm font-display">{formatPrice(trueTotalEscrow, currencySymbol)}</span>
                      </div>
                    </div>
                  );
                })()}

                {/* 7. Dispute Case Info Card */}
                {activeSelectedOrder.status === 'disputed' && (
                  <div className="border border-rose-500/30 bg-rose-500/5 p-4 rounded-2xl text-left space-y-2.5 animate-fadeIn">
                    <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                      <Shield className="w-4 h-4" />
                      <span className="text-[11px] font-black uppercase tracking-wider">Active Dispute Case Opened</span>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-bold flex justify-between">
                        <span className="text-neutral-400">Issue Category:</span>
                        <span className={isDark ? 'text-white' : 'text-neutral-900'}>{activeSelectedOrder.disputeReason || 'Unspecified Issue'}</span>
                      </p>
                      <p className="font-bold flex flex-col gap-1 mt-1.5">
                        <span className="text-neutral-400">Buyer Explanation:</span>
                        <span className={`p-3 rounded-xl font-medium leading-relaxed ${isDark ? 'bg-neutral-900/60 text-white' : 'bg-neutral-50 text-neutral-850'}`}>
                          {activeSelectedOrder.disputeDescription || 'No explanation provided.'}
                        </span>
                      </p>
                      {activeSelectedOrder.disputeImage && (
                        <div className="space-y-1.5 mt-2">
                          <span className="text-neutral-400 font-bold block">Attached Evidence:</span>
                          <img
                            src={activeSelectedOrder.disputeImage}
                            alt="dispute evidence"
                            className="w-24 h-24 object-cover rounded-xl border border-neutral-200"
                          />
                        </div>
                      )}
                    </div>

                    <div className="text-[10px] text-neutral-450 leading-relaxed pt-2 border-t border-rose-500/20">
                      Our regional Marketplaza escrow support is investigating. Your payment is frozen and will not be paid to the seller until resolution.
                    </div>
                  </div>
                )}

                {/* 8. Rejection Info Card */}
                {activeSelectedOrder.status === 'rejected' && (
                  <div className="border border-rose-500/30 bg-rose-500/5 p-4 rounded-2xl text-left space-y-2.5 animate-fadeIn">
                    <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                      <X className="w-4 h-4 text-rose-500" />
                      <span className="text-[11px] font-black uppercase tracking-wider">Order Rejected by Seller</span>
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-bold flex justify-between">
                        <span className="text-neutral-400">Rejection Status:</span>
                        <span className="text-rose-600 dark:text-rose-400 font-extrabold uppercase">Order Rejected</span>
                      </p>
                      <p className="font-bold flex justify-between">
                        <span className="text-neutral-400">Refund Status:</span>
                        <span className="text-emerald-600 dark:text-emerald-400 font-extrabold uppercase">100% Fully Refunded</span>
                      </p>
                      <p className="font-bold flex justify-between">
                        <span className="text-neutral-400">Refunded Amount:</span>
                        <span className={isDark ? 'text-white font-mono' : 'text-neutral-900 font-mono'}>
                          {formatPrice(activeSelectedOrder.total || activeSelectedOrder.totalAmount || 0, currencySymbol)}
                        </span>
                      </p>
                    </div>

                    <div className="text-[10px] text-neutral-450 leading-relaxed pt-2 border-t border-rose-500/20">
                      The vendor is unable to fulfill this order at this time. Your secured escrow payment has been fully deposited back into your Marketplaza Wallet.
                    </div>
                  </div>
                )}

                {/* 9. Escrow Safeguard Active Note */}
                <div className="bg-orange-50 dark:bg-[#FF6B00]/5 border border-orange-100 dark:border-[#FF6B00]/10 p-3.5 rounded-2xl flex gap-2.5 text-left">
                  <Shield className="w-5 h-5 text-[#FF6B00] shrink-0 mt-0.5" />
                  <div>
                    <h5 className="text-[10px] font-extrabold text-black dark:text-white uppercase tracking-wider">Escrow Safeguard Active</h5>
                    <p className="text-[9px] text-neutral-500 mt-0.5 leading-relaxed text-left">
                      Your payment is held securely in Marketplaza Escrow. Payout is only dispatched to vendors when package delivery matches your order details.
                    </p>
                  </div>
                </div>

                {/* 10. Action Buttons for Active Orders */}
                {(() => {
                  if (!activeSelectedOrder) return null;
                  const currentUserId = user?.id || user?.user_id || user?.marketplazaId;
                  const isViewerSeller = Boolean(
                    (activeSelectedOrder as any).isSellerOrder ||
                    (currentUserId && activeSelectedOrder.sellerId === currentUserId && activeSelectedOrder.buyerId !== currentUserId) ||
                    (isSeller && sellerSubTab === 'customer_orders' && belongsToSeller(activeSelectedOrder, currentUserId))
                  );

                  // SELLER VIEW
                  if (isViewerSeller) {
                    if (activeSelectedOrder.status === 'pending') {
                      return (
                        <div className="space-y-2.5 pt-2 text-left">
                          <div className={`p-3 rounded-xl border text-center text-xs font-semibold ${
                            isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200/80 text-amber-800'
                          }`}>
                            New customer order awaiting your acceptance.
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                if (onUpdateOrderStatus) onUpdateOrderStatus(activeSelectedOrder.id, 'accepted');
                                if (onShowToast) onShowToast(`Accepted order #${activeSelectedOrder.id}`);
                                setSelectedOrder(prev => prev ? { ...prev, status: 'accepted' } : null);
                              }}
                              className="flex-1 h-11 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                            >
                              <CheckCircle className="w-4 h-4" />
                              Accept Order
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (onUpdateOrderStatus) onUpdateOrderStatus(activeSelectedOrder.id, 'rejected');
                                if (onShowToast) onShowToast(`Rejected order #${activeSelectedOrder.id}`);
                                setSelectedOrder(prev => prev ? { ...prev, status: 'rejected' } : null);
                              }}
                              className={`px-4 h-11 border text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer ${
                                isDark ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800' : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                              }`}
                            >
                                Reject Order
                            </button>
                          </div>
                        </div>
                      );
                    }

                    if (activeSelectedOrder.status === 'accepted' || activeSelectedOrder.status === 'processing') {
                      return (
                        <div className="space-y-2.5 pt-2 text-left">
                          <div className={`p-3.5 rounded-xl border text-left space-y-1 ${
                            isDark ? 'bg-blue-500/10 border-blue-500/20 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-900'
                          }`}>
                            <div className="flex items-center gap-2 text-xs font-bold">
                              <Truck className="w-4 h-4 shrink-0 text-blue-500" />
                              <span>Order Accepted - Preparing Delivery</span>
                            </div>
                            <p className="text-[11px] leading-relaxed opacity-90">
                              Dispatch package to the buyer address. Once delivered and inspected, the buyer will release escrow funds directly into your wallet.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (onUpdateOrderStatus) onUpdateOrderStatus(activeSelectedOrder.id, 'delivered');
                              if (onShowToast) onShowToast(`Order #${activeSelectedOrder.id} marked as dispatched / delivered`);
                              setSelectedOrder(prev => prev ? { ...prev, status: 'delivered' } : null);
                            }}
                            className="w-full h-11 bg-[#FF6B00] hover:bg-[#e05e00] text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <Truck className="w-4 h-4" />
                            Mark as Dispatched / Delivered
                          </button>
                          <button
                            type="button"
                            disabled={isRequestingRider}
                            onClick={async () => {
                              setIsRequestingRider(true);
                              try {
                                const res = await api.deliveries.request({
                                  order_id: activeSelectedOrder.id,
                                  pickup_address: activeSelectedOrder.marketName || 'Seller Shop',
                                  dropoff_address: activeSelectedOrder.deliveryAddress || 'Buyer Address',
                                  delivery_fee: activeSelectedOrder.deliveryFee || 1500
                                });
                                if (onShowToast) {
                                  onShowToast(res?.status ? 'Dispatch rider requested successfully!' : (res?.message || 'Unable to request rider.'));
                                }
                              } catch {
                                if (onShowToast) onShowToast('Unable to request dispatch rider right now.');
                              } finally {
                                setIsRequestingRider(false);
                              }
                            }}
                            className={`w-full h-10 border rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                              isDark ? 'bg-neutral-900 border-neutral-700 text-neutral-200 hover:bg-neutral-800' : 'bg-white border-neutral-200 text-neutral-800 hover:bg-neutral-50'
                            }`}
                          >
                            <Truck className="w-3.5 h-3.5 text-[#FF6B00]" />
                            {isRequestingRider ? 'Requesting Rider...' : 'Request Marketplaza Dispatch Rider'}
                          </button>
                          {disputesByOrderId[activeSelectedOrder.id] && (
                            <p className="text-[11px] font-semibold text-amber-500">
                              Dispute Status: {disputesByOrderId[activeSelectedOrder.id].status || 'open'}
                            </p>
                          )}
                        </div>
                      );
                    }

                    if (activeSelectedOrder.status === 'delivered') {
                      return (
                        <div className="space-y-2.5 pt-2 text-left">
                          <div className={`p-3.5 rounded-xl border text-left space-y-1 ${
                            isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-900'
                          }`}>
                            <div className="flex items-center gap-2 text-xs font-bold">
                              <Clock className="w-4 h-4 shrink-0 text-amber-500" />
                              <span>Package Delivered - Awaiting Buyer Release</span>
                            </div>
                            <p className="text-[11px] leading-relaxed opacity-90">
                              The buyer has been notified to inspect their package. The buyer releases payment directly to your wallet upon confirmation, or it auto-releases when the timer expires.
                            </p>
                          </div>
                        </div>
                      );
                    }

                    return null;
                  }

                  // BUYER VIEW
                  if (activeSelectedOrder.status === 'pending' || activeSelectedOrder.status === 'accepted' || activeSelectedOrder.status === 'processing' || activeSelectedOrder.status === 'delivered') {
                    return (
                      <div className="space-y-2.5 pt-2">
                        {activeSelectedOrder.status === 'pending' && (
                          <div className={`p-3 rounded-xl border text-center text-xs font-semibold ${
                            isDark ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200/80 text-amber-800'
                          }`}>
                            Waiting for seller to accept your order.
                          </div>
                        )}

                        {!showConfirmComplete ? (
                          <>
                            {isShopPickupQrTotpEnabled() && activeSelectedOrder.status !== 'pending' && (
                              <button
                                type="button"
                                onClick={() => setPickupQrVerifyOrderId(activeSelectedOrder.id)}
                                className="w-full h-11 bg-[#FF6B00] hover:bg-orange-600 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <QrCode className="w-4 h-4" />
                                Scan / Enter Shop Pickup QR
                              </button>
                            )}
                            <button
                              disabled={activeSelectedOrder.status === 'pending'}
                              onClick={() => {
                                if (activeSelectedOrder.status !== 'pending') {
                                  setConfirmReceived(false);
                                  setConfirmIrreversible(false);
                                  setShowConfirmComplete(true);
                                }
                              }}
                              className={`w-full h-11 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all flex items-center justify-center gap-1.5 ${
                                activeSelectedOrder.status === 'pending'
                                  ? 'bg-emerald-600/50 opacity-50 cursor-not-allowed'
                                  : 'bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] cursor-pointer'
                              }`}
                            >
                              <CheckCircle className="w-4 h-4" />
                              Order Completed, Release Payment
                            </button>

                            <button
                              onClick={() => setShowDisputeForm(true)}
                              className={`w-full h-11 border text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                                isDark
                                  ? 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-neutral-800'
                                  : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-50'
                              }`}
                            >
                              Report an Issue
                            </button>
                          </>
                        ) : (
                          /* Mandatory Safety Checklist */
                          <div className={`p-4 rounded-2xl border text-left space-y-3.5 animate-fadeIn ${
                            isDark ? 'bg-neutral-900 border-amber-500/40' : 'bg-amber-50 border-amber-300/80 shadow-sm'
                          }`}>
                            <div className="flex items-start gap-2.5">
                              <div className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                                isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-100 text-amber-700'
                              }`}>
                                <AlertCircle className="w-5 h-5" />
                              </div>
                              <div>
                                <h5 className={`text-xs font-black uppercase tracking-wider ${isDark ? 'text-white' : 'text-neutral-900'}`}>
                                  Confirm Escrow Payment Release
                                </h5>
                                <p className={`text-[11px] mt-0.5 leading-snug font-medium ${isDark ? 'text-neutral-300' : 'text-neutral-800'}`}>
                                  Releasing payment transfers escrow funds directly to the seller. Please confirm you have inspected your delivery.
                                </p>
                              </div>
                            </div>

                            <div className={`p-3 rounded-xl border space-y-2.5 ${
                              isDark ? 'bg-neutral-950/80 border-neutral-800' : 'bg-white border-amber-200 shadow-xs'
                            }`}>
                              <label className="flex items-start gap-2.5 cursor-pointer text-xs select-none">
                                <input
                                  type="checkbox"
                                  checked={confirmReceived}
                                  onChange={(e) => setConfirmReceived(e.target.checked)}
                                  className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                                />
                                <span className={`text-[11px] font-bold leading-tight ${isDark ? 'text-neutral-200' : 'text-neutral-900'}`}>
                                  I have physically received and inspected all items in this order.
                                </span>
                              </label>

                              <div className={`border-t border-dashed ${isDark ? 'border-neutral-800' : 'border-neutral-200'}`} />

                              <label className="flex items-start gap-2.5 cursor-pointer text-xs select-none">
                                <input
                                  type="checkbox"
                                  checked={confirmIrreversible}
                                  onChange={(e) => setConfirmIrreversible(e.target.checked)}
                                  className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer shrink-0"
                                />
                                <span className={`text-[11px] font-bold leading-tight ${isDark ? 'text-neutral-200' : 'text-neutral-900'}`}>
                                  I understand that releasing payment is irreversible and transfers funds directly to the seller.
                                </span>
                              </label>
                            </div>

                            {!(confirmReceived && confirmIrreversible) && (
                              <p className={`text-[10px] font-extrabold ${isDark ? 'text-amber-400' : 'text-amber-900'}`}>
                                Please check both boxes above to enable payment release.
                              </p>
                            )}

                            {((activeSelectedOrder as any).dropoff_pin || (activeSelectedOrder as any).pickup_pin) && !isOtpFreeDeliveryEnabled() && (
                              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                                isDark ? 'bg-neutral-900 border-neutral-700 text-neutral-200' : 'bg-orange-50 border-orange-200 text-neutral-900'
                              }`}>
                                <span className="font-bold">Delivery Handoff PIN</span>
                                <span className="font-mono font-black text-sm tracking-widest text-[#FF6B00]">
                                  {(activeSelectedOrder as any).dropoff_pin || (activeSelectedOrder as any).pickup_pin}
                                </span>
                              </div>
                            )}

                            {isOtpFreeDeliveryEnabled() && (
                              <div className={`p-2.5 rounded-xl border text-[11px] font-semibold ${
                                isDark ? 'bg-emerald-950/30 border-emerald-800/50 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              }`}>
                                OTP-Free Release Active: You can release payment directly without giving a handover PIN to the delivery agent.
                              </div>
                            )}

                            <div className="flex gap-2 pt-1">
                              <button
                                disabled={!(confirmReceived && confirmIrreversible) || isReleasingPayment}
                                onClick={() => handleConfirmDelivery(activeSelectedOrder)}
                                className={`flex-1 h-10 rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 ${
                                  confirmReceived && confirmIrreversible && !isReleasingPayment
                                    ? 'bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white shadow-md cursor-pointer'
                                    : isDark
                                      ? 'bg-neutral-800 border border-neutral-700 text-neutral-500 cursor-not-allowed'
                                      : 'bg-neutral-200 border border-neutral-300 text-neutral-600 font-bold cursor-not-allowed'
                                }`}
                              >
                                {isReleasingPayment ? (
                                  <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    <span>Releasing Escrow...</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle className="w-4 h-4" />
                                    <span>Confirm & Release Payment</span>
                                  </>
                                )}
                              </button>
                              <button
                                disabled={isReleasingPayment}
                                onClick={() => {
                                  setShowConfirmComplete(false);
                                  setConfirmReceived(false);
                                  setConfirmIrreversible(false);
                                }}
                                className={`h-10 px-3.5 border text-xs font-bold rounded-xl transition-all cursor-pointer ${
                                  isDark
                                    ? 'bg-neutral-800 border-neutral-700 text-neutral-300 hover:bg-neutral-700'
                                    : 'bg-white border-neutral-300 text-neutral-800 hover:bg-neutral-100'
                                }`}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }

                  return null;
                })()}

                {/* 11. Verified Review section for completed orders (Buyer rates product/seller, Seller rates buyer) */}
                {(activeSelectedOrder.status === 'completed' || activeSelectedOrder.status === 'rejected' || activeSelectedOrder.status === 'dispute_resolved') && (() => {
                  const currentUserId = user?.id || user?.user_id || user?.marketplazaId;
                  const isViewerSeller = Boolean(
                    (activeSelectedOrder as any).isSellerOrder ||
                    (currentUserId && activeSelectedOrder.sellerId === currentUserId && activeSelectedOrder.buyerId !== currentUserId) ||
                    (isSeller && sellerSubTab === 'customer_orders' && belongsToSeller(activeSelectedOrder, currentUserId))
                  );
                  const isEligible = activeSelectedOrder.status === 'completed' || (activeSelectedOrder.status === 'dispute_resolved' && activeSelectedOrder.disputeResolution === 'keep_product');
                  const alreadyReviewed = isViewerSeller
                    ? sellerReviewedOrderIds.includes(activeSelectedOrder.id)
                    : reviewedOrderIds.includes(activeSelectedOrder.id);

                  return (
                    <div className={`p-4 rounded-2xl border text-left space-y-3 mt-3 animate-fadeIn ${
                      isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
                    }`}>
                      <div className="flex justify-between items-center pb-2 border-b border-neutral-200/40 dark:border-neutral-800">
                        <h5 className="text-[10px] font-black uppercase tracking-wider text-neutral-400">
                          {isViewerSeller ? 'Buyer Behaviour Rating' : 'Verified Product Review'}
                        </h5>
                        {alreadyReviewed && (
                          <span className="text-[9px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-extrabold uppercase">Submitted</span>
                        )}
                      </div>

                      {!isEligible ? (
                        <div className="space-y-1.5">
                          <p className="text-xs font-bold text-neutral-850 dark:text-neutral-200">Review Restricted</p>
                          <p className="text-[10px] text-neutral-500 leading-relaxed">
                            Under platform protection rules, verified ratings are only permitted for completed escrow transactions.
                          </p>
                        </div>
                      ) : alreadyReviewed ? (
                        <p className="text-xs text-neutral-500 italic">
                          {isViewerSeller
                            ? "Thank you! Your buyer behaviour rating has been recorded on this customer's profile."
                            : 'Thank you for your feedback! Your verified rating and product quality review are live on the product page.'}
                        </p>
                      ) : isViewerSeller ? (
                        isBuyerBehaviourRatingEnabled() ? (
                          <BuyerReviewForm
                            selectedOrder={activeSelectedOrder}
                            theme={theme}
                            onSubmitted={(oid) => setSellerReviewedOrderIds(prev => (prev.includes(oid) ? prev : [...prev, oid]))}
                            onShowToast={onShowToast}
                          />
                        ) : null
                      ) : (
                        <ReviewForm selectedOrder={activeSelectedOrder} onAddReview={onAddReview} theme={theme} />
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        ) : (
          /* Standard Orders List View */
          <>
            {/* Seller Sub-Navigation Switcher (Only visible for verified sellers) */}
            {isSeller && (
              <div className={`p-1 rounded-xl border flex items-center gap-1 shadow-2xs ${
                isDark ? 'bg-[#15151a] border-neutral-800' : 'bg-white border-slate-200'
              }`}>
                <button
                  type="button"
                  onClick={() => { setSellerSubTab('customer_orders'); setSelectedOrder(null); }}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    sellerSubTab === 'customer_orders'
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : isDark ? 'text-neutral-400 hover:text-white' : 'text-slate-600 hover:text-black'
                  }`}
                >
                  Customer Orders ({orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => { setSellerSubTab('my_purchases'); setSelectedOrder(null); }}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    sellerSubTab === 'my_purchases'
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : isDark ? 'text-neutral-400 hover:text-white' : 'text-slate-600 hover:text-black'
                  }`}
                >
                  My Purchases
                </button>
              </div>
            )}

            {/* Search & Filter Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Search Input */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Order ID, item title, or shop name..."
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-medium border transition-colors outline-none ${
                    isDark 
                      ? 'bg-[#15151a] border-neutral-800 text-white placeholder-neutral-500 focus:border-[#FF6B00]' 
                      : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-[#FF6B00]'
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-200 p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* 5 Filter Status Pills: All, In Escrow, Completed, Disputed, Cancelled */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'escrow', label: 'In Escrow' },
                  { id: 'completed', label: 'Completed' },
                  { id: 'disputed', label: 'Disputed' },
                  { id: 'cancelled', label: 'Cancelled' }
                ].map(f => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                      statusFilter === f.id
                        ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-2xs'
                        : isDark
                          ? 'bg-[#15151a] border-neutral-800 text-neutral-400 hover:text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:text-black'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Seller Sales History Limit (25/50/100) & PDF Email Export */}
            {isSeller && sellerSubTab === 'customer_orders' && (
              <div className={`p-3.5 rounded-2xl border space-y-3 ${
                isDark ? 'bg-[#15151a] border-neutral-800' : 'bg-white border-slate-200'
              }`}>
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider">Sales History</span>
                    <select
                      value={salesPageSize}
                      onChange={(e) => setSalesPageSize(Number(e.target.value) as 25 | 50 | 100)}
                      aria-label="Sales history display limit"
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border outline-none cursor-pointer ${
                        isDark ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    >
                      <option value={25}>First 25</option>
                      <option value={50}>First 50</option>
                      <option value={100}>First 100</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isEmailingPdf}
                      onClick={() => handleEmailSalesPdf('last_30_days')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                        isDark ? 'bg-neutral-900 border-neutral-700 text-neutral-200 hover:border-[#FF6B00]' : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#FF6B00]'
                      }`}
                    >
                      Past 30 Days PDF
                    </button>
                    <input
                      type="date"
                      value={pdfStartDate}
                      onChange={(e) => setPdfStartDate(e.target.value)}
                      max={pdfEndDate || undefined}
                      aria-label="Sales history start date"
                      className={`px-2.5 py-1.5 rounded-lg text-xs border outline-none ${
                        isDark ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                    <span className="text-[11px] text-neutral-400">to</span>
                    <input
                      type="date"
                      value={pdfEndDate}
                      onChange={(e) => setPdfEndDate(e.target.value)}
                      min={pdfStartDate || undefined}
                      max={new Date().toISOString().split('T')[0]}
                      aria-label="Sales history end date"
                      className={`px-2.5 py-1.5 rounded-lg text-xs border outline-none ${
                        isDark ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                    <button
                      type="button"
                      disabled={isEmailingPdf}
                      onClick={() => handleEmailSalesPdf('custom')}
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#FF6B00] hover:bg-orange-600 text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isEmailingPdf ? 'Sending PDF...' : 'Email PDF'}
                    </button>
                  </div>
                </div>

                {pdfNotice && (
                  <div className={`px-3 py-2 rounded-xl text-xs border ${
                    pdfNotice.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                  }`}>
                    {pdfNotice.message}
                  </div>
                )}
              </div>
            )}

            {/* Orders Cards Listing (Matching Image 2 design) */}
            {filteredOrders.length === 0 ? (
              <div className={`p-8 sm:p-12 rounded-2xl border text-center space-y-3.5 shadow-2xs ${
                isDark ? 'bg-[#15151a] border-neutral-800' : 'bg-white border-slate-200'
              }`}>
                <div className="w-14 h-14 rounded-2xl bg-[#FF6B00]/10 border border-[#FF6B00]/20 flex items-center justify-center text-[#FF6B00] mx-auto">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-base">No Orders Found</h3>
                  <p className={`text-xs max-w-sm mx-auto mt-1 leading-relaxed ${isDark ? 'text-neutral-400' : 'text-slate-500'}`}>
                    {searchQuery || statusFilter !== 'all'
                      ? 'No orders match your search or filter criteria. Try selecting another tab or clearing your search.'
                      : 'You have not placed any orders yet. Discover authentic market listings protected with 100% escrow.'}
                  </p>
                </div>
                {onSwitchTab && (
                  <button
                    type="button"
                    onClick={() => onSwitchTab('home')}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-orange-600 text-white shadow-md transition-all cursor-pointer"
                  >
                    Explore Physical Markets
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredOrders.map(order => {
                  const mainProduct = order.products?.[0]?.product;
                  const quantity = order.products?.[0]?.quantity || 1;
                  const otherItemsCount = (order.products?.length || 1) - 1;
                  const orderDate = order.date || (order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'Just Now');
                  const orderTotal = Math.max(
                    order.total || 0,
                    order.totalAmount || 0,
                    (order.pssAmountPaid || 0) + (order.checkoutAmountPaid || 0)
                  );

                  return (
                    <div
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className={`border rounded-2xl p-4 transition-all cursor-pointer flex gap-4 text-left ${
                        isDark
                          ? 'bg-[#121216] border-neutral-800/80 hover:bg-neutral-800/50 hover:border-neutral-700 text-white'
                          : 'bg-white border-neutral-200/70 hover:bg-neutral-50 hover:border-neutral-300 text-black shadow-2xs'
                      }`}
                    >
                      {/* Product Thumbnail */}
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-neutral-100 dark:bg-neutral-800 shrink-0 border border-neutral-200/40 flex items-center justify-center">
                        <img
                          src={getSafeProductImageUrl(mainProduct)}
                          alt={mainProduct ? mainProduct.name : 'Product'}
                          className="w-full h-full object-cover"
                          onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
                        />
                      </div>

                      {/* Card Content */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div className="space-y-0.5">
                          {/* Order ID & Status Badge */}
                          <div className="flex justify-between items-start gap-1">
                            <span className="text-[10px] text-neutral-400 font-mono font-bold truncate max-w-[180px]" title={order.id}>
                              {order.id}
                            </span>
                            {renderStatusBadge(order.status)}
                          </div>

                          {/* Product Title */}
                          <h4 className="text-xs font-black truncate">{mainProduct ? mainProduct.name : 'Order Item'}</h4>

                          {/* Variant Badges */}
                          {order.products?.[0] && (
                            <div className="py-0.5">
                              <VariantBadges
                                selectedSize={order.products[0].selectedSize}
                                selectedColor={order.products[0].selectedColor}
                                selectedVariants={order.products[0].selectedVariants}
                                size="xs"
                              />
                            </div>
                          )}

                          {/* Seller & Genesis Badge */}
                          <p className="text-[10px] text-neutral-400 font-bold flex items-center gap-1">
                            {isSeller && sellerSubTab === 'customer_orders' ? (
                              <span>Buyer: <span className={isDark ? 'text-neutral-300' : 'text-neutral-700'}>{order.buyerName || 'Customer'}</span></span>
                            ) : (
                              <span>Seller: <span className={isDark ? 'text-neutral-300' : 'text-neutral-700'}>{order.sellerName || mainProduct?.sellerName || 'Market Seller'}</span></span>
                            )}
                            {mainProduct && (
                              <GenesisShieldBadge sellerId={mainProduct.sellerId} sellerName={mainProduct.sellerName} isGenesisMember={mainProduct.isGenesisMember} size="xs" />
                            )}
                          </p>

                          {/* Quantity */}
                          <p className="text-[10px] text-neutral-450 font-bold">
                            Qty: <span className={isDark ? 'text-neutral-300' : 'text-neutral-700'}>{quantity}{otherItemsCount > 0 ? ` (+${otherItemsCount} more)` : ''}</span>
                          </p>

                          {/* Escrow Dispatch Timer Badge for Pre-Dispatch Orders */}
                          {(order.status === 'pending' || order.status === 'accepted') && (
                            <div className="pt-1.5">
                              <EscrowDispatchTimer order={order} role="buyer" compact theme={theme} />
                            </div>
                          )}

                          {/* PSS Badge if PSS order */}
                          {(order.isPssOrder || (order.pssAmountPaid && order.pssAmountPaid > 0) || order.products?.some(p => p.isPssCleared || p.product?.name?.includes('(PSS 100% Cleared)'))) && (
                            <div className="flex items-center gap-1 mt-1.5 px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20 w-fit">
                              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>Paid into Escrow via PSS: {formatPrice(order.pssAmountPaid || orderTotal, currencySymbol)}</span>
                            </div>
                          )}
                        </div>

                        {/* Bottom Row: Date on Left, Total Escrow on Right */}
                        <div className="flex justify-between items-end mt-2 pt-2 border-t border-dashed border-neutral-150 dark:border-neutral-800">
                          <span className="text-[10px] text-neutral-400 font-mono">{orderDate}</span>
                          <div className="text-right">
                            <span className="text-[9px] text-neutral-400 block font-medium">Total Escrow</span>
                            <span className="text-xs font-black text-[#FF6B00] font-mono">
                              {formatPrice(orderTotal, currencySymbol)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
      {pickupQrVerifyOrderId && (
        <BuyerScanPickupQrModal
          orderId={pickupQrVerifyOrderId}
          onClose={() => setPickupQrVerifyOrderId(null)}
          onVerified={(msg) => {
            const verifiedId = pickupQrVerifyOrderId;
            setPickupQrVerifyOrderId(null);
            // The pickup scan already completed the order on the server; reflect it here
            onUpdateOrderStatus?.(verifiedId, 'completed');
            onShowToast?.(msg);
          }}
          theme={isDark ? 'dark' : 'light'}
        />
      )}
    </div>
  );
}

export default OrdersTab;

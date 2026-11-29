import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Filter, MapPin, Store, Tag, Clock, 
  ShieldCheck, CheckCircle2, MessageSquare, ArrowRight, X, AlertCircle, Sparkles, Send, User, Lock
} from 'lucide-react';
import { ProductRequest, RequestQuote, AuthState } from '../types';
import api from '../services/apiClient';

interface RequestsTabProps {
  authState: AuthState;
  currencySymbol: string;
  theme: string;
  onShowToast: (msg: string) => void;
  onRequireAuth?: () => void;
  onAcceptQuote?: (request: ProductRequest, quote: RequestQuote) => void;
}

export function RequestsTab({
  authState,
  currencySymbol,
  theme,
  onShowToast,
  onRequireAuth,
  onAcceptQuote
}: RequestsTabProps) {
  const [activeSubTab, setActiveSubTab] = useState<'browse' | 'my_requests'>('browse');
  const [requests, setRequests] = useState<ProductRequest[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Post Demand Modal state
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [customCategory, setCustomCategory] = useState<string>('');
  const [formData, setFormData] = useState({
    title: '',
    category: 'Phones & Tablets',
    budget: '',
    target_market: 'Alaba International Market',
    state: 'Lagos',
    lga: 'Ojo',
    urgency: 'immediate' as 'immediate' | 'few_days' | 'flexible',
    description: '',
    user_name: authState.user?.name || '',
    user_phone: ''
  });

  // Quote Submission Modal state (for vendors)
  const [selectedRequestForQuote, setSelectedRequestForQuote] = useState<ProductRequest | null>(null);
  const [quotePrice, setQuotePrice] = useState<string>('');
  const [quoteTimeline, setQuoteTimeline] = useState<string>('Same Day');
  const [quoteMessage, setQuoteMessage] = useState<string>('');
  const [isSubmittingQuote, setIsSubmittingQuote] = useState<boolean>(false);
  const [requiresSubscription, setRequiresSubscription] = useState<boolean>(false);
  const [subscriptionMessage, setSubscriptionMessage] = useState<string>('');
  const [quotaDetails, setQuotaDetails] = useState<{ max_demands: number; max_bids: number; bids_used: number; is_premium?: boolean } | null>(null);

  // View Quotes Modal state (for request owner)
  const [activeRequestQuotes, setActiveRequestQuotes] = useState<{ request: ProductRequest; quotes: RequestQuote[] } | null>(null);
  const [isLoadingQuotes, setIsLoadingQuotes] = useState<boolean>(false);

  const categories = [
    'All',
    'Phones & Tablets',
    'Electronics & Gadgets',
    'Fashion & Footwear',
    'Foodstuffs & Groceries',
    'Beauty & Personal Care',
    'Home & Furniture',
    'Generators & Solar',
    'Automotive & Tools'
  ];

  const fetchRequests = async () => {
    setIsLoading(true);
    try {
      if (activeSubTab === 'my_requests' && authState.isAuthenticated) {
        const res = await api.requests.myRequests();
        if (res.status && res.data?.requests) {
          setRequests(res.data.requests);
        } else {
          setRequests([]);
        }
      } else {
        const params: any = {};
        if (selectedCategory !== 'All') params.category = selectedCategory;
        if (searchQuery.trim()) params.q = searchQuery.trim();
        if (authState.user?.sellerRole) params.seller_view = 1;
        const res = await api.requests.all(params);
        if (res.status) {
          if (res.data?.requires_subscription) {
            setRequiresSubscription(true);
            setSubscriptionMessage(res.message || 'Access to buyer demands requires a Seller Subscription tier.');
          } else {
            setRequiresSubscription(false);
          }
          if (res.data?.quota) {
            setQuotaDetails(res.data.quota);
          }
          setRequests(res.data?.requests || []);
        } else {
          setRequests([]);
        }
      }
    } catch {
      setRequests([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [activeSubTab, selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRequests();
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authState.isAuthenticated) {
      if (onRequireAuth) onRequireAuth();
      onShowToast('Please sign in or create an account to post a product demand');
      return;
    }
    if (!formData.title.trim()) {
      onShowToast('Please enter an item name or description');
      return;
    }

    setIsSubmitting(true);
    try {
      const resolvedCategory = formData.category === 'Other' && customCategory.trim() 
        ? customCategory.trim() 
        : formData.category;

      const res = await api.requests.create({
        title: formData.title.trim(),
        category: resolvedCategory,
        budget: Number(formData.budget) || 0,
        target_market: formData.target_market,
        state: formData.state,
        lga: formData.lga,
        urgency: formData.urgency,
        description: formData.description.trim(),
        user_name: authState.user?.name || formData.user_name || 'Guest Buyer',
        user_phone: formData.user_phone.trim() || undefined
      });

      if (res.status) {
        onShowToast('Product demand posted! Vendors will submit direct quotes.');
        setShowCreateModal(false);
        setCustomCategory('');
        setFormData({
          title: '',
          category: 'Phones & Tablets',
          budget: '',
          target_market: 'Alaba International Market',
          state: 'Lagos',
          lga: 'Ojo',
          urgency: 'immediate',
          description: '',
          user_name: authState.user?.name || '',
          user_phone: ''
        });
        fetchRequests();
      } else {
        onShowToast(res.message || 'Unable to submit request');
      }
    } catch (err: any) {
      onShowToast(err.message || 'Error creating request');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenQuoteModal = (req: ProductRequest) => {
    if (!authState.isAuthenticated && onRequireAuth) {
      onRequireAuth();
      return;
    }
    if (authState.user?.id && req.user_id && authState.user.id === req.user_id) {
      onShowToast('You cannot submit a quote on your own demand request.');
      return;
    }
    if (requiresSubscription || (authState.user?.sellerRole && authState.user.sellerRole !== 'premium')) {
      onShowToast('Submitting bids for buyer demands requires a Seller Subscription tier. Please upgrade in Seller Studio.');
      return;
    }
    if (quotaDetails && quotaDetails.max_bids > 0 && quotaDetails.bids_used >= quotaDetails.max_bids) {
      onShowToast(`You have reached your limit of ${quotaDetails.max_bids} bids for this billing cycle. Please upgrade your store tier.`);
      return;
    }
    setSelectedRequestForQuote(req);
    setQuotePrice('');
    setQuoteTimeline('1-2 days');
    setQuoteMessage('');
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequestForQuote) return;
    if (!quotePrice || Number(quotePrice) <= 0) {
      onShowToast('Please enter a valid quote price');
      return;
    }

    setIsSubmittingQuote(true);
    try {
      const res = await api.requests.submitBid({
        request_id: selectedRequestForQuote.request_id,
        quoted_price: Number(quotePrice),
        delivery_timeline: quoteTimeline,
        message: quoteMessage.trim()
      });

      if (res.status) {
        onShowToast('Bid submitted successfully to buyer!');
        setSelectedRequestForQuote(null);
        fetchRequests();
      } else {
        onShowToast(res.message || 'Unable to submit bid');
      }
    } catch (err: any) {
      onShowToast(err.message || 'Error submitting bid');
    } finally {
      setIsSubmittingQuote(false);
    }
  };

  const handleViewQuotes = async (req: ProductRequest) => {
    setIsLoadingQuotes(true);
    try {
      const res = await api.requests.getQuotes(req.request_id);
      if (res.status && res.data?.quotes) {
        setActiveRequestQuotes({ request: req, quotes: res.data.quotes });
      } else {
        setActiveRequestQuotes({ request: req, quotes: [] });
      }
    } catch {
      setActiveRequestQuotes({ request: req, quotes: [] });
    } finally {
      setIsLoadingQuotes(false);
    }
  };

  return (
    <div className={`flex-1 overflow-y-auto ${theme === 'dark' ? 'bg-[#0B0B0E] text-white' : 'bg-neutral-50 text-neutral-900'}`}>
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Header Hero Banner */}
        <div className={`p-6 sm:p-8 rounded-3xl border mb-6 transition-all relative overflow-hidden ${
          theme === 'dark'
            ? 'bg-gradient-to-r from-[#171720] via-[#14141A] to-[#1F1712] border-white/10 shadow-2xl'
            : 'bg-gradient-to-r from-orange-50/90 via-white to-amber-50/80 border-orange-200/70 shadow-sm'
        }`}>
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF6B00]/10 border border-[#FF6B00]/30 text-[#FF6B00] text-xs font-bold mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Demand & Direct Quotes Marketplace</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-display font-black tracking-tight mb-2">
                Can't find an item? Post a Demand.
              </h1>
              <p className="text-sm text-neutral-400">
                Tell verified merchants from Alaba International, Balogun, and Mile 12 what you need. Merchants submit direct competitive price quotes protected by escrow.
              </p>
            </div>

            <button
              onClick={() => {
                if (!authState.isAuthenticated) {
                  if (onRequireAuth) onRequireAuth();
                  onShowToast('Please sign in or create an account to post a product demand');
                  return;
                }
                setShowCreateModal(true);
              }}
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-[#FF6B00] hover:bg-[#E56000] text-white font-bold text-sm shadow-xl hover:shadow-orange-500/25 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
              <span>Post New Request</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs & Search Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2 border-b sm:border-b-0 pb-2 sm:pb-0">
            <button
              onClick={() => setActiveSubTab('browse')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'browse'
                  ? 'bg-[#FF6B00] text-white shadow-xs'
                  : theme === 'dark' ? 'text-neutral-400 hover:text-white hover:bg-neutral-900' : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              Browse Open Demands
            </button>
            <button
              onClick={() => {
                if (!authState.isAuthenticated && onRequireAuth) {
                  onRequireAuth();
                  return;
                }
                setActiveSubTab('my_requests');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'my_requests'
                  ? 'bg-[#FF6B00] text-white shadow-xs'
                  : theme === 'dark' ? 'text-neutral-400 hover:text-white hover:bg-neutral-900' : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              My Requests
            </button>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search requested items, markets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full pl-9 pr-4 py-2 text-xs rounded-xl border focus:outline-none transition-all ${
                theme === 'dark'
                  ? 'bg-[#15151B] border-neutral-800 text-white placeholder-neutral-500 focus:border-[#FF6B00]/60'
                  : 'bg-white border-neutral-200 text-neutral-900 placeholder-neutral-400 focus:border-[#FF6B00]/60'
              }`}
            />
          </form>
        </div>

        {/* Categories Bar */}
        {activeSubTab === 'browse' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-4">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#FF6B00] text-white shadow-xs'
                      : theme === 'dark'
                        ? 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
                        : 'bg-white text-neutral-600 hover:text-neutral-900 border border-neutral-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        )}

        {/* Requests List */}
        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-[#FF6B00]/20 border-t-[#FF6B00] rounded-full animate-spin" />
            <p className="text-xs text-neutral-400 font-medium">Loading open demands...</p>
          </div>
        ) : requests.length === 0 ? (
          <div className={`p-12 text-center rounded-3xl border flex flex-col items-center justify-center ${
            theme === 'dark' ? 'bg-[#141418] border-neutral-800/80' : 'bg-white border-neutral-200'
          }`}>
            <div className="w-14 h-14 rounded-2xl bg-neutral-800/50 flex items-center justify-center text-neutral-400 mb-3">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="font-bold text-base mb-1">No Product Demands Found</h3>
            <p className="text-xs text-neutral-400 max-w-sm mb-5">
              {activeSubTab === 'my_requests'
                ? "You haven't posted any product demands yet. Click below to request what you need."
                : "No open buyer requests matching your selected category. Be the first to post a request!"}
            </p>
            <button
              onClick={() => {
                if (!authState.isAuthenticated) {
                  if (onRequireAuth) onRequireAuth();
                  onShowToast('Please sign in or create an account to post a product demand');
                  return;
                }
                setShowCreateModal(true);
              }}
              className="px-5 py-2.5 bg-[#FF6B00] text-white rounded-xl text-xs font-bold shadow-md cursor-pointer hover:bg-[#E56000]"
            >
              Post a Product Request
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {quotaDetails && (
              <div className={`flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-2xl border text-xs ${
                theme === 'dark' ? 'bg-[#141418] border-neutral-800' : 'bg-white border-slate-200'
              }`}>
                <div className="flex items-center gap-2">
                  <span className="text-neutral-400 font-bold uppercase tracking-wider text-[10px]">Bidding Quota:</span>
                  <span className="font-extrabold text-[#FF6B00] font-display">
                    {quotaDetails.bids_used} / {quotaDetails.max_bids} bids placed
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-neutral-400 font-bold uppercase tracking-wider text-[10px]">Demands Limit:</span>
                  <span className="font-extrabold text-emerald-500 font-display">
                    {requests.length} of {quotaDetails.max_demands} max
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {requests.map((req) => (
              <div
                key={req.request_id}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between hover:border-[#FF6B00]/50 hover:shadow-lg ${
                  theme === 'dark' ? 'bg-[#14141A] border-white/[0.08] text-white' : 'bg-white border-neutral-200 text-neutral-900'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-neutral-800 text-neutral-300 text-[10px] font-bold">
                      {req.category}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      req.status === 'open'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : req.status === 'quoted'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-neutral-800 text-neutral-400'
                    }`}>
                      {req.status === 'open' ? 'Awaiting Quotes' : `${req.bids_count} Quotes Received`}
                    </span>
                  </div>

                  <h3 className="font-bold text-base leading-snug line-clamp-2 mb-2">
                    {req.title}
                  </h3>

                  {req.description && (
                    <p className="text-xs text-neutral-400 line-clamp-3 mb-3">
                      {req.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400 mb-4">
                    <div className="flex items-center gap-1">
                      <Store className="w-3.5 h-3.5 text-[#FF6B00]" />
                      <span>{req.target_market || req.state}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-neutral-500" />
                      <span className="capitalize">{req.urgency}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-neutral-800/80 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] text-neutral-400 uppercase font-bold block">Target Budget</span>
                    <span className="text-base font-black font-display text-emerald-400">
                      {req.budget > 0 ? `${currencySymbol}${Number(req.budget).toLocaleString()}` : 'Negotiable'}
                    </span>
                  </div>

                  {activeSubTab === 'my_requests' || (authState.user?.id && req.user_id && authState.user.id === req.user_id) ? (
                    <button
                      onClick={() => handleViewQuotes(req)}
                      className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold cursor-pointer transition-colors"
                    >
                      View Quotes ({req.bids_count})
                    </button>
                  ) : (
                    <button
                      onClick={() => handleOpenQuoteModal(req)}
                      className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#E56000] text-white text-xs font-bold cursor-pointer shadow-md active:scale-95 transition-all"
                    >
                      Submit Quote
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
        )}

      </div>

      {/* Post Demand / Item Request Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className={`relative w-full max-w-lg rounded-3xl border p-6 sm:p-8 max-h-[90vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-[#15151B] border-white/10 text-white' : 'bg-white border-neutral-200 text-neutral-900 shadow-2xl'
          }`}>
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-neutral-800 text-neutral-400 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-5">
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FF6B00]/10 text-[#FF6B00] text-[10px] font-bold uppercase tracking-wider mb-2">
                Buyer Demand Form
              </div>
              <h2 className="text-xl font-display font-black tracking-tight">Post a Product Demand</h2>
              <p className="text-xs text-neutral-400 mt-1">
                Verified merchants across physical markets will receive this and quote directly.
              </p>
            </div>

            <form onSubmit={handleCreateRequest} className="space-y-4">
              <div>
                <label className="text-xs font-bold block mb-1.5">What are you looking for? *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Original iPhone 15 Pro Max 256GB or Wholesale Jos Tomatoes"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none ${
                    theme === 'dark' ? 'bg-[#1D1D25] border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1.5">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border focus:outline-none ${
                      theme === 'dark' ? 'bg-[#1D1D25] border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                    }`}
                  >
                    {categories.filter(c => c !== 'All' && c !== 'Other').map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    <option value="Other">Other (Specify custom category)</option>
                  </select>
                  {formData.category === 'Other' && (
                    <input
                      type="text"
                      placeholder="Specify product category..."
                      value={customCategory}
                      onChange={(e) => setCustomCategory(e.target.value)}
                      className={`w-full mt-2 px-3 py-2 rounded-xl text-xs border focus:outline-none ${
                        theme === 'dark' ? 'bg-[#1D1D25] border-neutral-700 text-white placeholder-neutral-500' : 'bg-neutral-50 border-neutral-300 text-neutral-900 placeholder-neutral-400'
                      }`}
                      required
                    />
                  )}
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1.5">Target Budget ({currencySymbol})</label>
                  <input
                    type="number"
                    placeholder="e.g. 150000"
                    value={formData.budget}
                    onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none ${
                      theme === 'dark' ? 'bg-[#1D1D25] border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1.5">Preferred Market Hub</label>
                  <input
                    type="text"
                    placeholder="e.g. Alaba International, Balogun, etc."
                    value={formData.target_market}
                    onChange={(e) => setFormData({ ...formData, target_market: e.target.value })}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none ${
                      theme === 'dark' ? 'bg-[#1D1D25] border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="text-xs font-bold block mb-1.5">Urgency</label>
                  <select
                    value={formData.urgency}
                    onChange={(e) => setFormData({ ...formData, urgency: e.target.value as any })}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs border focus:outline-none ${
                      theme === 'dark' ? 'bg-[#1D1D25] border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                    }`}
                  >
                    <option value="immediate">Immediate (Need today)</option>
                    <option value="few_days">Within 2-3 Days</option>
                    <option value="flexible">Flexible / Exploring Deals</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold block mb-1.5">Detailed Description / Specifications</label>
                <textarea
                  rows={3}
                  placeholder="Specify model, color, size, condition, or quantity required..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none ${
                    theme === 'dark' ? 'bg-[#1D1D25] border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                />
              </div>

              {!authState.isAuthenticated && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs">
                  <div className="font-bold text-amber-400 mb-1">Guest Buyer Contact</div>
                  <input
                    type="tel"
                    placeholder="Phone number for vendor quotes notifications..."
                    value={formData.user_phone}
                    onChange={(e) => setFormData({ ...formData, user_phone: e.target.value })}
                    className={`w-full px-3 py-2 rounded-xl text-xs border mt-1 ${
                      theme === 'dark' ? 'bg-[#15151B] border-neutral-700 text-white' : 'bg-white border-neutral-300'
                    }`}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-2xl bg-[#FF6B00] hover:bg-[#E56000] text-white font-bold text-sm shadow-xl active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? 'Posting Demand...' : 'Post Demand to Markets'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Submit Quote Modal (for sellers) */}
      {selectedRequestForQuote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className={`relative w-full max-w-md rounded-3xl border p-6 ${
            theme === 'dark' ? 'bg-[#15151B] border-white/10 text-white' : 'bg-white border-neutral-200 text-neutral-900 shadow-2xl'
          }`}>
            <button
              onClick={() => setSelectedRequestForQuote(null)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-neutral-800 text-neutral-400 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B00]">Merchant Direct Quote</span>
              <h2 className="text-lg font-bold mt-1 line-clamp-1">{selectedRequestForQuote.title}</h2>
              <p className="text-xs text-neutral-400">
                Buyer Target: {selectedRequestForQuote.budget > 0 ? `${currencySymbol}${(selectedRequestForQuote.budget ?? 0).toLocaleString()}` : 'Negotiable'}
              </p>
            </div>

            <form onSubmit={handleSubmitQuote} className="space-y-3.5">
              <div>
                <label className="text-xs font-bold block mb-1">Your Quoted Price ({currencySymbol}) *</label>
                <input
                  type="number"
                  required
                  placeholder="Enter your final selling price..."
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none ${
                    theme === 'dark' ? 'bg-[#1D1D25] border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                />
              </div>

              <div>
                <label className="text-xs font-bold block mb-1">Fulfillment Timeline</label>
                <select
                  value={quoteTimeline}
                  onChange={(e) => setQuoteTimeline(e.target.value)}
                  className={`w-full px-3 py-2.5 rounded-xl text-xs border focus:outline-none ${
                    theme === 'dark' ? 'bg-[#1D1D25] border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                >
                  <option value="Same Day Pickup / Dispatch">Same Day Pickup / Dispatch</option>
                  <option value="24 Hours">24 Hours</option>
                  <option value="1-2 Days">1-2 Days</option>
                  <option value="3-5 Days">3-5 Days</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold block mb-1">Message to Buyer</label>
                <textarea
                  rows={2}
                  placeholder="Confirm condition, warranty, or market shop address..."
                  value={quoteMessage}
                  onChange={(e) => setQuoteMessage(e.target.value)}
                  className={`w-full px-3.5 py-2 rounded-xl text-xs border focus:outline-none ${
                    theme === 'dark' ? 'bg-[#1D1D25] border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-300 text-neutral-900'
                  }`}
                />
              </div>

              <div className="flex items-center gap-1.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-400">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Buyer funds will be locked in Escrow upon quote acceptance.</span>
              </div>

              <button
                type="submit"
                disabled={isSubmittingQuote}
                className="w-full py-3.5 rounded-2xl bg-[#FF6B00] hover:bg-[#E56000] text-white font-bold text-sm shadow-xl active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                {isSubmittingQuote ? 'Submitting...' : 'Send Quote to Buyer'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* View Quotes Modal (for request creator) */}
      {activeRequestQuotes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className={`relative w-full max-w-lg rounded-3xl border p-6 max-h-[85vh] overflow-y-auto ${
            theme === 'dark' ? 'bg-[#15151B] border-white/10 text-white' : 'bg-white border-neutral-200 text-neutral-900 shadow-2xl'
          }`}>
            <button
              onClick={() => setActiveRequestQuotes(null)}
              className="absolute top-5 right-5 p-2 rounded-full hover:bg-neutral-800 text-neutral-400 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6B00]">Quotes for Your Demand</span>
              <h2 className="text-base font-bold mt-0.5 line-clamp-1">{activeRequestQuotes.request.title}</h2>
            </div>

            {activeRequestQuotes.quotes.length === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-400">
                No vendors have submitted quotes for this item yet.
              </div>
            ) : (
              <div className="space-y-3">
                {activeRequestQuotes.quotes.map((q) => (
                  <div
                    key={q.quote_id}
                    className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                      theme === 'dark' ? 'bg-[#1C1C24] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-xs">
                        <Store className="w-3.5 h-3.5 text-[#FF6B00]" />
                        <span>{q.vendor_name}</span>
                        <CheckCircle2 className="w-3 h-3 text-blue-400" />
                      </div>
                      <div className="text-[11px] text-neutral-400 mt-0.5">
                        Fulfillment: {q.delivery_timeline}
                      </div>
                      {q.message && (
                        <p className="text-[11px] text-neutral-300 mt-1 italic">
                          "{q.message}"
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-base font-black text-emerald-400">
                        {currencySymbol}{Number(q.quoted_price).toLocaleString()}
                      </div>
                      {q.status === 'accepted' ? (
                        <span className="mt-1 inline-block px-3 py-1 rounded-lg bg-emerald-600/15 text-emerald-500 text-[11px] font-bold">
                          Paid in Escrow
                        </span>
                      ) : q.status === 'rejected' || activeRequestQuotes.request.status === 'fulfilled' || activeRequestQuotes.request.status === 'cancelled' ? (
                        <span className="mt-1 inline-block px-3 py-1 rounded-lg bg-neutral-500/15 text-neutral-400 text-[11px] font-bold">
                          Closed
                        </span>
                      ) : (
                      <button
                        onClick={() => {
                          if (onAcceptQuote) {
                            onAcceptQuote(activeRequestQuotes.request, q);
                          } else {
                            onShowToast(`Accepting quote from ${q.vendor_name}... Opening Escrow Checkout`);
                          }
                          setActiveRequestQuotes(null);
                        }}
                        className="mt-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer transition-colors"
                      >
                        Accept & Pay
                      </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

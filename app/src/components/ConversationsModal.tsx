import React, { useState, useEffect } from 'react';
import { 
  X, 
  MessageSquare, 
  Search, 
  Clock, 
  ShoppingBag, 
  ChevronRight, 
  RefreshCw,
  User,
  ShieldCheck
} from 'lucide-react';
import api from '../services/apiClient';
import { Product } from '../types';

export interface ConversationItem {
  chat_id: string;
  listing_id?: string | null;
  status: string;
  last_message_at: string;
  partner_id: string;
  partner_name: string;
  partner_email?: string;
  partner_phone?: string;
  partner_tier?: string;
  listing_title?: string | null;
  listing_price?: string | number | null;
  listing_media?: string | null;
  last_message?: string | null;
  unread_count?: number;
}

interface ConversationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectConversation: (partner: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    marketplazaId?: string;
    isVerified?: boolean;
    verificationTier?: string;
  }, product?: Product | null, chatId?: string) => void;
  theme?: 'light' | 'dark';
  currencySymbol?: string;
  products?: Product[];
}

export function ConversationsModal({
  isOpen,
  onClose,
  onSelectConversation,
  theme = 'light',
  currencySymbol = '₦',
  products = []
}: ConversationsModalProps) {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const fetchConversations = async (silent = false) => {
    if (!silent) setLoading(true);
    else setIsRefreshing(true);

    try {
      const res = await api.chats.myConversations();
      if (res.status && res.data) {
        const list = Array.isArray(res.data.conversations) 
          ? res.data.conversations 
          : (Array.isArray(res.data) ? res.data : []);
        setConversations(list);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchConversations();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  const filteredConversations = conversations.filter(c => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (c.partner_name && c.partner_name.toLowerCase().includes(q)) ||
      (c.last_message && c.last_message.toLowerCase().includes(q)) ||
      (c.listing_title && c.listing_title.toLowerCase().includes(q))
    );
  });

  const handleSelect = (conv: ConversationItem) => {
    // Find matching product if available
    let linkedProduct: Product | null = null;
    if (conv.listing_id && products.length > 0) {
      linkedProduct = products.find(p => p.id === conv.listing_id) || null;
    }

    if (!linkedProduct && conv.listing_title) {
      linkedProduct = {
        id: conv.listing_id || 'prod_conv',
        name: conv.listing_title,
        price: Number(conv.listing_price || 0),
        images: conv.listing_media ? conv.listing_media.split(',').map(s => s.trim()).filter(Boolean) : [],
        seller: {
          id: conv.partner_id,
          name: conv.partner_name,
          rating: 4.8
        },
        category: 'Market Item',
        description: conv.listing_title,
        inStock: true,
        stock: 1
      } as any;
    }

    onSelectConversation({
      id: conv.partner_id,
      name: conv.partner_name,
      email: conv.partner_email,
      phone: conv.partner_phone,
      marketplazaId: conv.partner_id,
      isVerified: Boolean(conv.partner_tier && conv.partner_tier !== 'unverified'),
      verificationTier: conv.partner_tier,
      isOnline: Boolean((conv as any).is_online),
    }, linkedProduct, conv.chat_id);

    onClose();
  };

  const formatTime = (timeStr?: string) => {
    if (!timeStr) return '';
    try {
      const d = new Date(timeStr.replace(' ', 'T'));
      const now = new Date();
      const diffMs = now.getTime() - d.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return timeStr;
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 font-sans animate-fade-in">
      <div className={`relative w-full max-w-lg rounded-2xl shadow-2xl border flex flex-col h-[85vh] max-h-[680px] overflow-hidden ${
        isDark ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
      }`}>
        
        {/* Header */}
        <div className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'border-neutral-800 bg-neutral-900/90' : 'border-neutral-200 bg-neutral-50/90'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500/10 flex items-center justify-center text-[#FF6B00]">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm tracking-tight">Direct Messages</h3>
                {conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0) > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-black bg-[#FF6B00] text-white rounded-full">
                    {conversations.reduce((acc, c) => acc + (c.unread_count || 0), 0)} unread
                  </span>
                )}
              </div>
              <p className="text-[11px] text-neutral-400">Buyers, sellers, and customer inquiries</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => fetchConversations(true)}
              disabled={isRefreshing}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isDark ? 'hover:bg-neutral-800 text-neutral-400' : 'hover:bg-neutral-100 text-neutral-500'
              }`}
              title="Refresh messages"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#FF6B00]' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isDark ? 'hover:bg-neutral-800 text-neutral-400' : 'hover:bg-neutral-100 text-neutral-500'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className={`px-4 py-2.5 border-b shrink-0 ${isDark ? 'border-neutral-800 bg-neutral-900' : 'border-neutral-100 bg-white'}`}>
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs ${
            isDark ? 'bg-neutral-800/60 border-neutral-700/60 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
          }`}>
            <Search className="w-4 h-4 text-neutral-400 shrink-0" />
            <input
              type="text"
              placeholder="Search conversations by user or product..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-none outline-none w-full text-xs placeholder:text-neutral-400"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-neutral-400 hover:text-neutral-200">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-4">
              <RefreshCw className="w-7 h-7 text-[#FF6B00] animate-spin mb-3" />
              <p className="text-xs text-neutral-400">Loading your conversations...</p>
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-4">
              <div className="w-14 h-14 rounded-2xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-400 mb-3">
                <MessageSquare className="w-7 h-7" />
              </div>
              <h4 className="text-sm font-bold text-neutral-700 dark:text-neutral-200 mb-1">
                {searchQuery ? 'No matching conversations' : 'No messages yet'}
              </h4>
              <p className="text-xs text-neutral-400 max-w-xs">
                {searchQuery 
                  ? 'Try searching with a different user name or item title.'
                  : 'Direct messages with sellers, buyers, and order discussions will appear here.'}
              </p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const hasUnread = (conv.unread_count || 0) > 0;
              const initials = (conv.partner_name || 'U')
                .split(' ')
                .map(n => n[0])
                .join('')
                .slice(0, 2)
                .toUpperCase();

              return (
                <div
                  key={conv.chat_id}
                  onClick={() => handleSelect(conv)}
                  className={`p-4 flex items-center gap-3.5 cursor-pointer transition-colors relative ${
                    isDark 
                      ? hasUnread ? 'bg-neutral-800/40 hover:bg-neutral-800/70' : 'hover:bg-neutral-800/30'
                      : hasUnread ? 'bg-orange-50/40 hover:bg-orange-50/70' : 'hover:bg-neutral-50'
                  }`}
                >
                  {/* Avatar */}
                  <div className="relative shrink-0">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#FF6B00] to-amber-500 text-white font-bold text-sm flex items-center justify-center shadow-sm">
                      {initials}
                    </div>
                    <span
                      title={(conv as any).is_online ? 'Online' : 'Offline'}
                      className={`absolute top-0 right-0 w-3 h-3 rounded-full border-2 border-white dark:border-neutral-900 ${
                        (conv as any).is_online ? 'bg-emerald-500' : 'bg-neutral-400'
                      }`}
                    />
                    {conv.partner_tier && conv.partner_tier !== 'unverified' && (
                      <span className="absolute -bottom-0.5 -right-0.5 bg-white dark:bg-neutral-900 rounded-full p-0.5 shadow">
                        <ShieldCheck className="w-3.5 h-3.5 text-blue-500 fill-blue-500" />
                      </span>
                    )}
                  </div>

                  {/* Body */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <h4 className={`text-xs font-bold truncate ${
                          hasUnread ? (isDark ? 'text-white' : 'text-neutral-900') : 'text-neutral-700 dark:text-neutral-300'
                        }`}>
                          {conv.partner_name || 'Market Participant'}
                        </h4>
                      </div>
                      <span className="text-[10px] text-neutral-400 shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatTime(conv.last_message_at)}
                      </span>
                    </div>

                    {/* Listing context badge if any */}
                    {conv.listing_title && (
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 mb-1 rounded bg-neutral-100 dark:bg-neutral-800 text-[10px] text-neutral-600 dark:text-neutral-300 truncate max-w-full">
                        <ShoppingBag className="w-3 h-3 text-[#FF6B00] shrink-0" />
                        <span className="truncate">{conv.listing_title}</span>
                        {conv.listing_price && (
                          <span className="font-semibold text-neutral-900 dark:text-white shrink-0">
                            • {currencySymbol}{Number(conv.listing_price).toLocaleString()}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Last message */}
                    <p className={`text-xs truncate ${
                      hasUnread 
                        ? 'font-semibold text-neutral-900 dark:text-white' 
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}>
                      {conv.last_message || 'Started a conversation'}
                    </p>
                  </div>

                  {/* Right side unread badge / chevron */}
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {hasUnread ? (
                      <span className="w-5 h-5 rounded-full bg-[#FF6B00] text-white text-[10px] font-black flex items-center justify-center">
                        {conv.unread_count}
                      </span>
                    ) : (
                      <ChevronRight className="w-4 h-4 text-neutral-400" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className={`px-4 py-3 border-t text-center text-[11px] text-neutral-400 shrink-0 ${
          isDark ? 'border-neutral-800 bg-neutral-900/50' : 'border-neutral-100 bg-neutral-50'
        }`}>
          Transactions within Marketplaza chat are backed by Escrow Protection
        </div>
      </div>
    </div>
  );
}

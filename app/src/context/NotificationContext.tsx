import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { NotificationItem } from '../types';
import { api } from '../services/apiClient';

const STORAGE_KEY = 'marketplaza_notifications_v2';
const DEDUPE_WINDOW_MS = 4000;

export interface NotificationInput {
  id?: string;
  title: string;
  body: string;
  time?: string;
  read?: boolean;
  type?: NotificationItem['type'];
  url?: string;
  data?: any;
  targetProductId?: string;
  targetSellerName?: string;
  targetUserId?: string;
  dedupeKey?: string;
  createdAt?: number;
}

export interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  addNotification: (item: NotificationInput) => boolean;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
  setStorageScope: (scope: string) => void;
  filter: 'all' | 'unread' | 'ads' | 'orders' | 'activity';
  setFilter: (filter: 'all' | 'unread' | 'ads' | 'orders' | 'activity') => void;
  registerWebPush: () => Promise<boolean>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [storageScope, setStorageScope] = useState('guest');
  const [loadedScope, setLoadedScope] = useState('guest');
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Fallback
    }
    return [];
  });

  const [filter, setFilter] = useState<'all' | 'unread' | 'ads' | 'orders' | 'activity'>('all');
  const scopeStorageKey = `${STORAGE_KEY}:${storageScope}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(scopeStorageKey);
      const parsed = saved ? JSON.parse(saved) : [];
      setNotifications(Array.isArray(parsed) ? parsed : []);
    } catch {
      setNotifications([]);
    }
    setLoadedScope(storageScope);
  }, [storageScope, scopeStorageKey]);

  // Keep a ref map of recent notification signatures with timestamps for instant throttle/deduplication
  const recentSignaturesRef = useRef<Map<string, number>>(new Map());

  // Save to localStorage on changes
  useEffect(() => {
    if (loadedScope !== storageScope) return;
    try {
      localStorage.setItem(scopeStorageKey, JSON.stringify(notifications));
    } catch {
      // LocalStorage quota or error ignored
    }
  }, [notifications, loadedScope, storageScope, scopeStorageKey]);

  // Sync real notifications from backend on mount and periodically
  useEffect(() => {
    let isMounted = true;
    const fetchServerNotifications = async () => {
      try {
        const token = api.getAuthToken();
        if (!token) return;
        const res = await api.notifications.myNotifications();
        if (!isMounted || !res.status || !res.data) return;

        const serverItems = Array.isArray(res.data.notifications) ? res.data.notifications : [];
        if (serverItems.length === 0) return;

        setNotifications(prev => {
          const existingIds = new Set(prev.map(n => n.id));
          const newItems: NotificationItem[] = [];

          serverItems.forEach((s: any) => {
            const id = s.notification_id || String(s.id);
            if (!existingIds.has(id)) {
              let parsedData = null;
              if (s.data_json) {
                try {
                  parsedData = typeof s.data_json === 'string' ? JSON.parse(s.data_json) : s.data_json;
                } catch {}
              }
              const parsedDate = s.created_at
                ? new Date(
                    typeof s.created_at === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s.created_at)
                      ? s.created_at.replace(' ', 'T') + '+01:00'
                      : s.created_at
                  )
                : null;
              newItems.push({
                id,
                title: s.title || 'Marketplaza Notice',
                body: s.body || '',
                read: Boolean(s.is_read),
                type: s.type || 'general',
                url: s.url || '',
                data: parsedData,
                targetUserId: parsedData?.sender_id || parsedData?.user_id,
                targetProductId: parsedData?.product_id || parsedData?.listing_id,
                time: parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Recently',
                createdAt: parsedDate && !isNaN(parsedDate.getTime()) ? parsedDate.getTime() : Date.now()
              });
            }
          });

          if (newItems.length === 0) return prev;
          return [...newItems, ...prev];
        });
      } catch {
        // Network or guest
      }
    };

    fetchServerNotifications();
    const interval = setInterval(fetchServerNotifications, 30000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [storageScope]);

  const addNotification = useCallback((item: NotificationInput): boolean => {
    if (!item.title || !item.body) return false;

    const now = Date.now();
    const signature = item.dedupeKey || 
      `${item.type || 'gen'}_${item.title.trim().toLowerCase()}_${item.body.trim().toLowerCase()}_${item.targetSellerName || ''}_${item.targetProductId || ''}`;

    // Clean up expired signatures (> 10s old)
    for (const [key, ts] of recentSignaturesRef.current.entries()) {
      if (now - ts > 10000) {
        recentSignaturesRef.current.delete(key);
      }
    }

    // Check if this signature was dispatched within the deduplication window
    const lastDispatched = recentSignaturesRef.current.get(signature);
    if (lastDispatched && (now - lastDispatched) < DEDUPE_WINDOW_MS) {
      return false;
    }

    recentSignaturesRef.current.set(signature, now);

    const generatedId = item.id || `notif_${now}_${Math.random().toString(36).slice(2, 7)}`;

    // Execute state update in microtask to prevent React setState-in-render cross-component warnings
    queueMicrotask(() => {
      setNotifications(prev => {
        // Check if item with exact same ID or signature in unread state already exists in list
        if (prev.some(n => n.id === generatedId)) {
          return prev;
        }

        // Check if identical unread notification was added in the last 4 seconds
        const isDuplicateInList = prev.some(n => 
          !n.read && 
          n.title === item.title && 
          n.body === item.body && 
          (now - (n.createdAt || 0)) < DEDUPE_WINDOW_MS
        );

        if (isDuplicateInList) {
          return prev;
        }

        const newNotif: NotificationItem = {
          id: generatedId,
          title: item.title,
          body: item.body,
          time: item.time || 'Just Now',
          read: item.read ?? false,
          type: item.type || 'general',
          url: item.url,
          data: item.data,
          targetProductId: item.targetProductId,
          targetSellerName: item.targetSellerName,
          targetUserId: item.targetUserId,
          createdAt: item.createdAt || now
        };

        return [newNotif, ...prev];
      });
    });

    return true;
  }, []);

  const markAsRead = useCallback((id: string) => {
    queueMicrotask(() => {
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    });
    if (api.getAuthToken()) {
      api.notifications.markAsRead(id).catch(() => {});
    }
  }, []);

  const markAllAsRead = useCallback(() => {
    queueMicrotask(() => {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    });
    if (api.getAuthToken()) {
      api.notifications.markAllAsRead().catch(() => {});
    }
  }, []);

  const removeNotification = useCallback((id: string) => {
    queueMicrotask(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    });
    if (api.getAuthToken()) {
      api.notifications.clearNotifications(id).catch(() => {});
    }
  }, []);

  const clearAll = useCallback(() => {
    queueMicrotask(() => {
      setNotifications([]);
    });
    if (api.getAuthToken()) {
      api.notifications.clearNotifications().catch(() => {});
    }
  }, []);

  const registerWebPush = useCallback(async (): Promise<boolean> => {
    try {
      if (
        typeof window === 'undefined' ||
        !('serviceWorker' in navigator) ||
        !('PushManager' in window) ||
        !api.getAuthToken()
      ) {
        return false;
      }
      const perm = Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();
      if (perm !== 'granted') return false;

      const keyRes = await api.notifications.getVapidPublicKey();
      const publicKey = keyRes?.data?.public_key || keyRes?.data?.vapid_public_key;
      if (!publicKey) return false;

      const padding = '='.repeat((4 - (publicKey.length % 4)) % 4);
      const base64 = (publicKey + padding).replace(/-/g, '+').replace(/_/g, '/');
      const rawData = window.atob(base64);
      const applicationServerKey = new Uint8Array(rawData.length);
      for (let i = 0; i < rawData.length; ++i) {
        applicationServerKey[i] = rawData.charCodeAt(i);
      }

      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey
        });
      }
      await api.notifications.subscribe(sub.toJSON());
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    if (storageScope !== 'guest' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      registerWebPush();
    }
  }, [storageScope, registerWebPush]);

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        addNotification,
        markAsRead,
        markAllAsRead,
        removeNotification,
        clearAll,
        setStorageScope,
        filter,
        setFilter,
        registerWebPush
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

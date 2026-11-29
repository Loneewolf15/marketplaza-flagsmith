import React, { useEffect, useState } from 'react';
import { Facebook, Instagram, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/apiClient';

/** Permissions Marketplaza needs to post a seller's listings to their Facebook Page and Instagram */
const META_SCOPES = 'pages_show_list,pages_read_engagement,pages_manage_posts,instagram_basic,instagram_content_publish,business_management';

interface MetaPage {
  page_id: string;
  page_name: string;
  instagram_business_id: string | null;
  instagram_username: string | null;
}

interface MetaStatus {
  is_connected: boolean;
  facebook?: { connected: boolean; page_name?: string | null };
  instagram?: { connected: boolean; username?: string | null };
}

interface MetaConnectCardProps {
  /** Called with the new linked state after connect/disconnect or the first status load */
  onChange?: (linked: boolean) => void;
}

/**
 * Seller card for linking a Facebook Page (and its Instagram business account) so new listings are posted there.
 * Flow: Facebook Login -> pick a Page -> server saves that Page's token. Nothing is posted until a listing is published.
 */
export function MetaConnectCard({ onChange }: MetaConnectCardProps) {
  const [status, setStatus] = useState<MetaStatus | null>(null);
  const [pages, setPages] = useState<MetaPage[] | null>(null);
  const [userToken, setUserToken] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const loadStatus = async () => {
    try {
      const res: any = await api.socialPublishing.metaStatus();
      const s: MetaStatus = res?.data || { is_connected: false };
      setStatus(s);
      onChange?.(Boolean(s.is_connected));
    } catch {
      setStatus({ is_connected: false });
    }
  };

  useEffect(() => { loadStatus(); }, []);

  const startConnect = () => {
    setMessage(null);
    const FB = typeof window !== 'undefined' ? (window as any).FB : undefined;
    if (!FB) {
      setMessage({ type: 'error', text: 'Facebook could not load in this browser. Allow connect.facebook.net and try again.' });
      return;
    }
    setBusy(true);
    FB.login(async (response: any) => {
      try {
        const token = response?.authResponse?.accessToken;
        if (!token) {
          setMessage({ type: 'error', text: 'Facebook login was cancelled.' });
          return;
        }
        const res: any = await api.socialPublishing.metaPages(token);
        if (!res?.status) {
          setMessage({ type: 'error', text: res?.message || 'Could not load your Facebook Pages.' });
          return;
        }
        const list: MetaPage[] = res.data?.pages || [];
        setUserToken(token);
        if (list.length === 1) {
          await connectPage(list[0], token);
        } else {
          setPages(list);
        }
      } catch (err: any) {
        setMessage({ type: 'error', text: err?.message || 'Could not connect Facebook.' });
      } finally {
        setBusy(false);
      }
    }, { scope: META_SCOPES, auth_type: 'rerequest' });
  };

  const connectPage = async (page: MetaPage, token = userToken) => {
    setBusy(true);
    setMessage(null);
    try {
      const res: any = await api.socialPublishing.connectMeta({ access_token: token, page_id: page.page_id });
      if (!res?.status) {
        setMessage({ type: 'error', text: res?.message || 'Could not connect this Page.' });
        return;
      }
      setPages(null);
      setUserToken('');
      setMessage({
        type: 'success',
        text: page.instagram_business_id
          ? `Connected ${page.page_name} and Instagram @${page.instagram_username}.`
          : `Connected ${page.page_name}. Link an Instagram business account to this Page to post there too.`,
      });
      await loadStatus();
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res: any = await api.socialPublishing.disconnectMeta();
      if (!res?.status) {
        setMessage({ type: 'error', text: res?.message || 'Could not disconnect.' });
        return;
      }
      setMessage({ type: 'success', text: 'Meta account disconnected. New listings will not be posted to Facebook or Instagram.' });
      await loadStatus();
    } finally {
      setBusy(false);
    }
  };

  const connected = Boolean(status?.is_connected);

  return (
    <div className="p-3 rounded-xl border border-slate-200/80 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Facebook className="w-4 h-4 text-[#1877F2]" />
          <Instagram className="w-4 h-4 text-[#E1306C]" />
          <span className="text-xs font-bold text-slate-800 dark:text-neutral-200">Facebook and Instagram</span>
        </div>
        {status === null ? (
          <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
        ) : connected ? (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">Linked</span>
        ) : (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">Not linked</span>
        )}
      </div>

      {connected ? (
        <div className="space-y-1 text-[11px] text-slate-600 dark:text-neutral-400">
          <p>Facebook Page: <strong className="text-slate-800 dark:text-neutral-200">{status?.facebook?.page_name || 'Connected'}</strong></p>
          <p>Instagram: <strong className="text-slate-800 dark:text-neutral-200">{status?.instagram?.connected ? `@${status?.instagram?.username}` : 'Not linked to this Page'}</strong></p>
        </div>
      ) : (
        <p className="text-[11px] text-slate-600 dark:text-neutral-400">
          Link your Facebook Page so new listings are posted there automatically, and to Instagram if it is linked to the Page.
        </p>
      )}

      {pages && pages.length > 1 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-slate-700 dark:text-neutral-300">Choose the Page to post to:</p>
          {pages.map(pg => (
            <button
              key={pg.page_id}
              type="button"
              disabled={busy}
              onClick={() => connectPage(pg)}
              className="w-full text-left p-2.5 rounded-lg border border-slate-200 dark:border-neutral-700 hover:border-[#FF6B00] text-xs cursor-pointer disabled:opacity-50"
            >
              <span className="font-bold text-slate-800 dark:text-neutral-200 block">{pg.page_name}</span>
              <span className="text-[10px] text-slate-500 dark:text-neutral-400">
                {pg.instagram_username ? `Instagram @${pg.instagram_username}` : 'No Instagram business account linked'}
              </span>
            </button>
          ))}
        </div>
      )}

      {message && (
        <p className={`text-[11px] font-semibold flex items-start gap-1.5 ${message.type === 'error' ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
          {message.type === 'error' ? <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> : <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
          <span>{message.text}</span>
        </p>
      )}

      <div className="flex gap-2">
        {connected ? (
          <>
            <button type="button" disabled={busy} onClick={startConnect}
              className="flex-1 h-9 rounded-lg border border-slate-300 dark:border-neutral-700 text-xs font-bold text-slate-700 dark:text-neutral-300 cursor-pointer disabled:opacity-50">
              Change Page
            </button>
            <button type="button" disabled={busy} onClick={disconnect}
              className="flex-1 h-9 rounded-lg border border-red-200 dark:border-red-500/30 text-xs font-bold text-red-600 dark:text-red-400 cursor-pointer disabled:opacity-50">
              Disconnect
            </button>
          </>
        ) : (
          <button type="button" disabled={busy || status === null} onClick={startConnect}
            className="w-full h-9 rounded-lg bg-[#1877F2] hover:bg-[#166fe0] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Facebook className="w-4 h-4" />}
            <span>Connect with Facebook</span>
          </button>
        )}
      </div>
    </div>
  );
}

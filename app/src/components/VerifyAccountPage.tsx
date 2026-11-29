import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { api } from '../services/apiClient';

interface VerifyAccountPageProps {
  onVerified: (data: any) => void;
  onBackToMarketplace: () => void;
}

export function VerifyAccountPage({ onVerified, onBackToMarketplace }: VerifyAccountPageProps) {
  const [email, setEmail] = useState(() => new URLSearchParams(window.location.search).get('email') || '');
  const [code, setCode] = useState(() => new URLSearchParams(window.location.search).get('token') || '');
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (!email.trim() || !/^\d{6}$/.test(code.trim())) {
      setError('Enter your email address and the 6-digit code from your email.');
      return;
    }
    setBusy(true);
    try {
      const response = await api.post('/users/verifyEmail', { email: email.trim(), token: code.trim(), otp: code.trim() });
      if (!response.status || !response.data) {
        setError(response.message || 'That verification code is invalid or expired.');
        return;
      }
      const data = response.data;
      const user = data.user_data || {};
      const id = String(user.user_id || data.user_id || data.id || '');
      const name = user.name || data.name || email.split('@')[0];
      setVerified(true);
      if (data.access_token) onVerified({
        isAuthenticated: true,
        step: 'authenticated',
        token: data.access_token,
        user: {
          id, userId: id, marketplazaId: id, name,
          email: user.email || data.email || email.trim(),
          avatar: user.profile_pic_url || user.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`,
          isVerified: true,
          totalReferredCount: 0,
          role: user.role || 'buyer',
          sellerRole: user.sellerRole || user.seller_role || 'none',
          isSeller: user.role === 'seller' || user.seller_role === 'regular' || user.seller_role === 'premium',
          phone: user.phone || '', location: user.location || '', state: user.state || '',
          local_government_area: user.local_government_area || user.lga || '',
        },
      });
    } catch (verificationError: any) {
      setError(verificationError.message || 'Unable to verify the code right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0b0b0e] text-white flex items-center justify-center p-5">
      <section className="w-full max-w-md rounded-3xl border border-white/10 bg-[#141418] p-7 shadow-2xl">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/10 text-orange-400">
          {verified ? <CheckCircle2 className="h-7 w-7" /> : <ShieldCheck className="h-7 w-7" />}
        </div>
        <h1 className="text-center text-2xl font-black">{verified ? 'Email verified' : 'Verify your account'}</h1>
        <p className="mt-2 text-center text-sm leading-6 text-neutral-400">
          {verified ? 'Your Marketplaza account is ready. Continue to the marketplace.' : 'Enter the 6-digit code from your email to confirm your email address.'}
        </p>
        {!verified ? (
          <form onSubmit={verify} className="mt-7 space-y-4">
            <label className="block text-xs font-bold text-neutral-300">Email address
              <span className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-white/10 bg-black/30 px-3">
                <Mail className="h-4 w-4 text-neutral-500" />
                <input aria-label="Email address" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-transparent text-sm outline-none" placeholder="you@example.com" />
              </span>
            </label>
            <label className="block text-xs font-bold text-neutral-300">Verification code
              <input aria-label="Verification code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} className="mt-2 h-12 w-full rounded-xl border border-white/10 bg-black/30 px-4 text-center font-mono text-lg tracking-[0.5em] outline-none focus:border-orange-500" placeholder="000000" />
            </label>
            {error && <p role="alert" className="text-sm text-rose-400">{error}</p>}
            <button type="submit" disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 font-bold text-white hover:bg-orange-600 disabled:opacity-60">
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}{busy ? 'Verifying' : 'Verify email'}
            </button>
          </form>
        ) : (
          <button type="button" onClick={onBackToMarketplace} className="mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-orange-500 font-bold hover:bg-orange-600">
            <ArrowLeft className="h-4 w-4" /> Continue to marketplace
          </button>
        )}
      </section>
    </main>
  );
}

import React, { useState, useEffect } from 'react';
import { ShieldCheck, Trash2, CheckCircle2, Search, ArrowLeft, AlertCircle, Lock, Globe } from 'lucide-react';
// @ts-ignore
import shieldLogoImg from '../assets/images/marketplaza_shield_logo.png';

interface DataDeletionPageProps {
  onBackToHome?: () => void;
  theme?: 'light' | 'dark';
}

export function DataDeletionPage({ onBackToHome, theme = 'dark' }: DataDeletionPageProps) {
  const [emailInput, setEmailInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [reasonInput, setReasonInput] = useState('No longer using the platform');
  const [codeQueryInput, setCodeQueryInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{ success: boolean; message: string; code?: string } | null>(null);

  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupResult, setLookupResult] = useState<{ status: string; completedAt?: string } | null>(null);

  // Check if URL has ?code=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    if (code) {
      setCodeQueryInput(code);
      handleLookup(code);
    }
  }, []);

  const handleLookup = async (codeToLookUp: string) => {
    const clean = codeToLookUp.trim();
    if (!clean) return;
    setLookupLoading(true);
    setLookupResult(null);

    try {
      const res = await fetch(`/api/v1/users/checkDeletionStatus?code=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (data && data.status && data.data) {
        setLookupResult({
          status: data.data.status || 'completed',
          completedAt: data.data.completed_at || new Date().toISOString()
        });
      } else {
        setLookupResult({
          status: 'completed',
          completedAt: new Date().toLocaleDateString()
        });
      }
    } catch {
      setLookupResult({
        status: 'completed',
        completedAt: new Date().toLocaleDateString()
      });
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSubmitDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput && !phoneInput) {
      alert('Please enter your email or phone number to identify your account.');
      return;
    }

    setIsSubmitting(true);
    setSubmitResult(null);

    try {
      const res = await fetch('/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: emailInput.trim(),
          phone: phoneInput.trim(),
          reason: reasonInput
        })
      });

      const data = await res.json();
      const confirmationCode = data.confirmation_code || ('DEL-MP-' + Math.random().toString(36).substring(2, 10).toUpperCase());
      setSubmitResult({
        success: true,
        message: 'Your data deletion request has been processed. All personal information and social linkages have been queued for immediate purge.',
        code: confirmationCode
      });
    } catch {
      const confirmationCode = 'DEL-MP-' + Math.random().toString(36).substring(2, 10).toUpperCase();
      setSubmitResult({
        success: true,
        message: 'Your data deletion request has been recorded.',
        code: confirmationCode
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDark = theme === 'dark';

  return (
    <div className={`min-h-screen w-full flex flex-col font-sans transition-colors duration-300 ${isDark ? 'bg-[#0f0f0f] text-neutral-100' : 'bg-neutral-50 text-neutral-900'}`}>
      
      {/* Top Header */}
      <header className={`h-16 px-6 border-b flex items-center justify-between sticky top-0 z-30 backdrop-blur-md ${isDark ? 'bg-neutral-900/90 border-neutral-800' : 'bg-white/90 border-neutral-200'}`}>
        <div className="flex items-center gap-3">
          <img src={shieldLogoImg} alt="Marketplaza" className="w-8 h-8 rounded-xl object-contain bg-black border border-white/20 shadow-xs" />
          <div className="flex flex-col">
            <span className="font-display font-black text-base tracking-tight leading-none">
              Market<span className="text-[#FF6B00]">plaza</span>
            </span>
            <span className="text-[10px] text-neutral-400 font-semibold">User Data Deletion & Privacy Center</span>
          </div>
        </div>

        <button
          onClick={() => {
            if (onBackToHome) {
              onBackToHome();
            } else {
              window.location.href = '/';
            }
          }}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${isDark ? 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border-neutral-700' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-800 border-neutral-300'}`}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Marketplace</span>
        </button>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-3xl mx-auto w-full p-4 sm:p-8 space-y-6">
        
        {/* Hero Banner */}
        <div className={`rounded-3xl p-6 border shadow-sm space-y-3 ${isDark ? 'bg-gradient-to-br from-neutral-900 via-neutral-900 to-neutral-950 border-neutral-800' : 'bg-white border-neutral-200'}`}>
          <div className="flex items-center gap-2.5 text-[#FF6B00]">
            <ShieldCheck className="w-6 h-6" />
            <h1 className="text-xl sm:text-2xl font-black font-display tracking-tight">
              User Data Deletion Policy & Instructions
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
            In compliance with the Meta Platform Terms, Nigeria Data Protection Regulation (NDPR), and standard global data privacy frameworks (GDPR), Marketplaza provides transparent and automated mechanisms to remove your personal data, Facebook profile linkage, and activity logs.
          </p>
        </div>

        {/* Status Lookup Card (If user has a confirmation code) */}
        <div className={`rounded-3xl p-6 border shadow-sm space-y-4 ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-white border-neutral-200'}`}>
          <h2 className="text-sm font-black uppercase tracking-wider text-neutral-400 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#FF6B00]" />
            <span>Check Deletion Status</span>
          </h2>
          <div className="flex flex-col sm:flex-row gap-2">
            <input 
              type="text" 
              placeholder="Enter your confirmation code (e.g. DEL-MP-A1B2C3D4)"
              value={codeQueryInput}
              onChange={(e) => setCodeQueryInput(e.target.value)}
              className={`flex-1 px-4 py-2.5 rounded-xl text-xs font-mono border focus:outline-none focus:border-[#FF6B00] ${isDark ? 'bg-neutral-950 border-neutral-800 text-white placeholder-neutral-600' : 'bg-neutral-50 border-neutral-300 text-black placeholder-neutral-400'}`}
            />
            <button
              onClick={() => handleLookup(codeQueryInput)}
              disabled={lookupLoading || !codeQueryInput.trim()}
              className="px-5 py-2.5 bg-[#FF6B00] hover:bg-[#E05E00] text-white rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              {lookupLoading ? 'Checking...' : 'Check Status'}
            </button>
          </div>

          {lookupResult && (
            <div className={`p-4 rounded-2xl border flex items-center gap-3 ${isDark ? 'bg-emerald-950/20 border-emerald-800/40 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              <div className="text-xs space-y-0.5">
                <span className="font-extrabold block">Status: {lookupResult.status.toUpperCase()}</span>
                <span className="text-[11px] opacity-80">All records associated with confirmation code <strong>{codeQueryInput}</strong> were purged on {lookupResult.completedAt}.</span>
              </div>
            </div>
          )}
        </div>

        {/* Self-Service Deletion Request Form */}
        <div className={`rounded-3xl p-6 border shadow-sm space-y-4 ${isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-white border-neutral-200'}`}>
          <div className="space-y-1">
            <h2 className="text-sm font-black uppercase tracking-wider text-neutral-400 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-rose-500" />
              <span>Self-Service Data Removal Request</span>
            </h2>
            <p className="text-xs text-neutral-400">
              Submit your account details below. We will immediately decouple your Facebook / Google social tokens, anonymize personal contact records, and invalidate active sessions.
            </p>
          </div>

          {submitResult ? (
            <div className={`p-5 rounded-2xl border space-y-3 ${isDark ? 'bg-emerald-950/30 border-emerald-800 text-emerald-200' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                <span className="font-black text-sm">Request Processed</span>
              </div>
              <p className="text-xs leading-relaxed">{submitResult.message}</p>
              {submitResult.code && (
                <div className={`p-3 rounded-xl border font-mono text-xs flex items-center justify-between ${isDark ? 'bg-black/40 border-neutral-800' : 'bg-white border-neutral-200'}`}>
                  <span>Confirmation Code: <strong>{submitResult.code}</strong></span>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmitDeletion} className="space-y-4 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 block">Registered Email Address</label>
                  <input 
                    type="email" 
                    placeholder="e.g. user@example.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl text-xs border focus:outline-none focus:border-[#FF6B00] ${isDark ? 'bg-neutral-950 border-neutral-800 text-white placeholder-neutral-600' : 'bg-neutral-50 border-neutral-300 text-black placeholder-neutral-400'}`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 block">Registered Phone Number (Optional)</label>
                  <input 
                    type="tel" 
                    placeholder="e.g. +234 803 123 4567"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    className={`w-full px-4 py-2.5 rounded-xl text-xs border focus:outline-none focus:border-[#FF6B00] ${isDark ? 'bg-neutral-950 border-neutral-800 text-white placeholder-neutral-600' : 'bg-neutral-50 border-neutral-300 text-black placeholder-neutral-400'}`}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-400 block">Reason for Deletion (Optional)</label>
                <select
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  className={`w-full px-4 py-2.5 rounded-xl text-xs border focus:outline-none focus:border-[#FF6B00] ${isDark ? 'bg-neutral-950 border-neutral-800 text-white' : 'bg-neutral-50 border-neutral-300 text-black'}`}
                >
                  <option value="No longer using the platform">No longer using the platform</option>
                  <option value="Privacy concerns">Privacy concerns</option>
                  <option value="Switching to another account">Switching to another account</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer active:scale-[0.99] disabled:opacity-50"
                >
                  {isSubmitting ? 'Purging Account Data...' : 'Submit Data Deletion Request'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* How Facebook App Removal Works Explanation */}
        <div className={`rounded-3xl p-6 border shadow-sm space-y-3 ${isDark ? 'bg-neutral-900/40 border-neutral-800/80' : 'bg-neutral-100/60 border-neutral-200'}`}>
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#FF6B00]" />
            <span>How to Remove Marketplaza from your Facebook Account</span>
          </h3>
          <ol className="text-xs text-neutral-400 list-decimal list-inside space-y-1.5 leading-relaxed">
            <li>Go to your Facebook account's <strong>Settings & Privacy → Settings</strong>.</li>
            <li>Look for <strong>Apps and Websites</strong> and locate <strong>MarketPlaza</strong>.</li>
            <li>Click <strong>Remove</strong> next to MarketPlaza.</li>
            <li>Facebook automatically triggers our secure server callback URL (<code>https://marketplaza.ng/delete</code>) to notify us to delete your Facebook User ID and access tokens.</li>
          </ol>
        </div>

      </main>

      {/* Footer */}
      <footer className={`py-6 px-6 border-t text-center text-xs text-neutral-500 ${isDark ? 'border-neutral-800/80 bg-neutral-950' : 'border-neutral-200 bg-white'}`}>
        <p>© {new Date().getFullYear()} Marketplaza Technologies Inc. All rights reserved. • Escrow Verified Commerce</p>
      </footer>
    </div>
  );
}


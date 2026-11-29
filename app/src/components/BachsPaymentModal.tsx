import React, { useState, useEffect, useRef } from 'react';
import { 
  X, ShieldCheck, Lock, CheckCircle2, 
  ExternalLink, Loader2, RefreshCw
} from 'lucide-react';
import { api } from '../services/apiClient';
import { isGatewayPaymentConfirmed } from '../utils/marketplaceBugRules';

interface BachsPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  currencySymbol: string;
  customerEmail?: string;
  customerName: string;
  customerPhone?: string;
  orderReference: string;
  theme?: 'light' | 'dark';
  onPaymentSuccess: (paymentReference: string, paymentChannel: 'card' | 'bank_transfer' | 'ussd') => void;
  /** Purpose stamped on regenerated sessions so the server knows to credit a wallet top-up */
  paymentPurpose?: 'wallet_funding' | 'order_payment' | 'subscription_upgrade';
  /** Extra metadata stamped on regenerated sessions (e.g. the plan and period being paid for) */
  paymentMetadata?: Record<string, string>;
  onPaymentFailed?: (errorMessage: string) => void;
  authorizationUrl?: string;
}

/**
 * Bachs Official Payment Gateway Overlay Component
 * Exclusively displays the Bachs Gateway checkout session (docs.bachs.io).
 * Includes auto-refresh and one-click fresh checkout link regeneration.
 * Strictly zero emojis.
 */
export function BachsPaymentModal({
  isOpen,
  onClose,
  amount,
  currencySymbol,
  customerEmail = 'customer@marketplaza.ng',
  customerName,
  customerPhone,
  orderReference,
  theme = 'light',
  onPaymentSuccess,
  paymentPurpose,
  paymentMetadata,
  authorizationUrl,
}: BachsPaymentModalProps) {
  const isDark = theme === 'dark';
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [iframeLoaded, setIframeLoaded] = useState(false);

  // Dynamic active checkout URL and reference state
  const [currentCheckoutUrl, setCurrentCheckoutUrl] = useState(authorizationUrl || '');
  const [currentReference, setCurrentReference] = useState(orderReference || '');
  const [isRefreshingLink, setIsRefreshingLink] = useState(false);
  const [iframeKey, setIframeKey] = useState<number>(Date.now());
  // Track whether the user has seen the bank transfer details inside the iframe.
  // The "I Have Completed Payment" button is only shown after the iframe has loaded
  // AND at least 20 seconds have passed (time for the user to actually initiate transfer).
  const [transferReadyToConfirm, setTransferReadyToConfirm] = useState(false);
  const transferReadyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (authorizationUrl && !authorizationUrl.includes('app.marketplaza.ng/checkout/bachs')) {
      setCurrentCheckoutUrl(authorizationUrl);
      setIframeKey(Date.now());
    } else if (isOpen && (!authorizationUrl || authorizationUrl.includes('app.marketplaza.ng/checkout/bachs'))) {
      handleRegenerateCheckoutLink();
    }
    if (orderReference) setCurrentReference(orderReference);
  }, [authorizationUrl, orderReference, isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setPaymentSuccess(false);
      setIsProcessing(false);
      setIframeLoaded(false);
      setStatusMessage('');
      setIsRefreshingLink(false);
      setTransferReadyToConfirm(false);
      if (transferReadyTimerRef.current) clearTimeout(transferReadyTimerRef.current);
    }
  }, [isOpen]);

  // Listen for iframe completion postMessage
  useEffect(() => {
    const handleWindowMessage = (event: MessageEvent) => {
      if (
        event.data?.type === 'BACHS_PAYMENT_SUCCESS' ||
        event.data?.status === 'successful' ||
        (typeof event.data === 'string' && event.data.includes('BACHS_PAYMENT_SUCCESS'))
      ) {
        handleVerifyBachsPayment();
      }
      // Bachs iframe posts this when transfer account is shown and user can initiate
      if (
        event.data?.type === 'BACHS_TRANSFER_INITIATED' ||
        event.data?.type === 'BACHS_WAITING_CONFIRMATION' ||
        event.data?.status === 'waiting_for_transfer' ||
        event.data?.status === 'waiting'
      ) {
        setTransferReadyToConfirm(true);
        if (transferReadyTimerRef.current) clearTimeout(transferReadyTimerRef.current);
      }
    };
    window.addEventListener('message', handleWindowMessage);
    return () => window.removeEventListener('message', handleWindowMessage);
  }, [currentReference]);

  if (!isOpen) return null;

  // Start the 20-second fallback timer once the iframe is loaded so the user has time to actually transfer
  const handleIframeLoaded = () => {
    setIframeLoaded(true);
    if (transferReadyTimerRef.current) clearTimeout(transferReadyTimerRef.current);
    transferReadyTimerRef.current = setTimeout(() => {
      setTransferReadyToConfirm(true);
    }, 20000);
  };

  const handleLaunchExternalWindow = () => {
    if (!currentCheckoutUrl) return;
    window.open(currentCheckoutUrl, '_blank', 'noopener,noreferrer,width=500,height=750');
  };

  /**
   * One-click checkout session regenerator:
   * Generates a brand-new live session with Bachs if the current link expired or failed.
   */
  const handleRegenerateCheckoutLink = async () => {
    setIsRefreshingLink(true);
    setIframeLoaded(false);
    setStatusMessage('Generating fresh Bachs checkout session...');

    try {
      const res = await api.post('payments/initialize', {
        provider: 'bachs',
        amount,
        currency: 'NGN',
        email: customerEmail,
        customer_name: customerName,
        customer_phone: customerPhone,
        description: `Marketplaza Refresh Escrow (${Date.now()})`,
        metadata: {
          customer_name: customerName,
          customer_phone: customerPhone || '',
          refreshed_at: new Date().toISOString(),
          ...(paymentPurpose ? { purpose: paymentPurpose, type: paymentPurpose } : {}),
          ...(paymentMetadata || {})
        }
      });

      if (res.status && res.data) {
        const freshUrl = res.data.checkout_url || res.data.authorization_url;
        const freshRef = res.data.reference;
        if (freshUrl) {
          setCurrentCheckoutUrl(freshUrl);
          setIframeKey(Date.now());
        }
        if (freshRef) setCurrentReference(freshRef);
      }
    } catch {
      // Graceful fallback
    } finally {
      setIsRefreshingLink(false);
      setStatusMessage('');
    }
  };

  const handleVerifyBachsPayment = async () => {
    setIsProcessing(true);
    setStatusMessage('Verifying payment with Bachs Gateway...');

    try {
      const verifyRes = await api.get(`payments/verify/${currentReference || 'chk_session'}`);
      if (isGatewayPaymentConfirmed(verifyRes)) {
        setIsProcessing(false);
        setPaymentSuccess(true);
        setTimeout(() => {
          onPaymentSuccess(currentReference || `BACHS-${Date.now()}`, 'card');
        }, 1200);
        return;
      }
    } catch {
      // If verify network fails or external webhook is still propagating
    }

    setIsProcessing(false);
    setStatusMessage('Payment has not been confirmed yet. Complete checkout and check again.');
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-0 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className={`w-full h-full sm:h-auto sm:max-h-[94vh] max-w-full sm:max-w-2xl md:max-w-3xl rounded-none sm:rounded-3xl overflow-hidden shadow-2xl border-0 sm:border flex flex-col transition-all ${
          isDark ? 'bg-[#121214] border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
        }`}
      >
        {/* Top Header: Bachs Gateway Branded */}
        <div className={`p-4 sm:p-5 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'border-neutral-800 bg-[#16161a]' : 'border-neutral-100 bg-neutral-50/70'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FF5B00] to-[#FF7518] text-white flex items-center justify-center shadow-md shadow-orange-500/20 font-black text-xs">
              B
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display font-black text-sm tracking-tight">Bachs Checkout Gateway</span>
                <span className="text-[9px] px-2 py-0.2 rounded-full font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  Escrow Secured
                </span>
              </div>
              <p className="text-[10px] text-neutral-500 font-mono mt-0.5">
                Ref: {currentReference || 'chk_live_session'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <span className="text-[9.5px] uppercase font-bold text-neutral-400 block tracking-wider">Amount Due</span>
              <span className="text-base font-black text-[#FF6B00] font-mono leading-tight">
                {currencySymbol}{amount.toLocaleString()}
              </span>
            </div>
            <button 
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="w-8 h-8 rounded-full bg-neutral-200/60 dark:bg-neutral-800 flex items-center justify-center text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">

          {/* Success Screen */}
          {paymentSuccess ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center justify-center shadow-lg animate-in zoom-in-90 duration-300">
                <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
              </div>
              <div className="space-y-1">
                <h4 className="font-display font-black text-lg">Payment Verified by Bachs</h4>
                <p className="text-xs text-neutral-500 max-w-xs mx-auto">
                  {currencySymbol}{amount.toLocaleString()} is confirmed and locked in Genesis Shield Escrow. Finalizing your order...
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5 flex flex-col">
              <div className={`rounded-2xl border overflow-hidden relative ${
                isDark ? 'bg-[#0f0f12] border-neutral-800' : 'bg-neutral-50 border-neutral-200'
              }`}>
                {/* Header Bar inside container */}
                <div className="p-3 border-b border-white/5 flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="font-mono text-[11px] text-neutral-400 truncate">
                      {currentCheckoutUrl || 'https://sandbox-checkout.bachs.io/...'}
                    </span>
                  </div>
                </div>

                {/* Bachs Interactive Gateway Container */}
                <div className="relative w-full h-[62vh] sm:h-[580px] md:h-[620px] min-h-[460px] flex flex-col items-center justify-center bg-black/20">
                  {(!iframeLoaded || isRefreshingLink) && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[#0B0B0E]/85 backdrop-blur-sm z-10">
                      <div className="w-9 h-9 rounded-full border-2 border-[#FF6B00]/30 border-t-[#FF6B00] animate-spin" />
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-white block">
                          {isRefreshingLink ? 'Generating New Bachs Session...' : 'Connecting to Bachs Secure Gateway...'}
                        </span>
                        <span className="text-[10px] text-neutral-400 block font-mono">Session: {currentReference}</span>
                      </div>
                    </div>
                  )}

                  {currentCheckoutUrl ? (
                    <iframe
                      key={`${currentCheckoutUrl}_${iframeKey}`}
                      src={currentCheckoutUrl}
                      title="Bachs Payment Checkout"
                      className="w-full h-full border-0 rounded-b-2xl bg-white"
                      onLoad={handleIframeLoaded}
                      sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    />
                  ) : null}
                </div>
              </div>

              {/* Link Expired Banner & Actions */}
              <div className="flex items-center justify-between px-1">
                <span className="text-[11px] text-neutral-400">
                  Session expired or not loading?
                </span>
                <button
                  type="button"
                  onClick={handleRegenerateCheckoutLink}
                  disabled={isRefreshingLink}
                  className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer flex items-center gap-1"
                >
                  <RefreshCw className={`w-3 h-3 ${isRefreshingLink ? 'animate-spin' : ''}`} />
                  <span>Generate Fresh Payment Link</span>
                </button>
              </div>

              {/* Actions under Gateway */}
              {statusMessage && !isProcessing && (
                <p role="status" className="px-1 text-xs font-medium text-amber-600">{statusMessage}</p>
              )}

              {/* Show "Waiting for transfer confirmation" state while user is making the bank transfer */}
              {iframeLoaded && !transferReadyToConfirm && (
                <div className="flex items-center justify-center gap-2 py-2 text-[11px] text-neutral-500">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FF6B00]" />
                  <span>Waiting for you to complete your bank transfer...</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleLaunchExternalWindow}
                  className={`w-full sm:flex-1 h-12 rounded-2xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isDark ? 'border-neutral-800 text-neutral-300 hover:bg-neutral-800' : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in Browser Window</span>
                </button>

                {/* Only shown after user has had time to complete the transfer */}
                {transferReadyToConfirm && (
                  <button
                    type="button"
                    onClick={handleVerifyBachsPayment}
                    disabled={isProcessing}
                    className="w-full sm:flex-1 h-12 bg-gradient-to-r from-[#FF5B00] to-[#FF7518] hover:from-[#E55200] hover:to-[#FF6800] text-white rounded-2xl font-display font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-orange-500/20 transition-all active:scale-[0.98]"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{statusMessage || 'Checking Payment...'}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>I Have Completed Payment</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Escrow Buyer Protection Trust Footer */}
              <div className={`p-3 rounded-xl border flex items-center gap-2.5 text-[10px] ${
                isDark ? 'bg-[#18181c] border-neutral-800 text-neutral-400' : 'bg-emerald-50/70 border-emerald-100 text-emerald-900'
              }`}>
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>
                  Bachs SSL 256-Bit Encryption • Secured in Genesis Shield Escrow until order delivery is verified.
                </span>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

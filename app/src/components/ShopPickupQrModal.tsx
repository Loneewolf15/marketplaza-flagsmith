import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Camera, CheckCircle2, Clock, QrCode, RefreshCw, ShieldCheck, X } from 'lucide-react';
import api from '../services/apiClient';

interface SellerPickupQrModalProps {
  orderId: string;
  onClose: () => void;
  theme?: 'light' | 'dark';
}

export function SellerPickupQrModal({ orderId, onClose, theme = 'dark' }: SellerPickupQrModalProps) {
  const isDark = theme === 'dark';
  const [totpCode, setTotpCode] = useState('');
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchPickupQr = async () => {
    setLoading(true);
    setError('');
    try {
      const res: any = await api.orders.getPickupQr(orderId);
      if (res?.status && res?.data?.qr_payload) {
        setTotpCode(res.data.totp_code || '');
        setSecondsLeft(Number(res.data.expires_in_seconds || 300));
        const dataUrl = await QRCode.toDataURL(res.data.qr_payload, {
          width: 240,
          margin: 2,
          color: { dark: '#111111', light: '#FFFFFF' },
        });
        setQrImageUrl(dataUrl);
      } else {
        setError(res?.message || 'Unable to generate rotating pickup QR.');
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPickupQr();
  }, [orderId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          fetchPickupQr();
          return 300;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [orderId]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`w-full max-w-sm rounded-2xl border p-5 space-y-4 shadow-2xl ${
        isDark ? 'bg-[#16161B] border-white/10 text-white' : 'bg-white border-neutral-200 text-neutral-900'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-[#FF6B00]" />
            <h3 className="font-display font-extrabold text-sm">Shop Pickup QR &amp; 5-Min Code</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-white/10 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
          Ask the buyer to scan this QR code or enter the rotating 6-digit code in their Marketplaza app to confirm collection and release escrow.
        </p>

        {loading ? (
          <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-neutral-400">
            <RefreshCw className="w-5 h-5 animate-spin text-[#FF6B00]" />
            <span>Generating rotating pickup QR...</span>
          </div>
        ) : error ? (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
            {error}
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-3">
            {qrImageUrl && (
              <div className="p-3 bg-white rounded-2xl border border-neutral-200 shadow-sm">
                <img src={qrImageUrl} alt="Shop Pickup QR Code" className="w-48 h-48 object-contain" />
              </div>
            )}

            <div className={`w-full rounded-xl p-3 text-center border ${
              isDark ? 'bg-neutral-900/80 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
            }`}>
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                Rotating Pickup Code
              </span>
              <span className="text-2xl font-mono font-black tracking-[0.25em] text-[#FF6B00] mt-1 block">
                {totpCode}
              </span>
              <div className="mt-1.5 flex items-center justify-center gap-1 text-[11px] font-semibold text-emerald-500">
                <Clock className="w-3.5 h-3.5" />
                <span>Rotates in {mins}:{secs.toString().padStart(2, '0')}</span>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white text-xs font-bold cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
}

interface BuyerScanPickupQrModalProps {
  orderId: string;
  onClose: () => void;
  onVerified: (message: string) => void;
  theme?: 'light' | 'dark';
}

export function BuyerScanPickupQrModal({ orderId, onClose, onVerified, theme = 'dark' }: BuyerScanPickupQrModalProps) {
  const isDark = theme === 'dark';
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraSupported, setCameraSupported] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const submitCode = async (rawCode: string) => {
    const clean = rawCode.replace(/\D+/g, '').slice(0, 6);
    if (clean.length !== 6) {
      setError('Enter the 6-digit rotating code shown by the seller.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res: any = await api.orders.verifyPickupQr(orderId, clean);
      if (res?.status) {
        stopCamera();
        onVerified(res.message || 'Shop pickup verified! Escrow released to seller.');
      } else {
        setError(res?.message || 'Invalid or expired code. Please check the seller\'s latest QR.');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to verify pickup code.');
    } finally {
      setSubmitting(false);
    }
  };

  const startScanner = async () => {
    setError('');
    const BarcodeDetectorCtor = (window as any).BarcodeDetector;
    if (!BarcodeDetectorCtor || !navigator.mediaDevices?.getUserMedia) {
      setCameraSupported(false);
      setError('Live QR camera scanning is not supported on this browser. Enter the 6-digit code shown on the seller\'s screen.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      setScanning(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      const detector = new BarcodeDetectorCtor({ formats: ['qr_code'] });
      const scanLoop = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes && codes.length > 0) {
            const raw = String(codes[0].rawValue || '');
            let extracted = raw;
            try {
              const parsed = JSON.parse(raw);
              if (parsed?.code) extracted = String(parsed.code);
            } catch {
              // raw string fallback
            }
            const clean = extracted.replace(/\D+/g, '').slice(0, 6);
            if (clean.length === 6) {
              setCode(clean);
              await submitCode(clean);
              return;
            }
          }
        } catch {
          // continue scanning
        }
        if (streamRef.current) {
          requestAnimationFrame(scanLoop);
        }
      };
      requestAnimationFrame(scanLoop);
    } catch {
      setCameraSupported(false);
      setError('Camera permission denied or unavailable. Enter the 6-digit code below instead.');
    }
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`w-full max-w-sm rounded-2xl border p-5 space-y-4 shadow-2xl ${
        isDark ? 'bg-[#16161B] border-white/10 text-white' : 'bg-white border-neutral-200 text-neutral-900'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <h3 className="font-display font-extrabold text-sm">Verify Shop Pickup</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
          Scan the seller&apos;s rotating Pickup QR code or enter their 6-digit code to confirm receipt and release escrow.
        </p>

        {scanning ? (
          <div className="relative rounded-xl overflow-hidden border border-[#FF6B00]/50 bg-black aspect-square">
            <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={stopCamera}
              className="absolute bottom-2 right-2 px-3 py-1 rounded-lg bg-black/70 text-white text-[11px] font-bold cursor-pointer"
            >
              Stop Camera
            </button>
          </div>
        ) : (
          cameraSupported && (
            <button
              type="button"
              onClick={startScanner}
              className="w-full py-2.5 rounded-xl border border-[#FF6B00]/40 bg-[#FF6B00]/10 hover:bg-[#FF6B00]/20 text-[#FF6B00] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Scan Seller&apos;s Pickup QR</span>
            </button>
          )
        )}

        <div className="space-y-1.5">
          <label className={`text-[11px] font-bold uppercase tracking-wider block ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
            Or Enter 6-Digit Rotating Code
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D+/g, '').slice(0, 6))}
            placeholder="000000"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-center font-mono text-lg font-black tracking-[0.3em] ${
              isDark ? 'bg-neutral-900 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
            }`}
          />
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
            {error}
          </div>
        )}

        <button
          type="button"
          disabled={submitting || code.length !== 6}
          onClick={() => submitCode(code)}
          className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{submitting ? 'Verifying...' : 'Confirm Pickup & Release Escrow'}</span>
        </button>
      </div>
    </div>
  );
}

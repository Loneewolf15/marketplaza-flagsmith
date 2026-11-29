import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Delete, ShieldCheck, CheckCircle2, Lock, KeyRound, Smartphone, AlertCircle } from 'lucide-react';
import { verifyPin, setStoredPin } from '../utils/pinUtils';
import { api } from '../services/apiClient';

interface ChangePinModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'change' | 'reset';
  theme?: 'light' | 'dark';
  userEmail?: string;
  userPhone?: string;
}

export const ChangePinModal: React.FC<ChangePinModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'change',
  theme = 'light',
  userEmail = '',
  userPhone = '+234 812 345 6789'
}) => {
  const [mode, setMode] = useState<'change' | 'reset'>('change');
  // Steps for change: 'current' -> 'new' -> 'confirm' -> 'success'
  // Steps for reset: 'otp' -> 'new' -> 'confirm' -> 'success'
  const [step, setStep] = useState<'current' | 'otp' | 'new' | 'confirm' | 'success'>('current');

  const [currentPin, setCurrentPin] = useState<string>('');
  const [newPin, setNewPin] = useState<string>('');
  const [confirmPin, setConfirmPin] = useState<string>('');
  const [otpCode, setOtpCode] = useState<string>('');
  const demoOtp = '849201';

  const [error, setError] = useState<string>('');
  const [isShaking, setIsShaking] = useState<boolean>(false);

  const isDark = theme === 'dark';

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setStep(initialMode === 'reset' ? 'otp' : 'current');
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setOtpCode('');
      setError('');
      setIsShaking(false);
    }
  }, [isOpen, initialMode]);

  const activeValue =
    step === 'current' ? currentPin :
      step === 'otp' ? otpCode :
        step === 'new' ? newPin :
          confirmPin;

  const targetLength = step === 'otp' ? 6 : 4;

  const handleProcessCompletion = useCallback((val: string) => {
    if (step === 'current') {
      if (verifyPin(val)) {
        setError('');
        setStep('new');
      } else {
        setIsShaking(true);
        setError('Current PIN is incorrect');
        setTimeout(() => {
          setCurrentPin('');
          setIsShaking(false);
        }, 600);
      }
    } else if (step === 'otp') {
      if (val === demoOtp) {
        setError('');
        setStep('new');
      } else {
        setIsShaking(true);
        setError('Invalid OTP code');
        setTimeout(() => {
          setOtpCode('');
          setIsShaking(false);
        }, 600);
      }
    } else if (step === 'new') {
      if (val === '0000' || (val === '1234' && verifyPin('1234'))) {
        // Accept or warn weak
      }
      setError('');
      setStep('confirm');
    } else if (step === 'confirm') {
      if (val === newPin) {
        setStoredPin(val);
        api.wallet.setPin(val, currentPin || undefined).catch(() => {});
        setStep('success');
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        setIsShaking(true);
        setError('PINs do not match. Re-enter new PIN');
        setTimeout(() => {
          setConfirmPin('');
          setIsShaking(false);
        }, 600);
      }
    }
  }, [step, newPin, demoOtp, onClose]);

  const handleKeyPress = useCallback((num: string) => {
    if (step === 'success') return;
    setError('');

    if (step === 'current') {
      setCurrentPin(prev => {
        if (prev.length >= 4) return prev;
        const next = prev + num;
        if (next.length === 4) setTimeout(() => handleProcessCompletion(next), 50);
        return next;
      });
    } else if (step === 'otp') {
      setOtpCode(prev => {
        if (prev.length >= 6) return prev;
        const next = prev + num;
        if (next.length === 6) setTimeout(() => handleProcessCompletion(next), 50);
        return next;
      });
    } else if (step === 'new') {
      setNewPin(prev => {
        if (prev.length >= 4) return prev;
        const next = prev + num;
        if (next.length === 4) setTimeout(() => handleProcessCompletion(next), 50);
        return next;
      });
    } else if (step === 'confirm') {
      setConfirmPin(prev => {
        if (prev.length >= 4) return prev;
        const next = prev + num;
        if (next.length === 4) setTimeout(() => handleProcessCompletion(next), 50);
        return next;
      });
    }
  }, [step, handleProcessCompletion]);

  const handleDelete = useCallback(() => {
    if (step === 'success') return;
    setError('');
    if (step === 'current') setCurrentPin(prev => prev.slice(0, -1));
    else if (step === 'otp') setOtpCode(prev => prev.slice(0, -1));
    else if (step === 'new') setNewPin(prev => prev.slice(0, -1));
    else if (step === 'confirm') setConfirmPin(prev => prev.slice(0, -1));
  }, [step]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleKeyPress, handleDelete, onClose]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs select-none">
        <div className="absolute inset-0 cursor-pointer" onClick={onClose} />

        <motion.div
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 26, stiffness: 280 }}
          className={`relative z-10 w-full max-w-sm sm:rounded-3xl rounded-t-3xl border shadow-2xl p-5 overflow-hidden font-sans ${isDark ? 'bg-[#18181a] text-white border-neutral-800' : 'bg-white text-neutral-900 border-neutral-100'
            }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800/80">
            <div className="flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-full bg-orange-500/10 text-orange-500 flex items-center justify-center">
                <KeyRound className="w-3.5 h-3.5" />
              </div>
              <h3 className="font-extrabold text-sm tracking-tight">
                {mode === 'reset' ? 'Reset Transaction PIN' : 'Change Transaction PIN'}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-400 hover:text-neutral-700 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {step === 'success' ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto scale-110 animate-in zoom-in-50">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-base font-bold">PIN Updated Successfully!</h4>
              <p className="text-xs text-neutral-500">Your wallet is secured with your new 4-digit PIN.</p>
            </div>
          ) : (
            <>
              {/* Instructions */}
              <div className="pt-4 pb-2 text-center space-y-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  {step === 'current' && 'Enter Current PIN'}
                  {step === 'otp' && 'Security Verification (OTP)'}
                  {step === 'new' && 'Enter New 4-Digit PIN'}
                  {step === 'confirm' && 'Confirm New 4-Digit PIN'}
                </h4>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {step === 'current' && 'Enter your existing 4-digit transaction PIN.'}
                  {step === 'otp' && `Enter the 6-digit code sent to ${userPhone.slice(-4)} or email.`}
                  {step === 'new' && 'Choose a secure 4-digit PIN for withdrawals & payments.'}
                  {step === 'confirm' && 'Re-enter your new 4-digit PIN to confirm.'}
                </p>
                {step === 'otp' && (
                  <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 text-[11px] font-bold">
                    <span>Demo OTP Code:</span>
                    <span className="font-mono underline">{demoOtp}</span>
                  </div>
                )}
              </div>

              {/* Dots Indicator */}
              <div className="py-3 text-center space-y-2">
                <motion.div
                  animate={isShaking ? { x: [-10, 10, -10, 10, 0] } : {}}
                  transition={{ duration: 0.4 }}
                  className="flex justify-center items-center gap-2.5 my-2"
                >
                  {Array.from({ length: targetLength }).map((_, index) => {
                    const isFilled = activeValue.length > index;
                    return (
                      <div
                        key={index}
                        className={`${targetLength === 6 ? 'w-9 h-10' : 'w-11 h-11'
                          } rounded-2xl flex items-center justify-center border-2 transition-all duration-200 ${isFilled
                            ? 'border-orange-500 bg-orange-500/10 text-orange-500 scale-105'
                            : isDark
                              ? 'border-neutral-700 bg-neutral-900/80 text-neutral-600'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-300'
                          }`}
                      >
                        {isFilled ? (
                          <div className="w-3.5 h-3.5 rounded-full bg-orange-500 animate-in zoom-in-50 duration-100" />
                        ) : (
                          <div className={`w-2 h-2 rounded-full ${isDark ? 'bg-neutral-700' : 'bg-neutral-300'}`} />
                        )}
                      </div>
                    );
                  })}
                </motion.div>

                {error && (
                  <span className="text-[11px] font-bold text-red-500 block animate-in fade-in duration-150">
                    {error}
                  </span>
                )}
              </div>

              {/* Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2 pt-1 pb-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleKeyPress(num)}
                    className={`h-12 rounded-xl text-lg font-black font-display transition-all active:scale-95 cursor-pointer flex items-center justify-center ${isDark
                        ? 'bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-800 shadow-xs'
                        : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900 border border-neutral-200/80 shadow-xs'
                      }`}
                  >
                    {num}
                  </button>
                ))}

                {/* Bottom Row */}
                <div className="flex items-center justify-center">
                  {step === 'current' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setStep('otp');
                        setError('');
                      }}
                      className="text-[11px] font-bold text-orange-500 hover:underline cursor-pointer"
                    >
                      Forgot?
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleKeyPress('0')}
                  className={`h-12 rounded-xl text-lg font-black font-display transition-all active:scale-95 cursor-pointer flex items-center justify-center ${isDark
                      ? 'bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-800 shadow-xs'
                      : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900 border border-neutral-200/80 shadow-xs'
                    }`}
                >
                  0
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  className={`h-12 rounded-xl text-neutral-500 hover:text-orange-500 transition-all active:scale-95 cursor-pointer flex items-center justify-center ${isDark
                      ? 'bg-neutral-900/60 hover:bg-neutral-800 border border-neutral-800'
                      : 'bg-neutral-100/60 hover:bg-neutral-200 border border-neutral-200/80'
                    }`}
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center justify-center gap-1.5 pt-2 text-[9.5px] text-neutral-400 border-t border-neutral-100 dark:border-neutral-800/80">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Protected by OPay/PalmPay-Grade Security</span>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

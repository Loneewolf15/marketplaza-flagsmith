import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Delete, ShieldCheck, CheckCircle2, Lock, KeyRound, Sparkles } from 'lucide-react';
import { setStoredPin, hasUserSetPin } from '../utils/pinUtils';
import { api } from '../services/apiClient';

interface TransactionPinModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Receives the verified PIN so callers can forward it to the server-side action */
  onSuccess: (pin: string) => void;
  title?: string;
  amount?: number;
  currencySymbol?: string;
  description?: string;
  theme?: 'light' | 'dark';
  userPhone?: string;
  onForgotPin?: () => void;
}

export function TransactionPinModal({
  isOpen,
  onClose,
  onSuccess,
  title = 'Authorize Payment',
  amount,
  currencySymbol = '₦',
  description,
  theme = 'light',
  userPhone = '+234 812 345 6789',
  onForgotPin
}: TransactionPinModalProps) {
  // Modes: 'verify' | 'setup_new' | 'setup_confirm' | 'reset_otp' | 'reset_new' | 'reset_confirm'
  const [modalMode, setModalMode] = useState<
    'verify' | 'setup_new' | 'setup_confirm' | 'reset_otp' | 'reset_new' | 'reset_confirm' | 'success'
  >('verify');

  const [inputVal, setInputVal] = useState<string>('');
  const [firstInputPin, setFirstInputPin] = useState<string>('');
  const [error, setError] = useState<string>('');
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const hasTriggeredSuccessRef = useRef<boolean>(false);

  const demoOtp = '849201';
  const isDark = theme === 'dark';

  // Initialize or reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      hasTriggeredSuccessRef.current = false;
      // The server PIN is authoritative; the local copy only decides the mode if the server is unreachable
      setModalMode(hasUserSetPin() ? 'verify' : 'setup_new');
      api.wallet.pinStatus().then((res: any) => {
        if (res?.status && typeof res.data?.pin_configured === 'boolean') {
          setModalMode(res.data.pin_configured ? 'verify' : 'setup_new');
        }
      }).catch(() => {});
      setInputVal('');
      setFirstInputPin('');
      setError('');
      setIsShaking(false);
      setIsSuccess(false);
    } else {
      hasTriggeredSuccessRef.current = false;
    }
  }, [isOpen]);

  const targetLength = modalMode === 'reset_otp' ? 6 : 4;

  const handleStepCompletion = useCallback((val: string) => {
    if (hasTriggeredSuccessRef.current) return;

    const rejectInput = (message: string) => {
      setIsShaking(true);
      setError(message);
      setTimeout(() => {
        setInputVal('');
        setIsShaking(false);
      }, 600);
    };

    const completeWith = (pin: string, delay: number) => {
      hasTriggeredSuccessRef.current = true;
      setStoredPin(pin);
      setIsSuccess(true);
      setError('');
      setTimeout(() => {
        onSuccess(pin);
      }, delay);
    };

    const saveNewPinOnServer = (pin: string) => {
      hasTriggeredSuccessRef.current = true;
      api.wallet.setPin(pin).then((res: any) => {
        if (res?.status) {
          completeWith(pin, 450);
        } else {
          hasTriggeredSuccessRef.current = false;
          rejectInput(res?.message || 'Could not save your PIN. Please try again.');
        }
      }).catch(() => {
        hasTriggeredSuccessRef.current = false;
        rejectInput('Network error while saving your PIN. Please try again.');
      });
    };

    if (modalMode === 'verify') {
      hasTriggeredSuccessRef.current = true;
      api.wallet.verifyPin(val).then((res: any) => {
        if (res?.status) {
          completeWith(val, 400);
        } else if (res?.data?.pin_configured === false) {
          hasTriggeredSuccessRef.current = false;
          setInputVal('');
          setError('Create your 4-digit transaction PIN to continue.');
          setModalMode('setup_new');
        } else {
          hasTriggeredSuccessRef.current = false;
          rejectInput(res?.message || 'Incorrect PIN. Please try again.');
        }
      }).catch(() => {
        hasTriggeredSuccessRef.current = false;
        rejectInput('Network error while checking your PIN. Please try again.');
      });
    } else if (modalMode === 'setup_new') {
      setFirstInputPin(val);
      setInputVal('');
      setError('');
      setModalMode('setup_confirm');
    } else if (modalMode === 'setup_confirm') {
      if (val === firstInputPin) {
        saveNewPinOnServer(val);
      } else {
        rejectInput('PINs do not match. Please re-enter.');
      }
    } else if (modalMode === 'reset_otp') {
      if (val === demoOtp) {
        setInputVal('');
        setError('');
        setModalMode('reset_new');
      } else {
        setIsShaking(true);
        setError('Invalid OTP code. Please try again.');
        setTimeout(() => {
          setInputVal('');
          setIsShaking(false);
        }, 600);
      }
    } else if (modalMode === 'reset_new') {
      setFirstInputPin(val);
      setInputVal('');
      setError('');
      setModalMode('reset_confirm');
    } else if (modalMode === 'reset_confirm') {
      if (val === firstInputPin) {
        saveNewPinOnServer(val);
      } else {
        rejectInput('PINs do not match. Please re-enter.');
      }
    }
  }, [modalMode, firstInputPin, demoOtp, onSuccess]);

  const handleKeyPress = useCallback((num: string) => {
    if (isSuccess || hasTriggeredSuccessRef.current) return;
    setError('');

    setInputVal(prev => {
      if (prev.length >= targetLength) return prev;
      const next = prev + num;
      if (next.length === targetLength) {
        setTimeout(() => handleStepCompletion(next), 50);
      }
      return next;
    });
  }, [isSuccess, targetLength, handleStepCompletion]);

  const handleDelete = useCallback(() => {
    if (isSuccess) return;
    setError('');
    setInputVal(prev => prev.slice(0, -1));
  }, [isSuccess]);

  // Physical keyboard support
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

  const isSetupMode = modalMode === 'setup_new' || modalMode === 'setup_confirm';
  const isResetMode = modalMode === 'reset_otp' || modalMode === 'reset_new' || modalMode === 'reset_confirm';

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs select-none">
        {/* Backdrop */}
        <div className="absolute inset-0 cursor-pointer" onClick={onClose} />

        {/* Modal Sheet / Dialog */}
        <motion.div
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 26, stiffness: 280 }}
          className={`relative z-10 w-full max-w-sm sm:rounded-3xl rounded-t-3xl border shadow-2xl p-5 overflow-hidden font-sans ${
            isDark ? 'bg-[#18181a] text-white border-neutral-800' : 'bg-white text-neutral-900 border-neutral-100'
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-neutral-100 dark:border-neutral-800/80">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="w-6 h-6 rounded-full bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                {isSetupMode || isResetMode ? <KeyRound className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              </div>
              <h3 className="font-extrabold text-sm tracking-tight truncate">
                {isSetupMode
                  ? 'Set Up 4-Digit Wallet PIN'
                  : isResetMode
                  ? 'Reset Transaction PIN'
                  : title}
              </h3>
            </div>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-400 hover:text-neutral-700 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* First Time Setup Banner */}
          {isSetupMode && (
            <div className={`mt-2.5 p-2.5 rounded-xl border flex items-center gap-2 text-left ${
              isDark ? 'bg-orange-950/20 border-orange-800/40 text-orange-300' : 'bg-orange-50 border-orange-200/80 text-orange-800'
            }`}>
              <Sparkles className="w-4 h-4 text-orange-500 shrink-0" />
              <p className="text-[10.5px] leading-tight font-medium">
                Create a 4-digit PIN once to secure all wallet debits & withdrawals.
              </p>
            </div>
          )}

          {/* Payment Summary Box */}
          {amount !== undefined && amount > 0 && !isResetMode && (
            <div className={`mt-3 p-3 rounded-2xl border text-center space-y-1 ${
              isDark ? 'bg-neutral-900/60 border-neutral-800' : 'bg-orange-50/50 border-orange-100'
            }`}>
              <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">
                Amount to Authorize
              </span>
              <div className="text-2xl font-black font-display text-orange-500">
                {currencySymbol}{amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              {description && (
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium truncate max-w-xs mx-auto">
                  {description}
                </div>
              )}
            </div>
          )}

          {/* Subtitle / Instructions */}
          <div className="pt-3 pb-1 text-center">
            {modalMode === 'verify' && (
              <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                Enter your 4-digit PIN to authorize this debit
              </span>
            )}
            {modalMode === 'setup_new' && (
              <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                Enter a new 4-digit PIN
              </span>
            )}
            {modalMode === 'setup_confirm' && (
              <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                Confirm your 4-digit PIN
              </span>
            )}
            {modalMode === 'reset_otp' && (
              <div className="space-y-1">
                <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium block">
                  Enter 6-digit OTP sent to {userPhone.slice(-4)}
                </span>
                <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400 text-[10px] font-bold">
                  <span>Demo OTP:</span>
                  <span className="font-mono underline">{demoOtp}</span>
                </div>
              </div>
            )}
            {modalMode === 'reset_new' && (
              <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                Enter your new 4-digit PIN
              </span>
            )}
            {modalMode === 'reset_confirm' && (
              <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
                Re-enter new 4-digit PIN to confirm
              </span>
            )}
          </div>

          {/* 4-Digit or 6-Digit Dots Indicator */}
          <div className="py-2 text-center space-y-1.5">
            <motion.div
              animate={isShaking ? { x: [-10, 10, -10, 10, 0] } : {}}
              transition={{ duration: 0.4 }}
              className="flex justify-center items-center gap-3 my-1.5"
            >
              {Array.from({ length: targetLength }).map((_, index) => {
                const isFilled = inputVal.length > index;
                return (
                  <div
                    key={index}
                    className={`${
                      targetLength === 6 ? 'w-9 h-10' : 'w-11 h-11'
                    } rounded-2xl flex items-center justify-center border-2 transition-all duration-200 ${
                      isSuccess
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500 scale-105'
                        : isFilled
                        ? 'border-orange-500 bg-orange-500/10 text-orange-500 scale-105'
                        : isDark
                        ? 'border-neutral-700 bg-neutral-900/80 text-neutral-600'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-300'
                    }`}
                  >
                    {isSuccess ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 animate-in zoom-in-50 duration-150" />
                    ) : isFilled ? (
                      <div className="w-3.5 h-3.5 rounded-full bg-orange-500 animate-in zoom-in-50 duration-100" />
                    ) : (
                      <div className={`w-2 h-2 rounded-full ${isDark ? 'bg-neutral-700' : 'bg-neutral-300'}`} />
                    )}
                  </div>
                );
              })}
            </motion.div>

            {error ? (
              <span className="text-[11px] font-bold text-red-500 block animate-in fade-in duration-150">
                {error}
              </span>
            ) : null}
          </div>

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2 pt-1 pb-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handleKeyPress(num)}
                className={`h-12 rounded-xl text-lg font-black font-display transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
                  isDark
                    ? 'bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-800 shadow-xs'
                    : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900 border border-neutral-200/80 shadow-xs'
                }`}
              >
                {num}
              </button>
            ))}

            {/* Bottom Row: Forgot / Blank / 0 / Delete */}
            <div className="flex items-center justify-center">
              {modalMode === 'verify' && (
                <button
                  type="button"
                  onClick={() => {
                    if (onForgotPin) {
                      onForgotPin();
                    } else {
                      setModalMode('reset_otp');
                      setInputVal('');
                      setError('');
                    }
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
              className={`h-12 rounded-xl text-lg font-black font-display transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
                isDark
                  ? 'bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-800 shadow-xs'
                  : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-900 border border-neutral-200/80 shadow-xs'
              }`}
            >
              0
            </button>

            <button
              type="button"
              onClick={handleDelete}
              className={`h-12 rounded-xl text-neutral-500 hover:text-orange-500 transition-all active:scale-95 cursor-pointer flex items-center justify-center ${
                isDark
                  ? 'bg-neutral-900/60 hover:bg-neutral-800 border border-neutral-800'
                  : 'bg-neutral-100/60 hover:bg-neutral-200 border border-neutral-200/80'
              }`}
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          {/* Security Guarantee Badge */}
          <div className="flex items-center justify-center gap-1.5 pt-2 text-[9.5px] text-neutral-400 border-t border-neutral-100 dark:border-neutral-800/80">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>256-Bit Bank grade escrow protection</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

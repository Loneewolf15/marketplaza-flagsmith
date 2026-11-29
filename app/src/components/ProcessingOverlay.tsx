import { Loader2, ShieldCheck, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';

export interface ProcessingOverlayProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  status: 'processing' | 'success' | 'error';
  errorMessage?: string;
  successTitle?: string;
  successSubtitle?: string;
  actionButtonText?: string;
  onSuccessAction?: () => void;
  onRetry?: () => void;
  onCancel?: () => void;
  theme?: 'light' | 'dark';
}

export function ProcessingOverlay({
  isOpen,
  title,
  subtitle,
  status,
  errorMessage,
  successTitle,
  successSubtitle,
  actionButtonText,
  onSuccessAction,
  onRetry,
  onCancel,
  theme = 'light'
}: ProcessingOverlayProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[100] flex items-center justify-center p-4 animate-fade-in select-none">
      <div 
        className={`w-full max-w-sm rounded-3xl p-6 shadow-2xl text-center space-y-5 border transition-all duration-300 ${
          theme === 'dark' 
            ? 'bg-[#181818] border-neutral-800 text-white' 
            : 'bg-white border-neutral-100 text-black'
        }`}
      >
        {/* Processing State */}
        {status === 'processing' && (
          <div className="space-y-4 py-2">
            <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
              {/* Outer pulsing ring */}
              <div className="absolute inset-0 rounded-full border-4 border-orange-500/20 animate-ping opacity-30" />
              <div className="absolute inset-0 rounded-full border-4 border-t-[#FF6B00] border-r-orange-400 border-b-transparent border-l-transparent animate-spin" />
              
              {/* Center icon container */}
              <div className="w-14 h-14 rounded-full bg-orange-50 dark:bg-orange-950/40 flex items-center justify-center text-[#FF6B00]">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>
            </div>

            <div>
              <h3 className="font-display font-extrabold text-base tracking-tight mb-1">
                {title}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed px-2">
                {subtitle || 'Please wait while Marketplaza securely processes your request...'}
              </p>
            </div>

            {/* Simulated progress indicator bar */}
            <div className="w-full h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
              <div className="h-full bg-orange-500 animate-pulse rounded-full w-3/4 transition-all duration-1000" />
            </div>

            {/* Escrow badge footer */}
            <div className="pt-2 flex items-center justify-center gap-1.5 text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>Escrow Safe Transaction</span>
            </div>
          </div>
        )}

        {/* Success State */}
        {status === 'success' && (
          <div className="space-y-4 py-2 animate-fade-in">
            <div className="w-16 h-16 mx-auto rounded-full bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-500 flex items-center justify-center text-emerald-500">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div>
              <h3 className="font-display font-extrabold text-base text-emerald-600 dark:text-emerald-400 tracking-tight mb-1">
                {successTitle || 'Action Successful'}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed px-2">
                {successSubtitle || 'Your request has been processed successfully.'}
              </p>
            </div>

            {onSuccessAction && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onSuccessAction}
                  className="w-full bg-[#FF6B00] hover:bg-orange-600 text-white h-11 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-[0.98]"
                >
                  <span>{actionButtonText || 'View Ad / Ads Manager'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Error State */}
        {status === 'error' && (
          <div className="space-y-4 py-2 animate-fade-in">
            <div className="w-16 h-16 mx-auto rounded-full bg-red-50 dark:bg-red-950/40 border-2 border-red-500 flex items-center justify-center text-red-500">
              <AlertCircle className="w-8 h-8" />
            </div>

            <div>
              <h3 className="font-display font-extrabold text-base text-red-600 dark:text-red-400 tracking-tight mb-1">
                Processing Failed
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed px-2">
                {errorMessage || 'An error occurred while processing your request. Please try again.'}
              </p>
            </div>

            <div className="space-y-2 pt-2">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="w-full bg-[#FF6B00] hover:bg-orange-600 text-white h-11 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-[0.98]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Action
                </button>
              )}
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="w-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 h-10 rounded-xl font-bold text-xs cursor-pointer transition-all"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

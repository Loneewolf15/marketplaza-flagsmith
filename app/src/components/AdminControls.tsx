import { ShieldCheck, FileText, Sparkles, ChevronRight, ToggleLeft, ToggleRight, RotateCcw } from 'lucide-react';

export interface AdminControlsProps {
  onOpenAdminDashboard: () => void;
  onOpenWireframe: () => void;
  onOpenSandbox: () => void;
  // Optional legacy props maintained for backward compatibility
  onOpenPitchDeck?: () => void;
  onReset?: () => void;
  onSimulateCommission?: () => void;
  onToggleEmptyStates?: () => void;
  emptyStatesActive?: boolean;
  currencySymbol?: string;
  onSelectCurrency?: (symbol: string) => void;
  onTriggerSuccess?: (type: 'order' | 'published' | 'account' | null) => void;
  onBypassLogin?: () => void;
  deliveryRole?: 'none' | 'pending' | 'approved' | 'rejected';
  onAdminApproveDelivery?: (status: 'approved' | 'rejected') => void;
}

export function AdminControls({
  onOpenAdminDashboard,
  onOpenWireframe,
  onOpenSandbox,
  onOpenPitchDeck,
  onBypassLogin,
  onReset,
  emptyStatesActive,
  onToggleEmptyStates
}: AdminControlsProps) {
  const handleOpenWireframe = onOpenWireframe || onOpenPitchDeck;

  return (
    <div 
      id="admin-controls-card" 
      className="w-full lg:w-72 bg-neutral-900/95 backdrop-blur-md text-white rounded-3xl p-4 sm:p-5 shadow-2xl border border-neutral-800 space-y-3.5 font-sans text-left transition-all"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-neutral-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <h4 className="text-xs font-black uppercase tracking-wider text-neutral-200">
            MVP SIMULATOR OPTION
          </h4>
        </div>
        <span className="text-[10px] font-mono text-neutral-400 bg-neutral-800 px-2 py-0.5 rounded-full">
          v1.0
        </span>
      </div>

      {/* 3 Nav Options */}
      <div className="space-y-2.5">
        {/* 1. ADMIN login */}
        <button
          id="btn-nav-admin-login"
          onClick={onOpenAdminDashboard}
          className="w-full group p-3 rounded-2xl bg-neutral-950 hover:bg-neutral-800/90 border border-neutral-800 hover:border-[#FF6B00]/60 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between text-left shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/30 flex items-center justify-center text-[#FF6B00] group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-white group-hover:text-[#FF6B00] transition-colors">
                ADMIN login
              </div>
              <div className="text-[10px] text-neutral-400 font-medium">
                Console &amp; Governance
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
        </button>

        {/* 2. PRD SYSTEM */}
        <button
          id="btn-nav-prd-system"
          onClick={handleOpenWireframe}
          className="w-full group p-3 rounded-2xl bg-neutral-950 hover:bg-neutral-800/90 border border-neutral-800 hover:border-blue-500/60 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between text-left shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-white group-hover:text-blue-400 transition-colors flex items-center gap-1.5">
                PRD SYSTEM
                <span className="text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-500/30">
                  85-Pt Draft
                </span>
              </div>
              <div className="text-[10px] text-neutral-400 font-medium">
                Points 1–85 Structured Specs
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
        </button>

        {/* 3. SANDBOX ENVIRONMENT */}
        <button
          id="btn-nav-sandbox-environment"
          onClick={onOpenSandbox}
          className="w-full group p-3 rounded-2xl bg-gradient-to-r from-neutral-950 via-neutral-900 to-neutral-950 hover:from-neutral-900 hover:to-neutral-850 border border-amber-500/40 hover:border-amber-500/80 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-between text-left shadow-md shadow-amber-500/5"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 fill-amber-400/30" />
            </div>
            <div>
              <div className="text-xs font-black text-white group-hover:text-amber-400 transition-colors">
                SANDBOX ENVIRONMENT
              </div>
              <div className="text-[10px] text-neutral-400 font-medium">
                Simulations, Overlays &amp; Reset
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
        </button>
      </div>

      {/* Quick Admin Simulator Shortcuts */}
      {(onBypassLogin || onReset || onToggleEmptyStates) && (
        <div className="pt-2 border-t border-neutral-800/80 grid grid-cols-2 gap-2 text-[10px]">
          {onBypassLogin && (
            <button
              onClick={onBypassLogin}
              className="p-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-neutral-300 font-bold border border-neutral-800 transition-all text-center cursor-pointer"
            >
              Quick Buyer/Seller Toggle
            </button>
          )}
          {onToggleEmptyStates && (
            <button
              onClick={onToggleEmptyStates}
              className="p-2 rounded-xl bg-neutral-950 hover:bg-neutral-800 text-neutral-300 font-bold border border-neutral-800 transition-all text-center cursor-pointer flex items-center justify-center gap-1"
            >
              {emptyStatesActive ? <ToggleRight className="w-3.5 h-3.5 text-emerald-400" /> : <ToggleLeft className="w-3.5 h-3.5 text-neutral-500" />}
              <span>Empty States</span>
            </button>
          )}
          {onReset && (
            <button
              onClick={onReset}
              className="col-span-2 p-2 rounded-xl bg-neutral-950 hover:bg-red-500/20 text-neutral-400 hover:text-red-400 font-bold border border-neutral-800 transition-all text-center cursor-pointer flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Simulator Cache</span>
            </button>
          )}
        </div>
      )}

      {/* Subtle Footer */}
      <div className="pt-2 border-t border-neutral-800/80 flex items-center justify-between text-[10px] text-neutral-400">
        <span>Clean Floating Nav</span>
        <span className="text-[#FF6B00] font-medium">Interactive Demo</span>
      </div>
    </div>
  );
}

export default AdminControls;

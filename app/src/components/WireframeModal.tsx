import { useState } from 'react';
import { 
  X, Copy, Check, ShieldCheck, 
  Search, Download, BookOpen
} from 'lucide-react';
import { Prd85SystemViewer } from './Prd85SystemViewer';
import { PRD_85_POINTS, getFull85PointMarkdown } from '../data/prd85PointsData';
import { copyToClipboard } from '../utils/clipboard';

export interface WireframeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onShowToast?: (msg: string) => void;
  initialViewMode?: string;
}

export function WireframeModal({ isOpen, onClose, onShowToast }: WireframeModalProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedPrd, setCopiedPrd] = useState<boolean>(false);

  if (!isOpen) return null;

  // PRD System theme style classes
  const themeStyles = {
    gridDots: 'radial-gradient(#1E3A8A 1px, transparent 1px)'
  };

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-5 font-sans text-left overflow-hidden">
      <div className="bg-[#0A0A0C] border border-neutral-800 text-white rounded-3xl w-full max-w-7xl h-[94vh] flex flex-col shadow-2xl overflow-hidden relative">
        
        {/* Top Control Header */}
        <div className="p-3.5 sm:p-4 border-b border-neutral-800 bg-[#111114] flex flex-col md:flex-row justify-between items-start md:items-center gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FF6B00]/15 text-[#FF6B00] border border-[#FF6B00]/30 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display font-black text-sm sm:text-base text-white tracking-tight">
                  Marketplaza 85-Point Product Requirements Document (PRD) System
                </h3>
                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#FF6B00] text-white font-mono">
                  Points 1 to 85
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 font-medium">
                Structured product specification with instant search across all 85 points, sections, user flows, and acceptance criteria.
              </p>
            </div>
          </div>

          {/* Controls Bar */}
          <div className="flex items-center gap-2 flex-wrap self-end md:self-auto text-xs">
            {/* Quick Export PRD Button */}
            <button
              onClick={() => {
                const markdown = getFull85PointMarkdown();
                const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'MARKETPLAZA_85_POINT_PRD.md';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                if (onShowToast) onShowToast('Downloaded MARKETPLAZA_85_POINT_PRD.md');
              }}
              className="px-3 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-all"
              title="Download MARKETPLAZA_85_POINT_PRD.md"
            >
              <Download className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>Download PRD.md</span>
            </button>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-neutral-800 hover:bg-neutral-700 text-neutral-400 hover:text-white flex items-center justify-center transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Main Content Container */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row bg-[#08080A]">
          
          {/* SCREEN / PRD NAVIGATION SIDEBAR */}
          <div className="w-full md:w-72 border-b md:border-b-0 md:border-r border-neutral-800 bg-[#0E0E11] flex flex-col shrink-0">
            <div className="p-3 border-b border-neutral-800/80 flex items-center justify-between">
              <span className="text-[10px] font-mono font-black uppercase text-neutral-400 tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3 h-3 text-[#FF6B00]" />
                85-Point PRD Index
              </span>
              <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                Points 1-85
              </span>
            </div>

            {/* Sidebar search for points */}
            <div className="p-2 border-b border-neutral-800/60">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search PRD points (e.g. escrow, 42)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-2 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-[11px] text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1 no-scrollbar text-xs">
              {PRD_85_POINTS.filter(p => {
                if (!searchQuery) return true;
                const q = searchQuery.toLowerCase();
                return p.num.toString() === q || p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
              }).map((point) => (
                <button
                  key={point.num}
                  onClick={() => {
                    const el = document.getElementById(`prd-point-${point.num}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    if (onShowToast) onShowToast(`Navigated to Point #${point.num}`);
                  }}
                  className="w-full p-2 rounded-xl text-left transition-all border border-neutral-800/60 bg-neutral-900/40 text-neutral-300 hover:bg-neutral-800 hover:text-white flex items-center gap-2 cursor-pointer group"
                >
                  <span className="w-5 h-5 rounded bg-neutral-800 group-hover:bg-[#FF6B00] group-hover:text-white text-[#FF6B00] font-mono text-[10px] font-black flex items-center justify-center shrink-0">
                    {point.num}
                  </span>
                  <div className="truncate flex-1">
                    <div className="font-bold text-[11px] text-neutral-200 group-hover:text-white truncate">
                      {point.title}
                    </div>
                    <div className="text-[9px] text-neutral-500 truncate">
                      {point.category}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Sidebar Bottom Quick Actions */}
            <div className="p-3 border-t border-neutral-800 bg-[#111114] space-y-2">
              <button
                onClick={() => {
                  copyToClipboard(getFull85PointMarkdown());
                  setCopiedPrd(true);
                  if (onShowToast) onShowToast('Full 85-Point PRD Markdown copied to clipboard!');
                  setTimeout(() => setCopiedPrd(false), 2000);
                }}
                className="w-full py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                {copiedPrd ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5 text-white" />}
                <span>{copiedPrd ? 'Copied Full 85 PRD!' : 'Copy Full 85 PRD'}</span>
              </button>

              <button
                onClick={() => {
                  const markdown = getFull85PointMarkdown();
                  const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'MARKETPLAZA_85_POINT_PRD.md';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                  if (onShowToast) onShowToast('Downloaded MARKETPLAZA_85_POINT_PRD.md');
                }}
                className="w-full py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-medium rounded-xl border border-neutral-700 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#FF6B00]" />
                <span>Download PRD.md</span>
              </button>
            </div>
          </div>

          {/* MAIN PRD 85-POINT SYSTEM VIEWPORT */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-6 flex flex-col relative" style={{
            backgroundImage: themeStyles.gridDots,
            backgroundSize: "16px 16px"
          }}>
            <Prd85SystemViewer onShowToast={onShowToast} />
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-3 px-6 bg-[#111114] border-t border-neutral-800 flex flex-col sm:flex-row justify-between items-center gap-2 text-xs shrink-0">
          <div className="flex items-center gap-2 text-neutral-400 text-[11px]">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>Marketplaza 85-Point PRD System • Complete End-to-End Product Specifications (1-85)</span>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-white font-bold rounded-xl transition-all cursor-pointer"
          >
            Close PRD System
          </button>
        </div>

      </div>
    </div>
  );
}

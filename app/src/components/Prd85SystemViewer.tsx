import React, { useState, useMemo } from 'react';
import { 
  Search, Copy, Check, Download, BookOpen, ChevronRight, 
  Sparkles, Layers, ShieldCheck, Database, Filter, ArrowRight,
  ExternalLink, Hash, CheckCircle2, BookmarkCheck, ListFilter, X
} from 'lucide-react';
import { PRD_85_POINTS, PRD_CATEGORIES, PrdPoint, getFull85PointMarkdown } from '../data/prd85PointsData';
import { copyToClipboard } from '../utils/clipboard';

interface Prd85SystemViewerProps {
  onShowToast?: (msg: string) => void;
}

export function Prd85SystemViewer({ onShowToast }: Prd85SystemViewerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All 85 Points');
  const [copiedAll, setCopiedAll] = useState(false);
  const [copiedPointId, setCopiedPointId] = useState<number | null>(null);

  // Filtered points
  const filteredPoints = useMemo(() => {
    return PRD_85_POINTS.filter(p => {
      const matchesCategory = selectedCategory === 'All 85 Points' || p.category === selectedCategory;
      if (!matchesCategory) return false;
      
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();
      const numMatch = p.num.toString() === q || `point ${p.num}` === q || `#${p.num}` === q;
      const titleMatch = p.title.toLowerCase().includes(q);
      const summaryMatch = p.summary.toLowerCase().includes(q);
      const detailsMatch = p.details.toLowerCase().includes(q);

      return numMatch || titleMatch || summaryMatch || detailsMatch;
    });
  }, [searchQuery, selectedCategory]);

  const handleCopyAll = () => {
    const markdown = getFull85PointMarkdown();
    copyToClipboard(markdown);
    setCopiedAll(true);
    if (onShowToast) onShowToast('Full 85-Point PRD markdown copied to clipboard!');
    setTimeout(() => setCopiedAll(false), 2500);
  };

  const handleCopySinglePoint = (point: PrdPoint) => {
    const pointMd = `## ${point.num}. ${point.title}\n\n${point.details}`;
    copyToClipboard(pointMd);
    setCopiedPointId(point.num);
    if (onShowToast) onShowToast(`Copied Point #${point.num}: ${point.title}`);
    setTimeout(() => setCopiedPointId(null), 2000);
  };

  const handleDownloadMarkdown = () => {
    const markdown = getFull85PointMarkdown();
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'MARKETPLAZA_FINAL_PRD_85_POINTS.md');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    if (onShowToast) onShowToast('Downloaded MARKETPLAZA_FINAL_PRD_85_POINTS.md');
  };

  const scrollToPoint = (pointNum: number) => {
    const el = document.getElementById(`prd-point-${pointNum}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Helper to render markdown-like details into structured React elements
  const renderDetails = (text: string) => {
    const lines = text.split('\n');
    return (
      <div className="space-y-3 text-neutral-300 text-xs leading-relaxed font-sans">
        {lines.map((line, idx) => {
          const trimmed = line.trim();
          
          if (!trimmed) {
            return <div key={idx} className="h-1" />;
          }

          // Sub-heading 3
          if (trimmed.startsWith('### ')) {
            const heading = trimmed.replace('### ', '');
            return (
              <h4 key={idx} className="text-sm font-bold text-white mt-3 pt-2 border-t border-neutral-800/80 flex items-center gap-1.5 font-display">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />
                {heading}
              </h4>
            );
          }

          // Blockquote or Callout
          if (trimmed.startsWith('> ')) {
            const quote = trimmed.replace('> ', '');
            return (
              <div key={idx} className="my-2 p-3 rounded-xl bg-neutral-900/90 border-l-2 border-[#FF6B00] text-amber-200/90 text-[11px] leading-normal font-mono">
                {quote.replace(/\*\*/g, '')}
              </div>
            );
          }

          // Flow Diagram (e.g. `Step 1 → Step 2 → Step 3`)
          if (trimmed.includes('→') && (trimmed.startsWith('`') || trimmed.includes('Flow') || trimmed.includes('State') || trimmed.includes('Hierarchy'))) {
            const clean = trimmed.replace(/`/g, '');
            return (
              <div key={idx} className="my-2 p-2.5 rounded-xl bg-neutral-950 border border-neutral-800 text-neutral-200 font-mono text-[11px] overflow-x-auto flex items-center gap-1.5 flex-wrap">
                {clean.split('→').map((node, nIdx, arr) => (
                  <React.Fragment key={nIdx}>
                    <span className="px-2 py-0.5 rounded bg-neutral-800 text-neutral-100 font-medium">
                      {node.trim()}
                    </span>
                    {nIdx < arr.length - 1 && (
                      <ArrowRight className="w-3 h-3 text-[#FF6B00] shrink-0" />
                    )}
                  </React.Fragment>
                ))}
              </div>
            );
          }

          // Numbered item (e.g. 1. 2. ...)
          if (/^\d+\.\s/.test(trimmed)) {
            const content = trimmed.replace(/^\d+\.\s/, '');
            const num = trimmed.match(/^\d+/)?.[0];
            return (
              <div key={idx} className="flex items-start gap-2 text-neutral-200 pl-1">
                <span className="w-4 h-4 rounded-full bg-neutral-800 text-[10px] font-mono text-[#FF6B00] flex items-center justify-center shrink-0 mt-0.5 font-bold">
                  {num}
                </span>
                <span dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(content) }} />
              </div>
            );
          }

          // Bullet point
          if (trimmed.startsWith('- ') || trimmed.startsWith('• ') || trimmed.startsWith('* ')) {
            const bullet = trimmed.replace(/^[-•*]\s/, '');
            return (
              <div key={idx} className="flex items-start gap-2 text-neutral-300 pl-2">
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-600 shrink-0 mt-1.5" />
                <span dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(bullet) }} />
              </div>
            );
          }

          // Standard paragraph
          return (
            <p key={idx} dangerouslySetInnerHTML={{ __html: formatInlineMarkdown(trimmed) }} />
          );
        })}
      </div>
    );
  };

  const formatInlineMarkdown = (str: string) => {
    return str
      .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-neutral-900 border border-neutral-800 text-[#FF8A33] font-mono text-[10px]">$1</code>');
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6 my-2 text-left">
      {/* Hero Header Banner */}
      <div className="bg-[#111115] border border-neutral-800 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-[#FF6B00]/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-[#FF6B00] text-white font-mono tracking-wider">
                FINAL PRD DRAFT
              </span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                POINTS 1 TO 85 COMPLETE
              </span>
              <span className="text-[10px] font-mono text-neutral-400 bg-neutral-800 px-2 py-0.5 rounded">
                LAUNCH: NOV 2026
              </span>
            </div>
            
            <h2 className="text-xl sm:text-3xl font-black text-white font-display tracking-tight">
              MARKETPLAZA FINAL PRODUCT REQUIREMENTS
            </h2>
            <p className="text-xs sm:text-sm text-neutral-400 mt-1.5 max-w-3xl leading-relaxed">
              Exhaustive 85-point master specification covering core vision, dual navigation hierarchy, RBAC, buyer/seller/partner lifecycles, ledger-driven wallet, enterprise admin console, and non-negotiable architectural principles.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              id="btn-copy-full-85-prd"
              onClick={handleCopyAll}
              className="px-3.5 py-2 bg-[#FF6B00] hover:bg-[#E05E00] text-white font-bold rounded-2xl text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-lg active:scale-95"
            >
              {copiedAll ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5 text-white" />}
              <span>{copiedAll ? 'All 85 Copied!' : 'Copy Full 85-Point PRD'}</span>
            </button>

            <button
              id="btn-download-full-85-prd"
              onClick={handleDownloadMarkdown}
              className="px-3.5 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 font-bold rounded-2xl text-xs flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              title="Download full document as Markdown"
            >
              <Download className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>Download .MD</span>
            </button>
          </div>
        </div>

        {/* Quick Meta Specs Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-6 pt-5 border-t border-neutral-800 text-xs">
          <div className="bg-[#0A0A0C] p-2.5 rounded-xl border border-neutral-800/80">
            <span className="text-[10px] text-neutral-500 font-mono block uppercase">Total Spec Scope</span>
            <span className="font-bold text-white text-xs sm:text-sm">85 Exhaustive Points</span>
          </div>
          <div className="bg-[#0A0A0C] p-2.5 rounded-xl border border-neutral-800/80">
            <span className="text-[10px] text-neutral-500 font-mono block uppercase">Navigation Hierarchy</span>
            <span className="font-bold text-[#FF6B00] text-xs sm:text-sm">Top (4) | Main (5)</span>
          </div>
          <div className="bg-[#0A0A0C] p-2.5 rounded-xl border border-neutral-800/80">
            <span className="text-[10px] text-neutral-500 font-mono block uppercase">Monetization & Fee</span>
            <span className="font-bold text-emerald-400 text-xs sm:text-sm">0.5% Trade Fee + Ads</span>
          </div>
          <div className="bg-[#0A0A0C] p-2.5 rounded-xl border border-neutral-800/80">
            <span className="text-[10px] text-neutral-500 font-mono block uppercase">Non-Negotiable Rules</span>
            <span className="font-bold text-sky-400 text-xs sm:text-sm">12 Backend Axioms</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#0D0D11] border border-neutral-800 rounded-2xl p-3.5 space-y-3 shadow-lg">
        <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="input-prd-search"
              type="text"
              placeholder="Search points by number (e.g. '83') or topic ('escrow', 'wallet', 'partner', 'PSS')..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 rounded-xl bg-[#08080A] border border-neutral-800 text-neutral-200 placeholder-neutral-500 text-xs focus:outline-none focus:border-[#FF6B00] transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300 text-xs"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="text-[11px] font-mono text-neutral-400 flex items-center gap-1.5 self-end sm:self-auto shrink-0">
            <span>Showing</span>
            <span className="font-bold text-white bg-neutral-800 px-2 py-0.5 rounded">
              {filteredPoints.length} of 85
            </span>
            <span>Points</span>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 text-xs">
          {PRD_CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap text-[11px] transition-all cursor-pointer shrink-0 ${
                  isActive 
                    ? 'bg-[#FF6B00] text-white font-bold shadow-sm' 
                    : 'bg-neutral-900 hover:bg-neutral-800 text-neutral-400 hover:text-white border border-neutral-800/80'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Numeric Quick Jump Grid (85 Points) */}
        <div className="pt-2 border-t border-neutral-800/60 flex items-center gap-1 overflow-x-auto no-scrollbar py-1">
          <span className="text-[10px] font-mono uppercase text-neutral-500 mr-1 shrink-0 flex items-center gap-1">
            <Hash className="w-3 h-3 text-[#FF6B00]" /> Jump:
          </span>
          {PRD_85_POINTS.map((pt) => {
            return (
              <button
                key={pt.num}
                onClick={() => {
                  setSelectedCategory('All 85 Points');
                  setSearchQuery('');
                  setTimeout(() => scrollToPoint(pt.num), 50);
                }}
                className="w-6 h-6 rounded-md bg-neutral-900 hover:bg-[#FF6B00] hover:text-white text-neutral-400 border border-neutral-800 font-mono text-[10px] flex items-center justify-center shrink-0 transition-all cursor-pointer font-bold"
                title={`Jump to Point #${pt.num}: ${pt.title}`}
              >
                {pt.num}
              </button>
            );
          })}
        </div>
      </div>

      {/* The 85 Points List */}
      <div className="space-y-4">
        {filteredPoints.length === 0 ? (
          <div className="p-8 text-center bg-[#0D0D11] border border-neutral-800 rounded-3xl space-y-2">
            <BookOpen className="w-8 h-8 text-neutral-600 mx-auto" />
            <p className="text-sm font-bold text-neutral-300">No matching points found</p>
            <p className="text-xs text-neutral-500">Try adjusting your search query or select "All 85 Points".</p>
            <button
              onClick={() => { setSearchQuery(''); setSelectedCategory('All 85 Points'); }}
              className="mt-2 px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-medium cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredPoints.map((point) => {
            return (
              <section
                key={point.num}
                id={`prd-point-${point.num}`}
                className="bg-[#0D0D11] border border-neutral-800 hover:border-neutral-700 rounded-3xl p-5 sm:p-6 space-y-3.5 text-neutral-300 shadow-lg transition-all scroll-mt-20"
              >
                {/* Point Header Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-800 pb-3">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="w-8 h-8 rounded-xl bg-[#FF6B00]/15 border border-[#FF6B00]/40 text-[#FF6B00] font-mono text-xs font-black flex items-center justify-center shrink-0 shadow-sm">
                      #{point.num}
                    </span>
                    <h3 className="text-sm sm:text-base font-black text-white font-display tracking-tight">
                      {point.title}
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neutral-900 border border-neutral-800 text-neutral-400">
                      {point.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      onClick={() => handleCopySinglePoint(point)}
                      className="px-2.5 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-white text-[11px] font-medium flex items-center gap-1 transition-all cursor-pointer"
                      title="Copy this section's markdown"
                    >
                      {copiedPointId === point.num ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-neutral-400" />
                          <span>Copy Point</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Point Summary Pill */}
                <div className="text-[11px] text-neutral-400 font-medium italic">
                  {point.summary}
                </div>

                {/* Point Detailed Structured Body */}
                <div className="pt-1">
                  {renderDetails(point.details)}
                </div>
              </section>
            );
          })
        )}
      </div>

      {/* Footer Navigation Note */}
      <div className="bg-[#111115] border border-neutral-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-400">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Marketplaza Master Specifications • All 85 Points Verified from Source PDF</span>
        </div>
        <button
          onClick={handleCopyAll}
          className="text-[#FF6B00] hover:underline font-bold cursor-pointer"
        >
          Copy Complete Raw Document ↑
        </button>
      </div>
    </div>
  );
}

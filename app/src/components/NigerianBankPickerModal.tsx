import React, { useState, useMemo } from 'react';
import { Search, X, Check, Building2 } from 'lucide-react';
import { NIGERIAN_BANKS } from '../data/nigerianBanks';

interface NigerianBankPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedBank: string;
  onSelectBank: (bankName: string) => void;
  theme?: 'dark' | 'light';
}

export const NigerianBankPickerModal: React.FC<NigerianBankPickerModalProps> = ({
  isOpen,
  onClose,
  selectedBank,
  onSelectBank,
  theme = 'light',
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredBanks = useMemo(() => {
    if (!searchQuery.trim()) {
      return NIGERIAN_BANKS;
    }
    const query = searchQuery.toLowerCase().trim();
    return NIGERIAN_BANKS.filter((bank) => {
      return bank.name.toLowerCase().includes(query) || bank.code.toLowerCase().includes(query);
    });
  }, [searchQuery]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div 
        className={`w-full max-w-lg max-h-[85vh] sm:max-h-[80vh] rounded-t-[28px] sm:rounded-2xl flex flex-col shadow-2xl overflow-hidden transition-colors duration-300 ${
          isDark ? 'bg-[#161616] text-white border border-neutral-800' : 'bg-white text-neutral-900 border border-neutral-200'
        }`}
      >
        {/* Header */}
        <div className={`p-4 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'border-neutral-800' : 'border-neutral-100'
        }`}>
          <div>
            <h3 className="font-extrabold text-sm sm:text-base tracking-tight">Select Bank</h3>
            <p className="text-[11px] text-neutral-500 mt-0.5">
              Choose your destination bank or search below
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              isDark ? 'bg-neutral-800 text-neutral-400 hover:text-white' : 'bg-neutral-100 text-neutral-500 hover:text-neutral-900'
            }`}
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Input Bar */}
        <div className={`p-3.5 border-b shrink-0 ${isDark ? 'border-neutral-800 bg-[#121212]' : 'border-neutral-100 bg-neutral-50/80'}`}>
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bank name (e.g. OPay, GTBank, PalmPay, Access)..."
              autoFocus
              className={`w-full pl-9 pr-9 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-orange-500/40 border ${
                isDark 
                  ? 'bg-neutral-900 border-neutral-800 text-white placeholder-neutral-500 focus:border-orange-500' 
                  : 'bg-white border-neutral-200 text-neutral-900 placeholder-neutral-400 focus:border-orange-500'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 p-0.5 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Bank List Container - All Banks Unified */}
        <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {filteredBanks.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-10 h-10 rounded-full bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto mb-2 text-neutral-400">
                <Search className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-neutral-500 dark:text-neutral-400">No bank found</p>
              <p className="text-[11px] text-neutral-400 mt-1 max-w-xs mx-auto">
                Check your spelling or try searching with another keyword.
              </p>
            </div>
          ) : (
            filteredBanks.map((bank) => {
              const isSelected = selectedBank === bank.name;
              return (
                <button
                  key={bank.id}
                  type="button"
                  onClick={() => {
                    onSelectBank(bank.name);
                    onClose();
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left transition-all cursor-pointer group ${
                    isSelected
                      ? isDark
                        ? 'bg-orange-500/15 border border-orange-500/30 text-white'
                        : 'bg-orange-50 border border-orange-200 text-orange-950'
                      : isDark
                        ? 'hover:bg-neutral-800/70 text-neutral-200 border border-transparent'
                        : 'hover:bg-neutral-100 text-neutral-800 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-orange-500 text-white'
                        : isDark
                          ? 'bg-neutral-800 text-neutral-300 group-hover:text-orange-400'
                          : 'bg-neutral-100 text-neutral-600 group-hover:text-orange-500'
                    }`}>
                      <Building2 className="w-4 h-4" />
                    </div>
                    <span className={`text-xs sm:text-[13px] font-bold block truncate ${
                      isSelected ? 'text-orange-500 dark:text-orange-400' : ''
                    }`}>
                      {bank.name}
                    </span>
                  </div>

                  <div className="shrink-0 flex items-center">
                    {isSelected ? (
                      <div className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-2xs">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-neutral-300 dark:border-neutral-700 group-hover:border-orange-400 transition-colors" />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className={`p-2.5 border-t text-center text-[10.5px] text-neutral-400 shrink-0 ${
          isDark ? 'border-neutral-800 bg-[#121212]' : 'border-neutral-100 bg-neutral-50'
        }`}>
          <span>{filteredBanks.length} banks available</span>
        </div>
      </div>
    </div>
  );
};

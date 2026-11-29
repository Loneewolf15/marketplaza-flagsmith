import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  MapPin, 
  Star, 
  Wrench, 
  ShieldCheck, 
  Briefcase, 
  DollarSign, 
  Sparkles, 
  ChevronRight, 
  X, 
  RefreshCw, 
  Award,
  Users,
  CheckCircle,
  ExternalLink
} from 'lucide-react';
import { ARTISAN_TRADES, getTradeDefinition } from '../data/artisanTrades';
import { NIGERIAN_STATES_AND_LGAS } from '../data/locations';
import { api } from '../services/apiClient';
import { ArtisanProfile } from '../types';
import { ArtisanProfileModal } from './ArtisanProfileModal';

interface ArtisansDiscoveryTabProps {
  onOpenBecomeArtisan?: () => void;
  currencySymbol?: string;
  theme?: 'light' | 'dark';
}

export function ArtisansDiscoveryTab({
  onOpenBecomeArtisan,
  currencySymbol = 'NGN ',
  theme = 'light'
}: ArtisansDiscoveryTabProps) {
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedTrade, setSelectedTrade] = useState<string>('all');
  const [selectedState, setSelectedState] = useState<string>('');
  const [selectedLga, setSelectedLga] = useState<string>('');

  // Data State
  const [loading, setLoading] = useState<boolean>(true);
  const [artisans, setArtisans] = useState<ArtisanProfile[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Modal State
  const [selectedArtisanForModal, setSelectedArtisanForModal] = useState<ArtisanProfile | null>(null);

  // Fetch artisans from API
  const fetchArtisans = async () => {
    try {
      setLoading(true);
      setErrorNotice(null);

      const params: Record<string, string> = {};
      if (searchQuery.trim()) params.q = searchQuery.trim();
      if (selectedTrade && selectedTrade !== 'all') params.trade = selectedTrade;
      if (selectedState) params.state = selectedState;
      if (selectedLga) params.lga = selectedLga;

      const res = await api.artisans.search(params);
      if (res.status && res.data) {
        // Backend returns { total, artisans }
        const list = Array.isArray(res.data.artisans) 
          ? res.data.artisans 
          : Array.isArray(res.data) 
            ? res.data 
            : [];
        setArtisans(list);
        setTotalCount(res.data.total ?? list.length);
      } else {
        setArtisans([]);
        setTotalCount(0);
      }
    } catch (err: any) {
      setErrorNotice(err.message || 'Error loading directory of skilled service providers.');
      setArtisans([]);
    } finally {
      setLoading(false);
    }
  };

  // Debounced search on param change
  useEffect(() => {
    const handler = setTimeout(() => {
      fetchArtisans();
    }, 250);
    return () => clearTimeout(handler);
  }, [searchQuery, selectedTrade, selectedState, selectedLga]);

  // Selected state's LGA list
  const stateLGAs = useMemo(() => {
    if (!selectedState) return [];
    const match = NIGERIAN_STATES_AND_LGAS.find(s => s.state === selectedState);
    return match ? match.lgas : [];
  }, [selectedState]);

  const handleStateSelect = (state: string) => {
    setSelectedState(state);
    setSelectedLga('');
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedTrade('all');
    setSelectedState('');
    setSelectedLga('');
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() || 
    selectedTrade !== 'all' || 
    selectedState || 
    selectedLga
  );

  const isDark = theme === 'dark';

  return (
    <div className={`min-h-[85vh] font-sans pb-16 ${isDark ? 'text-white' : 'text-neutral-900'}`}>
      
      {/* Top Banner / Hero */}
      <div className={`p-6 sm:p-8 rounded-3xl border mb-6 relative overflow-hidden ${
        isDark 
          ? 'bg-gradient-to-br from-neutral-900 via-neutral-900 to-neutral-800 border-neutral-800' 
          : 'bg-gradient-to-br from-orange-50/80 via-white to-amber-50/50 border-orange-100'
      }`}>
        <div className="max-w-2xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-[#FF6B00]/10 text-[#FF6B00] border border-[#FF6B00]/20">
            <Wrench className="w-3.5 h-3.5" />
            <span>Marketplaza Skilled Workers & Service Directory</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
            Find Verified Skilled Artisans & Service Technicians
          </h1>
          <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
            Discover trusted carpenters, electricians, plumbers, welders, tailors, and caterers across Nigeria. Verified background, fixed callout fees, and platform escrow protection.
          </p>

          {/* Action to Apply */}
          {onOpenBecomeArtisan && (
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={onOpenBecomeArtisan}
                className="px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white font-bold text-xs flex items-center gap-2 transition-all shadow-md shadow-[#FF6B00]/20 cursor-pointer active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                <span>Apply to Offer Services</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="space-y-4 mb-6">
        
        {/* Keyword Search & Location Selectors */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          
          {/* Keyword Search */}
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by trade, skill (e.g. solar, wiring, cabinetry), or provider name..."
              className={`w-full pl-10 pr-9 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                isDark ? 'bg-neutral-900 border-neutral-800 text-white placeholder-neutral-500' : 'bg-white border-neutral-200 text-neutral-900 placeholder-neutral-400'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-3 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* State Filter */}
          <div className="md:col-span-3">
            <select
              value={selectedState}
              onChange={(e) => handleStateSelect(e.target.value)}
              className={`w-full px-3 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] cursor-pointer ${
                isDark ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
              }`}
            >
              <option value="">All States</option>
              {NIGERIAN_STATES_AND_LGAS.map((st) => (
                <option key={st.state} value={st.state}>{st.state}</option>
              ))}
            </select>
          </div>

          {/* LGA Filter */}
          <div className="md:col-span-3">
            <select
              value={selectedLga}
              disabled={!selectedState}
              onChange={(e) => setSelectedLga(e.target.value)}
              className={`w-full px-3 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] cursor-pointer disabled:opacity-40 ${
                isDark ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
              }`}
            >
              <option value="">{selectedState ? 'All LGAs / Districts' : 'Select State first'}</option>
              {stateLGAs.map((lga) => (
                <option key={lga} value={lga}>{lga}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Pills Slider */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedTrade('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              selectedTrade === 'all'
                ? 'bg-[#FF6B00] text-white shadow-xs'
                : isDark
                  ? 'bg-neutral-900 border border-neutral-800 text-neutral-300 hover:bg-neutral-800'
                  : 'bg-neutral-100 border border-neutral-200 text-neutral-700 hover:bg-neutral-200'
            }`}
          >
            All Specialties
          </button>

          {ARTISAN_TRADES.map((t) => {
            const IconComponent = t.icon;
            const isSelected = selectedTrade === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedTrade(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#FF6B00] text-white font-bold shadow-xs'
                    : isDark
                      ? 'bg-neutral-900 border border-neutral-800 text-neutral-300 hover:bg-neutral-800'
                      : 'bg-neutral-100 border border-neutral-200 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                <IconComponent className="w-3.5 h-3.5" />
                <span>{t.name.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Active Filters Bar */}
        {hasActiveFilters && (
          <div className="flex items-center justify-between gap-2 text-xs py-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Active Filters:</span>
              {searchQuery && (
                <span className="px-2 py-0.5 rounded-md bg-[#FF6B00]/10 text-[#FF6B00] text-[11px] font-semibold border border-[#FF6B00]/20 flex items-center gap-1">
                  Query: {searchQuery}
                  <button type="button" onClick={() => setSearchQuery('')} className="cursor-pointer"><X className="w-3 h-3" /></button>
                </span>
              )}
              {selectedTrade !== 'all' && (
                <span className="px-2 py-0.5 rounded-md bg-[#FF6B00]/10 text-[#FF6B00] text-[11px] font-semibold border border-[#FF6B00]/20 flex items-center gap-1 capitalize">
                  {selectedTrade}
                  <button type="button" onClick={() => setSelectedTrade('all')} className="cursor-pointer"><X className="w-3 h-3" /></button>
                </span>
              )}
              {selectedState && (
                <span className="px-2 py-0.5 rounded-md bg-[#FF6B00]/10 text-[#FF6B00] text-[11px] font-semibold border border-[#FF6B00]/20 flex items-center gap-1">
                  {selectedState}
                  <button type="button" onClick={() => setSelectedState('')} className="cursor-pointer"><X className="w-3 h-3" /></button>
                </span>
              )}
              {selectedLga && (
                <span className="px-2 py-0.5 rounded-md bg-[#FF6B00]/10 text-[#FF6B00] text-[11px] font-semibold border border-[#FF6B00]/20 flex items-center gap-1">
                  {selectedLga}
                  <button type="button" onClick={() => setSelectedLga('')} className="cursor-pointer"><X className="w-3 h-3" /></button>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={clearAllFilters}
              className="text-[11px] font-bold text-neutral-500 hover:text-[#FF6B00] transition-colors cursor-pointer shrink-0"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {/* Providers Grid / Directory Listing */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-[#FF6B00] animate-spin mx-auto" />
          <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
            Searching verified service providers across Nigeria...
          </p>
        </div>
      ) : artisans.length === 0 ? (
        <div className={`p-10 rounded-3xl border text-center space-y-4 ${
          isDark ? 'bg-neutral-900 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
        }`}>
          <div className="w-14 h-14 rounded-2xl bg-[#FF6B00]/10 border border-[#FF6B00]/20 flex items-center justify-center mx-auto text-[#FF6B00]">
            <Wrench className="w-7 h-7" />
          </div>
          <div className="space-y-1 max-w-sm mx-auto">
            <h3 className="font-extrabold text-sm">No Service Providers Found</h3>
            <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
              We could not find any active service providers matching your current search criteria. Try removing filters or searching for general terms.
            </p>
          </div>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Reset Search Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-semibold px-1">
            <span className={isDark ? 'text-neutral-400' : 'text-neutral-600'}>
              Showing {artisans.length} verified {artisans.length === 1 ? 'artisan' : 'artisans'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {artisans.map((art) => {
              const tradeDef = getTradeDefinition(art.trade_category);
              const IconComp = tradeDef.icon;
              const skillsArray = (art.skills || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 3);

              return (
                <div
                  key={art.artisan_id}
                  onClick={() => setSelectedArtisanForModal(art)}
                  className={`rounded-2xl border p-4.5 flex flex-col justify-between transition-all hover:shadow-xl hover:border-[#FF6B00]/50 cursor-pointer ${
                    isDark ? 'bg-neutral-900 border-neutral-800 hover:bg-neutral-850' : 'bg-white border-neutral-200 hover:bg-orange-50/20'
                  }`}
                >
                  <div className="space-y-3.5">
                    
                    {/* Top Row: Trade & Rating */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#FF6B00]/10 text-[#FF6B00] border border-[#FF6B00]/20">
                        <IconComp className="w-3 h-3" />
                        <span className="capitalize">{tradeDef.name.split(' ')[0]}</span>
                      </div>

                      <div className="flex items-center gap-1 text-xs font-extrabold text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-amber-500" />
                        <span>{art.rating ? Number(art.rating).toFixed(1) : '5.0'}</span>
                        <span className={`text-[10px] font-normal ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
                          ({art.reviews_count || 12})
                        </span>
                      </div>
                    </div>

                    {/* Business & Service Title */}
                    <div>
                      <h3 className="font-extrabold text-sm line-clamp-1">{art.business_name}</h3>
                      <p className="text-xs font-semibold text-[#FF6B00] line-clamp-1 mt-0.5">{art.service_title}</p>
                    </div>

                    {/* Bio snippet */}
                    {art.bio && (
                      <p className={`text-[11px] line-clamp-2 leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                        {art.bio}
                      </p>
                    )}

                    {/* Skills Badges */}
                    {skillsArray.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {skillsArray.map((sk, idx) => (
                          <span
                            key={idx}
                            className={`text-[10px] px-2 py-0.5 rounded-md border ${
                              isDark ? 'bg-neutral-800/80 border-neutral-700 text-neutral-300' : 'bg-neutral-100 border-neutral-200 text-neutral-700'
                            }`}
                          >
                            {sk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Bottom Row: Location & Price */}
                  <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-2 mt-4">
                    <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1">
                      <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                      <span>{art.coverage_lga ? `${art.coverage_lga}, ` : ''}{art.coverage_state}</span>
                    </div>

                    <div className="text-right shrink-0">
                      <span className={`text-[9px] uppercase font-bold block ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>Callout</span>
                      <span className="text-xs font-black text-[#FF6B00]">
                        {currencySymbol}{Number(art.callout_fee).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Profile Detail Modal */}
      {selectedArtisanForModal && (
        <ArtisanProfileModal
          artisan={selectedArtisanForModal}
          onClose={() => setSelectedArtisanForModal(null)}
          currencySymbol={currencySymbol}
          theme={theme}
        />
      )}
    </div>
  );
}

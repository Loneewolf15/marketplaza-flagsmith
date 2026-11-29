import React, { useState, useMemo } from 'react';
import { 
  MapPin, X, Search, Check, Navigation, ChevronDown, 
  Globe, RotateCcw, ArrowRight
} from 'lucide-react';
import { NIGERIAN_STATES_AND_LGAS, StateLgaOption } from '../data/locations';
import { Product } from '../types';
import { getProductState, normalizeStateName } from '../utils/deliveryAndEscrow';

interface LocationFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedState: string;
  onSelectState: (state: string) => void;
  selectedCity: string;
  onSelectCity: (city: string) => void;
  products?: Product[];
  theme?: 'light' | 'dark';
  onShowToast?: (msg: string) => void;
}

// Popular Nigerian commercial cities for quick one-tap filtering
const POPULAR_HUBS = [
  { state: 'Lagos', city: 'All', label: 'Lagos' },
  { state: 'FCT Abuja', city: 'All', label: 'Abuja' },
  { state: 'Rivers', city: 'Port Harcourt', label: 'Port Harcourt' },
  { state: 'Kano', city: 'All', label: 'Kano' },
  { state: 'Oyo', city: 'Ibadan', label: 'Ibadan' },
  { state: 'Anambra', city: 'Onitsha', label: 'Onitsha' },
  { state: 'Abia', city: 'Aba', label: 'Aba' },
  { state: 'Edo', city: 'Benin City', label: 'Benin City' },
];

export const LocationFilterModal: React.FC<LocationFilterModalProps> = ({
  isOpen,
  onClose,
  selectedState,
  onSelectState,
  selectedCity,
  onSelectCity,
  products = [],
  theme = 'light',
  onShowToast
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedState, setExpandedState] = useState<string | null>(() => {
    return selectedState !== 'All' ? selectedState : null;
  });
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  // Compute live product counts per state for context
  const stateProductCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach(p => {
      if (p.isPaused) return;
      const state = normalizeStateName(getProductState(p));
      if (state) {
        counts[state] = (counts[state] || 0) + 1;
      }
    });
    return counts;
  }, [products]);

  // Search results: matches both states and cities
  const searchResults = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return null;

    const matchedCities: { state: string; city: string }[] = [];
    const matchedStates: StateLgaOption[] = [];

    NIGERIAN_STATES_AND_LGAS.forEach(item => {
      const stateMatches = item.state.toLowerCase().includes(q);
      if (stateMatches) {
        matchedStates.push(item);
      }

      item.lgas.forEach(lga => {
        if (lga.toLowerCase().includes(q)) {
          matchedCities.push({ state: item.state, city: lga });
        }
      });
    });

    return { matchedStates, matchedCities };
  }, [searchQuery]);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  // Handle GPS detection
  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      onShowToast?.('Geolocation is not supported by your browser');
      return;
    }

    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsDetectingLocation(false);
        const { latitude, longitude } = pos.coords;

        let detectedState = 'Lagos';
        let detectedCity = 'Ikeja';

        if (latitude >= 8.5 && latitude <= 9.5 && longitude >= 7.0 && longitude <= 7.8) {
          detectedState = 'FCT Abuja';
          detectedCity = 'Abuja Municipal (AMAC)';
        } else if (latitude >= 11.0 && latitude <= 13.0 && longitude >= 8.0 && longitude <= 9.5) {
          detectedState = 'Kano';
          detectedCity = 'Kano Municipal';
        } else if (latitude >= 4.3 && latitude <= 5.5 && longitude >= 6.5 && longitude <= 7.6) {
          detectedState = 'Rivers';
          detectedCity = 'Port Harcourt';
        } else if (latitude >= 7.0 && latitude <= 8.0 && longitude >= 3.5 && longitude <= 4.5) {
          detectedState = 'Oyo';
          detectedCity = 'Ibadan North';
        } else if (latitude >= 5.8 && latitude <= 6.5 && longitude >= 6.5 && longitude <= 7.3) {
          detectedState = 'Anambra';
          detectedCity = 'Onitsha South';
        } else if (latitude >= 5.0 && latitude <= 5.6 && longitude >= 7.0 && longitude <= 7.7) {
          detectedState = 'Abia';
          detectedCity = 'Aba South';
        } else if (latitude >= 6.0 && latitude <= 6.7 && longitude >= 5.3 && longitude <= 6.0) {
          detectedState = 'Edo';
          detectedCity = 'Oredo';
        }

        onSelectState(detectedState);
        onSelectCity(detectedCity);
        onShowToast?.(` Location set to ${detectedCity}, ${detectedState}`);
        onClose();
      },
      () => {
        setIsDetectingLocation(false);
        onSelectState('Lagos');
        onSelectCity('All');
        onShowToast?.(' Defaulted location to Lagos, Nigeria');
        onClose();
      },
      { timeout: 8000, enableHighAccuracy: false }
    );
  };

  const handleSelectAllNigeria = () => {
    onSelectState('All');
    onSelectCity('All');
    onShowToast?.('Showing products from All Nigeria');
    onClose();
  };

  const handleSelectState = (stateName: string) => {
    onSelectState(stateName);
    onSelectCity('All');
    onShowToast?.(`Filtered to ${stateName}`);
    onClose();
  };

  const handleSelectCity = (stateName: string, cityName: string) => {
    onSelectState(stateName);
    onSelectCity(cityName);
    onShowToast?.(`Filtered to ${cityName}, ${stateName}`);
    onClose();
  };

  const handleReset = () => {
    onSelectState('All');
    onSelectCity('All');
    setSearchQuery('');
  };

  const isLocationFiltered = selectedState !== 'All' || selectedCity !== 'All';

  return (
    <div 
      id="location-filter-modal-overlay"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs transition-opacity animate-fadeIn"
      onClick={onClose}
    >
      <div 
        id="location-filter-modal-content"
        className={`w-full sm:max-w-md max-h-[85vh] sm:max-h-[80vh] rounded-t-3xl sm:rounded-2xl flex flex-col shadow-2xl overflow-hidden border transition-all ${
          isDark 
            ? 'bg-[#161616] border-neutral-800 text-white shadow-black/80' 
            : 'bg-white border-neutral-200 text-neutral-900 shadow-2xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Pull Indicator */}
        <div className="pt-2 pb-1 flex justify-center sm:hidden">
          <div className="w-10 h-1 rounded-full bg-neutral-300 dark:bg-neutral-700" />
        </div>

        {/* Clean Header */}
        <div className={`px-5 py-3.5 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'border-neutral-800/80' : 'border-neutral-100'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#FF6B00]/10 flex items-center justify-center text-[#FF6B00]">
              <MapPin className="w-4 h-4 fill-[#FF6B00]" />
            </div>
            <h2 className="font-display font-bold text-sm leading-tight text-neutral-900 dark:text-white">
              Filter by Location
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {isLocationFiltered && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF6B00] hover:underline cursor-pointer px-2 py-1 rounded-md hover:bg-[#FF6B00]/10 transition-colors"
                title="Reset to All Nigeria"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
            <button
              onClick={onClose}
              className={`w-7 h-7 rounded-full flex items-center justify-center transition-all active:scale-95 cursor-pointer ${
                isDark ? 'hover:bg-neutral-800 text-neutral-400' : 'hover:bg-neutral-100 text-neutral-500'
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Quick Filter Controls */}
        <div className={`p-4 border-b space-y-3 shrink-0 ${
          isDark ? 'bg-[#121212] border-neutral-800/80' : 'bg-neutral-50/70 border-neutral-100'
        }`}>
          {/* Search Input */}
          <div className={`relative flex items-center rounded-xl px-3 py-2 border transition-all ${
            isDark 
              ? 'bg-[#1a1a1a] border-neutral-800 focus-within:border-[#FF6B00]/60' 
              : 'bg-white border-neutral-200 focus-within:border-[#FF6B00] shadow-2xs'
          }`}>
            <Search className="w-4 h-4 text-neutral-400 mr-2 shrink-0" />
            <input 
              type="text" 
              placeholder="Search city, town, or state..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`w-full bg-transparent text-xs focus:outline-none ${
                isDark ? 'text-white placeholder-neutral-500' : 'text-neutral-900 placeholder-neutral-400'
              }`}
            />
            {searchQuery && (
              <button 
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Dual Actions: All Nigeria & Use My Location */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSelectAllNigeria}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-all active:scale-95 cursor-pointer border ${
                selectedState === 'All'
                  ? 'bg-[#FF6B00] text-white border-[#FF6B00] shadow-xs font-bold'
                  : isDark
                    ? 'bg-[#1a1a1a] border-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-800'
                    : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100 shadow-2xs'
              }`}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>All Nigeria</span>
              {selectedState === 'All' && <Check className="w-3.5 h-3.5 ml-0.5 stroke-[3]" />}
            </button>

            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={isDetectingLocation}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold transition-all active:scale-95 cursor-pointer border ${
                isDetectingLocation
                  ? 'opacity-60 cursor-wait'
                  : isDark
                    ? 'bg-[#1a1a1a] border-neutral-800 text-neutral-300 hover:text-white hover:bg-neutral-800'
                    : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100 shadow-2xs'
              }`}
            >
              <Navigation className={`w-3.5 h-3.5 text-[#FF6B00] shrink-0 ${isDetectingLocation ? 'animate-spin' : ''}`} />
              <span>{isDetectingLocation ? 'Locating...' : 'Use My GPS'}</span>
            </button>
          </div>

          {/* Popular Cities Quick Pills */}
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 mb-1.5">
              Popular Cities
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {POPULAR_HUBS.map(hub => {
                const isSelected = selectedState.toLowerCase() === hub.state.toLowerCase() && 
                  (hub.city === 'All' ? selectedCity === 'All' : selectedCity.toLowerCase() === hub.city.toLowerCase());

                return (
                  <button
                    key={hub.label}
                    type="button"
                    onClick={() => {
                      if (hub.city === 'All') {
                        handleSelectState(hub.state);
                      } else {
                        handleSelectCity(hub.state, hub.city);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all active:scale-95 cursor-pointer shrink-0 border ${
                      isSelected
                        ? 'bg-[#FF6B00] text-white border-[#FF6B00] font-bold shadow-xs'
                        : isDark
                          ? 'bg-[#1a1a1a] text-neutral-300 border-neutral-800 hover:border-neutral-700 hover:text-white'
                          : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100 shadow-2xs'
                    }`}
                  >
                    {hub.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-1.5">
          {searchResults ? (
            /* Search Results View */
            <div className="space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 px-1 pb-1">
                Search Results ({searchResults.matchedCities.length + searchResults.matchedStates.length})
              </div>

              {searchResults.matchedCities.length === 0 && searchResults.matchedStates.length === 0 ? (
                <div className="py-8 text-center text-xs text-neutral-400">
                  No state or city found matching "{searchQuery}"
                </div>
              ) : (
                <>
                  {/* Cities matching */}
                  {searchResults.matchedCities.map(item => {
                    const isSelected = selectedState.toLowerCase() === item.state.toLowerCase() && 
                      selectedCity.toLowerCase() === item.city.toLowerCase();

                    return (
                      <button
                        key={`${item.state}-${item.city}`}
                        type="button"
                        onClick={() => handleSelectCity(item.state, item.city)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors cursor-pointer border ${
                          isSelected
                            ? 'bg-[#FF6B00]/10 border-[#FF6B00]/40 text-[#FF6B00]'
                            : isDark
                              ? 'bg-[#1a1a1a] border-neutral-800 hover:bg-neutral-800 text-neutral-200'
                              : 'bg-white border-neutral-200/80 hover:bg-neutral-50 text-neutral-800'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                          <div>
                            <span className="text-xs font-bold">{item.city}</span>
                            <span className="text-[11px] text-neutral-400 ml-1.5">in {item.state}</span>
                          </div>
                        </div>
                        {isSelected ? (
                          <Check className="w-4 h-4 text-[#FF6B00] stroke-[2.5]" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
                        )}
                      </button>
                    );
                  })}

                  {/* States matching */}
                  {searchResults.matchedStates.map(item => {
                    const isSelected = selectedState.toLowerCase() === item.state.toLowerCase() && selectedCity === 'All';

                    return (
                      <button
                        key={item.state}
                        type="button"
                        onClick={() => handleSelectState(item.state)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors cursor-pointer border ${
                          isSelected
                            ? 'bg-[#FF6B00]/10 border-[#FF6B00]/40 text-[#FF6B00]'
                            : isDark
                              ? 'bg-[#1a1a1a] border-neutral-800 hover:bg-neutral-800 text-neutral-200'
                              : 'bg-white border-neutral-200/80 hover:bg-neutral-50 text-neutral-800'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Globe className="w-3.5 h-3.5 text-[#FF6B00] shrink-0" />
                          <span className="text-xs font-bold">All {item.state} State</span>
                        </div>
                        {isSelected ? (
                          <Check className="w-4 h-4 text-[#FF6B00] stroke-[2.5]" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5 text-neutral-400" />
                        )}
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          ) : (
            /* Browse All States & Cities Accordion */
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 px-1 pb-1">
                Browse States & LGAs
              </div>

              {NIGERIAN_STATES_AND_LGAS.map((item: StateLgaOption) => {
                const normState = normalizeStateName(item.state);
                const isStateActive = selectedState.toLowerCase() === item.state.toLowerCase() || 
                  normalizeStateName(selectedState) === normState;
                const isExpanded = expandedState === item.state;
                const count = stateProductCounts[normState] || 0;

                return (
                  <div
                    key={item.state}
                    className={`rounded-xl border transition-all overflow-hidden ${
                      isStateActive
                        ? isDark
                          ? 'border-[#FF6B00]/40 bg-[#1e1712]'
                          : 'border-orange-300 bg-orange-50/40'
                        : isDark
                          ? 'border-neutral-800/80 bg-[#1a1a1a]'
                          : 'border-neutral-200/80 bg-white'
                    }`}
                  >
                    {/* State Header Bar */}
                    <div className="flex items-center justify-between p-3">
                      <button
                        type="button"
                        onClick={() => handleSelectState(item.state)}
                        className="flex-1 flex items-center gap-2 text-left cursor-pointer group"
                      >
                        <span className={`text-xs font-bold ${
                          isStateActive ? 'text-[#FF6B00]' : isDark ? 'text-white' : 'text-neutral-900'
                        }`}>
                          {item.state}
                        </span>
                        {count > 0 && (
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                            isStateActive
                              ? 'bg-[#FF6B00] text-white'
                              : isDark ? 'bg-neutral-800 text-neutral-400' : 'bg-neutral-100 text-neutral-600'
                          }`}>
                            {count}
                          </span>
                        )}
                      </button>

                      <div className="flex items-center gap-1">
                        {isStateActive && selectedCity === 'All' && (
                          <Check className="w-4 h-4 text-[#FF6B00] stroke-[2.5]" />
                        )}
                        <button
                          type="button"
                          onClick={() => setExpandedState(isExpanded ? null : item.state)}
                          className={`p-1 rounded-md text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 transition-transform ${
                            isExpanded ? 'rotate-180 text-[#FF6B00]' : ''
                          }`}
                          title="Expand cities"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Cities List (Expanded) */}
                    {isExpanded && (
                      <div className={`p-3 pt-1 border-t flex flex-wrap gap-1.5 ${
                        isDark ? 'border-neutral-800/80 bg-black/20' : 'border-neutral-100 bg-neutral-50/50'
                      }`}>
                        {/* Option to select Entire State */}
                        <button
                          type="button"
                          onClick={() => handleSelectState(item.state)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer border ${
                            isStateActive && selectedCity === 'All'
                              ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                              : isDark
                                ? 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700'
                                : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          Entire State
                        </button>

                        {/* Individual Cities / LGAs */}
                        {item.lgas.map(lga => {
                          const isCityActive = isStateActive && selectedCity.toLowerCase() === lga.toLowerCase();
                          return (
                            <button
                              key={lga}
                              type="button"
                              onClick={() => handleSelectCity(item.state, lga)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-normal cursor-pointer border ${
                                isCityActive
                                  ? 'bg-[#FF6B00] text-white border-[#FF6B00] font-bold'
                                  : isDark
                                    ? 'bg-[#181818] text-neutral-300 border-neutral-800 hover:bg-neutral-800'
                                    : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                              }`}
                            >
                              {lga}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Clean Modern Footer */}
        <div className={`px-5 py-3 border-t flex items-center justify-between shrink-0 ${
          isDark ? 'bg-[#121212] border-neutral-800/80' : 'bg-neutral-50/80 border-neutral-100'
        }`}>
          <div className="text-xs truncate max-w-[60%]">
            <span className="text-neutral-400">Selected: </span>
            <strong className="text-neutral-900 dark:text-white font-semibold">
              {selectedState === 'All' ? 'All Nigeria' : selectedCity !== 'All' ? `${selectedCity}, ${selectedState}` : selectedState}
            </strong>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#FF6B00] hover:bg-orange-600 active:scale-95 text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
};

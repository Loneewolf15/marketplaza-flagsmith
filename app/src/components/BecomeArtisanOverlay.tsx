import React, { useState, useEffect } from 'react';
import { 
  X, 
  Wrench, 
  CheckCircle, 
  Clock, 
  MapPin, 
  Sparkles, 
  ShieldCheck, 
  AlertCircle, 
  DollarSign, 
  Briefcase, 
  Building2, 
  FileText, 
  Award,
  ChevronRight,
  RefreshCw,
  Plus
} from 'lucide-react';
import { ARTISAN_TRADES, getTradeDefinition } from '../data/artisanTrades';
import { NIGERIAN_STATES_AND_LGAS } from '../data/locations';
import { api } from '../services/apiClient';
import { ArtisanProfile, ArtisanApplicationPayload } from '../types';

interface BecomeArtisanOverlayProps {
  onClose: () => void;
  onSuccess?: (profile: ArtisanProfile) => void;
  theme?: 'light' | 'dark';
  currencySymbol?: string;
}

export function BecomeArtisanOverlay({
  onClose,
  onSuccess,
  theme = 'light',
  currencySymbol = 'NGN '
}: BecomeArtisanOverlayProps) {
  const [loadingStatus, setLoadingStatus] = useState<boolean>(true);
  const [existingApplication, setExistingApplication] = useState<ArtisanProfile | null>(null);
  const [isReapplying, setIsReapplying] = useState<boolean>(false);

  // Form Fields
  const [tradeCategory, setTradeCategory] = useState<string>('carpenter');
  const [serviceTitle, setServiceTitle] = useState<string>('');
  const [businessName, setBusinessName] = useState<string>('');
  const [bio, setBio] = useState<string>('');
  const [skills, setSkills] = useState<string>('');
  const [calloutFee, setCalloutFee] = useState<string>('3000');
  const [hourlyRate, setHourlyRate] = useState<string>('2000');
  const [coverageState, setCoverageState] = useState<string>('Lagos');
  const [coverageLga, setCoverageLga] = useState<string>('Ikeja');
  const [serviceAddress, setServiceAddress] = useState<string>('');
  const [experienceYears, setExperienceYears] = useState<number>(3);

  // UI state
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // Fetch current application on mount
  useEffect(() => {
    let isMounted = true;
    async function loadStatus() {
      try {
        setLoadingStatus(true);
        const res = await api.artisans.myApplication();
        if (isMounted && res.status && res.data) {
          const app = res.data;
          setExistingApplication(app);
          // Prepopulate fields if available
          if (app.trade_category) setTradeCategory(app.trade_category);
          if (app.service_title) setServiceTitle(app.service_title);
          if (app.business_name) setBusinessName(app.business_name);
          if (app.bio) setBio(app.bio);
          if (app.skills) setSkills(app.skills);
          if (app.callout_fee) setCalloutFee(String(app.callout_fee));
          if (app.hourly_rate) setHourlyRate(String(app.hourly_rate));
          if (app.coverage_state) setCoverageState(app.coverage_state);
          if (app.coverage_lga) setCoverageLga(app.coverage_lga);
          if (app.service_address) setServiceAddress(app.service_address);
          if (app.experience_years) setExperienceYears(Number(app.experience_years) || 1);
        }
      } catch {
        // No application found or network error
      } finally {
        if (isMounted) setLoadingStatus(false);
      }
    }
    loadStatus();
    return () => { isMounted = false; };
  }, []);

  // Update LGA options when state changes
  const selectedStateObj = NIGERIAN_STATES_AND_LGAS.find(s => s.state === coverageState) || NIGERIAN_STATES_AND_LGAS[0];
  const lgaOptions = selectedStateObj ? selectedStateObj.lgas : [];

  const handleStateChange = (newState: string) => {
    setCoverageState(newState);
    const match = NIGERIAN_STATES_AND_LGAS.find(s => s.state === newState);
    if (match && match.lgas.length > 0) {
      setCoverageLga(match.lgas[0]);
    } else {
      setCoverageLga('');
    }
  };

  const handleQuickAddSkill = (skill: string) => {
    const list = skills.split(',').map(s => s.trim()).filter(Boolean);
    if (!list.includes(skill)) {
      list.push(skill);
      setSkills(list.join(', '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessNotice(null);

    // Basic Validation
    if (!tradeCategory) {
      setErrorMessage('Please select your trade category.');
      return;
    }
    if (!serviceTitle.trim()) {
      setErrorMessage('Please enter your primary service title or specialty.');
      return;
    }
    if (!businessName.trim()) {
      setErrorMessage('Please enter your business or trade brand name.');
      return;
    }
    const parsedCallout = parseFloat(calloutFee);
    if (isNaN(parsedCallout) || parsedCallout < 0) {
      setErrorMessage('Please enter a valid callout fee (minimum 0).');
      return;
    }
    const parsedHourly = parseFloat(hourlyRate);
    if (isNaN(parsedHourly) || parsedHourly < 0) {
      setErrorMessage('Please enter a valid hourly rate (minimum 0).');
      return;
    }
    if (!coverageState) {
      setErrorMessage('Please select your operational coverage state.');
      return;
    }

    const payload: ArtisanApplicationPayload = {
      trade_category: tradeCategory,
      service_title: serviceTitle.trim(),
      business_name: businessName.trim(),
      bio: bio.trim(),
      skills: skills.trim(),
      callout_fee: parsedCallout,
      hourly_rate: parsedHourly,
      coverage_state: coverageState,
      coverage_lga: coverageLga,
      service_address: serviceAddress.trim(),
      experience_years: experienceYears
    };

    try {
      setSubmitting(true);
      const res = await api.artisans.apply(payload);
      if (res.status) {
        setSuccessNotice('Your service provider application has been submitted for review.');
        setIsReapplying(false);
        // Refresh application state
        const appRes = await api.artisans.myApplication();
        if (appRes.status && appRes.data) {
          setExistingApplication(appRes.data);
          if (onSuccess) onSuccess(appRes.data);
        } else {
          setExistingApplication({
            artisan_id: res.data?.artisan_id || 'art_new',
            user_id: '',
            trade_category: payload.trade_category,
            service_title: payload.service_title,
            business_name: payload.business_name,
            bio: payload.bio,
            skills: payload.skills,
            callout_fee: payload.callout_fee,
            hourly_rate: payload.hourly_rate,
            coverage_state: payload.coverage_state,
            coverage_lga: payload.coverage_lga,
            service_address: payload.service_address,
            experience_years: payload.experience_years || 1,
            status: 'pending',
            created_at: new Date().toISOString()
          });
        }
      } else {
        setErrorMessage(res.message || 'Failed to submit application. Please verify all details.');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error submitting application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedTradeDef = getTradeDefinition(tradeCategory);

  const isDark = theme === 'dark';

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto font-sans">
      <div className={`relative w-full max-w-2xl rounded-2xl sm:rounded-3xl shadow-2xl border flex flex-col max-h-[92vh] overflow-hidden ${
        isDark ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
      }`}>
        
        {/* Header */}
        <div className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${
          isDark ? 'border-neutral-800 bg-neutral-900/90' : 'border-neutral-200 bg-neutral-50/90'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF6B00]/10 border border-[#FF6B00]/20 flex items-center justify-center text-[#FF6B00]">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base tracking-tight">Artisan & Service Provider Hub</h2>
              <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Offer skilled services, fix problems, and grow your client base across Nigeria
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isDark ? 'hover:bg-neutral-800 text-neutral-400 hover:text-white' : 'hover:bg-neutral-200 text-neutral-500 hover:text-neutral-800'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {loadingStatus ? (
            <div className="py-16 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-[#FF6B00] animate-spin mx-auto" />
              <p className={`text-xs ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Checking your service provider account status...
              </p>
            </div>
          ) : existingApplication && !isReapplying && existingApplication.status === 'pending' ? (
            /* Pending Review State */
            <div className="py-8 space-y-6 text-center max-w-lg mx-auto">
              <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-500">
                <Clock className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">
                  <Clock className="w-3.5 h-3.5" />
                  Application Pending Review
                </span>
                <h3 className="text-lg font-black tracking-tight">Application Under Moderation</h3>
                <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                  Thank you for submitting your application to join the Marketplaza skilled providers directory. Our team is currently reviewing your credentials, pricing, and service coverage area.
                </p>
              </div>

              <div className={`p-4 rounded-2xl border text-left space-y-3 ${
                isDark ? 'bg-neutral-800/60 border-neutral-700' : 'bg-neutral-50 border-neutral-200'
              }`}>
                <div className="flex items-center justify-between border-b pb-2 border-neutral-200 dark:border-neutral-700">
                  <span className="text-[11px] font-bold uppercase text-neutral-500">Submitted Trade</span>
                  <span className="text-xs font-bold text-[#FF6B00] capitalize">{existingApplication.trade_category}</span>
                </div>
                <div className="flex items-center justify-between border-b pb-2 border-neutral-200 dark:border-neutral-700">
                  <span className="text-[11px] font-bold uppercase text-neutral-500">Business / Brand</span>
                  <span className="text-xs font-bold">{existingApplication.business_name}</span>
                </div>
                <div className="flex items-center justify-between border-b pb-2 border-neutral-200 dark:border-neutral-700">
                  <span className="text-[11px] font-bold uppercase text-neutral-500">Service Title</span>
                  <span className="text-xs font-medium">{existingApplication.service_title}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-neutral-500">Coverage Location</span>
                  <span className="text-xs font-medium">{existingApplication.coverage_lga ? `${existingApplication.coverage_lga}, ` : ''}{existingApplication.coverage_state}</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : existingApplication && !isReapplying && existingApplication.status === 'active' ? (
            /* Active Approved State */
            <div className="py-8 space-y-6 text-center max-w-lg mx-auto">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-500">
                <CheckCircle className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                  <CheckCircle className="w-3.5 h-3.5" />
                  Active Service Provider
                </span>
                <h3 className="text-lg font-black tracking-tight">Approved & Discoverable</h3>
                <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                  Your service provider profile is fully approved and active in the Marketplaza public services directory. Clients in your area can discover and contact you directly.
                </p>
              </div>

              <div className={`p-4 rounded-2xl border text-left space-y-3 ${
                isDark ? 'bg-neutral-800/60 border-neutral-700' : 'bg-neutral-50 border-neutral-200'
              }`}>
                <div className="flex items-center justify-between border-b pb-2 border-neutral-200 dark:border-neutral-700">
                  <span className="text-[11px] font-bold uppercase text-neutral-500">Trade Specialty</span>
                  <span className="text-xs font-bold text-emerald-600 capitalize">{existingApplication.trade_category}</span>
                </div>
                <div className="flex items-center justify-between border-b pb-2 border-neutral-200 dark:border-neutral-700">
                  <span className="text-[11px] font-bold uppercase text-neutral-500">Business / Brand</span>
                  <span className="text-xs font-bold">{existingApplication.business_name}</span>
                </div>
                <div className="flex items-center justify-between border-b pb-2 border-neutral-200 dark:border-neutral-700">
                  <span className="text-[11px] font-bold uppercase text-neutral-500">Callout Rate</span>
                  <span className="text-xs font-bold">{currencySymbol}{Number(existingApplication.callout_fee).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-neutral-500">Coverage Location</span>
                  <span className="text-xs font-medium">{existingApplication.coverage_lga ? `${existingApplication.coverage_lga}, ` : ''}{existingApplication.coverage_state}</span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsReapplying(true)}
                  className={`flex-1 py-3 rounded-xl border font-bold text-xs transition-colors cursor-pointer ${
                    isDark ? 'border-neutral-700 hover:bg-neutral-800 text-neutral-200' : 'border-neutral-300 hover:bg-neutral-100 text-neutral-700'
                  }`}
                >
                  Update Profile Details
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            /* Application Form (New or Rejected re-application or Active update) */
            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* Existing Rejection Banner */}
              {existingApplication && existingApplication.status === 'rejected' && !isReapplying && (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-left space-y-2">
                  <div className="flex items-center gap-2 text-red-500 font-bold text-xs">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Previous Application Status: Declined</span>
                  </div>
                  {existingApplication.admin_notes && (
                    <p className={`text-xs pl-6 ${isDark ? 'text-red-300' : 'text-red-700'}`}>
                      Reviewer Feedback: "{existingApplication.admin_notes}"
                    </p>
                  )}
                  <p className={`text-[11px] pl-6 ${isDark ? 'text-neutral-400' : 'text-neutral-600'}`}>
                    Please update the highlighted information below to meet our quality standards and re-submit.
                  </p>
                </div>
              )}

              {/* Feedback Alerts */}
              {errorMessage && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2.5 text-red-500 text-xs font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {successNotice && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2.5 text-emerald-500 text-xs font-medium">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{successNotice}</span>
                </div>
              )}

              {/* Trade Selection */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider block">
                  Select Your Primary Trade Specialty <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {ARTISAN_TRADES.map((t) => {
                    const IconComponent = t.icon;
                    const isSelected = tradeCategory === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setTradeCategory(t.id);
                          if (!serviceTitle || serviceTitle.trim() === '') {
                            setServiceTitle(`Professional ${t.name}`);
                          }
                        }}
                        className={`p-3 rounded-xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-[#FF6B00]/15 border-[#FF6B00] text-[#FF6B00] font-bold shadow-xs'
                            : isDark
                              ? 'bg-neutral-800/40 border-neutral-800 hover:border-neutral-700 text-neutral-300'
                              : 'bg-neutral-50 border-neutral-200 hover:border-neutral-300 text-neutral-700'
                        }`}
                      >
                        <IconComponent className="w-5 h-5 shrink-0" />
                        <span className="text-[11px] leading-tight line-clamp-1">{t.name.split(' ')[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Core Information */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider block">
                    Business / Brand Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Apex Woodworks & Crafts"
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                      isDark ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                    }`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider block">
                    Service Title / Headline <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={serviceTitle}
                    onChange={(e) => setServiceTitle(e.target.value)}
                    placeholder="e.g. Master Carpenter & Cabinet Maker"
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                      isDark ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                    }`}
                  />
                </div>
              </div>

              {/* Bio & Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider block">
                  Profile Bio & Services Offered
                </label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Describe your expertise, experience, guarantee policy, tools owned, and the specific kinds of jobs you execute best..."
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                    isDark ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                  }`}
                />
              </div>

              {/* Skills and Quick Tags */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider block">
                  Skills & Specialties (comma-separated)
                </label>
                <input
                  type="text"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  placeholder="e.g. Roof Trusses, Cabinetry, Door Installation, Polishing"
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                    isDark ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                  }`}
                />

                {/* Quick Add Suggestions */}
                {selectedTradeDef.popularSkills.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className={`text-[10px] ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>Quick add:</span>
                    {selectedTradeDef.popularSkills.map((sk) => (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => handleQuickAddSkill(sk)}
                        className={`text-[10px] px-2 py-0.5 rounded-md border flex items-center gap-1 transition-colors cursor-pointer ${
                          isDark 
                            ? 'bg-neutral-800 border-neutral-700 hover:border-neutral-600 text-neutral-300' 
                            : 'bg-neutral-100 border-neutral-200 hover:border-neutral-300 text-neutral-700'
                        }`}
                      >
                        <Plus className="w-2.5 h-2.5 text-[#FF6B00]" />
                        <span>{sk}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Pricing & Experience */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider block">
                    Callout / Inspection Fee <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      required
                      value={calloutFee}
                      onChange={(e) => setCalloutFee(e.target.value)}
                      placeholder="3000"
                      className={`w-full pl-8 pr-3 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                        isDark ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                      }`}
                    />
                    <span className="absolute left-3 top-3 text-[11px] font-bold text-neutral-400">#</span>
                  </div>
                  <span className={`text-[10px] block ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
                    Fixed fee to visit location
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider block">
                    Standard Hourly Rate
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      min={0}
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                      placeholder="2000"
                      className={`w-full pl-8 pr-3 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                        isDark ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                      }`}
                    />
                    <span className="absolute left-3 top-3 text-[11px] font-bold text-neutral-400">#</span>
                  </div>
                  <span className={`text-[10px] block ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
                    Optional labor rate per hour
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider block">
                    Experience Years
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(parseInt(e.target.value) || 0)}
                    placeholder="3"
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                      isDark ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                    }`}
                  />
                  <span className={`text-[10px] block ${isDark ? 'text-neutral-500' : 'text-neutral-400'}`}>
                    Years in this trade
                  </span>
                </div>
              </div>

              {/* Location & Coverage */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider block">
                    Coverage State <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={coverageState}
                    onChange={(e) => handleStateChange(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                      isDark ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                    }`}
                  >
                    {NIGERIAN_STATES_AND_LGAS.map((st) => (
                      <option key={st.state} value={st.state}>{st.state}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider block">
                    Local Government Area (LGA)
                  </label>
                  <select
                    value={coverageLga}
                    onChange={(e) => setCoverageLga(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                      isDark ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                    }`}
                  >
                    {lgaOptions.map((lg) => (
                      <option key={lg} value={lg}>{lg}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider block">
                  Workshop or Base Address (Optional)
                </label>
                <input
                  type="text"
                  value={serviceAddress}
                  onChange={(e) => setServiceAddress(e.target.value)}
                  placeholder="e.g. 14 Commercial Avenue, Yaba, Lagos"
                  className={`w-full px-3.5 py-2.5 rounded-xl text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] ${
                    isDark ? 'bg-neutral-800 border-neutral-700 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
                  }`}
                />
              </div>

              {/* Submit Button */}
              <div className="pt-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#FF6B00]/25 transition-all cursor-pointer active:scale-[0.99]"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Submitting Application...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>{existingApplication ? 'Update & Re-submit Application' : 'Submit Application for Administrative Review'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { 
  X, Truck, CheckCircle, Clock, MapPin, Sparkles, 
  ShieldCheck, Award, Heart, HelpCircle, Camera, FileText,
  Upload, Trash2, AlertCircle, Eye, UserCheck, CreditCard, ArrowLeft
} from 'lucide-react';
import { ImageUploader } from './ImageUploader';
import { NIGERIAN_STATES_AND_LGAS } from '../data/locations';

interface BecomeDeliveryOverlayProps {
  onClose: () => void;
  onSubmitApplication: (applicationData: {
    fullName: string;
    phone: string;
    vehicle: string;
    area: string;
    selfieUrl?: string;
    governmentIdUrls?: string[];
    governmentIdType?: string;
  }) => void;
  deliveryRole?: 'none' | 'pending' | 'approved' | 'rejected';
  initialData?: {
    fullName: string;
    phone: string;
    vehicle: string;
    area: string;
    selfieUrl?: string;
    governmentIdUrls?: string[];
    governmentIdType?: string;
  } | null;
  theme?: 'light' | 'dark';
}

export function BecomeDeliveryOverlay({
  onClose,
  onSubmitApplication,
  deliveryRole = 'none',
  initialData = null
}: BecomeDeliveryOverlayProps) {
  // Parse initial area safely against all 36 states + FCT
  const initialArea = initialData?.area || 'Ikeja, Lagos';
  const parts = initialArea.split(', ');
  const rawCity = parts[0] || 'Ikeja';
  const rawState = (parts[1] || 'Lagos').replace(/ State$/i, '').trim();
  const matchedStateObj = NIGERIAN_STATES_AND_LGAS.find(s => s.state.toLowerCase() === rawState.toLowerCase()) || NIGERIAN_STATES_AND_LGAS[0];
  const initialState = matchedStateObj.state;
  const initialCity = matchedStateObj.lgas.includes(rawCity) ? rawCity : (matchedStateObj.lgas[0] || rawCity);

  const [fullName, setFullName] = useState(initialData?.fullName || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [vehicle, setVehicle] = useState(initialData?.vehicle || 'Motorcycle');
  const [selectedState, setSelectedState] = useState(initialState);
  const [selectedCity, setSelectedCity] = useState(initialCity);
  const [submitted, setSubmitted] = useState(deliveryRole === 'pending' || deliveryRole === 'approved');

  useEffect(() => {
    if (deliveryRole === 'pending' || deliveryRole === 'approved') {
      setSubmitted(true);
    } else {
      setSubmitted(false);
    }
  }, [deliveryRole]);

  // Verification upload states
  const [selfieUrl, setSelfieUrl] = useState<string | null>(initialData?.selfieUrl || null);
  const [governmentIdUrls, setGovernmentIdUrls] = useState<string[]>(initialData?.governmentIdUrls || []);
  const [governmentIdType, setGovernmentIdType] = useState<string>(initialData?.governmentIdType || 'National ID Card (NIN)');
  const [validationError, setValidationError] = useState<string | null>(null);

  const selfieInputRef = useRef<HTMLInputElement>(null);
  const govIdInputRef = useRef<HTMLInputElement>(null);

  const handleStateChange = (state: string) => {
    setSelectedState(state);
    const found = NIGERIAN_STATES_AND_LGAS.find(s => s.state === state);
    setSelectedCity(found?.lgas[0] || '');
  };

  const handleSelfieFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelfieUrl(reader.result as string);
        setValidationError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGovIdFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const fileList = Array.from(files) as File[];
      const promises = fileList.map((file: File) => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      });

      Promise.all(promises).then(newUrls => {
        setGovernmentIdUrls(prev => [...prev, ...newUrls]);
        setValidationError(null);
      });
    }
  };

  const removeGovIdImage = (indexToRemove: number) => {
    setGovernmentIdUrls(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone || !selectedState || !selectedCity) {
      setValidationError('Please complete all required profile fields.');
      return;
    }

    if (!selfieUrl) {
      setValidationError('Selfie photo is required for delivery partner identity verification.');
      return;
    }

    if (!governmentIdUrls || governmentIdUrls.length === 0) {
      setValidationError('At least one government-issued ID document photo is required.');
      return;
    }

    setValidationError(null);
    const area = `${selectedCity}, ${selectedState}`;
    onSubmitApplication({
      fullName,
      phone,
      vehicle,
      area,
      selfieUrl,
      governmentIdUrls,
      governmentIdType
    });
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 bg-[#F6F7F9] z-[80] flex flex-col text-black select-none overflow-y-auto">
      {/* Sticky Full-Page Header */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-neutral-200 shrink-0">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex justify-between items-center text-left">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-700 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-xl bg-[#FF6B00]/15 text-[#FF6B00] flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <span className="font-display font-black text-sm tracking-tight text-neutral-900 block">Delivery Hub Onboarding</span>
              <span className="text-[10.5px] text-neutral-500 block">Street dispatcher verification &amp; operating hub setup</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 bg-neutral-100 hover:bg-neutral-200 rounded-full flex items-center justify-center text-neutral-600 font-bold cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-5 text-left pb-12">
        {!submitted ? (
          <>
            {/* Title & Hero Section */}
            <div className="space-y-2">
              <h3 className="font-display font-black text-xl text-neutral-900 leading-tight">
                Become a Marketplaza Delivery Partner
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Help buyers receive their orders, support local businesses, choose your preferred operating area, and receive delivery opportunities from Marketplaza sellers.
              </p>
            </div>

            {/* How It Works */}
            <div className="bg-neutral-50 rounded-2xl p-4 border border-neutral-100 space-y-3">
              <h4 className="text-[11px] font-black uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-[#FF6B00]" />
                How It Works
              </h4>
              <div className="space-y-3">
                {[
                  { step: '1', text: 'Submit your delivery partner application.' },
                  { step: '2', text: 'Marketplaza reviews and approves your account.' },
                  { step: '3', text: 'Once approved, sellers can see your delivery profile when arranging delivery.' },
                  { step: '4', text: 'You and the seller coordinate pickup and delivery directly.' }
                ].map((item, idx) => (
                  <div key={idx} className="flex gap-3">
                    <span className="w-5 h-5 rounded-full bg-[#FF6B00]/10 text-[#FF6B00] font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {item.step}
                    </span>
                    <p className="text-xs text-neutral-700 leading-normal">{item.text}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Benefits */}
            <div className="bg-orange-50/50 rounded-2xl p-4 border border-orange-100/60 space-y-3">
              <h4 className="text-[11px] font-black uppercase tracking-wider text-orange-800 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#FF6B00]" />
                Benefits
              </h4>
              <div className="grid grid-cols-1 gap-2.5">
                {[
                  'Choose your preferred working area.',
                  'Support sellers and buyers in your community.',
                  'Receive delivery opportunities from Marketplaza sellers.',
                  'Work with your preferred transport method.'
                ].map((benefit, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 text-[#FF6B00] fill-[#FF6B00]/10 shrink-0 mt-0.5" />
                    <p className="text-xs text-neutral-700 leading-normal">{benefit}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Application Form */}
            <div className="border-t border-neutral-100 pt-4 space-y-3">
              {deliveryRole === 'rejected' && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="font-extrabold block text-red-900">Application Declined</span>
                    <p className="text-[11px] text-red-700 leading-normal">
                      Your previous delivery partner application was reviewed and declined by administration.
                    </p>
                    <p className="text-[10.5px] text-red-600 font-medium pt-0.5">
                      Please review and update your information, selfie, and government ID document photos below to re-submit.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
                <h4 className="text-xs font-bold text-neutral-900">Delivery Partner Application</h4>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {validationError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-700">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <span>{validationError}</span>
                  </div>
                )}

                {/* Name */}
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider block">Full Legal Name / Company Name <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Chinedu Express Logistics"
                    className="w-full px-3.5 h-10 bg-neutral-50 text-xs rounded-xl focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#FF6B00] text-black border border-neutral-200"
                    required
                  />
                </div>

                {/* Mobile Phone */}
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider block">Mobile Phone Number <span className="text-red-500">*</span></label>
                  <input 
                    type="tel" 
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +234 803 111 2222"
                    className="w-full px-3.5 h-10 bg-neutral-50 text-xs rounded-xl focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#FF6B00] text-black border border-neutral-200"
                    required
                  />
                </div>

                {/* Transport Method */}
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider block">Transport Method <span className="text-red-500">*</span></label>
                  <select 
                    value={vehicle}
                    onChange={(e) => setVehicle(e.target.value)}
                    className="w-full px-3 h-10 bg-neutral-50 text-xs rounded-xl focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#FF6B00] text-black border border-neutral-200"
                  >
                    <option value="Motorcycle">Motorcycle</option>
                    <option value="Bicycle">Bicycle</option>
                    <option value="Car">Car</option>
                    <option value="Van">Van</option>
                    <option value="Tricycle">Tricycle</option>
                    <option value="Walking">Walking</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Operating Area Selection */}
                <div className="space-y-3 bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                  <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-wider block">Primary Operating Area</span>
                  
                  <div className="grid grid-cols-1 gap-3">
                    {/* State selection */}
                    <div className="space-y-1">
                      <label className="text-[8px] font-bold text-neutral-400 uppercase block">State</label>
                      <select 
                        value={selectedState}
                        onChange={(e) => handleStateChange(e.target.value)}
                        className="w-full px-2.5 h-9 bg-white text-xs rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF6B00] text-black border border-neutral-200"
                      >
                        {NIGERIAN_STATES_AND_LGAS.map((s) => (
                          <option key={s.state} value={s.state}>{s.state}</option>
                        ))}
                      </select>
                    </div>

                    {/* City/LGA selection */}
                    <div className="space-y-1">
                      <label className="text-[8px] font-bold text-neutral-400 uppercase block">City / Local Government Area</label>
                      <select 
                        value={selectedCity}
                        onChange={(e) => setSelectedCity(e.target.value)}
                        className="w-full px-2.5 h-9 bg-white text-xs rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF6B00] text-black border border-neutral-200"
                      >
                        {(NIGERIAN_STATES_AND_LGAS.find(s => s.state === selectedState)?.lgas || []).map((city) => (
                          <option key={city} value={city}>{city}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <p className="text-[9px] text-neutral-400 leading-normal mt-1.5">
                    This information helps sellers find nearby delivery partners.
                  </p>
                </div>

                {/* ----------------------------------------------------------- */}
                {/* IDENTITY VERIFICATION UPLOADS */}
                {/* ----------------------------------------------------------- */}
                <div className="space-y-4 pt-2 border-t border-neutral-100">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-4 h-4 text-[#FF6B00]" />
                    <h4 className="text-xs font-bold text-neutral-900">Identity Verification Uploads</h4>
                  </div>

                  {/* 1. Selfie Photo Upload */}
                  <div className="space-y-2 bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200/80">
                    <ImageUploader
                      label="1. Selfie Photo"
                      description="Upload a clear selfie photo from your device for courier profile verification."
                      required
                      maxImages={1}
                      images={selfieUrl ? [selfieUrl] : []}
                      onChange={(imgs) => {
                        setSelfieUrl(imgs[0] || null);
                        setValidationError(null);
                      }}
                    />
                  </div>

                  {/* 2. Government ID Upload */}
                  <div className="space-y-2.5 bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200/80">
                    <div className="space-y-1 mb-2">
                      <label className="text-[10px] font-bold text-neutral-800 uppercase block">
                        Document Type <span className="text-red-500">*</span>
                      </label>
                      <select
                        value={governmentIdType}
                        onChange={(e) => setGovernmentIdType(e.target.value)}
                        className="w-full px-3 h-9 bg-white text-xs rounded-xl focus:outline-none focus:ring-1 focus:ring-[#FF6B00] text-black border border-neutral-200"
                      >
                        <option value="National ID Card (NIN)">National ID Card (NIN)</option>
                        <option value="Driver's License">Driver's License</option>
                        <option value="International Passport">International Passport</option>
                        <option value="Other Accepted Government ID">Other Accepted Government Identification</option>
                      </select>
                    </div>

                    <ImageUploader
                      label="2. Government-Issued ID Photos"
                      description="Upload photo(s) of your official government ID (front and back supported)."
                      required
                      maxImages={3}
                      images={governmentIdUrls}
                      onChange={(imgs) => {
                        setGovernmentIdUrls(imgs);
                        setValidationError(null);
                      }}
                    />
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  className="w-full bg-[#FF6B00] hover:bg-orange-600 text-white py-3.5 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-md"
                >
                  <Sparkles className="w-4 h-4" />
                  {deliveryRole === 'rejected' ? 'Re-submit Application for Verification' : 'Submit Application for Verification'}
                </button>
              </form>
            </div>
          </>
        ) : (
          /* Application Status Screen / Approved Profile Screen */
          <div className="text-center py-8 space-y-5">
            {deliveryRole === 'approved' ? (
              <>
                <div className="relative w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                  <CheckCircle className="w-10 h-10 fill-emerald-50" />
                </div>
                
                <div className="space-y-2">
                  <h3 className="font-display font-black text-lg text-neutral-900">Application Approved</h3>
                  <p className="text-xs text-neutral-600 leading-relaxed px-4">
                    Congratulations! Your dispatcher profile is approved and active.
                  </p>
                  <p className="text-xs text-neutral-500 leading-relaxed px-4">
                    Sellers can now see and select your delivery profile when arranging delivery for orders in your area.
                  </p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-3.5 max-w-xs mx-auto">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider block border-b border-slate-200 pb-1.5">Approved Delivery Partner Profile</span>
                  <div className="text-xs space-y-2.5">
                    <div>
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">Name / Company Name</span>
                      <p className="text-slate-900 font-bold text-xs">{fullName || 'Active Partner'}</p>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">Phone Number</span>
                      <p className="text-slate-900 font-bold text-xs">{phone || '+234 803 111 2222'}</p>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">Transport Method</span>
                      <p className="text-slate-800 font-semibold text-xs">{vehicle}</p>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">State</span>
                      <p className="text-slate-800 font-semibold text-xs">{selectedState}</p>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">City / Local Government Area</span>
                      <p className="text-slate-800 font-semibold text-xs">{selectedCity}</p>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-slate-500 block uppercase">Approval Status</span>
                      <span className="inline-flex items-center gap-1 bg-emerald-500 text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded uppercase tracking-wider mt-0.5">
                        Approved
                      </span>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="relative w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto text-[#FF6B00] animate-pulse">
                  <Clock className="w-9 h-9" />
                </div>
                
                <div className="space-y-2">
                  <h3 className="font-display font-black text-lg text-neutral-900">Application Submitted</h3>
                  <p className="text-xs text-[#FF6B00] font-extrabold uppercase tracking-wider">Status: Pending Verification</p>
                  <p className="text-xs text-neutral-500 leading-relaxed px-4">
                    Marketplaza administration is reviewing your identity verification documents and profile details.
                  </p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-3 max-w-xs mx-auto">
                  <span className="text-[10px] font-black text-neutral-400 uppercase tracking-wider block border-b border-neutral-200 pb-1.5">Submitted Application Details</span>
                  <div className="text-xs space-y-2">
                    <div>
                      <span className="text-[9px] font-bold text-neutral-400 block uppercase">Name</span>
                      <p className="text-neutral-800 font-bold text-xs">{fullName || 'Delivery Applicant'}</p>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-neutral-400 block uppercase">Operating Area</span>
                      <p className="text-neutral-800 font-semibold text-xs">{selectedCity}, {selectedState}</p>
                    </div>
                    <div>
                      <span className="text-[9px] font-bold text-neutral-400 block uppercase">Identity Verification Documents</span>
                      <div className="flex items-center gap-2 mt-1">
                        {selfieUrl && (
                          <img src={selfieUrl} alt="Selfie" className="w-8 h-8 rounded-lg object-cover border border-neutral-200" title="Selfie Photo Attached" />
                        )}
                        <span className="text-[10px] text-neutral-600 font-semibold">
                          {selfieUrl ? 'Selfie' : 'No selfie'} • {governmentIdType} ({governmentIdUrls.length} {governmentIdUrls.length === 1 ? 'file' : 'files'})
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-100 text-left space-y-2.5 max-w-xs mx-auto">
                  <h5 className="text-[9px] font-black text-neutral-400 uppercase tracking-wider">Admin Review</h5>
                  <p className="text-[10px] text-neutral-600 leading-relaxed">
                    Your selfie and government ID have been sent to the <strong>Admin Dashboard</strong> for review and record keeping.
                  </p>
                </div>
              </>
            )}

            <button
              onClick={onClose}
              className="w-full bg-neutral-900 hover:bg-neutral-800 text-white py-3 rounded-xl font-bold text-xs transition-all cursor-pointer"
            >
              Back to App
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

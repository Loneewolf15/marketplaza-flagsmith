import React, { useState } from 'react';
import { 
  X, 
  MapPin, 
  Star, 
  CheckCircle, 
  Clock, 
  Phone, 
  Mail, 
  Award, 
  Briefcase, 
  ShieldCheck, 
  DollarSign, 
  Wrench, 
  Calendar,
  Share2,
  Copy,
  Check
} from 'lucide-react';
import { ArtisanProfile } from '../types';
import { getTradeDefinition } from '../data/artisanTrades';
import { api } from '../services/apiClient';

interface ArtisanProfileModalProps {
  artisan: ArtisanProfile;
  onClose: () => void;
  currencySymbol?: string;
  theme?: 'light' | 'dark';
}

export function ArtisanProfileModal({
  artisan,
  onClose,
  currencySymbol = 'NGN ',
  theme = 'light'
}: ArtisanProfileModalProps) {
  const [copiedPhone, setCopiedPhone] = useState<boolean>(false);
  const [showContactDetails, setShowContactDetails] = useState<boolean>(false);
  const [showBookingForm, setShowBookingForm] = useState<boolean>(false);
  const [bookingTitle, setBookingTitle] = useState<string>('');
  const [bookingDate, setBookingDate] = useState<string>('');
  const [bookingPrice, setBookingPrice] = useState<string>('');
  const [bookingNotes, setBookingNotes] = useState<string>('');
  const [bookingStatus, setBookingStatus] = useState<string>('');
  const [isBookingSubmitting, setIsBookingSubmitting] = useState<boolean>(false);

  const handleBookService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTitle.trim()) return;
    setIsBookingSubmitting(true);
    setBookingStatus('');
    try {
      const res = await api.serviceBookings.create({
        artisan_id: artisan.artisan_id || artisan.user_id,
        service_title: bookingTitle.trim(),
        scheduled_date: bookingDate || undefined,
        agreed_price: bookingPrice ? Number(bookingPrice) : undefined,
        description: bookingNotes.trim() || undefined,
      });
      if (res?.status) {
        setBookingStatus('Booking request sent! Check Orders / Bookings for updates.');
        setBookingTitle('');
        setBookingNotes('');
      } else {
        setBookingStatus(res?.message || 'Unable to submit booking.');
      }
    } catch {
      setBookingStatus('Unable to submit booking. Please ensure you are signed in.');
    } finally {
      setIsBookingSubmitting(false);
    }
  };

  const isDark = theme === 'dark';
  const tradeDef = getTradeDefinition(artisan.trade_category);
  const IconComponent = tradeDef.icon;

  const phone = artisan.artisan_phone || artisan.user_phone;
  const email = artisan.artisan_email || artisan.user_email;
  const name = artisan.artisan_name || artisan.user_name || artisan.business_name;

  const skillsList = (artisan.skills || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  const handleCopyPhone = () => {
    if (phone) {
      navigator.clipboard.writeText(phone);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto font-sans">
      <div className={`relative w-full max-w-xl rounded-2xl sm:rounded-3xl shadow-2xl border flex flex-col max-h-[92vh] overflow-hidden ${
        isDark ? 'bg-neutral-900 border-neutral-800 text-white' : 'bg-white border-neutral-200 text-neutral-900'
      }`}>
        
        {/* Header Cover Bar */}
        <div className="relative h-28 bg-gradient-to-r from-orange-600 via-[#FF6B00] to-amber-500 p-4 flex items-start justify-between">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold bg-black/30 text-white backdrop-blur-md">
            <IconComponent className="w-3.5 h-3.5" />
            <span className="capitalize">{tradeDef.name}</span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Profile Content */}
        <div className="px-5 sm:px-6 pb-6 overflow-y-auto space-y-5 -mt-10">
          
          {/* Avatar and Main Title */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex items-end gap-3.5">
              <div className="w-20 h-20 rounded-2xl bg-neutral-800 border-4 border-white dark:border-neutral-900 shadow-xl flex items-center justify-center text-[#FF6B00] shrink-0">
                <IconComponent className="w-10 h-10" />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-black text-lg sm:text-xl tracking-tight leading-snug">{artisan.business_name}</h2>
                  <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                </div>
                <p className="text-xs font-semibold text-[#FF6B00]">{artisan.service_title}</p>
                <p className={`text-[11px] ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  Provider: {name}
                </p>
              </div>
            </div>

            {/* Status & Rating */}
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <div className="flex items-center gap-1 bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2.5 py-1 rounded-xl text-xs font-extrabold">
                <Star className="w-3.5 h-3.5 fill-amber-500" />
                <span>{artisan.rating ? Number(artisan.rating).toFixed(1) : '5.0'}</span>
                <span className="text-[10px] text-neutral-400 font-normal">({artisan.reviews_count || 12})</span>
              </div>
              <div className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 px-2 py-1 rounded-xl text-[11px] font-bold">
                {artisan.jobs_completed || 24} Jobs Done
              </div>
            </div>
          </div>

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className={`p-3 rounded-xl border text-center ${
              isDark ? 'bg-neutral-800/40 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
            }`}>
              <span className={`text-[10px] uppercase font-bold block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Callout Fee
              </span>
              <span className="text-xs sm:text-sm font-black text-[#FF6B00] block mt-0.5">
                {currencySymbol}{Number(artisan.callout_fee).toLocaleString()}
              </span>
            </div>

            <div className={`p-3 rounded-xl border text-center ${
              isDark ? 'bg-neutral-800/40 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
            }`}>
              <span className={`text-[10px] uppercase font-bold block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Hourly Rate
              </span>
              <span className="text-xs sm:text-sm font-black text-neutral-800 dark:text-neutral-200 block mt-0.5">
                {artisan.hourly_rate ? `${currencySymbol}${Number(artisan.hourly_rate).toLocaleString()}/hr` : 'Negotiable'}
              </span>
            </div>

            <div className={`p-3 rounded-xl border text-center ${
              isDark ? 'bg-neutral-800/40 border-neutral-800' : 'bg-neutral-50 border-neutral-200'
            }`}>
              <span className={`text-[10px] uppercase font-bold block ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                Experience
              </span>
              <span className="text-xs sm:text-sm font-black text-neutral-800 dark:text-neutral-200 block mt-0.5">
                {artisan.experience_years || 3}+ Years
              </span>
            </div>
          </div>

          {/* Operational Area */}
          <div className={`p-3.5 rounded-xl border flex items-center gap-3 ${
            isDark ? 'bg-neutral-800/30 border-neutral-800' : 'bg-orange-50/50 border-orange-100'
          }`}>
            <MapPin className="w-5 h-5 text-[#FF6B00] shrink-0" />
            <div className="text-xs">
              <span className="font-bold block text-neutral-900 dark:text-white">
                Coverage Area: {artisan.coverage_lga ? `${artisan.coverage_lga}, ` : ''}{artisan.coverage_state}
              </span>
              {artisan.service_address && (
                <span className={`text-[11px] block mt-0.5 ${isDark ? 'text-neutral-400' : 'text-neutral-500'}`}>
                  Operational Base: {artisan.service_address}
                </span>
              )}
            </div>
          </div>

          {/* Bio / Description */}
          {artisan.bio && (
            <div className="space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">About Provider & Service</h4>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-neutral-300' : 'text-neutral-700'}`}>
                {artisan.bio}
              </p>
            </div>
          )}

          {/* Skills Badges */}
          {skillsList.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-500">Verified Skills & Capabilities</h4>
              <div className="flex flex-wrap gap-1.5">
                {skillsList.map((skill, idx) => (
                  <span
                    key={idx}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                      isDark 
                        ? 'bg-neutral-800 border-neutral-700 text-neutral-200' 
                        : 'bg-neutral-100 border-neutral-200 text-neutral-800'
                    }`}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Trust Guarantees */}
          <div className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs ${
            isDark ? 'bg-emerald-950/20 border-emerald-900/40 text-emerald-300' : 'bg-emerald-50 border-emerald-100 text-emerald-800'
          }`}>
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Marketplaza Guarantee: Service fees held in platform escrow until work inspection and confirmation.</span>
          </div>

          {/* Contact & Booking Actions */}
          <div className="space-y-2.5 pt-2">
            {!showContactDetails ? (
              <button
                type="button"
                onClick={() => setShowContactDetails(true)}
                className="w-full py-3.5 rounded-xl bg-[#FF6B00] hover:bg-orange-600 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#FF6B00]/25 transition-all cursor-pointer active:scale-[0.99]"
              >
                <Phone className="w-4 h-4" />
                <span>Contact Service Provider / Book Job</span>
              </button>
            ) : (
              <div className={`p-4 rounded-2xl border space-y-3 ${
                isDark ? 'bg-neutral-800 border-neutral-700' : 'bg-neutral-50 border-neutral-200'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-900 dark:text-white">Direct Contact Details</span>
                  <span className="text-[10px] text-emerald-500 font-bold uppercase">Verified Provider</span>
                </div>

                {phone ? (
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-[#FF6B00]" />
                      <span className="text-xs font-mono font-bold">{phone}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleCopyPhone}
                        className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedPhone ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedPhone ? 'Copied' : 'Copy'}</span>
                      </button>
                      <a
                        href={`tel:${phone}`}
                        className="px-2.5 py-1 rounded-lg bg-[#FF6B00] text-white text-[11px] font-bold flex items-center gap-1 hover:bg-orange-600"
                      >
                        Call Now
                      </a>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500">Direct phone number withheld. Contact through messaging.</p>
                )}

                {email && (
                  <div className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                    <Mail className="w-3.5 h-3.5 text-neutral-400" />
                    <span>{email}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowBookingForm(prev => !prev)}
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{showBookingForm ? 'Hide Booking Form' : 'Book Service via Escrow'}</span>
                </button>

                {showBookingForm && (
                  <form onSubmit={handleBookService} className="space-y-2 pt-2 border-t border-neutral-200 dark:border-neutral-700">
                    <input
                      type="text"
                      required
                      value={bookingTitle}
                      onChange={(e) => setBookingTitle(e.target.value)}
                      placeholder="Service needed (e.g. AC Servicing, Wiring)"
                      className="w-full px-3 py-2 rounded-lg border text-xs bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border text-xs bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700"
                      />
                      <input
                        type="number"
                        value={bookingPrice}
                        onChange={(e) => setBookingPrice(e.target.value)}
                        placeholder="Budget (NGN)"
                        className="w-full px-3 py-2 rounded-lg border text-xs bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={bookingNotes}
                      onChange={(e) => setBookingNotes(e.target.value)}
                      placeholder="Job details & location"
                      className="w-full px-3 py-2 rounded-lg border text-xs bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-700"
                    />
                    <button
                      type="submit"
                      disabled={isBookingSubmitting}
                      className="w-full py-2 rounded-lg bg-[#FF6B00] text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                    >
                      {isBookingSubmitting ? 'Submitting...' : 'Confirm Service Booking'}
                    </button>
                    {bookingStatus && (
                      <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">{bookingStatus}</p>
                    )}
                  </form>
                )}
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

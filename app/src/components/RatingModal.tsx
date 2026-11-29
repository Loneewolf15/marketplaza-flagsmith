import React, { useState } from 'react';
import { Star, X, Check, MessageSquare, ShieldCheck, AlertCircle } from 'lucide-react';

export type RatingTargetType = 'product' | 'vendor' | 'customer';

export interface RatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  targetType: RatingTargetType;
  targetName: string;
  targetSubtitle?: string;
  onSuccess?: () => void;
  theme?: 'light' | 'dark';
}

export function RatingModal({
  isOpen,
  onClose,
  orderId,
  targetType,
  targetName,
  targetSubtitle,
  onSuccess,
  theme = 'dark',
}: RatingModalProps) {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [review, setReview] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<boolean>(false);

  if (!isOpen) return null;

  const isDark = theme === 'dark';

  const titles: Record<RatingTargetType, string> = {
    product: 'Rate Purchased Product',
    vendor: 'Rate Verified Vendor',
    customer: 'Rate Verified Customer',
  };

  const descriptions: Record<RatingTargetType, string> = {
    product: 'How would you rate the condition, quality, and accuracy of this item?',
    vendor: 'How would you rate the vendor’s communication, packaging, and speed?',
    customer: 'How would you rate this customer’s promptness and communication?',
  };

  const ratingLabels = ['Poor', 'Fair', 'Good', 'Very Good', 'Exceptional'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) {
      setError('Please select a rating between 1 and 5 stars.');
      return;
    }

    setSubmitting(true);
    setError(null);

    const endpoints: Record<RatingTargetType, string> = {
      product: '/api/v1/reviews/rateProduct',
      vendor: '/api/v1/reviews/rateVendor',
      customer: '/api/v1/reviews/rateCustomer',
    };

    const token = localStorage.getItem('marketplaza_auth_token') || localStorage.getItem('token') || '';

    try {
      const response = await fetch(endpoints[targetType], {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : '',
        },
        body: JSON.stringify({
          order_id: orderId,
          rating: rating,
          review: review.trim(),
        }),
      });

      const data = await response.json();

      if (data.status) {
        setSubmitted(true);
        setTimeout(() => {
          if (onSuccess) onSuccess();
          onClose();
        }, 1200);
      } else {
        setError(data.message || 'Failed to submit rating. Please try again.');
      }
    } catch (err: any) {
      setError(err?.message || 'Network error occurred. Please check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  function jsonStringify(obj: any) {
    return JSON.stringify(obj);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
      <div
        className={`w-full max-w-md rounded-2xl border p-5 sm:p-6 shadow-2xl transition-all ${
          isDark
            ? 'bg-[#121216] border-white/10 text-white'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#FF6B00]">
              <ShieldCheck className="w-3.5 h-3.5" />
              Verified Order Review
            </span>
            <h3 className="text-base sm:text-lg font-bold mt-0.5">{titles[targetType]}</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {targetName} {targetSubtitle ? `• ${targetSubtitle}` : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center space-y-2">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Check className="w-6 h-6" />
            </div>
            <h4 className="font-semibold text-base">Rating Submitted!</h4>
            <p className="text-xs text-slate-400">
              Thank you for contributing to transparent marketplace trust.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <p className="text-xs text-slate-400">{descriptions[targetType]}</p>

            {/* Star selector */}
            <div className="flex flex-col items-center justify-center py-2 space-y-2">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = (hoverRating || rating) >= star;
                  return (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(star)}
                      className="p-1 transition-transform hover:scale-110 focus:outline-none"
                    >
                      <Star
                        className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                          active
                            ? 'text-[#FF6B00] fill-[#FF6B00]'
                            : isDark
                            ? 'text-slate-600'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
              <span className="text-xs font-medium text-[#FF6B00]">
                {ratingLabels[(hoverRating || rating) - 1]} ({hoverRating || rating} / 5)
              </span>
            </div>

            {/* Comment input */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Written Review (Optional)
              </label>
              <textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                rows={3}
                placeholder="Share your authentic experience to help other members..."
                maxLength={500}
                className={`w-full rounded-xl p-3 text-xs border focus:outline-none focus:ring-1 focus:ring-[#FF6B00] transition-colors resize-none ${
                  isDark
                    ? 'bg-[#1A1A20] border-white/10 text-white placeholder-slate-500'
                    : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400'
                }`}
              />
              <div className="flex justify-end text-[10px] text-slate-500 mt-1">
                {review.length}/500
              </div>
            </div>

            {error && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className={`flex-1 py-2.5 rounded-xl text-xs font-semibold border transition-colors ${
                  isDark
                    ? 'border-white/10 hover:bg-white/5 text-slate-300'
                    : 'border-slate-200 hover:bg-slate-100 text-slate-700'
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-[#E05E00] text-white shadow-md transition-colors disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Rating'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/**
 * Reusable Star Rating Display Badge
 */
export function RatingDisplayBadge({
  rating,
  totalReviews,
  size = 'sm',
}: {
  rating: number;
  totalReviews?: number;
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  const textSizes = {
    sm: 'text-xs',
    md: 'text-sm font-semibold',
    lg: 'text-base font-bold',
  };

  return (
    <div className="inline-flex items-center gap-1">
      <Star className={`${iconSizes[size]} text-[#FF6B00] fill-[#FF6B00]`} />
      <span className={`${textSizes[size]} font-bold`}>{rating.toFixed(1)}</span>
      {totalReviews !== undefined && (
        <span className="text-xs text-slate-400">({totalReviews})</span>
      )}
    </div>
  );
}


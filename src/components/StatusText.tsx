import React from 'react';
import { AlertCircle, Ban, CheckCircle2, Clock } from 'lucide-react';
import { paymentStatusLabels } from '../i18n/translations';
import type { Language, PaymentStatus } from '../types';

/**
 * Clean unboxed status label with explicit text and icon (no pill capsules, no hue-only signaling).
 */
export const PaymentStatusText: React.FC<{ status: PaymentStatus; lang: Language }> = ({
  status,
  lang,
}) => {
  const label = paymentStatusLabels[status][lang];
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        {label}
      </span>
    );
  }
  if (status === 'partial') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" />
        {label}
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 whitespace-nowrap">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        {label}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 whitespace-nowrap">
      <Ban className="w-3.5 h-3.5 shrink-0" />
      {label}
    </span>
  );
};

export const AppBrandMark: React.FC<{ size?: 'sm' | 'md' }> = ({ size = 'md' }) => (
  <div
    className={`shrink-0 rounded-xl bg-[#0B5D6B] text-white flex items-center justify-center ${
      size === 'sm' ? 'w-8 h-8' : 'w-10 h-10'
    }`}
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'}
    >
      <path d="M9 5h7a4 4 0 0 1 4 4v5H4v-1a5 5 0 0 1 5-5h11" />
      <path d="M3 18h18" />
      <path d="M9 2.5v1" strokeOpacity="0.7" />
      <path d="M13 2.5v1" strokeOpacity="0.7" />
    </svg>
  </div>
);

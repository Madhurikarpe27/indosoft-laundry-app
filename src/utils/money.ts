import type { PaymentStatus } from '../types';

/**
 * All currency values are stored as integer paise (₹1 = 100 paise)
 * to completely eliminate JavaScript floating-point display errors.
 */

export function toPaise(rupeesInput: number | string): number {
  const num = typeof rupeesInput === 'string' ? parseFloat(rupeesInput) : rupeesInput;
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

export function fromPaise(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return Math.round(paise) / 100;
}

export function formatINR(paise: number, showDecimals = false): string {
  const safePaise = Math.round(Number.isFinite(paise) ? paise : 0);
  const abs = Math.abs(safePaise);
  const rupees = Math.floor(abs / 100);
  const rem = abs % 100;
  const formattedRupees = rupees.toLocaleString('en-IN');
  const sign = safePaise < 0 ? '-' : '';
  if (showDecimals || rem > 0) {
    return `${sign}₹${formattedRupees}.${String(rem).padStart(2, '0')}`;
  }
  return `${sign}₹${formattedRupees}`;
}

export function calculateBillTotals(
  lineTotalsPaise: number[],
  discountPaise: number
): { subtotalPaise: number; discountPaise: number; grandTotalPaise: number } {
  const subtotalPaise = lineTotalsPaise.reduce((sum, val) => sum + Math.round(val), 0);
  const safeDiscount = Math.max(0, Math.min(Math.round(discountPaise), subtotalPaise));
  const grandTotalPaise = Math.max(0, subtotalPaise - safeDiscount);
  return { subtotalPaise, discountPaise: safeDiscount, grandTotalPaise };
}

export function calculatePaymentStatus(
  grandTotalPaise: number,
  paidPaise: number,
  isCancelled: boolean
): PaymentStatus {
  if (isCancelled) return 'cancelled';
  const total = Math.max(0, Math.round(grandTotalPaise));
  const paid = Math.max(0, Math.round(paidPaise));
  const balance = Math.max(0, total - paid);
  if (total === 0 || balance === 0) return 'paid';
  if (paid > 0 && balance > 0) return 'partial';
  return 'pending';
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDate(isoOrDate: string, lang: 'mr' | 'en' = 'mr'): string {
  if (!isoOrDate) return '-';
  const dateObj = isoOrDate.length === 10 ? new Date(`${isoOrDate}T00:00:00`) : new Date(isoOrDate);
  if (Number.isNaN(dateObj.getTime())) return isoOrDate;
  return dateObj.toLocaleDateString(lang === 'mr' ? 'mr-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string, lang: 'mr' | 'en' = 'mr'): string {
  if (!iso) return '-';
  const dateObj = new Date(iso);
  if (Number.isNaN(dateObj.getTime())) return iso;
  return dateObj.toLocaleString(lang === 'mr' ? 'mr-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function daysUntil(isoDate: string): number {
  const now = new Date();
  const target = new Date(isoDate);
  const diffMs = target.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function generateBillNumber(prefix: string, seq: number, dateStr: string): string {
  const year = (dateStr || getTodayISO()).slice(0, 4);
  const cleanPrefix = (prefix || 'SL').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'SL';
  return `${cleanPrefix}-${year}-${String(seq).padStart(4, '0')}`;
}

import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { paymentModeLabels, serviceShortLabels } from '../i18n/translations';
import type { PaymentMode, ServiceType } from '../types';
import { formatINR, formatShortDate, fromPaise, getTodayISO } from '../utils/money';

type ReportRange = 'daily' | 'monthly' | 'yearly';

export const ReportsView: React.FC = () => {
  const { activeShop, shopBills, shopPayments, language, showToast } = useApp();
  const mr = language === 'mr';
  const today = getTodayISO();

  const [range, setRange] = useState<ReportRange>('monthly');
  const [selectedDate, setSelectedDate] = useState(today);

  const filterKey = useMemo(() => {
    if (range === 'daily') return selectedDate;
    if (range === 'monthly') return selectedDate.slice(0, 7);
    return selectedDate.slice(0, 4);
  }, [range, selectedDate]);

  const filteredBills = useMemo(
    () =>
      shopBills.filter(
        (b) => b.status !== 'cancelled' && b.bill_date.startsWith(filterKey)
      ),
    [shopBills, filterKey]
  );

  const filteredPayments = useMemo(
    () => shopPayments.filter((p) => p.paid_at.slice(0, 10).startsWith(filterKey)),
    [shopPayments, filterKey]
  );

  const summary = useMemo(() => {
    const billedPaise = filteredBills.reduce((s, b) => s + b.grand_total_paise, 0);
    const collectedPaise = filteredPayments.reduce((s, p) => s + p.amount_paise, 0);
    const pendingPaise = filteredBills.reduce((s, b) => s + b.balance_paise, 0);
    const clothes = filteredBills.reduce((s, b) => s + b.total_clothes, 0);

    const byService: Record<ServiceType, { count: number; totalPaise: number }> = {
      ironing: { count: 0, totalPaise: 0 },
      washing: { count: 0, totalPaise: 0 },
      both: { count: 0, totalPaise: 0 },
    };
    for (const b of filteredBills) {
      byService[b.service_type].count += 1;
      byService[b.service_type].totalPaise += b.grand_total_paise;
    }

    const byMode: Record<PaymentMode, number> = { cash: 0, upi: 0, other: 0 };
    for (const p of filteredPayments) {
      byMode[p.mode] += p.amount_paise;
    }

    return { billedPaise, collectedPaise, pendingPaise, clothes, byService, byMode };
  }, [filteredBills, filteredPayments]);

  const handleExportCSV = () => {
    const header = ['Bill No', 'Date', 'Customer', 'Mobile', 'Service', 'Clothes', 'Grand Total (INR)', 'Paid (INR)', 'Balance (INR)', 'Status'];
    const rows = filteredBills.map((b) => [
      b.bill_number,
      b.bill_date,
      `"${b.customer_name_snapshot.replace(/"/g, '""')}"`,
      b.customer_mobile_snapshot,
      b.service_type,
      String(b.total_clothes),
      String(fromPaise(b.grand_total_paise)),
      String(fromPaise(b.paid_paise)),
      String(fromPaise(b.balance_paise)),
      b.status,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `indosoft-report-${range}-${filterKey}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(mr ? 'CSV रिपोर्ट डाउनलोड झाला!' : 'CSV report exported!');
  };

  const serviceTotal = Math.max(1, summary.billedPaise);
  const modeTotal = Math.max(1, summary.collectedPaise);

  return (
    <div className="space-y-6 print-only-area">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F1B2D]">
            {mr ? 'विक्री व जमा रिपोर्ट्स' : 'Sales & Collection Reports'}
          </h1>
          <p className="text-xs text-[#526071] mt-0.5">
            {activeShop?.shop_name} · <span className="tabular-nums">{filterKey}</span>
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-[#0F1B2D] min-h-[40px] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>CSV / Excel</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white px-3.5 py-2.5 text-xs font-semibold min-h-[40px] cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>{mr ? 'PDF / प्रिंट' : 'Print PDF'}</span>
          </button>
        </div>
      </div>

      {/* Range & Date Filter */}
      <div className="flex flex-wrap items-center gap-3 no-print">
        <div className="inline-flex rounded-xl bg-slate-200/80 p-1 text-xs font-semibold">
          {(
            [
              { id: 'daily', label: mr ? 'दैनिक' : 'Daily' },
              { id: 'monthly', label: mr ? 'मासिक' : 'Monthly' },
              { id: 'yearly', label: mr ? 'वार्षिक' : 'Yearly' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRange(tab.id)}
              className={`px-4 py-2 rounded-lg transition-colors cursor-pointer ${
                range === tab.id ? 'bg-white text-[#0B5D6B] shadow-xs' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums min-h-[40px]"
        />
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="text-xs text-[#526071]">{mr ? 'एकूण बिल रक्कम' : 'Billed Amount'}</div>
          <div className="text-2xl font-bold text-[#0F1B2D] tabular-nums mt-1.5">
            {formatINR(summary.billedPaise)}
          </div>
          <div className="text-[11px] text-[#526071] mt-1 tabular-nums">
            {filteredBills.length} {mr ? 'बिले' : 'bills'} · {summary.clothes} {mr ? 'कपडे' : 'pcs'}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="text-xs text-[#526071]">{mr ? 'प्रत्यक्ष जमा' : 'Collected Amount'}</div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1.5">
            {formatINR(summary.collectedPaise)}
          </div>
          <div className="text-[11px] text-[#526071] mt-1 tabular-nums">
            {filteredPayments.length} {mr ? 'पेमेंट नोंदी' : 'payments'}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="text-xs text-[#526071]">{mr ? 'बाकी येणे' : 'Pending Balance'}</div>
          <div className="text-2xl font-bold text-red-700 tabular-nums mt-1.5">
            {formatINR(summary.pendingPaise)}
          </div>
          <div className="text-[11px] text-[#526071] mt-1">
            {mr ? 'निवडलेल्या कालावधीतील बाकी' : 'Open from period bills'}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
          <div className="text-xs text-[#526071]">{mr ? 'सरासरी बिल' : 'Average Bill'}</div>
          <div className="text-2xl font-bold text-[#0B5D6B] tabular-nums mt-1.5">
            {formatINR(filteredBills.length ? Math.round(summary.billedPaise / filteredBills.length) : 0)}
          </div>
          <div className="text-[11px] text-[#526071] mt-1">
            {mr ? 'प्रति बिल सरासरी' : 'Per active bill'}
          </div>
        </div>
      </div>

      {/* Breakdown Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Service-wise */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#0F1B2D]">
            {mr ? 'सेवेनुसार विक्री (Service-wise)' : 'Service-wise Breakdown'}
          </h2>
          {(['ironing', 'washing', 'both'] as ServiceType[]).map((svc) => {
            const val = summary.byService[svc];
            const pct = Math.round((val.totalPaise / serviceTotal) * 100);
            return (
              <div key={svc}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#0F1B2D]">
                    {serviceShortLabels[svc][language]} ({val.count})
                  </span>
                  <span className="font-bold tabular-nums text-[#0F1B2D]">
                    {formatINR(val.totalPaise)} · {pct}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0B5D6B] transition-all"
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Payment-mode-wise */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h2 className="text-sm font-bold text-[#0F1B2D]">
            {mr ? 'पेमेंट पद्धतीनुसार जमा' : 'Collection by Payment Mode'}
          </h2>
          {(['cash', 'upi', 'other'] as PaymentMode[]).map((mode) => {
            const val = summary.byMode[mode];
            const pct = Math.round((val / modeTotal) * 100);
            const barColor =
              mode === 'upi' ? 'bg-[#0B5D6B]' : mode === 'cash' ? 'bg-emerald-600' : 'bg-slate-500';
            return (
              <div key={mode}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-[#0F1B2D]">
                    {paymentModeLabels[mode][language]}
                  </span>
                  <span className="font-bold tabular-nums text-[#0F1B2D]">
                    {formatINR(val)} · {pct}%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${barColor} transition-all`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Period Bills Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-100 text-sm font-bold text-[#0F1B2D]">
          {mr ? 'कालावधीतील बिलांची यादी' : 'Bills in Selected Period'}
        </div>
        <table className="w-full text-xs min-w-[560px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[#526071] font-semibold">
              <th className="text-left px-4 py-2.5">{mr ? 'बिल क्र.' : 'Bill No'}</th>
              <th className="text-left px-4 py-2.5">{mr ? 'तारीख' : 'Date'}</th>
              <th className="text-left px-4 py-2.5">{mr ? 'ग्राहक' : 'Customer'}</th>
              <th className="text-left px-4 py-2.5">{mr ? 'सेवा' : 'Service'}</th>
              <th className="text-right px-4 py-2.5">{mr ? 'एकूण' : 'Total'}</th>
              <th className="text-right px-4 py-2.5">{mr ? 'जमा' : 'Paid'}</th>
              <th className="text-right px-4 py-2.5">{mr ? 'बाकी' : 'Balance'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {filteredBills.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-[#526071]">
                  {mr ? 'या कालावधीत कोणतीही बिले नाहीत.' : 'No bills for this period.'}
                </td>
              </tr>
            ) : (
              filteredBills.map((b) => (
                <tr key={b.bill_id}>
                  <td className="px-4 py-2.5 font-mono font-medium">{b.bill_number}</td>
                  <td className="px-4 py-2.5">{formatShortDate(b.bill_date, language)}</td>
                  <td className="px-4 py-2.5 font-medium">{b.customer_name_snapshot}</td>
                  <td className="px-4 py-2.5">{serviceShortLabels[b.service_type][language]}</td>
                  <td className="px-4 py-2.5 text-right font-semibold">{formatINR(b.grand_total_paise)}</td>
                  <td className="px-4 py-2.5 text-right text-emerald-700">{formatINR(b.paid_paise)}</td>
                  <td className="px-4 py-2.5 text-right text-red-700">{formatINR(b.balance_paise)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  Ban,
  Banknote,
  Pencil,
  Printer,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { paymentStatusLabels, serviceShortLabels } from '../i18n/translations';
import type { Bill, PaymentStatus } from '../types';
import { formatINR, formatShortDate } from '../utils/money';
import { PaymentStatusText } from './StatusText';

export const BillHistoryView: React.FC = () => {
  const {
    shopBills,
    setReceiptBillId,
    setPaymentBillId,
    setEditingBillId,
    setActiveTab,
    cancelBill,
    language,
    isSubscriptionExpired,
  } = useApp();

  const mr = language === 'mr';
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [cancelTarget, setCancelTarget] = useState<Bill | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shopBills.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (dateFilter && b.bill_date !== dateFilter) return false;
      if (!q) return true;
      return (
        b.bill_number.toLowerCase().includes(q) ||
        b.customer_name_snapshot.toLowerCase().includes(q) ||
        b.customer_mobile_snapshot.includes(q)
      );
    });
  }, [shopBills, search, dateFilter, statusFilter]);

  const handleConfirmCancel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    if (cancelBill(cancelTarget.bill_id, cancelReason)) {
      setCancelTarget(null);
      setCancelReason('');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F1B2D]">
          {mr ? 'बिल हिस्ट्री व पेमेंट वसुली' : 'Bill History & Pickup Payments'}
        </h1>
        <p className="text-xs text-[#526071] mt-0.5">
          {mr
            ? 'बिल कधीही कायमचे डिलीट होत नाही; रद्द केलेले बिल ऑडिट लॉगसह सुरक्षित राहते.'
            : 'Bills are never hard-deleted; cancellations are soft-marked with an audit log.'}
        </p>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                mr ? 'बिल क्र., नाव किंवा मोबाईलने शोधा...' : 'Search bill no, name or mobile...'
              }
              className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm min-h-[44px] focus:border-[#0B5D6B] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums min-h-[44px]"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="text-xs font-semibold text-[#0B5D6B] hover:underline whitespace-nowrap cursor-pointer"
              >
                {mr ? 'तारीख साफ' : 'Clear'}
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {(['all', 'paid', 'partial', 'pending', 'cancelled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#0B5D6B] text-white'
                  : 'bg-white border border-slate-200 text-[#526071] hover:bg-slate-50'
              }`}
            >
              {st === 'all' ? (mr ? 'सर्व बिले' : 'All') : paymentStatusLabels[st][language]}
            </button>
          ))}
        </div>
      </div>

      {/* Bills List */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {filteredBills.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#526071]">
            {mr ? 'निवडलेल्या फिल्टरमध्ये एकही बिल सापडले नाही.' : 'No bills match your filters.'}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredBills.map((bill) => (
              <div
                key={bill.bill_id}
                className={`p-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                  bill.status === 'cancelled' ? 'bg-slate-50/70 opacity-80' : 'hover:bg-slate-50/60'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-mono text-xs font-bold text-[#0B5D6B] tabular-nums">
                      {bill.bill_number}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="font-semibold text-sm text-[#0F1B2D]">
                      {bill.customer_name_snapshot}
                    </span>
                    {bill.customer_mobile_snapshot && (
                      <span className="text-xs text-[#526071] tabular-nums">
                        ({bill.customer_mobile_snapshot})
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-[#526071]">
                    <span className="tabular-nums">{formatShortDate(bill.bill_date, language)}</span>
                    <span className="text-slate-300">·</span>
                    <span>{serviceShortLabels[bill.service_type][language]}</span>
                    <span className="text-slate-300">·</span>
                    <span className="tabular-nums">
                      {bill.total_clothes} {mr ? 'कपडे' : 'pcs'}
                    </span>
                    <span className="text-slate-300">·</span>
                    <PaymentStatusText status={bill.status} lang={language} />
                    {bill.is_picked_up && (
                      <>
                        <span className="text-slate-300">·</span>
                        <span className="text-emerald-700 font-medium">
                          {mr ? 'कपडे नेले' : 'Picked up'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
                  <div className="text-left md:text-right tabular-nums">
                    <div className="text-sm font-bold text-[#0F1B2D]">
                      {formatINR(bill.grand_total_paise)}
                    </div>
                    <div className="text-[11px] text-[#526071]">
                      {mr ? 'जमा ' : 'Paid '}
                      <span className="text-emerald-700 font-medium">
                        {formatINR(bill.paid_paise)}
                      </span>
                      {bill.status !== 'cancelled' && bill.balance_paise > 0 && (
                        <>
                          {' · '}
                          <span className="text-red-700 font-semibold">
                            {mr ? 'बाकी ' : 'Due '}
                            {formatINR(bill.balance_paise)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {bill.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => setPaymentBillId(bill.bill_id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#EAF4F5] hover:bg-[#d8ecef] text-[#0B5D6B] px-3 py-2 text-xs font-semibold min-h-[36px] cursor-pointer whitespace-nowrap"
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        <span>
                          {bill.balance_paise > 0
                            ? mr
                              ? 'बाकी घ्या'
                              : 'Pay'
                            : mr
                              ? 'तपशील'
                              : 'Details'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setReceiptBillId(bill.bill_id)}
                      className="p-2 rounded-lg border border-slate-200 text-[#526071] hover:bg-slate-100 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                      aria-label={mr ? 'पावती प्रिंट' : 'Print receipt'}
                    >
                      <Printer className="w-4 h-4" />
                    </button>

                    {bill.status !== 'cancelled' && !isSubscriptionExpired && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingBillId(bill.bill_id);
                            setActiveTab('new-bill');
                          }}
                          className="p-2 rounded-lg border border-slate-200 text-[#526071] hover:text-[#0B5D6B] hover:bg-slate-100 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                          aria-label={mr ? 'संपादित करा' : 'Edit'}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCancelTarget(bill);
                            setCancelReason('');
                          }}
                          className="p-2 rounded-lg border border-slate-200 text-[#526071] hover:text-red-700 hover:bg-red-50 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                          aria-label={mr ? 'रद्द करा' : 'Cancel'}
                        >
                          <Ban className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cancel Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleConfirmCancel}
            className="w-full max-w-sm bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#0F1B2D]">
                  {mr ? 'बिल रद्द करायचे का?' : 'Cancel this bill?'}
                </h3>
                <p className="text-xs text-[#526071] mt-0.5 tabular-nums">
                  {cancelTarget.bill_number} · {cancelTarget.customer_name_snapshot}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="p-1 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                {mr ? 'रद्द करण्याचे कारण *' : 'Reason for cancellation *'}
              </label>
              <input
                type="text"
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder={mr ? 'उदा. दुबार ऑर्डर / ग्राहक बदल' : 'e.g. Duplicate bill'}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm min-h-[42px]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#526071] cursor-pointer"
              >
                {mr ? 'मागे जा' : 'Keep Bill'}
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-xs font-semibold min-h-[40px] cursor-pointer"
              >
                {mr ? 'बिल रद्द करा' : 'Confirm Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

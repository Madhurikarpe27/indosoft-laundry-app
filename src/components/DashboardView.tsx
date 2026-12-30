import React, { useMemo } from 'react';
import {
  ArrowRight,
  Banknote,
  FilePlus2,
  Printer,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { serviceShortLabels } from '../i18n/translations';
import { formatINR, formatShortDate, getTodayISO } from '../utils/money';
import { PaymentStatusText } from './StatusText';

export const DashboardView: React.FC = () => {
  const {
    activeShop,
    shopBills,
    shopPayments,
    shopCustomers,
    language,
    setActiveTab,
    setEditingBillId,
    setReceiptBillId,
    setPaymentBillId,
    isSubscriptionExpired,
  } = useApp();

  const mr = language === 'mr';
  const today = getTodayISO();

  const metrics = useMemo(() => {
    const todayBills = shopBills.filter((b) => b.bill_date === today && b.status !== 'cancelled');
    const todaySalesPaise = todayBills.reduce((s, b) => s + b.grand_total_paise, 0);
    const todayReceivedPaise = shopPayments
      .filter((p) => p.paid_at.slice(0, 10) === today)
      .reduce((s, p) => s + p.amount_paise, 0);
    const totalPendingPaise = shopBills
      .filter((b) => b.status !== 'cancelled')
      .reduce((s, b) => s + b.balance_paise, 0);
    const todayClothes = todayBills.reduce((s, b) => s + b.total_clothes, 0);
    const activeCustomers = shopCustomers.filter((c) => !c.is_archived).length;

    return {
      todayBillCount: todayBills.length,
      todaySalesPaise,
      todayReceivedPaise,
      totalPendingPaise,
      todayClothes,
      activeCustomers,
    };
  }, [shopBills, shopPayments, shopCustomers, today]);

  const recentBills = shopBills.slice(0, 5);

  const cards = [
    {
      label: mr ? 'आजची बिले' : "Today's Bills",
      value: String(metrics.todayBillCount),
      sub: mr ? 'एकूण सक्रिय बिले' : 'Active bills today',
      tone: 'text-[#0F1B2D]',
    },
    {
      label: mr ? 'आजची कमाई (विक्री)' : "Today's Sales",
      value: formatINR(metrics.todaySalesPaise),
      sub: mr ? 'बिलांची एकूण रक्कम' : 'Total billed today',
      tone: 'text-[#0B5D6B]',
    },
    {
      label: mr ? 'आजची जमा रक्कम' : 'Amount Received',
      value: formatINR(metrics.todayReceivedPaise),
      sub: mr ? 'रोख + UPI + इतर' : 'Cash + UPI + Other',
      tone: 'text-emerald-700',
    },
    {
      label: mr ? 'एकूण बाकी रक्कम' : 'Pending Balance',
      value: formatINR(metrics.totalPendingPaise),
      sub: mr ? 'येणे बाकी (सर्व बिले)' : 'Due across open bills',
      tone: 'text-red-700',
    },
    {
      label: mr ? 'आजचे एकूण कपडे' : 'Clothes Count',
      value: String(metrics.todayClothes),
      sub: mr ? 'आज आलेले नग' : 'Pieces dropped today',
      tone: 'text-[#0F1B2D]',
    },
    {
      label: mr ? 'एकूण ग्राहक' : 'Total Customers',
      value: String(metrics.activeCustomers),
      sub: mr ? 'नोंदणीकृत सक्रिय ग्राहक' : 'Active registered',
      tone: 'text-[#0F1B2D]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1B2D] tracking-tight">
            {mr ? `नमस्कार, ${activeShop?.owner_name || ''}` : `Hello, ${activeShop?.owner_name || ''}`}
          </h1>
          <p className="text-sm text-[#526071] mt-1">
            {activeShop?.shop_name}
            <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
            <span className="tabular-nums">{formatShortDate(today, language)}</span>
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
          <button
            type="button"
            disabled={isSubscriptionExpired}
            onClick={() => {
              setEditingBillId(null);
              setActiveTab('new-bill');
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] hover:bg-[#084752] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-4 py-3 text-sm min-h-[48px] transition-colors whitespace-nowrap cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4 shrink-0" />
            <span>{mr ? '+ नवीन बिल' : '+ New Bill'}</span>
          </button>
          <button
            type="button"
            disabled={isSubscriptionExpired}
            onClick={() => setActiveTab('customers')}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed border border-slate-200 text-[#0F1B2D] font-semibold px-4 py-3 text-sm min-h-[48px] transition-colors whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>{mr ? '+ ग्राहक जोडा' : '+ Add Customer'}</span>
          </button>
        </div>
      </div>

      {/* 6 Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col justify-between"
          >
            <div className="text-xs font-medium text-[#526071]">{card.label}</div>
            <div className={`text-2xl sm:text-3xl font-bold tabular-nums mt-2 ${card.tone}`}>
              {card.value}
            </div>
            <div className="text-[11px] text-[#526071] mt-1">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Recent 5 Bills */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F1B2D]">
              {mr ? 'अलीकडील ५ बिले' : 'Recent 5 Bills'}
            </h2>
            <p className="text-xs text-[#526071] mt-0.5">
              {mr
                ? 'बाकी पेमेंट घेण्यासाठी किंवा पावती पाहण्यासाठी बिलावर टॅप करा.'
                : 'Tap Collect to clear pending balance on the same bill.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D6B] hover:underline whitespace-nowrap cursor-pointer"
          >
            <span>{mr ? 'सर्व बिले पहा' : 'View all'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentBills.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-[#526071]">
              {mr ? 'अद्याप कोणतेही बिल तयार नाही.' : 'No bills created yet.'}
            </p>
            <button
              type="button"
              onClick={() => setActiveTab('new-bill')}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#0B5D6B] text-white px-4 py-2.5 text-xs font-semibold min-h-[40px] cursor-pointer"
            >
              {mr ? 'पहिले बिल बनवा' : 'Create First Bill'}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentBills.map((bill) => (
              <div
                key={bill.bill_id}
                className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-semibold text-sm text-[#0F1B2D] truncate">
                      {bill.customer_name_snapshot}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-mono text-xs text-[#526071] tabular-nums">
                      {bill.bill_number}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1 text-xs text-[#526071]">
                    <span>{serviceShortLabels[bill.service_type][language]}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {bill.total_clothes} {mr ? 'कपडे' : 'pcs'}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatShortDate(bill.bill_date, language)}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <PaymentStatusText status={bill.status} lang={language} />
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="text-left sm:text-right">
                    <div className="text-sm font-bold text-[#0F1B2D] tabular-nums">
                      {formatINR(bill.grand_total_paise)}
                    </div>
                    {bill.balance_paise > 0 && bill.status !== 'cancelled' && (
                      <div className="text-xs font-medium text-red-700 tabular-nums">
                        {mr ? 'बाकी: ' : 'Due: '}
                        {formatINR(bill.balance_paise)}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {bill.status !== 'cancelled' && (bill.balance_paise > 0 || !bill.is_picked_up) && (
                      <button
                        type="button"
                        onClick={() => setPaymentBillId(bill.bill_id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#EAF4F5] hover:bg-[#d8ecef] text-[#0B5D6B] px-3 py-2 text-xs font-semibold min-h-[38px] whitespace-nowrap cursor-pointer"
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        <span>
                          {bill.balance_paise > 0
                            ? mr
                              ? 'पेमेंट घ्या'
                              : 'Collect'
                            : mr
                              ? 'पिकअप'
                              : 'Pickup'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setReceiptBillId(bill.bill_id)}
                      className="p-2 rounded-lg border border-slate-200 text-[#526071] hover:text-[#0F1B2D] hover:bg-slate-100 min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer"
                      aria-label={mr ? 'पावती पहा' : 'View receipt'}
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

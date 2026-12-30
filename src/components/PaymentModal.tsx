import React, { useEffect, useState } from 'react';
import { Banknote, CheckCircle2, Smartphone, Wallet, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { paymentModeLabels } from '../i18n/translations';
import type { PaymentMode } from '../types';
import { formatDateTime, formatINR, fromPaise, toPaise } from '../utils/money';
import { PaymentStatusText } from './StatusText';

export const PaymentModal: React.FC = () => {
  const {
    paymentBillId,
    setPaymentBillId,
    shopBills,
    shopPayments,
    addPaymentToBill,
    markBillPickedUp,
    language,
    isSubscriptionExpired,
  } = useApp();

  const bill = shopBills.find((b) => b.bill_id === paymentBillId) || null;
  const billPayments = bill ? shopPayments.filter((p) => p.bill_id === bill.bill_id) : [];
  const mr = language === 'mr';

  const [amountRupees, setAmountRupees] = useState('');
  const [mode, setMode] = useState<PaymentMode>('upi');
  const [note, setNote] = useState('');
  const [markPickedUp, setMarkPickedUp] = useState(true);

  useEffect(() => {
    if (bill) {
      setAmountRupees(bill.balance_paise > 0 ? String(fromPaise(bill.balance_paise)) : '');
      setNote(mr ? 'कपडे नेताना बाकी जमा' : 'Balance collected at pickup');
      setMarkPickedUp(!bill.is_picked_up);
    }
  }, [bill?.bill_id, bill?.balance_paise, bill?.is_picked_up, mr]);

  if (!bill) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const paise = toPaise(amountRupees);
    const ok = addPaymentToBill(bill.bill_id, {
      amount_paise: paise,
      mode,
      note,
      markPickedUp,
    });
    if (ok) {
      setPaymentBillId(null);
    }
  };

  const handleQuickPickupOnly = () => {
    if (markBillPickedUp(bill.bill_id)) {
      setPaymentBillId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[1px] sm:p-4 no-print">
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F1B2D]">
              {mr ? 'पेमेंट जमा व कपडे पिकअप' : 'Collect Payment & Pickup'}
            </h3>
            <p className="text-xs text-[#526071] tabular-nums mt-0.5">
              {bill.bill_number} · {bill.customer_name_snapshot}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPaymentBillId(null)}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Bill Totals Summary */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-[#526071]">{mr ? 'सद्यस्थिती' : 'Status'}</span>
              <PaymentStatusText status={bill.status} lang={language} />
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-center">
              <div>
                <div className="text-[11px] text-[#526071]">{mr ? 'एकूण बिल' : 'Total'}</div>
                <div className="text-sm font-bold text-[#0F1B2D] tabular-nums mt-0.5">
                  {formatINR(bill.grand_total_paise)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#526071]">{mr ? 'जमा' : 'Paid'}</div>
                <div className="text-sm font-bold text-emerald-700 tabular-nums mt-0.5">
                  {formatINR(bill.paid_paise)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#526071]">{mr ? 'बाकी' : 'Balance'}</div>
                <div className="text-sm font-bold text-red-700 tabular-nums mt-0.5">
                  {formatINR(bill.balance_paise)}
                </div>
              </div>
            </div>
          </div>

          {/* Add new payment entry to the SAME existing bill */}
          {bill.status !== 'cancelled' && bill.balance_paise > 0 && !isSubscriptionExpired && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1.5">
                  {mr ? 'आताची जमा रक्कम (₹)' : 'Amount Received Now (₹)'}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  max={fromPaise(bill.balance_paise)}
                  required
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-lg font-bold tabular-nums min-h-[48px] focus:border-[#0B5D6B] focus:outline-none focus:ring-2 focus:ring-[#0B5D6B]/20"
                />
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setAmountRupees(String(fromPaise(bill.balance_paise)))}
                    className="px-3 py-1.5 rounded-lg bg-[#EAF4F5] text-[#0B5D6B] text-xs font-semibold cursor-pointer"
                  >
                    {mr ? 'पूर्ण बाकी' : 'Full Balance'} ({formatINR(bill.balance_paise)})
                  </button>
                  {bill.balance_paise >= 200 && (
                    <button
                      type="button"
                      onClick={() =>
                        setAmountRupees(String(fromPaise(Math.round(bill.balance_paise / 2))))
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      {mr ? 'अर्धी रक्कम' : 'Half'}
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1.5">
                  {mr ? 'पेमेंट पद्धत' : 'Payment Mode'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'cash', icon: Banknote },
                      { id: 'upi', icon: Smartphone },
                      { id: 'other', icon: Wallet },
                    ] as const
                  ).map(({ id, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMode(id)}
                      className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-xs font-semibold min-h-[52px] transition-colors cursor-pointer ${
                        mode === id
                          ? 'border-[#0B5D6B] bg-[#EAF4F5] text-[#0B5D6B]'
                          : 'border-slate-200 text-[#526071] hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{id === 'cash' ? (mr ? 'रोख' : 'Cash') : id === 'upi' ? 'UPI' : mr ? 'इतर' : 'Other'}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                  {mr ? 'टीप (ऐच्छिक)' : 'Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm min-h-[42px] focus:border-[#0B5D6B] focus:outline-none"
                />
              </div>

              {!bill.is_picked_up && (
                <label className="flex items-center gap-2.5 text-sm text-[#0F1B2D] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={markPickedUp}
                    onChange={(e) => setMarkPickedUp(e.target.checked)}
                    className="w-4 h-4 accent-[#0B5D6B] rounded"
                  />
                  <span>
                    {mr ? 'कपडे ग्राहकाने नेले (Pickup पूर्ण)' : 'Mark clothes as picked up'}
                  </span>
                </label>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white font-semibold py-3 text-sm min-h-[48px] cursor-pointer"
              >
                {mr ? 'याच बिलात पेमेंट जमा करा' : 'Record Payment on Same Bill'}
              </button>
            </form>
          )}

          {/* Fully paid but not yet picked up */}
          {bill.status === 'paid' && !bill.is_picked_up && !isSubscriptionExpired && (
            <button
              type="button"
              onClick={handleQuickPickupOnly}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-3 text-sm min-h-[48px] cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{mr ? 'कपडे ग्राहकास दिले (Pickup पूर्ण)' : 'Mark Clothes Picked Up'}</span>
            </button>
          )}

          {/* Existing Payment History on this Bill */}
          <div>
            <h4 className="text-xs font-semibold text-[#526071] mb-2">
              {mr ? 'मागील पेमेंट नोंदी' : 'Payment History'} ({billPayments.length})
            </h4>
            {billPayments.length === 0 ? (
              <p className="text-xs text-[#526071] py-3 border-t border-slate-100">
                {mr ? 'अद्याप कोणतेही पेमेंट जमा नाही.' : 'No payments recorded yet.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {billPayments.map((p) => (
                  <div key={p.payment_id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-medium text-[#0F1B2D]">
                        {paymentModeLabels[p.mode][language]}
                        <span className="text-slate-300 mx-1.5">·</span>
                        <span className="text-[#526071] font-normal">{formatDateTime(p.paid_at, language)}</span>
                      </div>
                      {p.note && <div className="text-[#526071] mt-0.5">{p.note}</div>}
                    </div>
                    <div className="font-bold text-emerald-700 tabular-nums shrink-0">
                      +{formatINR(p.amount_paise)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

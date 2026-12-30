import React from 'react';
import { Printer, Share2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { paymentModeLabels, paymentStatusLabels, serviceLabels } from '../i18n/translations';
import { formatDateTime, formatINR, formatShortDate } from '../utils/money';

export const ReceiptModal: React.FC = () => {
  const {
    receiptBillId,
    setReceiptBillId,
    shopBills,
    shopPayments,
    activeShop,
    language,
    showToast,
  } = useApp();

  const bill = shopBills.find((b) => b.bill_id === receiptBillId) || null;
  if (!bill || !activeShop) return null;

  const billPayments = shopPayments.filter((p) => p.bill_id === bill.bill_id);
  const mr = language === 'mr';

  const handlePrint = () => {
    window.print();
  };

  const handleCopyWhatsAppText = async () => {
    const lines = [
      `*${activeShop.shop_name}*`,
      `${mr ? 'बिल क्र.' : 'Bill No'}: ${bill.bill_number}`,
      `${mr ? 'तारीख' : 'Date'}: ${formatShortDate(bill.bill_date, language)}`,
      `${mr ? 'ग्राहक' : 'Customer'}: ${bill.customer_name_snapshot}`,
      `${mr ? 'सेवा' : 'Service'}: ${serviceLabels[bill.service_type][language]}`,
      `---`,
      ...bill.items.map(
        (it) =>
          `${mr ? it.item_name_mr : it.item_name_en} × ${it.quantity} = ${formatINR(it.line_total_paise)}`
      ),
      `---`,
      `${mr ? 'एकूण' : 'Grand Total'}: ${formatINR(bill.grand_total_paise)}`,
      `${mr ? 'जमा' : 'Paid'}: ${formatINR(bill.paid_paise)}`,
      `${mr ? 'बाकी' : 'Balance'}: ${formatINR(bill.balance_paise)}`,
      `${mr ? 'स्थिती' : 'Status'}: ${paymentStatusLabels[bill.status][language]}`,
      activeShop.receipt_footer,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      showToast(
        mr ? 'पावतीचा मजकूर कॉपी झाला! WhatsApp वर पेस्ट करा.' : 'Receipt text copied for WhatsApp!'
      );
    } catch {
      showToast(mr ? 'कॉपी करता आले नाही.' : 'Could not copy.', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[1px] p-4 print-receipt-modal">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] overflow-y-auto print-only-area">
        {/* Non-print Action Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 no-print">
          <h3 className="text-sm font-bold text-[#0F1B2D]">
            {mr ? 'बिल पावती (Receipt)' : 'Bill Receipt'}
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyWhatsAppText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#0F1B2D] hover:bg-slate-50 min-h-[36px] cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{mr ? 'कॉपी' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B5D6B] text-white text-xs font-semibold hover:bg-[#084752] min-h-[36px] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{mr ? 'प्रिंट / PDF' : 'Print / PDF'}</span>
            </button>
            <button
              type="button"
              onClick={() => setReceiptBillId(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Body */}
        <div className="p-6 text-[#0F1B2D]">
          <div className="text-center border-b border-dashed border-slate-300 pb-4">
            {activeShop.logo_data_url ? (
              <img
                src={activeShop.logo_data_url}
                alt={activeShop.shop_name}
                className="w-14 h-14 mx-auto mb-2 object-contain rounded-lg"
              />
            ) : null}
            <h2 className="text-lg font-bold">{activeShop.shop_name}</h2>
            {activeShop.address && (
              <p className="text-xs text-[#526071] mt-0.5">{activeShop.address}</p>
            )}
            <p className="text-xs text-[#526071] tabular-nums mt-0.5">
              {mr ? 'मो.' : 'Mob.'} {activeShop.mobile}
            </p>
          </div>

          <div className="py-3 border-b border-dashed border-slate-300 text-xs space-y-1.5">
            <div className="flex justify-between gap-2">
              <span className="text-[#526071]">{mr ? 'बिल क्रमांक' : 'Bill No.'}</span>
              <span className="font-mono font-semibold tabular-nums">{bill.bill_number}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#526071]">{mr ? 'तारीख' : 'Date'}</span>
              <span className="tabular-nums">{formatShortDate(bill.bill_date, language)}</span>
            </div>
            {bill.delivery_date && (
              <div className="flex justify-between gap-2">
                <span className="text-[#526071]">{mr ? 'परत तारीख' : 'Delivery'}</span>
                <span className="tabular-nums">{formatShortDate(bill.delivery_date, language)}</span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-[#526071]">{mr ? 'ग्राहक' : 'Customer'}</span>
              <span className="font-medium">
                {bill.customer_name_snapshot}
                {bill.customer_mobile_snapshot ? ` (${bill.customer_mobile_snapshot})` : ''}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#526071]">{mr ? 'सेवा प्रकार' : 'Service'}</span>
              <span className="font-medium">{serviceLabels[bill.service_type][language]}</span>
            </div>
          </div>

          {/* Items Table */}
          <table className="w-full text-xs mt-3 border-b border-dashed border-slate-300">
            <thead>
              <tr className="text-[#526071] border-b border-slate-200">
                <th className="py-1.5 text-left font-medium">{mr ? 'कपडा' : 'Item'}</th>
                <th className="py-1.5 text-center font-medium">{mr ? 'नग' : 'Qty'}</th>
                <th className="py-1.5 text-right font-medium">{mr ? 'दर' : 'Rate'}</th>
                <th className="py-1.5 text-right font-medium">{mr ? 'रक्कम' : 'Amount'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bill.items.map((item) => (
                <tr key={item.line_id}>
                  <td className="py-2 font-medium">
                    {mr ? item.item_name_mr : item.item_name_en}
                    {item.is_rate_overridden && (
                      <span className="text-[10px] text-amber-700 ml-1">*</span>
                    )}
                  </td>
                  <td className="py-2 text-center tabular-nums">{item.quantity}</td>
                  <td className="py-2 text-right tabular-nums">{formatINR(item.unit_rate_paise)}</td>
                  <td className="py-2 text-right font-medium tabular-nums">
                    {formatINR(item.line_total_paise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="py-3 space-y-1.5 text-xs border-b border-dashed border-slate-300">
            <div className="flex justify-between">
              <span className="text-[#526071]">
                {mr ? `उपएकूण (${bill.total_clothes} कपडे)` : `Subtotal (${bill.total_clothes} pcs)`}
              </span>
              <span className="tabular-nums">{formatINR(bill.subtotal_paise)}</span>
            </div>
            {bill.discount_paise > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>{mr ? 'सवलत (Discount)' : 'Discount'}</span>
                <span className="tabular-nums">-{formatINR(bill.discount_paise)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-slate-200">
              <span>{mr ? 'एकूण रक्कम' : 'Grand Total'}</span>
              <span className="tabular-nums">{formatINR(bill.grand_total_paise)}</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-medium">
              <span>{mr ? 'जमा रक्कम' : 'Paid'}</span>
              <span className="tabular-nums">{formatINR(bill.paid_paise)}</span>
            </div>
            <div className="flex justify-between font-bold text-red-700">
              <span>{mr ? 'बाकी रक्कम' : 'Balance Due'}</span>
              <span className="tabular-nums">{formatINR(bill.balance_paise)}</span>
            </div>
            <div className="flex justify-between pt-1">
              <span className="text-[#526071]">{mr ? 'स्थिती' : 'Status'}</span>
              <span className="font-semibold">{paymentStatusLabels[bill.status][language]}</span>
            </div>
          </div>

          {billPayments.length > 0 && (
            <div className="py-3 border-b border-dashed border-slate-300 text-[11px]">
              <div className="font-semibold text-[#526071] mb-1.5">
                {mr ? 'पेमेंट तपशील' : 'Payment Details'}
              </div>
              {billPayments.map((p) => (
                <div key={p.payment_id} className="flex justify-between gap-2 py-0.5 tabular-nums">
                  <span>
                    {paymentModeLabels[p.mode][language]} · {formatDateTime(p.paid_at, language)}
                  </span>
                  <span className="font-medium">{formatINR(p.amount_paise)}</span>
                </div>
              ))}
            </div>
          )}

          {bill.notes && (
            <p className="text-[11px] text-[#526071] mt-3">
              <strong>{mr ? 'टीप:' : 'Note:'}</strong> {bill.notes}
            </p>
          )}
          {bill.status === 'cancelled' && bill.cancel_reason && (
            <p className="text-xs text-red-700 font-semibold mt-3 text-center">
              {mr ? 'रद्द कारण: ' : 'Cancelled: '}
              {bill.cancel_reason}
            </p>
          )}

          <p className="text-center text-xs text-[#526071] mt-5 pt-2">
            {activeShop.receipt_footer}
          </p>
          <p className="text-center text-[10px] text-slate-400 mt-1">
            Indosoft Laundry App · सोपं लॉन्ड्री
          </p>
        </div>
      </div>
    </div>
  );
};

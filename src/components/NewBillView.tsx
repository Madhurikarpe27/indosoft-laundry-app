import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Minus,
  Plus,
  Search,
  Smartphone,
  UserPlus,
  Wallet,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { serviceLabels } from '../i18n/translations';
import type { BillItemSnapshot, PaymentMode, ServiceType } from '../types';
import {
  calculateBillTotals,
  formatINR,
  fromPaise,
  getTodayISO,
  toPaise,
} from '../utils/money';

export const NewBillView: React.FC = () => {
  const {
    shopCustomers,
    shopItems,
    shopBills,
    addCustomer,
    saveBill,
    editingBillId,
    setEditingBillId,
    setActiveTab,
    setReceiptBillId,
    language,
    isSubscriptionExpired,
  } = useApp();

  const mr = language === 'mr';
  const editingBill = useMemo(
    () => (editingBillId ? shopBills.find((b) => b.bill_id === editingBillId) || null : null),
    [editingBillId, shopBills]
  );

  const [billMode, setBillMode] = useState<'customer' | 'quick'>('customer');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerSearch, setCustomerSearch] = useState('');
  const [showQuickAddCust, setShowQuickAddCust] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustMobile, setNewCustMobile] = useState('');

  const [serviceType, setServiceType] = useState<ServiceType>('ironing');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [rateOverrides, setRateOverrides] = useState<Record<string, string>>({});
  const [discountRupees, setDiscountRupees] = useState('');
  const [billDate, setBillDate] = useState(getTodayISO());
  const [deliveryDate, setDeliveryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [notes, setNotes] = useState('');

  // Payment at billing time
  const [paymentOption, setPaymentOption] = useState<'full' | 'partial' | 'none'>('full');
  const [partialRupees, setPartialRupees] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('cash');

  useEffect(() => {
    if (editingBill) {
      setBillMode(editingBill.bill_mode);
      setSelectedCustomerId(editingBill.customer_id || '');
      setServiceType(editingBill.service_type);
      const qMap: Record<string, number> = {};
      const rMap: Record<string, string> = {};
      for (const it of editingBill.items) {
        qMap[it.item_id] = it.quantity;
        if (it.is_rate_overridden) {
          rMap[it.item_id] = String(fromPaise(it.unit_rate_paise));
        }
      }
      setQuantities(qMap);
      setRateOverrides(rMap);
      setDiscountRupees(editingBill.discount_paise > 0 ? String(fromPaise(editingBill.discount_paise)) : '');
      setBillDate(editingBill.bill_date);
      setDeliveryDate(editingBill.delivery_date || '');
      setNotes(editingBill.notes || '');
    } else {
      setBillMode('customer');
      setSelectedCustomerId('');
      setServiceType('ironing');
      setQuantities({});
      setRateOverrides({});
      setDiscountRupees('');
      setBillDate(getTodayISO());
      setNotes('');
      setPaymentOption('full');
      setPartialRupees('');
    }
  }, [editingBill]);

  const activeCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return shopCustomers.filter((c) => {
      if (c.is_archived) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.mobile.includes(q);
    });
  }, [shopCustomers, customerSearch]);

  const activeItems = useMemo(() => shopItems.filter((i) => !i.is_archived), [shopItems]);

  const selectedCustomer = shopCustomers.find((c) => c.customer_id === selectedCustomerId) || null;

  const billItems: BillItemSnapshot[] = useMemo(() => {
    const list: BillItemSnapshot[] = [];
    for (const item of activeItems) {
      const qty = quantities[item.item_id] || 0;
      if (qty <= 0) continue;
      const defaultRatePaise = item.rates_paise[serviceType];
      const overrideStr = rateOverrides[item.item_id];
      const hasOverride = overrideStr !== undefined && overrideStr !== '';
      const unitRatePaise = hasOverride ? toPaise(overrideStr) : defaultRatePaise;
      const isOverridden = hasOverride && unitRatePaise !== defaultRatePaise;
      list.push({
        line_id: `L-${item.item_id}`,
        item_id: item.item_id,
        item_name_mr: item.name_mr,
        item_name_en: item.name_en,
        quantity: qty,
        default_rate_paise: defaultRatePaise,
        unit_rate_paise: unitRatePaise,
        is_rate_overridden: isOverridden,
        line_total_paise: unitRatePaise * qty,
      });
    }
    return list;
  }, [activeItems, quantities, rateOverrides, serviceType]);

  const totalClothes = billItems.reduce((s, i) => s + i.quantity, 0);
  const { subtotalPaise, discountPaise, grandTotalPaise } = calculateBillTotals(
    billItems.map((i) => i.line_total_paise),
    toPaise(discountRupees)
  );

  const upfrontPaidPaise = useMemo(() => {
    if (paymentOption === 'full') return grandTotalPaise;
    if (paymentOption === 'partial') return Math.min(toPaise(partialRupees), grandTotalPaise);
    return 0;
  }, [paymentOption, grandTotalPaise, partialRupees]);

  const changeQty = (itemId: string, delta: number) => {
    setQuantities((prev) => {
      const next = Math.max(0, (prev[itemId] || 0) + delta);
      return { ...prev, [itemId]: next };
    });
  };

  const handleQuickAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) return;
    const created = addCustomer({ name: newCustName, mobile: newCustMobile });
    if (created) {
      setSelectedCustomerId(created.customer_id);
      setNewCustName('');
      setNewCustMobile('');
      setShowQuickAddCust(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (billItems.length === 0) return;

    const customerName =
      billMode === 'quick'
        ? 'झटपट बिल'
        : selectedCustomer?.name || (mr ? 'अनोळखी ग्राहक' : 'Walk-in Customer');
    const customerMobile = billMode === 'quick' ? '' : selectedCustomer?.mobile || '';

    const saved = saveBill({
      editingBillId: editingBill?.bill_id,
      bill_mode: billMode,
      customer_id: billMode === 'quick' ? null : selectedCustomerId || null,
      customer_name_snapshot: customerName,
      customer_mobile_snapshot: customerMobile,
      service_type: serviceType,
      items: billItems,
      discount_paise: discountPaise,
      bill_date: billDate,
      delivery_date: deliveryDate || undefined,
      notes,
      initial_payment: editingBill
        ? undefined
        : upfrontPaidPaise > 0
          ? { amount_paise: upfrontPaidPaise, mode: paymentMode }
          : undefined,
    });

    if (saved) {
      setQuantities({});
      setRateOverrides({});
      setDiscountRupees('');
      setPartialRupees('');
      setNotes('');
      setReceiptBillId(saved.bill_id);
      setActiveTab('history');
    }
  };

  if (isSubscriptionExpired && !editingBill) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-lg mx-auto">
        <h2 className="text-lg font-bold text-[#0F1B2D]">
          {mr ? 'सबस्क्रिप्शन संपले आहे' : 'Subscription Expired'}
        </h2>
        <p className="mt-2 text-sm text-[#526071]">
          {mr
            ? 'तुमची जुनी बिले व ग्राहकांचा डेटा सुरक्षित आहे. नवीन बिल तयार करण्यासाठी कृपया प्लॅन नूतनीकरण करा.'
            : 'All your past bills and customer data are safe. Please renew your plan to create new bills.'}
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('subscription')}
          className="mt-5 rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white px-6 py-3 text-sm font-semibold min-h-[46px] cursor-pointer"
        >
          {mr ? 'प्लॅन नूतनीकरण करा' : 'Go to Subscription'}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F1B2D]">
            {editingBill
              ? mr
                ? `बिल संपादित करा: ${editingBill.bill_number}`
                : `Edit Bill: ${editingBill.bill_number}`
              : mr
                ? 'नवीन बिल तयार करा'
                : 'Create New Bill'}
          </h1>
          <p className="text-xs text-[#526071] mt-0.5">
            {mr
              ? 'बिलात जोडलेले दर सुरक्षित लॉक होतात; नंतर दर बदलले तरी जुने बिल बदलत नाही.'
              : 'Rates are snapshotted inside this bill so future rate updates never alter old bills.'}
          </p>
        </div>
        {editingBill && (
          <button
            type="button"
            onClick={() => {
              setEditingBillId(null);
              setActiveTab('history');
            }}
            className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
          >
            {mr ? 'संपादन रद्द करा' : 'Cancel Editing'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Mode, Customer, Service, Items */}
        <div className="lg:col-span-7 space-y-5">
          {/* Bill Mode Toggle */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setBillMode('customer')}
                className={`py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors min-h-[44px] cursor-pointer ${
                  billMode === 'customer'
                    ? 'bg-white text-[#0B5D6B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mr ? 'ग्राहक बिल' : 'Customer Bill'}
              </button>
              <button
                type="button"
                onClick={() => setBillMode('quick')}
                className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-lg text-sm font-semibold transition-colors min-h-[44px] cursor-pointer ${
                  billMode === 'quick'
                    ? 'bg-white text-[#0B5D6B] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className="w-4 h-4" />
                {mr ? 'झटपट बिल' : 'Quick Bill'}
              </button>
            </div>

            {billMode === 'quick' ? (
              <p className="text-xs text-[#526071] bg-[#EAF4F5]/60 rounded-xl px-3.5 py-2.5">
                {mr
                  ? 'नावाशिवाय किंवा मोबाईल नंबरशिवाय थेट काउंटर बिल बनवा (customer_id = null).'
                  : 'Create an instant counter bill without entering customer details (customer_id = null).'}
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#0F1B2D]">
                    {mr ? 'ग्राहक निवडा' : 'Select Customer'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowQuickAddCust((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5D6B] hover:underline cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{mr ? '+ नवीन ग्राहक' : '+ New Customer'}</span>
                  </button>
                </div>

                {showQuickAddCust && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newCustName}
                        onChange={(e) => setNewCustName(e.target.value)}
                        placeholder={mr ? 'ग्राहकाचे नाव *' : 'Customer Name *'}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm min-h-[40px]"
                      />
                      <input
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={newCustMobile}
                        onChange={(e) => setNewCustMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder={mr ? 'मोबाईल नंबर' : 'Mobile Number'}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums min-h-[40px]"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowQuickAddCust(false)}
                        className="px-3 py-1.5 text-xs text-slate-600 cursor-pointer"
                      >
                        {mr ? 'रद्द' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        onClick={handleQuickAddCustomer}
                        className="px-3.5 py-1.5 rounded-lg bg-[#0B5D6B] text-white text-xs font-semibold cursor-pointer"
                      >
                        {mr ? 'जोडा व निवडा' : 'Add & Select'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder={mr ? 'नाव किंवा मोबाईलने शोधा...' : 'Search by name or mobile...'}
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm min-h-[42px] focus:border-[#0B5D6B] focus:outline-none"
                  />
                </div>

                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm min-h-[44px] focus:border-[#0B5D6B] focus:outline-none"
                >
                  <option value="">
                    {mr ? '-- ग्राहक निवडा (ऐच्छिक) --' : '-- Choose customer (optional) --'}
                  </option>
                  {activeCustomers.map((c) => (
                    <option key={c.customer_id} value={c.customer_id}>
                      {c.name} {c.mobile ? `(${c.mobile})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Service Type Selector */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-xs font-semibold text-[#0F1B2D] mb-2">
                {mr ? 'सेवा निवडा' : 'Service Type'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['ironing', 'washing', 'both'] as ServiceType[]).map((svc) => (
                  <button
                    key={svc}
                    type="button"
                    onClick={() => {
                      setServiceType(svc);
                      setRateOverrides({});
                    }}
                    className={`py-2.5 px-2 rounded-xl border text-xs sm:text-sm font-semibold min-h-[48px] transition-colors cursor-pointer ${
                      serviceType === svc
                        ? 'border-[#0B5D6B] bg-[#0B5D6B] text-white'
                        : 'border-slate-200 bg-white text-[#0F1B2D] hover:bg-slate-50'
                    }`}
                  >
                    {svc === 'both' ? (mr ? 'दोन्ही' : 'Both') : serviceLabels[svc][language]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Item Selector Grid */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <h2 className="text-sm font-bold text-[#0F1B2D] mb-3">
              {mr ? 'कपडे निवडा व नग टाका' : 'Select Clothes & Quantity'}
            </h2>
            <div className="divide-y divide-slate-100">
              {activeItems.map((item) => {
                const qty = quantities[item.item_id] || 0;
                const defaultRatePaise = item.rates_paise[serviceType];
                const overrideVal = rateOverrides[item.item_id];
                const effectiveRatePaise =
                  overrideVal !== undefined && overrideVal !== ''
                    ? toPaise(overrideVal)
                    : defaultRatePaise;

                return (
                  <div
                    key={item.item_id}
                    className={`py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 ${
                      qty > 0 ? 'bg-[#EAF4F5]/40 -mx-2 px-2 rounded-xl' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[#0F1B2D]">
                        {mr ? item.name_mr : item.name_en}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-[#526071]">
                        <span className="tabular-nums">
                          {mr ? 'दर:' : 'Rate:'} {formatINR(defaultRatePaise)}
                        </span>
                        {qty > 0 && (
                          <>
                            <span className="text-slate-300">·</span>
                            <label className="inline-flex items-center gap-1">
                              <span className="text-[11px]">{mr ? 'बदल ₹' : 'Override ₹'}</span>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                placeholder={String(fromPaise(defaultRatePaise))}
                                value={overrideVal ?? ''}
                                onChange={(e) =>
                                  setRateOverrides((prev) => ({
                                    ...prev,
                                    [item.item_id]: e.target.value,
                                  }))
                                }
                                className="w-16 rounded-md border border-slate-300 bg-white px-1.5 py-0.5 text-xs font-semibold tabular-nums text-[#0F1B2D]"
                              />
                            </label>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {qty > 0 && (
                        <div className="text-right text-xs font-bold text-[#0B5D6B] tabular-nums w-14">
                          {formatINR(effectiveRatePaise * qty)}
                        </div>
                      )}
                      <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white">
                        <button
                          type="button"
                          onClick={() => changeQty(item.item_id, -1)}
                          className="w-10 h-10 flex items-center justify-center text-slate-600 hover:bg-slate-50 rounded-l-xl cursor-pointer"
                          aria-label="Decrease"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-9 text-center text-sm font-bold tabular-nums text-[#0F1B2D]">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => changeQty(item.item_id, 1)}
                          className="w-10 h-10 flex items-center justify-center text-[#0B5D6B] hover:bg-[#EAF4F5] rounded-r-xl cursor-pointer"
                          aria-label="Increase"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Summary, Dates, Payment & Save */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-20">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#0F1B2D]">
              {mr ? 'बिलाचा सारांश' : 'Bill Summary'}
            </h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[#526071] mb-1">{mr ? 'बिल तारीख' : 'Bill Date'}</label>
                <input
                  type="date"
                  value={billDate}
                  onChange={(e) => setBillDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums min-h-[40px]"
                />
              </div>
              <div>
                <label className="block text-[#526071] mb-1">
                  {mr ? 'परत तारीख (ऐच्छिक)' : 'Delivery Date'}
                </label>
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 tabular-nums min-h-[40px]"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 text-sm">
              <div className="flex justify-between text-[#526071]">
                <span>{mr ? 'एकूण कपडे' : 'Total Clothes'}</span>
                <span className="font-semibold tabular-nums text-[#0F1B2D]">
                  {totalClothes} {mr ? 'नग' : 'pcs'}
                </span>
              </div>
              <div className="flex justify-between text-[#526071]">
                <span>{mr ? 'उपएकूण (Subtotal)' : 'Subtotal'}</span>
                <span className="tabular-nums text-[#0F1B2D]">{formatINR(subtotalPaise)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#526071]">{mr ? 'सवलत (₹)' : 'Discount (₹)'}</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  max={fromPaise(subtotalPaise)}
                  value={discountRupees}
                  onChange={(e) => setDiscountRupees(e.target.value)}
                  placeholder="0"
                  className="w-24 text-right rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm tabular-nums"
                />
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-slate-200">
                <span className="text-base font-bold text-[#0F1B2D]">
                  {mr ? 'एकूण रक्कम' : 'Grand Total'}
                </span>
                <span className="text-2xl font-bold text-[#0B5D6B] tabular-nums">
                  {formatINR(grandTotalPaise)}
                </span>
              </div>
            </div>

            {/* Upfront Payment Section (for new bills) */}
            {!editingBill && (
              <div className="pt-3 border-t border-slate-100 space-y-3">
                <label className="block text-xs font-semibold text-[#0F1B2D]">
                  {mr ? 'सध्याचे पेमेंट' : 'Payment Now'}
                </label>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setPaymentOption('full')}
                    className={`py-2 rounded-lg min-h-[38px] cursor-pointer ${
                      paymentOption === 'full' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {mr ? 'पूर्ण जमा' : 'Full Paid'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentOption('partial')}
                    className={`py-2 rounded-lg min-h-[38px] cursor-pointer ${
                      paymentOption === 'partial' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {mr ? 'अंशतः' : 'Partial'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentOption('none')}
                    className={`py-2 rounded-lg min-h-[38px] cursor-pointer ${
                      paymentOption === 'none' ? 'bg-white text-red-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {mr ? 'बाकी (₹0)' : 'Pay Later'}
                  </button>
                </div>

                {paymentOption === 'partial' && (
                  <input
                    type="number"
                    min="1"
                    max={fromPaise(grandTotalPaise)}
                    step="1"
                    value={partialRupees}
                    onChange={(e) => setPartialRupees(e.target.value)}
                    placeholder={mr ? 'जमा रक्कम टाका (₹)' : 'Enter advance amount (₹)'}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold tabular-nums min-h-[44px]"
                  />
                )}

                {paymentOption !== 'none' && (
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'cash', icon: Banknote, label: mr ? 'रोख' : 'Cash' },
                        { id: 'upi', icon: Smartphone, label: 'UPI' },
                        { id: 'other', icon: Wallet, label: mr ? 'इतर' : 'Other' },
                      ] as const
                    ).map(({ id, icon: Icon, label }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setPaymentMode(id)}
                        className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold min-h-[40px] cursor-pointer ${
                          paymentMode === id
                            ? 'border-[#0B5D6B] bg-[#EAF4F5] text-[#0B5D6B]'
                            : 'border-slate-200 text-[#526071]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex justify-between text-xs pt-1 text-[#526071] tabular-nums">
                  <span>
                    {mr ? 'जमा: ' : 'Paid: '}
                    <strong className="text-emerald-700">{formatINR(upfrontPaidPaise)}</strong>
                  </span>
                  <span>
                    {mr ? 'बाकी: ' : 'Balance: '}
                    <strong className="text-red-700">
                      {formatINR(Math.max(0, grandTotalPaise - upfrontPaidPaise))}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            <div>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={mr ? 'टीप (ऐच्छिक, उदा. कडक इस्त्री)' : 'Note (optional, e.g. crisp fold)'}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs min-h-[40px]"
              />
            </div>

            <button
              type="submit"
              disabled={billItems.length === 0}
              className="w-full rounded-xl bg-[#0B5D6B] hover:bg-[#084752] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold py-3.5 text-sm min-h-[52px] transition-colors cursor-pointer"
            >
              {editingBill
                ? mr
                  ? 'बदल सेव्ह करा'
                  : 'Update Bill'
                : mr
                  ? `बिल सेव्ह करा (${formatINR(grandTotalPaise)})`
                  : `Save Bill (${formatINR(grandTotalPaise)})`}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};

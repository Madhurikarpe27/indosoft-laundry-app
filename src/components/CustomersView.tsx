import React, { useMemo, useState } from 'react';
import {
  Archive,
  Banknote,
  Pencil,
  Phone,
  Printer,
  RotateCcw,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Customer } from '../types';
import { formatINR, formatShortDate } from '../utils/money';
import { PaymentStatusText } from './StatusText';

export const CustomersView: React.FC = () => {
  const {
    shopCustomers,
    shopBills,
    addCustomer,
    updateCustomer,
    toggleArchiveCustomer,
    setPaymentBillId,
    setReceiptBillId,
    language,
    isSubscriptionExpired,
  } = useApp();

  const mr = language === 'mr';
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shopCustomers.filter((c) => {
      if (showArchived ? !c.is_archived : c.is_archived) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.mobile.includes(q);
    });
  }, [shopCustomers, search, showArchived]);

  const customerStats = useMemo(() => {
    const map: Record<string, { billCount: number; pendingPaise: number; billedPaise: number }> = {};
    for (const b of shopBills) {
      if (!b.customer_id || b.status === 'cancelled') continue;
      if (!map[b.customer_id]) map[b.customer_id] = { billCount: 0, pendingPaise: 0, billedPaise: 0 };
      map[b.customer_id].billCount += 1;
      map[b.customer_id].pendingPaise += b.balance_paise;
      map[b.customer_id].billedPaise += b.grand_total_paise;
    }
    return map;
  }, [shopBills]);

  const selectedCustomer = shopCustomers.find((c) => c.customer_id === selectedId) || null;
  const selectedBills = selectedCustomer
    ? shopBills.filter((b) => b.customer_id === selectedCustomer.customer_id)
    : [];

  const openAddForm = () => {
    setEditingCustomer(null);
    setName('');
    setMobile('');
    setAddress('');
    setNotes('');
    setFormOpen(true);
  };

  const openEditForm = (cust: Customer) => {
    setEditingCustomer(cust);
    setName(cust.name);
    setMobile(cust.mobile);
    setAddress(cust.address || '');
    setNotes(cust.notes || '');
    setFormOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingCustomer) {
      updateCustomer(editingCustomer.customer_id, { name, mobile, address, notes });
    } else {
      addCustomer({ name, mobile, address, notes });
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F1B2D]">
            {mr ? 'ग्राहक व्यवस्थापन' : 'Customer Management'}
          </h1>
          <p className="text-xs text-[#526071] mt-0.5">
            {mr
              ? 'ग्राहकावर क्लिक करून त्यांची जुनी बिले व एकूण बाकी पहा.'
              : 'Click a customer to view their past bills and total pending balance.'}
          </p>
        </div>

        <button
          type="button"
          disabled={isSubscriptionExpired}
          onClick={openAddForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] hover:bg-[#084752] disabled:opacity-50 text-white font-semibold px-4 py-2.5 text-sm min-h-[44px] cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>{mr ? '+ नवीन ग्राहक' : '+ Add Customer'}</span>
        </button>
      </div>

      {/* Search & Archive toggle */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={mr ? 'नाव किंवा मोबाईल नंबरने शोधा...' : 'Search by name or mobile...'}
            className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm min-h-[44px] focus:border-[#0B5D6B] focus:outline-none"
          />
        </div>
        <div className="inline-flex rounded-xl bg-slate-200/80 p-1 text-xs font-semibold shrink-0">
          <button
            type="button"
            onClick={() => setShowArchived(false)}
            className={`px-3.5 py-2 rounded-lg cursor-pointer ${
              !showArchived ? 'bg-white text-[#0F1B2D] shadow-xs' : 'text-slate-600'
            }`}
          >
            {mr ? 'सक्रिय' : 'Active'}
          </button>
          <button
            type="button"
            onClick={() => setShowArchived(true)}
            className={`px-3.5 py-2 rounded-lg cursor-pointer ${
              showArchived ? 'bg-white text-[#0F1B2D] shadow-xs' : 'text-slate-600'
            }`}
          >
            {mr ? 'संग्रहित (Archive)' : 'Archived'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Customer List */}
        <div className={`${selectedCustomer ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-2xl border border-slate-200 overflow-hidden`}>
          {filteredCustomers.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#526071]">
              {mr ? 'कोणताही ग्राहक सापडला नाही.' : 'No customers found.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredCustomers.map((cust) => {
                const stats = customerStats[cust.customer_id] || {
                  billCount: 0,
                  pendingPaise: 0,
                  billedPaise: 0,
                };
                const isSelected = selectedId === cust.customer_id;
                return (
                  <div
                    key={cust.customer_id}
                    onClick={() => setSelectedId(cust.customer_id)}
                    className={`px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#EAF4F5]/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#0F1B2D] truncate">
                        {cust.name}
                      </div>
                      <div className="text-xs text-[#526071] flex flex-wrap items-center gap-x-2 mt-0.5 tabular-nums">
                        {cust.mobile && <span>{cust.mobile}</span>}
                        {cust.mobile && <span className="text-slate-300">·</span>}
                        <span>
                          {stats.billCount} {mr ? 'बिले' : 'bills'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        {stats.pendingPaise > 0 ? (
                          <div className="text-sm font-bold text-red-700 tabular-nums">
                            {mr ? 'बाकी ' : 'Due '}
                            {formatINR(stats.pendingPaise)}
                          </div>
                        ) : (
                          <div className="text-xs font-medium text-emerald-700">
                            {mr ? 'बाकी नाही' : 'Clear'}
                          </div>
                        )}
                      </div>
                      {!isSubscriptionExpired && (
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => openEditForm(cust)}
                            className="p-2 rounded-lg text-slate-400 hover:text-[#0B5D6B] hover:bg-slate-100 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                            aria-label="Edit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleArchiveCustomer(cust.customer_id)}
                            className="p-2 rounded-lg text-slate-400 hover:text-amber-700 hover:bg-amber-50 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                            aria-label={cust.is_archived ? 'Restore' : 'Archive'}
                          >
                            {cust.is_archived ? (
                              <RotateCcw className="w-4 h-4" />
                            ) : (
                              <Archive className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Customer Detail & Past Bills Panel */}
        {selectedCustomer && (
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0F1B2D]">{selectedCustomer.name}</h2>
                {selectedCustomer.mobile && (
                  <p className="text-xs text-[#526071] inline-flex items-center gap-1 mt-0.5 tabular-nums">
                    <Phone className="w-3 h-3" />
                    {selectedCustomer.mobile}
                  </p>
                )}
                {selectedCustomer.address && (
                  <p className="text-xs text-[#526071] mt-1">{selectedCustomer.address}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 min-h-[36px] min-w-[36px] flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 divide-x divide-slate-100 border-b border-slate-100 bg-slate-50/70">
              <div className="p-4 text-center">
                <div className="text-[11px] text-[#526071]">{mr ? 'एकूण व्यापार' : 'Total Billed'}</div>
                <div className="text-lg font-bold text-[#0F1B2D] tabular-nums mt-0.5">
                  {formatINR(customerStats[selectedCustomer.customer_id]?.billedPaise || 0)}
                </div>
              </div>
              <div className="p-4 text-center">
                <div className="text-[11px] text-[#526071]">{mr ? 'एकूण बाकी' : 'Total Pending'}</div>
                <div className="text-lg font-bold text-red-700 tabular-nums mt-0.5">
                  {formatINR(customerStats[selectedCustomer.customer_id]?.pendingPaise || 0)}
                </div>
              </div>
            </div>

            <div className="p-4">
              <h3 className="text-xs font-semibold text-[#526071] mb-2">
                {mr ? 'मागील बिले' : 'Past Bills'} ({selectedBills.length})
              </h3>
              {selectedBills.length === 0 ? (
                <p className="text-xs text-[#526071] py-4 text-center">
                  {mr ? 'अद्याप एकही बिल नाही.' : 'No bills for this customer yet.'}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {selectedBills.map((bill) => (
                    <div key={bill.bill_id} className="py-3 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-mono font-semibold text-[#0F1B2D] tabular-nums">
                          {bill.bill_number}
                        </div>
                        <div className="text-[11px] text-[#526071] flex items-center gap-1.5 mt-0.5">
                          <span className="tabular-nums">{formatShortDate(bill.bill_date, language)}</span>
                          <span className="text-slate-300">·</span>
                          <PaymentStatusText status={bill.status} lang={language} />
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right tabular-nums">
                          <div className="text-xs font-bold text-[#0F1B2D]">
                            {formatINR(bill.grand_total_paise)}
                          </div>
                          {bill.balance_paise > 0 && bill.status !== 'cancelled' && (
                            <div className="text-[11px] text-red-700 font-medium">
                              {mr ? 'बाकी ' : 'Due '}
                              {formatINR(bill.balance_paise)}
                            </div>
                          )}
                        </div>
                        {bill.status !== 'cancelled' && bill.balance_paise > 0 && (
                          <button
                            type="button"
                            onClick={() => setPaymentBillId(bill.bill_id)}
                            className="p-2 rounded-lg bg-[#EAF4F5] text-[#0B5D6B] hover:bg-[#d8ecef] cursor-pointer"
                            aria-label="Collect"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setReceiptBillId(bill.bill_id)}
                          className="p-2 rounded-lg border border-slate-200 text-[#526071] hover:bg-slate-50 cursor-pointer"
                          aria-label="Receipt"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Customer Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F1B2D]">
                {editingCustomer
                  ? mr
                    ? 'ग्राहक माहिती बदला'
                    : 'Edit Customer'
                  : mr
                    ? 'नवीन ग्राहक जोडा'
                    : 'Add New Customer'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                {mr ? 'पूर्ण नाव *' : 'Full Name *'}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={mr ? 'उदा. सुरेश पाटील' : 'e.g. Suresh Patil'}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                {mr ? 'मोबाईल नंबर' : 'Mobile Number'}
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                placeholder="98XXXXXXXX"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                {mr ? 'पत्ता (ऐच्छिक)' : 'Address (Optional)'}
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                {mr ? 'टीप (ऐच्छिक)' : 'Notes (Optional)'}
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={mr ? 'उदा. कडक इस्त्री हवी' : 'e.g. Prefers crisp fold'}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-[#526071] cursor-pointer"
              >
                {mr ? 'रद्द करा' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white text-sm font-semibold min-h-[44px] cursor-pointer"
              >
                {mr ? 'सेव्ह करा' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

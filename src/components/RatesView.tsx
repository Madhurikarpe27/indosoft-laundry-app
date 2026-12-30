import React, { useState } from 'react';
import { History, Pencil, Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { serviceShortLabels } from '../i18n/translations';
import type { ItemRate } from '../types';
import { formatINR, formatShortDate, fromPaise, getTodayISO, toPaise } from '../utils/money';

export const RatesView: React.FC = () => {
  const {
    shopItems,
    shopRateHistory,
    addItem,
    updateItemRates,
    language,
    isSubscriptionExpired,
  } = useApp();

  const mr = language === 'mr';
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ItemRate | null>(null);

  const [nameMr, setNameMr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [ironRate, setIronRate] = useState('');
  const [washRate, setWashRate] = useState('');
  const [bothRate, setBothRate] = useState('');
  const [effectiveDate, setEffectiveDate] = useState(getTodayISO());
  const [note, setNote] = useState('');

  const openAdd = () => {
    setEditingItem(null);
    setNameMr('');
    setNameEn('');
    setIronRate('10');
    setWashRate('20');
    setBothRate('28');
    setEffectiveDate(getTodayISO());
    setNote('');
    setModalOpen(true);
  };

  const openEdit = (item: ItemRate) => {
    setEditingItem(item);
    setNameMr(item.name_mr);
    setNameEn(item.name_en);
    setIronRate(String(fromPaise(item.rates_paise.ironing)));
    setWashRate(String(fromPaise(item.rates_paise.washing)));
    setBothRate(String(fromPaise(item.rates_paise.both)));
    setEffectiveDate(getTodayISO());
    setNote('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameMr.trim()) return;
    const rates_paise = {
      ironing: toPaise(ironRate),
      washing: toPaise(washRate),
      both: toPaise(bothRate),
    };
    if (editingItem) {
      updateItemRates(editingItem.item_id, {
        name_mr: nameMr,
        name_en: nameEn || nameMr,
        rates_paise,
        effective_date: effectiveDate,
        note,
      });
    } else {
      addItem({
        name_mr: nameMr,
        name_en: nameEn || nameMr,
        rates_paise,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F1B2D]">
            {mr ? 'आयटम व दर मास्टर' : 'Item & Rate Master'}
          </h1>
          <p className="text-xs text-[#526071] mt-0.5">
            {mr
              ? 'दर बदलल्यास फक्त नवीन बिलांना लागू होईल; जुनी बिले जशीच्या तशी सुरक्षित राहतील.'
              : 'Rate updates apply only to new bills; old bill rates stay permanently locked.'}
          </p>
        </div>

        <button
          type="button"
          disabled={isSubscriptionExpired}
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B5D6B] hover:bg-[#084752] disabled:opacity-50 text-white font-semibold px-4 py-2.5 text-sm min-h-[44px] cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{mr ? '+ नवीन कपडा जोडा' : '+ Add Item'}</span>
        </button>
      </div>

      {/* Rate Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm min-w-[520px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-[#526071]">
              <th className="text-left px-5 py-3">{mr ? 'कपड्याचे नाव' : 'Item Name'}</th>
              <th className="text-right px-4 py-3">{mr ? 'इस्त्री' : 'Ironing'}</th>
              <th className="text-right px-4 py-3">{mr ? 'धुलाई' : 'Washing'}</th>
              <th className="text-right px-4 py-3">{mr ? 'दोन्ही' : 'Both'}</th>
              <th className="text-right px-5 py-3">{mr ? 'कृती' : 'Action'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {shopItems.map((item) => (
              <tr key={item.item_id} className="hover:bg-slate-50/60">
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-[#0F1B2D]">
                    {mr ? item.name_mr : item.name_en}
                  </div>
                  <div className="text-[11px] text-[#526071]">
                    {mr ? item.name_en : item.name_mr}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[#0F1B2D]">
                  {formatINR(item.rates_paise.ironing)}
                </td>
                <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[#0F1B2D]">
                  {formatINR(item.rates_paise.washing)}
                </td>
                <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-[#0B5D6B]">
                  {formatINR(item.rates_paise.both)}
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    disabled={isSubscriptionExpired}
                    onClick={() => openEdit(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#0F1B2D] hover:bg-slate-50 disabled:opacity-50 min-h-[34px] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{mr ? 'दर बदला' : 'Edit'}</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Rate Change History */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <History className="w-4 h-4 text-[#0B5D6B]" />
          <h2 className="text-sm font-bold text-[#0F1B2D]">
            {mr ? 'दर बदलाचा इतिहास (Effective Date सह)' : 'Rate Change History'}
          </h2>
        </div>
        {shopRateHistory.length === 0 ? (
          <p className="p-6 text-xs text-[#526071] text-center">
            {mr ? 'अद्याप दर बदलाची नोंद नाही.' : 'No rate changes recorded yet.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {shopRateHistory.map((rh) => (
              <div
                key={rh.history_id}
                className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#0F1B2D]">
                    {mr ? rh.item_name_mr : rh.item_name_en}
                  </span>
                  <span className="text-slate-300 mx-1.5">·</span>
                  <span className="text-[#526071]">{serviceShortLabels[rh.service][language]}</span>
                  {rh.note && (
                    <>
                      <span className="text-slate-300 mx-1.5">·</span>
                      <span className="text-[#526071]">{rh.note}</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2 tabular-nums shrink-0">
                  <span className="line-through text-slate-400">{formatINR(rh.old_rate_paise)}</span>
                  <span className="text-slate-400">→</span>
                  <span className="font-bold text-[#0B5D6B]">{formatINR(rh.new_rate_paise)}</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-[#526071]">{formatShortDate(rh.effective_date, language)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F1B2D]">
                {editingItem
                  ? mr
                    ? 'दर अपडेट करा'
                    : 'Update Rates'
                  : mr
                    ? 'नवीन कपडा जोडा'
                    : 'Add New Item'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                  {mr ? 'मराठी नाव *' : 'Marathi Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={nameMr}
                  onChange={(e) => setNameMr(e.target.value)}
                  placeholder="उदा. जॅकेट"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                  {mr ? 'इंग्रजी नाव' : 'English Name'}
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Jacket"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm min-h-[42px]"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                  {mr ? 'इस्त्री ₹' : 'Ironing ₹'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={ironRate}
                  onChange={(e) => setIronRate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                  {mr ? 'धुलाई ₹' : 'Washing ₹'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={washRate}
                  onChange={(e) => setWashRate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                  {mr ? 'दोन्ही ₹' : 'Both ₹'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={bothRate}
                  onChange={(e) => setBothRate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums min-h-[42px]"
                />
              </div>
            </div>
            {editingItem && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                    {mr ? 'लागू तारीख' : 'Effective Date'}
                  </label>
                  <input
                    type="date"
                    value={effectiveDate}
                    onChange={(e) => setEffectiveDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm tabular-nums min-h-[42px]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                    {mr ? 'कारण (ऐच्छिक)' : 'Note (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={mr ? 'उदा. सण दरवाढ' : 'Reason'}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm min-h-[42px]"
                  />
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-[#526071] cursor-pointer"
              >
                {mr ? 'रद्द करा' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0B5D6B] text-white text-sm font-semibold min-h-[44px] cursor-pointer"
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

import React, { useEffect, useState } from 'react';
import { ImagePlus, Save, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Language } from '../types';
import { PWAInstallButton } from './PWAControls';

export const SettingsView: React.FC = () => {
  const { activeShop, updateShopSettings, language } = useApp();
  const mr = language === 'mr';

  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [billPrefix, setBillPrefix] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('');
  const [lang, setLang] = useState<Language>(language);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (activeShop) {
      setShopName(activeShop.shop_name);
      setOwnerName(activeShop.owner_name);
      setMobile(activeShop.mobile);
      setEmail(activeShop.email || '');
      setAddress(activeShop.address || '');
      setBillPrefix(activeShop.bill_prefix);
      setReceiptFooter(activeShop.receipt_footer);
      setLang(activeShop.language);
      setLogoDataUrl(activeShop.logo_data_url);
    }
  }, [activeShop]);

  if (!activeShop) return null;

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateShopSettings({
      shop_name: shopName.trim(),
      owner_name: ownerName.trim(),
      mobile: mobile.replace(/\D/g, '').slice(0, 10),
      email: email.trim(),
      address: address.trim(),
      bill_prefix: billPrefix,
      receipt_footer: receiptFooter.trim(),
      language: lang,
      logo_data_url: logoDataUrl,
    });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F1B2D]">
          {mr ? 'दुकान सेटिंग्ज' : 'Shop Settings'}
        </h1>
        <p className="text-xs text-[#526071] mt-0.5 tabular-nums">
          Shop ID: <strong>{activeShop.shop_id}</strong>
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
      >
        {/* Logo Upload */}
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          <div className="w-16 h-16 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
            {logoDataUrl ? (
              <img src={logoDataUrl} alt="Shop Logo" className="w-full h-full object-contain" />
            ) : (
              <span className="text-lg font-bold text-[#0B5D6B]">
                {(shopName || 'SL').slice(0, 2).toUpperCase()}
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#0F1B2D]">
              {mr ? 'दुकानाचा लोगो (पावतीवर दिसेल)' : 'Shop Logo (shown on receipt)'}
            </div>
            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#0F1B2D] hover:bg-slate-50 cursor-pointer">
                <ImagePlus className="w-3.5 h-3.5" />
                <span>{mr ? 'लोगो निवडा' : 'Upload Logo'}</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
              {logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setLogoDataUrl(undefined)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{mr ? 'काढा' : 'Remove'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
              {mr ? 'दुकानाचे नाव *' : 'Shop Name *'}
            </label>
            <input
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
              {mr ? 'मालकाचे नाव *' : 'Owner Name *'}
            </label>
            <input
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
              {mr ? 'संपर्क मोबाईल *' : 'Contact Number *'}
            </label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
              {mr ? 'बिल नंबर प्रीफिक्स' : 'Bill Prefix'}
            </label>
            <input
              type="text"
              maxLength={5}
              value={billPrefix}
              onChange={(e) => setBillPrefix(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono uppercase min-h-[44px]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
            {mr ? 'दुकानाचा पत्ता' : 'Shop Address'}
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
            {mr ? 'ईमेल (ऐच्छिक)' : 'Email (Optional)'}
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
            {mr ? 'पावतीवरील संदेश (Footer)' : 'Receipt Footer Message'}
          </label>
          <input
            type="text"
            value={receiptFooter}
            onChange={(e) => setReceiptFooter(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm min-h-[44px]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#0F1B2D] mb-1.5">
            {mr ? 'अ‍ॅपची भाषा (Language)' : 'App Language'}
          </label>
          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setLang('mr')}
              className={`px-4 py-2 rounded-lg cursor-pointer ${
                lang === 'mr' ? 'bg-white text-[#0B5D6B] shadow-xs' : 'text-slate-600'
              }`}
            >
              मराठी (डिफॉल्ट)
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-4 py-2 rounded-lg cursor-pointer ${
                lang === 'en' ? 'bg-white text-[#0B5D6B] shadow-xs' : 'text-slate-600'
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white px-6 py-3 text-sm font-semibold min-h-[46px] cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{mr ? 'सेटिंग्ज सेव्ह करा' : 'Save Settings'}</span>
          </button>
          <div className="w-full sm:w-auto">
            <PWAInstallButton lang={language} compact />
          </div>
        </div>
      </form>
    </div>
  );
};

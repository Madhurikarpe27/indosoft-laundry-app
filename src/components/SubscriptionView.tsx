import React, { useState } from 'react';
import { CheckCircle2, LifeBuoy, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR, formatShortDate } from '../utils/money';

export const SubscriptionView: React.FC = () => {
  const {
    db,
    activeShop,
    daysLeftInPlan,
    isSubscriptionExpired,
    renewSubscription,
    shopSubPayments,
    shopTickets,
    createSupportTicket,
    language,
  } = useApp();

  const mr = language === 'mr';
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [processingPlan, setProcessingPlan] = useState<'monthly' | 'yearly' | null>(null);

  if (!activeShop) return null;

  const handleRenew = (planId: 'monthly' | 'yearly') => {
    setProcessingPlan(planId);
    // Mock webhook payment verification delay
    window.setTimeout(() => {
      renewSubscription(planId);
      setProcessingPlan(null);
    }, 650);
  };

  const handleTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    if (createSupportTicket(subject, message)) {
      setSubject('');
      setMessage('');
    }
  };

  const { trial_days, monthly_price_paise, yearly_price_paise } = db.plan_config;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#0F1B2D]">
          {mr ? 'सबस्क्रिप्शन व प्लॅन्स' : 'Subscription & Plans'}
        </h1>
        <p className="text-xs text-[#526071] mt-0.5">
          {mr
            ? 'प्लॅन संपला तरी तुमचा डेटा कधीही डिलीट होत नाही.'
            : 'Your shop records are never deleted, even if a plan expires.'}
        </p>
      </div>

      {/* Current Plan Status Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-[#526071]">{mr ? 'सध्याचा प्लॅन' : 'Current Plan'}</div>
          <div className="text-xl font-bold text-[#0F1B2D] mt-1">
            {activeShop.plan_id === 'trial'
              ? mr
                ? `मोफत ट्रायल (${trial_days} दिवस)`
                : `Free Trial (${trial_days} days)`
              : activeShop.plan_id === 'monthly'
                ? mr
                  ? 'मासिक प्लॅन'
                  : 'Monthly Plan'
                : mr
                  ? 'वार्षिक प्लॅन'
                  : 'Yearly Plan'}
          </div>
          <p className="text-xs text-[#526071] mt-1 tabular-nums">
            {mr ? 'अंतिम तारीख: ' : 'Expires on: '}
            <strong className="text-[#0F1B2D]">
              {formatShortDate(activeShop.subscription_expires_at, language)}
            </strong>
          </p>
        </div>

        <div className="text-left sm:text-right">
          {isSubscriptionExpired ? (
            <div className="text-sm font-bold text-red-700">
              {mr ? 'मुदत संपली (Read-Only)' : 'Expired (Read-Only Mode)'}
            </div>
          ) : (
            <div className="text-sm font-bold text-emerald-700 inline-flex items-center gap-1.5 tabular-nums">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {mr ? `सक्रिय · ${daysLeftInPlan} दिवस बाकी` : `Active · ${daysLeftInPlan} days left`}
              </span>
            </div>
          )}
          <div className="text-[11px] text-[#526071] mt-0.5 tabular-nums">
            Shop ID: {activeShop.shop_id}
          </div>
        </div>
      </div>

      {/* Pricing Plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Free Trial */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-[#526071]">
              {mr ? 'नवीन दुकानदारांसाठी' : 'For new shops'}
            </div>
            <h2 className="text-lg font-bold text-[#0F1B2D] mt-1">
              {mr ? 'मोफत ट्रायल' : 'Free Trial'}
            </h2>
            <div className="text-3xl font-bold text-[#0F1B2D] tabular-nums mt-3">
              ₹0
              <span className="text-xs font-normal text-[#526071] ml-1">
                / {trial_days} {mr ? 'दिवस' : 'days'}
              </span>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-[#526071]">
              <li>· {mr ? 'सर्व १२ मॉड्युल्स मोफत वापरा' : 'Full access to all 12 modules'}</li>
              <li>· {mr ? 'अमर्यादित बिले व ग्राहक' : 'Unlimited bills & customers'}</li>
              <li>· {mr ? 'सुरक्षित लोकल व बॅकअप सुविधा' : 'Backup export included'}</li>
            </ul>
          </div>
          <div className="mt-5 text-xs font-medium text-[#526071] text-center py-2.5 rounded-xl bg-slate-50">
            {mr ? 'नोंदणीवेळी आपोआप सक्रिय' : 'Included on signup'}
          </div>
        </div>

        {/* Monthly */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-[#526071]">
              {mr ? 'छोट्या दुकानांसाठी' : 'Flexible monthly'}
            </div>
            <h2 className="text-lg font-bold text-[#0F1B2D] mt-1">
              {mr ? 'मासिक प्लॅन' : 'Monthly Plan'}
            </h2>
            <div className="text-3xl font-bold text-[#0F1B2D] tabular-nums mt-3">
              {formatINR(monthly_price_paise)}
              <span className="text-xs font-normal text-[#526071] ml-1">
                / {mr ? 'महिना' : 'month'}
              </span>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-[#526071]">
              <li>· {mr ? '३० दिवस पूर्ण सुविधा' : '30 days full access'}</li>
              <li>· {mr ? 'प्रिंट व WhatsApp पावती मजकूर' : 'Print & share receipts'}</li>
              <li>· {mr ? 'दैनिक, मासिक, वार्षिक रिपोर्ट्स' : 'Daily/Monthly/Yearly reports'}</li>
            </ul>
          </div>
          <button
            type="button"
            disabled={processingPlan !== null}
            onClick={() => handleRenew('monthly')}
            className="mt-5 w-full rounded-xl bg-[#0F1B2D] hover:bg-slate-800 text-white py-3 text-sm font-semibold min-h-[44px] cursor-pointer disabled:opacity-60"
          >
            {processingPlan === 'monthly'
              ? mr
                ? 'पडताळणी सुरू आहे...'
                : 'Verifying...'
              : mr
                ? 'मासिक प्लॅन नूतनीकरण करा'
                : 'Renew Monthly (Demo)'}
          </button>
        </div>

        {/* Yearly */}
        <div className="bg-white rounded-2xl border-2 border-[#0B5D6B] p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-[#0B5D6B]">
              {mr ? 'सर्वाधिक बचत' : 'Best value'}
            </div>
            <h2 className="text-lg font-bold text-[#0F1B2D] mt-1">
              {mr ? 'वार्षिक प्लॅन' : 'Yearly Plan'}
            </h2>
            <div className="text-3xl font-bold text-[#0B5D6B] tabular-nums mt-3">
              {formatINR(yearly_price_paise)}
              <span className="text-xs font-normal text-[#526071] ml-1">
                / {mr ? 'वर्ष' : 'year'}
              </span>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-[#526071]">
              <li>· {mr ? '३६५ दिवस अखंड सेवा' : '365 days uninterrupted access'}</li>
              <li>· {mr ? 'मासिकपेक्षा ₹201 ची बचत' : 'Save compared to monthly billing'}</li>
              <li>· {mr ? 'प्राधान्य मराठी सपोर्ट' : 'Priority Marathi support'}</li>
            </ul>
          </div>
          <button
            type="button"
            disabled={processingPlan !== null}
            onClick={() => handleRenew('yearly')}
            className="mt-5 w-full rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white py-3 text-sm font-semibold min-h-[44px] cursor-pointer disabled:opacity-60"
          >
            {processingPlan === 'yearly'
              ? mr
                ? 'पडताळणी सुरू आहे...'
                : 'Verifying...'
              : mr
                ? 'वार्षिक प्लॅन सक्रिय करा'
                : 'Renew Yearly (Demo)'}
          </button>
        </div>
      </div>

      {/* Payment History & Support Ticket */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <ShieldCheck className="w-4 h-4 text-[#0B5D6B]" />
            <h3 className="text-sm font-bold text-[#0F1B2D]">
              {mr ? 'प्लॅन पेमेंट इतिहास' : 'Renewal History'}
            </h3>
          </div>
          {shopSubPayments.length === 0 ? (
            <p className="text-xs text-[#526071] py-4">
              {mr ? 'अद्याप नूतनीकरण नोंद नाही.' : 'No renewal payments yet.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {shopSubPayments.map((sp) => (
                <div key={sp.sub_payment_id} className="py-2.5 flex justify-between gap-2 tabular-nums">
                  <div>
                    <div className="font-semibold text-[#0F1B2D]">
                      {sp.plan_id === 'yearly' ? (mr ? 'वार्षिक' : 'Yearly') : mr ? 'मासिक' : 'Monthly'}
                      <span className="text-slate-300 mx-1.5">·</span>
                      <span className="font-mono text-[#526071]">{sp.reference_no}</span>
                    </div>
                    <div className="text-[#526071]">{formatShortDate(sp.verified_at, language)}</div>
                  </div>
                  <div className="font-bold text-emerald-700">{formatINR(sp.amount_paise)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center gap-2 mb-3">
            <LifeBuoy className="w-4 h-4 text-[#0B5D6B]" />
            <h3 className="text-sm font-bold text-[#0F1B2D]">
              {mr ? 'मदत / सपोर्ट विनंती' : 'Help & Support'}
            </h3>
          </div>
          <form onSubmit={handleTicket} className="space-y-3">
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={mr ? 'विषय (उदा. प्रिंटर मदत)' : 'Subject (e.g. Printer help)'}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs min-h-[40px]"
            />
            <textarea
              rows={2}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={mr ? 'तुमचा प्रश्न थोडक्यात लिहा...' : 'Describe your question...'}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#EAF4F5] hover:bg-[#d8ecef] text-[#0B5D6B] px-4 py-2 text-xs font-semibold min-h-[38px] cursor-pointer"
            >
              {mr ? 'विनंती पाठवा' : 'Submit Ticket'}
            </button>
          </form>

          {shopTickets.length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100 space-y-2 text-xs">
              {shopTickets.slice(0, 3).map((t) => (
                <div key={t.ticket_id} className="flex justify-between gap-2">
                  <span className="truncate font-medium text-[#0F1B2D]">{t.subject}</span>
                  <span className="text-[#526071] shrink-0">{t.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

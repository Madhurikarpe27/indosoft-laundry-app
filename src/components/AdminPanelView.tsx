import React, { useMemo, useState } from 'react';
import { CheckCircle2, Power, Save, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SupportTicket } from '../types';
import { daysUntil, formatDateTime, formatINR, formatShortDate, fromPaise, toPaise } from '../utils/money';

export const AdminPanelView: React.FC = () => {
  const {
    db,
    activeTab,
    language,
    adminToggleShopActive,
    adminExtendShopDays,
    adminUpdatePlanConfig,
    adminUpdateTicketStatus,
  } = useApp();

  const mr = language === 'mr';

  const [trialDays, setTrialDays] = useState(String(db.plan_config.trial_days));
  const [monthlyPrice, setMonthlyPrice] = useState(String(fromPaise(db.plan_config.monthly_price_paise)));
  const [yearlyPrice, setYearlyPrice] = useState(String(fromPaise(db.plan_config.yearly_price_paise)));

  const stats = useMemo(() => {
    const totalShops = db.shops.length;
    const activeShops = db.shops.filter(
      (s) => s.is_active && daysUntil(s.subscription_expires_at) >= 0
    ).length;
    const expiredShops = db.shops.filter(
      (s) => !s.is_active || daysUntil(s.subscription_expires_at) < 0
    ).length;
    const revenuePaise = db.subscription_payments.reduce((sum, p) => sum + p.amount_paise, 0);
    const openTickets = db.support_tickets.filter((t) => t.status !== 'resolved').length;
    return { totalShops, activeShops, expiredShops, revenuePaise, openTickets };
  }, [db.shops, db.subscription_payments, db.support_tickets]);

  const adminLogs = useMemo(
    () =>
      [...db.audit_logs]
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 40),
    [db.audit_logs]
  );

  const handleSavePlans = (e: React.FormEvent) => {
    e.preventDefault();
    adminUpdatePlanConfig({
      trial_days: Math.max(1, parseInt(trialDays, 10) || 7),
      monthly_price_paise: toPaise(monthlyPrice),
      yearly_price_paise: toPaise(yearlyPrice),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#0B5D6B] text-white flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0F1B2D]">
            {mr ? 'Indosoft अॅडमिन पॅनेल' : 'Indosoft Admin Panel'}
          </h1>
          <p className="text-xs text-[#526071]">
            {mr
              ? 'सर्व नोंदणीकृत दुकाने, सबस्क्रिप्शन आणि सपोर्ट तिकीटांचे नियंत्रण.'
              : 'Manage registered shops, subscription plans, support tickets, and audit logs.'}
          </p>
        </div>
      </div>

      {/* Overview KPIs (shown on admin-dashboard) */}
      {(activeTab === 'admin-dashboard' || activeTab === 'admin-shops') && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="text-xs text-[#526071]">{mr ? 'एकूण दुकाने' : 'Total Shops'}</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#0F1B2D] tabular-nums mt-1.5">
              {stats.totalShops}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="text-xs text-[#526071]">{mr ? 'सक्रिय प्लॅन' : 'Active Plans'}</div>
            <div className="text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums mt-1.5">
              {stats.activeShops}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="text-xs text-[#526071]">{mr ? 'मुदत संपलेली / बंद' : 'Expired / Inactive'}</div>
            <div className="text-2xl sm:text-3xl font-bold text-red-700 tabular-nums mt-1.5">
              {stats.expiredShops}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
            <div className="text-xs text-[#526071]">{mr ? 'एकूण महसूल' : 'Total Revenue'}</div>
            <div className="text-2xl sm:text-3xl font-bold text-[#0B5D6B] tabular-nums mt-1.5">
              {formatINR(stats.revenuePaise)}
            </div>
          </div>
        </div>
      )}

      {/* Shops Table */}
      {(activeTab === 'admin-dashboard' || activeTab === 'admin-shops') && (
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-bold text-[#0F1B2D]">
              {mr ? 'नोंदणीकृत दुकाने' : 'Registered Shops'}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[680px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[#526071] font-semibold">
                  <th className="text-left px-4 py-3">{mr ? 'दुकान / ID' : 'Shop / ID'}</th>
                  <th className="text-left px-4 py-3">{mr ? 'मालक व मोबाईल' : 'Owner & Mobile'}</th>
                  <th className="text-left px-4 py-3">{mr ? 'प्लॅन व मुदत' : 'Plan & Expiry'}</th>
                  <th className="text-left px-4 py-3">{mr ? 'स्थिती' : 'Status'}</th>
                  <th className="text-right px-4 py-3">{mr ? 'कृती' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.shops.map((shop) => {
                  const days = daysUntil(shop.subscription_expires_at);
                  const isExpired = days < 0;
                  return (
                    <tr key={shop.shop_id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0F1B2D]">{shop.shop_name}</div>
                        <div className="font-mono text-[11px] text-[#526071] tabular-nums">
                          {shop.shop_id}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-[#0F1B2D]">{shop.owner_name}</div>
                        <div className="text-[#526071] tabular-nums">{shop.mobile}</div>
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        <div className="font-medium uppercase text-[#0F1B2D]">{shop.plan_id}</div>
                        <div className={isExpired ? 'text-red-700 font-semibold' : 'text-[#526071]'}>
                          {formatShortDate(shop.subscription_expires_at, language)} ({days >= 0 ? `${days}d` : mr ? 'संपले' : 'Expired'})
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {shop.is_active && !isExpired ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {mr ? 'सक्रिय' : 'Active'}
                          </span>
                        ) : (
                          <span className="text-red-700 font-semibold">
                            {!shop.is_active
                              ? mr
                                ? 'निष्क्रिय'
                                : 'Deactivated'
                              : mr
                                ? 'मुदत संपली'
                                : 'Expired'}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adminExtendShopDays(shop.shop_id, 30)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#EAF4F5] text-[#0B5D6B] hover:bg-[#d8ecef] font-semibold cursor-pointer"
                          >
                            +30 {mr ? 'दिवस' : 'Days'}
                          </button>
                          <button
                            type="button"
                            onClick={() => adminToggleShopActive(shop.shop_id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                              shop.is_active
                                ? 'border-red-200 text-red-700 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Power className="w-3 h-3" />
                            <span>
                              {shop.is_active
                                ? mr
                                  ? 'बंद करा'
                                  : 'Deactivate'
                                : mr
                                  ? 'सुरू करा'
                                  : 'Activate'}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Plan Config */}
      {(activeTab === 'admin-dashboard' || activeTab === 'admin-plans') && (
        <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 max-w-xl">
          <h2 className="text-sm font-bold text-[#0F1B2D] mb-4">
            {mr ? 'प्लॅन दर व मोफत ट्रायल सेटिंग' : 'Plan Pricing & Trial Configuration'}
          </h2>
          <form onSubmit={handleSavePlans} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                  {mr ? 'ट्रायल दिवस' : 'Trial Days'}
                </label>
                <input
                  type="number"
                  min="1"
                  max="90"
                  required
                  value={trialDays}
                  onChange={(e) => setTrialDays(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                  {mr ? 'मासिक दर (₹)' : 'Monthly Price (₹)'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={monthlyPrice}
                  onChange={(e) => setMonthlyPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums min-h-[42px]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0F1B2D] mb-1">
                  {mr ? 'वार्षिक दर (₹)' : 'Yearly Price (₹)'}
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={yearlyPrice}
                  onChange={(e) => setYearlyPrice(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums min-h-[42px]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B5D6B] hover:bg-[#084752] text-white px-5 py-2.5 text-sm font-semibold min-h-[42px] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{mr ? 'प्लॅन दर सेव्ह करा' : 'Save Plan Prices'}</span>
            </button>
          </form>
        </section>
      )}

      {/* Support Tickets */}
      {(activeTab === 'admin-dashboard' || activeTab === 'admin-tickets') && (
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0F1B2D]">
              {mr ? 'दुकानदार सपोर्ट तिकीट' : 'Support Tickets'}
            </h2>
            <span className="text-xs text-[#526071] tabular-nums">
              {stats.openTickets} {mr ? 'प्रलंबित' : 'open'}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {db.support_tickets.map((tkt) => (
              <div
                key={tkt.ticket_id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#0F1B2D] text-sm">{tkt.subject}</div>
                  <div className="text-[#526071] mt-0.5">
                    {tkt.shop_name} · <span className="tabular-nums">{formatDateTime(tkt.created_at, language)}</span>
                  </div>
                  <p className="text-[#0F1B2D] mt-1">{tkt.message}</p>
                </div>
                <select
                  value={tkt.status}
                  onChange={(e) =>
                    adminUpdateTicketStatus(tkt.ticket_id, e.target.value as SupportTicket['status'])
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold min-h-[38px] shrink-0"
                >
                  <option value="open">{mr ? 'नवीन (Open)' : 'Open'}</option>
                  <option value="in_progress">{mr ? 'काम सुरू (In Progress)' : 'In Progress'}</option>
                  <option value="resolved">{mr ? 'पूर्ण (Resolved)' : 'Resolved'}</option>
                </select>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Admin Audit Logs */}
      {(activeTab === 'admin-dashboard' || activeTab === 'admin-logs') && (
        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-bold text-[#0F1B2D]">
              {mr ? 'संपूर्ण प्लॅटफॉर्म ऑडिट लॉग' : 'Platform Audit Logs'}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[540px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[#526071] font-semibold">
                  <th className="text-left px-4 py-2.5">{mr ? 'वेळ' : 'Time'}</th>
                  <th className="text-left px-4 py-2.5">{mr ? 'दुकान / भूमिका' : 'Shop / Actor'}</th>
                  <th className="text-left px-4 py-2.5">{mr ? 'कृती' : 'Summary'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adminLogs.map((log) => (
                  <tr key={log.log_id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[#526071] tabular-nums">
                      {formatDateTime(log.created_at, language)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="font-medium text-[#0F1B2D]">{log.actor_name}</span>
                      <span className="text-slate-300 mx-1">·</span>
                      <span className="font-mono text-[11px] text-[#526071]">{log.shop_id}</span>
                    </td>
                    <td className="px-4 py-2.5 text-[#0F1B2D]">
                      {mr ? log.summary_mr : log.summary_en}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

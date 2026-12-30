import React, { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CreditCard,
  DatabaseBackup,
  FilePlus2,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  ReceiptText,
  ScrollText,
  Settings,
  ShieldCheck,
  Store,
  Tags,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { navLabels } from '../i18n/translations';
import type { NavTab } from '../types';
import { OfflineBanner, PWAInstallButton } from './PWAControls';
import { AppBrandMark } from './StatusText';

interface NavItem {
  id: NavTab;
  icon: React.FC<{ className?: string }>;
  mobilePrimary?: boolean;
}

const OWNER_NAV: NavItem[] = [
  { id: 'dashboard', icon: Home, mobilePrimary: true },
  { id: 'new-bill', icon: FilePlus2, mobilePrimary: true },
  { id: 'history', icon: ReceiptText, mobilePrimary: true },
  { id: 'customers', icon: Users, mobilePrimary: true },
  { id: 'rates', icon: Tags },
  { id: 'reports', icon: BarChart3 },
  { id: 'settings', icon: Settings },
  { id: 'subscription', icon: CreditCard },
  { id: 'backup', icon: DatabaseBackup },
];

const ADMIN_NAV: NavItem[] = [
  { id: 'admin-dashboard', icon: LayoutDashboard, mobilePrimary: true },
  { id: 'admin-shops', icon: Store, mobilePrimary: true },
  { id: 'admin-plans', icon: CreditCard, mobilePrimary: true },
  { id: 'admin-tickets', icon: LifeBuoy, mobilePrimary: true },
  { id: 'admin-logs', icon: ScrollText },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    session,
    activeShop,
    language,
    setLanguage,
    activeTab,
    setActiveTab,
    setEditingBillId,
    logout,
    isSubscriptionExpired,
    daysLeftInPlan,
    toast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mr = language === 'mr';
  const isAdmin = session?.role === 'admin';
  const navItems = isAdmin ? ADMIN_NAV : OWNER_NAV;
  const mobilePrimaryItems = navItems.filter((item) => item.mobilePrimary);

  const handleNav = (id: NavTab) => {
    if (id !== 'new-bill') setEditingBillId(null);
    setActiveTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#0F1B2D] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 z-30 no-print">
        <button
          type="button"
          onClick={() => handleNav(isAdmin ? 'admin-dashboard' : 'dashboard')}
          className="px-5 py-5 border-b border-slate-100 flex items-center gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
        >
          <AppBrandMark size="sm" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#0F1B2D] truncate">
              {isAdmin ? 'Indosoft Admin' : activeShop?.shop_name || 'सोपं लॉन्ड्री'}
            </div>
            <div className="text-xs text-[#526071] truncate tabular-nums">
              {isAdmin ? (mr ? 'मुख्य नियंत्रण पॅनेल' : 'Platform Console') : activeShop?.shop_id}
            </div>
          </div>
        </button>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#EAF4F5] text-[#0B5D6B] font-semibold'
                    : 'text-[#526071] hover:bg-slate-50 hover:text-[#0F1B2D]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{navLabels[item.id][language]}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <PWAInstallButton lang={language} />

          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium w-full">
              <button
                type="button"
                onClick={() => setLanguage('mr')}
                className={`flex-1 py-1.5 rounded-md transition-colors cursor-pointer ${
                  language === 'mr' ? 'bg-white text-[#0F1B2D] shadow-xs' : 'text-slate-600'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`flex-1 py-1.5 rounded-md transition-colors cursor-pointer ${
                  language === 'en' ? 'bg-white text-[#0F1B2D] shadow-xs' : 'text-slate-600'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#526071] hover:bg-slate-50 hover:text-red-700 min-h-[40px] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{mr ? 'बाहेर पडा (Logout)' : 'Logout'}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Compact Mobile Top Header (h-14 = 56px, well under 15% sticky cap with bottom nav) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3 flex items-center justify-between gap-2 no-print">
          <button
            type="button"
            onClick={() => handleNav(isAdmin ? 'admin-dashboard' : 'dashboard')}
            className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
          >
            <AppBrandMark size="sm" />
            <span className="text-sm font-bold text-[#0F1B2D] truncate">
              {isAdmin ? 'Indosoft Admin' : activeShop?.shop_name || 'सोपं लॉन्ड्री'}
            </span>
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(language === 'mr' ? 'en' : 'mr')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs font-semibold text-[#0F1B2D] min-h-[36px] whitespace-nowrap cursor-pointer"
            >
              {language === 'mr' ? 'EN' : 'मराठी'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-lg text-[#0F1B2D] hover:bg-slate-100 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
              aria-label="Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Read-only expired subscription banner */}
        {!isAdmin && isSubscriptionExpired && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 no-print">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {!activeShop?.is_active
                  ? mr
                    ? 'तुमचे दुकान खाते तात्पुरते निष्क्रिय आहे. डेटा सुरक्षित आहे (फक्त वाचण्याची सुविधा).'
                    : 'Your shop account is deactivated. All data is safe (read-only mode).'
                  : mr
                    ? 'सबस्क्रिप्शनची मुदत संपली आहे. तुमचा सर्व डेटा सुरक्षित आहे; नवीन बिल बनवण्यासाठी प्लॅन नूतनीकरण करा.'
                    : 'Your subscription has expired. Your data is safe; renew to create new bills.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleNav('subscription')}
              className="font-semibold text-[#0B5D6B] underline whitespace-nowrap cursor-pointer"
            >
              {mr ? 'प्लॅन नूतनीकरण करा' : 'Renew Plan'}
            </button>
          </div>
        )}

        {/* Expiring soon soft hint */}
        {!isAdmin && !isSubscriptionExpired && daysLeftInPlan <= 5 && activeTab === 'dashboard' && (
          <div className="bg-[#EAF4F5] border-b border-[#b9dfe3] px-4 py-2 flex items-center justify-between gap-2 text-xs text-[#084752] no-print">
            <span className="tabular-nums">
              {mr
                ? `तुमच्या प्लॅनला फक्त ${daysLeftInPlan} दिवस शिल्लक आहेत.`
                : `Your plan expires in ${daysLeftInPlan} days.`}
            </span>
            <button
              type="button"
              onClick={() => handleNav('subscription')}
              className="font-semibold underline whitespace-nowrap cursor-pointer"
            >
              {mr ? 'आताच वाढवा' : 'Renew now'}
            </button>
          </div>
        )}

        {/* Desktop top breadcrumb bar */}
        <div className="hidden lg:flex items-center justify-between px-8 h-16 bg-white border-b border-slate-200 no-print">
          <div className="flex items-center gap-2 text-sm">
            {isAdmin && <ShieldCheck className="w-4 h-4 text-[#0B5D6B]" />}
            <span className="font-semibold text-[#0F1B2D]">{navLabels[activeTab][language]}</span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-xs text-[#526071] tabular-nums">
              {new Date().toLocaleDateString(mr ? 'mr-IN' : 'en-IN', {
                weekday: 'long',
                day: '2-digit',
                month: 'long',
                year: 'numeric',
              })}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {!isAdmin && activeTab !== 'new-bill' && (
              <button
                type="button"
                onClick={() => handleNav('new-bill')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B5D6B] hover:bg-[#084752] text-white px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>{mr ? '+ नवीन बिल' : '+ New Bill'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Page Viewport */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-5 lg:px-8 lg:py-7 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (5 evenly spaced thumb targets) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe no-print"
        aria-label="Mobile Navigation"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {mobilePrimaryItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex flex-col items-center justify-center h-full px-1 transition-colors cursor-pointer ${
                  active ? 'text-[#0B5D6B]' : 'text-[#526071]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className={`text-[11px] mt-1 truncate max-w-full ${active ? 'font-bold' : 'font-medium'}`}>
                  {navLabels[item.id][language]}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center h-full px-1 cursor-pointer ${
              !mobilePrimaryItems.some((m) => m.id === activeTab) ? 'text-[#0B5D6B]' : 'text-[#526071]'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[11px] mt-1 font-medium">{mr ? 'अधिक' : 'More'}</span>
          </button>
        </div>
      </nav>

      {/* Mobile Slide-Over Menu for Secondary Modules */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative ml-auto w-[82%] max-w-xs bg-white h-full shadow-xl flex flex-col">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#0F1B2D] truncate">
                  {isAdmin ? 'Indosoft Admin' : activeShop?.shop_name}
                </div>
                <div className="text-xs text-[#526071] tabular-nums">
                  {isAdmin ? session?.mobile : activeShop?.shop_id}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium min-h-[48px] cursor-pointer ${
                      active ? 'bg-[#EAF4F5] text-[#0B5D6B] font-semibold' : 'text-[#0F1B2D] hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" />
                    <span>{navLabels[item.id][language]}</span>
                  </button>
                );
              })}
            </div>
            <div className="p-4 border-t border-slate-100 space-y-3">
              <PWAInstallButton lang={language} />
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 min-h-[44px] cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{mr ? 'बाहेर पडा (Logout)' : 'Logout'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-16 lg:top-5 right-4 left-4 sm:left-auto z-50 rounded-xl px-4 py-3 text-sm font-medium shadow-lg no-print transition-all ${
            toast.tone === 'error'
              ? 'bg-red-700 text-white'
              : toast.tone === 'info'
                ? 'bg-[#0F1B2D] text-white'
                : 'bg-[#0B5D6B] text-white'
          }`}
        >
          {toast.text}
        </div>
      )}

      <OfflineBanner lang={language} />
    </div>
  );
};

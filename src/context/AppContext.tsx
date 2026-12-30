import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createDefaultItemsForShop, createSeedDatabase } from '../data/seedData';
import type {
  AuditLogEntry,
  AuthSession,
  Bill,
  BillItemSnapshot,
  Customer,
  DatabaseState,
  ItemRate,
  Language,
  NavTab,
  PaymentEntry,
  PaymentMode,
  ServiceType,
  Shop,
  SubscriptionPlanConfig,
  SubscriptionPlanId,
  SupportTicket,
} from '../types';
import {
  calculateBillTotals,
  calculatePaymentStatus,
  daysUntil,
  formatINR,
  generateBillNumber,
  getTodayISO,
} from '../utils/money';

const DB_STORAGE_KEY = 'indosoft_laundry_db_v1';
const SESSION_STORAGE_KEY = 'indosoft_laundry_session_v1';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface RegisterShopInput {
  shop_name: string;
  owner_name: string;
  mobile: string;
  password: string;
  email?: string;
  address?: string;
}

interface SaveBillInput {
  editingBillId?: string;
  bill_mode: 'customer' | 'quick';
  customer_id: string | null;
  customer_name_snapshot: string;
  customer_mobile_snapshot: string;
  service_type: ServiceType;
  items: BillItemSnapshot[];
  discount_paise: number;
  bill_date: string;
  delivery_date?: string;
  notes?: string;
  initial_payment?: {
    amount_paise: number;
    mode: PaymentMode;
    note?: string;
  };
}

interface AppContextValue {
  db: DatabaseState;
  session: AuthSession | null;
  activeShop: Shop | null;
  language: Language;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  setLanguage: (lang: Language) => void;
  isSubscriptionExpired: boolean;
  daysLeftInPlan: number;
  editingBillId: string | null;
  setEditingBillId: (id: string | null) => void;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'success' | 'error' | 'info') => void;

  // Shop-scoped selectors (strictly filtered by activeShop.shop_id)
  shopCustomers: Customer[];
  shopItems: ItemRate[];
  shopRateHistory: DatabaseState['rate_history'];
  shopBills: Bill[];
  shopPayments: PaymentEntry[];
  shopAuditLogs: AuditLogEntry[];
  shopTickets: SupportTicket[];
  shopBackupLogs: DatabaseState['backup_logs'];
  shopSubPayments: DatabaseState['subscription_payments'];

  // Auth actions
  login: (mobile: string, password: string, role: 'owner' | 'admin') => { ok: boolean; error?: string };
  registerShop: (input: RegisterShopInput) => { ok: boolean; shop_id?: string; error?: string };
  resetPasswordByMobile: (mobile: string, newPassword: string) => { ok: boolean; error?: string };
  logout: () => void;

  // Shop owner mutations (guard against expired read-only state)
  addCustomer: (data: { name: string; mobile: string; address?: string; notes?: string }) => Customer | null;
  updateCustomer: (customerId: string, data: Partial<Pick<Customer, 'name' | 'mobile' | 'address' | 'notes'>>) => boolean;
  toggleArchiveCustomer: (customerId: string) => boolean;

  addItem: (data: { name_mr: string; name_en: string; rates_paise: ItemRate['rates_paise'] }) => boolean;
  updateItemRates: (
    itemId: string,
    data: {
      name_mr: string;
      name_en: string;
      rates_paise: ItemRate['rates_paise'];
      effective_date: string;
      note?: string;
    }
  ) => boolean;
  toggleArchiveItem: (itemId: string) => boolean;

  saveBill: (input: SaveBillInput) => Bill | null;
  cancelBill: (billId: string, reason: string) => boolean;
  addPaymentToBill: (
    billId: string,
    data: { amount_paise: number; mode: PaymentMode; note?: string; markPickedUp?: boolean }
  ) => boolean;
  markBillPickedUp: (billId: string) => boolean;

  updateShopSettings: (
    data: Partial<Pick<Shop, 'shop_name' | 'owner_name' | 'mobile' | 'email' | 'address' | 'bill_prefix' | 'receipt_footer' | 'logo_data_url' | 'language'>>
  ) => boolean;

  renewSubscription: (planId: Exclude<SubscriptionPlanId, 'trial'>) => { ok: boolean; reference_no?: string };
  createSupportTicket: (subject: string, message: string) => boolean;

  // Backup & Restore
  exportShopBackupJson: () => string;
  restoreFromBackupJson: (jsonText: string) => { ok: boolean; error?: string };
  triggerManualAutoBackupLog: () => void;

  // Admin actions
  adminToggleShopActive: (shopId: string) => void;
  adminExtendShopDays: (shopId: string, days: number) => void;
  adminUpdatePlanConfig: (config: Partial<Omit<SubscriptionPlanConfig, 'updated_at'>>) => void;
  adminUpdateTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;

  // Global receipt/payment modal helpers
  receiptBillId: string | null;
  setReceiptBillId: (id: string | null) => void;
  paymentBillId: string | null;
  setPaymentBillId: (id: string | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function loadInitialDb(): DatabaseState {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.shops) && Array.isArray(parsed.bills)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh seed database
  }
  return createSeedDatabase();
}

const DEFAULT_DEMO_SESSION: AuthSession = {
  role: 'owner',
  shop_id: 'SHP-1001',
  user_name: 'राजेंद्र कुलकर्णी',
  mobile: '9822011223',
  logged_in_at: new Date().toISOString(),
};

function loadInitialSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw === 'LOGGED_OUT') return null;
    if (raw) {
      const parsed = JSON.parse(raw) as AuthSession;
      if (parsed && parsed.role) return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_DEMO_SESSION;
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DatabaseState>(() => loadInitialDb());
  const [session, setSession] = useState<AuthSession | null>(() => loadInitialSession());
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    const s = loadInitialSession();
    return s?.role === 'admin' ? 'admin-dashboard' : 'dashboard';
  });
  const [fallbackLang, setFallbackLang] = useState<Language>('mr');
  const [editingBillId, setEditingBillId] = useState<string | null>(null);
  const [receiptBillId, setReceiptBillId] = useState<string | null>(null);
  const [paymentBillId, setPaymentBillId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Storage quota full fallback
    }
  }, [db]);

  useEffect(() => {
    try {
      if (session) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      } else {
        localStorage.setItem(SESSION_STORAGE_KEY, 'LOGGED_OUT');
      }
    } catch {
      // ignore
    }
  }, [session]);

  const showToast = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = uid('TST');
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  const activeShop = useMemo(() => {
    if (!session || session.role !== 'owner' || !session.shop_id) return null;
    return db.shops.find((s) => s.shop_id === session.shop_id) || null;
  }, [db.shops, session]);

  const language: Language = activeShop?.language || fallbackLang;

  const daysLeftInPlan = useMemo(() => {
    if (!activeShop) return 0;
    return daysUntil(activeShop.subscription_expires_at);
  }, [activeShop]);

  const isSubscriptionExpired = useMemo(() => {
    if (!activeShop) return false;
    return !activeShop.is_active || daysLeftInPlan < 0;
  }, [activeShop, daysLeftInPlan]);

  // Helper to guard mutations when subscription is expired
  const guardWritable = useCallback((): boolean => {
    if (!activeShop) return false;
    if (!activeShop.is_active) {
      showToast(
        language === 'mr'
          ? 'हे दुकान खाते तात्पुरते बंद आहे. कृपया अ‍ॅडमिनशी संपर्क साधा.'
          : 'This shop account is deactivated. Please contact support.',
        'error'
      );
      return false;
    }
    if (daysUntil(activeShop.subscription_expires_at) < 0) {
      showToast(
        language === 'mr'
          ? 'सबस्क्रिप्शन संपले आहे (फक्त वाचण्याची सुविधा). कृपया प्लॅन नूतनीकरण करा.'
          : 'Subscription expired (read-only mode). Please renew your plan.',
        'error'
      );
      return false;
    }
    return true;
  }, [activeShop, language, showToast]);

  // Multi-tenant selectors strictly filtered by activeShop.shop_id
  const shopCustomers = useMemo(
    () => (activeShop ? db.customers.filter((c) => c.shop_id === activeShop.shop_id) : []),
    [db.customers, activeShop]
  );
  const shopItems = useMemo(
    () => (activeShop ? db.items.filter((i) => i.shop_id === activeShop.shop_id) : []),
    [db.items, activeShop]
  );
  const shopRateHistory = useMemo(
    () =>
      activeShop
        ? db.rate_history
            .filter((r) => r.shop_id === activeShop.shop_id)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
        : [],
    [db.rate_history, activeShop]
  );
  const shopPayments = useMemo(
    () =>
      activeShop
        ? db.payments
            .filter((p) => p.shop_id === activeShop.shop_id)
            .sort((a, b) => b.paid_at.localeCompare(a.paid_at))
        : [],
    [db.payments, activeShop]
  );
  const shopBills = useMemo(() => {
    if (!activeShop) return [];
    // Recompute paid, balance, and status dynamically from payment entries so totals never drift
    return db.bills
      .filter((b) => b.shop_id === activeShop.shop_id)
      .map((b) => {
        const billPaid = shopPayments
          .filter((p) => p.bill_id === b.bill_id)
          .reduce((sum, p) => sum + p.amount_paise, 0);
        const isCancelled = b.status === 'cancelled';
        const balance = isCancelled ? 0 : Math.max(0, b.grand_total_paise - billPaid);
        const status = calculatePaymentStatus(b.grand_total_paise, billPaid, isCancelled);
        return { ...b, paid_paise: billPaid, balance_paise: balance, status };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [db.bills, activeShop, shopPayments]);

  const shopAuditLogs = useMemo(
    () =>
      activeShop
        ? db.audit_logs
            .filter((l) => l.shop_id === activeShop.shop_id)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
        : [],
    [db.audit_logs, activeShop]
  );
  const shopTickets = useMemo(
    () =>
      activeShop
        ? db.support_tickets
            .filter((t) => t.shop_id === activeShop.shop_id)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
        : [],
    [db.support_tickets, activeShop]
  );
  const shopBackupLogs = useMemo(
    () =>
      activeShop
        ? db.backup_logs
            .filter((b) => b.shop_id === activeShop.shop_id)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
        : [],
    [db.backup_logs, activeShop]
  );
  const shopSubPayments = useMemo(
    () =>
      activeShop
        ? db.subscription_payments
            .filter((sp) => sp.shop_id === activeShop.shop_id)
            .sort((a, b) => b.verified_at.localeCompare(a.verified_at))
        : [],
    [db.subscription_payments, activeShop]
  );

  const appendLog = useCallback(
    (
      prev: DatabaseState,
      entry: Omit<AuditLogEntry, 'log_id' | 'created_at'>
    ): AuditLogEntry[] => {
      const log: AuditLogEntry = {
        ...entry,
        log_id: uid('LOG'),
        created_at: new Date().toISOString(),
      };
      return [log, ...prev.audit_logs];
    },
    []
  );

  const setLanguage = useCallback(
    (lang: Language) => {
      setFallbackLang(lang);
      if (activeShop) {
        setDb((prev) => ({
          ...prev,
          shops: prev.shops.map((s) =>
            s.shop_id === activeShop.shop_id ? { ...s, language: lang } : s
          ),
        }));
      }
    },
    [activeShop]
  );

  // AUTH
  const login = useCallback(
    (mobile: string, password: string, role: 'owner' | 'admin') => {
      const cleanMobile = mobile.replace(/\D/g, '');
      if (role === 'admin') {
        if (cleanMobile === '9999999999' && password === 'admin') {
          const s: AuthSession = {
            role: 'admin',
            shop_id: null,
            user_name: 'Indosoft Admin',
            mobile: cleanMobile,
            logged_in_at: new Date().toISOString(),
          };
          setSession(s);
          setActiveTab('admin-dashboard');
          return { ok: true };
        }
        return {
          ok: false,
          error:
            fallbackLang === 'mr'
              ? 'चुकीचा अ‍ॅडमिन मोबाईल किंवा पासवर्ड. (डेमो: 9999999999 / admin)'
              : 'Invalid admin credentials. (Demo: 9999999999 / admin)',
        };
      }

      const shop = db.shops.find((sh) => sh.mobile === cleanMobile && sh.password === password);
      if (!shop) {
        return {
          ok: false,
          error:
            fallbackLang === 'mr'
              ? 'मोबाईल नंबर किंवा पासवर्ड चुकीचा आहे.'
              : 'Invalid mobile number or password.',
        };
      }
      const s: AuthSession = {
        role: 'owner',
        shop_id: shop.shop_id,
        user_name: shop.owner_name,
        mobile: shop.mobile,
        logged_in_at: new Date().toISOString(),
      };
      setSession(s);
      setActiveTab('dashboard');
      return { ok: true };
    },
    [db.shops, fallbackLang]
  );

  const registerShop = useCallback(
    (input: RegisterShopInput) => {
      const cleanMobile = input.mobile.replace(/\D/g, '');
      if (cleanMobile.length !== 10) {
        return {
          ok: false,
          error:
            fallbackLang === 'mr'
              ? 'कृपया १० अंकी वैध मोबाईल नंबर टाका.'
              : 'Please enter a valid 10-digit mobile number.',
        };
      }
      if (db.shops.some((s) => s.mobile === cleanMobile)) {
        return {
          ok: false,
          error:
            fallbackLang === 'mr'
              ? 'हा मोबाईल नंबर आधीच नोंदणीकृत आहे.'
              : 'This mobile number is already registered.',
        };
      }
      const nextNum = 1001 + db.shops.length + Math.floor(Math.random() * 90);
      const shop_id = `SHP-${nextNum}`;
      const prefix =
        input.shop_name
          .replace(/[^A-Za-z]/g, '')
          .slice(0, 2)
          .toUpperCase() || 'SL';
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + db.plan_config.trial_days);

      const newShop: Shop = {
        shop_id,
        shop_name: input.shop_name.trim(),
        owner_name: input.owner_name.trim(),
        mobile: cleanMobile,
        password: input.password,
        email: input.email?.trim() || '',
        address: input.address?.trim() || '',
        bill_prefix: prefix,
        receipt_footer: 'आपल्या सेवेत सदैव! कृपया पावती जपून ठेवा.',
        language: fallbackLang,
        is_active: true,
        plan_id: 'trial',
        subscription_expires_at: expiry.toISOString(),
        created_at: new Date().toISOString(),
        last_bill_seq: 0,
        last_payment_seq: 0,
      };
      const defaultItems = createDefaultItemsForShop(shop_id);

      setDb((prev) => ({
        ...prev,
        shops: [newShop, ...prev.shops],
        items: [...defaultItems, ...prev.items],
        audit_logs: appendLog(prev, {
          shop_id: 'INDOSOFT_ADMIN',
          actor_role: 'owner',
          actor_name: newShop.owner_name,
          action: 'shop_registered',
          entity_type: 'shop',
          entity_id: shop_id,
          summary_mr: `नवीन दुकान नोंदणी: ${newShop.shop_name} (${shop_id})`,
          summary_en: `New shop registered: ${newShop.shop_name} (${shop_id})`,
        }),
      }));

      setSession({
        role: 'owner',
        shop_id,
        user_name: newShop.owner_name,
        mobile: newShop.mobile,
        logged_in_at: new Date().toISOString(),
      });
      setActiveTab('dashboard');
      return { ok: true, shop_id };
    },
    [appendLog, db.plan_config.trial_days, db.shops, fallbackLang]
  );

  const resetPasswordByMobile = useCallback(
    (mobile: string, newPassword: string) => {
      const cleanMobile = mobile.replace(/\D/g, '');
      const exists = db.shops.find((s) => s.mobile === cleanMobile);
      if (!exists) {
        return {
          ok: false,
          error:
            fallbackLang === 'mr'
              ? 'या मोबाईल नंबरवर दुकान सापडले नाही.'
              : 'No shop found with this mobile number.',
        };
      }
      setDb((prev) => ({
        ...prev,
        shops: prev.shops.map((s) =>
          s.mobile === cleanMobile ? { ...s, password: newPassword } : s
        ),
        audit_logs: appendLog(prev, {
          shop_id: exists.shop_id,
          actor_role: 'owner',
          actor_name: exists.owner_name,
          action: 'password_reset',
          entity_type: 'auth',
          entity_id: exists.shop_id,
          summary_mr: 'OTP पडताळणीनंतर पासवर्ड बदलला',
          summary_en: 'Password reset after OTP verification',
        }),
      }));
      return { ok: true };
    },
    [appendLog, db.shops, fallbackLang]
  );

  const logout = useCallback(() => {
    setSession(null);
    setEditingBillId(null);
    setReceiptBillId(null);
    setPaymentBillId(null);
  }, []);

  // CUSTOMERS
  const addCustomer = useCallback(
    (data: { name: string; mobile: string; address?: string; notes?: string }) => {
      if (!activeShop || !guardWritable()) return null;
      const now = new Date().toISOString();
      const newCust: Customer = {
        customer_id: uid('CUST'),
        shop_id: activeShop.shop_id,
        name: data.name.trim(),
        mobile: data.mobile.replace(/\D/g, '').slice(0, 10),
        address: data.address?.trim() || '',
        notes: data.notes?.trim() || '',
        is_archived: false,
        created_at: now,
        updated_at: now,
      };
      setDb((prev) => ({
        ...prev,
        customers: [newCust, ...prev.customers],
        audit_logs: appendLog(prev, {
          shop_id: activeShop.shop_id,
          actor_role: 'owner',
          actor_name: activeShop.owner_name,
          action: 'customer_added',
          entity_type: 'customer',
          entity_id: newCust.customer_id,
          summary_mr: `नवीन ग्राहक जोडला: ${newCust.name}`,
          summary_en: `Added customer: ${newCust.name}`,
        }),
      }));
      showToast(language === 'mr' ? 'ग्राहक यशस्वीरित्या जोडला!' : 'Customer added!');
      return newCust;
    },
    [activeShop, appendLog, guardWritable, language, showToast]
  );

  const updateCustomer = useCallback(
    (customerId: string, data: Partial<Pick<Customer, 'name' | 'mobile' | 'address' | 'notes'>>) => {
      if (!activeShop || !guardWritable()) return false;
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.customer_id === customerId && c.shop_id === activeShop.shop_id
            ? {
                ...c,
                ...data,
                mobile: data.mobile !== undefined ? data.mobile.replace(/\D/g, '').slice(0, 10) : c.mobile,
                updated_at: now,
              }
            : c
        ),
      }));
      showToast(language === 'mr' ? 'ग्राहक माहिती अपडेट केली!' : 'Customer updated!');
      return true;
    },
    [activeShop, guardWritable, language, showToast]
  );

  const toggleArchiveCustomer = useCallback(
    (customerId: string) => {
      if (!activeShop || !guardWritable()) return false;
      const target = db.customers.find(
        (c) => c.customer_id === customerId && c.shop_id === activeShop.shop_id
      );
      if (!target) return false;
      const nextArchived = !target.is_archived;
      setDb((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.customer_id === customerId && c.shop_id === activeShop.shop_id
            ? { ...c, is_archived: nextArchived, updated_at: new Date().toISOString() }
            : c
        ),
        audit_logs: appendLog(prev, {
          shop_id: activeShop.shop_id,
          actor_role: 'owner',
          actor_name: activeShop.owner_name,
          action: nextArchived ? 'customer_archived' : 'customer_restored',
          entity_type: 'customer',
          entity_id: customerId,
          summary_mr: nextArchived
            ? `ग्राहक संग्रहित (Archive) केला: ${target.name}`
            : `ग्राहक पुन्हा सक्रिय केला: ${target.name}`,
          summary_en: nextArchived
            ? `Archived customer: ${target.name}`
            : `Restored customer: ${target.name}`,
        }),
      }));
      showToast(
        nextArchived
          ? language === 'mr'
            ? 'ग्राहक आर्काइव्ह केला (जुन्या बिलांवर परिणाम नाही)'
            : 'Customer archived (past bills preserved)'
          : language === 'mr'
            ? 'ग्राहक पुन्हा सक्रिय केला'
            : 'Customer restored'
      );
      return true;
    },
    [activeShop, appendLog, db.customers, guardWritable, language, showToast]
  );

  // ITEMS & RATES
  const addItem = useCallback(
    (data: { name_mr: string; name_en: string; rates_paise: ItemRate['rates_paise'] }) => {
      if (!activeShop || !guardWritable()) return false;
      const now = new Date().toISOString();
      const newItem: ItemRate = {
        item_id: uid('ITM'),
        shop_id: activeShop.shop_id,
        name_mr: data.name_mr.trim(),
        name_en: data.name_en.trim() || data.name_mr.trim(),
        rates_paise: data.rates_paise,
        is_archived: false,
        updated_at: now,
      };
      setDb((prev) => ({
        ...prev,
        items: [...prev.items, newItem],
        audit_logs: appendLog(prev, {
          shop_id: activeShop.shop_id,
          actor_role: 'owner',
          actor_name: activeShop.owner_name,
          action: 'item_added',
          entity_type: 'rate',
          entity_id: newItem.item_id,
          summary_mr: `नवीन आयटम जोडला: ${newItem.name_mr} (इस्त्री ${formatINR(newItem.rates_paise.ironing)})`,
          summary_en: `Added item: ${newItem.name_en} (Ironing ${formatINR(newItem.rates_paise.ironing)})`,
        }),
      }));
      showToast(language === 'mr' ? 'नवीन आयटम जोडला!' : 'New item added!');
      return true;
    },
    [activeShop, appendLog, guardWritable, language, showToast]
  );

  const updateItemRates = useCallback(
    (
      itemId: string,
      data: {
        name_mr: string;
        name_en: string;
        rates_paise: ItemRate['rates_paise'];
        effective_date: string;
        note?: string;
      }
    ) => {
      if (!activeShop || !guardWritable()) return false;
      const oldItem = db.items.find((i) => i.item_id === itemId && i.shop_id === activeShop.shop_id);
      if (!oldItem) return false;
      const now = new Date().toISOString();

      const services: ServiceType[] = ['ironing', 'washing', 'both'];
      const newHistory: DatabaseState['rate_history'] = [];
      for (const svc of services) {
        if (oldItem.rates_paise[svc] !== data.rates_paise[svc]) {
          newHistory.push({
            history_id: uid('RH'),
            shop_id: activeShop.shop_id,
            item_id: itemId,
            item_name_mr: data.name_mr.trim(),
            item_name_en: data.name_en.trim() || data.name_mr.trim(),
            service: svc,
            old_rate_paise: oldItem.rates_paise[svc],
            new_rate_paise: data.rates_paise[svc],
            effective_date: data.effective_date || getTodayISO(),
            changed_by: activeShop.owner_name,
            note: data.note?.trim(),
            created_at: now,
          });
        }
      }

      setDb((prev) => ({
        ...prev,
        items: prev.items.map((i) =>
          i.item_id === itemId && i.shop_id === activeShop.shop_id
            ? {
                ...i,
                name_mr: data.name_mr.trim(),
                name_en: data.name_en.trim() || data.name_mr.trim(),
                rates_paise: data.rates_paise,
                updated_at: now,
              }
            : i
        ),
        rate_history: [...newHistory, ...prev.rate_history],
        audit_logs: appendLog(prev, {
          shop_id: activeShop.shop_id,
          actor_role: 'owner',
          actor_name: activeShop.owner_name,
          action: 'rate_updated',
          entity_type: 'rate',
          entity_id: itemId,
          summary_mr: `${data.name_mr} चे दर अपडेट केले (${newHistory.length} बदल, जुन्या बिलांवर परिणाम नाही)`,
          summary_en: `Updated rates for ${data.name_en} (${newHistory.length} changes, old bills unchanged)`,
        }),
      }));
      showToast(
        language === 'mr'
          ? 'दर अपडेट केले! जुन्या बिलांचे दर बदलणार नाहीत.'
          : 'Rates updated! Past bills remain locked.'
      );
      return true;
    },
    [activeShop, appendLog, db.items, guardWritable, language, showToast]
  );

  const toggleArchiveItem = useCallback(
    (itemId: string) => {
      if (!activeShop || !guardWritable()) return false;
      setDb((prev) => ({
        ...prev,
        items: prev.items.map((i) =>
          i.item_id === itemId && i.shop_id === activeShop.shop_id
            ? { ...i, is_archived: !i.is_archived, updated_at: new Date().toISOString() }
            : i
        ),
      }));
      return true;
    },
    [activeShop, guardWritable]
  );

  // BILLS
  const saveBill = useCallback(
    (input: SaveBillInput): Bill | null => {
      if (!activeShop || !guardWritable()) return null;
      if (input.items.length === 0) {
        showToast(language === 'mr' ? 'कृपया किमान १ कपडा निवडा.' : 'Select at least 1 item.', 'error');
        return null;
      }

      const now = new Date().toISOString();
      const { subtotalPaise, discountPaise, grandTotalPaise } = calculateBillTotals(
        input.items.map((i) => i.line_total_paise),
        input.discount_paise
      );
      const totalClothes = input.items.reduce((sum, i) => sum + i.quantity, 0);

      const shopRecord = db.shops.find((s) => s.shop_id === activeShop.shop_id);
      if (!shopRecord) return null;

      if (input.editingBillId) {
        const existing = db.bills.find(
          (b) => b.bill_id === input.editingBillId && b.shop_id === activeShop.shop_id
        );
        if (!existing || existing.status === 'cancelled') return null;
        const existingPaid = db.payments
          .filter((p) => p.bill_id === existing.bill_id)
          .reduce((s, p) => s + p.amount_paise, 0);
        const updated: Bill = {
          ...existing,
          bill_mode: input.bill_mode,
          customer_id: input.bill_mode === 'quick' ? null : input.customer_id,
          customer_name_snapshot: input.customer_name_snapshot,
          customer_mobile_snapshot: input.customer_mobile_snapshot,
          service_type: input.service_type,
          items: input.items,
          total_clothes: totalClothes,
          subtotal_paise: subtotalPaise,
          discount_paise: discountPaise,
          grand_total_paise: grandTotalPaise,
          paid_paise: existingPaid,
          balance_paise: Math.max(0, grandTotalPaise - existingPaid),
          status: calculatePaymentStatus(grandTotalPaise, existingPaid, false),
          bill_date: input.bill_date,
          delivery_date: input.delivery_date,
          notes: input.notes,
          updated_at: now,
        };

        setDb((prev) => ({
          ...prev,
          bills: prev.bills.map((b) => (b.bill_id === updated.bill_id ? updated : b)),
          audit_logs: appendLog(prev, {
            shop_id: activeShop.shop_id,
            actor_role: 'owner',
            actor_name: activeShop.owner_name,
            action: 'bill_edited',
            entity_type: 'bill',
            entity_id: updated.bill_number,
            summary_mr: `बिल ${updated.bill_number} संपादित केले (नवीन एकूण ${formatINR(grandTotalPaise)})`,
            summary_en: `Edited bill ${updated.bill_number} (new total ${formatINR(grandTotalPaise)})`,
          }),
        }));

        setEditingBillId(null);
        showToast(language === 'mr' ? 'बिल यशस्वीरित्या अपडेट झाले!' : 'Bill updated!');
        return updated;
      }

      // Duplicate-proof sequential bill number per shop
      let nextSeq = shopRecord.last_bill_seq + 1;
      let billNumber = generateBillNumber(shopRecord.bill_prefix, nextSeq, input.bill_date);
      while (db.bills.some((b) => b.shop_id === activeShop.shop_id && b.bill_number === billNumber)) {
        nextSeq += 1;
        billNumber = generateBillNumber(shopRecord.bill_prefix, nextSeq, input.bill_date);
      }

      const bill_id = uid('BILL');
      const newPayments: PaymentEntry[] = [];
      let nextPaySeq = shopRecord.last_payment_seq;
      let paidPaise = 0;

      if (input.initial_payment && input.initial_payment.amount_paise > 0) {
        const cappedAmount = Math.min(input.initial_payment.amount_paise, grandTotalPaise);
        if (cappedAmount > 0) {
          nextPaySeq += 1;
          paidPaise = cappedAmount;
          newPayments.push({
            payment_id: `PAY-${activeShop.shop_id.slice(-4)}-${String(nextPaySeq).padStart(4, '0')}`,
            bill_id,
            shop_id: activeShop.shop_id,
            amount_paise: cappedAmount,
            mode: input.initial_payment.mode,
            note:
              input.initial_payment.note?.trim() ||
              (cappedAmount >= grandTotalPaise
                ? language === 'mr'
                  ? 'बिलावेळी पूर्ण जमा'
                  : 'Paid at billing'
                : language === 'mr'
                  ? 'बिलावेळी अ‍ॅडव्हान्स जमा'
                  : 'Advance at billing'),
            received_by: activeShop.owner_name,
            paid_at: now,
          });
        }
      }

      const balancePaise = Math.max(0, grandTotalPaise - paidPaise);
      const created: Bill = {
        bill_id,
        shop_id: activeShop.shop_id,
        bill_number: billNumber,
        bill_mode: input.bill_mode,
        customer_id: input.bill_mode === 'quick' ? null : input.customer_id,
        customer_name_snapshot:
          input.bill_mode === 'quick' ? 'झटपट बिल' : input.customer_name_snapshot,
        customer_mobile_snapshot:
          input.bill_mode === 'quick' ? '' : input.customer_mobile_snapshot,
        service_type: input.service_type,
        items: input.items,
        total_clothes: totalClothes,
        subtotal_paise: subtotalPaise,
        discount_paise: discountPaise,
        grand_total_paise: grandTotalPaise,
        paid_paise: paidPaise,
        balance_paise: balancePaise,
        status: calculatePaymentStatus(grandTotalPaise, paidPaise, false),
        bill_date: input.bill_date,
        delivery_date: input.delivery_date,
        notes: input.notes,
        is_picked_up: false,
        created_by: activeShop.owner_name,
        created_at: now,
        updated_at: now,
      };

      setDb((prev) => ({
        ...prev,
        shops: prev.shops.map((s) =>
          s.shop_id === activeShop.shop_id
            ? { ...s, last_bill_seq: nextSeq, last_payment_seq: nextPaySeq }
            : s
        ),
        bills: [created, ...prev.bills],
        payments: [...newPayments, ...prev.payments],
        audit_logs: appendLog(prev, {
          shop_id: activeShop.shop_id,
          actor_role: 'owner',
          actor_name: activeShop.owner_name,
          action: 'bill_created',
          entity_type: 'bill',
          entity_id: billNumber,
          summary_mr: `नवीन बिल तयार केले: ${billNumber} (${formatINR(grandTotalPaise)}, जमा ${formatINR(paidPaise)})`,
          summary_en: `Created bill ${billNumber} (${formatINR(grandTotalPaise)}, paid ${formatINR(paidPaise)})`,
        }),
      }));

      setEditingBillId(null);
      showToast(
        language === 'mr'
          ? `बिल ${created.bill_number} सेव्ह झाले!`
          : `Bill ${created.bill_number} saved!`
      );
      return created;
    },
    [activeShop, appendLog, db.bills, db.payments, db.shops, guardWritable, language, showToast]
  );

  const cancelBill = useCallback(
    (billId: string, reason: string) => {
      if (!activeShop || !guardWritable()) return false;
      const target = db.bills.find((b) => b.bill_id === billId && b.shop_id === activeShop.shop_id);
      if (!target || target.status === 'cancelled') return false;
      const now = new Date().toISOString();
      const cleanReason = reason.trim() || (language === 'mr' ? 'कारण नमूद नाही' : 'No reason specified');
      setDb((prev) => ({
        ...prev,
        bills: prev.bills.map((b) =>
          b.bill_id === billId && b.shop_id === activeShop.shop_id
            ? {
                ...b,
                status: 'cancelled',
                balance_paise: 0,
                cancelled_at: now,
                cancel_reason: cleanReason,
                updated_at: now,
              }
            : b
        ),
        audit_logs: appendLog(prev, {
          shop_id: activeShop.shop_id,
          actor_role: 'owner',
          actor_name: activeShop.owner_name,
          action: 'bill_cancelled',
          entity_type: 'bill',
          entity_id: target.bill_number,
          summary_mr: `बिल ${target.bill_number} रद्द केले (कारण: ${cleanReason})`,
          summary_en: `Cancelled bill ${target.bill_number} (Reason: ${cleanReason})`,
        }),
      }));
      showToast(language === 'mr' ? 'बिल रद्द केले व ऑडिट लॉगमध्ये नोंद झाली.' : 'Bill cancelled and logged.');
      return true;
    },
    [activeShop, appendLog, db.bills, guardWritable, language, showToast]
  );

  const addPaymentToBill = useCallback(
    (
      billId: string,
      data: { amount_paise: number; mode: PaymentMode; note?: string; markPickedUp?: boolean }
    ) => {
      if (!activeShop || !guardWritable()) return false;
      const target = shopBills.find((b) => b.bill_id === billId);
      if (!target || target.status === 'cancelled') return false;
      if (data.amount_paise <= 0) {
        showToast(language === 'mr' ? 'वैध रक्कम टाका.' : 'Enter a valid amount.', 'error');
        return false;
      }
      const capped = Math.min(Math.round(data.amount_paise), target.balance_paise);
      if (capped <= 0) {
        showToast(language === 'mr' ? 'या बिलाची कोणतीही बाकी रक्कम नाही.' : 'No pending balance on this bill.', 'info');
        return false;
      }
      const now = new Date().toISOString();

      setDb((prev) => {
        const shopRec = prev.shops.find((s) => s.shop_id === activeShop.shop_id);
        if (!shopRec) return prev;
        const nextPaySeq = shopRec.last_payment_seq + 1;
        const newPayment: PaymentEntry = {
          payment_id: `PAY-${activeShop.shop_id.slice(-4)}-${String(nextPaySeq).padStart(4, '0')}`,
          bill_id: billId,
          shop_id: activeShop.shop_id,
          amount_paise: capped,
          mode: data.mode,
          note: data.note?.trim() || (language === 'mr' ? 'पिकअप वेळी बाकी जमा' : 'Pickup balance payment'),
          received_by: activeShop.owner_name,
          paid_at: now,
        };
        const newPaidTotal = target.paid_paise + capped;
        const newBalance = Math.max(0, target.grand_total_paise - newPaidTotal);
        const newStatus = calculatePaymentStatus(target.grand_total_paise, newPaidTotal, false);

        return {
          ...prev,
          shops: prev.shops.map((s) =>
            s.shop_id === activeShop.shop_id ? { ...s, last_payment_seq: nextPaySeq } : s
          ),
          payments: [newPayment, ...prev.payments],
          bills: prev.bills.map((b) =>
            b.bill_id === billId
              ? {
                  ...b,
                  paid_paise: newPaidTotal,
                  balance_paise: newBalance,
                  status: newStatus,
                  is_picked_up: data.markPickedUp ? true : b.is_picked_up,
                  picked_up_at: data.markPickedUp ? now : b.picked_up_at,
                  updated_at: now,
                }
              : b
          ),
          audit_logs: appendLog(prev, {
            shop_id: activeShop.shop_id,
            actor_role: 'owner',
            actor_name: activeShop.owner_name,
            action: 'payment_added',
            entity_type: 'payment',
            entity_id: target.bill_number,
            summary_mr: `बिल ${target.bill_number} साठी ${formatINR(capped)} (${data.mode.toUpperCase()}) जमा केले. बाकी: ${formatINR(newBalance)}`,
            summary_en: `Added ${formatINR(capped)} (${data.mode.toUpperCase()}) to bill ${target.bill_number}. Balance: ${formatINR(newBalance)}`,
          }),
        };
      });

      showToast(
        language === 'mr'
          ? `पेमेंट ${formatINR(capped)} जमा झाले!`
          : `Payment ${formatINR(capped)} recorded!`
      );
      return true;
    },
    [activeShop, appendLog, guardWritable, language, shopBills, showToast]
  );

  const markBillPickedUp = useCallback(
    (billId: string) => {
      if (!activeShop || !guardWritable()) return false;
      const now = new Date().toISOString();
      const target = shopBills.find((b) => b.bill_id === billId);
      if (!target) return false;
      setDb((prev) => ({
        ...prev,
        bills: prev.bills.map((b) =>
          b.bill_id === billId && b.shop_id === activeShop.shop_id
            ? { ...b, is_picked_up: true, picked_up_at: now, updated_at: now }
            : b
        ),
        audit_logs: appendLog(prev, {
          shop_id: activeShop.shop_id,
          actor_role: 'owner',
          actor_name: activeShop.owner_name,
          action: 'clothes_picked_up',
          entity_type: 'bill',
          entity_id: target.bill_number,
          summary_mr: `बिल ${target.bill_number} चे कपडे ग्राहकाने नेले`,
          summary_en: `Marked bill ${target.bill_number} clothes as picked up`,
        }),
      }));
      showToast(language === 'mr' ? 'कपडे वितरित झाल्याची नोंद झाली!' : 'Marked as picked up!');
      return true;
    },
    [activeShop, appendLog, guardWritable, language, shopBills, showToast]
  );

  // SETTINGS
  const updateShopSettings = useCallback(
    (
      data: Partial<
        Pick<
          Shop,
          | 'shop_name'
          | 'owner_name'
          | 'mobile'
          | 'email'
          | 'address'
          | 'bill_prefix'
          | 'receipt_footer'
          | 'logo_data_url'
          | 'language'
        >
      >
    ) => {
      if (!activeShop) return false;
      setDb((prev) => ({
        ...prev,
        shops: prev.shops.map((s) =>
          s.shop_id === activeShop.shop_id
            ? {
                ...s,
                ...data,
                bill_prefix:
                  data.bill_prefix !== undefined
                    ? data.bill_prefix.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) || 'SL'
                    : s.bill_prefix,
              }
            : s
        ),
        audit_logs: appendLog(prev, {
          shop_id: activeShop.shop_id,
          actor_role: 'owner',
          actor_name: data.owner_name || activeShop.owner_name,
          action: 'settings_updated',
          entity_type: 'settings',
          entity_id: activeShop.shop_id,
          summary_mr: 'दुकानाची सेटिंग्ज अपडेट केली',
          summary_en: 'Updated shop settings',
        }),
      }));
      if (data.language) setFallbackLang(data.language);
      showToast(language === 'mr' ? 'सेटिंग्ज सेव्ह केल्या!' : 'Settings saved!');
      return true;
    },
    [activeShop, appendLog, language, showToast]
  );

  // SUBSCRIPTION (allowed even when expired!)
  const renewSubscription = useCallback(
    (planId: Exclude<SubscriptionPlanId, 'trial'>) => {
      if (!activeShop) return { ok: false };
      const now = new Date();
      const currentExpiry = new Date(activeShop.subscription_expires_at);
      const baseDate = currentExpiry.getTime() > now.getTime() ? currentExpiry : now;
      const newExpiry = new Date(baseDate.getTime());
      const daysToAdd = planId === 'yearly' ? 365 : 30;
      newExpiry.setDate(newExpiry.getDate() + daysToAdd);

      const amount =
        planId === 'yearly' ? db.plan_config.yearly_price_paise : db.plan_config.monthly_price_paise;
      const reference_no = `IND-PAY-${Math.floor(100000 + Math.random() * 899999)}`;

      setDb((prev) => ({
        ...prev,
        shops: prev.shops.map((s) =>
          s.shop_id === activeShop.shop_id
            ? {
                ...s,
                plan_id: planId,
                is_active: true,
                subscription_expires_at: newExpiry.toISOString(),
              }
            : s
        ),
        subscription_payments: [
          {
            sub_payment_id: uid('SUB'),
            shop_id: activeShop.shop_id,
            plan_id: planId,
            amount_paise: amount,
            reference_no,
            verified_at: now.toISOString(),
          },
          ...prev.subscription_payments,
        ],
        audit_logs: appendLog(prev, {
          shop_id: activeShop.shop_id,
          actor_role: 'owner',
          actor_name: activeShop.owner_name,
          action: 'subscription_renewed',
          entity_type: 'subscription',
          entity_id: reference_no,
          summary_mr: `${planId === 'yearly' ? 'वार्षिक' : 'मासिक'} प्लॅन नूतनीकरण (${formatINR(amount)}) · Ref: ${reference_no}`,
          summary_en: `Renewed ${planId} plan (${formatINR(amount)}) · Ref: ${reference_no}`,
        }),
      }));
      showToast(
        language === 'mr'
          ? `प्लॅन सक्रिय झाला! संदर्भ क्र: ${reference_no}`
          : `Plan activated! Ref: ${reference_no}`
      );
      return { ok: true, reference_no };
    },
    [activeShop, appendLog, db.plan_config.monthly_price_paise, db.plan_config.yearly_price_paise, language, showToast]
  );

  // SUPPORT TICKET
  const createSupportTicket = useCallback(
    (subject: string, message: string) => {
      if (!activeShop) return false;
      const now = new Date().toISOString();
      const ticket: SupportTicket = {
        ticket_id: uid('TKT'),
        shop_id: activeShop.shop_id,
        shop_name: activeShop.shop_name,
        subject: subject.trim(),
        message: message.trim(),
        status: 'open',
        created_at: now,
        updated_at: now,
      };
      setDb((prev) => ({
        ...prev,
        support_tickets: [ticket, ...prev.support_tickets],
        audit_logs: appendLog(prev, {
          shop_id: 'INDOSOFT_ADMIN',
          actor_role: 'owner',
          actor_name: activeShop.owner_name,
          action: 'ticket_created',
          entity_type: 'ticket',
          entity_id: ticket.ticket_id,
          summary_mr: `${activeShop.shop_name}: नवीन तिकीट "${ticket.subject}"`,
          summary_en: `${activeShop.shop_name}: New ticket "${ticket.subject}"`,
        }),
      }));
      showToast(language === 'mr' ? 'सपोर्ट विनंती पाठवली!' : 'Support ticket submitted!');
      return true;
    },
    [activeShop, appendLog, language, showToast]
  );

  // BACKUP & RESTORE
  const exportShopBackupJson = useCallback(() => {
    if (!activeShop) return JSON.stringify(db, null, 2);
    const payload = {
      exported_at: new Date().toISOString(),
      app: 'Indosoft Laundry App',
      shop_id: activeShop.shop_id,
      shop: activeShop,
      customers: shopCustomers,
      items: shopItems,
      rate_history: shopRateHistory,
      bills: shopBills,
      payments: shopPayments,
      audit_logs: shopAuditLogs,
    };
    const json = JSON.stringify(payload, null, 2);
    const sizeKb = Math.max(1, Math.round(json.length / 1024));
    const recordCount = shopCustomers.length + shopItems.length + shopBills.length + shopPayments.length;

    setDb((prev) => ({
      ...prev,
      backup_logs: [
        {
          backup_id: uid('BKP'),
          shop_id: activeShop.shop_id,
          type: 'manual_export',
          size_kb: sizeKb,
          record_count: recordCount,
          status: 'completed',
          created_at: new Date().toISOString(),
        },
        ...prev.backup_logs,
      ],
      audit_logs: appendLog(prev, {
        shop_id: activeShop.shop_id,
        actor_role: 'owner',
        actor_name: activeShop.owner_name,
        action: 'backup_exported',
        entity_type: 'backup',
        entity_id: activeShop.shop_id,
        summary_mr: `JSON बॅकअप डाउनलोड केला (${recordCount} नोंदी)`,
        summary_en: `Exported JSON backup (${recordCount} records)`,
      }),
    }));
    return json;
  }, [activeShop, appendLog, db, shopAuditLogs, shopBills, shopCustomers, shopItems, shopPayments, shopRateHistory]);

  const restoreFromBackupJson = useCallback(
    (jsonText: string) => {
      if (!activeShop) return { ok: false, error: 'No active shop' };
      try {
        const parsed = JSON.parse(jsonText);
        if (!parsed || !Array.isArray(parsed.bills) || !Array.isArray(parsed.customers)) {
          return {
            ok: false,
            error:
              language === 'mr'
                ? 'अवैध बॅकअप फाईल. कृपया Indosoft JSON बॅकअप वापरा.'
                : 'Invalid backup file format.',
          };
        }
        const shopId = activeShop.shop_id;
        const safeCustomers = (parsed.customers as Customer[]).map((c) => ({ ...c, shop_id: shopId }));
        const safeItems = Array.isArray(parsed.items)
          ? (parsed.items as ItemRate[]).map((i) => ({ ...i, shop_id: shopId }))
          : shopItems;
        const safeBills = (parsed.bills as Bill[]).map((b) => ({ ...b, shop_id: shopId }));
        const safePayments = Array.isArray(parsed.payments)
          ? (parsed.payments as PaymentEntry[]).map((p) => ({ ...p, shop_id: shopId }))
          : shopPayments;

        setDb((prev) => ({
          ...prev,
          customers: [...prev.customers.filter((c) => c.shop_id !== shopId), ...safeCustomers],
          items: [...prev.items.filter((i) => i.shop_id !== shopId), ...safeItems],
          bills: [...prev.bills.filter((b) => b.shop_id !== shopId), ...safeBills],
          payments: [...prev.payments.filter((p) => p.shop_id !== shopId), ...safePayments],
          backup_logs: [
            {
              backup_id: uid('BKP'),
              shop_id: shopId,
              type: 'restore',
              size_kb: Math.max(1, Math.round(jsonText.length / 1024)),
              record_count: safeCustomers.length + safeItems.length + safeBills.length + safePayments.length,
              status: 'completed',
              created_at: new Date().toISOString(),
            },
            ...prev.backup_logs,
          ],
          audit_logs: appendLog(prev, {
            shop_id: shopId,
            actor_role: 'owner',
            actor_name: activeShop.owner_name,
            action: 'backup_restored',
            entity_type: 'backup',
            entity_id: shopId,
            summary_mr: `बॅकअपमधून डेटा पुनर्संचयित केला (${safeBills.length} बिले)`,
            summary_en: `Restored data from backup (${safeBills.length} bills)`,
          }),
        }));
        showToast(language === 'mr' ? 'बॅकअप यशस्वीरित्या रिस्टोअर झाला!' : 'Backup restored!');
        return { ok: true };
      } catch {
        return {
          ok: false,
          error:
            language === 'mr' ? 'JSON फाईल वाचता आली नाही.' : 'Could not parse JSON backup file.',
        };
      }
    },
    [activeShop, appendLog, language, shopItems, shopPayments, showToast]
  );

  const triggerManualAutoBackupLog = useCallback(() => {
    if (!activeShop) return;
    const recordCount = shopCustomers.length + shopItems.length + shopBills.length + shopPayments.length;
    setDb((prev) => ({
      ...prev,
      backup_logs: [
        {
          backup_id: uid('BKP'),
          shop_id: activeShop.shop_id,
          type: 'auto',
          size_kb: Math.max(12, Math.round(JSON.stringify(shopBills).length / 1024) + 18),
          record_count: recordCount,
          status: 'completed',
          created_at: new Date().toISOString(),
        },
        ...prev.backup_logs,
      ],
    }));
    showToast(language === 'mr' ? 'क्लाउड स्नॅपशॉट जतन झाला!' : 'Backup snapshot saved!');
  }, [activeShop, language, shopBills, shopCustomers.length, shopItems.length, shopPayments.length, showToast]);

  // ADMIN
  const adminToggleShopActive = useCallback(
    (shopId: string) => {
      const target = db.shops.find((s) => s.shop_id === shopId);
      if (!target) return;
      const nextActive = !target.is_active;
      setDb((prev) => ({
        ...prev,
        shops: prev.shops.map((s) =>
          s.shop_id === shopId ? { ...s, is_active: nextActive } : s
        ),
        audit_logs: appendLog(prev, {
          shop_id: 'INDOSOFT_ADMIN',
          actor_role: 'admin',
          actor_name: 'Indosoft Admin',
          action: nextActive ? 'shop_activated' : 'shop_deactivated',
          entity_type: 'shop',
          entity_id: shopId,
          summary_mr: `${target.shop_name} खाते ${nextActive ? 'सक्रिय' : 'निष्क्रिय'} केले`,
          summary_en: `${nextActive ? 'Activated' : 'Deactivated'} shop ${target.shop_name}`,
        }),
      }));
      showToast(
        nextActive
          ? language === 'mr'
            ? 'दुकान खाते सक्रिय केले!'
            : 'Shop activated!'
          : language === 'mr'
            ? 'दुकान खाते निष्क्रिय केले!'
            : 'Shop deactivated!'
      );
    },
    [appendLog, db.shops, language, showToast]
  );

  const adminExtendShopDays = useCallback(
    (shopId: string, days: number) => {
      const target = db.shops.find((s) => s.shop_id === shopId);
      if (!target) return;
      const base = new Date(target.subscription_expires_at);
      const now = new Date();
      const start = base.getTime() > now.getTime() ? base : now;
      const nextExp = new Date(start.getTime());
      nextExp.setDate(nextExp.getDate() + days);

      setDb((prev) => ({
        ...prev,
        shops: prev.shops.map((s) =>
          s.shop_id === shopId
            ? { ...s, is_active: true, subscription_expires_at: nextExp.toISOString() }
            : s
        ),
        audit_logs: appendLog(prev, {
          shop_id: 'INDOSOFT_ADMIN',
          actor_role: 'admin',
          actor_name: 'Indosoft Admin',
          action: 'subscription_extended',
          entity_type: 'shop',
          entity_id: shopId,
          summary_mr: `${target.shop_name} ला +${days} दिवस वाढवून दिले`,
          summary_en: `Extended ${target.shop_name} subscription by +${days} days`,
        }),
      }));
      showToast(language === 'mr' ? `+${days} दिवस वाढवले!` : `Extended by +${days} days!`);
    },
    [appendLog, db.shops, language, showToast]
  );

  const adminUpdatePlanConfig = useCallback(
    (config: Partial<Omit<SubscriptionPlanConfig, 'updated_at'>>) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        plan_config: { ...prev.plan_config, ...config, updated_at: now },
        audit_logs: appendLog(prev, {
          shop_id: 'INDOSOFT_ADMIN',
          actor_role: 'admin',
          actor_name: 'Indosoft Admin',
          action: 'plan_config_updated',
          entity_type: 'subscription',
          entity_id: 'PLAN_CONFIG',
          summary_mr: 'सबस्क्रिप्शन प्लॅनचे दर व ट्रायल दिवस अपडेट केले',
          summary_en: 'Updated subscription plan prices and trial days',
        }),
      }));
      showToast(language === 'mr' ? 'प्लॅन दर अपडेट झाले!' : 'Plan configuration updated!');
    },
    [appendLog, language, showToast]
  );

  const adminUpdateTicketStatus = useCallback(
    (ticketId: string, status: SupportTicket['status']) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        support_tickets: prev.support_tickets.map((t) =>
          t.ticket_id === ticketId ? { ...t, status, updated_at: now } : t
        ),
        audit_logs: appendLog(prev, {
          shop_id: 'INDOSOFT_ADMIN',
          actor_role: 'admin',
          actor_name: 'Indosoft Admin',
          action: 'ticket_status_updated',
          entity_type: 'ticket',
          entity_id: ticketId,
          summary_mr: `तिकीट ${ticketId} स्थिती बदलली: ${status}`,
          summary_en: `Updated ticket ${ticketId} status to ${status}`,
        }),
      }));
      showToast(language === 'mr' ? 'तिकीट स्थिती अपडेट केली!' : 'Ticket status updated!');
    },
    [appendLog, language, showToast]
  );

  return (
    <AppContext.Provider
      value={{
        db,
        session,
        activeShop,
        language,
        activeTab,
        setActiveTab,
        setLanguage,
        isSubscriptionExpired,
        daysLeftInPlan,
        editingBillId,
        setEditingBillId,
        toast,
        showToast,
        shopCustomers,
        shopItems,
        shopRateHistory,
        shopBills,
        shopPayments,
        shopAuditLogs,
        shopTickets,
        shopBackupLogs,
        shopSubPayments,
        login,
        registerShop,
        resetPasswordByMobile,
        logout,
        addCustomer,
        updateCustomer,
        toggleArchiveCustomer,
        addItem,
        updateItemRates,
        toggleArchiveItem,
        saveBill,
        cancelBill,
        addPaymentToBill,
        markBillPickedUp,
        updateShopSettings,
        renewSubscription,
        createSupportTicket,
        exportShopBackupJson,
        restoreFromBackupJson,
        triggerManualAutoBackupLog,
        adminToggleShopActive,
        adminExtendShopDays,
        adminUpdatePlanConfig,
        adminUpdateTicketStatus,
        receiptBillId,
        setReceiptBillId,
        paymentBillId,
        setPaymentBillId,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

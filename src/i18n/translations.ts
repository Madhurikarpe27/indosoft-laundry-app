import type { Language, PaymentMode, PaymentStatus, ServiceType } from '../types';

export const serviceLabels: Record<ServiceType, Record<Language, string>> = {
  ironing: { mr: 'इस्त्री', en: 'Ironing' },
  washing: { mr: 'धुलाई', en: 'Washing' },
  both: { mr: 'दोन्ही (धुलाई + इस्त्री)', en: 'Both (Wash + Iron)' },
};

export const serviceShortLabels: Record<ServiceType, Record<Language, string>> = {
  ironing: { mr: 'इस्त्री', en: 'Ironing' },
  washing: { mr: 'धुलाई', en: 'Washing' },
  both: { mr: 'दोन्ही', en: 'Both' },
};

export const paymentModeLabels: Record<PaymentMode, Record<Language, string>> = {
  cash: { mr: 'रोख (Cash)', en: 'Cash' },
  upi: { mr: 'UPI / ऑनलाईन', en: 'UPI / Online' },
  other: { mr: 'इतर', en: 'Other' },
};

export const paymentStatusLabels: Record<PaymentStatus, Record<Language, string>> = {
  paid: { mr: 'पूर्ण भरले', en: 'Paid' },
  partial: { mr: 'अंशतः भरले', en: 'Partial' },
  pending: { mr: 'बाकी', en: 'Pending' },
  cancelled: { mr: 'रद्द केले', en: 'Cancelled' },
};

export const navLabels = {
  dashboard: { mr: 'मुख्य', en: 'Home' },
  'new-bill': { mr: 'नवीन बिल', en: 'New Bill' },
  history: { mr: 'बिल हिस्ट्री', en: 'Bills' },
  customers: { mr: 'ग्राहक', en: 'Customers' },
  rates: { mr: 'दर मास्टर', en: 'Rates' },
  reports: { mr: 'रिपोर्ट्स', en: 'Reports' },
  settings: { mr: 'सेटिंग', en: 'Settings' },
  subscription: { mr: 'सबस्क्रिप्शन', en: 'Plan' },
  backup: { mr: 'बॅकअप व सुरक्षा', en: 'Backup' },
  'admin-dashboard': { mr: 'अॅडमिन मुख्य', en: 'Overview' },
  'admin-shops': { mr: 'दुकाने', en: 'Shops' },
  'admin-plans': { mr: 'प्लॅन दर', en: 'Plans' },
  'admin-tickets': { mr: 'सपोर्ट तिकीट', en: 'Tickets' },
  'admin-logs': { mr: 'ऑडिट लॉग', en: 'Audit Logs' },
};

export const t = (mr: string, en: string, lang: Language): string => (lang === 'mr' ? mr : en);

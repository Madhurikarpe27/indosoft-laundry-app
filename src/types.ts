export type Language = 'mr' | 'en';
export type UserRole = 'owner' | 'admin';
export type ServiceType = 'ironing' | 'washing' | 'both';
export type PaymentMode = 'cash' | 'upi' | 'other';
export type PaymentStatus = 'paid' | 'partial' | 'pending' | 'cancelled';
export type SubscriptionPlanId = 'trial' | 'monthly' | 'yearly';

export type NavTab =
  | 'dashboard'
  | 'new-bill'
  | 'history'
  | 'customers'
  | 'rates'
  | 'reports'
  | 'settings'
  | 'subscription'
  | 'backup'
  | 'admin-dashboard'
  | 'admin-shops'
  | 'admin-plans'
  | 'admin-tickets'
  | 'admin-logs';

export interface Shop {
  shop_id: string;
  shop_name: string;
  owner_name: string;
  mobile: string;
  password: string; // Demo only; server will store bcrypt hash
  email?: string;
  address?: string;
  logo_data_url?: string;
  bill_prefix: string;
  receipt_footer: string;
  language: Language;
  is_active: boolean;
  plan_id: SubscriptionPlanId;
  subscription_expires_at: string; // ISO string
  created_at: string;
  last_bill_seq: number;
  last_payment_seq: number;
}

export interface Customer {
  customer_id: string;
  shop_id: string;
  name: string;
  mobile: string;
  address?: string;
  notes?: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface ItemRate {
  item_id: string;
  shop_id: string;
  name_mr: string;
  name_en: string;
  rates_paise: {
    ironing: number;
    washing: number;
    both: number;
  };
  is_archived: boolean;
  updated_at: string;
}

export interface RateHistoryEntry {
  history_id: string;
  shop_id: string;
  item_id: string;
  item_name_mr: string;
  item_name_en: string;
  service: ServiceType;
  old_rate_paise: number;
  new_rate_paise: number;
  effective_date: string; // YYYY-MM-DD
  changed_by: string;
  note?: string;
  created_at: string;
}

export interface BillItemSnapshot {
  line_id: string;
  item_id: string;
  item_name_mr: string;
  item_name_en: string;
  quantity: number;
  default_rate_paise: number;
  unit_rate_paise: number; // Snapshotted at billing time
  is_rate_overridden: boolean;
  line_total_paise: number;
}

export interface PaymentEntry {
  payment_id: string;
  bill_id: string;
  shop_id: string;
  amount_paise: number;
  mode: PaymentMode;
  note?: string;
  received_by: string;
  paid_at: string; // ISO string
}

export interface Bill {
  bill_id: string;
  shop_id: string;
  bill_number: string; // Duplicate-proof per shop (e.g. SG-2026-0001)
  bill_mode: 'customer' | 'quick';
  customer_id: string | null;
  customer_name_snapshot: string;
  customer_mobile_snapshot: string;
  service_type: ServiceType;
  items: BillItemSnapshot[];
  total_clothes: number;
  subtotal_paise: number;
  discount_paise: number;
  grand_total_paise: number;
  paid_paise: number; // Always derived from sum(payments)
  balance_paise: number; // Always derived from grand_total - paid
  status: PaymentStatus; // Strictly computed from totals or cancelled
  bill_date: string; // YYYY-MM-DD
  delivery_date?: string; // YYYY-MM-DD
  notes?: string;
  is_picked_up: boolean;
  picked_up_at?: string;
  cancelled_at?: string;
  cancel_reason?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface AuditLogEntry {
  log_id: string;
  shop_id: string; // 'INDOSOFT_ADMIN' for platform-wide logs
  actor_role: UserRole;
  actor_name: string;
  action: string;
  entity_type: 'bill' | 'payment' | 'customer' | 'rate' | 'settings' | 'subscription' | 'shop' | 'backup' | 'auth' | 'ticket';
  entity_id: string;
  summary_mr: string;
  summary_en: string;
  created_at: string;
}

export interface SubscriptionPlanConfig {
  trial_days: number;
  monthly_price_paise: number;
  yearly_price_paise: number;
  updated_at: string;
}

export interface SubscriptionPaymentRecord {
  sub_payment_id: string;
  shop_id: string;
  plan_id: Exclude<SubscriptionPlanId, 'trial'>;
  amount_paise: number;
  reference_no: string;
  verified_at: string;
}

export interface SupportTicket {
  ticket_id: string;
  shop_id: string;
  shop_name: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  created_at: string;
  updated_at: string;
}

export interface BackupLog {
  backup_id: string;
  shop_id: string;
  type: 'auto' | 'manual_export' | 'restore';
  size_kb: number;
  record_count: number;
  status: 'completed' | 'failed';
  created_at: string;
}

export interface AuthSession {
  role: UserRole;
  shop_id: string | null; // null when Indosoft Admin
  user_name: string;
  mobile: string;
  logged_in_at: string;
}

export interface DatabaseState {
  version: number;
  shops: Shop[];
  customers: Customer[];
  items: ItemRate[];
  rate_history: RateHistoryEntry[];
  bills: Bill[];
  payments: PaymentEntry[];
  audit_logs: AuditLogEntry[];
  plan_config: SubscriptionPlanConfig;
  subscription_payments: SubscriptionPaymentRecord[];
  support_tickets: SupportTicket[];
  backup_logs: BackupLog[];
}

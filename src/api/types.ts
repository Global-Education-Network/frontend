export type Role = "user" | "admin";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
}

export interface LoginStartResponse {
  action: "check_email" | "password_required";
}

export type InvoiceFrequency = "Monthly" | "Quarterly";
export type PaymentMethod = "BANK_TRANSFER" | "VIPPS" | "WISE";

export interface UserConfig {
  INVOICE_FREQUENCY: InvoiceFrequency;
  PREFERRED_DATE_FOR_INVOICE: number;
  /** Methods an admin offers this user. Admin-only: never send from My Account. At least one. */
  AVAILABLE_PAYMENT_METHODS: PaymentMethod[];
  /** The method invoices use. Always one of AVAILABLE_PAYMENT_METHODS. */
  PREFERRED_PAYMENT_METHOD: PaymentMethod;
}

export const INVOICE_FREQUENCIES: InvoiceFrequency[] = ["Monthly", "Quarterly"];

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "VIPPS", label: "Vipps" },
  { value: "WISE", label: "Wise" },
];

export function paymentMethodLabel(method: PaymentMethod): string {
  return PAYMENT_METHODS.find((m) => m.value === method)?.label ?? method;
}

export interface Registration {
  id: number;
  email: string;
  name: string;
  country_dialing_code: string | null;
  contact: string | null;
  contributions: string[];
  /** Decimal sent as a string, e.g. "100.50". */
  donation_commitment: string | null;
  currency: string | null;
  contact_permission: boolean;
  feedback: string | null;
  /** Database local time, no timezone. Show as a date; don't convert. */
  created_at: string;
  /** When an admin deactivated them (same format as created_at), or null if active. */
  deactivated_at: string | null;
  has_account: boolean;
  user_id: number | null;
  config: UserConfig | null;
}

/** Fields an admin can edit with PATCH /api/admin/registrations/{id}. */
export interface RegistrationPatch {
  email?: string;
  name?: string;
  contributions?: string[];
  contact_permission?: boolean;
  country_dialing_code?: string | null;
  contact?: string | null;
  donation_commitment?: string | null;
  currency?: string | null;
  feedback?: string | null;
}

export interface CreateAccountResponse {
  registration_id: number;
  user_id: number;
  email: string;
}

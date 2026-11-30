import type { AdminAccess, AdminCustomerDetail, AdminCustomerSummary, MfaState, TotpEnrollment } from "@/lib/domain/admin";

// GitHub #73/#74 (Epic #77): port for the admin console. Every check that
// matters (admin role, MFA level) is enforced server-side by the
// `admin-api` Edge Function; getAccess() only lets the UI show the right
// screen.
export interface AdminRepository {
  getAccess(): Promise<AdminAccess>;
  searchCustomers(query: string): Promise<AdminCustomerSummary[]>;
  getCustomer(userId: string): Promise<AdminCustomerDetail | null>;
  // Two-factor sign-in (TOTP), decision D9.
  getMfaState(): Promise<MfaState>;
  enrollTotp(): Promise<TotpEnrollment>;
  verifyTotp(factorId: string, code: string): Promise<void>;
}

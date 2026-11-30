import type { AdminAccess, AdminCustomerDetail, AdminCustomerSummary, MfaState, TotpEnrollment } from "@/lib/domain/admin";

// GitHub #73/#74 (Epic #77): port for the admin console. Every check that
// matters (admin role, MFA level) is enforced server-side by the
// `admin-api` Edge Function; getAccess() only lets the UI show the right
// screen.
export interface AdminRepository {
  getAccess(): Promise<AdminAccess>;
  // GitHub #80: cheap role check (RPC `is_admin()`, no MFA) — only decides
  // whether the dashboard menu shows the admin link.
  isAdmin(): Promise<boolean>;
  searchCustomers(query: string): Promise<AdminCustomerSummary[]>;
  getCustomer(userId: string): Promise<AdminCustomerDetail | null>;
  // GitHub #75 (decision D10): courtesy access, audited by admin-api.
  grantAccess(userId: string, until: string, reason: string): Promise<void>;
  revokeAccessGrant(grantId: string, reason: string): Promise<void>;
  // Two-factor sign-in (TOTP), decision D9.
  getMfaState(): Promise<MfaState>;
  enrollTotp(): Promise<TotpEnrollment>;
  verifyTotp(factorId: string, code: string): Promise<void>;
}

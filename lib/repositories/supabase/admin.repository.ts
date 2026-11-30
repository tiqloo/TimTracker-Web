import { FunctionsHttpError, type SupabaseClient } from "@supabase/supabase-js";
import type { AdminRepository } from "../admin.repository";
import type { AdminAccess, AdminCustomerDetail, AdminCustomerSummary, MfaState } from "@/lib/domain/admin";
import { invokeAuthenticated } from "./invoke-authenticated.ts";

// GitHub #73/#74: adapter for the `admin-api` Edge Function
// (tiqloo/TimTracker#72) plus Supabase Auth's MFA API.
//
// admin-api answers errors as `{ error: "<code>" }`; this adapter turns
// them into AdminApiError so the UI can translate them (never shows
// server text, see #69).
export class AdminApiError extends Error {
  constructor(readonly code: string) {
    super(`admin-api: ${code}`);
    this.name = "AdminApiError";
  }
}

async function errorCode(error: unknown): Promise<string> {
  if (error instanceof FunctionsHttpError && error.context instanceof Response) {
    const body = await error.context.json().catch(() => null);
    if (body && typeof body.error === "string") return body.error;
    if (error.context.status === 401) return "unauthenticated";
  }
  return "internal";
}

const ACCESS_CODES = new Set<AdminAccess>(["forbidden", "mfa_required", "unauthenticated"]);

export function createSupabaseAdminRepository(client: SupabaseClient): AdminRepository {
  async function call<T>(body: Record<string, unknown>): Promise<T> {
    const {
      data: { session },
    } = await client.auth.getSession();
    if (!session) throw new AdminApiError("unauthenticated");
    const { data, error } = await invokeAuthenticated<T>(client, "admin-api", body);
    if (error) throw new AdminApiError(await errorCode(error));
    return data as T;
  }

  return {
    async getAccess() {
      try {
        await call<{ admin: true }>({ action: "whoami" });
        return "admin";
      } catch (err) {
        if (err instanceof AdminApiError && ACCESS_CODES.has(err.code as AdminAccess)) {
          return err.code as AdminAccess;
        }
        throw err;
      }
    },

    async isAdmin() {
      const { data, error } = await client.rpc("is_admin");
      if (error) throw error;
      return data === true;
    },

    async searchCustomers(query) {
      const data = await call<{ customers: AdminCustomerSummary[] }>({ action: "searchCustomers", query });
      return data.customers;
    },

    async getCustomer(userId) {
      try {
        const data = await call<{ customer: AdminCustomerDetail }>({ action: "getCustomer", userId });
        return data.customer;
      } catch (err) {
        if (err instanceof AdminApiError && err.code === "not_found") return null;
        throw err;
      }
    },

    async grantAccess(userId, until, reason) {
      await call({ action: "grantAccess", userId, until, reason });
    },

    async revokeAccessGrant(grantId, reason) {
      await call({ action: "revokeAccessGrant", grantId, reason });
    },

    async getMfaState(): Promise<MfaState> {
      const [factors, level] = await Promise.all([
        client.auth.mfa.listFactors(),
        client.auth.mfa.getAuthenticatorAssuranceLevel(),
      ]);
      if (factors.error) throw factors.error;
      if (level.error) throw level.error;
      const verified = factors.data.totp.find((factor) => factor.status === "verified");
      const current = level.data.currentLevel;
      return {
        verifiedFactorId: verified?.id ?? null,
        currentLevel: current === "aal1" ? "aal1" : current === "aal2" ? "aal2" : null,
      };
    },

    async enrollTotp() {
      // A previous, abandoned enrollment leaves an unverified factor that
      // would block a new one — remove those first.
      const factors = await client.auth.mfa.listFactors();
      if (factors.error) throw factors.error;
      for (const factor of factors.data.all) {
        if (factor.factor_type === "totp" && factor.status === "unverified") {
          const { error } = await client.auth.mfa.unenroll({ factorId: factor.id });
          if (error) throw error;
        }
      }
      const { data, error } = await client.auth.mfa.enroll({ factorType: "totp", friendlyName: "Tiqloo Admin" });
      if (error) throw error;
      return { factorId: data.id, qrCodeSvg: data.totp.qr_code, secret: data.totp.secret };
    },

    async verifyTotp(factorId, code) {
      const { error } = await client.auth.mfa.challengeAndVerify({ factorId, code });
      if (error) throw error;
    },
  };
}

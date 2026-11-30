// GitHub #73/#74 (Epic #77): admin console use cases.
import { cache } from "react";
import type { Repositories } from "@/lib/repositories/repositories";
import type { AdminAccess, AdminCustomerDetail, AdminCustomerSummary, MfaState, TotpEnrollment } from "@/lib/domain/admin";
import { ValidationError } from "../domain/application-error.ts";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// cache(): layout and page of one request share a single whoami call.
export const getAdminAccess = cache(async (repos: Repositories): Promise<AdminAccess> => repos.admin.getAccess());

// GitHub #80: only controls the menu link; any failure means "no link".
export const isCurrentUserAdmin = cache(async (repos: Repositories): Promise<boolean> => {
  try {
    return await repos.admin.isAdmin();
  } catch {
    return false;
  }
});

export async function searchAdminCustomers(repos: Repositories, query: string): Promise<AdminCustomerSummary[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];
  return repos.admin.searchCustomers(trimmed.slice(0, 200));
}

export async function getAdminCustomer(repos: Repositories, userId: string): Promise<AdminCustomerDetail | null> {
  if (!UUID_RE.test(userId)) return null;
  return repos.admin.getCustomer(userId);
}

export async function getAdminMfaState(repos: Repositories): Promise<MfaState> {
  return repos.admin.getMfaState();
}

export async function enrollAdminTotp(repos: Repositories): Promise<TotpEnrollment> {
  return repos.admin.enrollTotp();
}

export async function verifyAdminTotp(repos: Repositories, factorId: string, code: string): Promise<void> {
  const digits = code.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(digits)) throw new ValidationError("totp_format");
  await repos.admin.verifyTotp(factorId, digits);
}

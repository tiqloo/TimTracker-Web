// GitHub #73/#74 (Epic #77): admin console use cases.
import { cache } from "react";
import type { Repositories } from "@/lib/repositories/repositories";
import { MAX_GRANT_DAYS, type AdminAccess, type AdminCustomerDetail, type AdminCustomerSummary, type MfaState, type TotpEnrollment } from "../domain/admin.ts";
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

// GitHub #75: courtesy access. `untilIso` is the end instant chosen in the
// form; same limits as admin-api (future, at most MAX_GRANT_DAYS, reason
// 3–500 characters) so the admin gets a translated message instead of a
// rejected request.
export async function grantAdminAccess(
  repos: Repositories,
  userId: string,
  untilIso: string,
  reason: string,
  now: Date = new Date(),
): Promise<void> {
  const until = Date.parse(untilIso);
  if (!UUID_RE.test(userId)) throw new ValidationError("grant_customer");
  if (Number.isNaN(until) || until <= now.getTime() || until > now.getTime() + MAX_GRANT_DAYS * 86_400_000) {
    throw new ValidationError("grant_until");
  }
  const trimmed = reason.trim();
  if (trimmed.length < 3 || trimmed.length > 500) throw new ValidationError("grant_reason");
  await repos.admin.grantAccess(userId, new Date(until).toISOString(), trimmed);
}

export async function revokeAdminAccessGrant(repos: Repositories, grantId: string, reason: string): Promise<void> {
  if (!UUID_RE.test(grantId)) throw new ValidationError("grant_id");
  const trimmed = reason.trim();
  if (trimmed.length < 3 || trimmed.length > 500) throw new ValidationError("grant_reason");
  await repos.admin.revokeAccessGrant(grantId, trimmed);
}

// GitHub #73/#74 (Epic #77): domain model of the admin console.
import { canUseApp, type SubscriptionStatus } from "./subscription.ts";

export type AdminAccess = "admin" | "forbidden" | "mfa_required" | "unauthenticated";

export interface AdminCustomerSummary {
  userId: string;
  email: string;
  createdAt: string;
  subscriptionStatus: SubscriptionStatus | null;
  currentPeriodEnd: string | null;
}

export interface AdminCustomerDetail {
  userId: string;
  email: string;
  createdAt: string;
  lastSignInAt: string | null;
  emailConfirmed: boolean;
  subscription: {
    status: SubscriptionStatus;
    currentPeriodEnd: string | null;
    stripeCustomerId: string | null;
    updatedAt: string;
  } | null;
  lastAutomaticEntry: { startTime: string; endTime: string | null; updatedAt: string } | null;
  entriesLast7Days: number;
  projectCount: number;
  // GitHub #75: courtesy access grants, newest first (optional for
  // responses of an older admin-api).
  accessGrants?: AdminAccessGrant[];
}

export interface AdminAccessGrant {
  id: string;
  grantedUntil: string;
  reason: string;
  grantedByEmail: string | null;
  createdAt: string;
  revokedAt: string | null;
  revokeReason: string | null;
}

// Max. length of a courtesy access grant, same as admin-api.
export const MAX_GRANT_DAYS = 366;

export function isGrantActive(grant: AdminAccessGrant, now: Date): boolean {
  return grant.revokedAt === null && new Date(grant.grantedUntil) > now;
}

export function activeAccessGrant(detail: AdminCustomerDetail, now: Date): AdminAccessGrant | null {
  const active = (detail.accessGrants ?? []).filter((grant) => isGrantActive(grant, now));
  active.sort((a, b) => b.grantedUntil.localeCompare(a.grantedUntil));
  return active[0] ?? null;
}

export interface MfaState {
  // A verified TOTP factor the admin can be challenged with, if any.
  verifiedFactorId: string | null;
  currentLevel: "aal1" | "aal2" | null;
}

export interface TotpEnrollment {
  factorId: string;
  qrCodeSvg: string;
  secret: string;
}

// After this long without automatic tracking the Mac app is probably not
// running (uninstalled, signed out, Mac off) — worth a look in support.
export const APP_INACTIVE_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

export type CustomerHint =
  | "no_access"
  | "app_never_tracked"
  | "app_inactive"
  | "no_stripe_customer"
  | "email_unconfirmed";

export function customerHasAccess(detail: AdminCustomerDetail, now: Date): boolean {
  return canUseApp(
    {
      status: detail.subscription?.status ?? "none",
      currentPeriodEnd: detail.subscription?.currentPeriodEnd ?? null,
      accessGrantUntil: activeAccessGrant(detail, now)?.grantedUntil ?? null,
    },
    now,
  );
}

// Last moment the Mac app was seen working: end of the newest automatic
// entry, or its last sign of life while still open (same rule as #53/#67).
export function lastAppActivity(detail: AdminCustomerDetail): string | null {
  const entry = detail.lastAutomaticEntry;
  if (!entry) return null;
  if (entry.endTime) return entry.endTime;
  const start = new Date(entry.startTime).getTime();
  const updated = new Date(entry.updatedAt).getTime();
  return new Date(Math.max(start, updated)).toISOString();
}

// Support hints, most important first.
export function customerHints(detail: AdminCustomerDetail, now: Date): CustomerHint[] {
  const hints: CustomerHint[] = [];
  if (!customerHasAccess(detail, now)) hints.push("no_access");
  const activity = lastAppActivity(detail);
  if (activity === null) hints.push("app_never_tracked");
  else if (now.getTime() - new Date(activity).getTime() > APP_INACTIVE_AFTER_MS) hints.push("app_inactive");
  // Without a Stripe customer the billing portal cannot open (#69); the
  // customer has to subscribe via checkout.
  if (detail.subscription?.status !== "trialing" && !detail.subscription?.stripeCustomerId) hints.push("no_stripe_customer");
  if (!detail.emailConfirmed) hints.push("email_unconfirmed");
  return hints;
}

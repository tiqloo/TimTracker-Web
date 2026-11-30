import assert from "node:assert/strict";
import test from "node:test";
import { customerHasAccess, customerHints, lastAppActivity, type AdminCustomerDetail } from "./admin.ts";

const NOW = new Date("2026-11-28T12:00:00Z");

function detail(overrides: Partial<AdminCustomerDetail> = {}): AdminCustomerDetail {
  return {
    userId: "u1",
    email: "kunde@example.test",
    createdAt: "2026-11-01T00:00:00Z",
    lastSignInAt: null,
    emailConfirmed: true,
    subscription: { status: "active", currentPeriodEnd: "2026-12-28T00:00:00Z", stripeCustomerId: "cus_1", updatedAt: "2026-11-01T00:00:00Z" },
    lastAutomaticEntry: { startTime: "2026-11-28T08:00:00Z", endTime: "2026-11-28T10:00:00Z", updatedAt: "2026-11-28T10:00:00Z" },
    entriesLast7Days: 5,
    projectCount: 2,
    ...overrides,
  };
}

test("#74: a healthy paying customer has no hints", () => {
  assert.deepEqual(customerHints(detail(), NOW), []);
  assert.equal(customerHasAccess(detail(), NOW), true);
});

test("#74: canceled customer without Stripe customer (the #69 case)", () => {
  const d = detail({ subscription: { status: "canceled", currentPeriodEnd: null, stripeCustomerId: null, updatedAt: "2026-11-01T00:00:00Z" } });
  assert.deepEqual(customerHints(d, NOW), ["no_access", "no_stripe_customer"]);
});

test("#74: trial without Stripe customer is normal, not a hint", () => {
  const d = detail({ subscription: { status: "trialing", currentPeriodEnd: "2026-12-05T00:00:00Z", stripeCustomerId: null, updatedAt: "2026-11-01T00:00:00Z" } });
  assert.deepEqual(customerHints(d, NOW), []);
});

test("#74: app never tracked and app inactive", () => {
  assert.ok(customerHints(detail({ lastAutomaticEntry: null }), NOW).includes("app_never_tracked"));
  const old = detail({ lastAutomaticEntry: { startTime: "2026-11-20T08:00:00Z", endTime: "2026-11-20T09:00:00Z", updatedAt: "2026-11-20T09:00:00Z" } });
  assert.ok(customerHints(old, NOW).includes("app_inactive"));
});

test("#74: lastAppActivity uses the last sign of life of an open entry", () => {
  const open = detail({ lastAutomaticEntry: { startTime: "2026-11-28T08:00:00Z", endTime: null, updatedAt: "2026-11-28T11:59:00Z" } });
  assert.equal(lastAppActivity(open), "2026-11-28T11:59:00.000Z");
});

test("#74: no subscription row and unconfirmed email", () => {
  const d = detail({ subscription: null, emailConfirmed: false });
  assert.deepEqual(customerHints(d, NOW), ["no_access", "no_stripe_customer", "email_unconfirmed"]);
});

// GitHub #75: courtesy access grants
test("#75: an active grant gives access and is picked as the latest one", async () => {
  const { activeAccessGrant } = await import("./admin.ts");
  const d = detail({
    subscription: { status: "canceled", currentPeriodEnd: null, stripeCustomerId: null, updatedAt: "2026-11-01T00:00:00Z" },
    accessGrants: [
      { id: "g1", grantedUntil: "2026-12-10T00:00:00Z", reason: "a", grantedByEmail: null, createdAt: "2026-11-20T00:00:00Z", revokedAt: null, revokeReason: null },
      { id: "g2", grantedUntil: "2026-12-31T00:00:00Z", reason: "b", grantedByEmail: null, createdAt: "2026-11-25T00:00:00Z", revokedAt: "2026-11-26T00:00:00Z", revokeReason: "x" },
      { id: "g3", grantedUntil: "2026-12-20T00:00:00Z", reason: "c", grantedByEmail: null, createdAt: "2026-11-27T00:00:00Z", revokedAt: null, revokeReason: null },
    ],
  });
  assert.equal(activeAccessGrant(d, NOW)?.id, "g3");
  assert.equal(customerHasAccess(d, NOW), true);
  assert.ok(!customerHints(d, NOW).includes("no_access"));
});

test("#75: expired or revoked grants give no access", () => {
  const d = detail({
    subscription: null,
    accessGrants: [{ id: "g1", grantedUntil: "2026-11-27T00:00:00Z", reason: "a", grantedByEmail: null, createdAt: "2026-11-20T00:00:00Z", revokedAt: null, revokeReason: null }],
  });
  assert.equal(customerHasAccess(d, NOW), false);
});

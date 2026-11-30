import assert from "node:assert/strict";
import test from "node:test";
import { isCurrentUserAdmin, searchAdminCustomers, verifyAdminTotp } from "./admin.ts";
import type { Repositories } from "../repositories/repositories.ts";
import type { AdminRepository } from "../repositories/admin.repository.ts";

function repos(admin: Partial<AdminRepository>): Repositories {
  return { admin } as unknown as Repositories;
}

test("#80: menu link only for admins, failures mean no link", async () => {
  assert.equal(await isCurrentUserAdmin(repos({ isAdmin: async () => true })), true);
  assert.equal(await isCurrentUserAdmin(repos({ isAdmin: async () => false })), false);
  assert.equal(await isCurrentUserAdmin(repos({ isAdmin: async () => { throw new Error("rpc down"); } })), false);
});

test("#74: search needs at least 2 characters and trims", async () => {
  const calls: string[] = [];
  const r = repos({ searchCustomers: async (q) => { calls.push(q); return []; } });
  assert.deepEqual(await searchAdminCustomers(r, " a "), []);
  await searchAdminCustomers(r, "  kunde ");
  assert.deepEqual(calls, ["kunde"]);
});

test("#73: TOTP code must be 6 digits before it is sent", async () => {
  const calls: string[] = [];
  const r = repos({ verifyTotp: async (_id, code) => { calls.push(code); } });
  await assert.rejects(verifyAdminTotp(r, "f1", "12345"));
  await verifyAdminTotp(r, "f1", "123 456");
  assert.deepEqual(calls, ["123456"]);
});

test("#75: grantAdminAccess validates date window and reason before calling admin-api", async () => {
  const { grantAdminAccess, revokeAdminAccessGrant } = await import("./admin.ts");
  const calls: unknown[] = [];
  const r = repos({
    grantAccess: async (userId, until, reason) => { calls.push({ userId, until, reason }); },
    revokeAccessGrant: async (grantId, reason) => { calls.push({ grantId, reason }); },
  });
  const now = new Date("2026-11-30T12:00:00Z");
  const user = "11111111-1111-1111-1111-111111111111";
  await assert.rejects(grantAdminAccess(r, user, "2026-11-29T00:00:00Z", "Kulanz", now));
  await assert.rejects(grantAdminAccess(r, user, "2028-01-01T00:00:00Z", "Kulanz", now));
  await assert.rejects(grantAdminAccess(r, user, "2026-12-31T00:00:00Z", " x ", now));
  await grantAdminAccess(r, user, "2026-12-31T22:59:00Z", "  Zahlung hing ", now);
  await assert.rejects(revokeAdminAccessGrant(r, "not-a-uuid", "Grund"));
  await revokeAdminAccessGrant(r, "aaaaaaaa-0000-0000-0000-000000000001", " Abo wieder aktiv ");
  assert.deepEqual(calls, [
    { userId: user, until: "2026-12-31T22:59:00.000Z", reason: "Zahlung hing" },
    { grantId: "aaaaaaaa-0000-0000-0000-000000000001", reason: "Abo wieder aktiv" },
  ]);
});

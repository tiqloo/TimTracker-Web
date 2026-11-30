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

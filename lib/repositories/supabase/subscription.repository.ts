import type { SupabaseClient } from "@supabase/supabase-js";
import type { SubscriptionRepository } from "../subscription.repository";
import type { Subscription, SubscriptionStatus } from "@/lib/domain/subscription";
import { describeFunctionsError, invokeAuthenticated } from "./invoke-authenticated.ts";

interface SubscriptionRow {
  status: SubscriptionStatus;
  current_period_end: string | null;
}

// GitHub #75: newest active courtesy access grant of the signed-in user
// (RLS: own rows only). Deliberately tolerant — if only this extra read
// fails, there is simply no grant; the subscription read is unaffected.
async function activeAccessGrantUntil(client: SupabaseClient): Promise<string | null> {
  try {
    const { data, error } = await client
      .from("access_grants")
      .select("granted_until")
      .is("revoked_at", null)
      .gt("granted_until", new Date().toISOString())
      .order("granted_until", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return null;
    return (data as { granted_until: string } | null)?.granted_until ?? null;
  } catch {
    return null;
  }
}

export function createSupabaseSubscriptionRepository(
  client: SupabaseClient,
): SubscriptionRepository {
  return {
    async getCurrent() {
      const { data, error } = await client
        .from("subscriptions")
        .select("status, current_period_end")
        .maybeSingle();
      if (error) throw error;
      const row = (data as SubscriptionRow | null) ?? {
        status: "none" as SubscriptionStatus,
        current_period_end: null,
      };
      const result: Subscription = {
        status: row.status,
        currentPeriodEnd: row.current_period_end,
        accessGrantUntil: await activeAccessGrantUntil(client),
      };
      return result;
    },

    async openBillingPortal() {
      // Calls the SAME create-portal-session Edge Function already
      // deployed for Ticket 007 (supabase/functions/create-portal-session
      // in TimTracker-Starter) — no new backend endpoint for this.
      //
      // invokeAuthenticated(), not client.functions.invoke() directly —
      // see that helper's own comment: SupabaseClient.functions sends a
      // static publishable-key bearer token by default, never the
      // signed-in user's JWT, which this auth:"user"-gated function
      // rejects with a 401 that looks like an auth bug but isn't one
      // (real production incident, 2026-08-31, see
      // docs/audit-findings.md in TimTracker-Starter).
      const { data, error } = await invokeAuthenticated<{ url: string }>(
        client,
        "create-portal-session",
      );
      if (error) throw await describeFunctionsError(error);
      if (!data?.url) throw new Error("create-portal-session returned no url");
      return data.url;
    },

    async startCheckout() {
      // create-checkout-session is auth:"user"-gated exactly like
      // create-portal-session, so it needs the same explicit bearer token.
      const { data, error } = await invokeAuthenticated<{ url: string }>(
        client,
        "create-checkout-session",
      );
      if (error) throw await describeFunctionsError(error);
      if (!data?.url) throw new Error("create-checkout-session returned no url");
      return data.url;
    },
  };
}

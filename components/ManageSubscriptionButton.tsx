"use client";

// The "Abo verwalten" action itself — a Client Component (same reasoning
// as ProjectsClient.tsx/SettingsClient.tsx: needs to show a pending state
// and surface an error inline rather than crash the page) that calls
// manageSubscription(repos) (lib/application/billing.ts, already existed
// since the skeleton phase — it wraps the SAME create-portal-session Edge
// Function built for Ticket 007) and redirects the browser to the
// returned Stripe portal URL.
//
// NOT fully end-to-end testable against the local Docker stack in this
// phase — create-portal-session is a real Supabase Edge Function that
// talks to Stripe with a real/test-mode secret key (Ticket 013), neither
// of which the local stack has configured. What IS verified: the button
// calls manageSubscription() correctly and shows a translated error
// instead of crashing (GitHub #69: the Edge Function's own text goes to
// the console only) — see the Phase 1e ticket section for the exact local test
// result.
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { manageSubscription } from "@/lib/application/billing";
import { getRepositories } from "@/lib/application/client";
import { manageSubscriptionButton, t, type Lang } from "@/lib/i18n";
import { primaryButtonClass } from "@/lib/ui/button-styles";
import { errorMessageClass } from "@/lib/ui/status-styles";
import { errorFeedbackProps } from "@/lib/ui/feedback";

// Ticket 048: lib/ui/status-styles.ts (--danger token) — was locally
// defined before this ticket's status-token consolidation pass.
const errorClass = errorMessageClass;

export function ManageSubscriptionButton({ lang }: { lang: Lang }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    setPending(true);
    try {
      const repos = getRepositories();
      const url = await manageSubscription(repos);
      window.location.href = url;
      // Deliberately no setPending(false) on the success path — the
      // browser is navigating away, and resetting it first would let the
      // button flash back to its enabled state during that navigation.
    } catch (err) {
      // GitHub #69: the Edge Function's response text is German-only and
      // meant for diagnosis, not for users — log it, show the translated
      // message in the user's language instead.
      console.error(err);
      setError(t(lang, manageSubscriptionButton.error));
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div>
        <button
          type="button"
          onClick={handleClick}
          disabled={pending}
          className={primaryButtonClass}
        >
          {pending ? t(lang, manageSubscriptionButton.opening) : t(lang, manageSubscriptionButton.manage)}
          {!pending && <ExternalLink size={16} strokeWidth={1.8} aria-hidden="true" />}
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {pending ? t(lang, manageSubscriptionButton.opening) : ""}
      </span>
      {error && <p {...errorFeedbackProps} className={errorClass}>{error}</p>}
    </div>
  );
}

// GitHub #74: customer detail. Opening it is recorded in the admin audit
// log by the admin-api Edge Function.
import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getRepositories } from "@/lib/application/server";
import { getEffectiveLanguageCode } from "@/lib/application/language";
import { getAdminCustomer } from "@/lib/application/admin";
import { activeAccessGrant, customerHasAccess, customerHints, lastAppActivity, type AdminCustomerDetail } from "@/lib/domain/admin";
import { AccessGrantPanel } from "@/components/admin/AccessGrantPanel";
import { languageCodeToLocale } from "@/lib/domain/language";
import { calendarDayInTimeZone, PRODUCT_TIME_ZONE } from "@/lib/domain/calendar-day";
import { formatFullDate, formatTime } from "@/lib/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { admin, billing, t } from "@/lib/i18n";
import { ink, tint } from "@/lib/ui/colorful";

// Stripe test and live mode have different dashboard URLs; until live
// mode is activated the default points to test mode.
const STRIPE_DASHBOARD_URL = process.env.NEXT_PUBLIC_STRIPE_DASHBOARD_URL ?? "https://dashboard.stripe.com/test";

function currentTime(): Date {
  return new Date();
}

export default async function AdminCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const repos = await getRepositories();
  const headerList = await headers();
  const lang = await getEffectiveLanguageCode(repos, headerList.get("accept-language"));
  const locale = languageCodeToLocale(lang);
  const { id } = await params;

  let customer: AdminCustomerDetail | null = null;
  let failed = false;
  try {
    customer = await getAdminCustomer(repos, id);
  } catch (err) {
    console.error(err);
    failed = true;
  }

  const back = (
    <Link href="/admin" className="inline-flex w-fit items-center gap-1 text-sm text-brand hover:underline">
      <ArrowLeft size={14} aria-hidden="true" />
      {t(lang, admin.backToSearch)}
    </Link>
  );

  if (!customer) {
    return (
      <div className="flex flex-col gap-4">
        {back}
        <p role={failed ? "alert" : undefined} className="text-sm text-text-secondary">
          {t(lang, failed ? admin.loadError : admin.customerNotFound)}
        </p>
      </div>
    );
  }

  const now = currentTime();
  const hasAccess = customerHasAccess(customer, now);
  const hints = customerHints(customer, now);
  const activity = lastAppActivity(customer);
  const grant = activeAccessGrant(customer, now);
  const defaultUntilDay = calendarDayInTimeZone(new Date(now.getTime() + 14 * 86_400_000), PRODUCT_TIME_ZONE);
  const sub = customer.subscription;
  // GitHub #80: server-rendered on Vercel (UTC) — show German time.
  const dateTime = (iso: string) =>
    `${formatFullDate(iso, locale, PRODUCT_TIME_ZONE)}, ${formatTime(iso, locale, "24h", PRODUCT_TIME_ZONE)}`;

  return (
    <div className="flex flex-col gap-6">
      {back}
      <PageHeader
        title={customer.email}
        subtitle={
          <>
            {t(lang, admin.signedUp).replace("{d}", formatFullDate(customer.createdAt, locale, PRODUCT_TIME_ZONE))}
            {customer.lastSignInAt && <> · {t(lang, admin.lastSignIn).replace("{d}", dateTime(customer.lastSignInAt))}</>}
          </>
        }
      />

      <section
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
        style={{ background: tint(hasAccess ? "--success" : "--danger", 12) }}
      >
        <div className="flex flex-col gap-1">
          <p className="text-sm" style={{ color: ink(hasAccess ? "--success" : "--danger") }}>{t(lang, admin.access)}</p>
          <p className="text-2xl font-semibold">{t(lang, hasAccess ? admin.accessYes : admin.accessNo)}</p>
          <p className="text-sm text-text-secondary">
            {t(lang, admin.subscription)}: {sub ? t(lang, billing.statusLabels[sub.status]) : t(lang, admin.noSubscription)}
            {sub?.currentPeriodEnd && <> · {t(lang, admin.periodEnd).replace("{d}", formatFullDate(sub.currentPeriodEnd, locale, PRODUCT_TIME_ZONE))}</>}
          </p>
          {grant && (
            <p className="text-sm font-medium" style={{ color: ink("--success") }}>
              {t(lang, admin.grantActiveUntil).replace("{d}", formatFullDate(grant.grantedUntil, locale, PRODUCT_TIME_ZONE))}
            </p>
          )}
        </div>
        {sub?.stripeCustomerId ? (
          <a
            href={`${STRIPE_DASHBOARD_URL}/customers/${encodeURIComponent(sub.stripeCustomerId)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-sm font-medium hover:border-foreground/30"
          >
            {t(lang, admin.openInStripe)}
            <ExternalLink size={14} aria-hidden="true" />
          </a>
        ) : (
          <span className="text-sm text-text-secondary">{t(lang, admin.noStripeCustomer)}</span>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard token="--brand" label={t(lang, admin.lastAppActivity)} value={activity ? dateTime(activity) : t(lang, admin.never)} />
        <StatCard token="--chart-project" label={t(lang, admin.entriesLast7Days)} value={String(customer.entriesLast7Days)} />
        <StatCard token="--chart-standard" label={t(lang, admin.projects)} value={String(customer.projectCount)} />
      </div>

      <section className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-5">
        <h2 className="text-base font-semibold">{t(lang, admin.hintsTitle)}</h2>
        {hints.length === 0 ? (
          <p className="text-sm text-text-secondary">{t(lang, admin.noHints)}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {hints.map((hint) => (
              <li key={hint} className="rounded-xl px-3 py-2 text-sm" style={{ background: tint("--warning", 14), color: ink("--warning") }}>
                {t(lang, admin.hints[hint])}
              </li>
            ))}
          </ul>
        )}
      </section>

      <AccessGrantPanel
        lang={lang}
        locale={locale}
        userId={customer.userId}
        grants={customer.accessGrants ?? []}
        defaultUntilDay={defaultUntilDay}
        nowIso={now.toISOString()}
      />

      <p className="text-xs text-text-secondary">{t(lang, admin.auditNote)}</p>
    </div>
  );
}

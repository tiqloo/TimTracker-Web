// GitHub #74: customer search (GET form, ?q=…).
import Link from "next/link";
import { headers } from "next/headers";
import { Search } from "lucide-react";
import { getRepositories } from "@/lib/application/server";
import { getEffectiveLanguageCode } from "@/lib/application/language";
import { searchAdminCustomers } from "@/lib/application/admin";
import { languageCodeToLocale } from "@/lib/domain/language";
import { PRODUCT_TIME_ZONE } from "@/lib/domain/calendar-day";
import { formatFullDate } from "@/lib/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { admin, billing, t } from "@/lib/i18n";
import { primaryButtonClass } from "@/lib/ui/button-styles";

export default async function AdminSearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const repos = await getRepositories();
  const headerList = await headers();
  const lang = await getEffectiveLanguageCode(repos, headerList.get("accept-language"));
  const locale = languageCodeToLocale(lang);
  const raw = (await searchParams).q;
  const query = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 200);

  let customers: Awaited<ReturnType<typeof searchAdminCustomers>> | null = null;
  let failed = false;
  if (query.trim().length >= 2) {
    try {
      customers = await searchAdminCustomers(repos, query);
    } catch (err) {
      console.error(err);
      failed = true;
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t(lang, admin.pageTitle)} />
      <form method="get" className="flex flex-col gap-2">
        <label htmlFor="admin-search" className="text-sm font-medium">{t(lang, admin.searchLabel)}</label>
        <div className="flex flex-wrap gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-line bg-surface px-4">
            <Search size={16} strokeWidth={1.8} aria-hidden="true" className="text-text-secondary" />
            <input
              id="admin-search"
              name="q"
              type="search"
              defaultValue={query}
              minLength={2}
              placeholder={t(lang, admin.searchPlaceholder)}
              className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none"
            />
          </div>
          <button type="submit" className={primaryButtonClass}>{t(lang, admin.searchSubmit)}</button>
        </div>
        <p className="text-xs text-text-secondary">{t(lang, admin.searchHint)}</p>
      </form>

      {failed && <p role="alert" className="text-sm text-danger">{t(lang, admin.loadError)}</p>}

      {customers && customers.length === 0 && <p className="text-sm text-text-secondary">{t(lang, admin.noResults)}</p>}

      {customers && customers.length > 0 && (
        <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-surface">
          {customers.map((customer) => (
            <li key={customer.userId}>
              <Link
                href={`/admin/kunden/${customer.userId}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition-colors hover:bg-paper sm:grid-cols-[minmax(0,1fr)_160px_160px]"
              >
                <span className="truncate text-sm font-medium">{customer.email}</span>
                <span className="text-sm text-text-secondary">
                  {t(lang, billing.statusLabels[customer.subscriptionStatus ?? "none"])}
                </span>
                <span className="hidden text-sm text-text-secondary sm:block">{formatFullDate(customer.createdAt, locale, PRODUCT_TIME_ZONE)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

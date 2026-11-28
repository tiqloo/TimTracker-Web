import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { getRepositories } from "@/lib/application/server";
import { getHistory, isoToday } from "@/lib/application/dashboard";
import { getActiveWorkspaceTimeZone, getActiveWorkspaceWeekStart } from "@/lib/application/workspace";
import { getSubscriptionStatus } from "@/lib/application/billing";
import { getEffectiveLanguageCode } from "@/lib/application/language";
import { languageCodeToLocale } from "@/lib/domain/language";
import { canUseApp } from "@/lib/domain/subscription";
import {
  addDaysIso,
  formatDayLabel,
  resolveHistoryRange,
  startOfMonthIso,
  startOfWeekIso,
  startOfYearIso,
} from "@/lib/format";
import { buildHistoryOverview, groupDaysByWeek, weeklyTotals } from "@/lib/domain/history-overview";
import { HistoryDateRangePicker } from "@/components/HistoryDateRangePicker";
import { HistoryProjectSelect } from "@/components/history/HistoryProjectSelect";
import {
  chipActive,
  chipBase,
  chipIdle,
  chipSelected,
  HistoryHeatCalendar,
  HistoryHero,
  HistoryStatCards,
  HistoryUnassignedHint,
  HistoryWeekList,
} from "@/components/history/HistoryOverview";
import { AccessGate } from "@/components/AccessGate";
import { history, projects as projectsI18n, t, type Translated } from "@/lib/i18n";

// "Historie" — past days for a selectable period, plus CSV/PDF export of
// the same period. GitHub #59 (2026-11-28): colourful layout with key
// figures, weekly bars, a month heat calendar and a week-grouped day list
// (components/history/*); previously flat rows mirroring HistoryLogView.swift. Period selection used to be plain GET links/a
// native <form> only (no client-side date-picker) per Ticket 018 — "keep
// it simple" beats a fancy half-finished picker — Ticket 043 keeps that
// spirit for the four presets (still plain <Link>s, zero JS) but adds a
// real calendar-grid picker (components/HistoryDateRangePicker.tsx) for
// the free/custom range, plus a project filter that narrows both the day
// list and the chart. See that component's own header comment for why a
// hand-rolled grid instead of a dependency, and this file's projectQuery
// helper below for how the filter is threaded through every link/form/
// export URL on this page.
// Ticket 185 (selbst gefunden): browser-tab title.
export async function generateMetadata(): Promise<Metadata> {
  const repos = await getRepositories();
  const headerList = await headers();
  const lang = await getEffectiveLanguageCode(repos, headerList.get("accept-language"));
  return { title: t(lang, history.pageTitle) };
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string; project?: string }>;
}) {
  const repos = await getRepositories();
  const headerList = await headers();
  // GitHub #56: independent reads start together instead of one after another.
  // The project list is read up front as well (see the Ticket 043 comment
  // below for how it is used); a blocked user simply never renders it.
  const [lang, subscription, timeZone, weekStart, params, allProjects] = await Promise.all([
    getEffectiveLanguageCode(repos, headerList.get("accept-language")),
    // Same access gate as "Heute" (app/(dashboard)/page.tsx) — reused
    // verbatim, not reimplemented.
    getSubscriptionStatus(repos),
    getActiveWorkspaceTimeZone(repos),
    getActiveWorkspaceWeekStart(repos),
    searchParams,
    repos.projects.getAll(),
  ]);
  const locale = languageCodeToLocale(lang);
  if (!canUseApp(subscription)) {
    return <AccessGate title={t(lang, history.pageTitle)} status={subscription.status} lang={lang} />;
  }

  const today = isoToday(new Date(), timeZone);
  const { from, to } = resolveHistoryRange(today, params);

  // Ticket 043 project filter. Validated against the real project list
  // (repos.projects.getAll() — every real, non-system project, archived
  // included per Ticket 001's "archiving isn't deletion" rule, see that
  // repository's own comment) rather than trusted as-is: a stale or
  // tampered `project` query param falls back to "all projects" instead
  // of silently producing a confusing "filtered to nothing" page.
  const requestedProjectId = params.project?.trim() || undefined;
  const activeProject = requestedProjectId
    ? allProjects.find((project) => project.id === requestedProjectId)
    : undefined;
  const projectId = activeProject?.id;
  // Appended to every preset link / export link below so switching a
  // preset or exporting never silently drops the active project filter.
  const projectQuery = projectId ? `&project=${encodeURIComponent(projectId)}` : "";

  const breakdowns = await getHistory(repos, from, to, projectId);
  // GitHub #59: colourful layout — key figures, weekly bars, month heat
  // calendar and a week-grouped day list, all computed from `breakdowns`.
  const overview = buildHistoryOverview(breakdowns);
  const weekGroups = groupDaysByWeek(breakdowns, weekStart);
  const weeks = weeklyTotals(breakdowns, to, 6, weekStart);
  const maxDaySeconds = overview.longestDay?.seconds ?? 0;
  const latestUnassignedDay = breakdowns
    .filter((day) => day.unassignedSeconds > 0)
    .map((day) => day.day)
    .sort()
    .at(-1);

  const presets: { label: Translated; from: string; to: string }[] = [
    { label: history.last30DaysShort, from: addDaysIso(today, -29), to: today },
    { label: history.weekShort, from: startOfWeekIso(today, weekStart), to: today },
    { label: history.monthShort, from: startOfMonthIso(today), to: today },
    { label: history.yearShort, from: startOfYearIso(today), to: today },
  ];
  const activePreset = presets.find((preset) => preset.from === from && preset.to === to);
  const periodLabel = activePreset
    ? `${t(lang, activePreset.label)} · ${formatDayLabel(from, locale)} – ${formatDayLabel(to, locale)}`
    : `${formatDayLabel(from, locale)} – ${formatDayLabel(to, locale)}`;

  const activeProjects = allProjects.filter((project) => !project.isArchived);
  const archivedProjects = allProjects.filter((project) => project.isArchived);

  return (
    <main className="flex animate-content-fade-in flex-col gap-5 py-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-[34px] font-semibold tracking-tight">{t(lang, history.pageTitle)}</h1>
        <p className="text-sm text-text-secondary">
          {periodLabel}
          {activeProject && ` · ${activeProject.name}`}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {presets.map((preset) => {
          const isActive = preset === activePreset;
          return (
            <Link
              key={preset.label.de}
              href={`/dashboard/history?from=${preset.from}&to=${preset.to}${projectQuery}`}
              aria-current={isActive ? "page" : undefined}
              className={`${chipBase} ${isActive ? chipActive : chipIdle}`}
            >
              {t(lang, preset.label)}
            </Link>
          );
        })}
        <HistoryDateRangePicker
          from={from}
          to={to}
          projectId={projectId}
          lang={lang}
          locale={locale}
          triggerLabel={t(lang, history.periodShort)}
          active={!activePreset}
          triggerClassName={`${chipBase} ${chipIdle} data-[active=true]:border-brand data-[active=true]:bg-brand data-[active=true]:text-white`}
        />
        <HistoryProjectSelect
          from={from}
          to={to}
          projectId={projectId}
          activeProjects={activeProjects.map(({ id, name }) => ({ id, name }))}
          archivedProjects={archivedProjects.map(({ id, name }) => ({ id, name }))}
          labels={{
            allProjects: t(lang, history.allProjects),
            active: t(lang, projectsI18n.activeProjects),
            archived: t(lang, projectsI18n.archivedProjects),
            archivedSuffix: t(lang, projectsI18n.archived),
            project: t(lang, history.project),
          }}
          className={`${chipBase} ${projectId ? chipSelected : `${chipIdle} bg-surface`} pr-7`}
        />
        <details className="relative ml-auto">
          <summary className={`${chipBase} ${chipIdle} cursor-pointer list-none`}>{t(lang, history.export)} ▾</summary>
          <div className="absolute right-0 z-10 mt-2 flex w-56 flex-col rounded-xl border border-line bg-surface p-1 text-sm shadow-[0_4px_16px_-4px_rgba(24,24,23,0.12)]">
            <a href={`/dashboard/history/export?from=${from}&to=${to}${projectQuery}`} className="rounded-lg px-3 py-2 hover:bg-paper">
              {t(lang, history.exportCsv)}
            </a>
            <a href={`/dashboard/history/export/pdf?from=${from}&to=${to}${projectQuery}`} className="rounded-lg px-3 py-2 hover:bg-paper">
              {t(lang, history.exportPdf)}
            </a>
          </div>
        </details>
      </div>

      <HistoryHero overview={overview} weeks={weeks} periodLabel={activePreset ? t(lang, activePreset.label) : `${formatDayLabel(from, locale)} – ${formatDayLabel(to, locale)}`} locale={locale} lang={lang} />
      <HistoryStatCards overview={overview} locale={locale} lang={lang} />

      {overview.activeDays === 0 ? (
        <p className="text-sm text-text-secondary">
          {t(lang, projectId ? history.noActivityFiltered : history.noActivity)}
        </p>
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-[230px_minmax(0,1fr)]">
          <HistoryHeatCalendar breakdowns={breakdowns} toDay={to} today={today} locale={locale} lang={lang} />
          <HistoryWeekList groups={weekGroups} maxDaySeconds={maxDaySeconds} today={today} locale={locale} lang={lang} />
        </div>
      )}

      {latestUnassignedDay && overview.unassignedSeconds > 0 && (
        <HistoryUnassignedHint unassignedSeconds={overview.unassignedSeconds} targetDay={latestUnassignedDay} locale={locale} lang={lang} />
      )}
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { AccessGate } from "@/components/AccessGate";
import { HistoryChart } from "@/components/HistoryChart";
import { HistoryDateRangePicker } from "@/components/HistoryDateRangePicker";
import { HistoryProjectDistribution } from "@/components/HistoryProjectDistribution";
import { HistoryProjectSelect } from "@/components/history/HistoryProjectSelect";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { chipActive, chipBase, chipIdle, chipSelected } from "@/lib/ui/colorful";
import { getSubscriptionStatus } from "@/lib/application/billing";
import { getEntriesForRange, getHistory, isoToday } from "@/lib/application/dashboard";
import { getEffectiveLanguageCode } from "@/lib/application/language";
import { getRepositories } from "@/lib/application/server";
import { getActiveWorkspaceTimeZone, getActiveWorkspaceWeekStart } from "@/lib/application/workspace";
import { languageCodeToLocale } from "@/lib/domain/language";
import { canUseApp } from "@/lib/domain/subscription";
import { buildHistorySummary, buildProjectTimeTotals } from "@/lib/domain/history-insights";
import { addDaysIso, buildChartBars, formatDayLabel, formatDuration, resolveChartGranularity, resolveHistoryRange, startOfMonthIso, startOfWeekIso, startOfYearIso } from "@/lib/format";
import { history, t, type Translated } from "@/lib/i18n";

function currentTime(): Date { return new Date(); }

// Ticket 185 (selbst gefunden): browser-tab title.
export async function generateMetadata(): Promise<Metadata> {
  const repos = await getRepositories();
  const headerList = await headers();
  const lang = await getEffectiveLanguageCode(repos, headerList.get("accept-language"));
  return { title: t(lang, history.analyticsTitle) };
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; project?: string }> }) {
  const repos = await getRepositories();
  const headerList = await headers();
  // GitHub #56: independent reads start together instead of one after another.
  const [lang, subscription, timeZone, weekStart, params, allProjects] = await Promise.all([
    getEffectiveLanguageCode(repos, headerList.get("accept-language")),
    getSubscriptionStatus(repos),
    getActiveWorkspaceTimeZone(repos),
    getActiveWorkspaceWeekStart(repos),
    searchParams,
    repos.projects.getAll(),
  ]);
  const locale = languageCodeToLocale(lang);
  if (!canUseApp(subscription)) return <AccessGate title={t(lang, history.analyticsTitle)} status={subscription.status} lang={lang} />;

  const today = isoToday(new Date(), timeZone);
  const { from, to } = resolveHistoryRange(today, params);
  const requestedProjectId = params.project?.trim();
  const activeProject = requestedProjectId ? allProjects.find((project) => project.id === requestedProjectId) : undefined;
  const projectId = activeProject?.id;
  const projectQuery = projectId ? `&project=${encodeURIComponent(projectId)}` : "";
  const [breakdowns, entries] = await Promise.all([getHistory(repos, from, to, projectId), getEntriesForRange(repos, from, to, projectId)]);
  const projectTotals = buildProjectTimeTotals(entries, allProjects, currentTime(), timeZone);
  const summary = buildHistorySummary(breakdowns, projectTotals);
  const granularity = resolveChartGranularity(from, to);
  const chartBars = buildChartBars(breakdowns, from, to, granularity);
  const presets: { label: Translated; from: string; to: string }[] = [
    { label: history.last30DaysShort, from: addDaysIso(today, -29), to: today },
    { label: history.weekShort, from: startOfWeekIso(today, weekStart), to: today },
    { label: history.monthShort, from: startOfMonthIso(today), to: today },
    { label: history.yearShort, from: startOfYearIso(today), to: today },
  ];
  const activeProjects = allProjects.filter((project) => !project.isArchived);

  const activePreset = presets.find((preset) => preset.from === from && preset.to === to);

  return (
    // Colourful layout (#61): same header, chips and cards as Historie/Heute.
    <main className="flex animate-content-fade-in flex-col gap-5 py-8">
      <PageHeader
        title={t(lang, history.analyticsTitle)}
        subtitle={<>{t(lang, history.analyticsDescription)} · {formatDayLabel(from, locale)} – {formatDayLabel(to, locale)}{activeProject && ` · ${activeProject.name}`}</>}
      />

      <div className="flex flex-wrap items-center gap-2">
        {presets.map((preset) => {
          const isActive = preset === activePreset;
          return (
            <Link
              key={preset.label.de}
              href={`/dashboard/analytics?from=${preset.from}&to=${preset.to}${projectQuery}`}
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
          basePath="/dashboard/analytics"
          triggerLabel={t(lang, history.periodShort)}
          active={!activePreset}
          triggerClassName={`${chipBase} ${chipIdle} data-[active=true]:border-brand data-[active=true]:bg-brand data-[active=true]:text-white`}
        />
        <HistoryProjectSelect
          from={from}
          to={to}
          projectId={projectId}
          basePath="/dashboard/analytics"
          activeProjects={activeProjects.map(({ id, name }) => ({ id, name }))}
          archivedProjects={[]}
          labels={{
            allProjects: t(lang, history.allProjects),
            active: t(lang, history.allProjects),
            archived: "",
            archivedSuffix: "",
            project: t(lang, history.project),
          }}
          className={`${chipBase} ${projectId ? chipSelected : `${chipIdle} bg-surface`} pr-7`}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard token="--brand" label={t(lang, history.totalHours)} value={formatDuration(summary.totalSeconds, locale)} />
        <StatCard token="--success" label={t(lang, history.averagePerDay)} value={formatDuration(summary.averageSecondsPerActiveDay, locale)} />
        <StatCard token="--warning" label={t(lang, history.projectCount)} value={String(summary.projectCount)} />
      </div>
      <HistoryChart bars={chartBars} granularity={granularity} lang={lang} activeProjectName={activeProject?.name} activeProjectColor={activeProject?.colorHex} />
      <HistoryProjectDistribution totals={projectTotals} locale={locale} lang={lang} />
    </main>
  );
}

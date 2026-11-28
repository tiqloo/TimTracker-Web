"use client";

// Shared day-detail rendering — hero automatic-time number, a visual
// day-timeline, and the flat chronological entry list. Used by both
// app/(dashboard)/dashboard/page.tsx ("Heute") and
// app/(dashboard)/dashboard/history/[day]/page.tsx (an arbitrary past day):
// the spec (Ticket 001/003 in TimTracker-Starter, Ticket 018 itself) says a
// past day should render in the SAME layout as "Heute", not a separate
// design.
// Takes already-fetched data as props (not a Repositories instance), so it
// stays usable from any Server Component regardless of which application
// function fetched the initial data (getTodayBreakdown/getTodayEntries vs.
// getBreakdownForDay/getEntriesForDay) — a Server Component can render a
// Client Component directly with serializable props, which is all
// breakdown/entries/nowMs/lang are.
//
// Redesigned for Ticket 033 (TimTracker-Starter repo): previously three
// equal-weight SummaryTiles (grid-cols-3, identical typography) followed by
// a flat `ul` of Start–Ende/Dauer rows and nothing else — user feedback
// (quoted in the ticket) called this "too little happens visually" and
// asked for Automatikzeit gesamt to become a dominant hero number with a
// segmented visual timeline underneath. The three numbers' underlying data
// (breakdown.totalSeconds/projectSeconds/unassignedSeconds) and the entry
// list's data (entries, formatTime/formatDuration) are UNCHANGED — this is
// a pure display restructuring, no new formulas.
//
// Ticket 040 (TimTracker-Starter repo): the timeline's "project" segments
// (both the bar and the entry-list dot) now color themselves with the
// actual project's own `colorHex` instead of a flat shared token — see
// segmentColorVar()/`projectColors` prop below. Layout is otherwise
// unchanged; this ticket deliberately owns color logic only, not another
// restructuring pass on top of Ticket 033's finished layout.
//
// Promoted from a plain presentational (Server-renderable) component to a
// Client Component for Ticket 034 ("Nicht zugeordnete Zeit" -> Projekt
// zuordnen): the AK requires the timeline AND the hero/secondary numbers to
// update immediately after a successful assign, without a full page
// reload — that needs local React state (entries/breakdown), which needs
// "use client". The `breakdown`/`entries` props below are now only the
// INITIAL server-fetched values (still fetched exactly as before by each
// caller's Server Component) — see the useState calls below.
//
// Ticket 044 (follow-up to 033): adds an OPTIONAL goal-progress caption +
// thin bar directly under the hero number, driven by the new
// `dailyGoalHours` prop — only "Heute" passes it (see that prop's own
// comment below for why), everything else about this component's shape
// is unchanged.
import { useEffect, useState } from "react";
import { formatDuration, formatTime } from "@/lib/format";
import type { DailyBreakdown, TimeEntry } from "@/lib/domain/time-entry";
import type { Project } from "@/lib/domain/project";
import { languageCodeToLocale } from "@/lib/domain/language";
import { getRepositories } from "@/lib/application/client";
import { listProjects } from "@/lib/application/projects";
import type { LastAutomaticActivity, WeekComparison } from "@/lib/application/dashboard";
import Link from "next/link";
import type { WorkspaceTimeFormat } from "@/lib/application/workspace";
import { AssignTimeAction } from "@/components/AssignTimeAction";
import { EditTimeEntryAction } from "@/components/EditTimeEntryAction";
import { DeleteTimeEntryAction } from "@/components/DeleteTimeEntryAction";
import { AddTimeEntryAction } from "@/components/AddTimeEntryAction";
import { computeDailyGoalProgress } from "@/lib/domain/daily-goal";
import { ink, tint } from "@/lib/ui/colorful";
import { StatCard } from "@/components/ui/StatCard";
// Ticket 195: reuses the SAME union-of-overlapping-intervals aggregation
// (Ticket 086) the server side already uses for every authoritative
// breakdown (getBreakdown()/export/team-times/analytics) — this
// component's own local recompute-after-a-mutation logic used to sum
// each entry's duration independently (fine when the only possible
// mutation was Ticket 034's single-field project reassignment, which can
// never create or change an overlap). Now that entries can be freely
// edited/created, two entries genuinely CAN end up overlapping, and the
// local numbers must agree with what a page reload / export / team-times
// would show for the exact same data — no second, drifting formula.
import { buildDailyBreakdowns } from "@/lib/domain/time-entry-aggregation.ts";
import {
  dayDetail,
  dayDetailSegmentTooltip,
  dailyGoalProgressLabel,
  weekComparisonLabel,
  t,
  type Lang,
} from "@/lib/i18n";

// The two system pseudo-projects seeded by supabase/migrations/0001_init.sql
// / 0004_time_entries_project_fk.sql in TimTracker-Starter — every
// time_entries row belongs to one of these two, or a real customer project.
// Same constants Domain/Models/Project.swift uses
// (standardProjectID/pauseProjectID) and the matching constants in
// lib/repositories/supabase/time-entries.repository.ts. Duplicated here as
// literals rather than imported — same precedent as
// lib/application/export.ts's SYSTEM_PROJECT_NAMES map, which does the
// same thing for the same reason: components/ sits one layer above
// lib/application/*, and the Hexagonal boundary (CLAUDE.md) means it must
// never reach into lib/repositories/supabase/* (an adapter) directly.
// These two well-known IDs are effectively part of the domain contract,
// not adapter internals — keep in sync if they ever change.
const STANDARD_PROJECT_ID = "00000000-0000-0000-0000-000000000001";
const PAUSE_PROJECT_ID = "00000000-0000-0000-0000-000000000002";

// Below this width a segment stops being legibly hoverable — the Ticket
// 033 edge case ("sehr viele kurze Einträge... Mindestbreite pro Segment
// mit Tooltip"). Applied as a CSS `minWidth` floor on top of a
// flex-grow-proportional width, not a hard pixel layout, so a normal day
// with few, long entries still fills the full available width exactly
// proportionally — only a day with many short entries starts overflowing
// (into the surrounding `overflow-x-auto`) once minWidths stop fitting.
const MIN_SEGMENT_WIDTH_PX = 10;
const MIN_GAP_WIDTH_PX = 3;

type SegmentKind = "auto" | "project" | "pause";

function segmentKind(entry: TimeEntry): SegmentKind {
  if (entry.projectId === PAUSE_PROJECT_ID) return "pause";
  if (entry.projectId === STANDARD_PROJECT_ID) return "auto";
  return "project";
}

// --chart-standard (blue) / --chart-project (orange) are the established,
// reused-everywhere tokens for automatic vs. project time (see
// components/HistoryChart.tsx and app/page.tsx's marketing-homepage
// DayTimeline, which already renders this exact three-way color language:
// auto = --chart-standard, project = --chart-project, anything else =
// the neutral --line hairline token). Pause reuses that same neutral
// --line token rather than inventing a third accent color — consistent
// with how the homepage's "idle" gap segments already use it for "not
// tracked work" time. Auto/pause segments are never real projects (they're
// the two system pseudo-projects, see STANDARD_PROJECT_ID/PAUSE_PROJECT_ID
// above) so they intentionally keep these flat, neutral tokens rather than
// getting a per-project color (Ticket 040 edge case: no regression here).
//
// Ticket 040: a "project" segment now renders the actual project's own
// `colorHex` (the same value ColorSwatch in ProjectsClient.tsx already
// renders as a small dot in the projects list) instead of the flat
// `--chart-project` orange every project previously shared — that's the
// whole point of this ticket ("dieselbe Farbe ... auf Timeline, Historie,
// Reports und Tagesübersicht"). `--chart-project` stays the fallback for
// the (defensive-only) case a project's color isn't in `projectColors` —
// e.g. a data race between an entry and a since-deleted project row —
// so a segment never silently renders unstyled.
function segmentColorVar(kind: SegmentKind, projectColorHex?: string): string {
  switch (kind) {
    case "auto":
      return "var(--chart-standard)";
    case "project":
      return projectColorHex ? `#${projectColorHex}` : "var(--chart-project)";
    case "pause":
      return "var(--line)";
  }
}

interface EntrySegment {
  type: "entry";
  key: string;
  kind: SegmentKind;
  startMs: number;
  endMs: number;
  entry: TimeEntry;
  isRunning: boolean;
}

interface GapSegment {
  type: "gap";
  key: string;
  startMs: number;
  endMs: number;
}

type TimelineSegment = EntrySegment | GapSegment;

// Builds the ordered segment list the visual timeline renders: one segment
// per entry (classified auto/project/pause), plus a synthetic "gap"
// segment for any real elapsed time between two entries (e.g. the Mac was
// asleep/logged out) — without these, entries would sit flush against each
// other and the bar would stop representing actual chronological
// proportions "über die Tageszeitachse" (AK), the entire point of this
// timeline. Mirrors the app/page.tsx marketing homepage's DayTimeline
// gap-as-muted-sliver treatment, not a blank space (same reasoning as
// Ticket 002's "0-Balken statt Lücke" bar-chart rule: a gap in a timeline
// reads as "missing data", a muted sliver reads as "checked, nothing
// happened").
function buildTimeline(entries: TimeEntry[], nowMs: number): TimelineSegment[] {
  const sorted = [...entries].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const segments: TimelineSegment[] = [];
  let cursorMs: number | null = null;

  for (const entry of sorted) {
    const startMs = new Date(entry.startTime).getTime();
    const endMs = entry.endTime ? new Date(entry.endTime).getTime() : nowMs;
    if (cursorMs !== null && startMs > cursorMs) {
      segments.push({ type: "gap", key: `gap-${entry.id}`, startMs: cursorMs, endMs: startMs });
    }
    segments.push({
      type: "entry",
      key: entry.id,
      kind: segmentKind(entry),
      startMs,
      endMs,
      entry,
      isRunning: entry.endTime === null,
    });
    cursorMs = cursorMs === null ? endMs : Math.max(cursorMs, endMs);
  }
  return segments;
}

function emptyBreakdown(day: string): DailyBreakdown {
  return { day, standardSeconds: 0, projectSeconds: 0, pauseSeconds: 0, totalSeconds: 0, unassignedSeconds: 0 };
}

// Ticket 034 (extended by Ticket 195): recomputes a DailyBreakdown from an
// up-to-date entries array after a successful assign/edit/delete/create —
// delegates to the shared buildDailyBreakdowns() (lib/domain/
// time-entry-aggregation.ts, see this file's own import comment above)
// rather than a locally duplicated formula, since that function is
// already framework-free and safe to import from a Client Component (the
// Hexagonal-boundary concern that used to justify duplicating this logic
// only applies to lib/repositories/supabase/* adapters, not lib/domain/*).
// Every entries array this component ever holds shares one `day` by
// construction (getForDay()-fetched, or a newly created entry explicitly
// scoped to this same day) — a plain `[0]` is therefore always the right
// (only possible) bucket, with an explicit empty-array fallback for the
// "just deleted the last entry" case (buildDailyBreakdowns returns no
// buckets at all for an empty entries array).
function recomputeBreakdown(day: string, entries: TimeEntry[], nowMs: number): DailyBreakdown {
  const [breakdown] = buildDailyBreakdowns(entries, new Date(nowMs));
  return breakdown ?? emptyBreakdown(day);
}

export function DayDetail({
  breakdown: initialBreakdown,
  entries: initialEntries,
  nowMs,
  emptyMessage,
  emptyMessageDetail,
  lang,
  timeFormat = "24h",
  projectColors,
  dailyGoalHours,
  weekComparison,
  lastAutomaticActivity,
}: {
  breakdown: DailyBreakdown;
  entries: TimeEntry[];
  nowMs: number;
  emptyMessage: string;
  emptyMessageDetail: string;
  lang: Lang;
  // Ticket 188 (selbst gefunden) — Ticket 117's workspace "Zeitformat"
  // setting (24h/12h), finally actually applied to time-of-day rendering.
  // Optional with a "24h" default so this stays backward-compatible for
  // any caller that hasn't been updated to fetch it yet.
  timeFormat?: WorkspaceTimeFormat;
  // Ticket 040: projectId -> colorHex (no leading "#", same convention as
  // Project.colorHex/ColorSwatch) for every real project the caller knows
  // about, including archived ones (Ticket 040 edge case: an archived
  // project's past entries keep showing its color, same as any other
  // domain data — archiving isn't deletion, see lib/domain/project.ts).
  // Only entries whose segmentKind() is "project" ever look this up; the
  // two system pseudo-projects (auto/pause) never do.
  projectColors: Record<string, string>;
  // Ticket 044 (follow-up to 033) — optional, only "Heute"
  // (app/(dashboard)/dashboard/page.tsx) passes this today; the "Historie"
  // day-detail page leaves it undefined on purpose (ticket's AK scopes the
  // progress indicator to "Heute" specifically, see its "Bewusst außerhalb
  // dieses Tickets" section for the related-but-separate history/period
  // comparison idea). undefined/null/0 all mean "no goal set" — see
  // lib/domain/daily-goal.ts#computeDailyGoalProgress, which is what
  // actually decides whether any progress UI renders below.
  dailyGoalHours?: number | null;
  // Ticket 045 (follow-up to 044) — optional, only "Heute"
  // (app/(dashboard)/dashboard/page.tsx) passes this today, same
  // "Heute"-only scoping as dailyGoalHours above (the ticket's own AK
  // frames this as a Heute-specific hero-number companion, not a general
  // day-detail feature — the "Historie" day-detail page leaves it
  // undefined on purpose). null means "no meaningful comparison available"
  // (see lib/application/dashboard.ts#getWeekComparison's own edge-case
  // handling: Monday/first day of the week, fewer than two comparison
  // days, or a brand-new account) — DayDetail then renders no hint at all
  // rather than a misleading 0%/empty comparison.
  weekComparison?: WeekComparison | null;
  // GitHub #67: only "Heute" passes this (undefined elsewhere). When set,
  // an empty day renders the colourful status hero instead of the plain
  // two-line card; null = the Mac app never tracked for this workspace.
  lastAutomaticActivity?: LastAutomaticActivity | null;
}) {
  // Ticket 034: local, client-side copies of the server-fetched initial
  // props — updated in place after a successful assign (see
  // handleAssigned below) so the timeline and the hero/secondary numbers
  // reflect the change immediately, without a router.refresh()/full page
  // reload. On failure neither of these is ever touched (AssignTimeAction
  // only calls onAssigned on success) — the AK's "Timeline/Kennzahlen
  // bleiben im alten, korrekten Zustand" edge case falls out of that for
  // free, no separate rollback logic needed.
  const [entries, setEntries] = useState(initialEntries);
  const [breakdown, setBreakdown] = useState(initialBreakdown);
  const hasRunningEntry = entries.some((entry) => entry.endTime === null);
  const [liveNowMs, setLiveNowMs] = useState(nowMs);

  useEffect(() => {
    if (!hasRunningEntry) return;
    const interval = window.setInterval(() => setLiveNowMs(Date.now()), 1_000);
    return () => window.clearInterval(interval);
  }, [hasRunningEntry]);

  // Real (non-system) projects for the assign/edit/add dropdowns, fetched
  // once and shared by every AssignTimeAction/EditTimeEntryAction/
  // AddTimeEntryAction instance on this page — not per-row/action, so a
  // day with several entries doesn't fire the same request repeatedly.
  //
  // Ticket 195 (selbst gefunden, Anpassung): vor diesem Ticket wurde nur
  // geladen, wenn der Tag beim Mounten bereits nicht zugeordnete Zeit
  // hatte (`hasUnassignedOnMount`-Gate) — korrekt, solange die einzige
  // Aktion, die eine Projektliste braucht, "Jetzt zuordnen" war. Jetzt
  // brauchen AUCH das Bearbeiten eines bereits zugeordneten Eintrags und
  // "+ Zeit nachtragen" (immer sichtbar, auch an einem leeren Tag) diese
  // Liste — das alte Gate hätte beide Fälle stumm mit einer leeren
  // Auswahl zurückgelassen. Lädt jetzt unbedingt bei jedem Mount.
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [projectsError, setProjectsError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const repos = getRepositories();
        const list = await listProjects(repos);
        if (!cancelled) setProjects(list);
      } catch {
        if (!cancelled) setProjectsError(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleAssigned(updated: TimeEntry) {
    const nextEntries = entries.map((entry) => (entry.id === updated.id ? updated : entry));
    setEntries(nextEntries);
    setBreakdown(recomputeBreakdown(initialBreakdown.day, nextEntries, nowMs));
  }

  // Ticket 195: shared by EditTimeEntryAction (replace) / DeleteTimeEntryAction
  // (remove) / AddTimeEntryAction (append) — three different array
  // operations, but the exact same "patch entries, then recompute the
  // breakdown from the patched array" shape handleAssigned above already
  // established.
  function handleUpdated(updated: TimeEntry) {
    const nextEntries = entries.map((entry) => (entry.id === updated.id ? updated : entry));
    setEntries(nextEntries);
    setBreakdown(recomputeBreakdown(initialBreakdown.day, nextEntries, nowMs));
  }

  function handleDeleted(deletedId: string) {
    const nextEntries = entries.filter((entry) => entry.id !== deletedId);
    setEntries(nextEntries);
    setBreakdown(recomputeBreakdown(initialBreakdown.day, nextEntries, nowMs));
  }

  function handleCreated(created: TimeEntry) {
    const nextEntries = [...entries, created];
    setEntries(nextEntries);
    setBreakdown(recomputeBreakdown(initialBreakdown.day, nextEntries, nowMs));
  }

  // Ticket 038: formatDuration/formatTime now take the same locale
  // convention as formatDayLabel/formatFullDate (lib/format.ts) — derived
  // once here from the `lang` prop this component already receives from
  // both callers ("Heute" and the "Historie" day-detail page), same
  // languageCodeToLocale() helper those pages already use for
  // formatDayLabel/formatFullDate.
  const locale = languageCodeToLocale(lang);

  // Empty state (Ticket 033 AK): no hero number, no timeline — a giant
  // "0 h 0 min" hero would read as broken, not as "nothing tracked yet".
  // Just the two-line explanation (headline + detail, both from the
  // dayDetail i18n namespace via each caller's emptyMessage/
  // emptyMessageDetail props).
  //
  // Ticket 044 edge case ("Ziel gesetzt, aber 0 Einträge heute ->
  // Fortschrittsbalken zeigt 0%, kein Fehlerzustand, konsistent mit dem in
  // Ticket 033 überarbeiteten Empty State"): deliberately does NOT grow a
  // goal-progress bar into this branch. "Consistent with the Ticket 033
  // empty state" means this exact two-line shape stays as-is; a 0%-filled
  // bar under an otherwise-hidden hero number would look like a stray UI
  // fragment, not a calmer empty state. computeDailyGoalProgress naturally
  // returns a 0-ratio (not NaN/an error) for totalSeconds=0 if this branch
  // is ever removed later — nothing here relies on entries.length===0 to
  // avoid a crash, it's a pure display choice.
  if (entries.length === 0 && lastAutomaticActivity !== undefined) {
    return (
      <div className="flex flex-col gap-3">
        <section className="flex flex-col gap-1 rounded-2xl p-5 sm:p-6" style={{ background: tint("--brand", 12) }}>
          <p className="text-sm" style={{ color: ink("--brand") }}>{t(lang, dayDetail.emptyHeroLabel)}</p>
          <p className="font-mono text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
            {formatDuration(0, locale)}
          </p>
          {lastAutomaticActivity ? (
            <p className="mt-2 w-fit rounded-full px-3 py-1 text-xs" style={{ background: tint("--brand", 24), color: ink("--brand") }}>
              {t(lang, dayDetail.lastAutomaticActivity).replace("{when}", lastActivityLabel(lastAutomaticActivity, lang, locale, timeFormat))}
            </p>
          ) : (
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs" style={{ color: ink("--brand") }}>
              <span className="rounded-full px-3 py-1" style={{ background: tint("--brand", 24) }}>{t(lang, dayDetail.noAutomaticActivity)}</span>
              <Link href="/download" className="rounded-full bg-brand px-3 py-1 font-medium text-white transition-opacity hover:opacity-90">
                {t(lang, dayDetail.downloadMacApp)}
              </Link>
            </p>
          )}
          <p className="mt-3 max-w-prose text-sm text-text-secondary">{emptyMessageDetail}</p>
        </section>
        <div className="rounded-xl border border-line bg-surface p-4">
          <AddTimeEntryAction
            day={initialBreakdown.day}
            projects={projects}
            projectsError={projectsError}
            lang={lang}
            onCreated={handleCreated}
          />
        </div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-foreground/80">{emptyMessage}</p>
          <p className="text-sm text-foreground/60">{emptyMessageDetail}</p>
        </div>
        {/* Ticket 195 edge case: "+ Zeit nachtragen" stays reachable even
            on a completely empty day — backfilling a day that had NO
            automatic tracking at all (worked offline, app wasn't running)
            is a first-class case, not just a correction to an existing
            entry. */}
        <AddTimeEntryAction
          day={initialBreakdown.day}
          projects={projects}
          projectsError={projectsError}
          lang={lang}
          onCreated={handleCreated}
        />
      </div>
    );
  }

  const runningEntry = entries.find((entry) => entry.endTime === null);
  const projectNameById = new Map((projects ?? []).map((project) => [project.id, project.name]));
  const currentBreakdown = hasRunningEntry
    ? recomputeBreakdown(initialBreakdown.day, entries, liveNowMs)
    : breakdown;
  const timeline = buildTimeline(entries, liveNowMs);

  // Ticket 044: null whenever no goal is set (dailyGoalHours undefined/
  // null/0) — see computeDailyGoalProgress's own doc. Kept out of the
  // hero number itself (AK: "die Hero-Zahl selbst bleibt die dominante
  // Aussage, der Fortschrittsbalken ist sekundär") — rendered as a small
  // caption + thin bar right underneath it instead.
  const goalProgress = computeDailyGoalProgress(
    currentBreakdown.totalSeconds,
    dailyGoalHours ?? null,
  );

  return (
    <>
      {/* Hero: Automatikzeit gesamt is the one optically dominant number
          (Ticket 033 AK) — Projektzeit/Nicht-zugeordnet drop to a small
          caption row underneath instead of two equal-weight tiles. */}
      <section className="flex flex-col gap-1 rounded-2xl p-5 sm:p-6" style={{ background: tint("--brand", 12) }}>
        <p className="flex items-center gap-2 text-sm" style={{ color: ink("--brand") }}>
          {runningEntry && (
            <span aria-hidden="true" className="inline-block size-2 animate-pulse rounded-full bg-success" />
          )}
          {runningEntry
            ? t(lang, dayDetail.runningSince).replace("{t}", formatTime(runningEntry.startTime, locale, timeFormat))
            : t(lang, dayDetail.totalAutomaticTime)}
        </p>
        <p className="font-mono text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
          {formatDuration(currentBreakdown.totalSeconds, locale)}
        </p>
        {goalProgress && (
          <div className="mt-1 flex max-w-xs flex-col gap-1.5">
            <p className="text-sm text-text-secondary">
              {dailyGoalProgressLabel(
                lang,
                formatDuration(currentBreakdown.totalSeconds, locale),
                formatDuration(goalProgress.goalSeconds, locale),
              )}
              {goalProgress.reached && <> · {t(lang, dayDetail.goalReached)}</>}
            </p>
            <div
              role="progressbar"
              aria-label={t(lang, dayDetail.goalProgressAriaLabel)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(goalProgress.ratio * 100)}
              className="h-2 w-full overflow-hidden rounded-full"
              style={{ background: tint("--brand", 30) }}
            >
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${goalProgress.ratio * 100}%` }}
              />
            </div>
          </div>
        )}
        {/* Ticket 045: week-comparison hint — deliberately the lightest-
            weight text in this section (text-xs + a muted foreground
            opacity, vs. the goal caption's text-sm above and the hero
            number's text-5xl/6xl) so the visual ranking the AK asks for
            (Hero -> Ziel-Fortschritt (044) -> Wochenvergleich) holds even
            when both are shown at once — no bar/graphic of its own, just a
            single quiet sentence, on purpose (ticket's own "Bewusst
            außerhalb dieses Tickets": no combined widget with the goal
            progress bar). Rendered whether or not a goal is set — this is
            an independent comparison, not a variant of the goal feature. */}
        {weekComparison && (
          <p className="mt-2 w-fit rounded-full px-3 py-1 text-xs" style={{ background: tint("--brand", 24), color: ink("--brand") }}>
            {weekComparisonLabel(
              lang,
              weekComparison.trend,
              weekComparison.diffPercent,
              formatDuration(weekComparison.averageSecondsBeforeToday, locale),
            )}
          </p>
        )}
      </section>

      {/* Colourful layout: the three secondary figures as tinted cards —
          same colour meaning everywhere (orange = project, blue =
          unassigned). */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard token="--chart-project" swatch label={t(lang, dayDetail.projectTime)} value={formatDuration(currentBreakdown.projectSeconds, locale)} />
        <StatCard token="--chart-standard" swatch label={t(lang, dayDetail.unassignedShort)} value={formatDuration(currentBreakdown.unassignedSeconds, locale)} />
        <StatCard token="--success" label={t(lang, dayDetail.pauses)} value={formatDuration(currentBreakdown.pauseSeconds, locale)} />
      </div>

      {/* Visual day timeline (Ticket 033 AK): every entry as a horizontal
          segment positioned/sized proportionally to real elapsed time, not
          just a text row. aria-hidden — the entries list right below
          already gives the full accessible, exact-value textual
          equivalent, so this stays a decorative supplement rather than a
          second thing a screen reader announces. */}
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-text-secondary">{t(lang, dayDetail.entries)}</h2>
        {/* Ticket 048: structure/segment logic unchanged per the ticket's
            own explicit "NICHT neu bauen" instruction for this timeline —
            rounded-md (6px) bumped to rounded-lg (8px) as the one radius
            touch-up the ticket does ask for ("Radius/Border-Feinschliff"),
            kept modest rather than the full 10-14px card band since this
            is a thin 32px-tall bar, not a card. --line itself already
            picks up its new #E8E8E3 value from globals.css automatically
            (both the border here and every gap/pause segment fill via
            segmentColorVar() below reference the same token, no code
            change needed for those). */}
        <div className="overflow-x-auto rounded-lg border border-line" aria-hidden="true">
          <div className="flex h-8 min-w-full">
            {timeline.map((segment) => {
              if (segment.type === "gap") {
                return (
                  <div
                    key={segment.key}
                    style={{
                      flexGrow: Math.max(1, segment.endMs - segment.startMs),
                      flexShrink: 0,
                      flexBasis: 0,
                      minWidth: MIN_GAP_WIDTH_PX,
                      backgroundColor: "var(--line)",
                    }}
                  />
                );
              }
              const { entry, kind, isRunning } = segment;
              const durationLabel = formatDuration(
                (segment.endMs - segment.startMs) / 1000,
                locale,
              );
              const kindLabel =
                kind === "pause"
                  ? t(lang, dayDetail.pauseTime)
                  : kind === "project"
                    ? t(lang, dayDetail.projectTime)
                    : t(lang, dayDetail.unassignedTime);
              const endLabel = entry.endTime
                ? formatTime(entry.endTime, locale, timeFormat)
                : t(lang, dayDetail.running);
              return (
                <div
                  key={segment.key}
                  title={dayDetailSegmentTooltip(
                    kindLabel,
                    formatTime(entry.startTime, locale, timeFormat),
                    endLabel,
                    durationLabel,
                  )}
                  className="relative"
                  style={{
                    flexGrow: Math.max(1, segment.endMs - segment.startMs),
                    flexShrink: 0,
                    flexBasis: 0,
                    minWidth: MIN_SEGMENT_WIDTH_PX,
                    backgroundColor: segmentColorVar(kind, projectColors[entry.projectId]),
                  }}
                >
                  {isRunning && (
                    <span className="absolute top-1/2 right-0.5 h-2 w-2 -translate-y-1/2 animate-pulse rounded-full bg-background ring-2 ring-background/70" />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <ul className="flex flex-col divide-y divide-line border-t border-line">
          {timeline
            .filter((segment): segment is EntrySegment => segment.type === "entry")
            .map((segment) => (
              <li key={segment.key} className="flex flex-col gap-1.5 py-3 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="flex min-w-0 items-center gap-3">
                    <EntryTile
                      kind={segment.kind}
                      colorHex={projectColors[segment.entry.projectId]}
                      projectName={projectNameById.get(segment.entry.projectId)}
                    />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium">
                        {segment.kind === "project"
                          ? projectNameById.get(segment.entry.projectId) ?? t(lang, dayDetail.projectTime)
                          : segment.kind === "pause"
                            ? t(lang, dayDetail.pauseTime)
                            : t(lang, dayDetail.unassignedShort)}
                      </span>
                  <span className="flex items-center gap-2 text-xs text-text-secondary">
                    {/* --line is a light hairline token — plenty visible as a
                        wide timeline fill above, but nearly invisible as an
                        8px dot on --background. The neutral border (already
                        the established text-foreground/NN opacity idiom used
                        throughout this codebase) keeps the pause dot readable
                        as "a third, distinct marker" without introducing a
                        new named color. */}
                    <span className="font-mono tabular-nums">
                      {formatTime(segment.entry.startTime, locale, timeFormat)} –{" "}
                      {segment.entry.endTime
                        ? formatTime(segment.entry.endTime, locale, timeFormat)
                        : t(lang, dayDetail.running)}
                    </span>
                  </span>
                    </span>
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatDuration((segment.endMs - segment.startMs) / 1000, locale)}
                  </span>
                </div>
                <div className="flex flex-wrap items-start gap-3 pl-[52px]">
                  {/* Ticket 034: the "Jetzt zuordnen" action, one per
                      unassigned (kind "auto" — see this file's own top
                      comment: unassigned currently equals all automatic
                      time) entry — placed right at its own row per the
                      ticket's edge case (several non-contiguous unassigned
                      segments on the same day must each be assignable
                      independently, not as one all-or-nothing action). */}
                  {segment.kind === "auto" && (
                    <AssignTimeAction
                      entry={segment.entry}
                      projects={projects}
                      projectsError={projectsError}
                      lang={lang}
                      onAssigned={handleAssigned}
                    />
                  )}
                  {/* Ticket 195: Bearbeiten/Löschen — unlike AssignTimeAction
                      above, these render on EVERY entry, regardless of
                      segment kind (automatic, already-assigned project,
                      pause, or a previously manually-added one — all
                      equally correctable/removable). */}
                  <EditTimeEntryAction
                    entry={segment.entry}
                    day={initialBreakdown.day}
                    projects={projects}
                    projectsError={projectsError}
                    lang={lang}
                    onUpdated={handleUpdated}
                  />
                  <DeleteTimeEntryAction entryId={segment.entry.id} lang={lang} onDeleted={handleDeleted} />
                </div>
              </li>
            ))}
        </ul>

        {/* Ticket 195: "+ Zeit nachtragen" — always available at the end
            of a non-empty day too (the empty-state's own copy above
            handles the "day has zero entries at all" case). */}
        <AddTimeEntryAction
          day={initialBreakdown.day}
          projects={projects}
          projectsError={projectsError}
          lang={lang}
          onCreated={handleCreated}
        />
      </section>
    </>
  );
}

// Coloured square in front of each entry (colourful layout): the project's
// initial on a tint of its colour, "?" for unassigned time, "II" for pauses.
function EntryTile({ kind, colorHex, projectName }: { kind: SegmentKind; colorHex?: string; projectName?: string }) {
  const base = segmentColorVar(kind, colorHex);
  const background = kind === "pause" ? "var(--paper)" : `color-mix(in srgb, ${base} 18%, var(--surface))`;
  const color = kind === "pause" ? "var(--text-secondary)" : `color-mix(in srgb, ${base} 75%, var(--foreground))`;
  const label = kind === "project" ? (projectName?.trim().charAt(0).toUpperCase() || "P") : kind === "pause" ? "II" : "?";
  return (
    <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold" style={{ background, color }}>
      {label}
    </span>
  );
}

// GitHub #67: "gestern, 18:04" — the relative day was already resolved in
// the workspace timezone by getLastAutomaticActivity; the clock time uses
// the same browser-local formatTime as every other time on this page.
function lastActivityLabel(activity: LastAutomaticActivity, lang: Lang, locale: string, timeFormat: WorkspaceTimeFormat): string {
  const time = formatTime(activity.at, locale, timeFormat);
  if (activity.day.kind === "today") return t(lang, dayDetail.activityToday).replace("{t}", time);
  if (activity.day.kind === "yesterday") return t(lang, dayDetail.activityYesterday).replace("{t}", time);
  const date = new Date(`${activity.day.day}T00:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  return t(lang, dayDetail.activityEarlier).replace("{d}", date).replace("{t}", time);
}

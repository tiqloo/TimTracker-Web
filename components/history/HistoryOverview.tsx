// GitHub #59: building blocks of the colourful "Historie" layout. Pure
// server components; all numbers come from lib/domain/history-overview.ts.
// Colours are derived from the existing theme tokens via color-mix, so
// light and dark mode follow automatically:
//   brand          -> page accent, hero, calendar/date-tile intensity
//   chart-project  -> project time (same as "Heute")
//   chart-standard -> unassigned time (same as "Heute")
//   success/warning-> key-figure tints
import Link from "next/link";
import type { DailyBreakdown } from "@/lib/domain/time-entry";
import {
  calendarMonthDays,
  heatLevel,
  type HistoryOverview,
  type HistoryWeekGroup,
  type WeeklyTotal,
} from "@/lib/domain/history-overview";
import { formatDuration } from "@/lib/format";
import { history, historyWeekdayAbbreviations, t, type Lang } from "@/lib/i18n";

export const chipBase =
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors duration-150";
export const chipIdle = "border-line text-text-secondary hover:border-foreground/30 hover:text-foreground";
export const chipActive = "border-brand bg-brand text-white";
// For the native <select>: a white-on-brand fill would also colour the
// browser's option list, so the active select uses the soft brand tint.
export const chipSelected = "border-brand bg-brand-soft text-brand";

const tint = (token: string, percent: number) => `color-mix(in srgb, var(${token}) ${percent}%, var(--surface))`;
const ink = (token: string) => `color-mix(in srgb, var(${token}) 75%, var(--foreground))`;

function heatBackground(level: number): string {
  return ["var(--paper)", tint("--brand", 22), tint("--brand", 40), tint("--brand", 66), "var(--brand)"][level];
}
function heatText(level: number): string {
  return level >= 3 ? "#ffffff" : level === 0 ? "var(--text-secondary)" : ink("--brand");
}

function dayLabel(isoDay: string, locale: string, options: Intl.DateTimeFormatOptions): string {
  return new Date(`${isoDay}T00:00:00Z`).toLocaleDateString(locale, { ...options, timeZone: "UTC" });
}

export function HistoryHero({
  overview,
  weeks,
  periodLabel,
  locale,
  lang,
}: {
  overview: HistoryOverview;
  weeks: WeeklyTotal[];
  periodLabel: string;
  locale: string;
  lang: Lang;
}) {
  const maxWeek = Math.max(1, ...weeks.map((week) => week.totalSeconds));
  const daysText =
    overview.activeDays === 1
      ? t(lang, history.trackedDay)
      : t(lang, history.trackedDays).replace("{n}", String(overview.activeDays));
  return (
    <section
      className="grid items-end gap-5 rounded-2xl p-5 sm:grid-cols-[minmax(0,1fr)_260px] sm:p-6"
      style={{ background: tint("--brand", 12) }}
    >
      <div>
        <p className="text-sm" style={{ color: ink("--brand") }}>
          {periodLabel} · {t(lang, history.total)}
        </p>
        <p className="mt-1 font-mono text-4xl font-semibold tabular-nums tracking-tight">
          {formatDuration(overview.totalSeconds, locale)}
        </p>
        <span
          className="mt-3 inline-flex items-center rounded-full px-3 py-1 text-xs"
          style={{ background: tint("--brand", 24), color: ink("--brand") }}
        >
          {daysText}
        </span>
      </div>
      <div aria-label={t(lang, history.weeksChartLabel)} role="img" className="flex h-24 items-end gap-2">
        {weeks.map((week, index) => {
          const isCurrent = index === weeks.length - 1;
          const height = week.totalSeconds > 0 ? Math.max(6, Math.round((week.totalSeconds / maxWeek) * 100)) : 2;
          return (
            <div key={week.weekStart} className="flex h-full flex-1 flex-col justify-end" title={`${dayLabel(week.weekStart, locale, { day: "numeric", month: "short" })}: ${formatDuration(week.totalSeconds, locale)}`}>
              <div
                className="w-full rounded-md"
                style={{ height: `${height}%`, background: isCurrent ? "var(--brand)" : tint("--brand", 45) }}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function HistoryStatCards({ overview, locale, lang }: { overview: HistoryOverview; locale: string; lang: Lang }) {
  const cards = [
    { token: "--success", label: t(lang, history.averagePerWorkday), value: formatDuration(overview.averageSecondsPerActiveDay, locale) },
    {
      token: "--warning",
      label: t(lang, history.longestDay),
      value: overview.longestDay ? formatDuration(overview.longestDay.seconds, locale) : "–",
      sub: overview.longestDay ? dayLabel(overview.longestDay.day, locale, { weekday: "short", day: "numeric", month: "short" }) : undefined,
    },
    { token: "--chart-standard", label: t(lang, history.unassignedShare), value: `${Math.round(overview.unassignedShare * 100)} %` },
  ];
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {cards.map((card) => (
        <div key={card.label} className="rounded-xl px-4 py-3" style={{ background: tint(card.token, 14) }}>
          <p className="text-xs" style={{ color: ink(card.token) }}>{card.label}</p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums">{card.value}</p>
          {card.sub && <p className="text-xs" style={{ color: ink(card.token) }}>{card.sub}</p>}
        </div>
      ))}
    </div>
  );
}

export function HistoryHeatCalendar({
  breakdowns,
  toDay,
  today,
  locale,
  lang,
}: {
  breakdowns: DailyBreakdown[];
  toDay: string;
  today: string;
  locale: string;
  lang: Lang;
}) {
  const { month, days, leadingBlanks } = calendarMonthDays(toDay);
  const byDay = new Map(breakdowns.map((day) => [day.day, day.totalSeconds]));
  const maxSeconds = Math.max(0, ...breakdowns.map((day) => day.totalSeconds));
  const monthLabel = new Date(`${month}-01T00:00:00Z`).toLocaleDateString(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <p className="mb-3 text-sm font-semibold capitalize">{monthLabel}</p>
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-text-secondary">
        {historyWeekdayAbbreviations[lang].map((weekday) => (
          <span key={weekday} className="pb-1">{weekday.slice(0, 2)}</span>
        ))}
        {Array.from({ length: leadingBlanks }, (_, index) => <span key={`blank-${index}`} />)}
        {days.map((day) => {
          const seconds = byDay.get(day) ?? 0;
          const level = day > today ? 0 : heatLevel(seconds, maxSeconds);
          const style = {
            background: day > today ? "transparent" : heatBackground(level),
            color: day > today ? "var(--text-secondary)" : heatText(level),
            boxShadow: day === today ? "inset 0 0 0 1.5px var(--brand)" : undefined,
          };
          const label = `${dayLabel(day, locale, { day: "numeric", month: "long" })}: ${formatDuration(seconds, locale)}`;
          return seconds > 0 ? (
            <Link key={day} href={`/dashboard/history/${day}`} title={label} className="flex aspect-square items-center justify-center rounded-md text-[11px] font-medium transition-transform hover:scale-105" style={style}>
              {Number(day.slice(8, 10))}
            </Link>
          ) : (
            <span key={day} title={label} className="flex aspect-square items-center justify-center rounded-md text-[11px]" style={style}>
              {Number(day.slice(8, 10))}
            </span>
          );
        })}
      </div>
      <p className="mt-3 flex items-center gap-1 text-[11px] text-text-secondary">
        {t(lang, history.less)}
        {[1, 2, 3, 4].map((level) => (
          <span key={level} className="inline-block size-2.5 rounded-[3px]" style={{ background: heatBackground(level) }} />
        ))}
        {t(lang, history.more)}
      </p>
    </section>
  );
}

export function HistoryWeekList({
  groups,
  maxDaySeconds,
  today,
  locale,
  lang,
}: {
  groups: HistoryWeekGroup[];
  maxDaySeconds: number;
  today: string;
  locale: string;
  lang: Lang;
}) {
  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => (
        <section key={group.weekStart}>
          <p className="mb-1 flex items-baseline justify-between px-3 text-xs text-text-secondary">
            <span>
              {t(lang, history.week)} {dayLabel(group.weekStart, locale, { day: "numeric", month: "short" })} – {dayLabel(group.weekEnd, locale, { day: "numeric", month: "short" })}
            </span>
            <span className="font-mono tabular-nums">{formatDuration(group.totalSeconds, locale)}</span>
          </p>
          <ul className="flex flex-col">
            {group.days.map((day) => {
              const level = heatLevel(day.totalSeconds, maxDaySeconds);
              const scale = maxDaySeconds > 0 ? 100 / maxDaySeconds : 0;
              return (
                <li key={day.day}>
                  <Link href={`/dashboard/history/${day.day}`} className="grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-paper">
                    <span className="flex size-11 flex-col items-center justify-center rounded-xl leading-tight" style={{ background: heatBackground(Math.max(1, level)), color: heatText(Math.max(1, level)) }}>
                      <span className="text-[10px] uppercase">{dayLabel(day.day, locale, { weekday: "short" }).replace(".", "")}</span>
                      <span className="text-base font-semibold">{Number(day.day.slice(8, 10))}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="mb-1.5 block truncate text-sm">
                        {day.day === today ? t(lang, history.today) : dayLabel(day.day, locale, { weekday: "long", day: "numeric", month: "long" })}
                      </span>
                      <span className="flex h-1.5 overflow-hidden rounded-full bg-paper">
                        <span style={{ width: `${day.projectSeconds * scale}%`, background: "var(--chart-project)" }} />
                        <span style={{ width: `${day.unassignedSeconds * scale}%`, background: "var(--chart-standard)" }} />
                      </span>
                    </span>
                    <span className="text-right font-mono text-sm tabular-nums">{formatDuration(day.totalSeconds, locale)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="flex items-center gap-3 px-3 text-[11px] text-text-secondary">
        <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm" style={{ background: "var(--chart-project)" }} />{t(lang, history.project)}</span>
        <span className="inline-flex items-center gap-1"><span className="inline-block size-2 rounded-sm" style={{ background: "var(--chart-standard)" }} />{t(lang, history.unassigned)}</span>
      </p>
    </div>
  );
}

export function HistoryUnassignedHint({
  unassignedSeconds,
  targetDay,
  locale,
  lang,
}: {
  unassignedSeconds: number;
  targetDay: string;
  locale: string;
  lang: Lang;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl px-4 py-3" style={{ background: tint("--chart-standard", 12) }}>
      <p className="flex-1 text-sm" style={{ color: ink("--chart-standard") }}>
        {t(lang, history.unassignedHint).replace("{d}", formatDuration(unassignedSeconds, locale))}
      </p>
      <Link
        href={`/dashboard/history/${targetDay}`}
        className="rounded-full border px-3 py-1.5 text-sm transition-colors hover:bg-surface"
        style={{ borderColor: "var(--chart-standard)", color: ink("--chart-standard") }}
      >
        {t(lang, history.assignNow)}
      </Link>
    </div>
  );
}

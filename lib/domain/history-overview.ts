// GitHub #59: pure calculations for the redesigned "Historie" page —
// key figures, week groups, weekly bars and the calendar heat levels.
// Input is the already fetched DailyBreakdown[] of the selected period, so
// the page needs no extra database query. All day arithmetic is done on
// ISO yyyy-MM-dd strings in UTC (same convention as calendar-day.ts).
import type { DailyBreakdown } from "./time-entry";

export type WeekStartDay = "monday" | "sunday";

export interface HistoryOverview {
  totalSeconds: number;
  activeDays: number;
  averageSecondsPerActiveDay: number;
  longestDay: { day: string; seconds: number } | null;
  projectSeconds: number;
  unassignedSeconds: number;
  /** 0..1 — share of the total that is not assigned to any project. */
  unassignedShare: number;
}

export interface HistoryWeekGroup {
  weekStart: string;
  weekEnd: string;
  totalSeconds: number;
  /** Days with tracked time, newest first. */
  days: DailyBreakdown[];
}

export interface WeeklyTotal {
  weekStart: string;
  totalSeconds: number;
}

function addDays(isoDay: string, days: number): string {
  const date = new Date(`${isoDay}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekStartOf(isoDay: string, weekStart: WeekStartDay = "monday"): string {
  const weekday = new Date(`${isoDay}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  const offset = weekStart === "monday" ? (weekday + 6) % 7 : weekday;
  return addDays(isoDay, -offset);
}

export function buildHistoryOverview(breakdowns: DailyBreakdown[]): HistoryOverview {
  let totalSeconds = 0;
  let projectSeconds = 0;
  let unassignedSeconds = 0;
  let activeDays = 0;
  let longestDay: HistoryOverview["longestDay"] = null;
  for (const day of breakdowns) {
    totalSeconds += day.totalSeconds;
    projectSeconds += day.projectSeconds;
    unassignedSeconds += day.unassignedSeconds;
    if (day.totalSeconds > 0) activeDays += 1;
    if (day.totalSeconds > 0 && (!longestDay || day.totalSeconds > longestDay.seconds)) {
      longestDay = { day: day.day, seconds: day.totalSeconds };
    }
  }
  return {
    totalSeconds,
    activeDays,
    averageSecondsPerActiveDay: activeDays > 0 ? totalSeconds / activeDays : 0,
    longestDay,
    projectSeconds,
    unassignedSeconds,
    unassignedShare: totalSeconds > 0 ? Math.min(1, unassignedSeconds / totalSeconds) : 0,
  };
}

// Days WITHOUT tracked time are left out of the list (the calendar already
// shows them); each group's total is the sum of its days.
export function groupDaysByWeek(breakdowns: DailyBreakdown[], weekStart: WeekStartDay = "monday"): HistoryWeekGroup[] {
  const groups = new Map<string, HistoryWeekGroup>();
  for (const day of breakdowns) {
    if (day.totalSeconds <= 0) continue;
    const start = weekStartOf(day.day, weekStart);
    const group = groups.get(start) ?? { weekStart: start, weekEnd: addDays(start, 6), totalSeconds: 0, days: [] };
    group.totalSeconds += day.totalSeconds;
    group.days.push(day);
    groups.set(start, group);
  }
  return Array.from(groups.values())
    .map((group) => ({ ...group, days: group.days.slice().sort((a, b) => b.day.localeCompare(a.day)) }))
    .sort((a, b) => b.weekStart.localeCompare(a.weekStart));
}

// The last `count` weeks ending with the week of `toDay`, oldest first,
// including empty weeks (they render as a flat bar).
export function weeklyTotals(
  breakdowns: DailyBreakdown[],
  toDay: string,
  count: number,
  weekStart: WeekStartDay = "monday",
): WeeklyTotal[] {
  const lastWeek = weekStartOf(toDay, weekStart);
  const totals = new Map<string, number>();
  for (const day of breakdowns) {
    const start = weekStartOf(day.day, weekStart);
    totals.set(start, (totals.get(start) ?? 0) + day.totalSeconds);
  }
  return Array.from({ length: count }, (_, index) => {
    const start = addDays(lastWeek, -7 * (count - 1 - index));
    return { weekStart: start, totalSeconds: totals.get(start) ?? 0 };
  });
}

// Calendar/date-tile colour step: 0 = nothing tracked, 1..4 = quarters of
// the longest day in the period.
export function heatLevel(seconds: number, maxSeconds: number): 0 | 1 | 2 | 3 | 4 {
  if (seconds <= 0 || maxSeconds <= 0) return 0;
  const ratio = seconds / maxSeconds;
  if (ratio > 0.75) return 4;
  if (ratio > 0.5) return 3;
  if (ratio > 0.25) return 2;
  return 1;
}

// The month shown by the compact calendar: the month of the period's end.
export function calendarMonthDays(toDay: string): { month: string; days: string[]; leadingBlanks: number } {
  const month = toDay.slice(0, 7);
  const first = `${month}-01`;
  const days: string[] = [];
  for (let day = first; day.startsWith(month); day = addDays(day, 1)) days.push(day);
  const leadingBlanks = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7;
  return { month, days, leadingBlanks };
}

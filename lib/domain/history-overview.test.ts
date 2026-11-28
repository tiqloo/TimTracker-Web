import assert from "node:assert/strict";
import test from "node:test";
import {
  buildHistoryOverview,
  calendarMonthDays,
  groupDaysByWeek,
  heatLevel,
  weekStartOf,
  weeklyTotals,
} from "./history-overview.ts";
import type { DailyBreakdown } from "./time-entry.ts";

function day(isoDay: string, totalSeconds: number, projectSeconds = 0): DailyBreakdown {
  return {
    day: isoDay,
    standardSeconds: totalSeconds - projectSeconds,
    projectSeconds,
    pauseSeconds: 0,
    totalSeconds,
    unassignedSeconds: totalSeconds - projectSeconds,
  };
}

// The real data from the 2026-11-28 screenshot (GitHub #59).
const november = [
  day("2026-11-27", 120),
  day("2026-11-26", 8 * 3600 + 29 * 60),
  day("2026-11-25", 9 * 60),
  day("2026-11-24", 3600 + 24 * 60),
];

test("#59: overview totals, average per active day and longest day", () => {
  const overview = buildHistoryOverview([...november, day("2026-11-23", 0)]);
  assert.equal(overview.totalSeconds, 120 + 30540 + 540 + 5040);
  assert.equal(overview.activeDays, 4);
  assert.equal(Math.round(overview.averageSecondsPerActiveDay), Math.round(36240 / 4));
  assert.deepEqual(overview.longestDay, { day: "2026-11-26", seconds: 30540 });
  assert.equal(overview.unassignedShare, 1);
});

test("#59: unassigned share reflects project time and is 0 for an empty period", () => {
  const overview = buildHistoryOverview([day("2026-11-26", 3600, 2700)]);
  assert.equal(overview.unassignedShare, 0.25);
  assert.equal(buildHistoryOverview([]).unassignedShare, 0);
  assert.equal(buildHistoryOverview([]).longestDay, null);
});

test("#59: weekStartOf handles monday and sunday weeks", () => {
  assert.equal(weekStartOf("2026-11-27", "monday"), "2026-11-23");
  assert.equal(weekStartOf("2026-11-23", "monday"), "2026-11-23");
  assert.equal(weekStartOf("2026-11-29", "monday"), "2026-11-23");
  assert.equal(weekStartOf("2026-11-27", "sunday"), "2026-11-22");
});

test("#59: days are grouped by week, newest first, empty days left out", () => {
  const groups = groupDaysByWeek([...november, day("2026-11-17", 600), day("2026-11-23", 0)]);
  assert.deepEqual(groups.map((group) => [group.weekStart, group.weekEnd, group.totalSeconds]), [
    ["2026-11-23", "2026-11-29", 36240],
    ["2026-11-16", "2026-11-22", 600],
  ]);
  assert.deepEqual(groups[0].days.map((d) => d.day), ["2026-11-27", "2026-11-26", "2026-11-25", "2026-11-24"]);
});

test("#59: weekly totals include empty weeks, oldest first", () => {
  const totals = weeklyTotals(november, "2026-11-28", 4);
  assert.deepEqual(totals, [
    { weekStart: "2026-11-02", totalSeconds: 0 },
    { weekStart: "2026-11-09", totalSeconds: 0 },
    { weekStart: "2026-11-16", totalSeconds: 0 },
    { weekStart: "2026-11-23", totalSeconds: 36240 },
  ]);
});

test("#59: heat levels split the longest day into quarters", () => {
  assert.equal(heatLevel(0, 100), 0);
  assert.equal(heatLevel(10, 0), 0);
  assert.equal(heatLevel(10, 100), 1);
  assert.equal(heatLevel(30, 100), 2);
  assert.equal(heatLevel(60, 100), 3);
  assert.equal(heatLevel(100, 100), 4);
});

test("#59: calendar month days start on the right weekday", () => {
  const november2026 = calendarMonthDays("2026-11-28");
  assert.equal(november2026.month, "2026-11");
  assert.equal(november2026.days.length, 30);
  assert.equal(november2026.days[0], "2026-11-01");
  assert.equal(november2026.leadingBlanks, 6, "1 Nov 2026 is a Sunday");
  assert.equal(calendarMonthDays("2024-02-10").days.length, 29);
});

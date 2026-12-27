import { test } from "node:test";
import assert from "node:assert/strict";
import type { CollectionEntry, Station } from "../app/lib/db.ts";
import { calculateStats } from "../app/lib/stats.ts";

const station = (id: string, priceClass: number, isMainStation = false) =>
  ({ id, priceClass, isMainStation, pointValue: isMainStation ? 100 : (8 - priceClass) * 10 }) as Station;
const STATIONS = [station("a", 1, true), station("b", 6), station("c", 6)];
const entry = (index: number, date: Date): CollectionEntry => ({
  stationId: STATIONS[index].id,
  station: STATIONS[index],
  timestamp: date.getTime(),
});
const NOW = new Date(2026, 1, 15, 12);

test("an empty collection still knows the totals", () => {
  const stats = calculateStats(STATIONS, [], NOW);
  assert.equal(stats.totalPoints, 0);
  assert.equal(stats.level, "Eisen I");
  assert.equal(stats.monthStreak, 0);
  assert.deepEqual(stats.priceClassStats[6], { collected: 0, total: 2 });
  assert.deepEqual(stats.mainStationStats, { collected: 0, total: 1 });
});

test("points, classes and main stations come from the entries", () => {
  const stats = calculateStats(STATIONS, [entry(0, NOW), entry(1, NOW)], NOW);
  assert.equal(stats.totalPoints, 120);
  assert.equal(stats.totalStations, 2);
  assert.deepEqual(stats.priceClassStats[6], { collected: 1, total: 2 });
  assert.deepEqual(stats.mainStationStats, { collected: 1, total: 1 });
});

test("the streak counts months in a row up to now, across a new year", () => {
  const firstMinute = new Date(2026, 1, 1, 0, 1); // still January in UTC
  const lastYear = new Date(2025, 11, 31, 23, 59);
  assert.equal(calculateStats(STATIONS, [entry(0, firstMinute)], NOW).monthStreak, 1);
  assert.equal(
    calculateStats(STATIONS, [entry(0, NOW), entry(1, new Date(2026, 0, 5)), entry(2, lastYear)], NOW).monthStreak,
    3
  );
  assert.equal(calculateStats(STATIONS, [entry(0, NOW), entry(1, lastYear)], NOW).monthStreak, 1);
  assert.equal(calculateStats(STATIONS, [entry(1, lastYear)], NOW).monthStreak, 0);
  // nothing yet this month: the streak of the last months still counts
  assert.equal(calculateStats(STATIONS, [entry(0, new Date(2026, 0, 5)), entry(1, lastYear)], NOW).monthStreak, 2);
});

test("levels change exactly at their limit", () => {
  const withPoints = (pointValue: number) =>
    calculateStats([], [{ stationId: "x", timestamp: 0, station: { pointValue } as Station }], NOW).level;
  assert.equal(withPoints(249), "Eisen I");
  assert.equal(withPoints(250), "Eisen II");
  assert.equal(withPoints(50000), "Meister III");
});

import type { CollectionEntry, CollectionStats, Station } from "./db";

const LEVELS: [minPoints: number, level: string][] = [
  [50000, "Meister III"],
  [35000, "Meister II"],
  [25000, "Meister I"],
  [20000, "Diamant III"],
  [16000, "Diamant II"],
  [12000, "Diamant I"],
  [10000, "Platin III"],
  [8000, "Platin II"],
  [6000, "Platin I"],
  [5000, "Gold III"],
  [4000, "Gold II"],
  [3000, "Gold I"],
  [2500, "Silber III"],
  [2000, "Silber II"],
  [1500, "Silber I"],
  [1250, "Bronze III"],
  [1000, "Bronze II"],
  [750, "Bronze I"],
  [500, "Eisen III"],
  [250, "Eisen II"],
];

function calculateLevel(totalPoints: number): string {
  return LEVELS.find(([minPoints]) => totalPoints >= minPoints)?.[1] ?? "Eisen I";
}

/** Months since year 0, in local time. */
function monthNumber(date: Date): number {
  return date.getFullYear() * 12 + date.getMonth();
}

/** All numbers on the home page. The collection itself is the only source. */
export function calculateStats(
  stations: Station[],
  entries: CollectionEntry[],
  now = new Date()
): CollectionStats {
  const priceClassStats: CollectionStats["priceClassStats"] = {};
  for (let priceClass = 1; priceClass <= 7; priceClass++) {
    priceClassStats[priceClass] = { collected: 0, total: 0 };
  }
  const collectedIds = new Set(entries.map((entry) => entry.stationId));
  for (const station of stations) {
    priceClassStats[station.priceClass].total++;
    if (collectedIds.has(station.id)) priceClassStats[station.priceClass].collected++;
  }

  const currentMonth = monthNumber(now);
  const entryMonths = entries.map((entry) => monthNumber(new Date(entry.timestamp)));
  const months = new Set(entryMonths);
  // The current month still has time: without a station so far the streak is not lost yet.
  const lastMonth = months.has(currentMonth) ? currentMonth : currentMonth - 1;
  let monthStreak = 0;
  while (months.has(lastMonth - monthStreak)) monthStreak++;

  const totalPoints = entries.reduce((sum, entry) => sum + entry.station.pointValue, 0);

  return {
    totalPoints,
    totalStations: entries.length,
    level: calculateLevel(totalPoints),
    lastUpdated: Math.max(0, ...entries.map((entry) => entry.timestamp)),
    stationsThisMonth: entryMonths.filter((month) => month === currentMonth).length,
    monthStreak,
    priceClassStats,
    mainStationStats: {
      collected: entries.filter((entry) => entry.station.isMainStation).length,
      total: stations.filter((station) => station.isMainStation).length,
    },
  };
}

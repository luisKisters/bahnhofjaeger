import type { Station } from "./db";

/** Words that people add or leave out: "Frankfurt am Main" is "Frankfurt (Main)" in the data. */
const OPTIONAL_WORDS = new Set(["a", "am", "an", "b", "bei", "d", "der", "im", "in"]);

/** Short forms in the data and what people type instead. */
const LONG_FORMS: Record<string, string> = {
  hbf: "hauptbahnhof",
  bf: "bahnhof",
  st: "sankt",
};

/** Words that people add to any station: "Erlangen Bahnhof" is only "Erlangen" in the data. */
const STATION_WORDS = ["hbf", "hauptbahnhof", "bf", "bhf", "bahnhof"];

const MIN_SUBSTRING_LENGTH = 3;
const MIN_TYPO_LENGTH = 4;
const LONG_WORD_LENGTH = 8;

/** One word in all its spellings: "Köln" is ["koeln", "koln"]. */
type Word = string[];

function toWords(text: string): Word[] {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss")
    // "S-Bahnhof Pankow" and "Pankow Bhf" are "Pankow" and "Pankow Bf".
    .replace(/(^|\s)[su][\s-]+(?=(bahnhof|bhf|bf)\b)/g, "$1")
    .replace(/\bbhf\b/g, "bf")
    .split(/[^\p{Letter}\p{Number}\p{Mark}]+/u)
    .filter(Boolean)
    .map((word) => {
      const composed = word.normalize("NFC");
      const german = composed.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
      const plain = [german, composed].map((spelling) =>
        spelling.normalize("NFD").replace(/\p{Mark}/gu, "")
      );
      return [...new Set(plain)];
    });
}

/** Adds the short and the long form, so that both match while the user is still typing. */
function withOtherForms(word: Word): Word {
  const forms = word.flatMap((spelling) => {
    const short = Object.keys(LONG_FORMS).find((key) => LONG_FORMS[key] === spelling);
    return [
      spelling,
      LONG_FORMS[spelling] ?? short ?? spelling,
      spelling.replace(/str$/, "strasse"),
      spelling.replace(/strasse$/, "str"),
    ];
  });
  return [...new Set(forms)];
}

/**
 * Edits between `a` and every beginning of `b`; the last entry is the whole word.
 * Swapped neighbours ("Müncehn") count as one edit.
 */
function editDistances(a: string, b: string): number[] {
  let beforePrevious: number[] = [];
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        current[j] = Math.min(current[j], beforePrevious[j - 2] + 1);
      }
    }
    beforePrevious = previous;
    previous = current;
  }
  return previous;
}

function compareTypo(query: string, name: string): number {
  const allowed = query.length < LONG_WORD_LENGTH ? 1 : 2;
  if (query.length < MIN_TYPO_LENGTH || name.length < query.length - allowed) return 0;
  // The user may still be typing, so the beginning of a longer name counts as well.
  const beginning = name.slice(0, query.length + allowed);
  const distances = editDistances(query, beginning);
  if (beginning === name && distances[name.length] <= allowed) return 0.4;
  return Math.min(...distances) <= allowed ? 0.2 : 0;
}

function compareSpelling(query: string, name: string, allowTypos: boolean): number {
  if (query === name) return 1;
  if (name.startsWith(query)) return 0.8;
  if (query.length >= MIN_SUBSTRING_LENGTH && name.includes(query)) return 0.5;
  if (!allowTypos) return 0;
  // "Ostbahnhof" is "Ost" and "Westfalen" is "Westf" in the data.
  const isShortened = name.length >= MIN_SUBSTRING_LENGTH && query.startsWith(name);
  return isShortened ? 0.3 : compareTypo(query, name);
}

function compareWords(query: Word, name: Word, allowTypos: boolean): number {
  return Math.max(
    ...query.flatMap((q) => name.map((n) => compareSpelling(q, n, allowTypos)))
  );
}

/**
 * 0 if a required word of the query is missing, otherwise higher is better. Many names leave
 * out the city: "Berlin Alexanderplatz" is only "Alexanderplatz" in the data. So a word can
 * also be in the place, but at least one has to be in the name.
 */
function scoreStation(query: Word[], { name, place }: StationWords, allowTypos: boolean): number {
  const isOptional = (word: Word) => OPTIONAL_WORDS.has(word[0]);
  const allOptional = query.every(isOptional);
  let total = 0;
  let isNamed = false;
  for (const word of query) {
    const best = Math.max(0, ...name.map((n) => compareWords(word, n, allowTypos)));
    if (best > 0) {
      total += best;
      isNamed ||= allOptional || !isOptional(word);
    } else if (allOptional || !isOptional(word)) {
      if (!place.some((p) => compareWords(word, p, false) > 0)) return 0;
    }
  }
  if (!isNamed) return 0;
  const startsAlike = name.length > 0 && compareWords(query[0], name[0], allowTypos) > 0;
  return total / query.length + (startsAlike ? 0.3 : 0);
}

interface StationWords {
  name: Word[];
  /** City and state */
  place: Word[];
}

const wordCache = new WeakMap<Station, StationWords>();

function stationWords(station: Station): StationWords {
  let words = wordCache.get(station);
  if (!words) {
    words = {
      name: toWords(station.name).map(withOtherForms),
      place: toWords(`${station.city ?? ""} ${station.state}`),
    };
    wordCache.set(station, words);
  }
  return words;
}

function rankStations(
  stations: Station[],
  query: Word[],
  allowTypos: boolean
): Station[] {
  return stations
    .map((station) => {
      const words = stationWords(station);
      const match = scoreStation(query, words, allowTypos);
      // Among similar matches, important stations and short names come first.
      const rank = match + station.pointValue / 500 - words.name.length / 100;
      return { station, match, rank };
    })
    .filter(({ match }) => match > 0)
    .sort((a, b) => b.rank - a.rank || a.station.name.localeCompare(b.station.name, "de"))
    .map(({ station }) => station);
}

/** Also finds "badkissingen". */
function isFullName(query: Word[], station: Station): boolean {
  const { name } = stationWords(station);
  const joined = (words: Word[]) => words.map(([spelling]) => spelling).join("");
  return (
    joined(name) === joined(query) ||
    (name.length === query.length &&
      name.every((word, index) => query[index].some((spelling) => word.includes(spelling))))
  );
}

/**
 * Stations whose name contains every word of the query, best match first.
 * Typos only count if no station in any state matches without them. Otherwise
 * "Köln" in Bavaria would find "Kolbermoor".
 */
export function searchStations(
  stations: Station[],
  query: string,
  { state = "", limit = 20 } = {}
): Station[] {
  const words = toWords(query);
  const nameWords = words.filter(
    ([word]) => !STATION_WORDS.some((stationWord) => stationWord.startsWith(word))
  );
  const queries = [words, nameWords].filter((candidate) => candidate.length > 0);
  // "Baden-Baden Bahnhof" also fits "Wiesbaden Hbf", but there is a station with exactly this name.
  const fullNames =
    nameWords.length > 0 ? stations.filter((station) => isFullName(nameWords, station)) : [];

  for (const allowTypos of [false, true]) {
    for (const candidate of queries) {
      const found = rankStations(stations, candidate, allowTypos);
      if (found.length > 0) {
        return [...new Set([...fullNames, ...found])]
          .filter((station) => !state || station.state === state)
          .slice(0, limit);
      }
    }
  }
  return [];
}

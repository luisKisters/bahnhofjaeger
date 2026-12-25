import type { Station } from "./db";

/** Words that people add or leave out: "Frankfurt am Main" is "Frankfurt (Main)" in the data. */
const OPTIONAL_WORDS = new Set(["a", "am", "an", "b", "bei", "d", "der", "im", "in"]);

/** Different spellings of the same word. */
const ALIASES: Record<string, string> = {
  hauptbahnhof: "hbf",
  bahnhof: "bf",
  sankt: "st",
};

const MIN_SUBSTRING_LENGTH = 3;
const MIN_TYPO_LENGTH = 4;
const LONG_WORD_LENGTH = 8;

/** One word in all its spellings: "Köln" is ["koeln", "koln"]. */
type Word = string[];

function toWords(text: string): Word[] {
  return text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .split(/[^\p{Letter}\p{Number}\p{Mark}]+/u)
    .filter(Boolean)
    .map((word) => {
      const composed = word.normalize("NFC");
      const german = composed.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
      const spellings = [german, composed].map((spelling) => {
        const plain = spelling.normalize("NFD").replace(/\p{Mark}/gu, "");
        return ALIASES[plain] ?? plain;
      });
      // "Weinstraße" is "Weinstr" in the data.
      const abbreviated = spellings.map((spelling) => spelling.replace(/strasse$/, "str"));
      return [...new Set([...spellings, ...abbreviated])];
    });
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
  return allowTypos ? compareTypo(query, name) : 0;
}

function compareWords(query: Word, name: Word, allowTypos: boolean): number {
  return Math.max(
    ...query.flatMap((q) => name.map((n) => compareSpelling(q, n, allowTypos)))
  );
}

/** 0 if a required word of the query is missing in the name, otherwise higher is better. */
function scoreName(query: Word[], name: Word[], allowTypos: boolean): number {
  const isOptional = (word: Word) => OPTIONAL_WORDS.has(word[0]);
  const allOptional = query.every(isOptional);
  let total = 0;
  for (const word of query) {
    const best = Math.max(0, ...name.map((n) => compareWords(word, n, allowTypos)));
    if (best === 0 && (allOptional || !isOptional(word))) return 0;
    total += best;
  }
  const startsAlike = name.length > 0 && compareWords(query[0], name[0], allowTypos) > 0;
  return total / query.length + (startsAlike ? 0.3 : 0);
}

const wordCache = new WeakMap<Station, Word[]>();

function stationWords(station: Station): Word[] {
  let words = wordCache.get(station);
  if (!words) {
    words = toWords(station.name);
    wordCache.set(station, words);
  }
  return words;
}

/** Stations whose name contains every word of the query, best match first. */
export function searchStations(
  stations: Station[],
  query: string,
  limit = 20
): Station[] {
  const queryWords = toWords(query);
  if (queryWords.length === 0) return [];

  const search = (allowTypos: boolean) =>
    stations
      .map((station) => {
        const words = stationWords(station);
        const match = scoreName(queryWords, words, allowTypos);
        // Among similar matches, important stations and short names come first.
        const rank = match + station.pointValue / 500 - words.length / 100;
        return { station, match, rank };
      })
      .filter(({ match }) => match > 0)
      .sort(
        (a, b) => b.rank - a.rank || a.station.name.localeCompare(b.station.name, "de")
      )
      .slice(0, limit)
      .map(({ station }) => station);

  const exact = search(false);
  return exact.length > 0 ? exact : search(true);
}

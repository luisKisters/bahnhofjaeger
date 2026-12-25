import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { Station } from "../app/lib/db.ts";
import { searchStations } from "../app/lib/fuzzySearch.ts";

const csv = readFileSync(new URL("../public/data/station-data.csv", import.meta.url), "utf8");
const stations = csv
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.split(";"))
  .map((row) => ({
    id: row[0],
    name: row[3],
    priceClass: Number(row[4]),
    state: row[5],
    pointValue: row[21] === "true" ? 100 : (8 - Number(row[4])) * 10,
  })) as Station[];

const names = (query: string) => searchStations(stations, query).map(({ name }) => name);

const FIRST_RESULTS = {
  "umlauts, ae and plain vowels": [
    ["köln", "Köln Hbf"],
    ["koeln", "Köln Hbf"],
    ["koln", "Köln Hbf"],
    ["duesseldorf flughafen", "Düsseldorf Flughafen"],
  ],
  "Hbf, St. and Str. in every spelling": [
    ["münchen hauptbahnhof", "München Hbf"],
    ["sankt wendel", "St. Wendel"],
    ["friedrichstr", "Berlin-Friedrichstraße"],
    ["friedrichstras", "Berlin-Friedrichstraße"],
    ["neustadt weinstraße", "Neustadt (Weinstr) Hbf"],
  ],
  "words without the punctuation of the name": [
    ["hamburg altona", "Hamburg-Altona"],
    ["köln messe", "Köln Messe/Deutz"],
    ["frankfurt am main hbf", "Frankfurt (Main) Hbf"],
    ["frankfurt fl", "Frankfurt (Main) Flughafen Regionalbahnhof"],
  ],
  typos: [
    ["düseldorf", "Düsseldorf Hbf"],
    ["stutgart", "Stuttgart Hbf"],
    ["müncehn", "München Hbf"],
    ["wuppertl", "Wuppertal Hbf"],
  ],
  "short names before long ones": [
    ["au", "Au (Sieg)"],
    ["berlin", "Berlin Hauptbahnhof"],
  ],
};

for (const [title, cases] of Object.entries(FIRST_RESULTS)) {
  test(title, () => {
    for (const [query, expected] of cases) assert.equal(names(query)[0], expected, query);
  });
}

test("every word has to match", () => {
  assert.deepEqual(names("hamburg altona"), ["Hamburg-Altona"]);
  assert.deepEqual(names("hamburg xyzq"), []);
});

test("no results for nothing and for nonsense", () => {
  for (const query of ["", "  ", "-", "xyzq"]) assert.deepEqual(names(query), []);
});

test("exact matches hide typo matches", () => {
  assert.ok(names("essen").every((name) => /essen/i.test(name)));
});

test("stations are found by their own name", () => {
  const sample = stations.filter((_, index) => index % 20 === 0);
  const missing = sample.filter(
    (station) => !searchStations(stations, station.name, 50).some(({ name }) => name === station.name)
  );
  assert.deepEqual(missing.map(({ name }) => name), []);
});

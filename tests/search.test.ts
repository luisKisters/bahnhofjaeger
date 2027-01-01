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
    city: row[10],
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
    ["neustadt an der weinstrass", "Neustadt (Weinstr) Hbf"],
  ],
  "Bahnhof added to the name": [
    ["köln bahnhof", "Köln Hbf"],
    ["bahnhof bonn", "Bonn Hbf"],
    ["erlangen bahnhof", "Erlangen"],
    ["erlangen hbf", "Erlangen"],
    ["münchen ostbahnhof", "München Ost"],
    ["münster westfalen", "Münster (Westf) Hbf"],
    ["köln bhf", "Köln Hbf"],
    ["erlangen bhf.", "Erlangen"],
    ["s-bahnhof alexanderplatz", "Alexanderplatz"],
  ],
  "words without the punctuation of the name": [
    ["hamburg altona", "Hamburg-Altona"],
    ["köln messe", "Köln Messe/Deutz"],
    ["frankfurt am main hbf", "Frankfurt (Main) Hbf"],
    ["frankfurt fl", "Frankfurt (Main) Flughafen Regionalbahnhof"],
  ],
  "the city in front of a name that leaves it out": [
    ["berlin alexanderplatz", "Alexanderplatz"],
    ["hamburg sternschanze", "Sternschanze"],
  ],
  "no space between the words": [
    ["badkissingen", "Bad Kissingen"],
    ["badenbaden", "Baden-Baden"],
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

test("main stations stay visible while Hauptbahnhof is typed", () => {
  const missing = stations
    .filter(({ name }) => / Hbf$/.test(name))
    .flatMap((station) =>
      [..."hauptbahnhof"].map((_, end) => [
        station.name,
        station.name.replace("Hbf", "hauptbahnhof".slice(0, end + 1)),
      ])
    )
    .filter(([name, query]) => !names(query).includes(name));
  assert.deepEqual(missing, []);
});

test("every station is found with Bahnhof added", () => {
  const sample = stations.filter((_, index) => index % 20 === 0);
  for (const added of ["Bahnhof", "Bhf"]) {
    const missing = sample.filter(
      ({ id, name }) => !searchStations(stations, `${name} ${added}`).some((found) => found.id === id)
    );
    assert.deepEqual(missing.map(({ name }) => name), [], added);
  }
  // "Wiesbaden Hbf" also has every word of this query
  assert.equal(names("baden-baden bahnhof")[0], "Baden-Baden");
});

test("the state filter hides other states and does not guess typos", () => {
  const inState = (query: string, state: string) =>
    searchStations(stations, query, { state }).map(({ name }) => name);
  assert.equal(inState("münchen", "Bayern")[0], "München Hbf");
  assert.equal(inState("müncehn", "Bayern")[0], "München Hbf");
  assert.deepEqual(inState("köln", "Bayern"), []);
});

test("exact matches hide typo matches", () => {
  assert.ok(names("essen").every((name) => /essen/i.test(name)));
});

test("stations are found by their own name", () => {
  const sample = stations.filter((_, index) => index % 20 === 0);
  const missing = sample.filter(
    (station) => !searchStations(stations, station.name, { limit: 50 }).some(({ name }) => name === station.name)
  );
  assert.deepEqual(missing.map(({ name }) => name), []);
});

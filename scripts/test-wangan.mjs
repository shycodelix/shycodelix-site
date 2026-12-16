/* ---------------------------------------------------------------------------
   R-013 #23 — the Wangan card, its old save, and one run of the expressway.

   The fixture is the old cabinet's card exactly as its own reader expects it:
   `name`, `car`, `course`, `km`, `records{distance,top,split,rival}` and no
   version field. It is built from the layout this repository documents in
   `lib/wangan/card.js`; there is no binary WMMTD_XYZ.EXE file format documented
   anywhere in the repository, and this test does not invent one.
   --------------------------------------------------------------------------- */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { CARD_KEY, CARD_VERSION, emptyCard, LEGACY_CARD_KEY, parseCard, readCard, writeCard } from "../lib/wangan/card.js";
import { createRace, DISTANCE_GOAL, formatClock, pauseRace, raceResult, remainingMs, RACE_MS, stepRace, togglePause } from "../lib/wangan/race.js";

const FIXTURE = readFileSync("scripts/fixtures/wmmtd-card-v1.json", "utf8");

function store(initial = {}) {
  const data = new Map(Object.entries(initial));
  const writes = [];
  return {
    writes,
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      writes.push(key);
      data.set(key, value);
    },
  };
}

test("a real old card lands on the right values", () => {
  const storage = store({ [LEGACY_CARD_KEY]: FIXTURE });
  const { card, migrated } = readCard(storage);
  console.log(`[#23] migrated card: ${JSON.stringify(card)}`);
  assert.equal(migrated, true);
  assert.equal(card.version, CARD_VERSION);
  assert.equal(card.name, "SHY-032");
  assert.equal(card.car, 2);
  assert.equal(card.course, 1);
  assert.equal(card.km, 412);
  assert.deepEqual(card.records, { distance: 4980, top: 331, split: 21.48, rival: 640 });
  assert.deepEqual(storage.writes, [CARD_KEY], "it is copied forward exactly once");
});

test("the migration is idempotent: a second read does not migrate again", () => {
  const storage = store({ [LEGACY_CARD_KEY]: FIXTURE });
  const first = readCard(storage);
  const second = readCard(storage);
  console.log(`[#23] second read: migrated ${second.migrated}, writes ${storage.writes.length}`);
  assert.equal(first.migrated, true);
  assert.equal(second.migrated, false);
  assert.deepEqual(second.card, first.card);
  assert.equal(storage.writes.length, 1, "one write, not one per load");
});

test("a truncated file is not a card, and it never wipes a good one", () => {
  const good = JSON.stringify({ ...emptyCard(), km: 900 });
  for (const text of ['{"name":"SHY', "", "  ", "{]"]) {
    const storage = store({ [CARD_KEY]: text, [LEGACY_CARD_KEY]: good });
    const { card } = readCard(storage);
    // The truncated new key is ignored and the old card is read instead: a
    // damaged save must not cost the driver a good one.
    assert.equal(card.km, 900, `a truncated value does not win: ${JSON.stringify(text)}`);
    assert.notEqual(card.km, 0);
  }
  assert.equal(parseCard('{"name":"SHY'), null);
});

test("a file that is not a save at all is refused, not read as zeros", () => {
  for (const junk of ["hello", "42", "[]", "null", '"card"', "{}"]) {
    const parsed = parseCard(junk);
    if (junk === "{}") {
      assert.equal(parsed.card.km, 0, "an empty object is an empty card, not a crash");
    } else {
      assert.equal(parsed, null, `${junk} is not a card`);
    }
  }
  const storage = store({ [CARD_KEY]: "hello" });
  const { card, migrated } = readCard(storage);
  assert.deepEqual(card, emptyCard());
  assert.equal(migrated, false);
  assert.equal(storage.writes.length, 0, "nothing is written from a file that is not a save");
});

test("a card written by a newer build is never made older", () => {
  const future = JSON.stringify({ ...emptyCard(), version: CARD_VERSION + 5, km: 1234 });
  const storage = store({ [CARD_KEY]: future });
  const { card, version, migrated } = readCard(storage);
  assert.equal(version, CARD_VERSION + 5);
  assert.equal(card.km, 1234);
  assert.equal(migrated, false);
  const wrote = writeCard(storage, { ...card, km: 1 });
  assert.equal(wrote, false, "the version only goes forward");
  assert.equal(storage.writes.length, 0);
});

test("a corrupt store never wipes a good card", () => {
  const good = store({ [CARD_KEY]: JSON.stringify({ ...emptyCard(), km: 77 }) });
  assert.equal(writeCard(good, { ...emptyCard(), km: 78 }), true);
  assert.equal(JSON.parse(good.getItem(CARD_KEY)).km, 78);
  const broken = { getItem: () => { throw new Error("nope"); }, setItem: () => { throw new Error("nope"); } };
  assert.doesNotThrow(() => readCard(broken));
  assert.equal(writeCard(broken, emptyCard()), false);
  assert.deepEqual(readCard(broken).card, emptyCard());
});

test("a run counts down, and a paused run counts nothing", () => {
  let race = createRace(0);
  race = stepRace(race, 1000, 10);
  assert.equal(race.elapsed, 1000);
  race = pauseRace(race);
  race = stepRace(race, 5000, 20);
  assert.equal(race.elapsed, 1000, "a paused frame takes no time");
  assert.equal(race.distance, 20, "but the car's position is kept");
  race = togglePause(race);
  race = stepRace(race, 500, 30);
  assert.equal(race.elapsed, 1500);
});

test("a run finishes on distance or on time, once, and says which", () => {
  let byDistance = createRace(0);
  byDistance = stepRace(byDistance, 1000, DISTANCE_GOAL);
  assert.equal(byDistance.finished, true);
  assert.equal(byDistance.reason, "distance");
  const again = stepRace(byDistance, 60_000, DISTANCE_GOAL + 900);
  assert.equal(again.elapsed, byDistance.elapsed, "a finished run stops the clock");

  let byTime = createRace(0);
  byTime = stepRace(byTime, RACE_MS, 10);
  assert.equal(byTime.finished, true);
  assert.equal(byTime.reason, "time");
  assert.equal(remainingMs(byTime), 0);
  const result = raceResult(byTime);
  console.log(`[#23] result: ${JSON.stringify(result)}`);
  assert.equal(result.clock, "3:00");
  assert.equal(formatClock(RACE_MS + 900), "3:01", "the formatter is not a clamp");
  assert.equal(raceResult(stepRace(createRace(0), RACE_MS + 900, 10)).clock, "3:00", "the race is: elapsed stops at the limit");
});

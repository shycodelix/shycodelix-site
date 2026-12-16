/**
 * The work index's decisions, tested without a browser.
 *
 * `lib/work.js` holds the four things the index decides — which disciplines
 * exist, which studies one shows, whether the address asked for a filter that
 * exists, and the reading time and year a row offers. None of them needs a
 * click, and the one that reads the address is the one a shared link depends
 * on, which is why it is a function rather than an effect.
 *
 * Usage:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { ALL, countOf, disciplineFrom, filterNames, matchParts, normalizeQuery, readingMinutes, searched, visibleStudies, yearOf } from "../lib/work.js";

const studies = [
  {
    slug: "a",
    disciplines: ["Operations", "Production"],
    standfirst: "one two three",
    sections: [],
    meta: [["Year", "2026"]],
  },
  { slug: "b", disciplines: ["Production"], standfirst: "four", meta: [] },
  { slug: "c", meta: [["Year", "2024"]] },
];

test("the disciplines come from the studies, never typed twice", () => {
  assert.deepEqual(filterNames(studies), [ALL, "Operations", "Production"]);
  assert.deepEqual(filterNames([]), [ALL]);
});

test("a discipline shows only its own studies, in reading order", () => {
  assert.deepEqual(visibleStudies(studies, "Production").map((s) => s.slug), ["a", "b"]);
  assert.deepEqual(visibleStudies(studies, "Operations").map((s) => s.slug), ["a"]);
});

test("all work shows everything, including a study without a discipline", () => {
  assert.deepEqual(visibleStudies(studies, ALL).map((s) => s.slug), ["a", "b", "c"]);
  assert.equal(visibleStudies(studies, undefined).length, 3);
});

test("a known discipline is the filter the address asked for", () => {
  assert.equal(disciplineFrom("?discipline=Production", filterNames(studies)), "Production");
  assert.equal(disciplineFrom("?discipline=Operations&x=1", filterNames(studies)), "Operations");
});

test("an unknown discipline is not a filter", () => {
  assert.equal(disciplineFrom("?discipline=Nope", filterNames(studies)), null);
  assert.equal(disciplineFrom("?discipline=", filterNames(studies)), null);
  assert.equal(disciplineFrom("", filterNames(studies)), null);
});

test("reading time counts the copy, and never falls below a minute", () => {
  assert.equal(readingMinutes({}), 1);
  assert.equal(readingMinutes({ standfirst: "one two three" }), 1);
  assert.equal(readingMinutes({ standfirst: Array(240).fill("word").join(" ") }), 1);
  assert.equal(readingMinutes({ standfirst: Array(241).fill("word").join(" ") }), 2);
  assert.equal(
    readingMinutes({
      standfirst: "four",
      sections: [{ h: "five", p: ["six seven eight"] }],
    }),
    1,
    "the heading and the paragraphs are counted with the standfirst"
  );
});

test("the year is the dated record, or nothing", () => {
  assert.equal(yearOf(studies[0]), "2026");
  assert.equal(yearOf(studies[1]), "");
  assert.equal(yearOf({}), "");
  assert.equal(yearOf({ meta: [["Role", "Everything"]] }), "");
});


test("a query is normalised before it is matched", () => {
  assert.equal(normalizeQuery("  Production   Ops "), "production ops");
  assert.equal(normalizeQuery(""), "");
  assert.equal(normalizeQuery(null), "");
});

test("an empty search is not a filter", () => {
  assert.deepEqual(searched(studies, "   ").map((s) => s.slug), ["a", "b", "c"]);
  assert.deepEqual(searched(studies, "").map((s) => s.slug), ["a", "b", "c"]);
});

test("every word has to appear somewhere in the record", () => {
  assert.deepEqual(searched(studies, "prod").map((s) => s.slug), ["a", "b"]);
  assert.deepEqual(searched(studies, "operations production").map((s) => s.slug), ["a"]);
  assert.deepEqual(searched(studies, "2026").map((s) => s.slug), ["a"]);
  assert.deepEqual(searched(studies, "2024").map((s) => s.slug), ["c"]);
});

test("the words in the title, the kicker and the standfirst all count", () => {
  assert.deepEqual(searched(studies, "four").map((s) => s.slug), ["b"]);
  assert.deepEqual(searched(studies, "one two").map((s) => s.slug), ["a"]);
});

test("a search that matches nothing is empty, not an error", () => {
  assert.deepEqual(searched(studies, "dota"), []);
  assert.deepEqual(searched([], "anything"), []);
});

test("a search narrows a discipline rather than replacing it", () => {
  const inProduction = visibleStudies(studies, "Production");
  assert.deepEqual(searched(inProduction, "four").map((s) => s.slug), ["b"]);
  assert.deepEqual(searched(inProduction, "2024"), [], "the year is on a study outside the filter");
});


test("a filter says how many stories it holds before it is chosen", () => {
  assert.equal(countOf(studies, ALL), 3);
  assert.equal(countOf(studies, "Production"), 2);
  assert.equal(countOf(studies, "Operations"), 1);
  assert.equal(countOf(studies, "Nothing"), 0);
});

test("a row can say which words matched", () => {
  const parts = matchParts("Red Bull Wings Cup", "wings");
  assert.deepEqual(parts.map((p) => p.text), ["Red Bull ", "Wings", " Cup"]);
  assert.deepEqual(parts.map((p) => p.match), [false, true, false]);
  assert.equal(parts.map((p) => p.text).join(""), "Red Bull Wings Cup", "the copy is untouched");
});

test("a search with no words does not mark anything", () => {
  assert.deepEqual(matchParts("Production", "  "), [{ text: "Production", match: false }]);
  assert.deepEqual(matchParts("", "work"), []);
});

test("a character a pattern would read as syntax is a character", () => {
  const parts = matchParts("a+b (ops)", "a+b");
  assert.equal(parts.map((p) => p.text).join(""), "a+b (ops)", "the copy is untouched");
  assert.equal(parts.filter((p) => p.match).map((p) => p.text).join(""), "a+b");
  const paren = matchParts("a+b (ops)", "(");
  assert.equal(paren.filter((p) => p.match).map((p) => p.text).join(""), "(");
});

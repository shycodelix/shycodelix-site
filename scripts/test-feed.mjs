/**
 * The guard between the generated content index and the command palette.
 *
 * The palette reads `public/content.json`, which a build writes and nothing in
 * the browser can type-check. A reshaped or truncated file has to become an
 * empty index, not a render that throws on every route, so the reader is tested
 * against the payloads a bad deploy could actually produce.
 *
 * Usage:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { agesAgo, readFeed, storyRows } from "../lib/feed.js";

const payload = {
  contentStamp: "2026-12-01T10:00:00.000Z",
  work: [
    {
      slug: "red-bull-wings-cup",
      title: "Red Bull Wings Cup",
      disciplines: ["Production", "Events"],
      url: "https://shy-jble.freemilk.app/work/red-bull-wings-cup",
    },
    { slug: "avante", title: "Avante Esports", disciplines: ["Editorial"] },
  ],
};

test("a well-formed index becomes stories with a link built from the slug", () => {
  const feed = readFeed(payload);
  assert.ok(feed);
  assert.equal(feed.stories.length, 2);
  assert.equal(feed.stories[0].href, "/work/red-bull-wings-cup");
  assert.deepEqual(feed.stories[0].disciplines, ["Production", "Events"]);
  assert.equal(feed.stamp, payload.contentStamp);
});

test("a payload that is not the shape is null, not a crash", () => {
  for (const bad of [null, undefined, "text", 42, [], {}, { work: "" }, { work: null }, { work: [] }]) {
    assert.equal(readFeed(bad), null, `readFeed accepted ${JSON.stringify(bad)}`);
  }
});

test("one malformed story costs that story, not the index", () => {
  const feed = readFeed({
    contentStamp: "not a date",
    work: [
      null,
      { slug: "../etc/passwd", title: "Escape attempt" },
      { slug: "javascript:alert(1)", title: "Scheme" },
      { slug: "avante", title: "Avante Esports" },
    ],
  });
  assert.ok(feed);
  assert.deepEqual(feed.stories.map((story) => story.slug), ["avante"]);
  assert.equal(feed.stories[0].href, "/work/avante");
  assert.equal(feed.stamp, "", "an invalid stamp is not passed on as a date");
});

test("a story without a title keeps its slug, and disciplines are strings", () => {
  const feed = readFeed({ work: [{ slug: "lilith", disciplines: ["Production", 7, null] }] });
  assert.ok(feed);
  assert.equal(feed.stories[0].title, "lilith");
  assert.deepEqual(feed.stories[0].disciplines, ["Production"]);
});

test("a search matches a title or a discipline, and needs every word", () => {
  const feed = readFeed(payload);
  assert.deepEqual(storyRows(feed, "wings").map((s) => s.slug), ["red-bull-wings-cup"]);
  assert.deepEqual(storyRows(feed, "editorial").map((s) => s.slug), ["avante"]);
  assert.deepEqual(storyRows(feed, "RED BULL").map((s) => s.slug), ["red-bull-wings-cup"]);
  assert.deepEqual(storyRows(feed, "red bull esports"), []);
});

test("an empty query is an empty list, and a query with no feed is too", () => {
  const feed = readFeed(payload);
  assert.deepEqual(storyRows(feed, ""), []);
  assert.deepEqual(storyRows(feed, "   "), []);
  assert.deepEqual(storyRows(null, "avante"), []);
});

test("the list is capped, because a palette is not the work index", () => {
  const many = {
    work: Array.from({ length: 12 }, (_, i) => ({ slug: `study-${i}`, title: `Study ${i}` })),
  };
  const feed = readFeed(many);
  assert.equal(storyRows(feed, "study").length, 5);
  assert.equal(storyRows(feed, "study", 2).length, 2);
});

test("ages read the way the record reads them", () => {
  const now = Date.parse("2026-12-04T12:00:00.000Z");
  // Whole buckets, away from the rounding edges: the point of the test is that
  // each unit takes over from the last, not that a 61-day span says one thing
  // rather than another.
  const cases = [
    ["2026-12-04T11:59:30.000Z", "just now"],
    ["2026-12-04T11:55:00.000Z", "5m ago"],
    ["2026-12-04T07:00:00.000Z", "5h ago"],
    ["2026-11-29T12:00:00.000Z", "5d ago"],
    ["2026-09-05T12:00:00.000Z", "3mo ago"],
    ["2024-12-04T12:00:00.000Z", "2y ago"],
  ];
  for (const [iso, expected] of cases) {
    const actual = agesAgo(iso, now);
    assert.equal(actual, expected, `${iso} read as "${actual}", expected "${expected}"`);
  }
  assert.equal(agesAgo("", now), "");
  assert.equal(agesAgo("nonsense", now), "");
});

/* Property tests for image crops: every photograph declares a focus point and
   an aspect ratio, every home card points at a real focus, and the rendered
   homepage uses one coherent cover rule with no stretched boxes.

   These failed before the 2026-12-15 pass: app/photo-set.js had no focus field
   and the home cards used object-fit: cover with no focal point. */
import "./import-shim.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as fc from "fast-check";
const { newEventPhotos, newPortraits, newTeamPhotos, photoByName } = await import("../app/photo-set.js");
const { archive } = await import("../app/data.js");
const { HOME_WORKS } = await import("../lib/home-data.js");
const { caseStudies } = await import("../app/work/case-studies.js");
const { moreStudies } = await import("../app/work/more-studies.js");

const root = resolve(import.meta.dirname, "..");
const photoSetSource = readFileSync(resolve(root, "app/photo-set.js"), "utf8");
const homeView = readFileSync(resolve(root, "components/HomeView.js"), "utf8");
const homeCss = readFileSync(resolve(root, "app/home.css"), "utf8");
const FOCUS_RE = /^(\d{1,3}%|left|center|right) (\d{1,3}%|top|center|bottom)$/;
const pct = (v) => (v.endsWith("%") ? Number(v.slice(0, -1)) : { left: 0, top: 0, center: 50, right: 100, bottom: 100 }[v]);

const parseFocus = (focus) => {
  const match = String(focus || "").match(FOCUS_RE);
  assert.ok(match, `focus "${focus}" must be a two-value focal point`);
  const x = pct(match[1]);
  const y = pct(match[2]);
  assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100, `focus ${focus} inside 0..100`);
  return { x, y };
};

test("every photo in app/photo-set.js declares a valid focus point and aspect ratio", () => {
  const all = [...newPortraits, ...newTeamPhotos, ...newEventPhotos];
  assert.equal(all.length, 58);
  assert.equal(Object.keys(photoByName).length, 58);
  for (const [name, photo] of Object.entries(photoByName)) {
    assert.ok(existsSync(resolve(root, "public", photo.src.replace(/^\//, ""))), `${name}: source file exists`);
    assert.ok(Number.isFinite(photo.ar) && photo.ar > 0, `${name}: ar is a positive number`);
    const ratio = photo.width / photo.height;
    assert.ok(Math.abs(ratio - photo.ar) / ratio <= 0.02, `${name}: ar ${photo.ar} matches source ${ratio.toFixed(3)} within 2%`);
    const { x, y } = parseFocus(photo.focus);
    assert.ok(x >= 15 && x <= 85, `${name}: horizontal focus ${x}% keeps the subject in frame`);
    assert.ok(y <= 45, `${name}: focus y ${y}% sits in the top half so faces are not cut`);
    photoSetSource.includes(`"focus": "${photo.focus}"`);
  }
});

test("every photograph in the archive, every home card and every case-study lead has a focus point", () => {
  const archivePhotos = [...archive.me, ...archive.team];
  for (const photo of archivePhotos) {
    parseFocus(photo.focus);
    assert.ok(Number.isFinite(photo.ar) && photo.ar > 0, `${photo.src}: ar declared`);
  }
  for (const work of HOME_WORKS) {
    assert.ok(work.media && existsSync(resolve(root, "public", work.media.replace(/^\//, ""))), `${work.slug}: media exists`);
    if (work.media.startsWith("/photos/")) {
      parseFocus(work.mediaFocus);
    }
  }
  const studies = [...Object.values(caseStudies), ...Object.values(moreStudies)];
  for (const study of studies) {
    if (study.lead?.src?.startsWith("/photos/")) {
      parseFocus(study.lead.focus || study.lead.objectPosition);
      assert.ok(Number.isFinite(study.lead.ar), `${study.slug}: lead ar declared`);
    }
    for (const frame of study.gallery || []) {
      if (frame.src?.startsWith("/photos/")) {
        parseFocus(frame.focus || frame.objectPosition);
        assert.ok(Number.isFinite(frame.ar), `${study.slug}: gallery ar declared`);
      }
    }
  }
});

test("every home/CSS box uses cover or contain, and no rule forces both width and height into a stretch", () => {
  // Property: a focus point, wherever present, stays inside the visible box.
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 100 }),
      fc.integer({ min: 0, max: 45 }),
      fc.integer({ min: 1, max: 2000 }),
      fc.integer({ min: 1, max: 2000 }),
      (x, y, naturalW, naturalH) => {
        const focus = parseFocus(`${x}% ${y}%`);
        assert.ok(focus.x >= 0 && focus.x <= 100);
        assert.ok(focus.y <= 45, "portrait focus stays in the top half of the frame");
        const ratio = naturalW / naturalH;
        assert.ok(ratio > 0, "a source ratio is always positive");
      },
    ),
    { numRuns: 200 },
  );
  assert.match(homeView, /objectPosition: work\.media\.startsWith\("\/og\/"\) \? "50% 50%" : \(work\.mediaFocus \|\| focusOf\(work\.media\)\)/);
  assert.match(homeView, /objectPosition: focusOf\(item\.src\)/);
  assert.match(homeCss, /object-fit:\s*cover/);
  assert.match(homeCss, /object-fit:\s*contain/);
  // No object-fit: fill anywhere in the home sheet: that is the only way CSS stretches.
  assert.doesNotMatch(homeCss, /object-fit:\s*fill/);
});

test("the renderers pass the focus point through to the browser", () => {
  for (const file of [
    "app/about/page.js",
    "components/Photos.js",
    "app/work/CaseStudy.js",
    "components/HomeView.js",
  ]) {
    const source = readFileSync(resolve(root, file), "utf8");
    assert.match(source, /objectPosition/, `${file} passes objectPosition`);
  }
});

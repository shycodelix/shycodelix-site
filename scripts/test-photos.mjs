/* Property tests for the real event photographs and their fallback placeholders. */
import "./import-shim.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";

const { photos: careerPhotos, archive } = await import("../app/data.js");
const { newEventPhotos, newPortraits, newTeamPhotos, photoByName } = await import("../app/photo-set.js");
const { caseStudies } = await import("../app/work/case-studies.js");
const { moreStudies } = await import("../app/work/more-studies.js");
const { HOME_WORKS } = await import("../lib/home-data.js");

const publicFile = (url) => resolve("public", url.replace(/^\//, ""));
const PHOTO_URL = /\/photos\/[^\s,"']+\.(?:jpe?g|webp|png|avif)/gi;

function parseJpeg(file) {
  const buf = readFileSync(file);
  assert.equal(buf[0], 0xff, `${file} is not a JPEG`);
  assert.equal(buf[1], 0xd8, `${file} is not a JPEG`);
  let orientation = 1;
  let width = 0;
  let height = 0;
  let i = 2;
  const tiff16 = (start, little, at) => (little ? buf.readUInt16LE(start + at) : buf.readUInt16BE(start + at));
  const tiff32 = (start, little, at) => (little ? buf.readUInt32LE(start + at) : buf.readUInt32BE(start + at));
  const exifOrientation = (start) => {
    const endian = buf.toString("latin1", start, start + 2);
    const little = endian === "II";
    if (!little && endian !== "MM") return 1;
    if (tiff16(start, little, 2) !== 42) return 1;
    const ifd = tiff32(start, little, 4);
    const count = tiff16(start, little, ifd);
    for (let n = 0; n < count; n += 1) {
      const entry = ifd + 2 + n * 12;
      if (tiff16(start, little, entry) === 0x0112) return tiff16(start, little, entry + 8);
    }
    return 1;
  };
  while (i + 3 < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    if (marker === 0xd9 || marker === 0xda) break;
    const len = buf.readUInt16BE(i + 2);
    const data = i + 4;
    if (marker === 0xe1 && buf.toString("latin1", data, data + 4) === "Exif" && buf[data + 4] === 0) {
      orientation = exifOrientation(data + 6);
    }
    const isSof = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isSof) {
      height = buf.readUInt16BE(i + 5);
      width = buf.readUInt16BE(i + 7);
    }
    i += 2 + len;
  }
  const swapped = orientation >= 5;
  return { width: swapped ? height : width, height: swapped ? width : height, orientation };
}

function collectPhotoUrls(value, out = new Set()) {
  if (typeof value === "string") {
    for (const match of value.match(PHOTO_URL) || []) out.add(match);
  } else if (Array.isArray(value)) {
    for (const item of value) collectPhotoUrls(item, out);
  } else if (value && typeof value === "object") {
    for (const item of Object.values(value)) collectPhotoUrls(item, out);
  }
  return out;
}

test("every photo path on the page resolves to an existing file", () => {
  const urls = collectPhotoUrls({
    careerPhotos,
    archive,
    caseStudies,
    moreStudies,
    HOME_WORKS,
    newPortraits,
    newTeamPhotos,
    newEventPhotos,
  });
  assert.ok(urls.size > 50, `expected the new photographs and fallbacks, found ${urls.size} paths`);
  const missing = [...urls].filter((url) => !existsSync(publicFile(url)));
  assert.deepEqual(missing, [], `missing photo files: ${missing.join(", ")}`);
});

test("all 35 new photos have native originals and web copies no larger than the original", () => {
  assert.equal(Object.keys(photoByName).length, 35);
  assert.equal(newPortraits.length, 28);
  assert.equal(newTeamPhotos.length, 6);
  assert.equal(newEventPhotos.length, 1);
  for (const [name, photo] of Object.entries(photoByName)) {
    const original = publicFile(`/photos/${name}`);
    const web = publicFile(`/photos/web/${name}`);
    assert.ok(existsSync(original), `original missing: ${name}`);
    assert.ok(existsSync(web), `web copy missing: ${name}`);
    assert.equal(photo.src, `/photos/web/${name}`);
    assert.ok(photo.srcSet, `${name} has no srcset`);
    const sources = photo.srcSet.split(",").map((part) => part.trim());
    assert.equal(sources.length, 2, `${name} must list web and original sources`);
    assert.match(sources[0], new RegExp(`^/photos/web/${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\d+w$`));
    assert.match(sources[1], new RegExp(`^/photos/${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\d+w$`));
    const descriptors = sources.map((part) => Number(part.match(/(\d+)w$/)[1]));
    assert.ok(descriptors[1] > descriptors[0], `${name} original must be the larger srcset source`);

    const originalInfo = parseJpeg(original);
    const webInfo = parseJpeg(web);
    assert.ok(webInfo.width > 0 && webInfo.height > 0, `${name} web copy has readable dimensions`);
    assert.ok(webInfo.width <= originalInfo.width, `${name} web width ${webInfo.width} exceeds original ${originalInfo.width}`);
    assert.ok(webInfo.height <= originalInfo.height, `${name} web height ${webInfo.height} exceeds original ${originalInfo.height}`);
    assert.ok(Math.max(webInfo.width, webInfo.height) <= 2400, `${name} web copy exceeds 2400 px`);
    assert.equal(descriptors[0], webInfo.width, `${name} web descriptor matches the web copy width`);
    assert.equal(descriptors[1], originalInfo.width, `${name} original descriptor matches the original width`);
    assert.ok(statSync(web).size <= statSync(original).size, `${name} web bytes exceed the original`);
  }
});

test("the old placeholder set and entries remain as the last-resort fallback", () => {
  const placeholders = {
    "abaddon-solo.jpg": 85787,
    "abaddon-team.jpg": 171787,
    "boom-solo.jpg": 97210,
    "boom-team.jpg": 211577,
    "lionne.jpg": 145883,
  };
  for (const [name, bytes] of Object.entries(placeholders)) {
    const file = publicFile(`/photos/${name}`);
    assert.ok(existsSync(file), `fallback placeholder missing: ${name}`);
    assert.equal(statSync(file).size, bytes, `fallback placeholder changed: ${name}`);
  }
  for (const name of ["main.jpg", "studio.jpg"]) {
    assert.ok(existsSync(publicFile(`/photos/${name}`)), `fallback placeholder missing: ${name}`);
  }
  const fallbackSources = new Set(careerPhotos.map((photo) => photo.src));
  for (const name of Object.keys(placeholders)) {
    assert.ok(fallbackSources.has(`/photos/${name}`), `${name} is no longer referenced as a fallback`);
  }
  assert.ok(careerPhotos.some((photo) => photo.src === "/photos/studio.jpg"));
  assert.ok(archive.me.some((photo) => photo.src === "/photos/main.jpg"));
  assert.ok(archive.team.some((photo) => photo.src === "/photos/archive/team-abaddon-01.webp"));
  assert.ok(archive.team.some((photo) => photo.src === "/photos/archive/team-boom-01.webp"));
});

test("new photos are wired into portraits, team slots and the work pages with team-named alt text", () => {
  const teamFor = (name) =>
    name.startsWith("abaddon-") ? "Abaddon Esports" : name.startsWith("boom-") ? "BOOM Esports" : "Lionne Esports";
  for (const [name, photo] of Object.entries(photoByName)) {
    assert.ok(photo.alt.includes(teamFor(name)), `${name} alt does not name its team`);
    assert.ok(photo.alt.length > 20, `${name} alt is too thin`);
  }
  for (const photo of newPortraits) {
    assert.ok(archive.me.some((entry) => entry.src === photo.src), `${photo.src} missing from archive.me`);
  }
  for (const photo of newTeamPhotos) {
    assert.ok(archive.team.some((entry) => entry.src === photo.src), `${photo.src} missing from archive.team`);
  }
  assert.match(moreStudies.abaddon.lead.srcSet, /\/photos\/web\/abaddon-/);
  assert.match(moreStudies.lionne.lead.srcSet, /\/photos\/web\/lionne-/);
  assert.ok(moreStudies.lionne.gallery.some((frame) => frame.src === "/photos/web/lionne-wacky-poster.jpg"));
  assert.ok(caseStudies.ti11.gallery.some((frame) => frame.src.includes("/web/boom-")));
  assert.ok(caseStudies["vcl-ph"].gallery.some((frame) => frame.src.includes("/web/abaddon-")));
  assert.ok(careerPhotos.some((photo) => photo.src === "/photos/web/lionne-wacky-poster.jpg"));
  assert.ok(HOME_WORKS.some((work) => work.media === "/photos/web/abaddon-4t1a0717.jpg" && work.mediaSrcSet));
  assert.ok(HOME_WORKS.some((work) => work.media === "/photos/web/boom-bme01103.jpg" && work.mediaSrcSet));
  assert.ok(HOME_WORKS.some((work) => work.media === "/photos/web/lionne-73_03856.jpg" && work.mediaSrcSet));
});

test("every photo renderer passes srcSet through for the new sources", () => {
  for (const file of [
    "components/Photos.js",
    "app/about/page.js",
    "components/HomeView.js",
    "app/work/CaseStudy.js",
  ]) {
    assert.match(readFileSync(file, "utf8"), /srcSet=/, `${file} does not pass srcSet`);
  }
});

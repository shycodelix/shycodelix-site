/* The lab folder: a flat grid of real media from public/media/.
   Layout and labels follow the reference lab as measured in
   packages/editorial/REFERENCE-TOKENS.md: 60 px thumbs, 14 px / 12.6 px file
   names, 13 px / 11.7 px timestamps, 16 px gaps, 18 px padding. The files are
   Shy's own — no remote images and no copied names. */

export const LAB_HEADING = "lab*";

export const LAB_FILES = Object.freeze([
  Object.freeze({ name: "world-spawn-dpr2.png", src: "/media/world-spawn-dpr2.png", kind: "image", stamp: "Dec 12 · 4:15 PM" }),
  Object.freeze({ name: "studio.jpg", src: "/media/studio.jpg", kind: "image", stamp: "Nov 28 · 9:40 PM" }),
  Object.freeze({ name: "on-air.gif", src: "/media/on-air.gif", kind: "gif", stamp: "Dec 03 · 8:12 PM" }),
  Object.freeze({ name: "lower-thirds.mp4", src: "/media/lower-thirds.mp4", kind: "video", stamp: "Nov 30 · 2:06 AM" }),
  Object.freeze({ name: "scene-starting.webp", src: "/media/scene-starting.webp", kind: "image", stamp: "Dec 08 · 7:54 PM" }),
  Object.freeze({ name: "cam-loop.gif", src: "/media/cam-loop.gif", kind: "gif", stamp: "Dec 09 · 11:20 PM" }),
  Object.freeze({ name: "boom-team.jpg", src: "/media/boom-team.jpg", kind: "image", stamp: "Nov 18 · 6:32 PM" }),
  Object.freeze({ name: "idle.webp", src: "/media/idle.webp", kind: "image", stamp: "Dec 04 · 1:08 AM" }),
]);

export function labStamp(date = new Date()) {
  const day = date.toLocaleDateString([], { month: "short", day: "numeric" });
  const time = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return `${day}\n${time}`;
}

/* The source path of every tile is one of the files in public/media/. */
export function labFile(name, rows = LAB_FILES) {
  return rows.find((row) => row.name === name) || null;
}

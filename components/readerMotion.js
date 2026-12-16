/**
 * The reader's motion tokens, in one place.
 *
 * `reducedMotion` is the reader's contract: Reader Mode does not honour the OS
 * request to flatten itself, because the page is the motion. Everything else
 * on the site keeps its own fallbacks. ReaderMotionConfig reads this value
 * rather than repeating it, so the promise is one line to change.
 */
export const READER_MOTION = {
  reducedMotion: "never",
  navigation: {
    aboutScroll: 1.6,
  },
  lenis: {
    lerp: 0.1,
    wheelMultiplier: 1,
  },
  hero: {
    pointer: { duration: 0.6, ease: "power3.out", perspective: 1300, tiltX: 3, tiltY: 4 },
    /* The headline's one-shot type shuffle. `fps` is a cap, not a target: the
       glyphs settle at `stepMs`, and painting that at the display's rate was a
       full re-render of the hero headline on every frame for no visible gain. */
    type: { stepMs: 15, glyphMs: 40, fps: 30 },
    // The entrance reveals the photograph inside each frame, not the frame: the
    // scrub below owns every frame's transform and opacity, and two tweens on
    // the same property is a visible fight, not a flourish.
    entrance: { imageScale: 1.08, duration: 0.8, stagger: 0.075, ease: "power3.out" },
    route: { duration: 1.5, stagger: 0.18, delay: 0.15, ease: "power2.out" },
    node: { scale: 0.25, alpha: 0.78, duration: 0.72, stagger: 0.12, delay: 0.35, ease: "power3.out" },
    scroll: {
      start: "top top",
      end: "bottom bottom",
      scrub: 0.8,
      plateStagger: 0.04,
      plateX: 150,
      plateXStep: 22,
      plateY: 95,
      plateYStep: 16,
      rotation: 12,
      scale: 1.22,
      plateOpacity: 0.12,
      copyY: -92,
      copyOpacity: 0.12,
      copyScale: 0.95,
      barY: -28,
      barOpacity: 0.2,
      graphicY: -18,
      graphicScale: 1.025,
      graphicOpacity: 0.04,
    },
  },
  sectionHeader: {
    scrub: 1.2,
    skew: 1.1,
    y: 36,
    start: "top bottom-=60",
    end: "bottom top+=60",
  },
  title: {
    scrub: 1,
    start: "top bottom",
    end: "bottom top",
  },
  sectionContent: {
    start: "top bottom",
    end: "bottom top",
    scrub: 1,
    lift: 38,
    mediaDrift: 4.5,
    mediaScale: 1.05,
    blockDuration: 0.45,
  },
  /* One report for the destination beat. ReaderKinetic writes duration, ease
     and wipe onto the page root as custom properties, so the CSS keyframes and
     the JS throttle cannot drift apart: two hand-kept numbers (420ms in the
     component, 620ms in ReaderKinetic.css) were how a beat came to restart
     inside its own tail. */
  kinetic: {
    beatMs: 420,
    durationMs: 620,
    wipeMs: 760,
    ease: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
  /* The lab monitor's three clocks: the scene cut, the chat line, and how long
     the model keeps talking after one. LabMonitor runs them only while the card
     is on screen, so these are the whole schedule rather than a hint. */
  lab: {
    sceneMs: 5200,
    chatMs: 3400,
    talkMs: 1400,
    nearPx: 300,
  },
};


/* ---------------------------------------------------------------------------
   The three destinations, with the motion and the pixel field each one owns.

   This is the single config the numbered sections are built from: `01 work`,
   `02 about`, `03 lab` are numbered here and nowhere else, and each carries the
   colours and the rhythm its canvas draws with. A new section is a record in
   this object, not a component.
   --------------------------------------------------------------------------- */

export const READER_SECTION_MOTION = {
  work: {
    id: "work",
    index: "01",
    label: "work",
    hint: "selected work",
    field: { accent: "#ff4a00", mote: "#ff8a5c", dust: "#5a3524", density: 24, speed: 0.7, beat: 260 },
  },
  about: {
    id: "about",
    index: "02",
    label: "about",
    hint: "the record",
    field: { accent: "#2f6fae", mote: "#9fc4e8", dust: "#2b3a4a", density: 28, speed: 0.55, beat: 220 },
  },
  lab: {
    id: "lab",
    index: "03",
    label: "lab",
    hint: "the lab",
    field: { accent: "#3fbf7f", mote: "#8ef7b0", dust: "#24402f", density: 34, speed: 1, beat: 180 },
  },
};

/** The motion a section draws with, falling back to the first destination. */
export function motionForSection(id) {
  return READER_SECTION_MOTION[id] || READER_SECTION_MOTION.work;
}

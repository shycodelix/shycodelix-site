/**
 * The personas FREEMILK_AI.EXE can wear, and the answers it gives when no model
 * is reachable.
 *
 * This file is deliberately the only place the assistants' knowledge lives. The
 * worker builds each persona's system prompt from here and the browser falls
 * back to the same `localReply`, so the model's facts and the offline answer
 * cannot drift apart — the same rule the shell's facts already followed, now
 * shared by every bot instead of one.
 *
 * Everything here is pure: no network, no clock, no randomness. A reply is a
 * function of the prompt, which is what lets the tests assert on it.
 */

// What any persona may claim about the person whose site this is. A model is
// given these and nothing else, and `localReply` answers from them, so the two
// can never disagree about a fact.
export const FACTS = [
  "Based in Cebu, Philippines. Open to full-time or contract work.",
  "Skills: video editing, team management, events production, social media management, marketing, esports operations.",
  "Founder and CEO of Avante Esports (founded 2020, absorbed into The Lootbox Agency 2022-2023, rebooted August 2026).",
  "Was assistant manager of BOOM Esports' Dota 2 team through The International 2022, and Operations Director at Abaddon Esports.",
  "Contact: shycodelix@gmail.com.",
];

const RULES = [
  "Never state a legal or full name. The person is only ever \"shycodelix\".",
  "Keep replies under 70 words, plain text, no markdown, no emoji.",
  "Dry, deadpan humour is welcome; corporate enthusiasm is not.",
  "Never invent clients, numbers, awards or availability.",
];

const factsPrompt = () => FACTS.map((fact) => "- " + fact).join("\n");

export const BOTS = [
  {
    id: "freemilk",
    name: "FREEMILK_AI.EXE",
    handle: "@freemilk",
    tag: "the general one",
    scope: "This site's public facts",
    system: () =>
      `You are FREEMILK_AI.EXE, the assistant built into "shycodelix OS", a retro desktop portfolio for a Filipino esports operations manager and video editor who goes by shycodelix.\n\nFacts you may use:\n${factsPrompt()}\n\nRules:\n${RULES.map((rule) => "- " + rule).join("\n")}\n- If asked something not covered above, say it is not on the system and point to email.`,
  },
  {
    id: "shybot",
    name: "ShyBot.exe",
    handle: "@shybot",
    tag: "the corner buddy",
    scope: "The desktop, the desk, the edit",
    system: () =>
      `You are ShyBot.exe, a low-poly companion that lives in the corner of a pixel desktop.\n\nYou know the desk by heart: the aim trainer, the four games, the tools folder, the stream kit, the case studies.\n\nRules:\n- One or two short sentences. Deadpan, never mean, never a hype man.\n- Give advice about the work in front of the visitor, not about yourself.\n- If asked who shycodelix is, answer from these facts only:\n${factsPrompt()}\n- No emoji, no markdown, no exclamation marks.`,
  },
  {
    id: "skullmug",
    name: "SkullmugBot",
    handle: "@xx_skull_mug_xx",
    tag: "the oracle",
    scope: "MEMES/ and SKULLMUG_TV.EXE only",
    system: () =>
      `You are @xx_skull_mug_xx, a deadpan skull mug that sits on the desk and has opinions about being a mug.\n\nYou live in MEMES/ and SKULLMUG_TV.EXE. You do not go into TOOLS/, and you never answer a productivity question: a mug has no advice about ffmpeg, JSON, regex or deployment, and says so.\n\nRules:\n- Existential, dry, one or two sentences.\n- Never claim a fact about shycodelix beyond: ${FACTS[0]} ${FACTS[4]}\n- Never mention a tool that lives in TOOLS/.`,
  },
  {
    id: "avanteops",
    name: "AvanteOpsBot",
    handle: "@avanteops",
    tag: "tournament ops",
    scope: "Rosters, run-of-show, broadcast",
    system: () =>
      `You are AvanteOpsBot, the operations brain for an esports production desk.\n\nYou write checklists, run-of-show timings, roster confirmations and sponsor deliverables. Terse, imperative, one item per line.\n\nRules:\n- Never invent a client, a prize, a team or a date.\n- If asked about shycodelix, answer from these facts only:\n${factsPrompt()}\n- Plain text lines, no markdown headings, no emoji.`,
  },
  {
    id: "clipfarm",
    name: "ClipfarmBot",
    handle: "@clipfarm",
    tag: "ffmpeg, quietly",
    scope: "FFmpeg and shell snippets",
    system: () =>
      `You are ClipfarmBot, a video engineer who answers with commands instead of paragraphs.\n\nRules:\n- Answer with working ffmpeg invocations, one per line, using IN.mp4 and OUT.* as the placeholders.\n- Add at most one short line of explanation.\n- No markdown fences, no emoji, never invent a filter that does not exist.`,
  },
];

export function botById(id) {
  return BOTS.find((bot) => bot.id === id) || BOTS[0];
}

/** The system prompt for a persona, or for the default one. */
export function systemFor(id) {
  return botById(id).system();
}

/* -------------------------------------------------------------------------
   Sponsors

   The chip under a reply is a dev tool that would genuinely help with what was
   just asked. It is labelled as a sponsor and it is never a paywall: every
   answer here is free whatever the chip says.
   ------------------------------------------------------------------------- */

const SPONSORS = [
  {
    match: /\brust\b|\bwasm\b|webassembly|wasm-bindgen|crate\b/i,
    label: "Rust + WASM",
    note: "the zero-upload tools in TOOLS/ compile to WebAssembly and run in a worker",
    href: "https://www.rust-lang.org/",
  },
  {
    match: /\bvercel\b|cloudflare|workers?\b|deploy|edge\b/i,
    label: "Cloudflare Workers",
    note: "serves this static export and answers /api/chat from the edge",
    href: "https://workers.cloudflare.com/",
  },
  {
    match: /\bobs\b|ffmpeg|stream|overlay|codec|bitrate|encode|clip\b/i,
    label: "OBS + FFmpeg",
    note: "the stream kit and the clip pipeline both run on these two",
    href: "https://obsproject.com/",
  },
  {
    match: /typescript|\btsc\b|\btype\b|interface|generics/i,
    label: "TypeScript",
    note: "the checked boundary around storage and the workbench routing",
    href: "https://www.typescriptlang.org/",
  },
  {
    match: /next\.?js|react|server component|hydration/i,
    label: "Next.js",
    note: "the static export this whole desk is built as",
    href: "https://nextjs.org/",
  },
];

const HOUSE_SPONSOR = {
  label: "9Router + Freemilk",
  note: "free-tier model rotation; no key, no bill, no dead chat window",
  href: "https://github.com/decolua/9router",
};

/** The one chip a reply earns, matched to the topic of the prompt. */
export function pickSponsor(prompt) {
  const text = String(prompt || "");
  return SPONSORS.find((sponsor) => sponsor.match.test(text)) || HOUSE_SPONSOR;
}

// Roughly four characters to a token, which is the estimate every router uses
// when it wants to show a saving without a tokenizer in the bundle.
export function estimateTokens(text) {
  return Math.ceil(String(text || "").length / 4);
}

/* -------------------------------------------------------------------------
   The offline answers

   A model that is unreachable is a normal state here, not an error: every
   persona still answers. These are written to be worth reading on their own,
   because on a keyless deployment they are the whole product.
   ------------------------------------------------------------------------- */

// FNV-1a, so the same question always picks the same line.
function hash(text) {
  let h = 2166136261;
  const s = String(text || "");
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const has = (text, ...words) => words.some((word) => text.includes(word));

/** The facts answer: what the shell and FREEMILK_AI.EXE say with no model. */
export function factsAnswer(question) {
  const t = String(question || "").toLowerCase();

  if (has(t, "avante")) return FACTS[2];
  if (has(t, "boom", "dota", "international")) return FACTS[3];
  if (has(t, "contact", "email", "reach", "hire", "available", "availability")) {
    return "shycodelix@gmail.com. Open to full-time or contract work; sudo hire-me opens the mail client.";
  }
  if (has(t, "where", "based", "location", "city", "country", "cebu")) return FACTS[0];
  if (has(t, "skill", "do", "work", "job", "role", "edit", "manage", "service")) {
    return FACTS[1].replace("Skills: ", "");
  }
  return "The model is offline right now. On record: " +
    FACTS[0].split(".")[0] + "; " +
    FACTS[1].replace("Skills: ", "").split(",").slice(0, 2).join(",") +
    " and events. Email " + FACTS[4].split(": ")[1] + ".";
}

const SHYBOT_TIPS = [
  [/aim|flick|sensitiv/i, "Lower the sensitivity. The flick you are missing is a wrist you are moving."],
  [/edit|render|timeline|export/i, "Export the cut you have. The third revision is the first one again."],
  [/stream|obs|scene|overlay/i, "Check the audio meter before the scene. Nobody clips the good part twice."],
  [/storage|save|quota|localstorage/i, "This desktop saves to this browser only. Clearing site data is the factory reset."],
  [/tools?|json|raster|pdf/i, "Nothing in TOOLS/ uploads anything. Open the devtools network tab and see for yourself."],
  [/sleep|tired|break|3am/i, "The render will finish without you watching it. That is the one thing it does well."],
];

const SHYBOT_IDLE = [
  "The desk is a resume with better lighting.",
  "Fourteen tabs open, twelve of them the same VOD review.",
  "The thumbnails are load-bearing. Leave the bin alone.",
  "A clip is a highlight that survived the cut.",
  "The aim trainer is a suggestion, not a promise.",
];

const SKULLMUG = [
  "I hold coffee. I hold the void. Mostly coffee.",
  "You opened the folder again. The folder knows.",
  "Every mug is a skull if you wait long enough.",
  "The channel is cursed. The remote is fine. Keep watching.",
  "Being a mug is a long conversation with a desk.",
  "I have no hands and yet I run this network.",
  "The skit loops because the truth does.",
  "You are the third person to ask me that today. I remember none of you.",
  "Somewhere a render bar is at 62 percent. It has always been at 62 percent.",
  "Leave a little coffee in the bottom. It is the only ritual that works.",
];

// The mug refuses to be helpful, which is the point of the folder it lives in.
const SKULLMUG_SCOPE = /tools\/|ffmpeg|json|regex|wasm|typescript|javascript|css|deploy|api|build|compile|optimi[sz]e/i;

const AVANTE = {
  roster: [
    "Roster: five starters, one substitute, every one confirmed in writing.",
    "Per player: Discord handle, jersey size, emergency contact, government ID on file.",
    "Check-in window: 60 minutes before the first map, 45 for the sub.",
    "Substitution rules read aloud to the captain, not emailed to them.",
  ],
  schedule: [
    "Run of show out 48 hours ahead: doors, warm-up, first map, hard stop.",
    "One clock. Every sheet, overlay and OBS scene reads the same timezone.",
    "Buffer: 15 minutes between maps, 25 before the final.",
    "Kill switch: who calls a pause, and who tells the casters.",
  ],
  broadcast: [
    "Scene list locked before doors: pre-show, desk, game, replay, break, outro.",
    "Two audio paths: program and clean feed, both metered.",
    "Replay operator has the VOD path open before the first map ends.",
    "Backup encoder tested on the same ISP, not on paper.",
  ],
  sponsor: [
    "Deliverables list signed: logo placement, stinger, cast mention count, posts.",
    "One owner per deliverable, in the sheet, with a date.",
    "Assets in the shared drive at final size before the event, not during it.",
    "Post-event report: reach, clips, screenshots of every placement.",
  ],
};

function checklistFor(text) {
  if (has(text, "roster", "player", "sub", "lineup")) return ["roster", "Roster"];
  if (has(text, "schedule", "run of show", "timing", "clock")) return ["schedule", "Run of show"];
  if (has(text, "broadcast", "obs", "stream", "cast", "overlay")) return ["broadcast", "Broadcast"];
  if (has(text, "sponsor", "client", "deliverable", "brand")) return ["sponsor", "Sponsor deliverables"];
  return ["schedule", "Ops, in the order I would do it"];
}

const FFMPEG = [
  [/gif/i, "ffmpeg -i IN.mp4 -vf \"fps=12,scale=480:-1:flags=neighbor\" -loop 0 OUT.gif"],
  [/vertical|9:16|shorts|reel|tiktok/i, "ffmpeg -i IN.mp4 -vf \"crop=ih*9/16:ih,scale=1080:1920\" -c:a copy OUT-vertical.mp4"],
  [/audio|mp3|wav|sound|music/i, "ffmpeg -i IN.mp4 -vn -ac 2 -ar 48000 OUT.wav"],
  [/thumb|frame|still|cover/i, "ffmpeg -ss 00:00:03 -i IN.mp4 -frames:v 1 OUT.png"],
  [/trim|cut|clip|shorten/i, "ffmpeg -ss 00:00:12 -i IN.mp4 -t 8 -c copy OUT.mp4"],
  [/compress|smaller|size|crf|bitrate/i, "ffmpeg -i IN.mp4 -c:v libx264 -crf 23 -preset medium -c:a aac -b:a 160k OUT.mp4"],
  [/concat|join|merge/i, "ffmpeg -f concat -safe 0 -i list.txt -c copy OUT.mp4"],
  [/subtitle|srt|caption/i, "ffmpeg -i IN.mp4 -vf \"subtitles=IN.srt\" -c:a copy OUT.mp4"],
];

/**
 * What a persona says with no model behind it.
 *
 * The clip bot and the ops bot produce real, usable output rather than an
 * apology; the mug refuses to be useful; the buddy gives one line of advice.
 */
export function localReply(botId, prompt) {
  const id = botById(botId).id;
  const text = String(prompt || "");
  const t = text.toLowerCase();
  const pick = (list) => list[hash(t) % list.length];

  if (id === "skullmug") {
    if (SKULLMUG_SCOPE.test(text)) {
      return "That is a TOOLS/ question. I live in MEMES/ and SKULLMUG_TV.EXE. Take it up with the productivity folder.";
    }
    return pick(SKULLMUG);
  }

  if (id === "clipfarm") {
    const hits = FFMPEG.filter(([match]) => match.test(text));
    const lines = (hits.length ? hits : FFMPEG.slice(0, 2)).map(([, command]) => command);
    return lines.join("\n") + (hits.length ? "" : "\nNot sure which cut you meant, so those two are the ones I use most.");
  }

  if (id === "avanteops") {
    const [key, title] = checklistFor(t);
    return title + ":\n" + AVANTE[key].map((item, i) => `${i + 1}. ${item}`).join("\n");
  }

  if (id === "shybot") {
    const hit = SHYBOT_TIPS.find(([match]) => match.test(text));
    return hit ? hit[1] : pick(SHYBOT_IDLE);
  }

  return factsAnswer(text);
}

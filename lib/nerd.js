/* ---------------------------------------------------------------------------
 * The nerd shelf's arithmetic.
 *
 * Ciphers, Morse, NATO, Braille, a JWT, a cron expression, HTTP statuses and a
 * set of meta tags — everything that is a decision rather than a canvas, kept
 * out of the panels so the tests can read it without a browser.
 *
 * Nothing here touches the DOM or the network. Where a browser API is used
 * (atob for a JWT's base64url, Intl for a zone) it is one the tests have too.
 * --------------------------------------------------------------------------- */

const pad = (value) => String(value).padStart(2, "0");

/* ---------- Ciphers ---------- */

/**
 * A Caesar shift, letters only. `decode` walks the alphabet the other way, so
 * the same shift both hides and recovers a line.
 */
export function caesar(text, shift = 13, decode = false) {
  const step = ((Number(shift) || 0) % 26 + 26) % 26;
  const move = decode ? (26 - step) % 26 : step;
  return String(text).replace(/[a-z]/gi, (ch) => {
    const base = ch === ch.toLowerCase() ? 97 : 65;
    return String.fromCharCode(((ch.charCodeAt(0) - base + move) % 26) + base);
  });
}

export const rot13 = (text) => caesar(text, 13);

/**
 * A Vigenère: each letter moves by its key letter, and the key only advances on
 * a letter, so a space in the plaintext does not desynchronise the key.
 */
export function vigenere(text, key, decode = false) {
  const letters = String(key || "").toLowerCase().replace(/[^a-z]/g, "");
  if (!letters) return String(text);
  let at = 0;
  return String(text).replace(/[a-z]/gi, (ch) => {
    const base = ch === ch.toLowerCase() ? 97 : 65;
    const shift = letters.charCodeAt(at % letters.length) - 97;
    at += 1;
    const move = decode ? (26 - shift) % 26 : shift;
    return String.fromCharCode(((ch.charCodeAt(0) - base + move) % 26) + base);
  });
}

/* ---------- Morse ---------- */

const MORSE = {
  a: ".-", b: "-...", c: "-.-.", d: "-..", e: ".", f: "..-.", g: "--.", h: "....",
  i: "..", j: ".---", k: "-.-", l: ".-..", m: "--", n: "-.", o: "---", p: ".--.",
  q: "--.-", r: ".-.", s: "...", t: "-", u: "..-", v: "...-", w: ".--", x: "-..-",
  y: "-.--", z: "--..",
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-",
  5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.",
  ".": ".-.-.-", ",": "--..--", "?": "..--..", "'": ".----.", "!": "-.-.--",
  "/": "-..-.", "(": "-.--.", ")": "-.--.-", "&": ".-...", ":": "---...",
  ";": "-.-.-.", "=": "-...-", "+": ".-.-.", "-": "-....-", "_": "..--.-",
  '"': ".-..-.", "$": "...-..-", "@": ".--.-.",
};

const MORSE_BACK = Object.fromEntries(Object.entries(MORSE).map(([key, value]) => [value, key]));

/** Words are separated by a slash, letters by a space. Unknown letters drop out. */
export function morse(text) {
  return String(text)
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => [...word].map((ch) => MORSE[ch] || "").filter(Boolean).join(" "))
    .join(" / ");
}

/** The way back. A code the table does not hold is left out rather than guessed. */
export function fromMorse(code) {
  return String(code)
    .trim()
    .split(/\s*\/\s*/)
    .map((word) => word.trim().split(/\s+/).filter(Boolean).map((symbol) => MORSE_BACK[symbol] || "").join(""))
    .join(" ")
    .trim();
}

/* ---------- NATO and Braille ---------- */

const NATO = {
  a: "Alfa", b: "Bravo", c: "Charlie", d: "Delta", e: "Echo", f: "Foxtrot",
  g: "Golf", h: "Hotel", i: "India", j: "Juliett", k: "Kilo", l: "Lima",
  m: "Mike", n: "November", o: "Oscar", p: "Papa", q: "Quebec", r: "Romeo",
  s: "Sierra", t: "Tango", u: "Uniform", v: "Victor", w: "Whiskey", x: "X-ray",
  y: "Yankee", z: "Zulu",
  0: "Zero", 1: "One", 2: "Two", 3: "Three", 4: "Four",
  5: "Five", 6: "Six", 7: "Seven", 8: "Eight", 9: "Nine",
};

/** The phonetic alphabet, with a slash where a word ended. */
export function nato(text) {
  return [...String(text).toLowerCase()]
    .map((ch) => (ch === " " ? "/" : NATO[ch] || ch))
    .join(" ");
}

const BRAILLE = {
  a: "⠁", b: "⠃", c: "⠉", d: "⠙", e: "⠑", f: "⠋", g: "⠛", h: "⠓", i: "⠊", j: "⠚",
  k: "⠅", l: "⠇", m: "⠍", n: "⠝", o: "⠕", p: "⠏", q: "⠟", r: "⠗", s: "⠎", t: "⠞",
  u: "⠥", v: "⠧", w: "⠺", x: "⠭", y: "⠽", z: "⠵",
  ",": "⠂", ";": "⠆", ":": "⠒", ".": "⠲", "?": "⠦", "!": "⠖", "'": "⠄",
  "-": "⠤", "(": "⠐", ")": "⠐", "/": "⠌", "@": "⠈", "+": "⠬", "=": "⠨",
  $: "⠘", "%": "⠨", "&": "⠯", "*": "⠡", '"': "⠴",
};

// Grade 1 digits are the letters a–j behind a number sign.
const BRAILLE_DIGITS = ["⠚", "⠁", "⠃", "⠉", "⠙", "⠑", "⠋", "⠛", "⠓", "⠊"];

/** Grade 1 Braille: letters, a number sign before each digit, anything else as is. */
export function braille(text) {
  const out = [];
  for (const ch of String(text).toLowerCase()) {
    if (/\d/.test(ch)) out.push("⠼", BRAILLE_DIGITS[Number(ch)]);
    else if (ch === " ") out.push(" ");
    else out.push(BRAILLE[ch] || ch);
  }
  return out.join("");
}

/* ---------- A JWT ---------- */

/**
 * A token's three parts, decoded and not verified: the signature needs the key,
 * and none of these windows wants it. `exp` is read as the date it means.
 */
export function jwtParts(token) {
  const clean = String(token || "").trim();
  if (!clean) throw new Error("Paste a token first.");
  const parts = clean.split(".");
  if (parts.length < 2) throw new Error("A JWT is three parts. This one is not.");
  const read = (part) => {
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0))));
  };
  const header = read(parts[0]);
  const payload = read(parts[1]);
  const exp = typeof payload.exp === "number" ? new Date(payload.exp * 1000) : null;
  return { header, payload, signature: parts[2] || "", exp };
}

/* ---------- Cron ---------- */

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function fieldMatches(spec, value) {
  if (!spec || spec === "*") return true;
  return String(spec).split(",").some((part) => {
    const step = part.match(/^\*\/(\d+)$/);
    if (step) return value % Number(step[1]) === 0;
    const range = part.match(/^(\d+)-(\d+)(?:\/(\d+))?$/);
    if (range) {
      const low = Number(range[1]);
      const high = Number(range[2]);
      const every = Number(range[3] || 1);
      return value >= low && value <= high && (value - low) % every === 0;
    }
    return Number(part) === value;
  });
}

function assertField(spec, min, max, name) {
  for (const piece of String(spec).split(",")) {
    const ok = /^\*$/.test(piece)
      || /^\*\/(\d+)$/.test(piece)
      || /^(\d+)-(\d+)(?:\/(\d+))?$/.test(piece)
      || /^(\d+)$/.test(piece);
    if (!ok) throw new Error(`"${piece}" is not a ${name} value.`);
    const numbers = piece.match(/\d+/g) || [];
    for (const number of numbers) {
      const value = Number(number);
      if (value < min || value > max) throw new Error(`${value} is outside ${name} (${min}–${max}).`);
    }
  }
}

/** Five fields, validated, or a sentence saying which one is wrong. */
export function parseCron(expression) {
  const parts = String(expression || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length !== 5) throw new Error("A cron expression is five fields: minute hour day month weekday.");
  const [minute, hour, dom, month, dow] = parts;
  assertField(minute, 0, 59, "minute");
  assertField(hour, 0, 23, "hour");
  assertField(dom, 1, 31, "day of month");
  assertField(month, 1, 12, "month");
  assertField(dow, 0, 6, "weekday");
  return { minute, hour, dom, month, dow };
}

/**
 * The next runs, in this browser's own clock. Day of month and weekday are both
 * required, where classic cron accepts either — the note beside the field says
 * so, because a schedule that quietly fires on the wrong day is worse than one
 * that refuses to guess.
 */
export function nextRuns(expression, from = new Date(), count = 3) {
  const cron = parseCron(expression);
  const out = [];
  const start = new Date(from.getTime());
  start.setSeconds(0, 0);
  for (let day = 0; day <= 370 && out.length < count; day += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + day);
    if (!fieldMatches(cron.month, date.getMonth() + 1)) continue;
    if (!fieldMatches(cron.dom, date.getDate())) continue;
    if (!fieldMatches(cron.dow, date.getDay())) continue;
    for (let hour = 0; hour < 24 && out.length < count; hour += 1) {
      if (!fieldMatches(cron.hour, hour)) continue;
      for (let minute = 0; minute < 60 && out.length < count; minute += 1) {
        if (!fieldMatches(cron.minute, minute)) continue;
        const when = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, minute);
        if (when.getTime() <= from.getTime()) continue;
        out.push(when);
      }
    }
  }
  return out;
}

/** The schedule in a sentence, for the expressions a person actually writes. */
export function describeCron(expression) {
  const { minute, hour, dom, month, dow } = parseCron(expression);
  const plain = dom === "*" && month === "*" && dow === "*";
  const step = minute.match(/^\*\/(\d+)$/);
  if (step && hour === "*" && plain) return `Every ${step[1]} minutes`;
  if (minute === "*" && hour === "*" && plain) return "Every minute";
  if (/^\d+$/.test(minute) && hour === "*" && plain) return `Every hour at minute ${pad(minute)}`;
  if (/^\d+$/.test(minute) && /^\d+$/.test(hour) && plain) return `Every day at ${pad(hour)}:${pad(minute)}`;
  if (/^\d+$/.test(minute) && /^\d+$/.test(hour) && dom === "*" && month === "*" && dow !== "*") {
    const days = String(dow).split(",").map((value) => DAY_NAMES[Number(value)] || value).join(", ");
    return `${days} at ${pad(hour)}:${pad(minute)}`;
  }
  if (/^\d+$/.test(minute) && /^\d+$/.test(hour) && dom !== "*" && month === "*" && dow === "*") {
    return `Day ${dom} of the month at ${pad(hour)}:${pad(minute)}`;
  }
  return `A custom schedule: ${expression}`;
}

/* ---------- HTTP ---------- */

const HTTP = {
  100: "Continue", 101: "Switching Protocols", 200: "OK", 201: "Created", 202: "Accepted",
  204: "No Content", 206: "Partial Content", 301: "Moved Permanently", 302: "Found",
  304: "Not Modified", 307: "Temporary Redirect", 308: "Permanent Redirect",
  400: "Bad Request", 401: "Unauthorized", 403: "Forbidden", 404: "Not Found",
  405: "Method Not Allowed", 408: "Request Timeout", 409: "Conflict",
  410: "Gone", 413: "Payload Too Large", 415: "Unsupported Media Type",
  418: "I'm a teapot", 422: "Unprocessable Content", 429: "Too Many Requests",
  451: "Unavailable For Legal Reasons", 500: "Internal Server Error",
  501: "Not Implemented", 502: "Bad Gateway", 503: "Service Unavailable",
  504: "Gateway Timeout",
};

/** A status as its name and its family, or null for a code nobody assigned. */
export function statusText(code) {
  const value = Number(code);
  const text = HTTP[value];
  if (!text) return null;
  return { code: value, text, family: `${Math.floor(value / 100)}xx` };
}

/* ---------- Meta tags ---------- */

const attr = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** The tags a page needs to be shared properly, in the order a head holds them. */
export function metaTags({ title = "", description = "", url = "", image = "", site = "" } = {}) {
  const lines = [];
  if (title) {
    lines.push(`<title>${attr(title)}</title>`);
    lines.push(`<meta property="og:title" content="${attr(title)}" />`);
    lines.push(`<meta name="twitter:title" content="${attr(title)}" />`);
  }
  if (description) {
    lines.push(`<meta name="description" content="${attr(description)}" />`);
    lines.push(`<meta property="og:description" content="${attr(description)}" />`);
    lines.push(`<meta name="twitter:description" content="${attr(description)}" />`);
  }
  if (url) {
    lines.push(`<link rel="canonical" href="${attr(url)}" />`);
    lines.push(`<meta property="og:url" content="${attr(url)}" />`);
    lines.push(`<meta property="og:type" content="website" />`);
  }
  if (image) {
    lines.push(`<meta property="og:image" content="${attr(image)}" />`);
    lines.push(`<meta name="twitter:image" content="${attr(image)}" />`);
    lines.push(`<meta name="twitter:card" content="summary_large_image" />`);
  }
  if (site) lines.push(`<meta name="twitter:site" content="${attr(site)}" />`);
  return lines.join("\n");
}

/* ---------- Time zones and bytes ---------- */

export const ZONES = [
  "UTC",
  "Asia/Manila",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "Australia/Sydney",
];

/** The same instant, written in each zone, with the offset it is written at. */
export function zoneTimes(date = new Date(), zones = ZONES) {
  return zones.map((zone) => {
    let time = "";
    let offset = "";
    try {
      time = new Intl.DateTimeFormat("en-GB", {
        timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      }).format(date);
      offset = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" })
        .formatToParts(date)
        .find((part) => part.type === "timeZoneName")?.value || "";
    } catch {
      time = "—";
    }
    return { zone, time, offset };
  });
}

/** Bytes as a person reads them. */
export function bytes(value) {
  const size = Number(value) || 0;
  if (size >= 1048576) return `${(size / 1048576).toFixed(1)} MB`;
  if (size >= 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${size} B`;
}

/** A date as the panel writes it, in this browser's own zone. */
export function stamp(date) {
  if (!date) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium", timeStyle: "short",
  }).format(date);
}

export { MONTH_NAMES, DAY_NAMES };


/* ---------- Image maths ---------- */

/**
 * The box that holds a picture's opaque pixels. A photograph is its own box; a
 * PNG with a wide transparent margin is not, and that difference is a trim.
 * A picture that is entirely transparent keeps its own size rather than
 * collapsing to nothing.
 */
export function alphaBounds(data, width, height, threshold = 8) {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  let left = w;
  let top = h;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if ((data[(y * w + x) * 4 + 3] ?? 0) > threshold) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  if (right < 0) return { x: 0, y: 0, width: w, height: h };
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/**
 * The size a picture takes when it is fitted into a box, and the crop it takes
 * when it fills one. `lock` is the visitor's own switch: fit keeps the whole
 * picture, fill keeps the whole box.
 */
export function fitBox(sourceWidth, sourceHeight, boxWidth, boxHeight, lock = true) {
  const sw = Math.max(1, Number(sourceWidth) || 1);
  const sh = Math.max(1, Number(sourceHeight) || 1);
  const bw = Math.max(1, Number(boxWidth) || sw);
  const bh = Math.max(1, Number(boxHeight) || sh);
  const scale = lock ? Math.min(bw / sw, bh / sh) : Math.max(bw / sw, bh / sh);
  return {
    width: Math.round(bw),
    height: Math.round(bh),
    drawWidth: Math.max(1, Math.round(sw * scale)),
    drawHeight: Math.max(1, Math.round(sh * scale)),
    scale,
  };
}

/** Convert sampled pixels to dark-to-light, monospaced text characters. */
export function asciiArt(data, width, height, characters = "@%#*+=-:. ") {
  const w = Math.floor(Number(width) || 0);
  const h = Math.floor(Number(height) || 0);
  const glyphs = [...String(characters)];
  if (w < 1 || h < 1 || data.length < w * h * 4) throw new Error("The pixel sample is incomplete.");
  if (glyphs.length < 2) throw new Error("ASCII art needs at least two brightness characters.");
  const lines = [];
  for (let y = 0; y < h; y += 1) {
    let line = "";
    for (let x = 0; x < w; x += 1) {
      const at = (y * w + x) * 4;
      const alpha = (data[at + 3] ?? 255) / 255;
      const grey = (data[at] * 0.2126 + data[at + 1] * 0.7152 + data[at + 2] * 0.0722) * alpha + 255 * (1 - alpha);
      const index = Math.round((1 - grey / 255) * (glyphs.length - 1));
      line += glyphs[index];
    }
    lines.push(line);
  }
  return lines.join("\n");
}


/* ---------- Text that has to hold ---------- */

function jsonErrorPosition(text) {
  let at = 0;
  const fail = () => { throw { position: at }; };
  const skip = () => { while ([" ", "\t", "\n", "\r"].includes(text[at])) at += 1; };
  const string = () => {
    if (text[at] !== '"') fail();
    at += 1;
    while (at < text.length) {
      const code = text.charCodeAt(at);
      if (code === 34) { at += 1; return; }
      if (code < 32) fail();
      if (code === 92) {
        at += 1;
        if (text[at] === "u") {
          if (!/^[0-9a-f]{4}$/i.test(text.slice(at + 1, at + 5))) fail();
          at += 5;
        } else if (["\"", "\\", "/", "b", "f", "n", "r", "t"].includes(text[at])) at += 1;
        else fail();
      } else at += 1;
    }
    fail();
  };
  const value = () => {
    skip();
    if (text[at] === '"') { string(); return; }
    if (text[at] === "{") {
      at += 1;
      skip();
      if (text[at] === "}") { at += 1; return; }
      while (at < text.length) {
        if (text[at] !== '"') fail();
        string();
        skip();
        if (text[at] !== ":") fail();
        at += 1;
        value();
        skip();
        if (text[at] === "}") { at += 1; return; }
        if (text[at] !== ",") fail();
        at += 1;
        skip();
        if (text[at] === "}") fail();
      }
      fail();
    }
    if (text[at] === "[") {
      at += 1;
      skip();
      if (text[at] === "]") { at += 1; return; }
      while (at < text.length) {
        value();
        skip();
        if (text[at] === "]") { at += 1; return; }
        if (text[at] !== ",") fail();
        at += 1;
        skip();
        if (text[at] === "]") fail();
      }
      fail();
    }
    const literal = ["true", "false", "null"].find((word) => text.startsWith(word, at));
    if (literal) { at += literal.length; return; }
    const number = text.slice(at).match(/^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/);
    if (number) { at += number[0].length; return; }
    fail();
  };

  try {
    value();
    skip();
    if (at < text.length) fail();
    return null;
  } catch (error) {
    return Number.isInteger(error?.position) ? error.position : null;
  }
}

/**
 * Whether a block is JSON, said as you type rather than when a button is
 * pressed. The message is the browser's own, and the position it names is turned
 * into the line and column a person can actually go to.
 */
export function jsonCheck(text) {
  const value = String(text ?? "");
  if (!value.trim()) return { state: "empty", message: "Nothing to check yet.", line: 0, column: 0, value: null };
  try {
    return { state: "ok", message: "Valid JSON.", line: 0, column: 0, value: JSON.parse(value) };
  } catch (error) {
    const message = String(error?.message || error);
    const at = message.match(/position (\d+)/i);
    const where = message.match(/line\s+(\d+)\s+column\s+(\d+)/i);
    let line = 0;
    let column = 0;
    if (at) {
      const index = Math.min(value.length, Number(at[1]));
      const before = value.slice(0, index).split("\n");
      line = before.length;
      column = before[before.length - 1].length + 1;
    } else if (where) {
      line = Number(where[1]);
      column = Number(where[2]);
    } else {
      const index = jsonErrorPosition(value);
      if (index !== null) {
        const before = value.slice(0, index).split("\n");
        line = before.length;
        column = before[before.length - 1].length + 1;
      }
    }
    return { state: "bad", message, line, column, value: null };
  }
}

// The passwords a list always tries first. Short on purpose: this is a nudge,
// not a dictionary.
const COMMON = [
  "password", "qwerty", "letmein", "welcome", "admin", "iloveyou", "monkey",
  "dragon", "football", "abc123", "123456", "111111", "sunshine", "princess",
  "master", "shadow", "michael", "superman", "batman", "trustno1", "shycodelix",
];

const STRENGTH_LABELS = ["Not a password", "Easy", "Fair", "Strong", "Vault-grade"];

const STRENGTH_QUIPS = [
  "That is not a password, it is a rumour.",
  "A speed bump. Fine for a forum you would not mind losing.",
  "It will hold for a while, which is what a while means.",
  "Good. Now stop reusing it — that is the part everyone skips.",
  "Excellent. In a manager, not in a note called passwords.",
];

/**
 * A password as a score from 0 to 4, its entropy, and the reasons it did or did
 * not earn it. Entropy is `length × log2(pool)`: the guess count, not a mood.
 *
 * The penalties matter more than the arithmetic. A long string that is one
 * character repeated, a run down the keyboard or a word everybody tries first is
 * not strong because it is twenty characters long.
 */
export function passwordStrength(password) {
  const value = String(password || "");
  if (!value) {
    return { score: 0, label: STRENGTH_LABELS[0], bits: 0, classes: 0, notes: ["Nothing typed yet."], quip: STRENGTH_QUIPS[0] };
  }

  const has = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) => pattern.test(value));
  const classes = has.length;
  const pool = (/[a-z]/.test(value) ? 26 : 0)
    + (/[A-Z]/.test(value) ? 26 : 0)
    + (/\d/.test(value) ? 10 : 0)
    + (/[^A-Za-z0-9]/.test(value) ? 33 : 0);
  const bits = pool ? Math.round(value.length * Math.log2(pool)) : 0;

  let score = 0;
  if (bits >= 28) score = 1;
  if (bits >= 40 && classes >= 2) score = 2;
  if (bits >= 60 && classes >= 3) score = 3;
  if (bits >= 80 && classes >= 3) score = 4;

  const lower = value.toLowerCase();
  const notes = [];
  if (COMMON.some((word) => lower.includes(word))) {
    score = Math.min(score, 1);
    notes.push("It contains a word a list tries first.");
  }
  if (/^(.)\1+$/.test(value)) {
    score = 0;
    notes.push("One character repeated is a length, not a password.");
  }
  if (/(012|123|234|345|456|567|678|789|abc|bcd|cde|qwe|wer|ert|asd|sdf)/i.test(value)) {
    score = Math.max(0, score - 1);
    notes.push("It holds a run the keyboard makes in one direction.");
  }
  if (/(.)\1{2,}/.test(value)) notes.push("Three of the same character in a row is one character.");
  if (value.length < 12) notes.push("Short. Length does more for a password than a symbol does.");
  if (classes < 3) notes.push("It uses fewer than three kinds of character.");
  if (!notes.length) notes.push("Nothing obvious to hold against it.");

  return {
    score,
    label: STRENGTH_LABELS[score],
    bits,
    classes,
    notes,
    quip: STRENGTH_QUIPS[score],
  };
}

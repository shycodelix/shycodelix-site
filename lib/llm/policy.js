/**
 * What a reply may never say.
 *
 * Andy's rule: the bot never says it does not have something "in its system",
 * never sends anyone to an email address, and never tells them to ask a person.
 * The rule lives here as data, so it can be tested against every reply path
 * (a model's text, a persona's offline answer, the built-in responder) instead
 * of being a sentence in a prompt that a model may ignore.
 *
 * Two defences, because a prompt is a request and a scrubber is a rule:
 *
 *   banned(text)      — the first pattern that matches, or null.
 *   scrubReply(text)  — the reply without any sentence that matches, and ""
 *                       when nothing usable is left (the caller falls back).
 */

/** The patterns, each named so a failure can say which rule it broke. */
export const BANNED = [
  { rule: "email-address", test: /[\w.+-]+@[\w-]+\.[\w.-]+/i },
  { rule: "email-word", test: /\b(e-?mail|gmail|inbox|mail client)\b/i },
  { rule: "not-in-system", test: /\bnot\s+(?:on|in)\s+(?:the|my|this)\s+system\b/i },
  { rule: "not-in-system-2", test: /\b(?:isn't|is not|aren't)\s+(?:on|in)\s+(?:the|my)\s+(?:system|database|records)\b/i },
  { rule: "ask-a-person", test: /\b(?:ask|contact|reach out to|get in touch with|speak to)\s+(?:a|the|him|her|them|shycodelix)\b/i },
  { rule: "ask-a-human", test: /\b(?:a|the)\s+(?:human|real person|someone)\b/i },
  { rule: "dm-me", test: /\b(?:dm|message|ping)\s+(?:me|him|them)\b/i },
];

/** The first rule a text breaks, or null. */
export function banned(text) {
  const value = String(text || "");
  for (const entry of BANNED) {
    if (entry.test.test(value)) return entry.rule;
  }
  return null;
}

/** Every rule a text breaks, for a test that wants the whole list. */
export function bannedRules(text) {
  const value = String(text || "");
  return BANNED.filter((entry) => entry.test.test(value)).map((entry) => entry.rule);
}

/**
 * The reply with every offending sentence removed. A sentence is the unit: a
 * banned clause in the middle of a good paragraph must not delete the paragraph,
 * so the split keeps the punctuation and the filter works line by line.
 */
export function scrubReply(text) {
  const value = String(text || "").trim();
  if (!value) return "";
  const kept = [];
  for (const line of value.split(/\n/)) {
    const sentences = line.split(/(?<=[.!?])\s+/);
    const clean = sentences.filter((sentence) => !banned(sentence));
    if (clean.length) kept.push(clean.join(" "));
  }
  const out = kept.join("\n").replace(/[ \t]+/g, " ").trim();
  return banned(out) ? "" : out;
}

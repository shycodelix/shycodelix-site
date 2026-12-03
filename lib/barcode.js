/* ---------------------------------------------------------------------------
 * EAN-13, and nothing pretending to be Code 128.
 *
 * A barcode is a lookup table wearing a checksum, so this file carries the one
 * table it can state exactly: the ten left-hand digits, their even-parity forms,
 * the six parity patterns that say which digit led, and the three guards. 95
 * modules across, and the check digit is arithmetic rather than memory.
 * --------------------------------------------------------------------------- */

// Odd parity, the left half's first form.
const ODD = [
  "0001101", "0011001", "0010011", "0111101", "0100011",
  "0110001", "0101111", "0111011", "0110111", "0001011",
];

// The right half is the same ten codes inverted; the even-parity left half is
// the right half read backwards. Both follow from the table above.
const EVEN = ODD.map((code) => [...code].map((bit) => (bit === "0" ? "1" : "0")).join(""));
const LEFT_EVEN = EVEN.map((code) => [...code].reverse().join(""));

// Which half uses which parity, by the leading digit.
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

/** The thirteenth digit, from the twelve before it. */
export function eanCheck(twelve) {
  const digits = String(twelve || "").replace(/\D/g, "").slice(0, 12);
  if (digits.length !== 12) throw new Error("EAN-13 wants twelve digits before the check digit.");
  let sum = 0;
  for (let i = 0; i < 12; i += 1) sum += Number(digits[i]) * (i % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

/**
 * `{ digits, bits, check }` — `bits` is 95 characters of modules, guards
 * included, with `1` for a bar and `0` for a space. Twelve digits are accepted
 * and completed; thirteen are checked and refused if the last one is wrong.
 */
export function ean13(value) {
  const clean = String(value || "").replace(/\D/g, "");
  if (clean.length === 12) {
    const check = eanCheck(clean);
    return build(`${clean}${check}`, check);
  }
  if (clean.length !== 13) {
    throw new Error(`EAN-13 is twelve or thirteen digits. That is ${clean.length}.`);
  }
  const wanted = eanCheck(clean.slice(0, 12));
  if (Number(clean[12]) !== wanted) {
    throw new Error(`The check digit is ${wanted}, not ${clean[12]}. The twelve digits decide it.`);
  }
  return build(clean, wanted);
}

function build(digits, check) {
  const lead = Number(digits[0]);
  const parity = PARITY[lead];
  const left = digits.slice(1, 7);
  const right = digits.slice(7);

  let bits = "101";
  for (let i = 0; i < 6; i += 1) {
    const digit = Number(left[i]);
    bits += parity[i] === "L" ? ODD[digit] : LEFT_EVEN[digit];
  }
  bits += "01010";
  for (const character of right) bits += EVEN[Number(character)];
  bits += "101";

  const groups = [digits[0], digits.slice(1, 7), digits.slice(7)];
  return { digits, check, bits, groups };
}

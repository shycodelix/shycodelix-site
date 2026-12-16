/**
 * The Avante Esports colourway capsules, as a self-contained dark panel.
 *
 * The site's own pages are light, and the capsule accents are chosen against a
 * near-black ground, so this module carries its own ground (#090A0F) and the
 * hex values sit beside their swatches on it — every pairing here was picked
 * to clear 4.5:1 on that ground (vermilion 5.4:1, mint 13:1, volt 12:1, lime
 * 15:1). It is static, has no interaction, and is rendered on the Avante case
 * study as the site's own reference to the organisation's live capsule system.
 */

const CAPSULES = [
  {
    id: "core",
    label: "01 // Core Tricolour",
    note: "Vermilion, mint and volt — the default house palette.",
    channels: ["#ff2e55", "#00f0b5", "#ffb800"],
  },
  {
    id: "volt-cobalt",
    label: "02 // Two-Tone Volt & Cobalt",
    note: "Volt leads, cobalt answers.",
    channels: ["#ffb800", "#4d8dff", "#ffb800"],
  },
  {
    id: "sunset-mint",
    label: "03 // Sunset Coral & Mint",
    note: "Warm sunset coral against the mint counter-shape.",
    channels: ["#ff7a45", "#00f0b5", "#ff7a45"],
  },
  {
    id: "carbon-lime",
    label: "04 // Carbon & Acid Lime",
    note: "Near-neutral carbon with acid lime as the only chroma.",
    channels: ["#f1ede3", "#c6f24e", "#c6f24e"],
  },
];

/**
 * @param {{ framed?: boolean }} [props] - Inside the desktop OS window the
 *   shell draws its own frame, so the panel drops its page border and
 *   max-width and fills the window body.
 */
export default function AvanteCapsules({ framed = false } = {}) {
  return (
    <section
      aria-label="Avante Esports colourway capsules"
      style={{
        ...(framed
          ? { padding: "0.4rem 0.6rem 0.8rem" }
          : {
              maxWidth: "44rem",
              margin: "3rem auto 0",
              border: "1px solid #26262b",
              padding: "1.4rem 1.4rem 1.2rem",
            }),
        backgroundColor: "#090a0f",
      }}
    >
      <p style={{ margin: 0, color: "#f1ede3", fontSize: "0.95rem", fontWeight: 600 }}>
        Colourways — Avante Esports
      </p>
      <p style={{ margin: "0.4rem 0 1.1rem", color: "#a09a8e", fontSize: "0.8rem", lineHeight: 1.5 }}>
        The esports outfit runs its whole site on four switchable capsules of
        three accent channels. These are the values, as shipped.
      </p>
      <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
        {CAPSULES.map((capsule) => (
          <li
            key={capsule.id}
            style={{
              padding: "0.7rem 0",
              borderTop: "1px solid #1b1b21",
            }}
          >
            <p style={{ margin: 0, color: "#f1ede3", fontSize: "0.82rem" }}>{capsule.label}</p>
            <span
              aria-hidden="true"
              style={{
                display: "block",
                height: 5,
                margin: "0.5rem 0 0.4rem",
                backgroundImage: `linear-gradient(90deg, ${capsule.channels[0]} 0 34%, ${capsule.channels[1]} 34% 67%, ${capsule.channels[2]} 67% 100%)`,
              }}
            />
            <p style={{ margin: 0, color: "#a09a8e", fontSize: "0.75rem", lineHeight: 1.45 }}>
              {capsule.note}{" "}
              <span style={{ fontVariantNumeric: "tabular-nums" }}>
                {capsule.channels.map((channel) => channel.toUpperCase()).join(" · ")}
              </span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

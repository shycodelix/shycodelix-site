"use client";
import { useEffect, useRef, useState } from "react";
import { BOTS, botById, estimateTokens, localReply, pickSponsor } from "../lib/llm/bots";

/* ---------------------------------------------------------------------------
   FREEMILK_AI.EXE — the desktop's chat window.

   The model is optional; the window is not. A reply comes from `/api/chat`
   when the host has the worker, and from the same personas in `lib/llm/bots.js`
   when it does not, so a static deployment still answers and says which of the
   two answered. Nothing here is decorative: the route badges, the hop count,
   the tokens saved and the sponsor chip are all read from the reply.
   --------------------------------------------------------------------------- */

const OPENERS = {
  freemilk: "Ask about the work, the record or the tools. With no model key on this host the built-in responder answers, and the route badge says so.",
  shybot: "The buddy in the corner, now with a text box. Ask it about the desk, the edit or the render.",
  skullmug: "The mug. It lives in MEMES/ and SKULLMUG_TV.EXE and will not discuss anything useful.",
  avanteops: "Tournament ops: roster, run of show, broadcast, sponsor deliverables. It answers in checklists.",
  clipfarm: "FFmpeg, quietly. Ask for a gif, a vertical cut, a thumbnail or a smaller file and get the command.",
};

function openers(bot) {
  return OPENERS[bot] || OPENERS.freemilk;
}

// Tokens a second, which is the number a person actually judges a model by.
function rate(reply, ms) {
  if (!ms || ms < 1) return "—";
  return (estimateTokens(reply) / (ms / 1000)).toFixed(1);
}

export default function Freemilk({ say }) {
  const [bot, setBot] = useState("freemilk");
  const [rtk, setRtk] = useState(true);
  const [pinned, setPinned] = useState("auto");
  const [lanes, setLanes] = useState([]);
  const [log, setLog] = useState([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(null);
  // An answer the visitor did not ask for by scrolling: the log is a log, and a
  // screen reader reaching into it mid-conversation is worse than one sentence
  // that says a reply landed.
  const [announce, setAnnounce] = useState("");
  const endRef = useRef(null);
  const inputRef = useRef(null);

  const persona = botById(bot);

  // Which lanes this deployment actually has. A static host answers 404 and the
  // select stays on "auto", which is the honest state of a keyless build.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/llm/health");
        if (!res.ok) return;
        const data = await res.json();
        if (!alive || !Array.isArray(data?.providers)) return;
        setLanes(data.providers.filter((lane) => lane.tier < 2));
      } catch {
        // No worker here: the built-in responder is the whole pool.
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [log, last]);

  /* A `/` line is a control for the window, not a message to a model: the
     persona, the token saver and the route are all things a keyboard visitor
     should not have to leave the composer to change. Returns true when the line
     was a command; anything else falls through and is sent as a message. */
  const runCommand = (text) => {
    const [head, ...rest] = text.slice(1).split(/\s+/);
    const name = (head || "").toLowerCase();
    const arg = rest.join(" ").trim();
    const note = (message) => setLog((rows) => [...rows, { role: "system", text: message }]);

    if (name === "help") {
      note("Commands: /bot <handle> · /rtk on|off · /pin auto|<lane> · /clear");
      // /pin takes a lane id nobody can see until health resolves, so the ids
      // are listed here once they are known rather than left to the select.
      note(
        lanes.length
          ? `Lanes on this host: ${lanes.map((lane) => `${lane.id} (${lane.label})`).join(", ")}.`
          : "This host reports no model lanes, so /pin has nothing to pin to.",
      );
      return true;
    }
    if (name === "clear") {
      setLog([]);
      setLast(null);
      setAnnounce("Conversation cleared.");
      return true;
    }
    if (name === "bot") {
      const want = arg.replace(/^@/, "").toLowerCase();
      const hit = BOTS.find((b) => b.id === want || b.handle.replace(/^@/, "").toLowerCase() === want);
      if (!hit) {
        note(`No persona called ${arg || "that"}. Try ${BOTS.map((b) => b.handle).join(", ")}.`);
        return true;
      }
      switchBot(hit.id);
      setAnnounce(`Now talking to ${hit.handle}.`);
      return true;
    }
    if (name === "rtk") {
      const on = !/^(off|no|0|false)$/i.test(arg);
      setRtk(on);
      note(`RTK token saver ${on ? "on" : "off"}.`);
      return true;
    }
    if (name === "pin") {
      if (!arg || /^auto$/i.test(arg)) {
        setPinned("auto");
        note("Route set to AUTO-ROTATE FREE.");
        return true;
      }
      const lane = lanes.find((l) => l.id === arg || `${l.label} · ${l.model}` === arg);
      if (!lane) {
        note(`No lane called ${arg}. ${lanes.length ? `This host has ${lanes.map((l) => l.id).join(", ")}.` : "This host has no model lanes, so auto is the only route."}`);
        return true;
      }
      setPinned(lane.id);
      note(`Pinned to ${lane.label} · ${lane.model}.`);
      return true;
    }
    note(`No command called /${name || ""}. /help lists them.`);
    return true;
  };

  const send = async (event) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || busy) return;

    setDraft("");
    if (text.startsWith("/")) {
      runCommand(text);
      return;
    }
    setLog((rows) => [...rows, { role: "user", text }]);
    setBusy(true);

    let payload = null;
    let note = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ bot, prompt: text, rtk, pinned }),
      });
      if (res.ok) payload = await res.json();
      else if (res.status === 429) note = "This address hit the host's limit. The built-in responder answered instead.";
      else note = `No model route on this host (${res.status}). The built-in responder answered.`;
    } catch {
      note = "No model route from here. The built-in responder answered.";
    }

    const reply = typeof payload?.reply === "string" && payload.reply.trim()
      ? payload.reply.trim()
      : localReply(bot, text);

    setLog((rows) => [
      ...rows,
      {
        role: "bot",
        bot,
        text: reply,
        note: note || null,
        sponsor: payload?.sponsor || pickSponsor(text),
      },
    ]);
    setAnnounce(`${botById(bot).handle} replied. ${reply.slice(0, 140)}`);

    setLast(
      payload
        ? {
            label: payload.route?.label || "route",
            model: payload.route?.model || "—",
            mode: payload.mode,
            hops: payload.hops,
            tokensSaved: payload.tokensSaved,
            ms: payload.ms,
            text: reply,
          }
        : { label: "Built-in responder", model: "none", mode: "local", hops: 0, tokensSaved: 0, ms: 0, text: reply }
    );

    if (note && typeof say === "function") say("FREEMILK: no lane answered, so the built-in responder did.");
    setBusy(false);
    inputRef.current?.focus();
  };

  const switchBot = (next) => {
    setBot(next);
    setLog((rows) => [
      ...rows,
      { role: "system", text: `@${botById(next).handle.replace(/^@/, "")} · ${botById(next).scope}` },
    ]);
  };

  return (
    <div className="fmk">
      <div className="specs-head">
        <span className="specs-led" aria-hidden="true" />
        <b>FREEMILK_AI.EXE</b>
        <span>{lanes.length ? `${lanes.length} free lanes` : "built-in responder"}</span>
      </div>

      {/* Polite, and separate from the log: the log is `aria-live` too, so a
          long answer is read once here and not twice in place. */}
      <p className="sr-only" role="status" aria-live="polite">{announce}</p>

      <div className="fmk-bots" role="group" aria-label="Assistant persona">
        {BOTS.map((entry) => (
          <button
            key={entry.id}
            type="button"
            className={`btn ${entry.id === bot ? "primary" : ""}`}
            aria-pressed={entry.id === bot}
            onClick={() => switchBot(entry.id)}
            title={entry.scope}
          >
            {entry.handle}
          </button>
        ))}
      </div>

      <p className="note fmk-scope">
        {persona.name} · {persona.tag} · locked to {persona.scope}
      </p>

      {/* `role="log"` is already a polite live region, so an explicit
          `aria-live` here would leave two live regions reading the same reply.
          The one that speaks is the status line above; this one is the record. */}
      <div className="fmk-log" role="log" aria-live="off" aria-label="Conversation" aria-busy={busy}>
        <p className="fmk-line fmk-bot">
          <b>{persona.handle}</b>
          <span>{openers(bot)}</span>
        </p>
        {log.map((row, i) => (
          <div key={i} className={`fmk-line fmk-${row.role}`}>
            {row.role === "system" ? (
              <em>{row.text}</em>
            ) : (
              <>
                <b>{row.role === "user" ? "you" : botById(row.bot).handle}</b>
                <span className="fmk-text">{row.text}</span>
                {row.note ? <small className="fmk-note">{row.note}</small> : null}
                {row.sponsor ? (
                  <details className="fmk-sponsor">
                    {/* The chip's label is short on purpose; the sentence that
                        explains it is named here, so it is not a mystery link. */}
                    <summary aria-describedby={`fmk-sponsor-note-${i}`}>
                      SPONSORED DEV TOOL · {row.sponsor.label}
                    </summary>
                    <p id={`fmk-sponsor-note-${i}`}>
                      {row.sponsor.note}.{" "}
                      <a href={row.sponsor.href} target="_blank" rel="noreferrer">
                        {row.sponsor.href.replace(/^https:\/\//, "").replace(/\/$/, "")}
                      </a>
                    </p>
                  </details>
                ) : null}
              </>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form className="fmk-form" onSubmit={send} aria-busy={busy}>
        <label className="sr-only" htmlFor="fmk-input">Message {persona.handle}</label>
        <textarea
          id="fmk-input"
          ref={inputRef}
          className="fmk-input"
          rows={2}
          value={draft}
          placeholder={`Message ${persona.handle} — Enter sends, /help lists commands`}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) send(event);
          }}
        />
        <button
          type="submit"
          className="btn primary"
          disabled={busy || !draft.trim()}
          aria-describedby="fmk-tele"
        >
          {busy ? "Routing…" : "Send"}
        </button>
      </form>

      <div className="fmk-tele" id="fmk-tele" role="status">
        <span className="fmk-badge">{last?.label || "no route yet"}</span>
        <span className="fmk-badge">{last?.model || "—"}</span>
        <span className="fmk-badge">{last?.mode === "local" ? "no lane" : last?.mode || "auto-rotate free"}</span>
        <span className="fmk-badge">{last ? `${last.hops} hop${last.hops === 1 ? "" : "s"}` : "0 hops"}</span>
        <span className="fmk-badge">{last ? `${last.tokensSaved} tokens saved` : "RTK idle"}</span>
        <span className="fmk-badge">{last ? `${rate(last.text || "", last.ms)} tok/s` : "—"}</span>
        {pinned !== "auto" ? <span className="fmk-badge">pinned · {pinned}</span> : null}
      </div>

      <div className="fmk-controls">
        <label className="fmk-toggle">
          <input type="checkbox" checked={rtk} onChange={(event) => setRtk(event.target.checked)} />
          RTK token saver (-30% tokens)
        </label>
        <label className="fmk-toggle">
          Route
          <select
            value={pinned}
            onChange={(event) => setPinned(event.target.value)}
            aria-label="Model route"
          >
            <option value="auto">AUTO-ROTATE FREE</option>
            {lanes.map((lane) => (
              <option key={lane.id} value={lane.id}>
                {lane.label} · {lane.model}
                {/* A lane that is out says why, in the same one word health
                    uses; a lane this instance has not asked says so rather
                    than looking ready. */}
                {lane.retryInMs > 0
                  ? ` (${lane.state})`
                  : lane.state === "unknown"
                    ? " (not tried)"
                    : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      <details className="fmk-why">
        <summary>How 9Router + Freemilk keeps this free</summary>
        <p>
          Every reply is tried against a pool of free endpoints — a local 9Router daemon first,
          then whichever hosted free tiers have a key — and a 429, a 5xx or a six-second silence
          puts that lane on cooldown while the next one is asked in the same request. Nothing is
          billed, nothing is gated, and with no key at all the built-in responder answers from
          the same facts a model would be given.
        </p>
      </details>
    </div>
  );
}

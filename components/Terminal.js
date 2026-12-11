"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { askShell } from "../lib/ask";
import {
  MODEL_POOL,
  EDGE_MODEL,
  pickModel,
  describeModel,
  cyclePermission,
  permissionMode,
  traceStep,
  formatElapsed,
  consolidate,
  renderPlan,
  sponsorFor,
  adsEnabled,
  createAgentSession,
  parseSlash,
  SLASH_COMMANDS,
} from "../packages/avante-engine/src/agent";
import { createPluginHost, pluginsReply } from "../packages/avante-engine/src/plugins/index.js";

/* ---------------------------------------------------------------------------
   The Desktop OS terminal, with an agent in it.

   The shell half is the shell it always was — `ls`, `cat`, `open`, `sudo
   hire-me` — and the agent half is the part that makes it a coding CLI: a
   prompt is a turn, a turn prints what it read and what it checked, and the
   answer is the site's own model service (`lib/ask.js`), never a second one.
   The rule for the sponsored card is the guardrail: one card, below a finished
   turn, never over the input, never over a diff, and nowhere near TOOLS/ or
   the world.
   --------------------------------------------------------------------------- */

const HELP = [
  "help                    this list",
  "/plugins [id]           the seven runtime plugins; switch one by id",
  "/awake on|off|status    hold this tab awake for a long run",
  "ask <question>          the on-board model, or start with ?",
  "/model [id]             the open-weight pool; pin one by id",
  "/buffy                  fold every open row into one ordered plan",
  "/permissions            cycle ask → auto-accept → bypass",
  "/ads                    toggle the sponsored card slot",
  "models                  what the router can reach right now",
  "repos                   the four repositories this desk knows",
  "whoami                  who you're looking at",
  "ls                      files on this desktop",
  "open <thing>            opens a window (kit, clips, schedule, about, work, setup, mines)",
  "notepad                 opens notepad.exe",
  "neofetch                system info, obviously",
  "ping avante             brand latency",
  "sudo hire-me            escalates to the mail client",
  "cat resume.txt          one line, no spoilers",
  "clear                   wipes the screen; Esc empties the line",
  "exit                    closes this window",
  "anything else           is a prompt: the agent reads, checks and answers",
];

// The seven runtime plugins (master brief section 23). The host is the
// engine's; this desk prints it and switches one, and nothing else.
const pluginHost = createPluginHost();

const FILES = [
  "about_me.txt   stream_kit.exe  it_was_lag.mp4  Stream.cal",
  "definitely_not_homework/       Setup.ini",
  "Work.exe       GG.exe          Links.exe       resume_FINAL_v3.pdf",
  "recycle_bin/   Do not open.exe",
];

const WINDOWS = ["kit", "clips", "schedule", "about", "work", "wins", "avante", "photos", "setup", "mines", "drive", "term", "notepad", "freemilk"];

const NEO = [
  "        .-\"\"\"-.        shycodelix@OS",
  "       /  .-.  \\       ---------------",
  "      |  ( o )  |      OS: shycodelix OS 6.1",
  "       \\  '-'  /       Role: streamer / editor / founder",
  "        '-...-'        Region: Philippines",
  "                       Uptime: since 2014, no reinstall",
  "                       Shell: cmd.exe (affectionate)",
  "                       Engine: avante · Rust + wasm",
];

// What the desk knows about the workspace. It is declared, not fetched: a
// browser tab cannot read another repository, and a terminal that pretended it
// could would be the exact kind of fake this site does not ship.
const REPOS = [
  { name: "avante", role: "the engine: Rust core, wasm bindings, the SDK and the avante CLI" },
  { name: "shycodelix-site", role: "this site: the reader, the room, the desk and the world" },
  { name: "clipfarm", role: "the media pipeline: EDL planning and the render queue" },
  { name: "avanteesports", role: "the brand surface and the live stats" },
];

const OPEN_WORK = [
  { id: "bench", repo: "avante", title: "Re-record queries.baseline.tsv with a real bench run", kind: "performance" },
  { id: "model-golden", repo: "avante", title: "Share a golden fixture between model.rs and the SDK's model.js", kind: "dx", blockedBy: ["bench"] },
  { id: "dispatch-log", repo: "avante", title: "Log the revision each consumer acknowledged", kind: "automation" },
  { id: "caption", repo: "shycodelix-site", title: "First completed caption-contrast run on the square plates", kind: "accessibility" },
  { id: "seo-sitemap", repo: "shycodelix-site", title: "Assert the sitemap lists every route in the live audit", kind: "seo", blockedBy: ["caption"] },
  { id: "clones", repo: "clipfarm", title: "Confirm the dispatched engine pin on a machine with the clone", kind: "sync" },
  { id: "esports-pin", repo: "avanteesports", title: "Confirm the dispatched engine pin on a machine with the clone", kind: "sync" },
];

// One turn's trace, in the order a turn takes it. The targets are what the
// agent says it is doing; the answer still comes from the site's own model.
function traceFor(prompt) {
  const words = String(prompt).trim().split(/\s+/);
  const topic = words.slice(0, 4).join(" ") || "the request";
  return [traceStep("Read", "the desktop's files"), traceStep("Search", topic), traceStep("Check", "the guardrails")];
}

function browserStore() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export default function Terminal({ open, close, say }) {
  const session = useRef(null);
  if (!session.current) session.current = createAgentSession({ store: browserStore(), key: "shy.agent.v1", limit: 200 });

  const [lines, setLines] = useState(() => {
    const restored = session.current.rows;
    if (restored.length) return restored;
    return [
      { k: "ok", t: "shycodelix OS [Version 6.1.7601] · agent attached" },
      { k: "", t: "Type `help`. A command is a command and anything else is a prompt — `/buffy` folds the whole workspace into one plan." },
    ];
  });
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState([]);
  const [hIndex, setHIndex] = useState(-1);
  const [permission, setPermission] = useState(() => session.current.permission);
  const [model, setModel] = useState(() => session.current.model);
  const [ads, setAds] = useState(() => session.current.ads);
  const box = useRef(null);
  const input = useRef(null);
  // One question at a time, held in a ref rather than read from the state
  // above: the second Enter arrives before React has re-rendered this window,
  // and the free lane behind the model answers about once a minute.
  const asking = useRef(false);
  const activeAsk = useRef(null);

  useEffect(() => () => activeAsk.current?.abort(), []);

  useEffect(() => {
    input.current?.focus();
  }, []);

  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines]);

  const push = (rows) => {
    const mapped = rows.map((row) => (typeof row === "string" ? { k: "", t: row } : row));
    session.current.append(mapped);
    setLines((l) => [...l, ...mapped]);
  };

  const setMode = (next) => {
    session.current.setPermission(next).save();
    setPermission(next);
  };

  async function ask(question) {
    if (asking.current) {
      push([{ k: "warn", t: "ask: still thinking about the last one." }]);
      return;
    }
    asking.current = true;
    setBusy(true);
    const now = () => (typeof performance !== "undefined" ? performance.now() : 0);
    const started = now();
    const controller = new AbortController();
    activeAsk.current = controller;
    const pick = pickModel({ task: "chat", keyed: false, prefer: model });
    push(traceFor(question));
    try {
      // The service owns the clock, cache and failure states. Closing this window
      // aborts its request rather than leaving an answer to arrive off-screen.
      const out = await askShell(question, { signal: controller.signal });
      if (controller.signal.aborted) return;
      const stamp = out.cachedAt ? new Date(out.cachedAt).toLocaleString() : "";
      const label = out.status === "facts"
        ? "On-record fallback (model offline): "
        : out.status === "lastKnownGood"
          ? `Last known answer${stamp ? ` from ${stamp}` : ""} (model offline): `
          : out.status === "cached"
            ? `Cached answer${stamp ? ` from ${stamp}` : ""}: `
            : "";
      const rows = [{ k: out.reply && !["facts", "lastKnownGood"].includes(out.status) ? "ok" : "warn", t: out.reply ? label + out.reply : out.message }];
      rows.push({ k: "meta", t: `${formatElapsed(now() - started)} · ${describeModel(pick.model)} · ${permissionMode(permission).label}` });
      if (adsEnabled({ ads })) rows.push({ k: "sponsor", card: sponsorFor(session.current.turn) });
      push(rows);
      session.current.endTurn();
    } finally {
      if (activeAsk.current === controller) activeAsk.current = null;
      if (!controller.signal.aborted) {
        asking.current = false;
        setBusy(false);
      }
    }
  }

  function buffy() {
    const plan = consolidate(OPEN_WORK);
    const rows = [{ k: "ok", t: `Buffy consolidated ${plan.tasks.length} open row${plan.tasks.length === 1 ? "" : "s"} across ${plan.groups.length} repos.` }];
    rows.push(...renderPlan(plan).split("\n").map((line) => ({ k: line.startsWith("###") ? "ok" : "", t: line })));
    rows.push({ k: "meta", t: "The desk is a page: the plan is the deliverable, and the runs happen in CI." });
    push(rows);
  }

  function slash(parsed) {
    switch (parsed.command) {
      case "model": {
        if (!parsed.arg) {
          const pick = pickModel({ task: "chat", keyed: false, prefer: model });
          push([
            { k: "ok", t: `active: ${describeModel(pick.model)} (${pick.reason})` },
            ...MODEL_POOL.map((entry) => ({ k: "", t: `  ${entry.id.padEnd(24)} ${entry.name} · ${entry.tier} · ${entry.context.toLocaleString()} ctx` })),
            { k: "", t: `  ${EDGE_MODEL.id.padEnd(24)} ${EDGE_MODEL.name} · no key needed` },
            { k: "meta", t: "Pin one with /model <id>. With no key set the router answers from the edge profile." },
          ]);
          return;
        }
        const known = MODEL_POOL.find((entry) => entry.id === parsed.arg) || (parsed.arg === EDGE_MODEL.id ? EDGE_MODEL : null);
        if (!known) {
          push([{ k: "warn", t: `unknown model '${parsed.arg}'. /model lists them.` }]);
          return;
        }
        session.current.setModel(known.id).save();
        setModel(known.id);
        push([{ k: "ok", t: `pinned ${known.id} · ${known.name}` }]);
        return;
      }
      case "plugins": {
        const id = parsed.arg.trim();
        if (!id) {
          push(pluginsReply(pluginHost).split("\n").map((line) => ({ k: line.startsWith("off") ? "warn" : "ok", t: line })));
          return;
        }
        try {
          const on = pluginHost.toggle(id);
          push([{ k: "ok", t: `${id} is now ${on ? "on" : "off"}. /plugins lists them all.` }]);
        } catch (error) {
          push([{ k: "warn", t: String(error.message || error) }]);
        }
        return;
      }
      case "awake": {
        const action = (parsed.arg.trim().toLowerCase() || "status");
        if (!["on", "off", "status"].includes(action)) {
          push([{ k: "warn", t: "/awake on|off|status" }]);
          return;
        }
        const result = pluginHost.first("awake", { action, platform: "browser" });
        push([{ k: result?.ok ? "ok" : "warn", t: result?.ok ? `keep-awake ${result.on ? "on" : "off"} — ${result.command || "released"}` : (result?.reason || "keep-awake is off") }]);
        return;
      }
      case "buffy":
        buffy();
        return;
      case "plan":
        push(renderPlan(consolidate(OPEN_WORK)).split("\n"));
        return;
      case "permissions": {
        const next = cyclePermission(permission);
        setMode(next);
        const mode = permissionMode(next);
        push([{ k: "ok", t: `${mode.label} — ${mode.detail}` }]);
        return;
      }
      case "ads": {
        const next = !ads;
        session.current.setAds(next).save();
        setAds(next);
        push([{ k: "ok", t: next ? "Sponsored card slot on: one card below a finished turn, disclosed." : "Sponsored card slot off: no card is rendered at all." }]);
        return;
      }
      case "clear":
        setLines([]);
        session.current.clear();
        return;
      default:
        push([{ k: "warn", t: `/${parsed.command} is not a slash command. ${SLASH_COMMANDS.map((entry) => `/${entry.id}`).join(", ")}.` }]);
    }
  }

  function run(raw) {
    const cmd = raw.trim();
    if (!cmd) return;
    push([{ k: "cmd", t: `C:\\Users\\shycodelix>${cmd}` }]);
    setHistory((h) => [...h, cmd]);
    setHIndex(-1);

    const parsed = parseSlash(cmd);
    if (parsed) {
      slash(parsed);
      return;
    }
    if (cmd.startsWith("?")) {
      ask(cmd.slice(1));
      return;
    }

    const [head, ...rest] = cmd.toLowerCase().split(/\s+/);
    const arg = rest.join(" ");

    switch (head) {
      case "help":
        push(HELP);
        break;
      case "ask":
        ask(cmd.slice(head.length));
        break;
      case "models":
        push([
          `router: ${describeModel(pickModel({ task: "chat", keyed: false, prefer: model }).model)} · key ${model ? "pinned" : "not set"}`,
          ...MODEL_POOL.map((entry) => `  ${entry.id.padEnd(24)} ${entry.tier.padEnd(9)} ${entry.provider.padEnd(11)} ${entry.latencyMs} ms`),
          `  ${EDGE_MODEL.id.padEnd(24)} offline    local       —`,
        ]);
        break;
      case "repos":
        push(REPOS.map((repo) => `${repo.name.padEnd(16)} ${repo.role}`));
        break;
      case "notepad":
        push([{ k: "ok", t: "Opening notepad.exe…" }]);
        open("notepad");
        break;
      case "whoami":
        push(["shycodelix — streams on four platforms, cuts the clips after, and runs the org that makes both possible."]);
        break;
      case "ls":
      case "dir":
        push(FILES);
        break;
      case "open": {
        const target = WINDOWS.find((w) => w === arg) || WINDOWS.find((w) => w.startsWith(arg) && arg);
        if (target) {
          push([{ k: "ok", t: `Opening ${target}…` }]);
          open(target);
        } else {
          push([{ k: "warn", t: `Cannot find '${arg || "that"}'. Try: ${WINDOWS.slice(0, 6).join(", ")}` }]);
        }
        break;
      }
      case "neofetch":
        push(NEO);
        break;
      case "ping":
        push(arg === "avante" || !arg
          ? [
              "PING avante.gg (104.21.32.1): 12ms",
              "--- avante.gg ping statistics ---",
              "1 packet transmitted, 1 received, 0% packet loss. Brand is up.",
            ]
          : [`ping: ${arg}: no route to host. Are they even on the server?`]);
        break;
      case "sudo":
        if (arg.replace(/\s+/g, "") === "hire-me" || arg.replace(/\s+/g, "") === "hireme") {
          push([{ k: "ok", t: "Elevating privileges… granted immediately, suspiciously." }, { k: "ok", t: "Opening mail client." }]);
          say("Privileges granted. Compose window incoming.");
          setTimeout(() => {
            window.location.href = "mailto:shycodelix@gmail.com?subject=Let%27s%20work%20together";
          }, 900);
        } else {
          push([{ k: "warn", t: "sudo: permission denied. You are not in the sudoers file. This incident will be reported." }]);
        }
        break;
      case "cat":
        push([arg.includes("resume") ? "resume_FINAL_v3.pdf — 1 page, 14 jobs, all true. Open the icon." : "cat: no such file. This isn't a real filesystem, it's a personality."]);
        break;
      case "rm":
        push([{ k: "warn", t: "rm: operation not permitted. Those overlays are load-bearing." }]);
        break;
      case "date":
        push([new Date().toString()]);
        break;
      case "echo":
        push([arg || ""]);
        break;
      case "exit":
        close();
        break;
      case "clear":
      case "cls":
        setLines([]);
        session.current.clear();
        break;
      default:
        // Anything that is not a command is a prompt. That is the whole point of
        // a coding terminal: you type the thing you want, not a flag.
        ask(cmd);
    }
  }

  function onKey(e) {
    if (e.key === "Enter") {
      run(value);
      setValue("");
    } else if (e.key === "Escape") {
      // Esc empties the line rather than closing the window, so a half-typed
      // question is not a way to lose this one by accident.
      setValue("");
      setHIndex(-1);
    } else if (e.ctrlKey && e.key.toLowerCase() === "l") {
      // Ctrl+L is the one shortcut every shell has had since the 1970s.
      e.preventDefault();
      setLines([]);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      const next = hIndex < 0 ? history.length - 1 : Math.max(0, hIndex - 1);
      setHIndex(next);
      setValue(history[next]);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (hIndex < 0) return;
      const next = hIndex + 1;
      if (next >= history.length) {
        setHIndex(-1);
        setValue("");
      } else {
        setHIndex(next);
        setValue(history[next]);
      }
    }
  }

  const mode = useMemo(() => permissionMode(permission), [permission]);
  const active = describeModel(pickModel({ task: "chat", keyed: false, prefer: model }).model);

  return (
    <div className="term" ref={box} role="log" aria-live="polite" aria-label="Terminal output">
      {lines.map((l, i) =>
        l.card ? (
          <div key={i} className="term-sponsor">
            <p className="term-sponsor-head">
              <span className="term-sponsor-tag">SPONSORED</span>
              <a href={l.card.url} target="_blank" rel="noopener noreferrer">
                {l.card.label}
              </a>
            </p>
            <p className="term-sponsor-line">{l.card.line}</p>
            <p className="term-sponsor-foot">
              <span>{l.card.disclosure}</span>
              <button type="button" aria-label={`Useful sponsor: ${l.card.label}`}>▲</button>
              <button type="button" aria-label={`Not useful sponsor: ${l.card.label}`}>▼</button>
            </p>
          </div>
        ) : (
          <p key={i} className={`term-line ${l.k ? `term-${l.k}` : ""}`}>{l.t}</p>
        )
      )}
      {busy && <p className="term-line term-warn">working…</p>}
      <div className="term-bar">
        <button type="button" className="term-pill" onClick={() => setMode(cyclePermission(permission))} title={mode.detail}>
          {mode.label}
        </button>
        <span className="term-pill term-pill-soft">{active}</span>
        {ads && <span className="term-pill term-pill-soft">sponsored slot on</span>}
      </div>
      <div className="term-form">
        <span>C:\Users\shycodelix&gt;</span>
        <input
          ref={input}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKey}
          aria-label="Terminal input"
          autoComplete="off"
          spellCheck="false"
        />
      </div>
    </div>
  );
}
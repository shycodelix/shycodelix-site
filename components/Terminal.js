"use client";
import { useEffect, useRef, useState } from "react";
import { askShell } from "../lib/ask";

const HELP = [
  "help            this list",
  "ask <question>  asks the on-board model (or start with ?)",
  "whoami          who you're looking at",
  "ls              files on this desktop",
  "open <thing>    opens a window (kit, clips, schedule, about, work, setup, mines)",
  "notepad         opens notepad.exe",
  "neofetch        system info, obviously",
  "ping avante     brand latency",
  "sudo hire-me    escalates to the mail client",
  "cat resume.txt  one line, no spoilers",
  "rm -rf /        really?",
  "clear           wipes the screen; Esc empties the line",
  "exit            closes this window",
];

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
  "                       Aim: 47% (do not ask)",
];

export default function Terminal({ open, close, say }) {
  const [lines, setLines] = useState([
    { k: "ok", t: "shycodelix OS [Version 6.1.7601]" },
    { k: "", t: "Type `help`. The shell is real, and `ask` reaches the model behind it." },
  ]);
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState([]);
  const [hIndex, setHIndex] = useState(-1);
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

  const push = (rows) =>
    setLines((l) => [...l, ...rows.map((row) => (typeof row === "string" ? { k: "", t: row } : row))]);

  async function ask(question) {
    if (asking.current) {
      push([{ k: "warn", t: "ask: still thinking about the last one." }]);
      return;
    }
    asking.current = true;
    setBusy(true);
    const controller = new AbortController();
    activeAsk.current = controller;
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
      push([{ k: out.reply && !["facts", "lastKnownGood"].includes(out.status) ? "ok" : "warn", t: out.reply ? label + out.reply : out.message }]);
    } finally {
      if (activeAsk.current === controller) activeAsk.current = null;
      if (!controller.signal.aborted) {
        asking.current = false;
        setBusy(false);
      }
    }
  }

  function run(raw) {
    const cmd = raw.trim();
    if (!cmd) return;
    push([{ k: "cmd", t: `C:\\Users\\shycodelix>${cmd}` }]);
    setHistory((h) => [...h, cmd]);
    setHIndex(-1);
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
        setLines([]);
        break;
      case "cls":
        setLines([]);
        break;
      default:
        push([{ k: "warn", t: `'${cmd}' is not recognized as an internal or external command, operable program or batch file.` }]);
        push([{ k: "", t: "If you meant to ask a question, try `ask " + cmd + "`." }]);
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

  return (
    <div className="term" ref={box} role="log" aria-live="polite" aria-label="Terminal output">
      {lines.map((l, i) => (
        <p key={i} className={`term-line ${l.k ? `term-${l.k}` : ""}`}>{l.t}</p>
      ))}
      {busy && <p className="term-line term-warn">thinking…</p>}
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

"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import CommandPalette from "./CommandPalette";
import Sprite from "./Sprite";
import Wallpaper from "./Wallpaper";
import Wordmark from "./Wordmark";
import PixelCursor from "./PixelCursor";
import { modernWindowId, preloadHandlers, preloadIdle } from "./windowPreload";
import BossKey from "./BossKey";
import WindowBoundary from "./desk/WindowBoundary";
import BootBoundary from "./BootBoundary";
import { SAVERS } from "./savers";
import { unlock, unlockWindow } from "./achievementStore";
import { isDesktopLayout, readStoredJson, writeStoredJson, sanitizeDesktopLayout, resetDesktopSession } from "../lib/storage";
import {
  CRTS,
  CRT_LABEL,
  SHELLS,
  SHELL_LABEL,
  SHELL_KEY,
  SWAYS,
  SWAY_LABEL,
  TYPE_LABEL,
  TYPE_SIZES,
  WALLPAPERS,
  WALLPAPER_LABEL,
  MOTION_SCALES,
  MOTION_SCALE_KEY,
  autoMotionScale,
} from "../lib/deskSettings";
import { panelFrom } from "../lib/tools";
import { engineState } from "../lib/wasm/client";
import { icons, mascot, cloud, spriteFor } from "../app/sprites";
import { avante, profile } from "../app/data";

const WindowLoading = () => <p className="note" role="status">Loading window…</p>;
const Terminal = dynamic(() => import("./Terminal"), { loading: WindowLoading });
const Minesweeper = dynamic(() => import("./Minesweeper"), { loading: WindowLoading });
const Player = dynamic(() => import("./Player"), { loading: WindowLoading });
const Photos = dynamic(() => import("./Photos"), { loading: WindowLoading });
const Notepad = dynamic(() => import("./Notepad"), { loading: WindowLoading });
const StreamKit = dynamic(() => import("./StreamKit"), { loading: WindowLoading });
const AvanteStudy = dynamic(() => import("./AvanteStudy"), { loading: WindowLoading });
const Snake = dynamic(() => import("./Snake"), { loading: WindowLoading });
const NightRun = dynamic(() => import("./NightRun"), { loading: WindowLoading });
const Wangan = dynamic(() => import("./Wangan"), { loading: WindowLoading });
const AvanteArena = dynamic(() => import("./AvanteArena"), { loading: WindowLoading });
const LaneClash = dynamic(() => import("./LaneClash"), { loading: WindowLoading });
const AvanteStudio = dynamic(() => import("./AvanteStudio"), { loading: WindowLoading });
const Breakout = dynamic(() => import("./Breakout"), { loading: WindowLoading });
const Winamp8 = dynamic(() => import("./Winamp8"), { loading: WindowLoading });
const SkullMug = dynamic(() => import("./SkullMug"), { loading: WindowLoading });
const PcSpecs = dynamic(() => import("./PcSpecs"), { loading: WindowLoading });
const NotAVirus = dynamic(() => import("./NotAVirus"), { loading: WindowLoading });
const ShyBot = dynamic(() => import("./ShyBot"), { loading: WindowLoading });
const Tetris = dynamic(() => import("./Tetris"), { loading: WindowLoading });
const ScoreWall = dynamic(() => import("./ScoreWall"), { loading: WindowLoading });
const Achievements = dynamic(() => import("./Achievements"), { loading: WindowLoading });
const Screensaver = dynamic(() => import("./Screensaver"), { loading: WindowLoading });
const TouchGrass = dynamic(() => import("./TouchGrass"), { loading: WindowLoading });
const Tools = dynamic(() => import("./Tools"), { loading: WindowLoading });
const Freemilk = dynamic(() => import("./Freemilk"), { loading: WindowLoading });
const Games = dynamic(() => import("./Games"), { loading: WindowLoading });
const Memes = dynamic(() => import("./Memes"), { loading: WindowLoading });
const Cheats = dynamic(() => import("./Cheats"), { loading: WindowLoading });
const Calendar = dynamic(() => import("./Calendar"), { loading: WindowLoading });
const ToolJson = dynamic(() => import("./ToolJson"), { loading: WindowLoading });
const ToolImage = dynamic(() => import("./ToolImage"), { loading: WindowLoading });
const ToolText = dynamic(() => import("./ToolText"), { loading: WindowLoading });
const ToolGen = dynamic(() => import("./ToolGen"), { loading: WindowLoading });
const ToolColor = dynamic(() => import("./ToolColor"), { loading: WindowLoading });
const ToolData = dynamic(() => import("./ToolData"), { loading: WindowLoading });
const ToolDev = dynamic(() => import("./ToolDev"), { loading: WindowLoading });
const ToolMoney = dynamic(() => import("./ToolMoney"), { loading: WindowLoading });
// The written windows (the CV copy, the setup tables, the README, the bin) are
// one module the desk asks for when a window first opens, rather than bytes every
// visit to /os/desktop pays for before an icon is clicked.
const BodyFor = dynamic(() => import("./desk/Bodies"), { loading: WindowLoading });
// Every desktop setting in one window. The tray keeps its cyclers as shortcuts;
// this is the map they are shortcuts through.
const SystemSettings = dynamic(() => import("./SystemSettings"), { loading: WindowLoading });
// The esports outfit's colourway capsules, as a static reference card.
const CapsuleRef = dynamic(() => import("./AvanteCapsules"), { loading: WindowLoading });

const ext = { target: "_blank", rel: "noreferrer" };
const MAIL_WORK = `mailto:${profile.email}?subject=Let%27s%20work%20together`;

const DEFS = {
  links: { title: "Links.exe", icon: "link", w: 380, body: null },
  avante: { title: "Avante.exe", icon: "star", w: 660, body: AvanteStudy },
  about: { title: "about_me.txt", icon: "doc", w: 540, body: null },
  work: { title: "Work.exe", icon: "briefcase", w: 560, body: null },
  wins: { title: "GG.exe", icon: "trophy", w: 480, body: null },
  photos: { title: "definitely_not_homework", icon: "folder", w: 660, body: Photos },
  clips: { title: "it_was_lag.mp4", icon: "play", w: 420, body: null },
  player: { title: "Media Player", icon: "play", w: 460, body: Player },
  setup: { title: "Setup.ini", icon: "gear", w: 560, body: null },
  schedule: { title: "Stream.cal", icon: "cal", w: 400, body: null },
  term: { title: "cmd.exe", icon: "term", w: 500, body: Terminal },
  notepad: { title: "notepad.exe", icon: "doc", w: 540, body: Notepad },
  kit: { title: "stream_kit.exe", icon: "monitor", w: 720, body: StreamKit },
  welcome: { title: "welcome.txt", icon: "doc", w: 470, body: null },
  mines: { title: "Minesweeper", icon: "mine", w: 360, body: Minesweeper },
  drive: { title: "(C:)", icon: "disk", w: 420, body: null },
  dont: { title: "Do not open.exe", icon: "danger", w: 360, body: null },
  bin: { title: "Recycle Bin", icon: "bin", w: 380, body: null },
  error: { title: "Error", icon: "danger", w: 360, body: null },
  clippy: { title: "Clippy.exe", icon: "doc", w: 390, body: null },
  snake: { title: "SNAKE_032.EXE", icon: "snake", w: 470, body: Snake },
  nightrun: { title: "NIGHT_RUN.EXE", icon: "snake", w: 320, body: NightRun },
  wangan: { title: "WANGAN.EXE", icon: "wave", w: 800, body: Wangan },
  arena: { title: "AVANTE_ARENA.EXE", icon: "star", w: 760, body: AvanteArena },
  clash: { title: "LANE_CLASH.EXE", icon: "block", w: 760, body: LaneClash },
  studio: { title: "AVANTE_STUDIO.EXE", icon: "gear", w: 820, body: AvanteStudio },
  breakout: { title: "BRICK_BREAKER.EXE", icon: "brick", w: 540, body: Breakout },
  winamp: { title: "WINAMP_8BIT.EXE", icon: "wave", w: 440, body: Winamp8 },
  skullmug: { title: "SKULLMUG_TV.EXE", icon: "skull", w: 520, body: SkullMug },
  specs: { title: "PC_SPECS.SYS", icon: "chip", w: 560, body: PcSpecs },
  notavirus: { title: "NOT_A_VIRUS.EXE", icon: "virus", w: 450, body: NotAVirus },
  tetris: { title: "TETRIS_8BIT.EXE", icon: "block", w: 430, body: Tetris },
  scores: { title: "HIGH_SCORES.EXE", icon: "trophy", w: 470, body: ScoreWall },
  achievements: { title: "ACHIEVEMENTS.EXE", icon: "trophy", w: 520, body: Achievements },
  pc: { title: "My PC", icon: "tower", w: 560, body: PcSpecs },
  saver: { title: "SCREEN_SAVER.SYS", icon: "saver", w: 460, body: null },
  grass: { title: "TOUCH_GRASS.EXE", icon: "grass", w: 470, body: TouchGrass },
  // The three folders hold a sentence and a list at a time, and the glass
  // shell reads them at 15px: 520 was the width the 8-bit paper wanted.
  tools: { title: "TOOLS", icon: "folder", w: 600, body: Tools },
  games: { title: "GAMES", icon: "folder", w: 600, body: Games },
  memes: { title: "MEMES", icon: "folder", w: 600, body: Memes },
  freemilk: { title: "FREEMILK_AI.EXE", icon: "chip", w: 620, body: Freemilk },
  tooljson: { title: "JSON.TXT", icon: "doc", w: 620, body: ToolJson },
  toolimage: { title: "IMAGE.TXT", icon: "monitor", w: 600, body: ToolImage },
  tooltext: { title: "CAPTION.TXT", icon: "doc", w: 560, body: ToolText },
  toolgen: { title: "GENERATE.EXE", icon: "gear", w: 520, body: ToolGen },
  toolcolor: { title: "COLOR.TXT", icon: "star", w: 540, body: ToolColor },
  tooldata: { title: "DATA.TXT", icon: "doc", w: 620, body: ToolData },
  tooldev: { title: "DEV.TXT", icon: "gear", w: 620, body: ToolDev },
  toolmoney: { title: "MONEY.XLS", icon: "sheet", w: 560, body: ToolMoney },
  godmode: { title: "GOD_MODE.SYS", icon: "gear", w: 560, body: Cheats },
  calendar: { title: "CALENDAR.EXE", icon: "cal", w: 520, body: Calendar },
  lookbusy: { title: "LOOK_BUSY.XLS", icon: "sheet", w: 520, body: null },
  readme: { title: "README.TXT", icon: "doc", w: 480, body: null },
  tasks: { title: "Task Manager", icon: "gear", w: 460, body: null },
  settings: { title: "System Settings", icon: "gear", w: 640, body: SystemSettings },
  capsules: { title: "COLOURWAYS.TXT", icon: "star", w: 470, body: CapsuleRef },
};

// The tool window each operation belongs to, so the bin can put a stopped run
// back where it happened.// The bin and Task Manager print a window's name, and both now live in the
// module that must not import DEFS back. One map, handed through the props
// every window already receives.
const TITLES = Object.fromEntries(Object.entries(DEFS).map(([id, def]) => [id, def.title]));

const OP_PANEL = {
  "image.pipeline": "raster",
  "image.trim": "imagelab",
  "image.palette": "raster",
  "text.diff": "studio",
  "audio.peaks": "medialab",
  "audio.wav": "medialab",
  "audio.vtt": "medialab",
  "pdf.pages": "pdflab",
  "pdf.images": "pdflab",
};

// The rig first: what I stream with, and what comes out of it.
// Three folders: the tools, the games and the memes. The arcade and the parody
// are opened from inside their own folder, so the desktop says at a glance which
// one is for working in.
const ICON_IDS = ["about", "kit", "clips", "player", "schedule", "pc", "freemilk", "tools", "games", "memes", "photos", "avante", "links"];

// The palette's groups, named here rather than discovered: GAMES and TOOLS are
// lazy chunks, and a command palette that waited for a folder to load before it
// could list the folder would be a palette you cannot use to open it.
const GAME_IDS = ["snake", "nightrun", "breakout", "tetris", "mines", "grass", "skullmug", "winamp", "scores", "achievements"];
const TOOL_IDS = ["tooljson", "toolimage", "tooltext", "toolgen", "toolcolor", "tooldata", "tooldev", "toolmoney", "godmode"];
const AVANTE_IDS = ["arena", "clash", "studio", "wangan"];
const START_ONLY = ["settings", "capsules", "work", "wins", "setup", "specs", "readme", "term", "notepad", "drive", "dont", "bin", "tasks"];

// A returning visitor's desktop is where they left it: the same windows in the
// same spots, in the same stacking order. A saved spot can be off-screen on a
// smaller monitor, so it is pulled back into the viewport on the way in.
const LAYOUT_KEY = "shycodelix.desktop";

// The desk's settings vocabulary lives in `lib/deskSettings.js`: one list per
// choice, imported here for the state machine and by SystemSettings for the
// window, so the tray and the settings app cannot offer different options.

// The TOOLS tab is the only window whose work runs somewhere else, so its tab
// says which engine answered: appended to the name rather than replacing it,
// because a title that changes under the pointer is a title that moves the tab.
const ENGINE_TAG = { wasm: " · Rust", worker: " · JS", main: " · JS fallback" };

function loadLayout() {
  // The saved layout is sanitised before it is trusted: bad rows are dropped,
  // duplicate ids collapse, and an absurd length is capped — one malformed
  // window never costs a visitor the other seven.
  const saved = sanitizeDesktopLayout(readStoredJson(LAYOUT_KEY, null, isDesktopLayout))?.map((row) => row);
  if (!saved?.length) return null;
  const vw = window.innerWidth, vh = window.innerHeight;
  const fit = (v, span) => Math.max(0, Math.min(span, Number(v) || 0));
  const wins = saved
    // A "task failed successfully" pop-up is not decor, and the welcome note is
    // a first-run artefact — restoring it would reopen a stale greeting forever
    // while the code promises it appears once per session.
    .map((w) => ({ ...w, id: modernWindowId(w.id) }))
    .filter((w) => DEFS[w.id] && w.id !== "error" && w.id !== "welcome")
    .map((w, i) => ({
      id: w.id,
      x: fit(w.x, vw - 96), // never further right than 96px of title bar in view
      y: fit(w.y, vh - 120),
      z: i + 1,
      max: !!w.max,
      snap: ["l", "r", "qtl", "qtr", "qbl", "qbr"].includes(w.snap) ? w.snap : null,
      hid: !!w.hid,
    }));
  return wins.length ? wins : null;
}

const BOOT_CHECKS = [
  "POST / BIOS v6.2.26",
  "Memory test ............ 16 GB OK",
  "Graphics adapter ....... RTX 2060 OK",
  "Mounting C:\\ .......... OK",
  "Stream stack ........... ready",
];

  // A skip is remembered for the session: the visitor who pressed Skip once has
  // said what the boot is worth to them, and Ctrl+Alt+Del should not ask again.
  function Boot({ onDone }) {
    const skipBoot = () => {
      try { sessionStorage.setItem("shycodelix.skipboot", "1"); } catch {}
      onDone();
    };
    const [p, setP] = useState(0);
    useEffect(() => {
      // Ten steps of 120 ms plus the hold: a boot that is readable at a glance and
      // still over in about a second and a half. Escape skips it entirely.
      const t = setInterval(() => setP((v) => Math.min(100, v + 10)), 120);
      return () => clearInterval(t);
    }, []);
    useEffect(() => {
      if (p >= 100) {
        const t = setTimeout(onDone, 340);
        return () => clearTimeout(t);
      }
    }, [p, onDone]);
    useEffect(() => {
      const skip = (event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        skipBoot();
      };
      window.addEventListener("keydown", skip);
      return () => window.removeEventListener("keydown", skip);
    });

  const completed = Math.floor(p / 20);
  return (
    <div className="boot" role="dialog" aria-modal="true" aria-label="shycodelix OS startup">
      <Sprite art={mascot} size={96} />
      <p className="boot-firmware">SHYCODELIX BIOS · POST 06.26</p>
      <h1>shycodelix OS</h1>
      <ul className="boot-checks" aria-live="polite">
        {BOOT_CHECKS.map((check, i) => (
          <li key={check} data-state={i < completed ? "done" : i === completed ? "running" : "waiting"}>
            <span aria-hidden="true">{i < completed ? "[ OK ]" : i === completed ? "[ ... ]" : "[ -- ]"}</span>
            {check}
          </li>
        ))}
      </ul>
      <div className="bar" role="progressbar" aria-label="Startup progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p}>
        <i style={{ width: `${p}%` }} />
      </div>
      <button className="boot-skip" type="button" onClick={skipBoot}>Skip boot · Esc</button>
    </div>
  );
}

// The stop screen. Not a window: it covers the desktop the way it did in 2001,
// and its stop code spells the name in hex.
function Bsod({ onRestart }) {
  return (
    <div className="bsod" role="alertdialog" aria-modal="true" aria-label="shycodelix OS stopped">
      <p className="bsod-lead">
        A problem has been detected and shycodelix OS has been shut down to prevent damage
        to your desktop.
      </p>
      <p>The stream is still live. That is the problem.</p>
      <p className="bsod-tech">
        If this is the first time you have seen this stop error screen, keep it that way.
        Press Ctrl+Alt+Del again later if it happens during a render.
      </p>
      <p className="bsod-tech">Technical information:</p>
      <p className="bsod-tech">
        *** STOP: 0x000000CE (0x53485943, 0x4F44454C, 0x49580000, 0x000000CE)
        <br />
        *** shycodelix.sys — Address F7A1C0DE base at F7A1C000, DateStamp 06262026
      </p>
      <p className="bsod-tech">Beginning dump of physical memory … 3% (it will not finish)</p>
      <button type="button" className="bsod-restart" onClick={onRestart}>Restart shycodelix OS</button>
      <p className="bsod-skip">Esc, Enter, or the button above.</p>
    </div>
  );
}

export default function Desktop() {
  const [phase, setPhase] = useState("check");
  const deskRef = useRef(null);
  const [entering, setEntering] = useState(false);
  // Arriving from the room's monitor boots the desk with a way back to it.
  const [fromRoom, setFromRoom] = useState(false);
  const [engine, setEngine] = useState(() => engineState().engine);

  // The badge in the folder and the tab in the taskbar are two readings of one
  // fact, so both listen to the same event rather than one of them guessing.
  useEffect(() => {
    const update = (event) => setEngine(event.detail?.engine || engineState().engine);
    window.addEventListener("shy:engine", update);
    setEngine(engineState().engine);
    return () => window.removeEventListener("shy:engine", update);
  }, []);

  useEffect(() => {
    // Brief screen-wide enter so the jump from the creator room reads as
    // booting the OS rather than a hard cut between two surfaces.
    setEntering(true);
    const t = setTimeout(() => setEntering(false), 520);
    return () => clearTimeout(t);
  }, []);

  // The three folders are one chunk each, warmed when the browser is otherwise
  // idle: a visitor who never hovers an icon still gets the folder they are most
  // likely to open, and the desk's first paint is not held for it.
  // The idle warm covers the folders a visit is most likely to open, and now
  // the six windows that cost the most to fetch: the AI desk, the stream kit,
  // the photo folder, the two cabinets and the studio. They are named here by
  // measured weight (`check:export` prints the lazy chunks), not by guesswork.
  useEffect(
    () => preloadIdle(["desk:bodies", "tools", "games", "memes", "freemilk", "kit", "photos", "wangan", "clash", "studio"]),
    []
  );
  const [wins, setWins] = useState([]);
  const [startOpen, setStartOpen] = useState(false);
  // The Start menu's search: typed, filtered, and cleared when the menu closes.
  const [startQuery, setStartQuery] = useState("");
  const [sound, setSound] = useState(false);
  const [crt, setCrt] = useState("soft");
  const [shell, setShell] = useState("glass");
  const [typeSize, setTypeSize] = useState("md");
  const [motionScale, setMotionScale] = useState("auto");
  const [god, setGod] = useState(false);
  const [wallpaper, setWallpaper] = useState("bliss");
  // The wallpaper's drift with the pointer: full is what the desk has always
  // done, so the default keeps it, and the tray can take it down a step or off.
  const [sway, setSway] = useState("full");
  const [cleared, setCleared] = useState("");
  const [trayOpen, setTrayOpen] = useState(false);
  const [time, setTime] = useState("");
  // The CPU readout breathes: a steady number looks broken, a random walk
  // every few seconds looks like a machine under load.
  const [jit, setJit] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setJit(Math.floor(Math.random() * 7)), 5000);
    return () => clearInterval(t);
  }, []);
  // The clock reads the time until it is pressed, then the date: XP put a
  // calendar behind the same corner, and a dead clock is a clock you stop
  // reading. It is the same corner either way.
  const [stamp, setStamp] = useState("");
  const [clockMode, setClockMode] = useState(0);
  // Where a dragged window would land, so the drop is never a surprise.
  const [zone, setZone] = useState("");
  // The wallpaper's menu: where it was opened, or null.
  const [menu, setMenu] = useState(null);
  const [night, setNight] = useState(false);
  const [toast, setToast] = useState("");
  const [conf, setConf] = useState([]);
  const [bsod, setBsod] = useState(false);
  const [bubble, setBubble] = useState(false);
  const [bubbleRound, setBubbleRound] = useState(0);
  // Two overlays, not windows: the boss key and a screen saver cover the desk.
  const [boss, setBoss] = useState(false);
  const [saver, setSaver] = useState(null);
  // The command palette is a layer over the desk, not a window: it owns no
  // taskbar entry and closes back to wherever the visitor was.
  const [palette, setPalette] = useState(false);
  const router = useRouter();
  // The bin's entries: a closed window (undoable by reopening it) and a run the
  // ceiling or the visitor stopped (undoable by landing back on the tool). A
  // task's work is not kept — the engine's buffers are gone — but the place it
  // happened is one click away.
  const [bin, setBin] = useState([]);
  const z = useRef(10);
  const drag = useRef(null);
  const grow = useRef(null);
  const ac = useRef(null);
  const wall = useRef(null);
  const winRefs = useRef({});
  const winsRef = useRef([]);
  // The window the shell last put away, so the shortcut that hides a window can
  // also bring one back when there is nothing left on screen to hide.
  const lastMin = useRef(null);
  const pendingFocus = useRef(null);
  const lastTrigger = useRef(null);
  const startRef = useRef(null);
  const menuRef = useRef(null);
  const firstChime = useRef(true);

  // Keyboard focus lives on the window frame, so screen readers announce the dialog
  // before the user tabs into its controls.
  useEffect(() => { winsRef.current = wins; }, [wins]);
  useEffect(() => {
    const id = pendingFocus.current;
    if (!id) return;
    pendingFocus.current = null;
    const el = winRefs.current[id];
    if (el) el.focus({ preventScroll: true });
  }, [wins]);

  // Restore before the welcome note decides whether to appear.
  useEffect(() => {
    const saved = loadLayout();
    if (!saved) return;
    z.current = saved.length;
    setWins(saved);
    try { sessionStorage.setItem("welcomed", "1"); } catch {}
  }, []);

  // Write the layout back on every change, after the drag or focus churn settles.
  useEffect(() => {
    if (phase !== "ready") return;
    const t = setTimeout(() => {
      writeStoredJson(LAYOUT_KEY, {
        wins: wins
          .filter((w) => w.id !== "welcome")
          .sort((a, b) => a.z - b.z)
          .map(({ id, x, y, max, snap, hid }) => ({ id, x, y, max, snap, hid })),
      }, isDesktopLayout);
    }, 250);
    return () => clearTimeout(t);
  }, [phase, wins]);

  // The wallpaper and the CRT layer are display choices, so they survive a
  // reload the same way the window layout does. God mode is a cheat, and a
  // cheat that persists stops being a joke, so it is session-only.
  useEffect(() => {
    try {
      const stored = localStorage.getItem("shycodelix.wallpaper");
      if (WALLPAPERS.includes(stored)) setWallpaper(stored);
      // Nobody has chosen yet: the glass shell opens on aurora, the 8-bit one
      // on the hills it shipped with. A choice, once made, beats both.
      else if (localStorage.getItem(SHELL_KEY) !== "classic") setWallpaper("aurora");
      const crtStored = localStorage.getItem("shycodelix.crt");
      if (CRTS.includes(crtStored)) setCrt(crtStored);
      const typeStored = localStorage.getItem("shycodelix.type");
      if (TYPE_SIZES.includes(typeStored)) setTypeSize(typeStored);
      const swayStored = localStorage.getItem("shycodelix.sway");
      if (SWAYS.includes(swayStored)) setSway(swayStored);
      // The mute survives a reload like the wallpaper does: an OS that forgot
      // it was muted would chime at whoever opens it.
      if (localStorage.getItem("shycodelix.sound") === "on") setSound(true);
      const shellStored = localStorage.getItem(SHELL_KEY);
      if (SHELLS.includes(shellStored)) setShell(shellStored);
      const motionStored = localStorage.getItem(MOTION_SCALE_KEY);
      if (MOTION_SCALES.includes(motionStored)) setMotionScale(motionStored);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("shycodelix.wallpaper", wallpaper);
      localStorage.setItem("shycodelix.crt", crt);
      localStorage.setItem("shycodelix.type", typeSize);
      localStorage.setItem("shycodelix.sway", sway);
      localStorage.setItem("shycodelix.sound", sound ? "on" : "off");
      localStorage.setItem(SHELL_KEY, shell);
      localStorage.setItem(MOTION_SCALE_KEY, motionScale);
    } catch {}
  }, [wallpaper, crt, typeSize, sway, sound, shell, motionScale]);

  // The motion scale stamps the document root, so the editorial sheet's
  // `--motion-factor` follows the desk's choice on every route. Auto resolves
  // from what this device reports; a reduced-motion answer still wins in CSS.
  useEffect(() => {
    const root = document.documentElement;
    if (motionScale === "auto") {
      const nav = typeof navigator !== "undefined" ? navigator : {};
      const mobile = /Mobi|Android|iPhone|iPad/i.test(nav.userAgent || "");
      const scale = autoMotionScale({
        cores: Number(nav.hardwareConcurrency) || 4,
        memoryGb: Number(nav.deviceMemory) || 4,
        mobile,
        refresh: 60,
      });
      root.setAttribute("data-motion-scale", scale);
    } else {
      root.setAttribute("data-motion-scale", motionScale);
    }
    return () => root.removeAttribute("data-motion-scale");
  }, [motionScale]);

  const beep = useCallback((f = 520) => {
    if (!sound) return;
    try {
      ac.current = ac.current || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.current.createOscillator(), g = ac.current.createGain();
      o.type = "square"; o.frequency.value = f; g.gain.value = 0.03;
      o.connect(g); g.connect(ac.current.destination); o.start(); o.stop(ac.current.currentTime + 0.06);
    } catch {}
  }, [sound]);

  const chime = useCallback(() => {
    try {
      ac.current = ac.current || new (window.AudioContext || window.webkitAudioContext)();
      [523, 659, 784].forEach((f, i) => {
        const o = ac.current.createOscillator(), g = ac.current.createGain();
        o.type = "square"; o.frequency.value = f; g.gain.value = 0.025;
        o.connect(g); g.connect(ac.current.destination);
        const t = ac.current.currentTime + i * 0.11;
        o.start(t); o.stop(t + 0.11);
      });
    } catch {}
  }, []);

  const patch = useCallback((id, o) => setWins((ws) => ws.map((w) => (w.id === id ? { ...w, ...o } : w))), []);

  // Desktop windows already focus on mount for every open path, so keep that.
  // The welcome note is the only pop-up that should not snatch focus from a
  // mouse click; keyboard visitors still get it landed on so the first-run
  // greeting is reachable. The "Skip" button on the boot screen is a button,
  // so it keeps its own focus when clicked.
  const open = useCallback((id, handoff = null) => {
    setStartOpen(false); setTrayOpen(false); beep(660);
    const def = DEFS[id];
    if (!def) return;
    // Some of the windows are themselves a secret, so opening one records it.
    unlockWindow(id);
    const from = document.activeElement;
    if (from && from !== document.body && !from.closest(".win")) lastTrigger.current = from;
    // Focus the window once it mounts, whether it was opened by mouse or keyboard.
    if (id !== "welcome") pendingFocus.current = id;
    setWins((ws) => {
      const zi = ++z.current;
      if (ws.some((w) => w.id === id)) return ws.map((w) => (w.id === id ? { ...w, handoff, hid: false, min: false, out: false, z: zi } : w));
      const vw = window.innerWidth, vh = window.innerHeight;
      const ww = Math.min(def.w, vw - 16);
      const n = ws.length % 6;
      const base = vw > 900 ? 240 : 8;
      const x = Math.max(8, Math.min(base + n * 34, vw - ww - 8));
      const y = Math.max(44, Math.min(52 + n * 26, vh - 220));
      return [...ws, { id, handoff, z: zi, hid: false, min: false, out: false, max: false, snap: null, x, y }];
    });
  }, [beep]);

  // The command surface: every window the desk knows, then the routes that are
  // scenes rather than windows. `DEFS` is the source of truth; this adds grouping
  // and destinations, not a second registry of windows to keep in step.
  const paletteItems = useMemo(() => {
    const items = [];
    const add = (id, group, hint) => {
      const def = DEFS[id];
      if (!def) return;
      items.push({ key: id, group, label: def.title, hint, run: () => open(id) });
    };
    for (const id of ["tools", "games", "memes", "photos"]) add(id, "Folder", "folder");
    for (const id of AVANTE_IDS) add(id, "Avante scene", "engine");
    for (const id of GAME_IDS) add(id, "Game", "window");
    for (const id of TOOL_IDS) add(id, "Tool", "window");
    for (const id of ICON_IDS) add(id, "Window", "window");
    for (const id of START_ONLY) add(id, "System", "window");
    items.push({ key: "scene-room", group: "District", label: "AVANTE_OPEN_WORLD.EXE · on the desktop", hint: "/os/desktop", run: () => router.push("/os/desktop") });
    items.push({ key: "scene-reader", group: "Site", label: "Reader mode", hint: "/", run: () => router.push("/") });
    items.push({ key: "scene-avante", group: "Avante", label: "Avante Engine case study", hint: "/work/avante", run: () => router.push("/work/avante/") });
    // An id can appear in more than one list; the palette should show it once.
    const seen = new Set();
    return items.filter((item) => {
      if (seen.has(item.key)) return false;
      seen.add(item.key);
      return true;
    });
  }, [open, router]);

  // A link into the folder is a request, and it wins over the layout that was
  // saved: `?win=tools&tool=raster` opens TOOLS/ on that panel. A link can also
  // name any window the desk has — the walked room's props and a shared
  // address land on the same place: `?win=specs` is PC_SPECS.SYS. The two
  // windows that are states rather than places stay out of it. It sits after
  // `open` on purpose: a hook that names a `const` declared later in this body
  // reads it in its temporal dead zone, and the desk never rendered at all.
  useEffect(() => {
    // A visit from the room's monitor carries `?from=room`, so the desk can offer
    // the door back to the room it was booted from rather than a dead end.
    if (new URLSearchParams(window.location.search).get("from") === "room") setFromRoom(true);
    const panel = panelFrom(window.location.search);
    if (panel) {
      open("tools", { panel, token: 0 });
      return;
    }
    const win = modernWindowId(new URLSearchParams(window.location.search).get("win"));
    // The error window stays out of links, except as the boundary's fixture:
    // `?win=error&fault=1` is how a check opens a window that throws.
    const faulting = new URLSearchParams(window.location.search).get("fault") === "1";
    if (win && DEFS[win] && win !== "welcome" && win !== "bin" && (win !== "error" || faulting)) open(win);
  }, [open]);

  const close = useCallback((id) => {
    beep(330);
    // A close is the one thing a visitor can undo, so it is the one thing the
    // bin keeps: the bin itself is not collected, or it would eat the bin.
    setBin((list) => (id === "bin" || list.some((entry) => entry.kind === "win" && entry.id === id) ? list : [...list, { kind: "win", id }]));
    patch(id, { out: true });
    setTimeout(() => {
      setWins((ws) => ws.filter((w) => w.id !== id));
      // Hand focus to whatever is still on screen instead of dropping it on <body>.
      const next = winsRef.current.filter((w) => w.id !== id && !w.hid).sort((a, b) => b.z - a.z)[0];
      if (next) pendingFocus.current = next.id;
      else if (lastTrigger.current && lastTrigger.current.isConnected) { lastTrigger.current.focus({ preventScroll: true }); lastTrigger.current = null; }
    }, 140);
  }, [beep, patch]);

  const focus = useCallback((id) => patch(id, { z: ++z.current }), [patch]);


  // Bring a window forward and put the keyboard on it (taskbar, Alt+Tab, Alt+number).
  const activate = useCallback((id) => {
    const el = winRefs.current[id];
    if (el) el.focus({ preventScroll: true });
    else pendingFocus.current = id;
    focus(id);
  }, [focus]);

  // Alt+Tab cycles: demote the current top window so repeated presses keep going.
  const cycle = useCallback((dir = 1) => {
    const list = winsRef.current.filter((w) => !w.hid && !w.out).sort((a, b) => b.z - a.z);
    if (!list.length) return;
    const [top, ...rest] = list;
    if (!rest.length) { activate(top.id); return; }
    const next = dir > 0 ? rest[0] : rest[rest.length - 1];
    const low = Math.min(...list.map((w) => w.z)) - 1;
    const zi = ++z.current;
    beep(560);
    setWins((ws) => ws.map((w) => (w.id === top.id ? { ...w, z: low } : w.id === next.id ? { ...w, z: zi } : w)));
    pendingFocus.current = next.id;
  }, [activate, beep]);

  // Arrow keys on the title bar nudge the window; Shift takes bigger steps.
  const nudge = useCallback((id, dx, dy) => {
    setWins((ws) => ws.map((w) => {
      if (w.id !== id) return w;
      const el = winRefs.current[id];
      const ww = el ? el.offsetWidth : 320;
      const maxX = Math.max(0, window.innerWidth - Math.min(ww, 160));
      const maxY = Math.max(0, window.innerHeight - 160);
      return {
        ...w,
        max: false,
        snap: null,
        x: Math.max(0, Math.min(maxX, w.x + dx)),
        y: Math.max(0, Math.min(maxY, w.y + dy)),
      };
    }));
  }, []);

  const say = useCallback((m) => {
    setToast(m);
    clearTimeout(say.t);
    say.t = setTimeout(() => setToast(""), 3000);
  }, []);

  // The desk persists its layout and its display choices; a reset forgets both
  // and starts the desk from scratch, keeping scores and secrets. It lives below
  // `say` for the same reason `emptyBin` does: a dependency array is read where
  // it is written, and `say` does not exist above this line.
  const resetSession = useCallback(() => {
    resetDesktopSession();
    setWins([]);
    say("Desktop session reset. The saved layout is gone; your files are not.");
  }, [say]);

  // The one destructive button on the desk: emptied is emptied, which is what
  // makes restoring the windows worth having first. It lives below `say`,
  // because a dependency array is read where it is written, and `say` is not
  // visible above this line.
  const emptyBin = useCallback(() => {
    setBin([]);
    say("Bin emptied. The thumbnails escaped after all.");
    beep(220);
  }, [say, beep]);

  // Restoring is the same thing as opening it again: the window was closed a
  // moment ago, and the bin should not be a second window manager. A stopped
  // run reopens the tool the run belonged to, on the panel that owns the op.
  // It lives below `say`, because a dependency array is read where it is
  // written, and `say` is not visible above this line.
  const restore = useCallback((entry) => {
    setBin((list) => list.filter((item) => item !== entry));
    if (entry?.kind === "task") {
      open("tools", { panel: entry.panel ?? OP_PANEL[entry.op] ?? null, token: 0 });
      say("The stopped run is not kept; the tool is back open.");
      return;
    }
    open(entry?.id ?? entry);
  }, [open, say]);

  // A run the ceiling or the visitor stopped is the one thing that had no
  // undo: it lands in the bin as an entry that reopens the tool it ran in.
  useEffect(() => {
    const stopped = (event) => {
      const op = event.detail?.op;
      if (!op) return;
      // The panel is remembered with the run: "Reopen the tool" that lands on
      // the folder instead of the panel is a restore the visitor has to redo by
      // hand. `panel` travels through `restore`. `ms` travels with it too: a
      // stopped run that says how long it ran is the answer to the only
      // question a visitor has about a thing they cancelled.
      setBin((list) => [...list, { kind: "task", op, at: Date.now(), ms: Number(event.detail?.ms) || 0, panel: OP_PANEL[op] || null }]);
      say("A stopped run is in the Recycle Bin.");
    };
    window.addEventListener("shy:task-stopped", stopped);
    window.addEventListener("shy:task-timeout", stopped);
    return () => {
      window.removeEventListener("shy:task-stopped", stopped);
      window.removeEventListener("shy:task-timeout", stopped);
    };
  }, [say]);

  const party = useCallback(() => {
    const cols = ["#FF7A1A", "#CFE0F7", "#D9CFF7", "#D2AE37"];
    setConf(Array.from({ length: 48 }, () => ({ l: Math.random() * 100, d: Math.random(), c: cols[Math.floor(Math.random() * 4)] })));
    setGod(true);
    unlock("god");
    // The code turns the shell rainbow; the window explains what else exists,
    // because a cheat nobody can name again is a cheat used once.
    open("godmode");
    say("GOD MODE / 8-BIT OVERDRIVE. +30 lives. Cheat code accepted.");
    setTimeout(() => setConf([]), 3800);
  }, [open, say]);

  // A game clearing a level is its own moment: one pixel banner and confetti,
  // without the rainbow border that belongs to the Konami code. The games call
  // it, so the celebration is theirs rather than the desktop's.
  const celebrate = useCallback((label) => {
    const cols = ["#FF7A1A", "#FFD76A", "#39D353", "#7FD1FF"];
    setCleared(label);
    setConf(Array.from({ length: 36 }, () => ({ l: Math.random() * 100, d: Math.random(), c: cols[Math.floor(Math.random() * 4)] })));
    clearTimeout(celebrate.t);
    celebrate.t = setTimeout(() => {
      setCleared("");
      setConf([]);
    }, 2600);
  }, []);

  // F9, and a saver from SCREEN_SAVER.SYS: both are overlays rather than
  // windows, so they take the desk instead of opening on it.
  const startBoss = useCallback(() => {
    setStartOpen(false);
    setTrayOpen(false);
    setBoss(true);
    unlock("boss");
    beep(320);
  }, [beep]);

  const startSaver = useCallback((mode) => {
    if (!SAVERS.some(([id]) => id === mode)) return;
    setSaver(mode);
    unlock("saver");
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let skip = false;
    try { skip = sessionStorage.getItem("shycodelix.skipboot") === "1"; } catch {}
    setPhase(reduce || skip ? "ready" : "boot");
  }, []);

  const finishBoot = useCallback(() => {
    setPhase("ready");
    // The startup chime is part of the boot, and the sound switch is the mute.
    if (sound) chime();
  }, [sound, chime]);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }));
      setStamp(now.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }));
      setNight(now.getHours() < 6 || now.getHours() >= 19);
    };
    tick();
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    // The mute is remembered, so a reload with sound on must not chime twice:
    // the boot chime is the one that plays on the way in.
    if (firstChime.current) {
      firstChime.current = false;
      return;
    }
    if (sound) chime();
  }, [sound, chime]);

  // One welcome note per session, so the desktop isn't a blank wallpaper for a first-timer.
  useEffect(() => {
    if (phase !== "ready") return;
    let seen = false;
    try { seen = !!sessionStorage.getItem("welcomed"); } catch {}
    if (seen) return;
    try { sessionStorage.setItem("welcomed", "1"); } catch {}
    open("welcome");
  }, [phase, open]);

  useEffect(() => {
    const seq = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
    let i = 0;
    const h = (e) => {
      const k = e.key.toLowerCase();
      i = k === seq[i] ? i + 1 : k === seq[0] ? 1 : 0;
      if (i === seq.length) { i = 0; party(); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [party]);

  // Esc closes the window that has focus (or the top one), Alt+Tab cycles the stack,
  // Alt+1…9 jumps straight to the nth window.
  // Ctrl+Alt+Del still does what it did in 2001. The button (or any of Esc,
  // Enter, Space) reboots through the real boot sequence rather than hiding the
  // screen, so the easter egg costs nothing when it fires.
  const restart = useCallback(() => {
    setBsod(false);
    setStartOpen(false);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let skip = false;
    try { skip = sessionStorage.getItem("shycodelix.skipboot") === "1"; } catch {}
    setPhase(reduce || skip ? "ready" : "boot");
  }, []);

  useEffect(() => {
    const h = (e) => {
      if (bsod) {
        if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          restart();
        }
        return;
      }
      // The boss key, from anywhere on the desk, including a full-screen game.
      if (e.key === "F9") {
        e.preventDefault();
        if (!e.repeat) startBoss();
        return;
      }
      // The desktop menu closes on Esc, like every menu on this desk.
      if (menu) {
        if (e.key === "Escape") {
          e.preventDefault();
          setMenu(null);
        }
        return;
      }
      const target = e.target;
      const editing = target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable='true']");
      if (e.ctrlKey && e.altKey && !e.metaKey && (e.key === "Delete" || e.key === "Backspace" || e.key.toLowerCase() === "b")) {
        e.preventDefault();
        beep(180);
        setBsod(true);
        return;
      }
      if (e.key === "F1" && !editing) {
        e.preventDefault();
        open("clippy");
        return;
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "escape") {
        e.preventDefault();
        open("tasks");
        return;
      }
      // Cmd/Ctrl+K, from anywhere including inside an input. It toggles, so the
      // same chord that opened the palette closes it, and Escape is still the
      // one a visitor reaches for first.
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((value) => !value);
        return;
      }
      if (e.key === "Escape") {
        if (startOpen) { setStartOpen(false); return; }
        if (trayOpen) { setTrayOpen(false); return; }
        const focused = document.activeElement && document.activeElement.closest(".win");
        const winId = focused ? focused.getAttribute("data-win") : null;
        if (winId) { e.preventDefault(); close(winId); return; }
        const top = winsRef.current.filter((w) => !w.hid && !w.out).sort((a, b) => b.z - a.z)[0];
        if (top) { e.preventDefault(); close(top.id); }
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key === "Tab") {
        e.preventDefault();
        cycle(e.shiftKey ? -1 : 1);
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && /^[1-9]$/.test(e.key)) {
        const list = winsRef.current.filter((w) => !w.hid && !w.out);
        const chosen = list[Number(e.key) - 1];
        if (!chosen) return;
        e.preventDefault();
        beep(600);
        activate(chosen.id);
      }
      // Cmd/Ctrl+M minimises the focused window, the chord the modern shell's
      // visitors already have in their fingers. It deliberately stops there:
      // Cmd/Ctrl+W closes the browser's tab and Cmd/Ctrl+Q quits the browser on
      // macOS, and a shell that steals either is a shell that loses a visitor's
      // work. Closing stays on Ctrl+F4, which no browser claims.
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && !editing && e.key.toLowerCase() === "m") {
        const focused = document.activeElement && document.activeElement.closest(".win");
        const winId = focused ? focused.getAttribute("data-win") : null;
        const top = winsRef.current.filter((w) => !w.hid && !w.out).sort((a, b) => b.z - a.z)[0];
        const id = winId || top?.id;
        if (!id) {
          // Nothing is on screen, so the press is the undo: the window this
          // shortcut last put away comes back instead of doing nothing.
          const back = lastMin.current;
          if (back && winsRef.current.some((w) => w.id === back)) {
            e.preventDefault();
            beep(523);
            patch(back, { hid: false, min: false, out: false });
            activate(back);
          }
          return;
        }
        e.preventDefault();
        beep(392);
        lastMin.current = id;
        setWins((list) => list.map((w) => (w.id === id ? { ...w, min: true } : w)));
        setTimeout(() => setWins((list) => list.map((w) => (w.id === id ? { ...w, hid: true, min: false } : w))), 120);
        return;
      }
      // Ctrl+F4 closes the focused window, the way it closed an MDI child. It is
      // Ctrl+F4 and not Ctrl+W because every browser keeps Ctrl+W for its own
      // tab: a shortcut the browser eats is not a shortcut the shell has.
      if (e.ctrlKey && !e.altKey && e.key === "F4") {
        const focused = document.activeElement && document.activeElement.closest(".win");
        const winId = focused ? focused.getAttribute("data-win") : null;
        if (!winId) return;
        e.preventDefault();
        close(winId);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [activate, beep, bsod, close, cycle, menu, open, patch, restart, startBoss, startOpen, trayOpen]);

  // The Start menu is a menu, so the keyboard enters it and comes back to the button.
  const wasStartOpen = useRef(false);
  useEffect(() => {
    const was = wasStartOpen.current;
    wasStartOpen.current = startOpen;
    if (startOpen) {
      const first = menuRef.current && menuRef.current.querySelector("button, a");
      if (first) first.focus({ preventScroll: true });
    } else if (was) {
      const a = document.activeElement;
      if (!a || a === document.body || !a.isConnected) {
        if (startRef.current) startRef.current.focus({ preventScroll: true });
      }
    }
  }, [startOpen]);

  // Windows Update never lets go.
  useEffect(() => {
    if (phase !== "ready") return;
    const t = setTimeout(() => setBubble(true), bubbleRound === 0 ? 45000 : 120000);
    return () => clearTimeout(t);
  }, [phase, bubbleRound]);

  function startDrag(e, w) {
    if (e.target.closest("button") || window.innerWidth < 700 || w.max) return;
    drag.current = { id: w.id, dx: e.clientX - w.x, dy: e.clientY - w.y };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (w.snap) patch(w.id, { snap: null });
  }

  function moveDrag(e) {
    const d = drag.current;
    if (!d) return;
    const maxY = Math.max(0, window.innerHeight - 120);
    patch(d.id, {
      x: Math.max(-40, Math.min(window.innerWidth - 80, e.clientX - d.dx)),
      y: Math.max(0, Math.min(maxY, e.clientY - d.dy)),
    });
    // The same rule the drop uses, read while dragging: a window that snaps
    // says where it will land before it lands there. Corners are quarters —
    // half the desk across, half of it down — and they win over the edges
    // they sit in, the way Aero Snap read them.
    const vw = window.innerWidth, vh = window.innerHeight;
    const L = e.clientX <= 20, R = e.clientX >= vw - 20;
    const T = e.clientY <= 6, B = e.clientY >= vh - 20;
    const next = (T && L) ? "q-tl" : (T && R) ? "q-tr" : (B && L) ? "q-bl" : (B && R) ? "q-br"
      : T ? "max" : L ? "l" : R ? "r" : "";
    setZone((current) => (current === next ? current : next));
  }

  function endDrag(e) {
    const d = drag.current;
    drag.current = null;
    setZone("");
    if (!d) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const L = e.clientX <= 20, R = e.clientX >= vw - 20;
    const T = e.clientY <= 6, B = e.clientY >= vh - 20;
    if (T && L) { patch(d.id, { snap: "qtl", max: false }); return; }
    if (T && R) { patch(d.id, { snap: "qtr", max: false }); return; }
    if (B && L) { patch(d.id, { snap: "qbl", max: false }); return; }
    if (B && R) { patch(d.id, { snap: "qbr", max: false }); return; }
    if (e.clientY <= 4) { patch(d.id, { max: true, snap: null }); return; }
    if (e.clientX <= 16) { patch(d.id, { snap: "l", max: false }); return; }
    if (e.clientX >= window.innerWidth - 16) { patch(d.id, { snap: "r", max: false }); return; }
    patch(d.id, { snap: null });
  }

  // A window can be grown, never narrowed: every body in here was designed at
  // its own width, and a window dragged smaller than that is a layout that
  // falls apart rather than a window that resizes. The grip grows both ways —
  // right for width, down for height — and a body with a set height scrolls
  // inside it instead of overflowing the frame.
  function startGrow(e, w) {
    if (window.innerWidth < 700) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const el = winRefs.current[w.id];
    grow.current = {
      id: w.id,
      fromX: e.clientX,
      fromY: e.clientY,
      startW: (w.size && w.size.w) || DEFS[w.id].w,
      startH: (w.size && w.size.h) || (el ? el.offsetHeight : 0),
    };
  }

  function moveGrow(e) {
    const g = grow.current;
    if (!g) return;
    const base = DEFS[g.id].w;
    const width = Math.max(base, Math.min(window.innerWidth - 40, g.startW + (e.clientX - g.fromX)));
    const height = Math.max(200, Math.min(window.innerHeight - 80, Math.round(g.startH + (e.clientY - g.fromY))));
    patch(g.id, { size: { w: Math.round(width), h: height } });
  }

  function endGrow() {
    grow.current = null;
  }

  // The keyboard half of the same grip: a window that can be grown by dragging
  // can be grown with the keyboard, or the grip is a pointer-only control.
  // + and − widen; Shift+ and Shift− heighten.
  function widen(w, delta) {
    const base = DEFS[w.id].w;
    const current = (w.size && w.size.w) || base;
    const width = Math.max(base, Math.min(window.innerWidth - 40, current + delta));
    patch(w.id, { size: { w: Math.round(width), h: w.size && w.size.h ? w.size.h : undefined } });
  }

  function heighten(w, delta) {
    const el = winRefs.current[w.id];
    const current = (w.size && w.size.h) || (el ? el.offsetHeight : 320);
    const height = Math.max(200, Math.min(window.innerHeight - 80, Math.round(current + delta)));
    patch(w.id, { size: { w: (w.size && w.size.w) || DEFS[w.id].w, h: height } });
  }

  // A pointer fires far more often than a screen paints, and every call here
  // writes a transform on a full-screen layer. The last event wins and the next
  // frame does the writing, so a fast drag costs one style write per frame
  // instead of one per event.
  const swayFrame = useRef(0);
  const swayPoint = useRef({ x: 0, y: 0 });

  function parallax(e) {
    if (!wall.current) return;
    // The tray's setting scales how far the wallpaper leans: full is what the
    // desk has always done, some is a step down, and off resets the wall so a
    // switched-off sway does not leave the last lean in place.
    const depth = sway === "off" ? 0 : sway === "subtle" ? 0.4 : 1;
    if (!depth) {
      if (swayFrame.current) {
        cancelAnimationFrame(swayFrame.current);
        swayFrame.current = 0;
      }
      wall.current.style.transform = "";
      return;
    }
    swayPoint.current = { x: e.clientX, y: e.clientY };
    if (swayFrame.current) return;
    swayFrame.current = requestAnimationFrame(() => {
      swayFrame.current = 0;
      if (!wall.current) return;
      const { x, y } = swayPoint.current;
      const nx = (x / window.innerWidth - 0.5) * -16 * depth;
      const ny = (y / window.innerHeight - 0.5) * -10 * depth;
      wall.current.style.transform = `translate3d(${nx}px, ${ny}px, 0)`;
    });
  }

  // A frame queued when the desk unmounts must not paint into a dead wall.
  useEffect(() => () => {
    if (swayFrame.current) cancelAnimationFrame(swayFrame.current);
  }, []);

  // The window on top, so the desktop buddy can react to what was just opened.
  const topWin = wins.filter((w) => !w.hid && !w.out).sort((a, b) => b.z - a.z)[0]?.id || "";
  // The memory meter is the one honest readout on this desk: it is the windows
  // that are open, not a number invented to look busy. The CPU reading is the
  // same rule with one more real input — whether something busy is on top.
  const openCount = wins.filter((w) => !w.out && !w.hid).length;
  const ram = Math.min(97, 34 + openCount * 6);
  const busyTop = ["snake", "breakout", "tetris", "mines", "term"].includes(topWin);
  const cpu = Math.min(99, 5 + openCount * 4 + jit + (busyTop ? 21 : 0));
  const ctx = {
    open, close, say, party, celebrate, beep, wins, sound,
    boss: startBoss, saver: startSaver, bins: bin, restore, emptyBin, titles: TITLES,
    // System Settings reads and writes the same state the tray does.
    shell, setShell, wallpaper, setWallpaper, crt, setCrt, sway, setSway,
    typeSize, setTypeSize, motionScale, setMotionScale, setSound, resetSession,
  };

  // Esc from anywhere inside a window closes it; this keeps that true while focus is in the frame.
  const frameKeys = (e, w) => {
    if (e.key === "Escape") { e.stopPropagation(); close(w.id); return; }
    const step = e.shiftKey ? 64 : 16;
    if (e.key === "+" || e.key === "=") { e.preventDefault(); if (e.shiftKey) heighten(w, 32); else widen(w, 32); }
    else if (e.key === "-" || e.key === "_") { e.preventDefault(); if (e.shiftKey) heighten(w, -32); else widen(w, -32); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); nudge(w.id, -step, 0); }
    else if (e.key === "ArrowRight") { e.preventDefault(); nudge(w.id, step, 0); }
    else if (e.key === "ArrowUp") { e.preventDefault(); nudge(w.id, 0, -step); }
    else if (e.key === "ArrowDown") { e.preventDefault(); nudge(w.id, 0, step); }
  };

  return (
    <div
      id="content"
      data-skip-target
      tabIndex={-1}
      className={`desk ${entering ? "entering" : ""}`}
      data-pixel="8bit"
      data-shell={shell}
      data-crt={crt}
      data-sway={sway}
      data-px-type={typeSize}
      data-god={god ? "on" : "off"}
      data-lenis-prevent
      onPointerMove={parallax}
      onClick={(e) => {
        if (!e.target.closest(".start,.startbtn")) setStartOpen(false);
        if (!e.target.closest(".tray")) setTrayOpen(false);
        if (!e.target.closest(".desk-menu")) setMenu(null);
      }}
      onContextMenu={(e) => {
        // XP's whole personality was on the right mouse button, and the desk had
        // nothing there. It opens on the wallpaper, not on a window: a window
        // keeps the menu its own controls already have.
        if (!e.target.closest(".wall")) return;
        e.preventDefault();
        setMenu({
          x: Math.min(e.clientX, Math.max(8, window.innerWidth - 200)),
          y: Math.min(e.clientY, Math.max(8, window.innerHeight - 210)),
        });
      }}
      onDoubleClick={(e) => {
        // Double-clicking the wallpaper minimises every window, the gesture XP
        // had before "Show desktop" was a corner. Nothing is closed, so the
        // taskbar is the way back, exactly as it was.
        if (!e.target.closest(".wall")) return;
        setWins((ws) => ws.map((w) => (w.out ? w : { ...w, hid: true })));
        say("Show desktop. Every window is on the taskbar.");
      }}
      ref={deskRef}
    >
      <Wallpaper night={night} variant={wallpaper} innerRef={wall} />
      {zone && <div className="snap-zone" data-zone={zone} aria-hidden="true" />}
      {menu && (
        <div className="desk-menu" role="menu" aria-label="Desktop menu" style={{ left: menu.x, top: menu.y }}>
          <button type="button" role="menuitem" onClick={() => { setMenu(null); setTrayOpen(true); }}>Display</button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(null);
              setWallpaper((current) => WALLPAPERS[(WALLPAPERS.indexOf(current) + 1) % WALLPAPERS.length]);
            }}
          >
            Change wallpaper
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenu(null);
              setWins((ws) => ws.map((w) => (w.out ? w : { ...w, hid: true })));
              say("Show desktop. The wallpaper is the only window now.");
            }}
          >
            Show desktop
          </button>
          <button type="button" role="menuitem" onClick={() => { setMenu(null); open("calendar"); }}>Calendar</button>
          <button type="button" role="menuitem" onClick={() => { setMenu(null); open("settings"); }}>System Settings…</button>
          <button type="button" role="menuitem" onClick={() => { setMenu(null); resetSession(); }}>Reset desktop session</button>
          <button type="button" role="menuitem" onClick={() => setMenu(null)}>Cancel</button>
        </div>
      )}
      <h1 className="sr-only">shycodelix — streamer, editor and content creator</h1>

      {[[8, 5, 90, 0], [22, 3, 130, -40], [40, 6, 160, -90], [62, 4, 110, -20], [76, 3, 140, -60]].map(([t, s, d, dl], i) => (
        <div key={i} className="cloud" style={{ top: `${t}%`, animationDuration: `${d}s`, animationDelay: `${dl}s` }}><Sprite art={cloud} size={s * 26} /></div>
      ))}

      <header className="topbar">
        <span className="brand"><Wordmark /> OS</span>
        <span className="topbar-links">
          <Link href="/links">Links</Link>
          <Link href="/os/desktop">Desktop</Link>
          <Link href="/">Reader mode &rarr;</Link>
        </span>
      </header>

      {fromRoom && (
        <Link className="room-back" href="/os/desktop/">← Back to the desk</Link>
      )}

      <div className="icons">
        {ICON_IDS.map((id) => (
          // A hand over the icon asks for the window's chunk before the click,
          // so the click is a window rather than a spinner.
          <button key={id} type="button" className="ico" onClick={() => open(id)} {...preloadHandlers(id)}>
            <Sprite art={spriteFor(DEFS[id].icon)} size={42} /><span>{DEFS[id].title}</span>
          </button>
        ))}
        <a className="ico" href="/resume.pdf" {...ext}><Sprite art={icons.pdf} size={42} /><span>resume_FINAL_v3.pdf</span></a>
        <a className="ico" href={MAIL_WORK}><Sprite art={icons.mail} size={42} /><span>Hire me</span></a>
      </div>

      {wins.map((w) => {
        // A saved layout is filtered on read, but a definition can still be
        // missing for one frame after a hot reload; skip rather than throw.
        const d = DEFS[w.id];
        if (!d) return null;
        const Body = d.body;
        return (
          <div
            key={w.id}
            className={`win ${w.id === "avante" ? "avante" : ""} ${w.id === "term" ? "termwin" : ""} ${w.max ? "max" : ""} ${w.snap === "l" ? "snap-l" : ""} ${w.snap === "r" ? "snap-r" : ""} ${w.snap === "qtl" ? "snap-qtl" : ""} ${w.snap === "qtr" ? "snap-qtr" : ""} ${w.snap === "qbl" ? "snap-qbl" : ""} ${w.snap === "qbr" ? "snap-qbr" : ""} ${w.size && w.size.h ? "sized" : ""} ${w.hid ? "hid" : ""} ${w.min ? "min" : ""} ${w.out ? "out" : ""}`}
            style={{ left: w.x, top: w.y, width: (w.size && w.size.w) || d.w, height: w.size && w.size.h ? w.size.h : undefined, zIndex: w.z }}
            onPointerDown={() => focus(w.id)}
            role="dialog"
            aria-modal="false"
            aria-label={d.title}
            data-win={w.id}
            tabIndex={-1}
            ref={(el) => { if (el) winRefs.current[w.id] = el; else delete winRefs.current[w.id]; }}
          >
            <div
              className="wbar"
              tabIndex={0}
              role="group"
              aria-label={`${d.title} window — arrow keys move it, Esc closes it`}
              title="Double-click to maximise · Arrows move · Shift+Arrows jump · + and − resize · Shift with them heightens · Esc closes · Alt+Tab switches"
              onKeyDown={(e) => frameKeys(e, w)}
              onDoubleClick={(e) => {
                // Every desktop since 1995 maximised a window on a title-bar
                // double-click. The window buttons keep their own clicks.
                if (e.target.closest("button")) return;
                beep(440);
                patch(w.id, { max: !w.max, snap: null });
              }}
              onPointerDown={(e) => startDrag(e, w)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={() => (drag.current = null)}
            >
              <Sprite art={spriteFor(d.icon)} size={16} /><span>{d.title}</span>
              <div className="wbtns">
                <button type="button" aria-label="Minimize" onClick={() => { beep(392); patch(w.id, { min: true }); setTimeout(() => patch(w.id, { hid: true, min: false }), 120); }}>_</button>
                <button type="button" aria-label="Maximize" onClick={() => { beep(440); patch(w.id, { max: !w.max, snap: null }); }}>&#9633;</button>
                <button type="button" className="x" aria-label="Close" onClick={() => close(w.id)}>&times;</button>
              </div>
            </div>
            <div className="wbody" data-lenis-prevent>
              <WindowBoundary
                  key={w.id}
                  title={d.title}
                  onResetSession={resetSession}
                  onReload={() => {
                    // The fault fixture asks for itself in the address; reloading
                    // the app takes that request back out of it.
                    const url = new URL(window.location.href);
                    if (!url.searchParams.has("fault")) return;
                    url.searchParams.delete("fault");
                    window.history.replaceState(null, "", url);
                  }}
                >
                {Body ? <Body {...ctx} handoff={w.handoff} /> : <BodyFor id={w.id} {...ctx} handoff={w.handoff} />}
              </WindowBoundary>
            </div>
            {/* Growing only: the grip is on the right edge because that is the
                edge that cannot break a body designed at this width. */}
            <span
              className="win-grow"
              aria-hidden="true"
              title="Drag right to widen the window"
              onPointerDown={(e) => startGrow(e, w)}
              onPointerMove={moveGrow}
              onPointerUp={endGrow}
              onPointerCancel={endGrow}
            />
          </div>
        );
      })}

      {startOpen && (() => {
        // The menu is searchable, the way a machine with a hundred programs is:
        // type, see the list narrow, Enter opens the first match.
        const q = startQuery.trim().toLowerCase();
        const ids = [...ICON_IDS, ...START_ONLY];
        const shown = q ? ids.filter((id) => DEFS[id].title.toLowerCase().includes(q)) : ids;
        return (
        <div
          className="start ui-sheet"
          role="menu"
          ref={menuRef}
          onKeyDown={(e) => {
            // Typeahead: a menu that opens on a click and only walks with the
            // arrows is half a menu. One letter jumps to the first entry that
            // starts with it, the way every menu since 1995 did — but the
            // search field is typing, not typeahead.
            if (e.target instanceof HTMLInputElement) return;
            if (e.key.length !== 1 || e.metaKey || e.ctrlKey || e.altKey) return;
            const items = [...e.currentTarget.querySelectorAll("button, a")];
            const hit = items.find((item) => item.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()));
            if (!hit) return;
            e.preventDefault();
            hit.focus();
          }}
        >
          <input
            className="start-search"
            type="search"
            placeholder="Search the programs…"
            aria-label="Search the Start menu"
            value={startQuery}
            onChange={(e) => setStartQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const first = shown[0];
                if (first) open(first);
              }
              if (e.key === "Escape") {
                e.stopPropagation();
                setStartQuery("");
              }
            }}
          />
          {shown.length ? shown.map((id) => (
            <button key={id} type="button" onClick={() => open(id)}><Sprite art={spriteFor(DEFS[id].icon)} size={18} />{DEFS[id].title}</button>
          )) : <p className="start-empty">No program named that.</p>}
          <p className="lab">Avante Esports</p>
          {avante.links.map((l) => <a key={l.href} href={l.href} {...ext}>{l.label}</a>)}
          <p className="lab">Elsewhere</p>
          <Link href="/links">Links page</Link>
          <Link href="/">Reader mode</Link>
          <button type="button" onClick={() => open("error")}>Shut Down&hellip;</button>
          {/* The shortcuts exist, and the menu is where a visitor looks for
              them: they used to be spread across aria-labels and titles. */}
          <p className="start-keys">
            Esc closes · Alt+Tab switches · Alt+1–9 jumps · F1 Clippy · F9 look busy
          </p>
        </div>
        );
      })()}

      {bubble && (
        <div className="bubble" role="status">
          <b>Your aim is out of date</b>
          <p>Windows found newer drivers for your crosshair. Installing them will not help, but the notification will keep coming back.</p>
          <div className="row2">
            <button type="button" className="btn primary" onClick={() => { setBubble(false); setBubbleRound((r) => r + 1); say("Update deferred. See you in two minutes."); }}>Later</button>
            <button type="button" className="btn" onClick={() => { setBubble(false); setBubbleRound((r) => r + 1); open("setup"); }}>Remind me later</button>
          </div>
        </div>
      )}

      <footer className="task">
        <button
          type="button"
          className="startbtn ui-press"
          ref={startRef}
          aria-expanded={startOpen}
          aria-haspopup="menu"
          onClick={() => { setStartOpen((v) => !v); setStartQuery(""); beep(440); }}
        >
          Start
        </button>
        <div className="tabs">
          {wins.map((w) => {
            const title = `${DEFS[w.id].title}${w.id === "tools" ? ENGINE_TAG[engine] || "" : ""}`;
            return (
              <button
                key={w.id}
                type="button"
                className="ui-press ui-lift"
                aria-current={!w.hid ? "true" : undefined}
                aria-label={w.hid ? `Show ${title}` : `${title} — press to minimise`}
                onClick={() => (w.hid ? (patch(w.id, { hid: false, min: false }), activate(w.id)) : patch(w.id, { hid: true }))}
                onAuxClick={(e) => {
                  // Middle-click closes a tab in a browser; the taskbar is the
                  // one part of this desk that imitates one.
                  if (e.button !== 1) return;
                  e.preventDefault();
                  close(w.id);
                }}
              >
                {title}
              </button>
            );
          })}
        </div>
        <div className="tray" data-open={trayOpen ? "true" : "false"}>
          {/* Six controls and a clock do not fit a thumb-width bar, so below
              700px the settings fold behind this one button. The clock never
              folds: the time is the point of a tray. */}
          <button
            type="button"
            className="tray-toggle"
            aria-expanded={trayOpen}
            aria-controls="tray-panel"
            onClick={() => { setTrayOpen((v) => !v); beep(460); }}
          >
            Display
          </button>
          <div className="tray-panel" id="tray-panel">
            <a className="mail" href={MAIL_WORK}>Hire me</a>
            {/* The cyclers below are shortcuts; this is the map. It opens the
                one window that lists every choice instead of rotating them. */}
            <button
              type="button"
              className="tray-settings"
              onClick={() => { setTrayOpen(false); open("settings"); beep(560); }}
              title="Every desktop setting in one window"
            >
              Settings
            </button>
            {/* RAM follows the windows that are open, because that is the one
                thing a machine's memory meter is honest about. CPU is the same
                rule with the busy program on top folded in. */}
            <span className="tray-ram" title="Windows open, roughly">{ram}% RAM</span>
            <span className="tray-cpu" title="Open windows plus whatever busy program is on top, roughly">{cpu}% CPU</span>
            <button type="button" onClick={() => { setSound((v) => !v); if (!sound) say("Sound on. Sorry in advance."); }} aria-pressed={sound}>{sound ? "Sound on" : "Sound off"}</button>
            <button
              type="button"
              onClick={() => {
                setTypeSize((current) => TYPE_SIZES[(TYPE_SIZES.indexOf(current) + 1) % TYPE_SIZES.length]);
                beep(520);
              }}
              aria-pressed={typeSize !== "md"}
              title="OS text size: medium, large, small"
            >
              {TYPE_LABEL[typeSize]}
            </button>
            <button
              type="button"
              onClick={() => {
                setCrt((current) => CRTS[(CRTS.indexOf(current) + 1) % CRTS.length]);
                beep(420);
              }}
              aria-pressed={crt !== "off"}
              title="Scanlines: soft, hard, off"
            >
              {CRT_LABEL[crt]}
            </button>
            <button
              type="button"
              onClick={() => {
                setSway((current) => SWAYS[(SWAYS.indexOf(current) + 1) % SWAYS.length]);
                beep(480);
              }}
              aria-pressed={sway !== "full"}
              title="The wallpaper's lean with the pointer: none, some, full"
            >
              {SWAY_LABEL[sway]}
            </button>
            <button
              type="button"
              onClick={() => {
                setWallpaper((current) => WALLPAPERS[(WALLPAPERS.indexOf(current) + 1) % WALLPAPERS.length]);
                beep(600);
              }}
              title="Change the wallpaper"
            >
              {WALLPAPER_LABEL[wallpaper]}
            </button>
            <button
              type="button"
              onClick={() => {
                // The label changes under the pointer, so the change is also
                // said: the desk's toast is its live region, and a visitor on
                // a keyboard hears which shell they are now on.
                const next = SHELLS[(SHELLS.indexOf(shell) + 1) % SHELLS.length];
                setShell(next);
                beep(500);
                say(next === "glass" ? "Chrome: glass. The modern shell." : "Chrome: 8-bit. The desk as it shipped.");
              }}
              aria-pressed={shell !== "classic"}
              title="Desktop chrome: the modern glass shell, or the 8-bit one it replaced"
            >
              {SHELL_LABEL[shell]}
            </button>
          </div>
          <button
            type="button"
            className="clock"
            title={clockMode === 0 ? "Press for the date" : "Press again for the calendar"}
            onClick={() => {
              // The clock has three readings in a row: time, date, calendar.
              if (clockMode === 1) {
                setClockMode(0);
                beep(600);
                open("calendar");
                return;
              }
              setClockMode(1);
              beep(520);
            }}
          >
            {clockMode === 0 ? time : stamp}
          </button>
        </div>
      </footer>

      <CommandPalette
        open={palette}
        label="Desktop"
        entries={paletteItems}
        onClose={() => setPalette(false)}
        onPick={(entry) => {
          beep(720);
          entry.run();
        }}
      />

      <PixelCursor />
      {/* Minimised, the chat window leaves a door to itself in the corner the
          taskbar keeps clear: the answer train does not stop because a window
          was tidied away. */}
      {wins.some((w) => w.id === "freemilk" && (w.hid || w.min)) && (
        <button
          type="button"
          className="fmk-corner"
          onClick={() => open("freemilk")}
          title="Bring FREEMILK_AI.EXE back"
          {...preloadHandlers("freemilk")}
        >
          <Sprite art={icons.chip} size={20} />
          <span>FREEMILK_AI.EXE</span>
          <em>in the corner</em>
        </button>
      )}
      <ShyBot active={topWin} god={god} />
      {cleared && <div className="px-cleared" role="status">{cleared}</div>}
      {god && (
        <button type="button" className="px-badge" onClick={() => setGod(false)} title="Turn god mode off">
          ★ GOD MODE · 8-BIT OVERDRIVE
        </button>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
      {conf.map((c, i) => <i key={i} className="conf" style={{ left: `${c.l}%`, animationDelay: `${c.d}s`, background: c.c }} />)}
      {bsod && <Bsod onRestart={restart} />}
      {boss && <BossKey onClose={() => setBoss(false)} />}
      {saver && <Screensaver mode={saver} onExit={() => setSaver(null)} />}
      {/* The boot is a splash, so its own failure skips it instead of replacing
          the desk with the route's error page. */}
      <BootBoundary
        onSkip={finishBoot}
        onFailed={() => say("The startup screen was skipped this time, not booted.")}
      >
        {phase === "boot" && <Boot onDone={finishBoot} />}
      </BootBoundary>
      <div className="crt" aria-hidden="true" />
    </div>
  );
}

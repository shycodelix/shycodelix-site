"use client";
import PixelImg from "../PixelImg";
import Sprite from "../Sprite";
import CopyButton from "../CopyButton";
import { SAVERS } from "../savers";
import { formatElapsed } from "../../lib/engine-log";
import { fine } from "../../app/sprites";
import {
  profile,
  achievements,
  experience,
  gear,
  sensitivity,
  sensitivityNote,
  valorant,
  avante,
  schedule,
} from "../../app/data";

/* ---------------------------------------------------------------------------
   The desk's written windows.

   These bodies are text and buttons — no canvas, no engine, no game loop. They
   used to live in `components/Desktop.js`, which meant every visit to
   /os/desktop downloaded the CV copy, the setup tables and the README before a
   single icon was clicked. They are one module now, and the desktop asks for it
   with `dynamic()` the first time a window opens, so the desk boots lighter and
   a visitor who only presses the boss key never pays for the copy at all.

   The one thing they cannot import is `DEFS` (it lives in the desktop and names
   this module's loader), so the titles the bin and Task Manager print arrive as
   a `titles` map through the same props the other windows get.
   --------------------------------------------------------------------------- */

const ext = { target: "_blank", rel: "noreferrer" };
const L = (group) => profile.links.filter((link) => link.group === group);
const mail = `mailto:${profile.email}`;
const MAIL_WORK = `mailto:${profile.email}?subject=Let%27s%20work%20together`;

function Rows({ rows }) {
  return (
    <dl className="rows">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function LinksBody({ open }) {
  return (
    <div className="stack">
      <p className="flag">Open to work — <a href={MAIL_WORK}>email me</a></p>
      <a className="btn primary" href={mail}>Email me</a>
      <p className="lab">Live on all four, at the same time</p>
      <div className="row2 stream">{L("stream").map((l) => <a key={l.href} className="btn" href={l.href} {...ext}>{l.label}</a>)}</div>
      <p className="lab">Follow</p>
      <div className="row2">{L("social").map((l) => <a key={l.href} className="btn" href={l.href} {...ext}>{l.label}</a>)}</div>
      <p className="lab">Keep the lights on</p>
      {L("support").map((l) => (
        <a key={l.href} className="btn tip" href={l.href} {...ext}>
          <b>{l.label}</b>
          <small>One-off tips, no account needed. It funds the next edit.</small>
        </a>
      ))}
      <div className="chips">{L("other").map((l) => <a key={l.href} href={l.href} {...ext}>{l.label}</a>)}</div>
      <p className="lab">Verified profiles</p>
      <div className="chips">{L("verified").map((l) => <a key={l.href} href={l.href} {...ext}>{l.label}</a>)}</div>
      <p className="lab">My startup</p>
      <button type="button" className="btn gold" onClick={() => open("avante")}>Avante Esports</button>
      <a className="note" href="/links">Open the links page &rarr;</a>
    </div>
  );
}

function AboutBody() {
  return (
    <div className="about">
      <div className="about-img"><PixelImg src="/photos/main.jpg" alt="Portrait of shycodelix" ar={0.8} /></div>
      <div>
        <p>Hi, I&rsquo;m <b>shycodelix</b>. I stream on four platforms, cut the clips afterwards, and build the overlays and the org that pay for the hardware. Nine years of day jobs in between, mostly leading customer-facing teams.</p>
        <p className="chips"><span>{profile.status}</span><span>{profile.country}</span><span>{avante.role}, Avante Esports</span></p>
        <p className="note">Hover the photo to un-pixelate me. Psst: the Konami code works here, <b>cmd.exe</b> is a real terminal with a model behind it, <b>notepad</b> actually saves, and Ctrl+Alt+Del is still Ctrl+Alt+Del.</p>
      </div>
    </div>
  );
}

function WorkBody({ open }) {
  return (
    <div className="stack">
      <ul className="plain">
        {experience.map((j) => (
          <li key={j.org + j.period}>
            <b>{j.role}</b> · {j.org}
            <small>{j.period} · {j.type} · {j.place}</small>
            <p>{j.desc}</p>
          </li>
        ))}
      </ul>
      {/* The practical side of the desktop is one folder away from the work. */}
      <button type="button" className="btn" onClick={() => open("tools")}>Open TOOLS/ &rarr;</button>
    </div>
  );
}

function WinsBody() {
  return (
    <ul className="plain">
      {achievements.map((a) => (
        <li key={a.event} className="win-row">
          <span className="place pixel">{a.place}</span>
          <div><a href={a.href} {...ext}>{a.event}</a><small>{a.team} · {a.note} · {a.date}</small></div>
        </li>
      ))}
    </ul>
  );
}

function ClipsBody() {
  const pick = (n) => profile.links.find((l) => l.label === n);
  return (
    <div className="stack">
      <p>Clips and shorts live on Instagram. If it&rsquo;s laggy, it was the lag.</p>
      <a className="btn primary" href={pick("Instagram").href} {...ext}>Watch on Instagram</a>
      <div className="row2">{["TikTok", "YouTube", "Twitch", "Kick"].map((n) => <a key={n} className="btn" href={pick(n).href} {...ext}>{n}</a>)}</div>
    </div>
  );
}

function SetupBody() {
  return (
    <div className="stack">
      {Object.entries(gear).map(([t, rows]) => <div key={t}><p className="lab" role="heading" aria-level={3}>{t}</p><Rows rows={rows} /></div>)}
      <div>
        <p className="lab" role="heading" aria-level={3}>Sensitivity</p><Rows rows={sensitivity} />
        <p className="note">{sensitivityNote.text} <a href={sensitivityNote.href} {...ext}>{sensitivityNote.label}</a>.</p>
      </div>
      <div><p className="lab" role="heading" aria-level={3}>Valorant mouse</p><Rows rows={valorant.mouse} /></div>
      <details><summary className="lab">More Valorant settings</summary>
        <p className="lab" role="heading" aria-level={3}>Crosshair</p><Rows rows={valorant.crosshair} />
        <code className="code">{valorant.crosshairCode}</code><CopyButton text={valorant.crosshairCode} />
        <p className="lab" role="heading" aria-level={3}>Keybinds</p><Rows rows={valorant.keybinds} />
        <p className="lab" role="heading" aria-level={3}>Minimap</p><Rows rows={valorant.map} />
      </details>
    </div>
  );
}

function ScheduleBody() {
  if (!schedule.length) {
    return (
      <div className="stack">
        <div className="finebox">
          <Sprite art={fine} size={128} />
          <p className="pixel">This is fine.</p>
        </div>
        <p className="note">No stream schedule posted. I&rsquo;m still deciding, which is a schedule of sorts. Follow on Twitch or TikTok and you&rsquo;ll catch the next one live.</p>
        <div className="row2">{L("stream").map((l) => <a key={l.href} className="btn" href={l.href} {...ext}>{l.label}</a>)}</div>
      </div>
    );
  }
  return <Rows rows={schedule.map((s) => [`${s.day} ${s.time}`, s.game])} />;
}

function BinBody({ bins = [], restore, emptyBin, titles = {} }) {
  return (
    <div className="stack">
      <p>Contents:</p>
      {bins.length ? (
        <ul className="plain">
          {bins.map((entry) => (
            entry.kind === "task" ? (
              <li key={`task-${entry.op}-${entry.at}`}>
                <b>A stopped run · {entry.op}{formatElapsed(entry.ms) ? ` · stopped after ${formatElapsed(entry.ms)}` : ""}</b>
                <button type="button" className="btn" onClick={() => restore(entry)}>Reopen the tool</button>
              </li>
            ) : (
              <li key={entry.id}>
                <b>{titles[entry.id] || entry.id}</b>
                <button type="button" className="btn" onClick={() => restore(entry)}>Restore</button>
              </li>
            )
          ))}
        </ul>
      ) : (
        <p className="note">Empty. Close a window and it lands here, where a mistake can be undone.</p>
      )}
      <ul className="plain">
        <li>1 skill issue</li>
        <li>3 ranked losses</li>
        <li>47 rejected thumbnails</li>
        <li>0 regrets</li>
      </ul>
      <button type="button" className="btn" onClick={() => emptyBin()}>Empty Recycle Bin</button>
      <p className="note">Emptying really empties it: the windows above are gone for good, so restore first.</p>
    </div>
  );
}

function DriveBody({ say }) {
  return (
    <div className="drive">
      <p className="lab">Local Disk (C:) — 98% full</p>
      <div className="bar"><i style={{ width: "98%" }} /></div>
      <ul className="plain">
        <li>screenshots of my own crosshair<small>4.2 GB</small></li>
        <li>thumbnails I swear I&apos;ll use<small>2.8 GB</small></li>
        <li>VOD review clips I never watched<small>9.1 GB</small></li>
        <li>folders named final / final2 / actually_final<small>600 MB</small></li>
      </ul>
      <button type="button" className="btn" onClick={() => say("Disk Cleanup cancelled. Those thumbnails are load-bearing.")}>Disk Cleanup</button>
    </div>
  );
}

function DontBody({ close }) {
  return (
    <div className="stack">
      <p className="pixel px-note">I told you.</p>
      <p className="note">Nothing in here. That was the entire joke. You are now part of it.</p>
      <button type="button" className="btn primary" onClick={close}>Fine</button>
    </div>
  );
}

function WelcomeBody({ open, close }) {
  return (
    <div className="stack">
      <p className="greet">Welcome to shycodelix OS.</p>
      <p>
        This is the streaming half of the site: the overlay pack I run every show on, the model I talk
        through, the clips that come out the other end, and the desk it all sits on. Everything on this
        desktop opens, including a real terminal.
      </p>
      <ul className="plain tight">
        <li>stream_kit.exe — the OBS scenes, chat box and PNGTuber model</li>
        <li>it_was_lag.mp4 — where the clips actually live</li>
        <li>Work.exe — the day-job history, quietly in the Start menu</li>
        <li>cmd.exe — type <b>help</b>, then <b>ask</b> it something</li>
        <li>GAMES/ — seven games, <b>WANGAN.EXE</b> the cabinet, every score kept here</li>
      </ul>
      <div className="row2">
        <button type="button" className="btn primary" onClick={() => { close(); open("kit"); }}>Open stream_kit.exe</button>
        <a className="btn" href="/">Reader mode</a>
      </div>
      <button type="button" className="btn" onClick={close}>Just looking around</button>
    </div>
  );
}

// The boundary's fixture: `?win=error&fault=1` opens this window already
// throwing, so a browser check can prove a program's fault stays inside its
// own frame — the desk and every other window outlive it. It throws once per
// page load, so "Reload this app" remounts a working window, the way a real
// transient fault behaves. Without the query this is the joke dialog.
function ErrorBody({ close }) {
  // The fixture is the query parameter, so it throws for as long as the address
  // asks it to. "Reload this app" drops the parameter from the address before it
  // remounts the body, which is what makes the fault one crash rather than a
  // window that can never open.
  if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("fault") === "1") {
    throw new Error("the error window threw, on purpose");
  }
  return <div className="stack"><p className="pixel px-note">Task failed successfully.</p><button type="button" className="btn primary" onClick={close}>OK</button></div>;
}

function ClippyBody({ close, say }) {
  return (
    <div className="stack">
      <p className="greet">It looks like you are building a portfolio.</p>
      <p>Would you like help turning a finished project into a case study?</p>
      <div className="row2">
        <button type="button" className="btn primary" onClick={() => { say("Clippy found the project notes. They were under final-final."); close("clippy"); }}>Show me</button>
        <button type="button" className="btn" onClick={() => close("clippy")}>Not now</button>
      </div>
    </div>
  );
}

function ReadmeBody({ close }) {
  return (
    <div className="stack">
      <p className="pixel px-note">README.TXT</p>
      <p>
        This is the file you were supposed to read first. The reader is the front
        door, the creator room is the work behind it, and this desktop is the
        eight-bit toy in between: pixel windows, synthesised sound and four games.
      </p>
      <ul className="plain tight">
        <li>every sound is synthesised in the browser — nothing is downloaded</li>
        <li>every score stays in this browser — nothing is uploaded</li>
        <li>nothing in here is real, including the hardware monitor</li>
      </ul>
      <button type="button" className="btn primary" onClick={close}>Fine, I read it</button>
    </div>
  );
}

// The four savers are overlays rather than windows: they take the whole screen.
function SaverBody({ saver }) {
  return (
    <div className="stack">
      <p>Four savers, one canvas, and any key or click wakes the machine.</p>
      <div className="saver-list">
        {SAVERS.map(([mode, label]) => (
          <button key={mode} type="button" className="btn" onClick={() => saver(mode)}>{label}</button>
        ))}
      </div>
      <p className="note">
        The whole viewport is the canvas. Nothing is downloaded, nothing runs
        outside this tab, and the pointer is hidden the way the real thing hid it.
      </p>
    </div>
  );
}

// The boss key covers the desk, so it is explained where it can be found.
function BusyBody({ boss, say }) {
  return (
    <div className="stack">
      <p className="pixel px-note">Quarterly forecast, FY26.</p>
      <p>One key and the desk is a spreadsheet nobody has ever read. The numbers are invented.</p>
      <button
        type="button"
        className="btn primary"
        onClick={() => { boss(); say("Look busy. Nobody asked what is in column C."); }}
      >
        Look busy (F9)
      </button>
      <p className="note">
        F9 again, Esc or Tab comes back. Every other key is swallowed while it
        is up, so a stray press never fires a shortcut behind it.
      </p>
    </div>
  );
}

function TaskManagerBody({ close, wins = [], titles = {} }) {
  const apps = wins.filter((w) => w.id !== "tasks" && !w.hid && !w.out);
  return (
    <div className="taskmgr">
      <p className="lab">Applications · {apps.length} running</p>
      {apps.length ? apps.map((w) => (
        <div className="taskmgr-row" key={w.id}>
          <b>{titles[w.id] || w.id}</b>
          <button type="button" className="btn" onClick={() => close(w.id)}>End task</button>
        </div>
      )) : <p className="note">No applications are running.</p>}
      <div className="taskmgr-row taskmgr-update">
        <span><b>Windows Update</b><small>Not responding · 3% CPU</small></span>
        <button type="button" className="btn" disabled>End task</button>
      </div>
      <p className="note">Ctrl+Shift+Esc opens Task Manager. Some processes are immortal.</p>
    </div>
  );
}

const BODIES = {
  links: LinksBody,
  about: AboutBody,
  work: WorkBody,
  wins: WinsBody,
  clips: ClipsBody,
  setup: SetupBody,
  schedule: ScheduleBody,
  bin: BinBody,
  drive: DriveBody,
  dont: DontBody,
  welcome: WelcomeBody,
  error: ErrorBody,
  clippy: ClippyBody,
  readme: ReadmeBody,
  saver: SaverBody,
  lookbusy: BusyBody,
  tasks: TaskManagerBody,
};

/**
 * The body of a written window, by id. The desktop renders this for the ids it
 * has no component for; an unknown id renders nothing rather than throwing,
 * because a saved layout from an older build may name a window that is gone.
 */
export default function BodyFor({ id, ...props }) {
  const Body = BODIES[id];
  if (!Body) return null;
  // The body's own close: a button that means "close this window" should not
  // have to know its id — and it used to be worse than an inconvenience, be-
  // cause a click event passed as the id matched no window and closed nothing,
  // which is how the welcome note stayed on the desk for the rest of the
  // session no matter how many times it was dismissed.
  const close = (closeId) => (typeof closeId === "string" ? props.close(closeId) : props.close(id));
  return <Body {...props} close={close} />;
}

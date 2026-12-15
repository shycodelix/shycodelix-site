"use client";
/* Which component draws which app. One map, so a window cannot point at an app
   the registry does not have and a new app cannot ship without a body. */

import { Browser, Code, Finder, Terminal, TextEdit } from "./Apps";
import { Activity, Aim, Calculator, Launchpad, OldAchievements, OldMines, Preview, Scenes, Settings, TrashApp } from "./Apps2";
import Library from "./Library";
import AvanteCapsules from "../AvanteCapsules";
import dynamic from "next/dynamic";

// three.js is 175 KiB: the room is fetched when its window opens, not with the
// dock.
const Room07 = dynamic(() => import("../room07/Room07"), {
  ssr: false,
  loading: () => <p className="app-loading">lighting the room</p>,
});

/* WANGAN is the site's own cabinet, written for the older desk and mounted here
   unchanged: it reads a keyboard only while its window is on top, which is what
   makes it safe to run beside the other windows. Its two optional props are the
   cabinet's own sounds and the desk has no speaker, so both are no-ops rather
   than the game being rewritten for this shell. */
const Wangan = dynamic(() => import("../Wangan"), {
  ssr: false,
  loading: () => <p className="app-loading">warming the cabinet</p>,
});
const WanganGame = () => <Wangan sound={() => {}} say={() => {}} />;

/* The creator room is a server-rendered page (it reads the archive from disk),
   and `/os/creator` is a desk now, so the window frames the room's own page
   instead of the desk route: a frame of the desk would be a desk inside a desk.
   One shell, one room. */
const CreatorRoom = () => (
  <iframe className="app-frame" src="/" title="Creator room" loading="lazy" />
);
/* The capsule panel is a static reference sheet, not a desk app with store
   state: it mounts framed, because the window shell already draws the frame
   the panel would otherwise carry itself. */
const Capsules = () => <AvanteCapsules framed />;

const BODIES = {
  library: Library,
  launchpad: Launchpad,
  finder: Finder,
  textedit: TextEdit,
  terminal: Terminal,
  code: Code,
  browser: Browser,
  preview: Preview,
  calculator: Calculator,
  activity: Activity,
  settings: Settings,
  aim: Aim,
  mines: OldMines,
  wangan: WanganGame,
  scenes: Scenes,
  achievements: OldAchievements,
  capsules: Capsules,
  trash: TrashApp,
  openworld: Room07,
  creator: CreatorRoom,
};

export default function AppBody({ appId, ctx, win }) {
  const Body = BODIES[appId];
  if (!Body) return <p className="app-error">No app called “{appId}” is installed on this desk.</p>;
  return <Body ctx={ctx} win={win} />;
}

export { BODIES };

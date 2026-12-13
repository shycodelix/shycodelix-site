"use client";
/* Which component draws which app. One map, so a window cannot point at an app
   the registry does not have and a new app cannot ship without a body. */

import { Browser, Code, Finder, Terminal, TextEdit } from "./Apps";
import { Activity, Aim, Calculator, Launchpad, OldAchievements, OldMines, Preview, Scenes, Settings, TrashApp } from "./Apps2";
import AvanteCapsules from "../AvanteCapsules";
import dynamic from "next/dynamic";

// three.js is 175 KiB: loading it with the dock would put it in the first route
// chunk. The room is fetched when the window opens, like the games.
const Room07 = dynamic(() => import("../room07/Room07"), {
  ssr: false,
  loading: () => <p className="app-loading">lighting the room</p>,
});

/* The capsule panel is a static reference sheet, not a desk app with store
   state: it mounts framed, because the window shell already draws the frame
   the panel would otherwise carry itself. */
const Capsules = () => <AvanteCapsules framed />;

const BODIES = {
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
  scenes: Scenes,
  achievements: OldAchievements,
  capsules: Capsules,
  trash: TrashApp,
  openworld: Room07,
};

export default function AppBody({ appId, ctx, win }) {
  const Body = BODIES[appId];
  if (!Body) return <p className="app-error">No app called “{appId}” is installed on this desk.</p>;
  return <Body ctx={ctx} win={win} />;
}

export { BODIES };

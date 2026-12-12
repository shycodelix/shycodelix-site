"use client";
/* Which component draws which app. One map, so a window cannot point at an app
   the registry does not have and a new app cannot ship without a body. */

import { Browser, Code, Finder, Terminal, TextEdit } from "./Apps";
import { Activity, Aim, Calculator, Launchpad, OldAchievements, OldMines, Preview, Scenes, Settings, TrashApp } from "./Apps2";
import AvanteCapsules from "../AvanteCapsules";
import OpenWorldExe from "./OpenWorldExe";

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
  openworld: OpenWorldExe,
};

export default function AppBody({ appId, ctx, win }) {
  const Body = BODIES[appId];
  if (!Body) return <p className="app-error">No app called “{appId}” is installed on this desk.</p>;
  if (appId === "openworld") return <Body ctx={ctx} />;
  return <Body ctx={ctx} win={win} />;
}

export { BODIES };

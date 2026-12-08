"use client";
/* Which component draws which app. One map, so a window cannot point at an app
   the registry does not have and a new app cannot ship without a body. */

import { Browser, Code, Finder, Terminal, TextEdit } from "./Apps";
import { Activity, Aim, Calculator, Launchpad, OldAchievements, OldMines, Preview, Scenes, Settings, TrashApp } from "./Apps2";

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
  trash: TrashApp,
};

export default function AppBody({ appId, ctx, win }) {
  const Body = BODIES[appId];
  if (!Body) return <p className="app-error">No app called “{appId}” is installed on this desk.</p>;
  return <Body ctx={ctx} win={win} />;
}

export { BODIES };

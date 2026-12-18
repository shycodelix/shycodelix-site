import { LIBRARY } from "../desktop/library.js";

// Only real games. Do not install the entire desktop or another penthouse.
export const STUDIO_GAMES = LIBRARY.filter((row)=>!row.world && row.id!=="clipfarm");
export function studioGame(id) {
  return STUDIO_GAMES.find((row)=>row.id===id)||null;
}

// Sort by the latest dated work documented for a case, not "Present" or deploy
// time. YYYY00 is a known year without a verified month. Undated work goes last.
const dates = {
  "glitch-agency": 202612, axa: 202611, "reels-shorts": 202611,
  "drippy-lab": 202610, avante: 202608, "red-bull-wings-cup": 202600,
  "shycodelix-site": 202600, clipfarm: 202600,
  "pubg-mobile": 202403, acadarena: 202306,
  abaddon: 202304, "vcl-ph": 202304, ti11: 202301,
  lionne: 202208, polaris: 202204,
};
export const newestWorkFirst = (a, b) => (dates[b] || 0) - (dates[a] || 0);

/* ---------------------------------------------------------------------------
   data/reels.js — the reels showcase.

   Two ways a reel lands here:

     1. Hand-pinned. Edit `instagramFeatured` below, or run
        `node scripts/fetch-reels.mjs --add "URL | Title | views"`, which writes
        data/reels.generated.json so a pin survives the next API sync.
     2. The Graph API sync. With INSTAGRAM_ACCESS_TOKEN in the environment,
        scripts/fetch-reels.mjs pulls the account's recent Reels and writes
        data/reels.generated.json, which `youTubeRail` and `instagramFeatured`
        are read beside. The token is read from env and never printed.
        (`app/creator.js` used to merge the two under the pinned slots; the
        reader is the home now, and the reels page is the surface that reads
        them, so the merge lives there.)

   One entry:

     {
       platform: "instagram" | "youtube",
       id:       the shortcode from instagram.com/reel/<id>, or the video id
                 from youtube.com/watch?v=<id>,
       title:    the caption or the upload's title,
       views:    the count as it should read on the badge, e.g. "12,400+ views",
       url:      the permalink (optional; built from id when absent),
       poster:   a file under public/ for a custom cover, e.g.
                 "/media/reels/my-cover.webp" (optional; without one the card
                 draws a typographic cover). The content gate verifies it.
     }

   `instagramFeatured` is display order: the first entry is the flagship slot.
   An empty array is a valid state — the section then leads with the rail.
   --------------------------------------------------------------------------- */

// The flagship slots (Instagram Reels, @shycodelix).
export const instagramFeatured = [];

// The cross-platform rail: YouTube Shorts.
export const youTubeRail = [
  {
    platform: "youtube",
    id: "EqicPYJzbYA",
    title: "don't let a crackhead hustle harder than you",
    views: "1,257+ views",
    url: "https://www.youtube.com/watch?v=EqicPYJzbYA",
  },
  {
    platform: "youtube",
    id: "vSyJ7xuBqM8",
    title: "when people call it genius but you're just winging it",
    views: "1,177+ views",
    url: "https://www.youtube.com/watch?v=vSyJ7xuBqM8",
  },
  {
    platform: "youtube",
    id: "QZZpX7yhZWo",
    title: "you think dora knew where the fk she was going?",
    views: "1,052+ views",
    url: "https://www.youtube.com/watch?v=QZZpX7yhZWo",
  },
  {
    platform: "youtube",
    id: "_TOuNSnRv4o",
    title: "the hidden emotional cost of putting everyone else first for years",
    views: "352+ views",
    url: "https://www.youtube.com/watch?v=_TOuNSnRv4o",
  },
];

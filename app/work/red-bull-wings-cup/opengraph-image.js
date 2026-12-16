import { readFileSync } from "node:fs";

export const alt =
  "Red Bull Wings Cup 2026 case study — University of Cebu qualifier, league operations and live production";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default async function Image() {
  try {
    return new Response(readFileSync("public/og/red-bull-wings-cup.png"), {
      headers: { "content-type": "image/png" },
    });
  } catch {
    try {
      const { getCloudflareContext } = await import("@opennextjs/cloudflare");
      const { env } = getCloudflareContext();
      const res = await env.ASSETS.fetch(new Request(new URL("/og/red-bull-wings-cup.png", "https://x")));
      return new Response(res.body, { headers: { "content-type": "image/png" } });
    } catch {
      return new Response(null, { status: 404 });
    }
  }
}

import { readFileSync } from "node:fs";

export const alt =
  "VCL Philippines case study — Abaddon Esports, operations director and head of socials, first place Split 2 Open Qualifier";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

export default async function Image() {
  try {
    return new Response(readFileSync("public/og/vcl-ph.png"), {
      headers: { "content-type": "image/png" },
    });
  } catch {
    try {
      const { getCloudflareContext } = await import("@opennextjs/cloudflare");
      const { env } = getCloudflareContext();
      const res = await env.ASSETS.fetch(new Request(new URL("/og/vcl-ph.png", "https://x")));
      return new Response(res.body, { headers: { "content-type": "image/png" } });
    } catch {
      return new Response(null, { status: 404 });
    }
  }
}

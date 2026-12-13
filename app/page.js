import fs from "node:fs";
import path from "node:path";
import "./live-home/home.css";
import "./live-home/skin.css";
import HomeMotion from "../components/HomeMotion";

// `/` is the captured live home, mounted whole. See scripts/import-live-home.mjs.
export const metadata = {
  title: "shycodelix — esports operations, production and content",
  alternates: { canonical: "/" },
  description:
    "I run esports teams and tournaments, produce the broadcast around them, and have spent nine years leading customer-facing teams.",
};

const html = fs.readFileSync(path.join(process.cwd(), "app/live-home/body.html"), "utf8");

export default function Home() {
  return (
    <>
      <HomeMotion />
      <div
        id="live-home"
      className="live-home __variable_ad3609 __variable_19eb74 __variable_a04f57 __variable_9f4c0c __variable_a72906"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </>
  );
}

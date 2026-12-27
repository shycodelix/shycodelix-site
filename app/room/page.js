import { WORLD_TITLE } from "../../lib/penthouse/identity";
import { redirect } from "next/navigation";

export const metadata = {
  title: `Room 03 · ${WORLD_TITLE}`,
  alternates: { canonical: "/penthouse" },
  robots: { index: false, follow: true },
};

export default function RoomRedirect() {
  redirect("/penthouse/?room=studio");
}

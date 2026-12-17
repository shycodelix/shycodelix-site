import { redirect } from "next/navigation";

export const metadata = {
  title: "Room 07 · s&box",
  alternates: { canonical: "/penthouse" },
  robots: { index: false, follow: true },
};

export default function RoomRedirect() {
  redirect("/penthouse/?room=studio");
}

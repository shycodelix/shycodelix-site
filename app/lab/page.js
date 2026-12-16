import { redirect } from "next/navigation";

/* `/lab` is not a page any more. The lab is the desktop, so this route is a
   door, not a screen: no landing page, no section, one hop. */
export const metadata = {
  title: "Lab — shycodelix OS",
  alternates: { canonical: "/play" },
  robots: { index: false, follow: true },
};

export default function LabRedirect() {
  redirect("/play?app=lab");
}

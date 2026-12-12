import { redirect } from "next/navigation";

/* lab opens the desktop only — never a page of its own. */
export default function Lab() {
  redirect("/os/desktop");
}

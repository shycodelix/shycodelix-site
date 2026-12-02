import Desktop from "../../../components/Desktop";
import "../../pixel-os.css";

export const metadata = {
  title: "Desktop",
  description:
    "shycodelix OS: an 8-bit desktop with pixel windows, a working terminal, Minesweeper, Snake, brick breaker and a chiptune player.",
  alternates: { canonical: "/os/desktop" },
};

export default function OldDesktop() {
  return <Desktop />;
}

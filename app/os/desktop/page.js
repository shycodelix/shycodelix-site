import Desktop from "../../../components/Desktop";
import "../../pixel-os.css";

export const metadata = {
  title: "Desktop",
  description:
    "shycodelix OS: an 8-bit desktop with pixel windows, a working terminal, Minesweeper, Snake, brick breaker and a chiptune player.",
  alternates: { canonical: "/os/desktop" },
  openGraph: {
    title: "Desktop — shycodelix OS",
    description: "shycodelix OS: an 8-bit desktop with pixel windows, a working terminal, Minesweeper, Snake, brick breaker and a chiptune player.",
    url: "/os/desktop",
    siteName: "shycodelix",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Desktop — shycodelix OS",
    description: "shycodelix OS: an 8-bit desktop with pixel windows, a working terminal, Minesweeper, Snake, brick breaker and a chiptune player.",
  },
};

export default function OldDesktop() {
  return <Desktop />;
}

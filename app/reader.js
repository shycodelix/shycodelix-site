import ReaderView from "../components/ReaderView";
import { Button } from "../components/ShyUI";

/* The reader renders every section its numbering promises (check:content reads
   components/ReaderView.js for these ids). */
export const READER_SECTION_IDS = ["work", "skills", "career", "verified", "experience", "about", "avante", "setup", "lab", "contact"];

export default function Reader() {
  return (
    <>
      <Button href="/os/desktop" tone="quiet" className="rd-desktop-door">
        Desktop
      </Button>
      <ReaderView />
    </>
  );
}

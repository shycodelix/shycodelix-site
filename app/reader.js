import ReaderView from "../components/ReaderView";

/* The reader renders every section its numbering promises (check:content reads
   components/ReaderView.js for these ids). */
export const READER_SECTION_IDS = ["work", "skills", "career", "verified", "experience", "about", "avante", "setup", "lab", "contact"];

export default function Reader() {
  return <ReaderView />;
}

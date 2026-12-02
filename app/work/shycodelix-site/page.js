import CaseStudy from "../CaseStudy";

const title = "shycodelix — the portfolio is the case study";
const description =
  "This site in two voices: an editorial reader and an 8-bit desktop on one token layer, with the export, the contrast and the motion contract checked on every push.";
const path = "/work/shycodelix-site";

export const metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title: `${title} — case study`, description, url: path, siteName: "shycodelix", type: "article", locale: "en_PH" },
};

export default function Page() {
  return <CaseStudy slug="shycodelix-site" />;
}

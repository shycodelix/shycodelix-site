import { Suspense } from "react";
import Cartridge from "../../../components/penthouse/Cartridge";
import { SITE_URL } from "../../../lib/site/canonical";
import "../../creator-room.css";
import "../../pixel-os.css";
import "../../desktop.css";

const path="/play/cartridge";
const title="Studio PC cartridge";
const description="A playable Shy game on the Kanda Afterlight studio PC.";

export const metadata = {
  title,description,robots:{index:false,follow:false},
  alternates:{canonical:path},
  openGraph:{title,description,url:path,type:"website",images:[{url:"/og/os-desktop.png",width:1200,height:630,alt:"Shy desktop games"}]},
};
const trail={
  "@context":"https://schema.org",
  "@type":"BreadcrumbList",
  itemListElement:[
    {"@type":"ListItem",position:1,name:"Home",item:SITE_URL+"/"},
    {"@type":"ListItem",position:2,name:"Play",item:SITE_URL+"/play"},
    {"@type":"ListItem",position:3,name:title,item:SITE_URL+path},
  ],
};

export default function CartridgePage() {
  return <main id="content" data-skip-target tabIndex={-1} style={{minHeight:"100dvh",background:"#171923",color:"#fff2de"}}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(trail)}} />
    <Suspense fallback={<p role="status">Loading game…</p>}><Cartridge /></Suspense>
  </main>;
}

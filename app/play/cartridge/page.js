import { Suspense } from "react";
import Cartridge from "../../../components/penthouse/Cartridge";
import "../../creator-room.css";
import "../../pixel-os.css";
import "../../desktop.css";

export const metadata = { title:"Studio PC cartridge",robots:{index:false,follow:false} };
export default function CartridgePage() {
  return <Suspense fallback={<p role="status">Loading game…</p>}><Cartridge /></Suspense>;
}

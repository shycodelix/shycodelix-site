"use client";
import { ReactLenis } from "lenis/react";
import LenisGsap from "./LenisGsap";
import { READER_MOTION } from "./readerMotion";

export default function SmoothScroll({ children }) {
  return (
    <ReactLenis root options={{ ...READER_MOTION.lenis, autoRaf: false }}>
      <LenisGsap />
      {children}
    </ReactLenis>
  );
}

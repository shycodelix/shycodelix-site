"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { READER_MOTION } from "./readerMotion";
import { dampOf, readerRoot } from "./readerDamp";

export default function ReaderHeroMotion() {
  const ref = useRef(null);

  useEffect(() => {
    const marker = ref.current;
    const hero = marker?.closest(".rd-hero-sequence");
    if (!hero) return;

    gsap.registerPlugin(ScrollTrigger);
    const scene = hero.querySelector(".rd-hero-sticky");
    const collage = scene?.querySelector(".rd-hero-collage");
    const graphic = scene?.querySelector(".rd-hero-graphic");
    if (!scene || !collage) return;

    let onPointerMove;
    let onPointerLeave;
    const motion = READER_MOTION.hero;

    // The reader's own field switch (ReaderTheme) quiets the hero the same way
    // it quiets the canvas: one choice, both grounds. The ScrollTrigger below
    // invalidates on refresh, which ReaderMotionConfig fires when the switch
    // changes, so these values are re-read instead of staying at their first
    // measurement.
    const root = readerRoot();
    const damp = () => dampOf(root);

    const ctx = gsap.context(() => {
      const plates = gsap.utils.toArray(".rd-hero-plate", scene);
      const routes = graphic ? gsap.utils.toArray("[data-route]", graphic) : [];
      const nodes = graphic ? gsap.utils.toArray("[data-node]", graphic) : [];
      const pointerEase = { duration: motion.pointer.duration, ease: motion.pointer.ease };
      const tiltX = gsap.quickTo(collage, "rotationX", pointerEase);
      const tiltY = gsap.quickTo(collage, "rotationY", pointerEase);

      onPointerMove = (event) => {
        if (event.pointerType !== "mouse") return;
        const bounds = scene.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        tiltX(-y * motion.pointer.tiltX * damp());
        tiltY(x * motion.pointer.tiltY * damp());
      };
      onPointerLeave = () => {
        tiltX(0);
        tiltY(0);
      };
      gsap.set(collage, { transformPerspective: motion.pointer.perspective, transformStyle: "preserve-3d" });

      // The entrance reveals the photograph inside each frame, not the frame.
      // The scrubbed timeline below already writes y, rotation, scale and
      // opacity on the frames themselves; running a second tween over the same
      // properties started a fight on the first frame, and the `clearProps` that
      // ended the entrance then wiped the scrub's inline values mid-scroll.
      const shots = plates.map((plate) => plate.querySelector("img")).filter(Boolean);
      if (shots.length) {
        gsap.from(shots, {
          opacity: 0,
          scale: motion.entrance.imageScale,
          duration: motion.entrance.duration,
          ease: motion.entrance.ease,
          stagger: motion.entrance.stagger,
          transformOrigin: "50% 50%",
          clearProps: "opacity,scale",
        });
      }
      if (routes.length) {
        gsap.fromTo(routes, { strokeDashoffset: 1 }, {
          strokeDashoffset: 0,
          ...motion.route,
        });
      }
      if (nodes.length) {
        gsap.fromTo(nodes, { scale: motion.node.scale, autoAlpha: 0 }, {
          scale: 1,
          autoAlpha: motion.node.alpha,
          duration: motion.node.duration,
          stagger: motion.node.stagger,
          delay: motion.node.delay,
          ease: motion.node.ease,
        });
      }

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: hero,
          start: motion.scroll.start,
          end: motion.scroll.end,
          scrub: motion.scroll.scrub,
          invalidateOnRefresh: true,
        },
      });

      timeline
        .to(plates, {
          x: (i) => (i % 2 ? 1 : -1) * (motion.scroll.plateX + i * motion.scroll.plateXStep) * damp(),
          y: (i) => (i % 2 ? -1 : 1) * (motion.scroll.plateY + i * motion.scroll.plateYStep) * damp(),
          rotation: (i) => (i % 2 ? 1 : -1) * motion.scroll.rotation * damp(),
          scale: 1 + (motion.scroll.scale - 1) * damp(),
          opacity: motion.scroll.plateOpacity,
          ease: "none",
          stagger: motion.scroll.plateStagger,
        }, 0)
        .to(".rd-hero-copy", { y: motion.scroll.copyY * damp(), opacity: motion.scroll.copyOpacity, scale: 1 - (1 - motion.scroll.copyScale) * damp(), ease: "none" }, 0)
        .to(".rd-hero-bar", { y: motion.scroll.barY * damp(), opacity: motion.scroll.barOpacity, ease: "none" }, 0);
      if (graphic) timeline.to(graphic, { y: motion.scroll.graphicY * damp(), scale: 1 + (motion.scroll.graphicScale - 1) * damp(), opacity: motion.scroll.graphicOpacity, ease: "none" }, 0);
    }, scene);

    scene.addEventListener("pointermove", onPointerMove, { passive: true });
    scene.addEventListener("pointerleave", onPointerLeave, { passive: true });
    return () => {
      scene.removeEventListener("pointermove", onPointerMove);
      scene.removeEventListener("pointerleave", onPointerLeave);
      gsap.killTweensOf(collage);
      ctx.revert();
    };
  }, []);

  return <span ref={ref} className="rd-motion-anchor" aria-hidden="true" />;
}

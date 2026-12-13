"use client";
/* Five motion parts for the captured home, after yanxinzhang.com.

   1. reading-type: every heading is split into lines, then words, that rise in
      order; the delay follows the line's character count, not a fixed step.
   2. scroll type: each heading's filled width tracks its scroll progress — the
      read line is solid, the rest sits at 20%.
   3. the field: one WebGL fullscreen quad behind the hero (grain, a warm glow
      that follows the pointer, a chromatic edge). One draw call, lazy, and the
      loop stops when the tab is hidden or the hero is off screen.
   4. micro: magnetic pill, plate tilt with inner parallax, links that draw an
      underline, labels that track the pointer.
   5. routes: `app/template.js` cross-fades, and links prefetch on hover.

   Motion is never reduced and never auto-lowered: nothing here reads a
   visitor's motion preference or the desk's motion scale. */

import { useEffect } from "react";
import "./home-motion.css";

const READ_MS_PER_CHAR = 14; // a longer line takes longer to read

function splitWords(el) {
  if (!el || el.dataset.hm === "1") return [];
  const text = el.textContent;
  if (!text || !text.trim()) return [];
  const words = text.split(/(\s+)/);
  el.textContent = "";
  const made = [];
  for (const part of words) {
    if (!part) continue;
    if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(part)); continue; }
    const span = document.createElement("span");
    span.className = "hm-w";
    span.textContent = part;
    span.style.setProperty("--hm-i", String(made.length));
    el.appendChild(span);
    made.push(span);
  }
  el.dataset.hm = "1";
  return made;
}

function linesOf(words) {
  const lines = [];
  let top = null;
  for (const w of words) {
    const y = w.offsetTop;
    if (top === null || Math.abs(y - top) > 2) {
      lines.push([]);
      top = y;
    }
    lines[lines.length - 1].push(w);
  }
  return lines;
}

function reveal(words, { immediate = false } = {}) {
  const lines = linesOf(words);
  lines.forEach((line, index) => {
    const chars = line.reduce((n, w) => n + w.textContent.length, 0);
    const dur = 320 + chars * READ_MS_PER_CHAR;
    const start = immediate ? index * dur * 0.55 : 0;
    for (const w of line) {
      w.animate(
        [{ transform: "translateY(0.62em)", opacity: 0 }, { transform: "none", opacity: 1 }],
        { duration: dur, delay: start, easing: "ease-out", fill: "both" },
      );
    }
  });
}

function makeField(parent) {
  const canvas = document.createElement("canvas");
  if (!parent) return () => {};
  parent.appendChild(canvas);
  canvas.className = "hm-gl";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, powerPreference: "low-power" });
  if (!gl) return () => {};

  const vert = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const frag = `
    precision mediump float;
    uniform vec2 u_res; uniform float u_t; uniform vec2 u_ptr; uniform float u_glow;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      vec2 uv = gl_FragCoord.xy / u_res;
      vec2 d = uv - u_ptr;
      d.x *= u_res.x / u_res.y;
      float r = length(d);
      float glow = smoothstep(.62, .0, r) * u_glow;
      vec3 warm = vec3(1.0, 0.42, 0.14) * glow * .5;
      float edge = smoothstep(.42, .5, abs(uv.x - .5)) + smoothstep(.42, .5, abs(uv.y - .5));
      float ca = edge * .018;
      float grain = hash(uv * u_res + u_t * 37.0) - .5;
      vec3 col = warm + vec3(ca, 0.0, -ca) * .5 + grain * .035;
      gl_FragColor = vec4(col, (glow * .55 + edge * .1 + abs(grain) * .05));
    }`;
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vert));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, "u_res");
  const uT = gl.getUniformLocation(prog, "u_t");
  const uPtr = gl.getUniformLocation(prog, "u_ptr");
  const uGlow = gl.getUniformLocation(prog, "u_glow");

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const fit = () => {
    const w = Math.round(canvas.clientWidth * dpr);
    const h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
  };
  let raf = 0;
  const t0 = performance.now();
  let visible = true;
  let onScreen = true;
  let px = 0.5, py = 0.62, tx = 0.5, ty = 0.62;
  const draw = (now) => {
    raf = requestAnimationFrame(draw);
    if (!visible || !onScreen) return;
    fit();
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uT, (now - t0) / 1000);
    gl.uniform2f(uPtr, px, 1 - py);
    gl.uniform1f(uGlow, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const onMove = (e) => { tx = e.clientX / window.innerWidth; ty = e.clientY / window.innerHeight; };
  const onVis = () => { visible = !document.hidden; };
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("visibilitychange", onVis);
  const hero = canvas.parentElement;
  const io = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }, { threshold: 0 });
  if (hero) io.observe(hero);
  raf = requestAnimationFrame(draw);
  fit();
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", onVis);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}

export default function HomeMotion() {
  useEffect(() => {
    const root = document.getElementById("live-home");
    if (!root || root.dataset.hmOn === "1") return undefined;
    root.dataset.hmOn = "1";
    const cleanups = [];

    // 1 + 2. Split, then reveal on load (hero) and on scroll (every heading).
    const heads = [...root.querySelectorAll(".rh-lines .rh-line > span, h2")];
    const pending = [];
    for (const h of heads) {
      const words = splitWords(h);
      if (!words.length) continue;
      h.classList.add("hm-track");
      h.style.setProperty("--hm-count", String(words.length));
      const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting || h.dataset.hmShown === "1") continue;
          h.dataset.hmShown = "1";
          reveal(words, { immediate: !h.closest(".rh-lines") });
          io.disconnect();
        }
      }, { threshold: 0.18 });
      io.observe(h);
      pending.push(io);
      if (h.closest(".rh-lines")) {
        h.dataset.hmShown = "1";
        reveal(words, { immediate: true });
      }
    }

    // 2. Scroll progress fills each tracked heading.
    let ticking = false;
    const fill = () => {
      ticking = false;
      for (const h of root.querySelectorAll(".hm-track")) {
        const r = h.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (window.innerHeight * 0.86 - r.top) / (r.height + window.innerHeight * 0.3)));
        h.style.setProperty("--hm-progress", p.toFixed(3));
      }
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(fill);
    };
    fill();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    cleanups.push(() => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      for (const io of pending) io.disconnect();
    });

    // 3. The field, after first paint so it stays out of the critical path.
    const heroSticky = root.querySelector(".rd-hero-sticky");
    let fieldStop = null;
    if (heroSticky) {
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 600));
      idle(() => {
        fieldStop = makeField(heroSticky);
      });
    }

    // 4. Micro-interactions.
    const pill = root.querySelector(".rd-cta");
    const plates = [...root.querySelectorAll(".rd-hero-plate")].map((el) => ({ el, base: getComputedStyle(el).transform, img: el.querySelector("img") }));
    const labels = [...root.querySelectorAll(".rd-mono, .rd-rail-hint")];
    let mx = 0, my = 0, px2 = 0, py2 = 0;
    const onMove = (e) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;
      my = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const tick = () => {
      px2 += (mx - px2) * 0.08;
      py2 += (my - py2) * 0.08;
      if (pill) pill.style.transform = `translate(${px2 * 7}px, ${py2 * 5}px)`;
      plates.forEach((plate, i) => {
        const k = (i % 2 ? -1 : 1) * (i === 4 ? 0.5 : 1);
        const tilt = `${plate.base === "none" ? "" : plate.base} rotateX(${(py2 * 2.4 * k).toFixed(2)}deg) rotateY(${(-px2 * 2.4 * k).toFixed(2)}deg)`;
        plate.el.style.transform = tilt;
        if (plate.img) plate.img.style.transform = `translate(${(-px2 * 9 * k).toFixed(1)}px, ${(-py2 * 9 * k).toFixed(1)}px) scale(1.07)`;
      });
      labels.forEach((el, i) => { el.style.transform = `translate(${(px2 * (2 + i)).toFixed(1)}px, ${(py2 * 1.5).toFixed(1)}px)`; });
      raf = requestAnimationFrame(tick);
    };
    let raf = requestAnimationFrame(tick);
    window.addEventListener("pointermove", onMove, { passive: true });
    cleanups.push(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    });

    return () => {
      for (const fn of cleanups) fn();
      if (fieldStop) fieldStop();
      root.dataset.hmOn = "";
    };
  }, []);

  // The entrance on the captured rows, and only the entrance: `.reveal` is
  // visible at rest (home.css), so a page with no script still reads. Nothing
  // is hidden until this holds both an observer and a fallback, and the
  // fallback shows every row at 1.5s whatever the observer decides.
  useEffect(() => {
    const root = document.getElementById("live-home");
    const rows = root ? [...root.querySelectorAll(".reveal")] : [];
    if (!root || !rows.length) return undefined;
    root.setAttribute("data-reveal", "on");
    const show = (el) => el.classList.add("in");
    let io = null;
    if (typeof IntersectionObserver === "function") {
      io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          show(entry.target);
          io.unobserve(entry.target);
        }
      }, { rootMargin: "0px 0px -8% 0px" });
      for (const el of rows) io.observe(el);
    }
    const fallback = setTimeout(() => {
      for (const el of rows) show(el);
      if (io) io.disconnect();
    }, 1500);
    return () => {
      clearTimeout(fallback);
      if (io) io.disconnect();
      root.removeAttribute("data-reveal");
    };
  }, []);

  return null;
}

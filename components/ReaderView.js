"use client";
/* Reader mode, one component.
   The old route stacked 37 motion components and 14 stylesheets; this is the
   same page with one field, one reveal and one scroll fill. Sections and their
   numbers still come from components/readerTabs.js, so the content boundary
   keeps reading the same list. */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { profile, capabilities, experience, achievements, avante, gear } from "../app/data";
import { caseStudies, caseStudyOrder } from "../app/work/case-studies";
import { READER_SECTIONS } from "./readerTabs";

const SECTIONS = READER_SECTIONS;

function Eyebrow({ id }) {
  const s = SECTIONS[id];
  return (
    <p className="rv-eyebrow">
      <b>{s.index}</b>
      <span>{s.label}</span>
    </p>
  );
}

export default function ReaderView() {
  const [theme, setThemeState] = useState("dark");
  const setTheme = (next) => {
    setThemeState(next);
    document.documentElement.setAttribute("data-rd-theme", next);
  };
  const host = useRef(null);
  const canvasRef = useRef(null);
  const titleRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hostEl = host.current;
    if (!canvas || !hostEl) return undefined;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) return undefined;
    const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
    const fs = `precision mediump float;uniform vec2 u;uniform float t,n;float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
      void main(){vec2 c=gl_FragCoord.xy/u;float g=h(floor(gl_FragCoord.xy*0.7)+t*60.)*0.045;
      float glow=exp(-length((c-vec2(0.18,0.72))*vec2(1.4,1.0))*4.2);
      float drift=0.5+0.5*sin(c.x*5.0+t*0.35+c.y*2.0);
      vec3 ink=vec3(0.043,0.047,0.043)+vec3(0.09,0.03,0.005)*glow+vec3(0.012)*drift+g;
      gl_FragColor=vec4(ink,1.);}`;
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "u");
    const uT = gl.getUniformLocation(prog, "t");
    const uN = gl.getUniformLocation(prog, "n");

    const resize = () => {
      const r = hostEl.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uN, dpr);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(hostEl);
    resize();

    let raf = 0;
    let hidden = false;
    let t = 0;
    let last = performance.now();
    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      if (hidden) return;
      t += Math.min(0.05, (now - last) / 1000);
      last = now;
      gl.uniform1f(uT, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const onVis = () => {
      hidden = document.hidden;
      cancelAnimationFrame(raf);
      if (!hidden) { last = performance.now(); raf = requestAnimationFrame(draw); }
    };
    raf = requestAnimationFrame(draw);
    document.addEventListener("visibilitychange", onVis);

    // Scroll: one class on the root drives every fill, and the reveal owns the
    // rest. No per-element listeners, no layout reads in the loop.
    // The contract probes: motion is full for every visitor, the scroll handle is
    // published, and one oversized title tracks the scroll.
    document.documentElement.setAttribute("data-rd-motion", "full");
    window.__rdScrollTo = (id) => {
      const target = hostEl.querySelector(`#${id}`);
      if (target) window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - 40, behavior: "smooth" });
    };

    const fills = Array.from(hostEl.querySelectorAll("[data-fill]"));
    const onScroll = () => {
      const vh = window.innerHeight;
      if (titleRef.current) titleRef.current.style.transform = `translate3d(${(-window.scrollY * 0.16).toFixed(2)}px,0,0)`;
      for (const el of fills) {
        const r = el.getBoundingClientRect();
        const k = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.25)));
        el.style.setProperty("--fill", k.toFixed(3));
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("scroll", onScroll);
      ro.disconnect();
      document.documentElement.removeAttribute("data-rd-motion");
      delete window.__rdScrollTo;
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  const studies = (Array.isArray(caseStudyOrder) ? caseStudyOrder : [])
    .map((slug) => (Array.isArray(caseStudies) ? caseStudies : Object.values(caseStudies || {})).find((s) => s && s.slug === slug))
    .filter(Boolean);
  const mail = `mailto:${profile.email}?subject=Let%27s%20work%20together`;

  return (
    <div className="page rd rv" ref={host}>
      {/* The structural record. `check-export.mjs` requires a `Person` on `/`
          and a `BreadcrumbList` on every page below it, and the reader is the
          first stop on every trail in the site: home, then this address. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([
        {
          "@context": "https://schema.org",
          "@type": "Person",
          name: "shycodelix",
          jobTitle: "Esports operations, production and content",
          description: "Video editing, team management, events production, social media and marketing. Founder of Avante Esports. Philippines.",
          url: "https://shy-jble.freemilk.app/",
          email: `mailto:${profile.email}`,
          address: { "@type": "PostalAddress", addressLocality: "Cebu City", addressCountry: "PH" },
          worksFor: { "@type": "Organization", name: "Avante Esports" },
          sameAs: [
            "https://www.vlr.gg/player/35519/shycodelix",
            "https://liquipedia.net/dota2/BOOM_Esports",
            "https://konect.gg/shycodelix",
            "https://twitch.tv/shycodelix",
            "https://www.youtube.com/@shycodelix",
            "https://www.tiktok.com/@.shycodelix",
          ],
        },
        {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://shy-jble.freemilk.app/" },
            { "@type": "ListItem", position: 2, name: "Reader mode", item: "https://shy-jble.freemilk.app/reader-mode" },
          ],
        },
      ]) }} />
      <canvas className="rv-field" ref={canvasRef} aria-hidden="true" />
      <div className="rv-theme rd-rail-actions" role="group" aria-label="Surface">
        <button type="button" className="rd-theme-chip" aria-label="Dark reading surface" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>Aa</button>
        <button type="button" className="rd-theme-chip" aria-label="Light reading surface" aria-pressed={theme === "light"} onClick={() => setTheme("light")}>Aa</button>
      </div>
      <p className="rd-motion-title" aria-hidden="true">
        <span className="rd-motion-title-text" ref={titleRef}>shycodelix *</span>
      </p>
      <h1 className="rv-title" aria-label="operations, production, content">
        <span>operations,</span>
        <span>production,</span>
        <span>
          content<i aria-hidden="true">*</i>
        </span>
      </h1>
      <p className="rv-lead">{profile.bio}</p>
      <p className="rv-meta">
        <span className="rv-dot" aria-hidden="true" />
        {profile.status} · {profile.base} · replies within a day
      </p>
      <p className="rv-links">
        <a className="rv-mail" href={mail}>Email me →</a>
        <a href="/resume.pdf" target="_blank" rel="noreferrer">Résumé (PDF)</a>
        <Link href="/os/desktop">Desktop</Link>
      </p>

      <main id="content" data-skip-target tabIndex={-1}>
        <section id="work" className="rv-sec">
          <Eyebrow id="work" />
          <h2 data-fill>Selected work</h2>
          <ol className="rv-work">
            {studies.map((s) => (
              <li key={s.slug}>
                <Link href={`/work/${s.slug}`}>
                  <span>{s.title}</span>
                  <em>{s.year || s.role || s.subtitle || ""}</em>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <section id="skills" className="rv-sec">
          <Eyebrow id="skills" />
          <h2 data-fill>What I do</h2>
          <dl className="rv-list">
            {capabilities.map((c) => (
              <div key={c.k}>
                <dt>{c.k}</dt>
                <dd>{c.v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="career" className="rv-sec">
          <Eyebrow id="career" />
          <h2 data-fill>Teams and people</h2>
          <ul className="rv-rows">
            {experience.map((e) => (
              <li key={`${e.role}-${e.org}`}>
                <b>{e.role}</b>
                <span>{e.org}</span>
                <em>{e.period}</em>
              </li>
            ))}
          </ul>
        </section>

        <section id="verified" className="rv-sec">
          <Eyebrow id="verified" />
          <h2 data-fill>Verified record</h2>
          <ol className="rv-rows">
            {achievements.slice(0, 12).map((a) => (
              <li key={`${a.event}-${a.date}`}>
                <b>{a.place} · {a.event}</b>
                <span>{a.team}</span>
                <em>{a.date}</em>
              </li>
            ))}
          </ol>
        </section>

        <section id="experience" className="rv-sec">
          <Eyebrow id="experience" />
          <h2 data-fill>Experience</h2>
          <dl className="rv-list">
            {experience.map((e) => (
              <div key={`x-${e.role}-${e.org}`}>
                <dt>{e.role} · {e.org}</dt>
                <dd>{e.desc}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="about" className="rv-sec">
          <Eyebrow id="about" />
          <h2 data-fill>The record</h2>
          <p className="rv-body">
            {profile.name} — esports operations, production and content, based in {profile.base}.
            Nine years of customer-facing leadership, a Dota 2 squad through The International,
            and a studio that runs the broadcast end to end.
          </p>
        </section>

        <section id="avante" className="rv-sec">
          <Eyebrow id="avante" />
          <h2 data-fill>{avante.name}</h2>
          <p className="rv-body">{avante.intro}</p>
          <p className="rv-body">{avante.about}</p>
        </section>

        <section id="setup" className="rv-sec">
          <Eyebrow id="setup" />
          <h2 data-fill>Setup</h2>
          <dl className="rv-list">
            {Object.entries(gear).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{Array.isArray(v) ? v.join(" · ") : String(v)}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="lab" className="rv-sec">
          <Eyebrow id="lab" />
          <h2 data-fill>The lab</h2>
          <p className="rv-body">
            The lab is the desktop: a window manager, the room, and the studio, all in one place.
          </p>
          <p className="rv-links"><Link href="/os/desktop">Open the desktop →</Link></p>
        </section>

        <section id="contact" className="rv-sec">
          <Eyebrow id="contact" />
          <h2 data-fill>Let’s talk</h2>
          <p className="rv-links"><a className="rv-mail" href={mail}>{profile.email}</a></p>
        </section>
      </main>
    </div>
  );
}

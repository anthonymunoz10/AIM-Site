// src/components/ScrollScene.jsx
//
// Shared shell for the "how it works" drawings (directional bore, duct bank).
// The SVG plays as the visitor scrolls.
// - Pinned while it plays, on every screen shape (short, wide screens such as an
//   open foldable get a side-by-side layout in index.css). Reduced-motion
//   visitors get the same drawing un-pinned, with the steps as buttons.
// - Folding or unfolding mid-animation keeps the visitor's place.
// - Scroll frames write straight to the SVG, so React only re-renders when
//   the step changes.
//
// Props:
//   steps   [{ title, text }]
//   edges   step boundaries along the scroll (steps + 1 numbers, 0-1)
//   stops   where each step button jumps to
//   setup   (nodes) => (p, view) => camera. Called once; the returned function
//           draws progress p and returns { x, y, w, h } for the viewBox.
//           view.aspect is the frame's width / height.
//   children (set) => SVG content; ref={set("name")} exposes a node to setup.
import React, { useEffect, useRef, useState } from "react";
import { clamp, part } from "../lib/scene.js";

export function Label({ x, y, children, w }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y="-17" width={w} height="34" rx="17" fill="rgba(20,20,19,0.82)" />
      <text textAnchor="middle" y="6" fontSize="17" fontWeight="700" fill="#fff">
        {children}
      </text>
    </g>
  );
}

export function Palm({ x, y = 231, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" strokeLinecap="round">
      <path d="M0 0 C4 -40 -4 -70 6 -108" stroke="#7b6247" strokeWidth="8" />
      <g stroke="#5f8a4c" strokeWidth="8">
        <path d="M6 -108 C-14 -128 -38 -122 -48 -100" />
        <path d="M6 -108 C-8 -140 -30 -144 -44 -134" />
        <path d="M6 -108 C26 -130 50 -124 58 -100" />
        <path d="M6 -108 C22 -142 42 -144 54 -132" />
      </g>
    </g>
  );
}

export default function ScrollScene({ title, label, steps, edges, stops, setup, children }) {
  const trackRef = useRef(null);
  const svgRef = useRef(null);
  const el = useRef({});
  const draw = useRef(() => {});
  const [step, setStep] = useState(0);
  const [pinned, setPinned] = useState(true);
  const manual = useRef(stops[0]);

  const set = (name) => (node) => {
    el.current[name] = node;
  };

  // pin unless the visitor asked for reduced motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: no-preference)");
    const sync = () => setPinned(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    const n = el.current;
    const paint = setup(n);
    let box = { w: 1, h: 1 };

    draw.current = (p) => {
      const v = paint(p, { aspect: box.w / box.h });
      svg.setAttribute("viewBox", `${v.x} ${v.y} ${v.w} ${v.h}`);
      const bars = n.bars?.children || [];
      for (let i = 0; i < bars.length; i++) {
        bars[i].style.setProperty("--fill", part(p, [edges[i], edges[i + 1]]));
      }
      setStep(edges.slice(1, steps.length).filter((e) => p >= e).length);
    };

    let raf = 0;
    let cur = null;
    let lastW = window.innerWidth;
    let hold = null;
    let holdUntil = 0;
    const target = () => {
      if (!pinned) return manual.current;
      const r = trackRef.current.getBoundingClientRect();
      if (window.innerWidth !== lastW) {
        // folded, unfolded or rotated: the page changed height, so return to the same point
        // (held briefly, because the browser keeps re-laying out during the change)
        lastW = window.innerWidth;
        if (cur > 0 && cur < 1) {
          hold = cur;
          holdUntil = performance.now() + 600;
        }
      }
      if (hold !== null) {
        const back = r.top + window.scrollY + hold * (r.height - window.innerHeight);
        if (Math.abs(back - window.scrollY) > 1) window.scrollTo({ top: back, behavior: "instant" });
        const v = hold;
        if (performance.now() > holdUntil) hold = null;
        return v;
      }
      return clamp(-r.top / Math.max(1, r.height - window.innerHeight));
    };
    const tick = () => {
      raf = 0;
      const t = target();
      if (cur === null || !pinned) cur = t;
      cur += (t - cur) * 0.22; // softens jumpy mouse wheels
      if (Math.abs(t - cur) < 0.0006) cur = t;
      draw.current(cur);
      if (cur !== t || hold !== null) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const ro = new ResizeObserver(([e]) => {
      box = { w: e.contentRect.width || 1, h: e.contentRect.height || 1 };
      if (cur !== null) draw.current(cur);
      kick();
    });
    ro.observe(svg);
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    kick();
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      cancelAnimationFrame(raf);
    };
  }, [pinned, setup, edges, steps]);

  const jump = (i) => {
      if (!pinned) {
        manual.current = stops[i];
        draw.current(stops[i]);
        return;
      }
      const t = trackRef.current;
      const top = t.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + stops[i] * (t.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  return (
    <div ref={trackRef} className={`hdd-track ${pinned ? "is-pinned" : ""}`}>
      <div className="hdd-stage">
        <div className="hdd-inner mx-auto w-[92%] max-w-[1200px]">
          <h2 className="on-page-title text-2xl md:text-3xl font-extrabold px-1">{title}</h2>

          <div className="hdd-frame">
            <svg ref={svgRef} viewBox="0 0 1240 600" preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
              {children(set)}
            </svg>
          </div>

          <div ref={set("bars")} className="hdd-bars">
            {steps.map((s, i) => (
              <button
                key={s.title}
                type="button"
                onClick={() => jump(i)}
                aria-label={`Step ${i + 1}: ${s.title}`}
                aria-current={step === i ? "step" : undefined}
              />
            ))}
          </div>
          <ol className="hdd-steps">
            {steps.map((s, i) => (
              <li key={s.title} className={step === i ? "is-on" : ""}>
                <h3 className="on-page-title">
                  <span className="text-[var(--brand-orange)]">{i + 1}.</span> {s.title}
                </h3>
                <p className="on-page-text">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

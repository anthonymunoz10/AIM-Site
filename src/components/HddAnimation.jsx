// src/components/HddAnimation.jsx
//
// "How a directional bore works": a drawn cross-section that plays as the
// visitor scrolls (pilot bore -> reaming -> shoot back -> pullback -> done).
// - Pinned while it plays, on every screen shape (short, wide screens such as an
//   open foldable get a side-by-side layout in index.css). Reduced-motion
//   visitors get the same drawing un-pinned, with the steps as buttons.
// - Folding or unfolding mid-animation keeps the visitor's place.
// - On narrow screens the "camera" follows the work instead of shrinking it.
// - Scroll frames write straight to the SVG, so React only re-renders when
//   the step changes.
import React, { useEffect, useRef, useState } from "react";

const STEPS = [
  {
    title: "Pilot bore",
    text: "A steerable drill head goes in at a shallow angle and passes under the road and existing utilities. A locator on the surface tracks its position and depth.",
  },
  {
    title: "Reaming",
    text: "On the far side, the drill head is swapped for a reamer. The rig pulls it back to widen the hole while drilling fluid supports the bore and carries out cuttings.",
  },
  {
    title: "Shoot back",
    text: "Once the reamer is out at the rig, the drill rods are pushed back through the widened hole to the far side.",
  },
  {
    title: "Pullback",
    text: "The new pipe is connected to the rods on the far side, then the rig pulls it back through the hole.",
  },
  {
    title: "Pipe in place",
    text: "The line is in the ground, ready for testing and tie-in. The road above it was never trenched.",
  },
];

// where each step starts and ends along the scroll (0-1)
const PILOT = [0.03, 0.26];
const REAM = [0.3, 0.47];
const SHOOT = [0.51, 0.65];
const HOOK = [0.66, 0.69]; // pipe is brought up and connected to the rods
const PULL = [0.7, 0.88];
const DONE = [0.9, 0.97];
const EDGES = [0, 0.28, 0.49, 0.655, 0.89, 0.97]; // step boundaries
const STOPS = [0.2, 0.385, 0.59, 0.79, 1]; // where a step button jumps to

const W = 1240;
const H = 600;
const BORE = "M210 230 C330 284 420 440 620 440 C820 440 900 290 1000 230";
const FULL = `${BORE} C1040 206 1070 206 1110 211 L2400 211`;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const part = (p, [a, b]) => clamp((p - a) / (b - a));
const stepFor = (p) => EDGES.slice(1, STEPS.length).filter((e) => p >= e).length;

function Label({ x, y, children, w }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y="-17" width={w} height="34" rx="17" fill="rgba(20,20,19,0.82)" />
      <text textAnchor="middle" y="6" fontSize="17" fontWeight="700" fill="#fff">
        {children}
      </text>
    </g>
  );
}

function Palm({ x, s = 1 }) {
  return (
    <g transform={`translate(${x} 231) scale(${s})`} fill="none" strokeLinecap="round">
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

function Car({ x, body, rear }) {
  return (
    <g transform={`translate(${x} 224)`}>
      <rect x="-31" y="-12" width="13" height="14" rx="4" fill="#1b1b1a" />
      <rect x="18" y="-12" width="13" height="14" rx="4" fill="#1b1b1a" />
      <path d="M-25 -34 L-18 -55 Q-16 -60 -10 -60 H10 Q16 -60 18 -55 L25 -34 Z" fill={body} />
      <path d="M-19 -36 L-14 -52 H14 L19 -36 Z" fill="#26323b" />
      <rect x="-35" y="-37" width="70" height="29" rx="9" fill={body} />
      <rect x="-30" y="-29" width="13" height="8" rx="3" fill={rear ? "#d2422f" : "#fff3c9"} />
      <rect x="17" y="-29" width="13" height="8" rx="3" fill={rear ? "#d2422f" : "#fff3c9"} />
      <rect x="-10" y="-20" width="20" height="8" rx="2" fill="rgba(0,0,0,0.35)" />
    </g>
  );
}

export default function HddAnimation() {
  const trackRef = useRef(null);
  const svgRef = useRef(null);
  const el = useRef({});
  const draw = useRef(() => {});
  const [step, setStep] = useState(0);
  const [pinned, setPinned] = useState(true);
  const manual = useRef(STOPS[0]);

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
    const boreLen = n.bore.getTotalLength();
    const at = (s) => n.full.getPointAtLength(s);
    const angle = (s) => {
      const a = at(Math.max(0, s - 3));
      const b = at(s + 3);
      return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    };
    const place = (node, s) => {
      const p = at(s);
      node.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${angle(s)})`);
    };
    // show only the part of a path between two lengths
    const span = (node, from, to) => {
      const len = Math.max(0, to - from);
      node.style.visibility = len < 0.5 ? "hidden" : "visible";
      node.setAttribute("stroke-dasharray", `0 ${from} ${len} 9999`);
    };
    const show = (node, v) => node.setAttribute("opacity", v);

    let box = { w: 1, h: 1 };
    const pipeLen = boreLen + 46;
    const waiting = boreLen + 78;

    draw.current = (p) => {
      const pilot = part(p, PILOT);
      const ream = part(p, REAM);
      const shoot = part(p, SHOOT);
      const hook = part(p, HOOK);
      const pull = part(p, PULL);
      const done = part(p, DONE);

      const head = boreLen * pilot;
      const reamAt = boreLen * (1 - ream);
      const leadAt = pull > 0 ? boreLen * (1 - pull) : waiting + (boreLen - waiting) * hook;
      // rods: out with the pilot, back in with the reamer, out again, then in with the pipe
      const rodEnd = pull > 0 ? leadAt : shoot > 0 ? boreLen * shoot : ream > 0 ? reamAt : head;

      span(n.hole, 44 * done, head - 44 * done);
      // at the finish both ends are trimmed and buried
      const trim = 44 * done;
      span(n.wide, (ream > 0 ? reamAt : boreLen) + trim, boreLen - trim);
      span(n.rod, 0, rodEnd);
      const tail = leadAt + pipeLen - (pipeLen - boreLen) * done - trim;
      span(n.pipe, leadAt + trim, tail);
      span(n.shine, leadAt + trim, tail);

      place(n.bit, head);
      show(n.bit, p < REAM[0] - 0.02 ? 1 : 0);
      place(n.reamer, hook > 0 ? Math.max(0, leadAt - 16) : reamAt);
      const reaming = p >= REAM[0] - 0.02 && shoot === 0 ? 1 - part(p, [REAM[1] + 0.01, SHOOT[0]]) : 0;
      show(n.reamer, hook > 0 ? (pull < 1 ? hook : 0) : reaming);
      place(n.nose, rodEnd);
      show(n.nose, shoot > 0 ? 1 - hook : 0);

      // locator walks above the drill head
      const hp = at(head);
      const lx = clamp(hp.x, 262, 978);
      n.locator.setAttribute("transform", `translate(${lx} 226)`);
      n.beam.setAttribute("y2", Math.max(0, hp.y - 226 - 16));
      // the crew member stays off the open road, then steps away once the head is out
      const offRoad = Math.max(1 - part(lx, [385, 415]), part(lx, [815, 845]));
      show(n.locator, Math.min(offRoad, 1 - part(p, [PILOT[1], PILOT[1] + 0.03])));

      // carriage strokes along the rig while it works
      const pushing = ream === 0 || shoot > 0 && pull === 0;
      const work = pull > 0 ? pull * 7 : shoot > 0 ? shoot * 7 : ream > 0 ? ream * 6 : pilot * 7;
      const f = work % 1;
      n.carriage.setAttribute("transform", `translate(${pushing ? -150 + f * 110 : -40 - f * 110} 0)`);

      show(n.rig, 1 - done);
      show(n.pits, 1 - done);
      show(n.rollers, 1 - part(p, [0.84, 0.9]));
      show(n.cover, done);

      // camera
      const a = box.w / box.h;
      const vw = Math.min(W, H * a);
      const vh = vw / a;
      let focus = pull > 0 ? at(leadAt).x : at(clamp(rodEnd, 0, boreLen)).x;
      if (done > 0) focus = 210 + (610 - 210) * done;
      const x = clamp(focus - vw / 2, 0, W - vw);
      svg.setAttribute("viewBox", `${x} ${(H - vh) * 0.55} ${vw} ${vh}`);

      const bars = n.bars?.children || [];
      for (let i = 0; i < bars.length; i++) {
        bars[i].style.setProperty("--fill", part(p, [EDGES[i], EDGES[i + 1]]));
      }
      setStep(stepFor(p));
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
  }, [pinned]);

  const jump = (i) => {
      if (!pinned) {
        manual.current = STOPS[i];
        draw.current(STOPS[i]);
        return;
      }
      const t = trackRef.current;
      const top = t.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + STOPS[i] * (t.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  return (
    <div ref={trackRef} className={`hdd-track ${pinned ? "is-pinned" : ""}`}>
      <div className="hdd-stage">
        <div className="hdd-inner mx-auto w-[92%] max-w-[1200px]">
          <h2 className="on-page-title text-2xl md:text-3xl font-extrabold px-1">
            How a <span className="text-[var(--brand-orange)]">directional bore</span> works
          </h2>

          <div className="hdd-frame">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              preserveAspectRatio="xMidYMid slice"
              role="img"
              aria-label="Cross-section of a directional bore: a drill rig on one side of a road installs a pipe under the road and its existing utilities."
            >
              <defs>
                <path ref={set("bore")} d={BORE} />
                <path ref={set("full")} d={FULL} />
                <clipPath id="hdd-underground">
                  <rect x="-50" y="232" width="1400" height="800" />
                </clipPath>
              </defs>

              {/* sky and ground */}
              <rect x="-50" y="-300" width="1400" height="540" fill="var(--hdd-sky)" />
              <Palm x={300} s={0.9} />
              <Palm x={905} s={1} />
              <Palm x={1190} s={0.8} />
              <rect x="-50" y="230" width="1400" height="90" fill="#57452f" />
              <rect x="-50" y="300" width="1400" height="130" fill="#463828" />
              <rect x="-50" y="420" width="1400" height="500" fill="#372d23" />
              <g fill="rgba(255,255,255,0.07)">
                {[[60, 350], [150, 470], [250, 400], [330, 520], [450, 350], [520, 540], [640, 520], [735, 370], [830, 500], [930, 400], [1010, 530], [1100, 360], [1180, 460], [90, 560], [700, 575]].map(([x, y]) => (
                  <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="13" ry="7" />
                ))}
              </g>
              <rect x="-50" y="226" width="1400" height="12" fill="#6f9a55" />

              {/* road */}
              <path d="M428 240 V226 Q610 214 792 226 V240 Z" fill="#56575b" />
              <rect x="428" y="238" width="364" height="16" fill="#8d8371" />
              <rect x="412" y="219" width="20" height="21" rx="3" fill="#c9c4b8" />
              <rect x="788" y="219" width="20" height="21" rx="3" fill="#c9c4b8" />
              <rect x="603" y="218" width="14" height="4" fill="#f3c33c" />
              <Car x={520} body="#e8e5dc" />
              <Car x={702} body="#4b7ea8" rear />

              {/* existing utilities the bore passes under */}
              <g>
                <circle cx="545" cy="312" r="16" fill="#2a2a29" stroke="#9aa39a" strokeWidth="6" />
                <circle cx="625" cy="330" r="22" fill="#2a2a29" stroke="#6fa287" strokeWidth="7" />
                <circle cx="700" cy="306" r="10" fill="#2a2a29" stroke="#c98a4e" strokeWidth="5" />
                <Label x={622} y={380} w={176}>Existing utilities</Label>
              </g>

              {/* entry and exit pits */}
              <g ref={set("pits")}>
                <path d="M176 225 H252 L238 254 H196 Z" fill="#2a2119" />
                <path d="M960 225 H1040 L1022 254 H976 Z" fill="#2a2119" />
              </g>

              {/* the bore */}
              <g fill="none" strokeLinecap="butt">
                <path ref={set("hole")} d={FULL} stroke="#9c7a4c" strokeWidth="16" clipPath="url(#hdd-underground)" />
                <path ref={set("wide")} d={FULL} stroke="#9c7a4c" strokeWidth="38" clipPath="url(#hdd-underground)" />
                <path ref={set("rod")} d={FULL} stroke="#dcd8ce" strokeWidth="6" />
                <path ref={set("pipe")} d={FULL} stroke="#2f7fc1" strokeWidth="24" />
                <path ref={set("shine")} d={FULL} stroke="rgba(255,255,255,0.35)" strokeWidth="4" transform="translate(0 -6)" />
              </g>

              {/* pipe rollers on the far side */}
              <g ref={set("rollers")} fill="#1f1e1d">
                {[1108, 1178].map((x) => (
                  <path key={x} d={`M${x - 12} 232 L${x - 5} 222 H${x + 5} L${x + 12} 232 Z`} />
                ))}
              </g>

              <g ref={set("bit")}>
                <path d="M-20 -8 H4 L20 5 L4 9 H-20 Z" fill="#F08A00" />
              </g>
              <g ref={set("nose")} opacity="0">
                <path d="M-14 -8 H4 L16 0 L4 8 H-14 Z" fill="#f4f1e8" stroke="#1f1e1d" strokeWidth="2.5" />
              </g>
              <g ref={set("reamer")}>
                <path d="M-24 -5 L-6 -19 H12 L20 -12 V12 L12 19 H-6 L-24 5 Z" fill="#F08A00" />
                <path d="M-4 -18 L4 18 M8 -18 L14 14" stroke="#1f1e1d" strokeWidth="3" />
              </g>

              {/* locator crew member */}
              <g ref={set("locator")}>
                <line ref={set("beam")} x1="16" y1="0" x2="0" y2="100" stroke="#F08A00" strokeWidth="2.5" strokeDasharray="5 7" opacity="0.9" />
                <path d="M-13 0 L-8 -26 M-3 0 L-8 -26" stroke="#2c3e55" strokeWidth="7" strokeLinecap="round" />
                <rect x="-16" y="-52" width="16" height="29" rx="6" fill="#c8e04a" />
                <rect x="-16" y="-41" width="16" height="4" fill="#fff" />
                <path d="M-6 -46 L10 -32" stroke="#c8e04a" strokeWidth="6" strokeLinecap="round" />
                <path d="M10 -36 L16 -4" stroke="#1f1e1d" strokeWidth="4" strokeLinecap="round" />
                <rect x="9" y="-8" width="14" height="8" rx="2" fill="#F08A00" />
                <circle cx="-8" cy="-60" r="7" fill="#b98560" />
                <path d="M-17 -61 A9 9 0 0 1 1 -61 L4 -60 H-17 Z" fill="#fff" />
              </g>

              {/* drill rig */}
              <g ref={set("rig")}>
                <rect x="52" y="206" width="104" height="24" rx="12" fill="#1f1e1d" />
                <g fill="#6b6964">
                  <circle cx="66" cy="218" r="6" />
                  <circle cx="90" cy="218" r="6" />
                  <circle cx="116" cy="218" r="6" />
                  <circle cx="142" cy="218" r="6" />
                </g>
                <path d="M46 206 V174 Q46 166 54 166 H104 L128 206 Z" fill="#F08A00" />
                <text x="52" y="203" fontSize="15" fontWeight="800" fill="#1f1e1d">AIM</text>
                <path d="M132 200 L120 212 M178 214 L170 230" stroke="#1f1e1d" strokeWidth="7" />
                <g transform="translate(210 230) rotate(24.2)">
                  <rect x="-214" y="5" width="196" height="11" rx="3" fill="#2d2c2a" />
                  <rect x="-214" y="-2" width="206" height="4" fill="#dcd8ce" />
                  <g ref={set("carriage")}>
                    <rect x="-22" y="-15" width="38" height="24" rx="4" fill="#F08A00" stroke="#1f1e1d" strokeWidth="2.5" />
                  </g>
                  <rect x="-30" y="-9" width="14" height="20" rx="3" fill="#1f1e1d" />
                </g>
              </g>

              {/* finished: pits closed and grass back */}
              <g ref={set("cover")} opacity="0">
                <path d="M170 238 H258 L240 256 H192 Z" fill="#57452f" />
                <path d="M954 238 H1046 L1024 256 H974 Z" fill="#57452f" />
                <rect x="165" y="226" width="100" height="12" fill="#6f9a55" />
                <rect x="950" y="226" width="100" height="12" fill="#6f9a55" />
              </g>
            </svg>
          </div>

          <div ref={set("bars")} className="hdd-bars">
            {STEPS.map((s, i) => (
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
            {STEPS.map((s, i) => (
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

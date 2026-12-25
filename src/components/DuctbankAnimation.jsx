// src/components/DuctbankAnimation.jsx
//
// "How a duct bank is built": a trench seen end-on, built up as the visitor
// scrolls (trench -> conduit -> concrete -> backfill -> restoration).
// The bank is a real AIM layout: nine 6" and three 2" conduits.
// Pinning, scrolling and the step list live in ScrollScene.jsx.
import React from "react";
import ScrollScene, { Label, Palm } from "./ScrollScene";
import { part, show } from "../lib/scene.js";

const STEPS = [
  {
    title: "Trench",
    text: "Existing utilities are located first. Then the trench is dug to plan depth, and a trench box protects the crew. It reaches the bottom and stands about 2 feet above the trench.",
  },
  {
    title: "Conduit",
    text: "Conduit is set in rows on spacers, so concrete can flow around every pipe. Larger banks get rebar. Wood forms go up, and the bank is inspected before the pour.",
  },
  {
    title: "Concrete",
    text: "Concrete is poured around the conduit. On electrical runs it is often dyed red to warn anyone who digs there later.",
  },
  {
    title: "Backfill",
    text: "Once the concrete sets, the wood forms come out. Then the trench is backfilled and compacted in layers, with warning tape above the bank.",
  },
  {
    title: "Restoration",
    text: "The base and asphalt go back. The conduit is protected underground and ready for cable.",
  },
];

const EDGES = [0, 0.22, 0.47, 0.645, 0.85, 0.97];
const STOPS = [0.14, 0.44, 0.57, 0.78, 1];

const DIG = [0.02, 0.165];
const BOX = [0.18, 0.215];
const ROWS = [0.23, 0.365];
const REBAR = [0.365, 0.4];
const FORMS = [0.41, 0.435];
const TRUCK_IN = [0.465, 0.5];
const POUR = [0.505, 0.625];
const TRUCK_OUT = [0.635, 0.67];
const STRIP = [0.665, 0.71]; // forms are pulled once the concrete has set
const FILL = [0.725, 0.84];
const BASE = [0.86, 0.895];
const PAVE = [0.9, 0.94];

const H = 620;
const CX = 620;
const GROUND = 190;
const LEFT = 475; // trench walls
const RIGHT = 765;
const BOTTOM = 565;
const TOP = 332; // top of the concrete
const SUBGRADE = 232; // underside of the road base
const R6 = 23;
const BOX_TOP = 134; // the trench box runs from the trench bottom to about 2 ft above the road
const COLS = [CX - 62, CX, CX + 62];
const LAYERS = [
  { y: 521, r: R6 },
  { y: 463, r: R6 },
  { y: 405, r: R6 },
  { y: 361, r: 9 },
];

// rebar cage around the conduit: one tie, with the long bars seen end-on
const CAGE = { x: 522, y: 341, width: 196, height: 216 };
const BARS = [
  ...[0, 1 / 3, 2 / 3, 1].flatMap((t) => [[t, 0], [t, 1]]),
  ...[1 / 4, 1 / 2, 3 / 4].flatMap((t) => [[0, t], [1, t]]),
].map(([a, b]) => [CAGE.x + a * CAGE.width, CAGE.y + b * CAGE.height]);

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => 1 - (1 - t) ** 3;

function setup(n) {
  const move = (node, x, y) => node.setAttribute("transform", `translate(${x} ${y})`);
  // grow a layer upwards from its bottom edge
  const rise = (node, bottom, top) => {
    node.setAttribute("y", top);
    node.setAttribute("height", Math.max(0, bottom - top));
  };

  return (p, { aspect }) => {
    // 1. trench: the bucket works side to side while the cut gets deeper
    const dig = part(p, DIG);
    const depth = lerp(GROUND, BOTTOM, dig);
    n.cut.setAttribute("height", depth - GROUND);
    const pass = dig * 6;
    const f = pass % 1;
    const reach = dig <= 0 || dig >= 1 ? 0 : Math.sin(f * Math.PI);
    const by = lerp(128, depth + 4, reach);
    const bx = dig >= 1 ? 0 : [-76, 0, 76, -76, 0, 76][Math.min(5, Math.floor(pass))] * Math.min(1, reach * 1.6);
    move(n.bucket, CX + bx, by);
    n.stick.setAttribute("d", `M${CX + 30} 44 L${CX + bx} ${by - 58}`);
    show(n.load, f > 0.5 && dig < 1 ? 1 : 0);
    show(n.digger, 1 - part(p, [0.168, 0.182]));
    n.spoil.setAttribute("transform", `translate(330 ${GROUND}) scale(${0.25 + 0.75 * dig})`);
    show(n.spoil, Math.min(dig * 8, 1 - part(p, FILL)));

    // trench box drops in and sits on the bottom, then rises with the backfill
    const box = part(p, BOX);
    const fill = part(p, FILL);
    const lifts = fill * 3;
    const lift = Math.min(2, Math.floor(lifts));
    const tops = [BOTTOM, TOP - 6, 282, SUBGRADE];
    const soil = fill >= 1 ? SUBGRADE : lerp(tops[lift], tops[lift + 1], part(lifts - lift, [0, 0.55]));
    move(n.box, 0, lerp(-430, 0, ease(box)) - (BOTTOM - soil));
    show(n.box, Math.min(box * 4, 1 - part(fill, [0.55, 0.8])));

    // 2. conduit, one row at a time, each on its spacer
    const rows = part(p, ROWS) * LAYERS.length;
    LAYERS.forEach((_, i) => {
      const t = part(rows, [i, i + 0.85]);
      move(n[`row${i}`], 0, lerp(-430, 0, ease(t)));
      show(n[`row${i}`], Math.min(1, t * 5));
    });
    const rebar = part(p, REBAR);
    n.tie.setAttribute("stroke-dashoffset", 100 * (1 - part(rebar, [0, 0.7])));
    show(n.tie, rebar > 0 ? 1 : 0);
    show(n.longBars, part(rebar, [0.6, 1]));
    show(n.rebarLabel, Math.min(part(p, [0.375, 0.385]), 1 - part(p, [0.412, 0.42])));
    show(n.height, Math.min(part(p, [0.205, 0.215]), 1 - part(p, [0.455, 0.47])));
    const strip = part(p, STRIP);
    move(n.forms, 0, -430 * strip * strip);
    show(n.forms, Math.min(part(p, FORMS), 1 - part(strip, [0.8, 1])));
    show(n.stripped, Math.min(part(p, [0.685, 0.697]), 1 - part(p, [0.715, 0.725])));
    show(n.crew, Math.min(part(p, [0.225, 0.245]), 1 - part(p, [0.455, 0.47])));
    show(n.inspected, Math.min(part(p, [0.42, 0.435]), 1 - part(p, [0.465, 0.48])));

    // 3. concrete
    const pour = part(p, POUR);
    const level = lerp(BOTTOM, TOP, pour);
    rise(n.concrete, BOTTOM, level);
    rise(n.wet, level + 5, level);
    show(n.wet, pour > 0 && pour < 1 ? 1 : 0);
    const inn = ease(part(p, TRUCK_IN));
    const out = part(p, TRUCK_OUT);
    move(n.truck, 460 * (1 - inn) + 460 * out * out, 0);
    show(n.truck, Math.min(inn * 3, 1 - part(out, [0.7, 1])));
    n.drum.setAttribute("stroke-dashoffset", -p * 900);
    const pouring = pour > 0 && pour < 1;
    show(n.stream, pouring ? 1 : 0);
    n.stream.setAttribute("d", `M704 124 C710 136 712 160 712 ${Math.max(180, level)}`);

    // 4. backfill in three lifts, tape above the bank
    rise(n.soil, BOTTOM, fill > 0 ? soil : BOTTOM);
    show(n.seam0, lifts > 0.6 ? 1 : 0);
    show(n.seam1, lifts > 1.6 ? 1 : 0);
    show(n.tape, part(lifts, [1.97, 2.04]));

    // 5. base and asphalt
    const base = part(p, BASE);
    const pave = part(p, PAVE);
    rise(n.base, SUBGRADE, lerp(SUBGRADE, 206, base));
    rise(n.asphalt, 206, lerp(206, GROUND, pave));
    show(n.line, part(p, [0.95, 0.965]));

    // the roller works each lift, then the surface
    const packing = fill > 0 && fill < 1 && lifts - lift > 0.5;
    const rolling = pave >= 1 && p < 0.95;
    show(n.roller, packing || rolling ? 1 : 0);
    const shake = Math.sin(p * 2600) * 1.4;
    move(n.roller, CX + Math.sin(p * 190) * (rolling ? 60 : 62), (rolling ? GROUND : soil) + shake);

    // the whole depth always fits; narrow screens lean toward the truck during the pour
    const w = H * aspect;
    const lean = w < 900 ? 70 * Math.min(part(p, TRUCK_IN), 1 - out) : 0;
    return { x: CX + lean - w / 2, y: 0, w, h: H };
  };
}

// one row of conduit, each pipe cradled by a spacer the concrete can flow through
function Row({ y, r, refFn }) {
  const foot = y + r + (r > 12 ? 10 : 9);
  const c = r + 2;
  return (
    <g ref={refFn} opacity="0">
      <g fill="none" stroke="#8d949a" strokeWidth="4" strokeLinecap="round">
        <path d={`M${COLS[0] - 26} ${foot} H${COLS[2] + 26}`} strokeWidth="3" />
        {COLS.map((x) => (
          <path
            key={x}
            d={`M${x - c * 0.94} ${y + c * 0.34} A${c} ${c} 0 0 0 ${x + c * 0.94} ${y + c * 0.34} M${x - c * 0.7} ${y + c * 0.72} V${foot} M${x + c * 0.7} ${y + c * 0.72} V${foot}`}
          />
        ))}
      </g>
      {COLS.map((x) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="#dfe3e6" />
          <circle cx={x} cy={y} r={r - (r > 12 ? 5 : 3)} fill="#1a1a19" />
        </g>
      ))}
    </g>
  );
}

const WIDE = { x: -1400, width: 4040 };

export default function DuctbankAnimation() {
  return (
    <ScrollScene
      title={
        <>
          How a <span className="text-[var(--brand-orange)]">duct bank</span> is built
        </>
      }
      label="Cross-section of a duct bank being built: a trench is dug in a road, conduit is stacked on spacers, encased in red concrete, backfilled and paved over."
      steps={STEPS}
      edges={EDGES}
      stops={STOPS}
      setup={setup}
    >
      {(set) => (
        <>
          {/* sky, soil and road */}
          <rect {...WIDE} y="-60" height="260" fill="var(--hdd-sky)" />
          {[-520, -190, 90, 205, 1290, 1560, 1780].map((x, i) => (
            <Palm key={x} x={x} y={GROUND} s={[0.9, 1.1, 0.85, 1.1, 1, 0.85, 1.1][i]} />
          ))}
          <rect {...WIDE} y={SUBGRADE} height="110" fill="#57452f" />
          <rect {...WIDE} y="330" height="140" fill="#463828" />
          <rect {...WIDE} y="460" height="260" fill="#372d23" />
          <g fill="rgba(255,255,255,0.07)">
            {[[380, 290], [420, 420], [300, 370], [350, 520], [180, 300], [90, 450], [820, 300], [880, 410], [830, 520], [960, 350], [1060, 480], [1150, 300], [-90, 380], [1330, 420], [430, 585], [800, 590]].map(([x, y]) => (
              <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="13" ry="7" />
            ))}
          </g>
          <rect {...WIDE} y={GROUND} height="17" fill="#56575b" />
          <rect {...WIDE} y="206" height="27" fill="#a3957b" />

          {/* the cut, and everything built in it */}
          <rect ref={set("cut")} x={LEFT} y={GROUND} width={RIGHT - LEFT} height="0" fill="#241b13" />
          <rect ref={set("soil")} x={LEFT} y={BOTTOM} width={RIGHT - LEFT} height="0" fill="#7a6040" />
          <g stroke="rgba(0,0,0,0.28)" strokeWidth="2" strokeDasharray="10 7">
            <path ref={set("seam0")} d={`M${LEFT} ${TOP - 6} H${RIGHT}`} opacity="0" />
            <path ref={set("seam1")} d={`M${LEFT} 282 H${RIGHT}`} opacity="0" />
          </g>
          <rect ref={set("base")} x={LEFT} y={SUBGRADE} width={RIGHT - LEFT} height="0" fill="#b3a487" />

          {/* trench box: plates against the walls, spreader bar behind the conduit */}
          <g ref={set("box")} opacity="0">
              <rect x="487" y="204" width="266" height="13" rx="4" fill="#8b9299" />
              <rect x="477" y={BOX_TOP} width="12" height={BOTTOM - BOX_TOP} rx="2" fill="#b9c0c6" />
              <rect x="751" y={BOX_TOP} width="12" height={BOTTOM - BOX_TOP} rx="2" fill="#b9c0c6" />
          </g>

          <g ref={set("forms")} fill="#c79a5b" opacity="0">
            <rect x="504" y={TOP - 8} width="10" height={BOTTOM - TOP + 8} />
            <rect x="726" y={TOP - 8} width="10" height={BOTTOM - TOP + 8} />
          </g>
          <rect ref={set("concrete")} x="514" y={BOTTOM} width="212" height="0" fill="#b4493a" />
          <rect ref={set("wet")} x="514" y={BOTTOM} width="212" height="0" fill="#dd7a68" opacity="0" />
          <path ref={set("stream")} d="" fill="none" stroke="#b4493a" strokeWidth="9" strokeLinecap="round" opacity="0" />
          {LAYERS.map((l, i) => (
            <Row key={l.y} {...l} refFn={set(`row${i}`)} />
          ))}

          <g fill="none" stroke="#e8b48a">
            <rect ref={set("tie")} {...CAGE} rx="7" strokeWidth="4" pathLength="100" strokeDasharray="100" strokeDashoffset="100" opacity="0" />
          </g>
          <g ref={set("longBars")} fill="#e8b48a" stroke="#4a2a18" strokeWidth="2" opacity="0">
            {BARS.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="6.5" />
            ))}
          </g>
          <g ref={set("rebarLabel")} opacity="0">
            <Label x={CX} y={296} w={120}>Rebar cage</Label>
          </g>

          <g ref={set("stripped")} opacity="0">
            <Label x={CX} y={296} w={158}>Forms removed</Label>
          </g>

          <g ref={set("tape")} opacity="0">
            <path d={`M${LEFT + 14} 278 H${RIGHT - 14}`} stroke="#e2352b" strokeWidth="7" />
            <path d={`M${LEFT + 20} 278 H${RIGHT - 20}`} stroke="#fff" strokeWidth="2" strokeDasharray="22 12" />
            <Label x={CX} y={305} w={134}>Warning tape</Label>
          </g>
          <rect ref={set("asphalt")} x={LEFT} y="206" width={RIGHT - LEFT} height="0" fill="#434448" />
          <rect ref={set("line")} x={CX - 9} y={GROUND - 3} width="18" height="4" fill="#f3c33c" opacity="0" />

          {/* spoil pile, kept back from the edge */}
          <g ref={set("spoil")} opacity="0">
            <path d="M-92 1 Q-58 -48 -20 -66 Q2 -78 26 -58 Q64 -34 90 1 Z" fill="#7a6040" />
            <path d="M-50 -22 l12 -7 M10 -44 l14 5 M34 -18 l10 -6" stroke="#5d482f" strokeWidth="5" strokeLinecap="round" />
          </g>

          {/* excavator, facing the viewer from the uncut end of the trench */}
          <g ref={set("digger")}>
            <rect x="522" y="146" width="44" height="45" rx="9" fill="#1f1e1d" />
            <rect x="674" y="146" width="44" height="45" rx="9" fill="#1f1e1d" />
            <path d="M524 158 H564 M524 169 H564 M524 180 H564 M676 158 H716 M676 169 H716 M676 180 H716" stroke="#4a4845" strokeWidth="3" />
            <rect x="560" y="150" width="120" height="16" fill="#2d2c2a" />
            <rect x="530" y="92" width="180" height="60" rx="9" fill="#F08A00" />
            <path d="M538 122 V54 Q538 46 546 46 H588 Q596 46 596 54 V122 Z" fill="#1f1e1d" />
            <path d="M545 112 V59 Q545 53 551 53 H583 Q589 53 589 59 V112 Z" fill="#8fb1c4" />
            <text x="668" y="141" fontSize="17" fontWeight="800" fill="#1f1e1d">AIM</text>
            <path d={`M${CX + 30} 128 V44`} stroke="#d67900" strokeWidth="28" strokeLinecap="round" />
            <path ref={set("stick")} d={`M${CX + 30} 44 L${CX} 70`} stroke="#F08A00" strokeWidth="20" strokeLinecap="round" />
            <circle cx={CX + 30} cy="44" r="8" fill="#1f1e1d" />
            <g ref={set("bucket")}>
              <path ref={set("load")} d="M-50 -46 Q-22 -70 4 -62 Q34 -70 50 -46 Z" fill="#7a6040" opacity="0" />
              <path d="M-12 -68 H12 L22 -46 H-22 Z" fill="#d67900" />
              <path d="M-58 -48 H58 L50 -8 H-50 Z" fill="#3a3936" />
              <path d="M-50 -10 h14 l-4 12 h-6 Z M-22 -10 h14 l-4 12 h-6 Z M8 -10 h14 l-4 12 h-6 Z M36 -10 h14 l-4 12 h-6 Z" fill="#c9c4b8" />
            </g>
          </g>

          {/* how far the trench box stands above the road */}
          <g ref={set("height")} opacity="0">
            <path d={`M456 ${BOX_TOP + 1} H470 M456 ${GROUND - 1} H470 M463 ${BOX_TOP + 1} V${GROUND - 1}`} fill="none" stroke="#F08A00" strokeWidth="3" />
            <Label x={424} y={(BOX_TOP + GROUND) / 2} w={58}>2 ft</Label>
          </g>

          {/* crew member checking the conduit */}
          <g ref={set("crew")} transform={`translate(828 ${GROUND})`} opacity="0">
            <g transform="scale(-1.15 1.15)">
              <path d="M-13 0 L-8 -26 M-3 0 L-8 -26" stroke="#2c3e55" strokeWidth="7" strokeLinecap="round" />
              <rect x="-16" y="-52" width="16" height="29" rx="6" fill="#c8e04a" />
              <rect x="-16" y="-41" width="16" height="4" fill="#fff" />
              <path d="M-6 -46 L10 -36" stroke="#c8e04a" strokeWidth="6" strokeLinecap="round" />
              <rect x="7" y="-46" width="5" height="17" rx="1" fill="#fff" />
              <circle cx="-8" cy="-60" r="7" fill="#b98560" />
              <path d="M-17 -61 A9 9 0 0 1 1 -61 L4 -60 H-17 Z" fill="#fff" />
            </g>
          </g>
          <g ref={set("inspected")} opacity="0">
            <Label x={CX} y={106} w={244}>Inspected before the pour</Label>
          </g>

          {/* concrete truck, backed up to the trench */}
          <g ref={set("truck")} opacity="0">
            <path d="M862 82 L704 118" stroke="#9aa1a7" strokeWidth="15" strokeLinecap="round" />
            <path d="M862 78 L706 113" stroke="#c9ced2" strokeWidth="5" strokeLinecap="round" />
            <rect x="862" y="146" width="292" height="13" rx="3" fill="#2d2c2a" />
            <path d="M872 146 L888 92 M1052 146 V104" stroke="#2d2c2a" strokeWidth="9" />
            <g transform="rotate(-7 962 96)">
              <path d="M866 82 L908 52 H1012 L1058 78 V112 L1012 142 H914 L866 108 Z" fill="#e8e5dc" />
              <path ref={set("drum")} d="M888 104 L1046 82" stroke="#b9b4a6" strokeWidth="54" strokeDasharray="10 34" opacity="0.7" />
              <path d="M866 82 L908 52 H1012 L1058 78" fill="none" stroke="rgba(0,0,0,0.14)" strokeWidth="3" />
            </g>
            <path d="M846 62 H878 L868 94 H856 Z" fill="#9aa1a7" />
            <path d="M1080 150 V72 Q1080 64 1088 64 H1122 Q1130 64 1134 72 L1148 104 Q1156 106 1156 114 V150 Z" fill="#dcd8ce" />
            <path d="M1102 74 H1121 L1135 104 H1102 Z" fill="#26323b" />
            <g fill="#1b1b1a" stroke="#6b6964" strokeWidth="6">
              <circle cx="912" cy="171" r="16" />
              <circle cx="954" cy="171" r="16" />
              <circle cx="1120" cy="171" r="16" />
            </g>
          </g>

          {/* compaction roller, seen from the front; origin at the bottom of the drum */}
          <g ref={set("roller")} opacity="0">
            <rect x="-62" y="-34" width="124" height="34" rx="7" fill="#8b9299" />
            <path d="M-62 -24 H62 M-62 -12 H62" stroke="#6f767c" strokeWidth="3" />
            <path d="M-70 -14 V-48 H70 V-14" fill="none" stroke="#1f1e1d" strokeWidth="8" />
            <rect x="-44" y="-78" width="88" height="34" rx="8" fill="#F08A00" />
          </g>
        </>
      )}
    </ScrollScene>
  );
}

// Small helpers for the scroll-driven drawings (src/components/ScrollScene.jsx).
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const part = (p, [a, b]) => clamp((p - a) / (b - a));
export const show = (node, v) => node.setAttribute("opacity", v);

// scripts/prerender.mjs
//
// Runs after `vite build`. For every page, renders the React page to HTML
// and writes dist/<page>/index.html, so the text, title and description are
// in the file itself. Search engines and AI tools that don't run JavaScript
// (most AI crawlers) can then read every page.
//
// Visitors with JavaScript never see this copy: it is hidden until the
// normal app replaces it. Image/video sources are removed from the hidden
// copy so nothing downloads twice.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const { render } = await import(pathToFileURL(path.join(root, "dist-ssr", "entry-server.js")).href);
const { SERVICE_PAGES } = await import(pathToFileURL(path.join(root, "src", "data", "servicePages.js")).href);
const { AREA_PAGES } = await import(pathToFileURL(path.join(root, "src", "data", "areaPages.js")).href);
const { PROJECTS, projectPath } = await import(pathToFileURL(path.join(root, "src", "data", "projects.js")).href);

const SITE = "https://aimconstructionmgt.com";

const ROUTES = [
  "/",
  "/services",
  "/residential",
  "/projects",
  "/about",
  "/contact",
  "/privacy",
  "/terms",
  "/sms-opt-in",
  "/delete-account",
  ...SERVICE_PAGES.map((p) => p.path),
  ...AREA_PAGES.map((p) => p.path),
  ...PROJECTS.map(projectPath),
];

// Catch mistakes before they go live: missing photos, redirects or sitemap entries.
const problems = [];
const sitemap = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf8");
const redirects = fs.readFileSync(path.join(dist, "_redirects"), "utf8");
for (const p of PROJECTS) {
  for (const src of p.gallery || []) {
    for (const f of [src, src.replace("/img/", "/img/thumbs/")]) {
      if (!fs.existsSync(path.join(dist, f))) problems.push(`${p.id}: missing photo ${f}`);
    }
  }
  if (p.gallery && !fs.existsSync(path.join(dist, `img/og-projects/${p.slug}.jpg`))) problems.push(`${p.id}: missing link-preview image`);
  if (!redirects.includes(`/project id=${p.id} ${projectPath(p)} 301`)) problems.push(`${p.id}: missing redirect`);
}
const NOT_IN_SITEMAP = ["/sms-opt-in", "/delete-account"];
for (const r of ROUTES) {
  if (!NOT_IN_SITEMAP.includes(r) && !sitemap.includes(`<loc>${SITE}${r}</loc>`)) problems.push(`sitemap.xml is missing ${r}`);
}
if (problems.length) throw new Error("prerender:\n" + problems.join("\n"));

const template = fs.readFileSync(path.join(dist, "index.html"), "utf8");
if (!template.includes("<!--seo-->") || !template.includes('<div id="root"></div>')) {
  throw new Error("prerender: index.html is missing the <!--seo--> markers or the empty #root");
}

// keep text and alt text, drop anything that would download or define a form
function stripMedia(html) {
  return html
    .replace(/<(img|source|video|iframe)\b([^>]*?)\s(src|srcset|poster)="[^"]*"/g, "<$1$2")
    .replace(/<(img|source|video|iframe)\b([^>]*?)\s(src|srcset|poster)="[^"]*"/g, "<$1$2")
    .replace(/<(img|source|video|iframe)\b([^>]*?)\s(src|srcset|poster)="[^"]*"/g, "<$1$2")
    .replace(/background-image:\s*url\([^)]*\);?/g, "")
    // forms are defined once, in index.html; keep Netlify from seeing copies
    .replace(/<form([^>]*?)\s(data-netlify|data-netlify-honeypot)="[^"]*"/g, "<form$1")
    .replace(/<form([^>]*?)\s(data-netlify|data-netlify-honeypot)="[^"]*"/g, "<form$1");
}

let ok = 0;
for (const route of [...ROUTES, "/404"]) {
  const { html, headTags } = await render(route);
  if (!html || html.length < 500) throw new Error(`prerender: ${route} rendered almost nothing`);
  // link previews (iMessage, WhatsApp, LinkedIn...) read these; fill gaps with the brand card
  let tags = headTags;
  if (!/property="og:image"/.test(tags)) tags += `\n<meta property="og:image" content="${SITE}/img/og-aim-v2.jpg">`;
  tags +=
    `\n<meta property="og:site_name" content="AIM Construction Management">` +
    `\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">` +
    `\n<meta name="twitter:card" content="summary_large_image">`;
  const page = template
    .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, tags)
    .replace('<div id="root"></div>', `<div id="root"><div class="prerendered">${stripMedia(html)}</div></div>`);
  if (route === "/404") {
    fs.writeFileSync(path.join(dist, "404.html"), page);
    continue;
  }
  const outDir = route === "/" ? dist : path.join(dist, route.slice(1));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), page);
  ok++;
}
console.log(`prerender: wrote ${ok} pages`);

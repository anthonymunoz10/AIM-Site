// src/data/areaPages.js
//
// County pages. Same template as the service pages (src/pages/ServicePage.jsx).
// Only list real AIM projects that are in projects.js, and only counties where
// we have them. No filler: if there is nothing true to say, don't add the page.
import { SERVICE_AREA_COMMERCIAL } from "./servicePages.js";

const WHY = [
  "Florida Certified Underground Utility Contractor (CUC1226535)",
  "Our own directional drills, excavators, loaders, dump trucks and vacuum truck",
  "Trench and drill under one contractor",
  "Concrete and asphalt restoration handled in-house",
];

const who = (county) => ({
  q: `Who does AIM work for in ${county}?`,
  a: "General contractors, electrical contractors, utilities, public agencies and private customers. Send plans or a scope and we will review it and price it.",
});

export const AREA_PAGES = [
  {
    slug: "miami-dade",
    county: "Miami-Dade County",
    projects: ["port-of-miami", "virginia-key-phase3", "virginia-key-2024", "miami-shores-force-main", "miami-beach-ductbank", "fpl-turkey-point", "team-fishel-fpl"],
    metaDescription:
      "Ductbank, directional drilling, water main, sewer and force main in Miami-Dade. Real projects at Port of Miami, Virginia Key and Turkey Point. CUC1226535.",
    image: "/img/wide/port-of-miami.6.webp",
    cardImage: "/img/thumbs/port-of-miami.6.webp",
    intro:
      "Miami-Dade is home for AIM: our office is in Miami Lakes. We have built ductbank at the Port of Miami, the Virginia Key wastewater treatment plant, Miami Beach and FPL Turkey Point in Homestead, and a 14″ force main in Miami Shores.",
    faqs: [
      {
        q: "What underground work has AIM done in Miami-Dade County?",
        a: "Ductbank at the Port of Miami (2023), ductbank and manholes at the Virginia Key wastewater treatment plant (2024 and Phase 3, 2025 to 2026), a 14″ force main in Miami Shores (2024), ductbank in Miami Beach (2024), and ductbank in Homestead, including FPL Turkey Point (2022).",
      },
      who("Miami-Dade"),
      {
        q: "Where is AIM's office?",
        a: "7900 Oak Lane, Suite 479, Miami Lakes, FL 33016. Call (305) 331-5759.",
      },
    ],
  },
  {
    slug: "broward",
    county: "Broward County",
    projects: ["port-everglades-2025", "ft-lauderdale-police"],
    metaDescription:
      "Drainage, ductbank, directional drilling, water main, sewer and force main in Broward. Real projects at Port Everglades and Fort Lauderdale. CUC1226535.",
    image: "/img/wide/ft-lauderdale-police.webp",
    cardImage: "/img/thumbs/ft-lauderdale-police.webp",
    intro:
      "AIM builds underground utilities in Broward County from our office in Miami Lakes, just south of the county line. Our Broward work includes 36″ concrete drainage at Port Everglades and the police department ductbank in Fort Lauderdale.",
    faqs: [
      {
        q: "What underground work has AIM done in Broward County?",
        a: "A 36″ concrete drainage installation at Port Everglades (2025), including excavation, placement and restoration, and a ductbank for the police department in Fort Lauderdale (2023).",
      },
      who("Broward"),
      {
        q: "Can AIM do both open-cut and directional drilling in Broward?",
        a: "Yes. We do open-cut trenching and horizontal directional drilling, so one contractor can handle both on the same job.",
      },
    ],
  },
  {
    slug: "palm-beach",
    county: "Palm Beach County",
    projects: ["fpl-pga-center-phase2", "gator-blvd-project"],
    metaDescription:
      "Ductbank, directional drilling, water main, sewer and force main in Palm Beach County. Real projects in West Palm Beach and Belle Glade. CUC1226535.",
    image: "/img/wide/fpl-pga-center.5.webp",
    cardImage: "/img/thumbs/fpl-pga-center.5.webp",
    intro:
      "AIM works across Palm Beach County, from the coast out to Lake Okeechobee. Our projects here include Phase 2 of the FPL PGA Office Center in West Palm Beach and the Gator Blvd project in Belle Glade.",
    faqs: [
      {
        q: "What underground work has AIM done in Palm Beach County?",
        a: "Underground infrastructure for Phase 2 of the FPL PGA Office Center in West Palm Beach (2025) and the Gator Blvd project in Belle Glade (2024).",
      },
      who("Palm Beach County"),
      {
        q: "Does AIM work outside Palm Beach, Broward and Miami-Dade?",
        a: SERVICE_AREA_COMMERCIAL,
      },
    ],
  },
].map((a) => ({
  ...a,
  group: "areas",
  side: "commercial",
  path: `/service-areas/${a.slug}`,
  nav: a.county,
  kicker: "Commercial",
  title: `Underground Utility Contractor in ${a.county}, FL`,
  metaTitle: `Underground Utility Contractor, ${a.county} | AIM`,
  why: WHY,
}));

export const getAreaPage = (path) => AREA_PAGES.find((p) => p.path === path);
export const areaForProject = (id) => AREA_PAGES.find((p) => p.projects.includes(id));

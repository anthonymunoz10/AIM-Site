// src/pages/NotFound.jsx
//
// Shown for addresses that don't exist. The build also writes it to
// dist/404.html, which Netlify serves with a real 404 status.
import React from "react";
import { Link } from "react-router-dom";
import { useHead } from "@unhead/react";
import { MobileMenu, Nav, Footer, Container } from "../components/SiteChrome";

const LINKS = [
  { to: "/services", label: "Services" },
  { to: "/projects", label: "Projects" },
  { to: "/contact", label: "Contact" },
];

export default function NotFound() {
  useHead({
    title: "Page Not Found | AIM Construction",
    meta: [{ name: "robots", content: "noindex" }],
  });

  return (
    <main className="full-viewport safe-bottom relative bg-[var(--sand)]">
      <Nav />
      <div className="md:hidden">
        <MobileMenu />
      </div>
      <div className="relative z-10 overflow-hidden rounded-b-[56px] bg-[var(--sand)] shadow-[0_70px_180px_rgba(0,0,0,0.35)]">
        <Container>
          <div className="flex min-h-[80svh] flex-col items-start justify-center pt-44 pb-20">
            <h1 className="on-page-title text-[clamp(2.2rem,5.2vw,4.2rem)] leading-[0.95] font-extrabold tracking-tight">
              This page <span className="text-[var(--brand-orange)]">isn’t here</span>
            </h1>
            <p className="on-page-text mt-4 max-w-[60ch] font-semibold leading-relaxed">
              The address may have changed or been typed wrong. These should get you where you were going.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/"
                className="rounded-full bg-[var(--brand-orange)] px-7 py-3 text-sm font-bold uppercase tracking-wider text-white transition hover:opacity-90"
              >
                Home
              </Link>
              {LINKS.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  className="on-page-title rounded-full border border-current/20 px-7 py-3 text-sm font-bold uppercase tracking-wider transition hover:border-[var(--brand-orange)]"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        </Container>
      </div>
      <Footer />
    </main>
  );
}

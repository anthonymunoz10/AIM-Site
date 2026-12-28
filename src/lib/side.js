// Which side of AIM a page belongs to (drives the Commercial / Residential switch).
export function sideForPath(pathname) {
  if (pathname.startsWith("/residential")) return "residential";
  if (pathname.startsWith("/services") || pathname.startsWith("/service-areas")) return "commercial";
  return null;
}

// Where "Services" in the menu goes: straight to the service list for the side
// the visitor is on (commercial unless they are on a residential page).
export function servicesLink(pathname) {
  return sideForPath(pathname) === "residential" ? "/residential#services" : "/services#underground-services";
}

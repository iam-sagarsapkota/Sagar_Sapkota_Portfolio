import { useQuery } from "@tanstack/react-query";
import { Outlet } from "react-router";

import { siteQuery } from "../api/public";
import { Footer } from "../components/sections/Footer";
import { Nav } from "../components/sections/Nav";
import { SmoothScroll } from "../components/ui/SmoothScroll";
import { useBrandColors } from "../hooks/useSiteMeta";

export function PublicLayout() {
  const { data: site, isPending, isError, refetch } = useQuery(siteQuery);
  useBrandColors(site);

  if (isPending) {
    return (
      <div className="grid min-h-svh place-items-center" aria-busy="true" aria-label="Loading" />
    );
  }
  if (isError || !site) {
    return (
      <main className="container-page grid min-h-svh content-center gap-4">
        <h1 className="section-title">This page didn&apos;t load</h1>
        <p className="text-muted">
          The server didn&apos;t respond. Check your connection and try again.
        </p>
        <button type="button" className="btn btn-primary w-fit" onClick={() => refetch()}>
          Try again
        </button>
      </main>
    );
  }
  if (site.settings.maintenance_mode) {
    return (
      <main className="container-page grid min-h-svh content-center gap-4">
        <title>{site.settings.site_title}</title>
        <h1 className="section-title">Back shortly</h1>
        <p className="max-w-[50ch] text-muted">
          The site is being updated.{" "}
          {site.profile.public_email && <>You can still email {site.profile.public_email}.</>}
        </p>
      </main>
    );
  }

  return (
    <>
      <SmoothScroll />
      <Nav name={site.profile.full_name} />
      <main id="main" tabIndex={-1} className="desktop grid gap-tile pb-0">
        <Outlet context={site} />
      </main>
      <Footer name={site.profile.full_name} />
    </>
  );
}

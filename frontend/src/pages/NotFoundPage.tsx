import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <section className="container-page grid min-h-[80svh] content-center gap-5 pt-24">
      <title>Page not found</title>
      <p className="font-display text-[clamp(6rem,22vw,14rem)] leading-none font-bold text-primary [font-stretch:75%]">404</p>
      <h1 className="section-title">This page doesn&apos;t exist</h1>
      <p className="text-muted">The link may be old, or the project was unpublished.</p>
      <Link to="/" className="btn btn-primary w-fit">Go to the home page</Link>
    </section>
  );
}

export function ErrorPage() {
  return (
    <main className="container-page grid min-h-svh content-center gap-5">
      <title>Something went wrong</title>
      <p className="font-display text-[clamp(6rem,22vw,14rem)] leading-none font-bold text-accent [font-stretch:75%]">500</p>
      <h1 className="section-title">Something broke on this page</h1>
      <p className="text-muted">Reload the page. If it keeps happening, come back in a few minutes.</p>
      <a href="/" className="btn btn-primary w-fit">Reload the home page</a>
    </main>
  );
}

import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <section className="win mt-12 grid min-h-[70svh] content-center gap-5 p-[clamp(1rem,4vw,3rem)]">
      <title>Page not found</title>
      <meta name="robots" content="noindex" />
      <p className="font-mono text-sm text-muted">
        <span className="text-green">$</span> cd {window.location.pathname}
        <br />
        bash: cd: {window.location.pathname}: No such file or directory
      </p>
      <p className="font-mono text-[clamp(5rem,18vw,11rem)] leading-none font-extrabold text-primary">
        404
      </p>
      <h1 className="section-title">This page doesn&apos;t exist</h1>
      <p className="text-muted">The link may be old, or the project was unpublished.</p>
      <Link to="/" className="btn btn-primary w-fit">
        cd ~ (home page)
      </Link>
    </section>
  );
}

export function ErrorPage() {
  return (
    <main className="container-page grid min-h-svh content-center gap-5 font-sans">
      <title>Something went wrong</title>
      <p className="font-mono text-sm text-muted">Segmentation fault (core dumped)</p>
      <p className="font-mono text-[clamp(5rem,18vw,11rem)] leading-none font-extrabold text-orange">
        500
      </p>
      <h1 className="section-title">Something broke on this page</h1>
      <p className="text-muted">
        Reload the page. If it keeps happening, come back in a few minutes.
      </p>
      <a href="/" className="btn btn-primary w-fit">
        Reload the home page
      </a>
    </main>
  );
}

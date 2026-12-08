export function Footer({ name }: { name: string }) {
  return (
    <footer className="border-t border-line py-10">
      <div className="container-page flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
        <p>
          © {new Date().getFullYear()} {name}
        </p>
        <a href="#main" className="hover:text-ink">
          Back to top
        </a>
      </div>
    </footer>
  );
}

export function Footer({ name }: { name: string }) {
  return (
    <footer className="desktop mt-3 mb-3">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-line bg-bar px-4 py-2 font-mono text-xs text-muted">
        <p>
          © {new Date().getFullYear()} {name}
        </p>
        <a href="#main" className="hover:text-primary">
          Back to top
        </a>
      </div>
    </footer>
  );
}
